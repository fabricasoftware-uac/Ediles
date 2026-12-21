"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HOJAS, IDX, PAG_EDIL, TOTAL } from "@/lib/paginas";
import { C, PDF, img, type Foto } from "@/lib/contenido";
import { cargarGsap, prefiereMenosMovimiento } from "@/lib/animacion";
import { sonarPagina } from "@/lib/sonido";
import { Libro, type LibroHandle } from "./libro/Libro";
import { LibroCtx, type Detalle } from "./libro/contexto";
import { Icono } from "./Icono";
import { Buscador } from "./libro/Buscador";
import "./libro/paginas.css";
import "./libro/lector.css";

const RATIO = 1.294; // proporción carta
const TILT = { ry: -5, rx: 2 };

/** La pantalla principal: la cartilla en 3D, cerrada al llegar y legible al abrirla. */
export function Cartilla() {
  const [actual, setActual] = useState(0);
  const [inicio] = useState(() => {
    if (typeof window === "undefined") return 0;
    const m = location.hash.match(/^#p=(\d+)/);
    return m ? Math.max(0, Math.min(TOTAL, Number(m[1])) - 1) : 0;
  });
  const [caja, setCaja] = useState({ w: 0, h: 0 });
  const [indice, setIndice] = useState(false);
  const [detalle, setDetalle] = useState<Detalle | null>(null);
  const [visor, setVisor] = useState<{ fotos: Foto[]; i: number } | null>(null);
  const [resaltado, setResaltado] = useState<number | null>(null);
  const [buscando, setBuscando] = useState(false);
  const buscandoRef = useRef(false); buscandoRef.current = buscando;
    const libro = useRef<LibroHandle>(null);
  const escena = useRef<HTMLDivElement>(null);
  const giro = useRef<HTMLDivElement>(null);
  const raiz = useRef<HTMLElement>(null);
  const cerrada = actual === 0;
  const cerradaRef = useRef(cerrada); cerradaRef.current = cerrada;

  // ---- tamaño ----
  useEffect(() => {
    if (!escena.current) return;
    const ro = new ResizeObserver(([e]) => setCaja({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(escena.current);
    return () => ro.disconnect();
  }, []);
  const medidas = useMemo(() => {
    const { w, h } = caja;
    if (!w || !h) return null;
    const doble = w >= 900 && w / h > 1.2;
    if (doble) {
      const ph = Math.min(h - 24, ((w - 64) / 2) * RATIO);
      return { doble, ancho: Math.round(ph / RATIO), alto: Math.round(ph) };
    }
    let pw = Math.min(w - 28, 560);
    let ph = Math.min(h - 16, pw * 1.62);
    if (ph < pw * RATIO) pw = ph / RATIO;
    ph = Math.max(ph, pw * RATIO);
    return { doble, ancho: Math.round(pw), alto: Math.round(ph) };
  }, [caja]);

  // ---- el libro cerrado flota y se inclina hacia el puntero; abierto queda plano ----
  useEffect(() => {
    const el = giro.current; if (!el) return;
    const gsap = cargarGsap();
    if (prefiereMenosMovimiento()) { gsap.set(el, { rotationY: 0, rotationX: 0 }); return; }
    const entrar = () => gsap.fromTo(el, { rotationY: -28, rotationX: 8, y: 50, opacity: 0, scale: 0.94 }, { rotationY: cerradaRef.current ? TILT.ry : 0, rotationX: cerradaRef.current ? TILT.rx : 0, y: 0, opacity: 1, scale: 1, duration: 1.8, ease: "power3.out", delay: 0.1, onComplete: () => { if (!cerradaRef.current) gsap.set(el, { clearProps: "transform" }); } });
    if (document.documentElement.dataset.intro === "si") { gsap.set(el, { opacity: 0 }); addEventListener("intro:sale", entrar, { once: true }); } else entrar();
    const ry = gsap.quickTo(el, "rotationY", { duration: 1, ease: "power2.out" });
    const rx = gsap.quickTo(el, "rotationX", { duration: 1, ease: "power2.out" });
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const nx = e.clientX / innerWidth - 0.5, ny = e.clientY / innerHeight - 0.5;
      if (cerradaRef.current) { ry(TILT.ry + nx * 12); rx(TILT.rx - ny * 7); }
      
    };
    addEventListener("pointermove", mover, { passive: true });
    return () => { removeEventListener("pointermove", mover); };
  }, []);

  const alAbrir = useCallback(() => {
    sonarPagina();
    const el = giro.current; if (!el || prefiereMenosMovimiento()) return;
    cargarGsap().to(el, { rotationY: 0, rotationX: 0, duration: 1.1, ease: "power3.inOut", overwrite: "auto", onComplete: () => { cargarGsap().set(el, { clearProps: "transform" }); } });
  }, []);
  // flota solo cerrado; abierto queda quieto para poder leer
  useEffect(() => {
    const el = escena.current?.querySelector(".cl-flota"); if (!el || prefiereMenosMovimiento()) return;
    const gsap = cargarGsap();
    if (!cerrada) { gsap.to(el, { y: 0, duration: 0.6, ease: "power2.out", overwrite: true, onComplete: () => { gsap.set(el, { clearProps: "transform" }); } }); return; }
    const flota = gsap.to(el, { y: -10, duration: 3.6, ease: "sine.inOut", yoyo: true, repeat: -1, overwrite: true });
    return () => { flota.kill(); };
  }, [cerrada]);
  useEffect(() => {
    // al volver a la portada, el libro se inclina otra vez
    if (cerrada && giro.current && !prefiereMenosMovimiento()) cargarGsap().to(giro.current, { rotationY: TILT.ry, rotationX: TILT.rx, duration: 1.2, ease: "power3.out", delay: 0.6 });
  }, [cerrada]);

  // ---- teclado: solo con la cartilla en pantalla ----
  const visible = useRef(true);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { visible.current = e.intersectionRatio > 0.5; }, { threshold: [0, 0.5, 1] });
    if (raiz.current) io.observe(raiz.current);
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("textarea, input")) { if (e.key === "Escape") (e.target as HTMLElement).blur(); return; }
      if (e.key === "Escape") { if (visor) setVisor(null); else if (detalle) setDetalle(null); else if (indice) setIndice(false); return; }
      if (visor) { if (e.key === "ArrowRight") setVisor((v) => v && { ...v, i: (v.i + 1) % v.fotos.length }); if (e.key === "ArrowLeft") setVisor((v) => v && { ...v, i: (v.i - 1 + v.fotos.length) % v.fotos.length }); return; }
      if ((e.key === "/" || (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey))) && visible.current) { e.preventDefault(); setBuscando(true); return; }
      if (!visible.current || detalle || indice || buscandoRef.current) return;
      if (e.key === "ArrowRight") { e.preventDefault(); libro.current?.siguiente(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); libro.current?.anterior(); }
    };
    addEventListener("keydown", k);
    return () => { io.disconnect(); removeEventListener("keydown", k); };
  }, [visor, detalle, indice]);

  const onCambio = useCallback((i: number) => {
    setActual(i);
    history.replaceState(null, "", i ? `#p=${i + 1}` : location.pathname);
  }, []);

  const api = useMemo(() => ({
    ir: (i: number) => { libro.current?.ir(i); setIndice(false); },
    detalle: (d: Detalle) => setDetalle(d),
    ampliar: (fotos: Foto[], i: number) => setVisor({ fotos, i }),
    resaltado,
  }), [resaltado]);

  const sec = HOJAS[actual]?.sec ?? "";
  const ir = api.ir;

  return (
    <LibroCtx.Provider value={api}>
      <section ref={raiz} className={`cartilla ${cerrada ? "cerrada" : "abierta"}`} aria-label="Cartilla del I Congreso de Ediles de Popayán 2026">
        <div className="cl-fondo" aria-hidden="true">
          <img src={img(C.fotos.clausura.portada, 1280)} alt="" />
        </div>
        <h1 className="sr-only">Cartilla del I Congreso de Ediles de Popayán 2026</h1>

        <div ref={escena} className="cl-escena" onClick={(e) => { if (cerradaRef.current && !(e.target as HTMLElement).closest("button, a")) libro.current?.siguiente(); }}>
          <div className="cl-flota">
            <div ref={giro} className="cl-giro">
              {medidas ? <Libro ref={libro} total={TOTAL} doble={medidas.doble} ancho={medidas.ancho} alto={medidas.alto} inicial={inicio} onCambio={onCambio} onAbrir={alAbrir} /> : null}
            </div>
          </div>
          <span className="cl-sombra" aria-hidden="true" />
        </div>

        <div className="cl-pie">
          {cerrada ? (
            <div className="cl-invita">
              <button type="button" className="cl-abrir" onClick={() => libro.current?.siguiente()}>Abrir la cartilla</button>
              <a className="cl-pdf" href={PDF} download>Descargar PDF</a>
            </div>
          ) : (
            <div className="cl-barra">
              <button type="button" className="lr-b" onClick={() => libro.current?.anterior()} aria-label="Página anterior"><Icono n="izq" /></button>
              <button type="button" className="lr-b cl-sec" onClick={() => setIndice(true)} aria-label="Abrir el índice"><Icono n="indice" /><span className="txt">{sec}</span><span className="cl-n">{actual + 1}/{TOTAL}</span></button>
              <button type="button" className="lr-b" onClick={() => libro.current?.siguiente()} aria-label="Página siguiente"><Icono n="der" /></button>
              <button type="button" className="lr-b" onClick={() => setBuscando((b) => !b)} aria-expanded={buscando} aria-label="Buscar en la cartilla"><Icono n="buscar" /><span className="txt">Buscar</span></button>
              <button type="button" className="lr-b lr-solo-escritorio" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : raiz.current?.requestFullscreen?.())} aria-label="Pantalla completa"><Icono n="pantalla" /></button>
              <a className="lr-b lr-solo-escritorio" href={PDF} download aria-label="Descargar la cartilla en PDF"><Icono n="bajar" /></a>
            </div>
          )}
        </div>

      </section>

      <Buscador abierto={buscando} cerrar={() => setBuscando(false)} ir={(pag, edil) => { if (edil) setResaltado(edil); libro.current?.ir(pag); }} />
      <div className={`lr-velo ${indice || detalle ? "on" : ""}`} onClick={() => { setIndice(false); setDetalle(null); }} />
      <aside className={`lr-indice ${indice ? "on" : ""}`} aria-hidden={!indice} inert={!indice}>
        <header><h2>Índice</h2><button type="button" className="lr-b cl-x" onClick={() => setIndice(false)} aria-label="Cerrar índice"><Icono n="cerrar" /></button></header>
        <nav aria-label="Capítulos de la cartilla">
          {([["Portada", "portada"], ["Presentación", "presentacion"], ["Contenido", "indice"], ["El Congreso en cifras", "cifras"], ["Cronograma", "cronograma"]] as [string, string][]).map(([t, id]) => <button key={id} type="button" onClick={() => ir(IDX[id])}><span>{t}</span><span>{IDX[id] + 1}</span></button>)}
          {[1, 2, 3, 4].map((d) => (
            <div key={d}>
              <h3>Jornada {d} · {C.dias[String(d)].titulo}</h3>
              {d === 1 ? <button type="button" onClick={() => ir(IDX.instalacion)}><span>Instalación oficial</span><span>{IDX.instalacion + 1}</span></button> : null}
              {d === 2 ? <button type="button" onClick={() => ir(IDX.contraloria)}><span>Capacitación de la Contraloría</span><span>{IDX.contraloria + 1}</span></button> : null}
              {C.modulos.filter((m) => m.dia === d).map((m) => <button key={m.n} type="button" className={sec.startsWith(`Módulo ${m.n} `) ? "on" : ""} onClick={() => ir(IDX[`mod-${m.n}`])}><span>Módulo {m.n}. {m.corto}</span><span>{IDX[`mod-${m.n}`] + 1}</span></button>)}
            </div>
          ))}
          <h3>Cierre</h3>
          {([["Clausura y certificación", "clausura"], ["Ediles certificados", "certificados"], ["Bienestar y logística", "bienestar"], ["Directorio de ediles", "directorio"], ["Contraportada", "contraportada"]] as [string, string][]).map(([t, id]) => <button key={id} type="button" onClick={() => ir(IDX[id])}><span>{t}</span><span>{IDX[id] + 1}</span></button>)}
        </nav>
      </aside>

      {detalle ? (
        <div className="detalle" role="dialog" aria-modal="true" aria-labelledby="dt-t">
          <span className="asa" aria-hidden="true" />
          <header>
            <div><p className="ctx">{detalle.contexto}</p><h2 id="dt-t">{detalle.titulo}</h2></div>
            <button type="button" className="cerrar" onClick={() => setDetalle(null)} aria-label="Cerrar" autoFocus><Icono n="cerrar" /></button>
          </header>
          <div className="cuerpo">
            {detalle.lista
              ? <ol>{(detalle.html as string[]).map((s, k) => <li key={k} dangerouslySetInnerHTML={{ __html: s }} />)}</ol>
              : (Array.isArray(detalle.html) ? detalle.html : [detalle.html]).map((s, k) => <p key={k} dangerouslySetInnerHTML={{ __html: s }} />)}
          </div>
        </div>
      ) : null}

      {visor ? (
        <div className="visor" role="dialog" aria-modal="true" aria-label="Foto ampliada" onClick={(e) => { if (e.target === e.currentTarget) setVisor(null); }}>
          <figure><img src={img(visor.fotos[visor.i].src, 1920)} alt={visor.fotos[visor.i].cap} /></figure>
          <figcaption>{visor.fotos[visor.i].cap || " "} <span style={{ opacity: .6 }}>· {visor.i + 1} de {visor.fotos.length}</span></figcaption>
          <button type="button" className="lr-b v-cerrar" onClick={() => setVisor(null)} aria-label="Cerrar foto" autoFocus><Icono n="cerrar" /></button>
          {visor.fotos.length > 1 ? <>
            <button type="button" className="lr-b v-ant" onClick={() => setVisor({ ...visor, i: (visor.i - 1 + visor.fotos.length) % visor.fotos.length })} aria-label="Foto anterior"><Icono n="izq" /></button>
            <button type="button" className="lr-b v-sig" onClick={() => setVisor({ ...visor, i: (visor.i + 1) % visor.fotos.length })} aria-label="Foto siguiente"><Icono n="der" /></button>
          </> : null}
        </div>
      ) : null}
    </LibroCtx.Provider>
  );
}
