"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { C } from "@/lib/contenido";
import { HOJAS, PAG_EDIL } from "@/lib/paginas";
import { normalizar } from "@/lib/buscar";
import { Icono } from "../Icono";

type Resultado = { tipo: "edil"; n: number; t: string; d: string; pag: number } | { tipo: "cap"; t: string; d: string; pag: number };

// capítulos: la primera página de cada sección del libro
const CAPITULOS: Resultado[] = HOJAS.flatMap((h, i) => (i === 0 || HOJAS[i - 1].sec !== h.sec) && h.sec ? [{ tipo: "cap" as const, t: h.sec, d: "Capítulo", pag: i }] : []);
const COMUNAS = [...new Set(C.participantes.map((p) => p.comuna).filter(Boolean))].slice(0, 10);

/** Marca en el texto las partes que coinciden con la búsqueda. */
function Resalta({ texto, q }: { texto: string; q: string }) {
  const partes = normalizar(q).split(/\s+/).filter((x) => x.length > 1);
  if (!partes.length) return <>{texto}</>;
  const norm = normalizar(texto);
  const marcas = new Array(texto.length).fill(false);
  for (const p of partes) { let k = norm.indexOf(p); while (k >= 0) { for (let j = k; j < k + p.length; j++) marcas[j] = true; k = norm.indexOf(p, k + 1); } }
  const out: React.ReactNode[] = []; let buf = ""; let on = marcas[0];
  [...texto].forEach((ch, k) => { if (marcas[k] !== on) { out.push(on ? <mark key={k}>{buf}</mark> : buf); buf = ""; on = marcas[k]; } buf += ch; });
  out.push(on ? <mark key="f">{buf}</mark> : buf);
  return <>{out}</>;
}

export function Buscador({ abierto, cerrar, ir }: { abierto: boolean; cerrar: () => void; ir: (pag: number, edil?: number) => void }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLUListElement>(null);

  const res = useMemo<Resultado[]>(() => {
    const t = normalizar(q);
    if (t.length < 2) return [];
    const partes = t.split(/\s+/);
    const coincide = (s: string) => { const n = normalizar(s); return partes.every((x) => n.includes(x)); };
    const ediles: Resultado[] = C.participantes.filter((p) => coincide(p.nombre + " " + p.comuna)).slice(0, 7).map((p) => ({ tipo: "edil", n: p.n, t: p.nombre, d: p.comuna || "Popayán", pag: PAG_EDIL[p.n] }));
    const caps = CAPITULOS.filter((c) => coincide(c.t)).slice(0, 4);
    return [...caps, ...ediles];
  }, [q]);

  useEffect(() => { setSel(0); }, [q]);
  useEffect(() => {
    if (!abierto) return;
    const t = setTimeout(() => input.current?.focus(), 60);
    window.dispatchEvent(new Event("lenis:parar"));
    return () => { clearTimeout(t); window.dispatchEvent(new Event("lenis:seguir")); };
  }, [abierto]);
  useEffect(() => { lista.current?.querySelector<HTMLElement>(`[data-k="${sel}"]`)?.scrollIntoView({ block: "nearest" }); }, [sel]);

  const elegir = (r: Resultado) => { ir(r.pag, r.tipo === "edil" ? r.n : undefined); cerrar(); };
  const tecla = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(res.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === "Enter" && res[sel]) { e.preventDefault(); elegir(res[sel]); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); cerrar(); }
  };

  if (!abierto) return null;
  return (
    <div className="bx" role="dialog" aria-modal="true" aria-label="Buscar en la cartilla" onMouseDown={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className="bx-panel">
        <div className="bx-campo">
          <Icono n="buscar" />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={tecla} placeholder="Busca tu nombre, tu comuna o un módulo" autoComplete="off" spellCheck={false}
            role="combobox" aria-expanded={res.length > 0} aria-controls="bx-lista" aria-activedescendant={res[sel] ? `bx-${sel}` : undefined} />
          <button type="button" className="bx-esc" onClick={cerrar} aria-label="Cerrar búsqueda">Esc</button>
        </div>
        {q.trim().length < 2 ? (
          <div className="bx-vacio">
            <p>Prueba con una comuna</p>
            <div className="bx-chips">{COMUNAS.map((c, k) => <button key={c} type="button" style={{ "--k": k } as React.CSSProperties} onClick={() => setQ(c)}>{c}</button>)}</div>
          </div>
        ) : res.length ? (
          <ul id="bx-lista" ref={lista} className="bx-lista" role="listbox">
            {res.map((r, k) => (
              <li key={r.tipo + r.t + k} id={`bx-${k}`} role="option" aria-selected={k === sel} data-k={k} style={{ "--k": k } as React.CSSProperties}>
                <button type="button" className={k === sel ? "on" : ""} onMouseEnter={() => setSel(k)} onClick={() => elegir(r)}>
                  <span className={`bx-ico ${r.tipo}`}><Icono n={r.tipo === "edil" ? "buscar" : "libro"} /></span>
                  <span className="bx-txt"><b><Resalta texto={r.t} q={q} /></b><small>{r.tipo === "edil" ? <Resalta texto={r.d} q={q} /> : r.d}</small></span>
                  <span className="bx-pag">pág. {r.pag + 1}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="bx-nada">No hay coincidencias para «{q}». Revisa la ortografía o busca solo el apellido.</p>
        )}
        <footer className="bx-pie"><span><kbd>↑</kbd><kbd>↓</kbd> moverse</span><span><kbd>Enter</kbd> abrir</span><span>{C.participantes.length} ediles en el directorio</span></footer>
      </div>
    </div>
  );
}
