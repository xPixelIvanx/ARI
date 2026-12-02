// La cámara de la calle del calendario: arrastrar para recorrerla, pellizcar (o ctrl + rueda) para acercar,
// doble toque, botones +/−, teclado y "volar" hasta una casa. Solo mueve dos variables de #stage:
//   --s  = zoom (1 = el edificio ocupa casi todo el ancho; menos = se ve más calle)
//   --tx = desplazamiento horizontal en px
// El resto lo hace el CSS (.town). El desplazamiento vertical es el de la página (scroll).

const ZMAX = 2.4;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export function createCamera({ stage, building, reduceMotion = false, targets = [], onZoom, onGesture, onFly }) {
  let z = 1;
  let tx = 0;
  let raw = 0; // tx sin la liga elástica (mientras se arrastra)
  let enabled = false;
  let anim = null;
  let suppress = false;
  let lastTap = null;
  const ptrs = new Map();
  let drag = null;
  let pinch = null;

  const W = () => document.documentElement.clientWidth || innerWidth;
  const bw = () => building.offsetWidth || 1;
  // Zoom con el que se ve toda la calle
  const fit = () => clamp(W() / (5.1 * bw()), 0.36, 1);
  // Cuánto se puede correr la calle a cada lado (el suelo llega a 2.9 edificios del centro)
  const limit = (zz = z) => Math.max(0, 2.9 * bw() * zz - W() / 2);
  const rubber = (x, L) => {
    const over = Math.abs(x) - L;
    return over <= 0 ? x : Math.sign(x) * (L + (over * 0.5) / (1 + over / 260));
  };

  function apply() {
    stage.style.setProperty("--s", z.toFixed(4));
    stage.style.setProperty("--tx", `${tx.toFixed(1)}px`);
    document.body.style.setProperty("--skyx", `${clamp(tx * 0.035, -56, 56).toFixed(1)}px`); // el cielo se mueve poquito: da profundidad
    onZoom?.(z, fit());
  }

  // El punto de la escena (en px sin zoom, desde el centro y el pie de la calle) que está bajo un punto de la pantalla
  function sceneAt(fx, fy) {
    const b = stage.getBoundingClientRect().bottom;
    return { u: (fx - W() / 2 - tx) / z, v: (b - fy) / z };
  }
  // Pone ese punto de la escena de nuevo bajo (fx, fy) con otro zoom
  function place(anchor, fx, fy, z2) {
    z = clamp(z2, fit(), ZMAX);
    raw = tx = clamp(fx - W() / 2 - anchor.u * z, -limit(), limit());
    apply();
    const dy = stage.getBoundingClientRect().bottom - (fy + anchor.v * z); // fuerza el layout con la nueva altura
    if (Math.abs(dy) > 0.5) scrollBy(0, dy);
  }

  /* ---------- Animaciones ---------- */

  function stopAnim() {
    if (anim) cancelAnimationFrame(anim);
    anim = null;
  }
  function run(dur, frame, done) {
    stopAnim();
    if (reduceMotion || dur <= 0) {
      frame(1);
      return done?.();
    }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      frame(ease(p));
      if (p < 1) anim = requestAnimationFrame(step);
      else {
        anim = null;
        done?.();
      }
    };
    anim = requestAnimationFrame(step);
  }

  // Acerca o aleja manteniendo fijo un punto de la pantalla
  function zoomAt(z2, fx = W() / 2, fy = innerHeight / 2, dur = 420) {
    z2 = clamp(z2, fit(), ZMAX);
    const a = sceneAt(fx, fy);
    const z0 = z;
    run(dur, (e) => place(a, fx, fy, z0 * Math.pow(z2 / z0, e)));
  }

  // Vuela a un zoom y un desplazamiento dejando la calle abajo
  function glide(z2, tx2, dur, done) {
    z2 = clamp(z2, fit(), ZMAX);
    tx2 = clamp(tx2, -limit(z2), limit(z2));
    const z0 = z;
    const tx0 = tx;
    const y0 = scrollY;
    run(
      dur,
      (e) => {
        z = z0 * Math.pow(z2 / z0, e);
        raw = tx = tx0 + (tx2 - tx0) * e;
        apply();
        const max = document.documentElement.scrollHeight - innerHeight; // el pie de la calle va llegando al fondo
        scrollTo(0, y0 + (max - y0) * e);
      },
      done
    );
  }

  // Después de soltar: si se pasó del borde, regresa
  function settle() {
    const L = limit();
    const target = clamp(raw, -L, L);
    if (Math.abs(target - tx) < 0.5) {
      raw = tx = target;
      return apply();
    }
    const from = tx;
    run(380, (e) => ((raw = tx = from + (target - from) * e), apply()));
  }

  function inertia(v) {
    stopAnim();
    const L = limit();
    let last = performance.now();
    const step = (now) => {
      const dt = Math.min(48, now - last);
      last = now;
      raw += v * dt;
      v *= Math.exp(-dt / 320);
      if (Math.abs(raw) >= L) {
        raw = clamp(raw, -L, L);
        v = 0;
      }
      tx = raw;
      apply();
      anim = Math.abs(v) > 0.02 ? requestAnimationFrame(step) : null;
    };
    anim = requestAnimationFrame(step);
  }

  /* ---------- Casas, árboles y lo que se puede tocar ---------- */

  function hit(x, y) {
    let best = null;
    let area = Infinity;
    for (const t of targets) {
      const r = t.el.getBoundingClientRect();
      const pad = Math.max(0, 22 - Math.min(r.width, r.height) / 2); // lo chiquito (el buzón) se toca con más margen
      if (x < r.left - pad || x > r.right + pad || y < r.top - pad || y > r.bottom + pad) continue;
      const a = r.width * r.height;
      if (a < area) ((best = t), (area = a));
    }
    return best;
  }

  function flyTo(t) {
    const B = bw();
    const h = t.p.w * (t.aspect || 1.6) + t.p.y;
    const z2 = clamp(Math.min((0.58 * W()) / (B * t.p.w), (0.74 * innerHeight) / (B * h)), 1.12, ZMAX);
    glide(z2, -z2 * B * t.p.x, 900, () => onFly?.(t));
  }

  /* ---------- Gestos ---------- */

  const quiet = () => {
    suppress = true;
    setTimeout(() => (suppress = false), 380);
  };

  stage.addEventListener("pointerdown", (e) => {
    if (!enabled || (e.pointerType === "mouse" && e.button !== 0)) return;
    stopAnim();
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, y: e.clientY, from: raw, moved: false, mouse: e.pointerType === "mouse", samples: [{ t: e.timeStamp, x: e.clientX }] };
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: z, anchor: sceneAt(mx, my) };
      drag = null;
      quiet();
      onGesture?.();
    }
  });

  stage.addEventListener("pointermove", (e) => {
    const p = ptrs.get(e.pointerId);
    if (!p) {
      if (enabled && e.pointerType === "mouse" && !e.buttons) stage.style.cursor = hit(e.clientX, e.clientY) ? "pointer" : "";
      return;
    }
    p.x = e.clientX;
    p.y = e.clientY;
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      place(pinch.anchor, (a.x + b.x) / 2, (a.y + b.y) / 2, (pinch.z0 * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.d0);
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x0;
    if (!drag.moved) {
      const dy = e.clientY - drag.y0;
      if (Math.hypot(dx, dy) < 7) return;
      if (!drag.mouse && Math.abs(dy) > Math.abs(dx)) return; // en el celular lo vertical es de la página (scroll)
      drag.moved = true;
      suppress = true;
      stage.classList.add("is-grabbing");
      stage.style.cursor = "";
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {}
      onGesture?.();
    }
    raw = drag.from + dx;
    tx = rubber(raw, limit());
    apply();
    if (drag.mouse) {
      scrollBy(0, drag.y - e.clientY); // con el mouse también se arrastra hacia arriba y abajo
      drag.y = e.clientY;
    }
    drag.samples.push({ t: e.timeStamp, x: e.clientX });
    while (drag.samples.length > 2 && e.timeStamp - drag.samples[0].t > 90) drag.samples.shift();
  });

  const release = (e) => {
    if (!ptrs.delete(e.pointerId)) return;
    if (pinch && ptrs.size < 2) {
      pinch = null;
      quiet();
    }
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    stage.classList.remove("is-grabbing");
    if (!d.moved) return;
    setTimeout(() => (suppress = false), 0);
    if (Math.abs(raw) > limit() || e.type === "pointercancel") return settle();
    const [a, b] = [d.samples[0], d.samples.at(-1)];
    const v = b.t > a.t && b.t - a.t < 140 ? (b.x - a.x) / (b.t - a.t) : 0; // px por ms
    if (Math.abs(v) > 0.06 && !reduceMotion) inertia(v);
  };
  stage.addEventListener("pointerup", release);
  stage.addEventListener("pointercancel", release);

  // Un toque suelto: casa o árbol → vuela hasta ahí; doble toque → acerca (o vuelve a como estaba)
  stage.addEventListener(
    "click",
    (e) => {
      if (suppress) {
        e.stopPropagation();
        e.preventDefault();
        return;
      }
      if (!enabled || e.target.closest?.(".wn")) return;
      const now = performance.now();
      if (lastTap && now - lastTap.t < 340 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 34) {
        lastTap = null;
        onGesture?.();
        return zoomAt(z > 1.5 ? 1 : Math.min(ZMAX, Math.max(1.9, z * 1.8)), e.clientX, e.clientY, 480);
      }
      lastTap = { t: now, x: e.clientX, y: e.clientY };
      const t = hit(e.clientX, e.clientY);
      if (!t) return;
      lastTap = null;
      onGesture?.();
      if (t.action) return t.action(t);
      flyTo(t);
    },
    true
  );

  stage.addEventListener(
    "wheel",
    (e) => {
      if (!enabled) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault(); // pellizco en el trackpad o ctrl + rueda
        stopAnim();
        const k = Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.0022));
        place(sceneAt(e.clientX, e.clientY), e.clientX, e.clientY, z * k);
        onGesture?.();
      } else if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        e.preventDefault();
        stopAnim();
        const dx = (e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 16 : 1);
        raw = tx = clamp(tx - dx, -limit(), limit());
        apply();
        onGesture?.();
      }
    },
    { passive: false }
  );

  // Safari de escritorio: el pellizco del trackpad llega como "gesture"
  let g = null;
  stage.addEventListener("gesturestart", (e) => {
    if (!enabled) return;
    e.preventDefault();
    stopAnim();
    g = { z0: z, anchor: sceneAt(e.clientX, e.clientY) };
  });
  stage.addEventListener("gesturechange", (e) => {
    if (!enabled || !g) return;
    e.preventDefault();
    place(g.anchor, e.clientX, e.clientY, g.z0 * e.scale);
  });
  stage.addEventListener("gestureend", () => (g = null));

  addEventListener("keydown", (e) => {
    if (!enabled || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input,textarea,select,[contenteditable]")) return;
    const step = (dx) => (stopAnim(), (raw = tx = clamp(tx + dx, -limit(), limit())), apply(), onGesture?.());
    if (e.key === "ArrowLeft") step(90);
    else if (e.key === "ArrowRight") step(-90);
    else if (e.key === "+" || e.key === "=") zoomAt(z * 1.35);
    else if (e.key === "-" || e.key === "_") zoomAt(z / 1.35);
    else if (e.key === "0") api.reset();
    else return;
    e.preventDefault();
  });

  addEventListener("resize", () => {
    z = clamp(z, fit(), ZMAX);
    raw = tx = clamp(tx, -limit(), limit());
    apply();
  });

  const api = {
    get zoom() {
      return z;
    },
    get fit() {
      return fit();
    },
    enable(on) {
      enabled = on;
      stage.classList.toggle("is-explorable", on);
      if (!on) {
        ptrs.clear();
        drag = pinch = null;
        stage.classList.remove("is-grabbing");
        stopAnim();
      }
    },
    zoomBy: (k) => zoomAt(z * k),
    // "ancho" ↔ "cerca": toda la calle o el edificio
    toggleWide() {
      const f = fit();
      if (z > f + 0.05) return glide(f, 0, 750); // toda la calle, centrada y abajo
      const to = Math.max(1, f + 0.35);
      const a = sceneAt(W() / 2, innerHeight / 2);
      const z0 = z;
      run(650, (e) => place(a, W() / 2, innerHeight / 2, z0 * Math.pow(to / z0, e)));
    },
    reset() {
      glide(1, 0, 600);
    },
    flyTo,
    // Acomoda la calle (sin animar) para que un rectángulo de la pantalla quede a la vista
    reveal(r) {
      const margin = 24;
      let dx = 0;
      if (r.left < margin) dx = margin - r.left;
      else if (r.right > W() - margin) dx = W() - margin - r.right;
      if (dx) {
        raw = tx = clamp(tx + dx, -limit(), limit());
        apply();
      }
    },
    stop: stopAnim,
  };
  apply();
  return api;
}
