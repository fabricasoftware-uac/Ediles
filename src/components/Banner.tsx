"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { C, PDF, img, srcset, type Foto } from "@/lib/contenido";
import { cargarGsap, prefiereMenosMovimiento } from "@/lib/animacion";
import { Icono } from "./Icono";

const fotosBanner = [...C.fotos.galeria, ...C.fotos.instalacion, ...C.fotos.clausura.cultura].map((f) => f.src);
const COLUMNAS = [0, 1, 2, 3, 4].map((c) => fotosBanner.filter((_, k) => k % 5 === c).slice(0, 4));
const VEL = [-18, 14, -26, 10, -16];

/** Banda de fotos desenfocadas: cada columna se desliza a su propio ritmo con el scroll. */
export function Banner() {
  const raiz = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefiereMenosMovimiento() || !raiz.current) return;
    const gsap = cargarGsap();
    const ctx = gsap.context(() => {
      const st = { trigger: raiz.current, start: "top bottom", end: "bottom top", scrub: 0.6 };
      gsap.utils.toArray<HTMLElement>(".bn-col").forEach((el, k) => {
        gsap.fromTo(el, { yPercent: -VEL[k] }, { yPercent: VEL[k], ease: "none", scrollTrigger: st });
      });
      gsap.fromTo(".bn-t", { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.2, ease: "power4.out", scrollTrigger: { trigger: raiz.current, start: "top 70%", once: true } });
      gsap.fromTo(".bn-sub", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "power3.out", delay: 0.2, scrollTrigger: { trigger: raiz.current, start: "top 70%", once: true } });
    }, raiz);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={raiz} className="banner" aria-labelledby="bn-t">
      <div className="bn-muro" aria-hidden="true">
        {COLUMNAS.map((col, k) => (
          <div key={k} className="bn-col">
            {[...col, ...col].map((src, j) => <img key={j} src={img(src, 640)} alt="" loading="lazy" />)}
          </div>
        ))}
      </div>
      <div className="bn-txt">
        <h2 id="bn-t" className="bn-t">#FormandoLíderes<wbr />ParaPopayán</h2>
        <p className="bn-sub">Cuatro días de aula, ocho módulos y 86 ediles de las comunas y corregimientos de Popayán.</p>
      </div>
    </section>
  );
}

const cl = C.fotos.clausura;
const FILAS: { t: string; d: string; fotos: Foto[] }[] = [
  { t: "En el aula", d: "Auditorio La Quimera y Campus El Aljibe", fotos: [...C.fotos.galeria.filter((x) => !/DSC03/.test(x.src)), ...C.fotos.instalacion, ...C.fotos.contraloria].filter((x, k, arr) => arr.findIndex((y) => y.src === x.src) === k) },
  { t: "Acto cultural", d: "Chirimía, tambores y danza del Cauca", fotos: cl.cultura },
  { t: "Certificación y cierre", d: "Palabras, certificados y la cena final", fotos: [...cl.discursos, ...cl.certificados.filter((_, k) => k % 6 === 0).map((x) => ({ ...x, cap: "Edil certificado" })), ...cl.cena.filter((x) => x.cap)] },
];
const TODAS = FILAS.flatMap((fi) => fi.fotos);

