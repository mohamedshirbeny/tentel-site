/* Hero C: a depth field of network nodes, drawn on 2D canvas with hand-rolled 3D projection.
   No library, a few KB, and it stops when it is off screen. */
export function init(canvas) {
  const host = canvas.parentElement;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return false;

  const mobile = window.matchMedia('(max-width: 820px)').matches;
  const COUNT = mobile ? 46 : 92;
  const DPR = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
  const F = 1.5;            // focal length
  const SPREAD = 1.25;      // world half-size
  const LINK = 0.62;        // link radius in world units

  const nodes = [];
  for (let i = 0; i < COUNT; i++) {
    nodes.push({
      x: (Math.random() * 2 - 1) * SPREAD,
      y: (Math.random() * 2 - 1) * SPREAD * 0.7,
      z: Math.random() * 2.6 - 0.4,
      sp: 0.02 + Math.random() * 0.05,
      hue: Math.random()
    });
  }

  let w = 1, h = 1, cx = 0, cy = 0, unit = 1;
  function resize() {
    w = host.clientWidth || 1;
    h = host.clientHeight || 1;
    canvas.width = Math.round(w * DPR);
    canvas.height = Math.round(h * DPR);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cx = w * 0.62;
    cy = h * 0.5;
    unit = Math.max(w, h) * 0.52;
  }
  resize();
  const ro = 'ResizeObserver' in window ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(host); else window.addEventListener('resize', resize);

  let yaw = 0, pitch = -0.12, mx = 0, my = 0, tx = 0, ty = 0;
  if (!mobile) {
    window.addEventListener('pointermove', function (e) {
      const r = host.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 0.35;
    }, { passive: true });
  }

  const cos = Math.cos, sin = Math.sin;
  let raf = 0, last = performance.now(), running = false, visible = true, t = 0;

  function project(n) {
    const x1 = n.x * cos(yaw) - n.z * sin(yaw);
    const z1 = n.x * sin(yaw) + n.z * cos(yaw);
    const y1 = n.y * cos(pitch) - z1 * sin(pitch);
    const z2 = n.y * sin(pitch) + z1 * cos(pitch);
    const d = z2 + 1.9;                      // distance from camera
    if (d < 0.25) return null;
    const s = F / d;
    return { sx: cx + x1 * s * unit, sy: cy + y1 * s * unit, s: s, d: d };
  }

  function draw() {
    ctx.clearRect(0, 0, w, h);
    const pts = nodes.map(project);

    /* links first, so nodes sit on top */
    ctx.lineWidth = 1;
    for (let i = 0; i < COUNT; i++) {
      const a = pts[i];
      if (!a) continue;
      for (let j = i + 1; j < COUNT; j++) {
        const b = pts[j];
        if (!b) continue;
        const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y, dz = nodes[i].z - nodes[j].z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist > LINK) continue;
        const fade = (1 - dist / LINK) * Math.min(a.s, b.s) * 1.9;
        if (fade < 0.02) continue;
        ctx.strokeStyle = 'rgba(0,151,255,' + (fade * 0.5).toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    /* nodes */
    for (let i = 0; i < COUNT; i++) {
      const p = pts[i];
      if (!p) continue;
      const n = nodes[i];
      const r = Math.max(0.7, 2.4 * p.s);
      const warm = n.hue > 0.28;
      const glow = Math.min(1, p.s * 1.5);
      if (warm) {
        ctx.fillStyle = 'rgba(255,100,10,' + (0.10 * glow).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r * 4.2, 0, 6.2832); ctx.fill();
        ctx.fillStyle = 'rgba(255,138,60,' + (0.85 * glow).toFixed(3) + ')';
      } else {
        ctx.fillStyle = 'rgba(120,205,255,' + (0.75 * glow).toFixed(3) + ')';
      }
      ctx.beginPath(); ctx.arc(p.sx, p.sy, r, 0, 6.2832); ctx.fill();
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    t += dt;
    mx += (tx - mx) * 0.04;
    my += (ty - my) * 0.04;
    yaw = 0.22 * Math.sin(t * 0.08) + mx * 0.6;
    pitch = -0.1 + my * 0.4;
    for (let i = 0; i < COUNT; i++) {
      const n = nodes[i];
      n.z -= n.sp * dt;
      n.y += Math.sin(t * 0.35 + i) * 0.0009;
      if (n.z < -0.5) { n.z = 2.4; n.x = (Math.random() * 2 - 1) * SPREAD; n.y = (Math.random() * 2 - 1) * SPREAD * 0.7; }
    }
    draw();
  }

  function start() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(host);
  } else start();
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (visible) start(); });

  return true;
}
