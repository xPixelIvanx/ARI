// El cofre: los cupones y tesoros que junta en las páginas (calendario de adviento, regalos de Navidad, códigos secretos).
//
// Se guarda en su dispositivo (localStorage "ari-cofre") y en su cuenta (usuarios/{uid}.cofre), así no se pierde si cambia de teléfono.
// Un tesoro: { id, origen: "adviento" | "navidad" | "codigo", titulo, n, premio: { piezas, cupon, nota, imagen }, zona, fecha, usado }
//   - premio: las mismas piezas que una ventanita del calendario (js/premio.js las dibuja)
//   - zona: { id, titulo, texto, boton, enlace } si el tesoro abre una zona secreta en el carrusel
//   - usado: fecha en que usó el cupón ("" si todavía no)
// Códigos canjeados: codigos[código] = fecha.

const KEY = "ari-cofre";
const isObj = (v) => v && typeof v === "object" && !Array.isArray(v);

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || "{}");
    return { items: isObj(s.items) ? s.items : {}, codigos: isObj(s.codigos) ? s.codigos : {} };
  } catch {
    return { items: {}, codigos: {} };
  }
}
let state = read();
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
};
const changed = () => dispatchEvent(new CustomEvent("ari:cofre", { detail: state }));

// La cuenta (js/session.js avisa con "ari:role" cuando ya sabe quién es)
const whenRole = () =>
  window.ARI?.rol ? Promise.resolve(window.ARI) : new Promise((resolve) => document.addEventListener("ari:role", (e) => resolve(e.detail), { once: true }));
const isAdmin = () => window.ARI?.rol === "admin";

function push(patch) {
  whenRole()
    .then(({ fb, user }) => fb.setDoc(fb.doc(fb.db, "usuarios", user.uid), { cofre: patch }, { merge: true }))
    .catch(() => {});
}

// Al entrar: se junta lo de la cuenta (otro dispositivo) con lo de aquí, y lo que solo estaba aquí se sube.
whenRole().then((ari) => {
  const remote = ari.profile?.cofre || {};
  const up = { items: {}, codigos: {} };
  let local = false;
  for (const [id, it] of Object.entries(remote.items || {})) {
    const mine = state.items[id];
    if (!mine) (state.items[id] = it), (local = true);
    else if (it.usado && !mine.usado) (mine.usado = it.usado), (local = true);
    else if (mine.usado && !it.usado) up.items[id] = mine;
  }
  for (const [id, it] of Object.entries(state.items)) if (!remote.items?.[id]) up.items[id] = it;
  for (const [c, t] of Object.entries(remote.codigos || {})) if (!state.codigos[c]) (state.codigos[c] = t), (local = true);
  for (const [c, t] of Object.entries(state.codigos)) if (!remote.codigos?.[c]) up.codigos[c] = t;
  if (local) (save(), changed());
  if (Object.keys(up.items).length || Object.keys(up.codigos).length) push(up);
});

export const cofre = {
  items: () => Object.values(state.items).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))),
  get: (id) => state.items[id],
  has: (id) => !!state.items[id],
  canjeado: (codigo) => state.codigos[codigo],
  // Guarda un tesoro (si ya estaba, no hace nada). Devuelve true si es nuevo.
  add(item) {
    if (!item?.id || state.items[item.id]) return false;
    const it = { usado: "", fecha: new Date().toISOString(), ...item };
    state.items[it.id] = it;
    save();
    changed();
    push({ items: { [it.id]: it } });
    return true;
  },
  // Usar un cupón: queda marcado con la fecha (Iván lo ve en las estadísticas)
  use(id) {
    const it = state.items[id];
    if (!it || it.usado) return;
    it.usado = new Date().toISOString();
    save();
    changed();
    push({ items: { [id]: { usado: it.usado } } });
    dispatchEvent(new CustomEvent("ari:action", { detail: { name: "cofre_usado" } }));
  },
  marcarCodigo(codigo) {
    if (state.codigos[codigo]) return;
    state.codigos[codigo] = new Date().toISOString();
    save();
    push({ codigos: { [codigo]: state.codigos[codigo] } });
  },
  // Las zonas secretas que ya abrió (el admin las ve todas)
  zonas: () => Object.values(state.items).filter((it) => it.zona?.id),
  isAdmin,
};

// Cuántos cupones tiene sin usar (para el numerito del botón)
export const pendientes = () => cofre.items().filter((it) => it.premio?.piezas?.includes("cupon") && !it.usado).length;

// Avisito flotante: "🎟 Se guardó en tu cofre"
let toast;
let toastTimer = 0;
export function avisoCofre(text = "🎟 Se guardó en tu cofre (está en el carrusel)") {
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "cofre-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    toast.style.cssText =
      "position:fixed;left:50%;top:max(16px,env(safe-area-inset-top));z-index:90;transform:translate(-50%,-140%);padding:10px 18px 11px;border-radius:999px;" +
      "background:rgba(43,30,38,.92);color:#fff;font:500 14px/1.3 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:transform .5s cubic-bezier(.16,1,.3,1);pointer-events:none;max-width:calc(100vw - 32px);text-align:center";
    document.body.append(toast);
  }
  toast.textContent = text;
  clearTimeout(toastTimer);
  requestAnimationFrame(() => (toast.style.transform = "translate(-50%,0)"));
  toastTimer = setTimeout(() => (toast.style.transform = "translate(-50%,-140%)"), 3200);
}
