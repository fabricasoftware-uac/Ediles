"use client";
// Sonido real de una página al pasar (grabación CC0 de esperri en Freesound, «Book Turn Page 2»),
// normalizado y servido desde /sonidos/pagina.mp3. Se reproduce con Web Audio para que no haya retraso.
let ctx: AudioContext | null = null;
let datos: Promise<ArrayBuffer> | null = null;
let buffer: AudioBuffer | null = null;

const cargar = () => (datos ??= fetch("/sonidos/pagina.mp3").then((r) => r.arrayBuffer()));
if (typeof window !== "undefined") {
  // se descarga apenas el navegador está libre: 13 KB
  (window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 1200)))(() => { void cargar(); });
}

export async function sonarPagina() {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const c = ctx;
    if (c.state === "suspended") await c.resume();
    if (!buffer) buffer = await c.decodeAudioData((await cargar()).slice(0));
    const fuente = c.createBufferSource();
    fuente.buffer = buffer;
    fuente.playbackRate.value = 0.97 + Math.random() * 0.06; // cada hoja suena un poco distinta
    const g = c.createGain(); g.gain.value = 0.9;
    fuente.connect(g).connect(c.destination);
    fuente.start();
  } catch { /* sin audio, sin problema */ }
}