/** Galería como sala de proyección: un escenario grande, capítulos y una tira de película. */
export function Galeria() {
  const raiz = useRef<HTMLElement>(null);
  const escena = useRef<HTMLDivElement>(null);
  const tira = useRef<HTMLUListElement>(null);
  const [fila, setFila] = useState(0);
  const [idx, setIdx] = useState(0);
  const [previa, setPrevia] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<number | null>(null);
  const [pausa, setPausa] = useState(false);
  const enVista = useRef(false);
  const fotos = FILAS[fila].fotos;
  const actual = fotos[idx];
  const global = FILAS.slice(0, fila).reduce((n, fi) => n + fi.fotos.length, 0) + idx;
  const n = TODAS.length;
  const mover = useCallback((d: number) => setAbierta((i) => (i === null ? i : (i + d + n) % n)), [n]);
  const ultima = useRef(actual.src);

  const elegir = useCallback((k: number) => {
    setIdx((i) => { if (i !== k) setPrevia(fotos[i].src); return k; });
  }, [fotos]);
  const paso = useCallback((d: number) => setIdx((i) => { setPrevia(fotos[i].src); return (i + d + fotos.length) % fotos.length; }), [fotos]);
  const cambiarFila = (k: number) => { if (k === fila) return; setPrevia(actual.src); setFila(k); setIdx(0); tira.current?.scrollTo({ left: 0, behavior: "smooth" }); };

  // transición del escenario: la foto nueva entra con un barrido y un leve acercamiento
  useEffect(() => {
    if (ultima.current === actual.src) return;
    ultima.current = actual.src;
    const el = escena.current?.querySelector<HTMLElement>(".gs-nueva");
    if (!el) return;
    const gsap = cargarGsap();
    if (prefiereMenosMovimiento()) { setPrevia(null); return; }
    const tl = gsap.timeline({ onComplete: () => setPrevia(null) });
    tl.fromTo(el, { clipPath: "inset(0 0 0 100%)" }, { clipPath: "inset(0 0 0 0%)", duration: 0.9, ease: "power4.inOut" })
      .fromTo(el.querySelector("img"), { scale: 1.12 }, { scale: 1, duration: 1.4, ease: "power3.out" }, 0)
      .fromTo(escena.current!.querySelectorAll(".gs-cap > *"), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06, ease: "power3.out" }, 0.35);
    // la miniatura activa a la vista dentro de la tira
    const th = tira.current?.querySelector<HTMLElement>(`[data-k="${idx}"]`);
    if (th && tira.current) { const t = tira.current; const x = th.offsetLeft - t.clientWidth / 2 + th.clientWidth / 2; t.scrollTo({ left: x, behavior: "smooth" }); }
    return () => { tl.kill(); };
  }, [actual.src, idx]);

  // avanza sola cuando está a la vista y nadie la está usando
  useEffect(() => {
    if (pausa || abierta !== null || prefiereMenosMovimiento()) return;
    const t = setInterval(() => { if (enVista.current && !document.hidden) paso(1); }, 5200);
    return () => clearInterval(t);
  }, [pausa, abierta, paso, fila]);

  useEffect(() => {
    if (!raiz.current) return;
    const io = new IntersectionObserver(([e]) => { enVista.current = e.isIntersecting; }, { threshold: 0.4 });
    io.observe(raiz.current);
    if (prefiereMenosMovimiento()) return () => io.disconnect();
    const gsap = cargarGsap();
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: raiz.current, start: "top 70%", once: true } });
      tl.fromTo(".gs-cab h2 span", { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.08, ease: "power4.out" })
        .fromTo(".gs-tabs button", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: "power3.out" }, 0.2)
        .fromTo(".gs-escena", { clipPath: "inset(8% 8% 8% 8% round 18px)", opacity: 0 }, { clipPath: "inset(0% 0% 0% 0% round 10px)", opacity: 1, duration: 1.3, ease: "power4.out" }, 0.25)
        .fromTo(".gs-tira li", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.03, ease: "power3.out" }, 0.6);
    }, raiz);
    return () => { io.disconnect(); ctx.revert(); };
  }, []);

  useEffect(() => {
    if (abierta === null) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setAbierta(null); if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); };
    addEventListener("keydown", k);
    window.dispatchEvent(new Event("lenis:parar"));
    return () => { removeEventListener("keydown", k); window.dispatchEvent(new Event("lenis:seguir")); };
  }, [abierta, mover]);

  // pasar el cursor por una miniatura la proyecta, con una pequeña espera para no disparar al hacer scroll
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sobre = (k: number) => { if (espera.current) clearTimeout(espera.current); espera.current = setTimeout(() => elegir(k), 160); };
  const fuera = () => { if (espera.current) clearTimeout(espera.current); };
  const x0 = useRef(0);

  return (
    <section ref={raiz} id="galeria" className="galeria" aria-labelledby="ga-t" onPointerEnter={() => setPausa(true)} onPointerLeave={() => setPausa(false)}>
      <header className="gs-cab">
        <h2 id="ga-t"><span>Galería</span><span>del Congreso</span></h2>
        <div className="gs-tabs" role="tablist" aria-label="Capítulos de la galería">
          {FILAS.map((fi, k) => (
            <button key={fi.t} type="button" role="tab" aria-selected={k === fila} className={k === fila ? "on" : ""} onClick={() => cambiarFila(k)}>
              {fi.t}<sup>{String(fi.fotos.length).padStart(2, "0")}</sup>
            </button>
          ))}
        </div>
      </header>

      <div ref={escena} className="gs-escena"
        onPointerDown={(e) => { x0.current = e.clientX; }}
        onPointerUp={(e) => { const dx = e.clientX - x0.current; if (Math.abs(dx) > 50) paso(dx < 0 ? 1 : -1); }}>
        {previa ? <div className="gs-capa"><img src={img(previa, 1920)} alt="" /></div> : null}
        <button type="button" key={actual.src} className="gs-capa gs-nueva" onClick={() => setAbierta(global)} aria-label={`Ver en grande: ${actual.cap || FILAS[fila].t}`}>
          <img src={img(actual.src, 1920)} srcSet={srcset(actual.src)} sizes="(max-width: 900px) 100vw, 90vw" alt={actual.cap} draggable={false} />
        </button>
        <div className="gs-cap" key={"c" + actual.src}>
          <p className="gs-n"><b>{String(idx + 1).padStart(2, "0")}</b>/{String(fotos.length).padStart(2, "0")}</p>
          <p className="gs-t">{actual.cap || FILAS[fila].t}</p>
        </div>
        <div className="gs-flechas">
          <button type="button" onClick={() => paso(-1)} aria-label="Foto anterior"><Icono n="izq" /></button>
          <button type="button" onClick={() => paso(1)} aria-label="Foto siguiente"><Icono n="der" /></button>
        </div>
        <span className="gs-ampliar" aria-hidden="true"><Icono n="pantalla" /> Ver en grande</span>
      </div>

      <ul ref={tira} className="gs-tira" data-lenis-prevent-wheel>
        {fotos.map((f, k) => (
          <li key={f.src + k} data-k={k} className={k === idx ? "on" : ""}>
            <button type="button" onPointerEnter={(e) => { if (e.pointerType === "mouse") sobre(k); }} onPointerLeave={fuera} onClick={() => elegir(k)} aria-label={`Proyectar: ${f.cap || FILAS[fila].t}`} aria-current={k === idx}>
              <img src={img(f.src, 640)} alt="" loading="lazy" draggable={false} />
              {k === idx && !pausa ? <i className="gs-tiempo" /> : null}
            </button>
          </li>
        ))}
      </ul>

      {abierta !== null ? (
        <div className="ga-visor" role="dialog" aria-modal="true" aria-label="Foto ampliada"
          onClick={(e) => { if (e.target === e.currentTarget) setAbierta(null); }}
          onPointerDown={(e) => { x0.current = e.clientX; }}
          onPointerUp={(e) => { const dx = e.clientX - x0.current; if (Math.abs(dx) > 50) mover(dx < 0 ? 1 : -1); }}>
          <figure key={abierta}>
            <img src={img(TODAS[abierta].src, 1920)} alt={TODAS[abierta].cap} />
            <figcaption>{TODAS[abierta].cap} <span>{abierta + 1} / {n}</span></figcaption>
          </figure>
          <button type="button" className="gv-b gv-x" onClick={() => setAbierta(null)} aria-label="Cerrar" autoFocus><Icono n="cerrar" /></button>
          <button type="button" className="gv-b gv-ant" onClick={() => mover(-1)} aria-label="Foto anterior"><Icono n="izq" /></button>
          <button type="button" className="gv-b gv-sig" onClick={() => mover(1)} aria-label="Foto siguiente"><Icono n="der" /></button>
        </div>
      ) : null}
    </section>
  );
}

