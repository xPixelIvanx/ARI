// Nieve que cae sobre toda la pantalla (canvas fijo, sin estorbar los toques).
// La usan navidad.html y adviento.html. Con "reducir movimiento" no se anima.

export function createSnow(canvas, { density = 0.5, reduceMotion = false } = {}) {
  const ctx = canvas.getContext("2d");
  let flakes = [];
  let w = 0;
  let h = 0;
  let last = 0;
  let running = false;
  const make = (anyY) => ({
    x: Math.random() * w,
    y: anyY ? Math.random() * h : -10,
    r: 0.8 + Math.random() * 2.2,
    s: 18 + Math.random() * 38, // px/s
    a: Math.random() * Math.PI * 2,
    o: 0.35 + Math.random() * 0.5,
  });
  function size() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth;
    h = innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(Math.min(110, (w * h) / 9000) * density);
    while (flakes.length < want) flakes.push(make(true));
    flakes.length = Math.min(flakes.length, want);
  }
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#fff";
    for (const f of flakes) {
      f.y += f.s * dt;
      f.a += dt * 0.8;
      f.x += Math.sin(f.a) * 12 * dt;
      if (f.y > h + 10) Object.assign(f, make(false));
      ctx.globalAlpha = f.o;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  return {
    start() {
      if (reduceMotion || running) return;
      running = true;
      size();
      addEventListener("resize", size);
      last = performance.now();
      requestAnimationFrame(frame);
    },
    setDensity(d) {
      density = d;
      if (running) size();
    },
  };
}
