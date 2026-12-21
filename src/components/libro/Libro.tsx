"use client";
import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react";
import { gsap } from "gsap";
import { Pagina } from "./Paginas";

export type LibroHandle = { siguiente: () => void; anterior: () => void; ir: (i: number) => void };
type Props = {
  total: number;
  doble: boolean;
  ancho: number; // ancho de UNA página en px
  alto: number;
  inicial?: number;
  onCambio?: (i: number) => void;
  /** Se llama cuando la tapa empieza a abrirse (sale del pliego 0). */
  onAbrir?: () => void;
  ref?: Ref<LibroHandle>;
};

type Vuelo = { dir: 1 | -1; desde: number; hasta: number };
const INTERACTIVO = "button, a, input, textarea, select, label, [role=tab]";

/** Libro con hojas que giran en 3D. Solo se montan las páginas visibles y la hoja en vuelo. */
export function Libro({ total, doble, ancho, alto, inicial = 0, onCambio, onAbrir, ref }: Props) {
  // "pos": pliego (modo doble) o página (modo simple)
  const aPos = useCallback((i: number) => (doble ? Math.floor((i + 1) / 2) : i), [doble]);
  const max = doble ? Math.floor(total / 2) : total - 1;
  const [pos, setPos] = useState(() => aPos(inicial));
  const [vuelo, setVuelo] = useState<Vuelo | null>(null);
  const hoja = useRef<HTMLDivElement>(null);
  const sombraA = useRef<HTMLDivElement>(null);
  const sombraB = useRef<HTMLDivElement>(null);
  const sombraBajo = useRef<HTMLDivElement>(null);
  const prog = useRef({ p: 0 });
  const tween = useRef<gsap.core.Tween | null>(null);
  const animarIdx = useRef<number>(-1);
  const posRef = useRef(pos); posRef.current = pos;
  const vueloRef = useRef(vuelo); vueloRef.current = vuelo;
  const raiz = useRef<HTMLDivElement>(null);
  const reducido = useRef(false);

  useEffect(() => { reducido.current = matchMedia("(prefers-reduced-motion: reduce)").matches; }, []);

  // al cambiar de modo (girar el celular) se conserva la página
  const ultimoDoble = useRef(doble);
  useEffect(() => {
    if (ultimoDoble.current === doble) return;
    const pagina = ultimoDoble.current ? Math.max(0, posRef.current * 2 - 1) : posRef.current;
    ultimoDoble.current = doble;
    setVuelo(null);
    setPos(doble ? Math.floor((pagina + 1) / 2) : pagina);
  }, [doble]);

  const primeraVisible = useCallback((p: number) => (doble ? Math.max(0, p * 2 - 1) : p), [doble]);
  useEffect(() => { onCambio?.(primeraVisible(pos)); }, [pos, primeraVisible, onCambio]);

  // páginas por pliego
  const izq = (p: number) => (doble ? p * 2 - 1 : -1);
  const der = (p: number) => (doble ? p * 2 : p);

  // ---- dibujo de la hoja según el progreso ----
  const pintar = useCallback(() => {
    const v = vueloRef.current; const el = hoja.current; if (!v || !el) return;
    const p = prog.current.p;
    const ang = v.dir > 0 ? -180 * p : -180 * (1 - p);
    const t = Math.abs(ang) / 180; // 0 plana a la derecha, 1 plana a la izquierda
    const alza = Math.sin(t * Math.PI); // 0..1..0
    el.style.transform = `rotateY(${ang}deg) translateZ(${alza * 3}px)`;
    el.style.setProperty("--alza", String(alza));
    // la cara que mira a la luz se aclara; la que se aleja se oscurece desde el lomo
    if (sombraA.current) sombraA.current.style.opacity = String(Math.min(.7, t * 1.1));
    if (sombraB.current) sombraB.current.style.opacity = String(Math.min(.7, (1 - t) * 1.1));
    if (sombraBajo.current) {
      const cubre = v.dir > 0 ? 1 - t : t; // cuánto tapa la hoja a la página de abajo
      sombraBajo.current.style.opacity = String(Math.min(1, cubre * 1.4) * 0.9);
      sombraBajo.current.style.setProperty("--borde", `${(1 - t) * 100}%`);
    }
  }, []);

  useLayoutEffect(() => { if (vuelo) pintar(); }, [vuelo, pintar]);

  const terminar = useCallback((v: Vuelo, completo: boolean) => {
    tween.current = null;
    setVuelo(null);
    if (completo) setPos(v.hasta);
  }, []);

  const animarA = useCallback((v: Vuelo, destino: 0 | 1, dur?: number) => {
    tween.current?.kill();
    const d = reducido.current ? 0.01 : dur ?? (destino ? 0.85 * (1 - prog.current.p * 0.55) : 0.35 + prog.current.p * 0.3);
    tween.current = gsap.to(prog.current, {
      p: destino, duration: d, ease: destino ? (prog.current.p > 0.02 ? "power2.out" : "power2.inOut") : "power3.out",
      onUpdate: pintar, onComplete: () => terminar(v, destino === 1),
    });
  }, [pintar, terminar]);

  const volar = useCallback((hasta: number, arrastre = false) => {
    const desde = posRef.current;
    hasta = Math.max(0, Math.min(max, hasta));
    if (hasta === desde || vueloRef.current) return null;
    const v: Vuelo = { dir: hasta > desde ? 1 : -1, desde, hasta };
    animarIdx.current = v.dir > 0 ? der(hasta) : (doble ? izq(hasta) : hasta);
    prog.current.p = 0;
    vueloRef.current = v;
    if (desde === 0 && v.dir > 0) onAbrir?.();
    setVuelo(v);
    if (!arrastre) requestAnimationFrame(() => animarA(v, 1));
    return v;
  }, [max, animarA, doble, onAbrir]); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    siguiente: () => { volar(posRef.current + 1); },
    anterior: () => { volar(posRef.current - 1); },
    ir: (i: number) => { volar(aPos(i)); },
  }), [volar, aPos]);

  // ---- arrastre con el dedo o el ratón ----
  useEffect(() => {
    const el = raiz.current; if (!el) return;
    let x0 = 0, y0 = 0, t0 = 0, activo = false, arrastrando: Vuelo | null = null, idPuntero = -1;
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest(INTERACTIVO) || vueloRef.current) return;
      x0 = e.clientX; y0 = e.clientY; t0 = performance.now(); activo = true; arrastrando = null; idPuntero = e.pointerId;
    };
    const move = (e: PointerEvent) => {
      if (!activo || e.pointerId !== idPuntero) return;
      const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!arrastrando) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) { if (Math.abs(dy) > 14) activo = false; return; }
        arrastrando = volar(posRef.current + (dx < 0 ? 1 : -1), true);
        if (!arrastrando) { activo = false; return; }
        try { el.setPointerCapture(e.pointerId); } catch {}
      }
      prog.current.p = Math.max(0, Math.min(1, Math.abs(dx) / (ancho * (doble ? 1.6 : 1.1))));
      pintar();
    };
    const up = (e: PointerEvent) => {
      if (!activo || e.pointerId !== idPuntero) return;
      activo = false;
      const v = arrastrando; arrastrando = null;
      if (!v) return;
      const dt = Math.max(1, performance.now() - t0);
      const vel = Math.abs(e.clientX - x0) / dt; // px/ms
      animarA(v, prog.current.p > 0.28 || vel > 0.45 ? 1 : 0);
    };
    el.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [volar, pintar, animarA, ancho, doble]);

  // ---- qué se ve en cada capa ----
  let fijaIzq = -1, fijaDer = -1, caraA = -1, caraB = -1;
  if (doble) {
    if (!vuelo) { fijaIzq = izq(pos); fijaDer = der(pos); }
    else if (vuelo.dir > 0) { fijaIzq = izq(vuelo.desde); fijaDer = der(vuelo.hasta); caraA = der(vuelo.desde); caraB = izq(vuelo.hasta); }
    else { fijaIzq = izq(vuelo.hasta); fijaDer = der(vuelo.desde); caraA = der(vuelo.hasta); caraB = izq(vuelo.desde); }
  } else {
    if (!vuelo) fijaDer = pos;
    else if (vuelo.dir > 0) { fijaDer = vuelo.hasta; caraA = vuelo.desde; }
    else { fijaDer = vuelo.desde; caraA = vuelo.hasta; }
  }
  const valida = (i: number) => i >= 0 && i < total;

  // desplaza el libro para centrar la portada o la contraportada cuando van solas
  const pliegoVisible = vuelo ? vuelo.hasta : pos;
  const tapa = pliegoVisible === 0 || (!!vuelo && (vuelo.desde === 0 || vuelo.hasta === 0));
  const contra = doble && total % 2 === 0 && (pliegoVisible === max || (!!vuelo && (vuelo.desde === max || vuelo.hasta === max)));
  const frac = Math.max(0, Math.min(1, (vuelo ? vuelo.hasta : pos) / Math.max(1, max)));
  const G = Math.round(Math.max(8, ancho * 0.042));
  const corrimiento = doble ? (pliegoVisible === 0 ? -ancho / 2 : pliegoVisible === max && total % 2 === 0 ? ancho / 2 : 0) : 0;

  return (
    <div
      ref={raiz}
      className={`libro ${doble ? "doble" : "simple"} ${vuelo ? "volando" : ""} ${tapa ? "en-tapa" : ""} ${contra ? "en-contra" : ""} ${pliegoVisible === 0 && !vuelo ? "cerrado" : ""}`}
      style={{ width: doble ? ancho * 2 : ancho, height: alto, transform: `translateX(${corrimiento}px)`, ["--g" as string]: `${G}px` }}
    >
      <div className="l-tabla" aria-hidden="true" />
      {doble ? <div className={`l-pila izq ${tapa || contra ? "oculta" : ""}`} style={{ width: Math.max(2, frac * G) }} aria-hidden="true" /> : null}
      <div className={`l-pila der ${tapa || contra ? "oculta" : ""}`} style={{ width: Math.max(2, (1 - frac) * G) }} aria-hidden="true" />
      {doble ? (
        <div className={`l-slot izq ${valida(fijaIzq) ? "" : "vacio"}`}>{valida(fijaIzq) ? <Slot i={fijaIzq} animar={animarIdx} /> : null}{!vuelo && pos > 0 && valida(fijaIzq) ? <button type="button" className="l-esquina izq" onClick={() => volar(posRef.current - 1)} aria-label="Página anterior"><span /></button> : null}</div>
      ) : null}
      {(pos === 0 && !vuelo) || (vuelo && vuelo.desde === 0 && vuelo.dir > 0) || (vuelo && vuelo.hasta === 0) ? (
        <div className={`l-grosor ${pos === 0 && !vuelo ? "" : "sale"}`} aria-hidden="true"><i className="g-tras" /><i className="g-canto" /><i className="g-arriba" /><i className="g-abajo" /></div>
      ) : null}
      {contra && !vuelo && pos === max ? <div className="l-grosor atras" aria-hidden="true"><i className="g-tras" /><i className="g-canto" /><i className="g-arriba" /><i className="g-abajo" /></div> : null}
      <div className={`l-slot der ${valida(fijaDer) ? "" : "vacio"}`}>
        {valida(fijaDer) ? <Slot i={fijaDer} animar={animarIdx} /> : null}
        {!vuelo && pos < max ? <button type="button" className="l-esquina der" onClick={() => volar(posRef.current + 1)} aria-label="Pasar la página"><span /></button> : null}
        <div ref={sombraBajo} className="l-sombra-bajo" style={{ opacity: 0 }} />
      </div>
      {doble && valida(fijaIzq) && valida(fijaDer) ? <div className="l-lomo" aria-hidden="true" /> : null}
      {vuelo ? (
        <div ref={hoja} className="l-hoja" aria-hidden="true">
          <div className="cara a">{valida(caraA) ? <Pagina i={caraA} /> : <div className="pg vacia" />}<div ref={sombraA} className="l-sombra" /></div>
          <div className="cara b">{valida(caraB) ? <Pagina i={caraB} /> : <div className="pg reverso" />}<div ref={sombraB} className="l-sombra" /></div>
        </div>
      ) : null}
    </div>
  );
}

/** Página fija. Anima sus piezas (.rv) solo cuando aparece revelada por una hoja. */
function Slot({ i, animar }: { i: number; animar: React.RefObject<number> }) {
  const r = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (animar.current !== i || !r.current) return;
    animar.current = -1;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = r.current.querySelectorAll(".rv");
    gsap.fromTo(els, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.045, ease: "power2.out", delay: 0.25, clearProps: "transform,opacity" });
  }, [i, animar]);
  return <div ref={r} className="l-pag" data-i={i}><Pagina i={i} /></div>;
}
