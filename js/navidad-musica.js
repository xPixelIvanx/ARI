// Música de la página de Navidad.
// Si en el modo edición se subió una canción (Ajustes > Música), suena esa; si no, suena "Noche de paz"
// (Franz Gruber, 1818, dominio público) como caja musical, generada por el navegador.
// También están aquí los efectos: campanita al colgar cada adorno, la estrella, los regalos y los cascabeles.

const SYNTH_VOLUME = 0.22;
const FILE_VOLUME = 0.55;
const BEAT = 0.5; // segundos por tiempo (negra): lento, como caja musical
const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// "Noche de paz" en Do, compás de 3/4. [nota MIDI, duración en tiempos]. Se toca una octava arriba.
const G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, F5 = 77, E4 = 64, F4 = 65, D4 = 62, C4 = 60;
const MELODY = [
  [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [D5, 2], [D5, 1], [B4, 3],
  [C5, 2], [C5, 1], [G4, 3],
  [A4, 2], [A4, 1], [C5, 1.5], [B4, 0.5], [A4, 1], [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [A4, 2], [A4, 1], [C5, 1.5], [B4, 0.5], [A4, 1], [G4, 1.5], [A4, 0.5], [G4, 1], [E4, 3],
  [D5, 2], [D5, 1], [F5, 1.5], [D5, 0.5], [B4, 1], [C5, 3], [E5, 3],
  [C5, 1], [G4, 1], [E4, 1], [G4, 1.5], [F4, 0.5], [D4, 1], [C4, 3], [0, 6],
];
// Acorde de cada compás (bajo en el 1, acompañamiento suave en el 2 y el 3)
const C = [48, [64, 67]];
const G = [43, [62, 65]];
const F = [41, [60, 65]];
const BARS = [C, C, C, C, G, G, C, C, F, F, C, C, F, F, C, C, G, G, C, C, C, G, C, C, C, C];

export function createMusic(button, getSrc = () => "") {
  let started = false;
  let muted = false;
  let ctx = null;
  let master = null;
  let fx = null;
  let audio = null;
  let timer = 0;

  const paint = () => {
    button.setAttribute("aria-pressed", String(started && !muted));
    button.classList.toggle("is-playing", started && !muted);
    button.setAttribute("aria-label", started && !muted ? "Pausar música" : "Reproducir música");
  };

  // Reverberación: cola de ruido que se apaga (da espacio, como una sala).
  let verb = null;
  function room() {
    if (!verb) {
      const rate = ctx.sampleRate;
      const len = rate * 2.6;
      const buf = ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      verb = ctx.createConvolver();
      verb.buffer = buf;
      const back = ctx.createGain();
      back.gain.value = 0.45;
      verb.connect(back).connect(ctx.destination);
    }
    return verb;
  }

  // Nota de caja musical: un "diente" de metal (seno + parciales inarmónicos que se apagan rápido).
  function tine(out, freq, when, peak, length = 2.2) {
    for (const [ratio, level, decay] of [[1, 1, length], [2, 0.22, length * 0.5], [5.4, 0.06, 0.25], [8.9, 0.03, 0.12]]) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq * ratio;
      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(peak * level, when + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, when + decay);
      osc.connect(env).connect(out);
      osc.start(when);
      osc.stop(when + decay + 0.05);
    }
  }

  function startSynth() {
    if (!ctx) return;
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const send = ctx.createGain();
    send.gain.value = 0.5;
    master.connect(send).connect(room());
    master.gain.linearRampToValueAtTime(muted ? 0 : SYNTH_VOLUME, ctx.currentTime + 2);

    // Lista de eventos de una vuelta completa: melodía + acompañamiento
    const events = [];
    let t = 0;
    for (const [note, len] of MELODY) {
      if (note) events.push([t, hz(note + 12), 0.5, 2.4]);
      t += len;
    }
    const loop = t + 3; // un compás de silencio antes de repetir
    BARS.forEach(([bass, [a, b]], bar) => {
      const at = bar * 3;
      if (at >= t) return;
      events.push([at, hz(bass), 0.32, 2.8]);
      events.push([at + 1, hz(a), 0.12, 1.2], [at + 1, hz(b), 0.12, 1.2]);
      events.push([at + 2, hz(a), 0.1, 1.2], [at + 2, hz(b), 0.1, 1.2]);
    });
    events.sort((x, y) => x[0] - y[0]);

    let base = ctx.currentTime + 0.3;
    let k = 0;
    const schedule = () => {
      const horizon = ctx.currentTime + 1.5;
      for (;;) {
        if (k >= events.length) {
          k = 0;
          base += loop * BEAT;
        }
        const [at, freq, peak, len] = events[k];
        const when = base + at * BEAT;
        if (when > horizon) break;
        if (when > ctx.currentTime) tine(master, freq, when, peak, len);
        k++;
      }
    };
    schedule();
    timer = setInterval(schedule, 300);
  }

  // Efectos: van directo a la salida (con eco), así suenan aunque haya una canción subida.
  function fxOut() {
    if (!fx) {
      fx = ctx.createGain();
      fx.gain.value = 1;
      fx.connect(ctx.destination);
      const send = ctx.createGain();
      send.gain.value = 0.6;
      fx.connect(send).connect(room());
    }
    return fx;
  }

  function resume() {
    if (ctx && ctx.state !== "running") ctx.resume?.();
  }

  // Safari (iPhone) solo deja sonar durante el toque: nada se espera antes de play() y resume().
  function start() {
    if (started) return resume();
    started = true;
    button.hidden = false;
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = AC ? new AC() : null;
    resume();
    const src = getSrc();
    if (src) {
      audio = new Audio(src);
      audio.loop = true;
      audio.volume = muted ? 0 : FILE_VOLUME;
      audio.play().then(paint, () => {
        audio = null;
        startSynth();
        paint();
      });
    } else startSynth();
    paint();
  }

  function toggle() {
    if (!started) return start();
    muted = !muted;
    if (audio) audio.volume = muted ? 0 : FILE_VOLUME;
    if (master && ctx) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.linearRampToValueAtTime(muted ? 0 : SYNTH_VOLUME, ctx.currentTime + 0.4);
    }
    paint();
  }

  const ready = () => ctx && !muted && (resume(), true);

  // Cada adorno: una campanita de la escala pentatónica (nunca chocan con la melodía).
  const SCALE = [84, 86, 88, 91, 93];
  function ornament(i = 0) {
    if (!ready()) return;
    tine(fxOut(), hz(SCALE[i % SCALE.length]), ctx.currentTime + 0.02, 0.32, 3);
  }

  // La estrella: arpegio que sube y brilla.
  function star() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.05;
    [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => tine(fxOut(), hz(m), t + i * 0.09, 0.22, 3.5));
  }

  // Cascabeles: ráfagas cortitas de ruido agudo (al agitar la esfera).
  let noise = null;
  function bells(count = 5) {
    if (!ready()) return;
    if (!noise) {
      const len = ctx.sampleRate * 0.25;
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ctx.currentTime;
    for (let i = 0; i < count; i++) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 6500 + Math.random() * 2500;
      bp.Q.value = 9;
      const env = ctx.createGain();
      const when = t + i * 0.07 + Math.random() * 0.03;
      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(0.5, when + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, when + 0.16);
      src.connect(bp).connect(env).connect(fxOut());
      src.start(when);
      src.stop(when + 0.2);
    }
  }

  // Abrir un regalo: dos notas que suben.
  function gift() {
    if (!ready()) return;
    const t = ctx.currentTime + 0.02;
    tine(fxOut(), hz(79), t, 0.25, 1.6);
    tine(fxOut(), hz(84), t + 0.12, 0.25, 2.2);
  }

  button.addEventListener("click", toggle);
  document.addEventListener("visibilitychange", () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend?.();
    else ctx.resume?.();
    if (audio) document.hidden ? audio.pause() : !muted && audio.play().catch(() => {});
  });

  return { start, ornament, star, bells, gift, stop: () => clearInterval(timer) };
}
