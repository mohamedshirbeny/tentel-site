/* Hero A: 3D dot-globe with live connection arcs. Three.js is fetched only here, only when needed. */
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

export async function init(canvas) {
  let THREE;
  try { THREE = await import(THREE_URL); } catch (e) { return false; }

  const host = canvas.parentElement;
  const heroBox = host.closest('.hero');
  const mobile = window.matchMedia('(max-width: 820px)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch (e) { return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2));
  renderer.setClearAlpha(0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
  camera.position.set(0, 0, 3.35);

  const group = new THREE.Group();
  group.rotation.x = -0.22;
  group.rotation.y = 0.8;
  scene.add(group);

  /* ---- dot sphere ---- */
  const N = mobile ? 620 : 1350;
  const pos = new Float32Array(N * 3);
  const col = new Float32Array(N * 3);
  const cDeep = new THREE.Color('#22356f');
  const cBlue = new THREE.Color('#1f7fe0');
  const cBright = new THREE.Color('#9fd8ff');
  const tmp = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const phi = i * Math.PI * (3 - Math.sqrt(5));
    pos[i * 3] = Math.cos(phi) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(phi) * r;
    const t = Math.random();
    tmp.copy(t > 0.94 ? cBright : t > 0.5 ? cBlue : cDeep);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  const dotGeo = new THREE.BufferGeometry();
  dotGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  dotGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const dots = new THREE.Points(dotGeo, new THREE.PointsMaterial({
    size: mobile ? 0.022 : 0.017, sizeAttenuation: true, vertexColors: true,
    transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  group.add(dots);

  /* ---- faint wireframe shell ---- */
  const shell = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.002, 2)),
    new THREE.LineBasicMaterial({ color: 0x2f4aa8, transparent: true, opacity: 0.16, depthWrite: false })
  );
  group.add(shell);

  /* ---- arcs between places ---- */
  const places = {
    cairo: [30.04, 31.24], dubai: [25.2, 55.27], riyadh: [24.71, 46.68], london: [51.5, -0.12],
    athens: [37.98, 23.73], frankfurt: [50.11, 8.68], istanbul: [41.01, 28.98],
    jeddah: [21.49, 39.19], doha: [25.29, 51.53], nairobi: [-1.29, 36.82],
    newyork: [40.71, -74.0], singapore: [1.35, 103.82], casablanca: [33.57, -7.59], mumbai: [19.08, 72.88]
  };
  const arcPairs = [
    ['cairo', 'london'], ['cairo', 'dubai'], ['cairo', 'riyadh'], ['cairo', 'athens'],
    ['cairo', 'frankfurt'], ['cairo', 'istanbul'], ['cairo', 'jeddah'], ['cairo', 'doha'],
    ['cairo', 'nairobi'], ['dubai', 'london'], ['riyadh', 'frankfurt'],
    ['london', 'newyork'], ['dubai', 'singapore'], ['frankfurt', 'newyork'], ['dubai', 'mumbai'], ['cairo', 'casablanca']
  ];
  const toVec = (ll, r) => {
    const p = (90 - ll[0]) * Math.PI / 180, t = (ll[1] + 180) * Math.PI / 180;
    return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
  };

  const arcs = [];
  const SEG = 46;
  arcPairs.forEach((pair, idx) => {
    const a = toVec(places[pair[0]], 1), b = toVec(places[pair[1]], 1);
    const lift = 1 + a.distanceTo(b) * 0.44;
    const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(lift);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const pts = curve.getPoints(SEG);

    const base = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    group.add(base);

    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const comet = new THREE.Line(geo, new THREE.LineBasicMaterial({
      color: 0xffb27a, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    group.add(comet);
    arcs.push({ geo: geo, offset: idx * 0.11 });

    [a, b].forEach(function (v) {
      const node = new THREE.Mesh(
        new THREE.SphereGeometry(0.012, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      node.position.copy(v);
      group.add(node);
    });
  });

  /* ---- Cairo hub, gently pulsing ---- */
  const hub = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffb27a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  hub.position.copy(toVec(places.cairo, 1));
  group.add(hub);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xff640a, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  halo.position.copy(hub.position);
  group.add(halo);

  /* ---- size ---- */
  function resize() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(host); else window.addEventListener('resize', resize);

  /* ---- pointer parallax ---- */
  let px = 0, py = 0, tx = 0, ty = 0;
  const onMove = function (e) {
    const r = host.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 0.4;
  };
  if (!mobile) window.addEventListener('pointermove', onMove, { passive: true });

  /* ---- loop ---- */
  let raf = 0, last = performance.now(), visible = true, running = false;
  const clock = { t: 0 };
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock.t += dt;
    px += (tx - px) * 0.05;
    py += (ty - py) * 0.05;
    const sc = heroBox ? Math.min(1, window.scrollY / (heroBox.offsetHeight || 1)) : 0;
    group.rotation.y += dt * (0.16 + sc * 0.25);
    group.rotation.x = -0.22 + py * 0.5 - sc * 0.45;
    camera.position.z = 3.35 + sc * 0.45;
    group.scale.setScalar(1 - sc * 0.08);
    group.rotation.z = px * 0.12;

    const pulse = 1 + Math.sin(clock.t * 2.1) * 0.28;
    halo.scale.setScalar(pulse);
    halo.material.opacity = 0.12 + 0.06 * (pulse - 1) / 0.28;

    for (let i = 0; i < arcs.length; i++) {
      const a = arcs[i];
      const phase = (clock.t * 0.16 + a.offset) % 1;
      const start = Math.floor(phase * (SEG - 8));
      a.geo.setDrawRange(start, 8);
    }
    renderer.render(scene, camera);
  }
  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(host);
  } else start();
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (visible) start(); });

  return true;
}