/** Pie a pantalla completa: sube como una tapa, con la marca en 3D y botones magnéticos. */
export function Pie() {
  const raiz = useRef<HTMLElement>(null);
  const ir = (y: number | string) => {
    const l = (window as unknown as { lenis?: { scrollTo: (y: number | string, o?: object) => void } }).lenis;
    if (l) l.scrollTo(y, { duration: 1.6 }); else if (typeof y === "number") scrollTo({ top: y, behavior: "smooth" }); else document.querySelector(y)?.scrollIntoView({ behavior: "smooth" });
    if (y === 0) document.getElementById("contenido")?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!raiz.current || prefiereMenosMovimiento()) return;
    const gsap = cargarGsap();
    const r = raiz.current;
    const ctx = gsap.context(() => {
      // secuencia ligada al scroll: el marco se abre, la foto se asienta y la palabra emerge con relieve
      const sc = gsap.timeline({ scrollTrigger: { trigger: r, start: "top bottom", end: "bottom bottom", scrub: 0.8 }, defaults: { ease: "none" } });
      sc.fromTo(".pf-marco", { clipPath: "inset(10% 6% 0% 6% round 40px)" }, { clipPath: "inset(0% 0% 0% 0% round 22px)", duration: 0.6 }, 0)
        .fromTo(".pf-foto", { scale: 1.25 }, { scale: 1, duration: 1 }, 0)
        .fromTo(".pf-sello", { scale: 0.4, rotate: -20, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.4, ease: "back.out(2)" }, 0.2)
        .fromTo(".pf-l > span", { yPercent: 110 }, { yPercent: 0, duration: 0.5, stagger: 0.1, ease: "power3.out" }, 0.3);
      const tl = gsap.timeline({ scrollTrigger: { trigger: r, start: "top 30%", once: true }, defaults: { ease: "power3.out" } });
      tl.fromTo(".pf-sub", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 })
        .fromTo(".pf-col", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.1 }, 0.2)
        .fromTo(".pf-logos img, .pf-legal", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.08 }, 0.45);
      // la foto se mueve sola: un paneo lento y continuo
      gsap.fromTo(".pf-auto", { xPercent: -3, yPercent: 2, scale: 1.06 }, { xPercent: 3, yPercent: -2, scale: 1.14, duration: 16, ease: "sine.inOut", yoyo: true, repeat: -1 });
      // con el puntero el centro flota y la foto de fondo va al lado contrario
      const fx = gsap.quickTo(".pf-auto img", "x", { duration: 1.6, ease: "power3.out" });
      const tx = gsap.quickTo(".pf-centro", "x", { duration: 1.4, ease: "power3.out" });
      const ty = gsap.quickTo(".pf-centro", "y", { duration: 1.4, ease: "power3.out" });
      const mover = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5; fx(nx * -30); tx(nx * 14); ty(ny * 10); };
      r.addEventListener("pointermove", mover);
      return () => r.removeEventListener("pointermove", mover);
    }, r);
    return () => ctx.revert();
  }, []);

  return (
    <footer ref={raiz} className="pie">
      <div className="pf-marco">
        <div className="pf-foto" aria-hidden="true">
          <div className="pf-auto"><img src={img("img/pie-hd", 1920)} srcSet={`${img("img/pie-hd", 1280)} 1280w, ${img("img/pie-hd", 1920)} 1920w, /img/pie-hd-2560.webp 2560w`} sizes="100vw" alt="" loading="lazy" /></div>
        </div>
        <div className="pf-centro">
          <svg className="pf-sello" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#fcc202" /><path d="M44 14h8v36h-8z" fill="#101a4a" opacity=".35" /><path d="M15 14h26v8H24v6h15v8H24v6h17v8H15z" fill="#101a4a" /></svg>
          <h2 className="pf-t"><span className="pf-l"><span>La cartilla queda abierta</span></span><span className="pf-l"><span>para cada sesión de tu junta.</span></span></h2>
          <p className="pf-sub">I Congreso de Ediles de Popayán · del 1 al 4 de diciembre de 2026</p>
        </div>
        <nav className="pf-cols" aria-label="Pie de página">
          <div className="pf-col">
            <p>La cartilla</p>
            <ul>
              <li><button type="button" onClick={() => ir(0)}>Volver a leer</button></li>
              <li><a href={PDF} download>Descargar el PDF</a></li>
              <li><button type="button" onClick={() => ir("#galeria")}>Galería del Congreso</button></li>
            </ul>
          </div>
          <div className="pf-col">
            <p>El Congreso</p>
            <ul>
              <li>Del 1 al 4 de diciembre de 2026</li>
              <li>Ocho módulos · 32 horas</li>
              <li>Auditorio La Quimera</li>
              <li>Campus El Aljibe</li>
            </ul>
          </div>
          <div className="pf-col">
            <p>Organizan</p>
            <ul>
              <li>Alcaldía de Popayán</li>
              <li>Secretaría de Gobierno</li>
              <li>Uniautónoma del Cauca</li>
            </ul>
          </div>
        </nav>
        <div className="pf-base">
          <div className="pf-logos">
            <img src="/logos/alcaldia-secretaria.png" alt="Alcaldía de Popayán · Secretaría de Gobierno" loading="lazy" />
            <img src="/logos/uniautonoma-blanco.png" alt="Uniautónoma del Cauca" loading="lazy" />
            <img src="/logos/congreso.png" alt="1.er Congreso de Ediles 2026" loading="lazy" />
          </div>
          <p className="pf-legal">© 2026 Alcaldía de Popayán y Uniautónoma del Cauca · El directorio publica solo nombres y comunas (Ley 1581 de 2012) · Created by <a href="https://www.fabsoft.app/" target="_blank" rel="noopener noreferrer">Fábrica de Software</a></p>
        </div>
      </div>
    </footer>
  );
}
