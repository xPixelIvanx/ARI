// Efectos chiquitos del calendario: destellos, texto que se escribe solo e inclinación 3D de la tarjeta.

export const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

let layer = null;
function fxLayer() {
  if (!layer?.isConnected) {
    layer = document.createElement("div");
    layer.id = "fx";
    layer.setAttribute("aria-hidden", "true");
    document.body.append(layer);
  }
  return layer;
}

// Ráfaga de estrellitas desde un punto de la pantalla (x, y en px).
export function sparkle(x, y, { n = 14, spread = 90, size = [7, 15], life = [800, 1500], colors = ["#fff7d6", "#ffd98a", "#ffb7c5", "#ffffff"] } = {}) {
  if (reduceMotion) return;
  const box = fxLayer();
  for (let i = 0; i < n; i++) {
    const s = document.createElement("i");
    const a = Math.random() * Math.PI * 2;
    const d = spread * (0.35 + Math.random() * 0.8);
    const sz = size[0] + Math.random() * (size[1] - size[0]);
    s.style.cssText = `left:${x}px;top:${y}px;width:${sz}px;height:${sz}px;background:${colors[i % colors.length]}`;
    box.append(s);
    const dx = Math.cos(a) * d;
    const dy = Math.sin(a) * d - 20;
    const t = life[0] + Math.random() * (life[1] - life[0]);
    s.animate(
      [
        { transform: "translate(-50%,-50%) scale(0) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx * 0.65}px), calc(-50% + ${dy * 0.65}px)) scale(1) rotate(100deg)`, opacity: 1, offset: 0.38 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy + 30}px)) scale(0) rotate(220deg)`, opacity: 0 },
      ],
      { duration: t, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" }
    ).onfinish = () => s.remove();
  }
}

// Destellos desde el centro de un elemento
export function sparkleAt(node, opts) {
  const r = node.getBoundingClientRect();
  sparkle(r.left + r.width / 2, r.top + r.height / 2, opts);
}

// Escribe un texto letra por letra sin mover el resto (cada letra ya ocupa su lugar). Devuelve { finish, duration }.
export function typewriter(node, text, { perChar = 34, max = 2800, delay = 0 } = {}) {
  node.textContent = "";
  const spans = Array.from(text).map((ch) => {
    const s = document.createElement("span");
    s.textContent = ch;
    if (!reduceMotion) s.style.opacity = "0";
    node.append(s);
    return s;
  });
  if (reduceMotion || !spans.length) return { finish() {}, duration: 0 };
  const span = Math.min(max, spans.length * perChar);
  const t0 = performance.now() + delay;
  let k = 0;
  let raf = 0;
  const step = (now) => {
    const goal = Math.min(spans.length, Math.ceil((Math.max(0, now - t0) / span) * spans.length));
    for (; k < goal; k++) {
      spans[k].style.transition = "opacity 0.28s ease";
      spans[k].style.opacity = "1";
    }
    if (k < spans.length) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return {
    duration: delay + span, // cuánto tarda en escribirse todo (con la espera del principio)
    finish() {
      cancelAnimationFrame(raf);
      spans.forEach((s) => ((s.style.transition = "none"), (s.style.opacity = "1")));
    },
  };
}

// La tarjeta del frente se inclina un poco hacia donde apunta el mouse (en celular no hace nada).
// `getTarget` devuelve la tarjeta que está al frente en ese momento.
export function tilt(area, getTarget, max = 6) {
  if (reduceMotion || !matchMedia("(hover: hover)").matches) return;
  let last = null;
  const rest = (n) => {
    n?.style.setProperty("--ry", "0deg");
    n?.style.setProperty("--rx", "0deg");
  };
  area.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const target = getTarget();
    if (target !== last) rest(last);
    last = target;
    const r = target?.getBoundingClientRect();
    if (!r?.width) return;
    const nx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2 + 120)));
    const ny = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2 + 120)));
    target.style.setProperty("--ry", `${(nx * max).toFixed(2)}deg`);
    target.style.setProperty("--rx", `${(-ny * max).toFixed(2)}deg`);
  });
  area.addEventListener("pointerleave", () => (rest(last), (last = null)));
}
