"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { C, img, srcset, type Foto, type Modulo } from "@/lib/contenido";
import { HOJAS, IDX, type Hoja, type Seg } from "@/lib/paginas";
import { useLibro } from "./contexto";

const H = (html: string) => ({ __html: html });
const dos = (n: number) => String(n).padStart(2, "0");
/** "Etiqueta: texto" → etiqueta en negrita (entrada corrida, como en un diccionario). */
const corrida = (html: string) => {
  const k = html.indexOf(":");
  if (k < 3 || k > 64 || html.slice(0, k).includes("<")) return html;
  return `<b>${html.slice(0, k + 1)}</b>${html.slice(k + 1)}`;
};
const inicial = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").charAt(0).toUpperCase();

function Imagen({ f, sizes = "(max-width: 760px) 100vw, 50vw", className = "", eager = false }: { f: Foto | string; sizes?: string; className?: string; eager?: boolean }) {
  const k = typeof f === "string" ? f : f.src;
  const alt = typeof f === "string" ? "" : f.cap;
  return <img className={className} src={img(k)} srcSet={srcset(k)} sizes={sizes} alt={alt} loading={eager ? "eager" : "lazy"} decoding={eager ? "sync" : "async"} draggable={false} />;
}

function Ampliable({ fotos, i, sizes, className = "" }: { fotos: Foto[]; i: number; sizes?: string; className?: string }) {
  const { ampliar } = useLibro();
  const f = fotos[i];
  return (
    <button type="button" className={`ph ${className}`} onClick={() => ampliar(fotos, i)} aria-label={`Ampliar foto${f.cap ? ": " + f.cap : ""}`}>
      <Imagen f={f} sizes={sizes} />
    </button>
  );
}

function Pie({ i, sec, claro = false }: { i: number; sec: string; claro?: boolean }) {
  const par = i % 2 === 1; // izquierda
  return (
    <footer className={`pg-pie ${par ? "izq" : "der"} ${claro ? "claro" : ""}`}>
      <span className="pg-sec">{sec}</span>
      <span className="pg-num">{i + 1}</span>
    </footer>
  );
}

/** Cabecera corrida de revista: número de módulo en el borde exterior, rúbrica y filete. */
function Cab({ i, h, rubro }: { i: number; h: Hoja; rubro: string }) {
  const m = "m" in h ? (h as { m: Modulo }).m : null;
  return (
    <header className={`r-cab ${i % 2 === 1 ? "izq" : "der"}`}>
      {m ? <span className="r-cab-m">{dos(m.n)}</span> : null}
      <span className="r-cab-r">{m ? <b>{m.corto}</b> : null}{rubro}</span>
    </header>
  );
}

/** Página de texto con cabecera corrida y folio. */
function Plana({ i, h, rubro, clase = "", children, fuera }: { i: number; h: Hoja; rubro: string; clase?: string; children: React.ReactNode; fuera?: React.ReactNode }) {
  const cuerpo = useRef<HTMLDivElement>(null);
  // Ajuste fino: si el texto no cabe (letras, tamaño de pantalla), se reduce un poco el cuerpo de letra.
  useLayoutEffect(() => {
    const el = cuerpo.current; if (!el) return;
    const ajustar = () => {
      el.style.setProperty("--ajuste", "1");
      for (let f = 0.97; el.scrollHeight > el.clientHeight + 1 && f >= 0.81; f -= 0.03) el.style.setProperty("--ajuste", f.toFixed(2));
    };
    ajustar();
    const ro = new ResizeObserver(ajustar); ro.observe(el);
    document.fonts?.ready.then(ajustar);
    return () => ro.disconnect();
  }, []);
  return (
    <div className={`pg r-pg ${clase}`}>
      <div className="pg-in r-in">
        <Cab i={i} h={h} rubro={rubro} />
        <div ref={cuerpo} className="r-cuerpo">{children}</div>
        {fuera}
      </div>
      <Pie i={i} sec={h.sec} />
    </div>
  );
}

const Titulo = ({ t, parte, clase = "" }: { t: string; parte?: string; clase?: string }) => (
  <h2 className={`r-t rv ${clase}`}>{t}{parte ? <span className="r-parte">{parte}</span> : null}</h2>
);

const Logos = ({ clase = "" }: { clase?: string }) => (
  <div className={`logos ${clase}`}>
    <img src="/logos/alcaldia-secretaria.png" alt="Alcaldía de Popayán · Secretaría de Gobierno" />
    <img src="/logos/uniautonoma-blanco.png" alt="Uniautónoma del Cauca" />
    <img src="/logos/congreso.png" alt="1.er Congreso de Ediles 2026" />
  </div>
);

/* ---------------- portada (también se usa en el libro 3D de la portada del sitio) ---------------- */
const PORTADA = { src: "img/portada-hd", cap: "Ediles certificados en la clausura del I Congreso" };

export function Portada({ eager = false }: { eager?: boolean }) {
  return (
    <div className="pg portada">
      <div className="po-foto"><Imagen f={PORTADA} sizes="(max-width: 760px) 100vw, 50vw" eager={eager} /></div>
      <div className="po-velo" aria-hidden="true" />
      <img className="po-logo" src="/logos/logo-portal.svg" alt="Uniautónoma del Cauca" />
      <p className="po-fecha">Popayán<br />Diciembre 2026</p>
      <h2 className="po-t"><span className="po-a">I Congreso de</span><b>Ediles</b><span className="po-b">de Popayán 2026</span></h2>
      <p className="po-sello" aria-hidden="true"><b>32</b>horas<br />académicas</p>
      <div className="po-linea">
        <p className="po-l1">Cartilla de memoria académica</p>
        <p className="po-l2">Ocho módulos para quienes gobiernan desde el barrio y la vereda</p>
      </div>
      <Logos clase="po-logos" />
    </div>
  );
}

/* ---------------- módulo ---------------- */
/** Pliego de apertura, izquierda: la foto del módulo a sangre con el número de capítulo. */
function AperturaFoto({ i, m }: { i: number; m: Modulo }) {
  return (
    <div className={`pg ap-foto ${m.foto ? "" : "sin"}`}>
      {m.foto ? <Imagen f={m.foto} sizes="(max-width: 760px) 95vw, 45vw" className="ap-img" /> : null}
      <div className="ap-velo" aria-hidden="true" />
      <ol className="ap-prog rv" aria-label={`Módulo ${m.n} de 8`}>
        {C.modulos.map((x) => <li key={x.n} className={x.n === m.n ? "on" : x.n < m.n ? "ya" : ""}>{dos(x.n)}</li>)}
      </ol>
      {m.foto ? <p className="ap-cap">{m.foto.cap}</p> : <p className="ap-cap">{m.sede} · {m.fecha}</p>}
      <p className="ap-marca rv"><span>Módulo</span><b>{dos(m.n)}</b></p>
      <Pie i={i} sec="" claro />
    </div>
  );
}

/** Pliego de apertura, derecha: portadilla del capítulo. */
function Apertura({ i, h, m }: { i: number; h: Hoja; m: Modulo }) {
  const k = m.titulo.indexOf(" (");
  const t = k > 0 ? m.titulo.slice(0, k) : m.titulo;
  const ley = k > 0 ? m.titulo.slice(k + 2).replace(/\)$/, "") : "";
  return (
    <div className="pg r-pg apertura">
      <div className="pg-in r-in">
        <Cab i={i} h={h} rubro={`Jornada ${m.dia} · ${m.fecha}`} />
        <p className="ap-k rv"><b>Módulo {dos(m.n)}</b><span>de 08</span></p>
        <h2 className={`ap-t rv ${t.length > 48 ? "largo" : ""}`}>{t}</h2>
        {ley ? <p className="ap-ley rv">{ley}</p> : null}
        <p className="ap-frase rv">{m.frase}</p>
        <p className="ap-doc rv"><span>Docente</span>{m.docente}</p>
        <dl className="ap-ficha rv">
          <div><dt>Fecha</dt><dd>{m.fecha}</dd></div>
          <div><dt>Horario</dt><dd>{m.hora}</dd></div>
          <div><dt>Sede</dt><dd>{m.sede}</dd></div>
        </dl>
      </div>
      <Pie i={i} sec={h.sec} />
    </div>
  );
}

function Ruta({ i, h, m }: { i: number; h: Hoja; m: Modulo }) {
  return (
    <Plana i={i} h={h} rubro="Objetivo y ruta" clase="ru-pg">
      <section className="ru-obj rv">
        <h2 className="r-k">Objetivo del módulo</h2>
        <p dangerouslySetInnerHTML={H(m.objetivo)} />
      </section>
      <section className="ru-ruta">
        <h3 className="r-k rv">Ruta del módulo</h3>
        <ol>{m.ruta.map((r, k) => <li key={k} className="rv"><span className="ru-n" aria-hidden="true">{dos(k + 1)}</span><p dangerouslySetInnerHTML={H(r)} /></li>)}</ol>
      </section>
    </Plana>
  );
}

function Ideas({ i, h, p }: { i: number; h: Hoja; p: Extract<Hoja, { k: "ideas" }> }) {
  const { detalle } = useLibro();
  const n = p.items.length;
  // la primera página va en retícula; la continuación cambia de ritmo para que el pliego no se repita
  const forma = p.desde === 0 && n === 4 ? "reticula" : n === 3 ? "destacada" : "filas";
  return (
    <Plana i={i} h={h} rubro="Ideas clave" clase={`id-pg id-${forma}`}>
      <Titulo t="Ideas clave" parte={p.parte} />
      <div className={`ideas n${n}`}>
        {p.items.map((it, k) => (
          <button key={k} type="button" className={`idea rv ${k === 0 ? "i0" : ""}`} onClick={() => detalle({ titulo: it.t, contexto: `Módulo ${p.m.n} · Idea clave`, html: it.html })}>
            <span className="id-n" aria-hidden="true">{dos(p.desde + k + 1)}</span>
            <span className="id-c">
              <b>{it.t}</b>
              <span className="ex">{it.ex}</span>
              <span className="r-mas">Leer completa</span>
            </span>
          </button>
        ))}
      </div>
    </Plana>
  );
}

const SEG_T: Record<Seg["t"], string> = { pp: "Paso a paso", dt: "Datos y cifras", nm: "Normas que debes conocer", gl: "Glosario" };
const SEG_R: Record<Seg["t"], string> = { pp: "Paso a paso", dt: "Datos y cifras", nm: "Marco normativo", gl: "Glosario" };

/** Página de consulta: paso a paso, datos, normas y glosario fluyen uno tras otro. */
function Consulta({ i, h, p }: { i: number; h: Hoja; p: Extract<Hoja, { k: "consulta" }> }) {
  const { detalle } = useLibro();
  const m = p.m;
  return (
    <Plana i={i} h={h} rubro={SEG_R[p.segs[0].t]} clase="cs-pg">
      {p.segs.map((s, si) => {
        const t = <Titulo t={SEG_T[s.t]} parte={s.sigue ? "continúa" : ""} clase={si > 0 ? "medio" : s.sigue ? "chico" : ""} />;
        if (s.t === "pp") return (
          <section key={si} className="cs-seg">
            {t}
            <div className={`pp n${s.procs.length}`}>
              {s.procs.map((pr, k) => (
                <section key={k} className="pp-proc rv">
                  <button type="button" className="pp-h" onClick={() => detalle({ titulo: pr.t, contexto: `Módulo ${m.n} · Paso a paso`, html: pr.steps, lista: true })}>
                    <span className="pp-n">{dos(s.desde + k + 1)}</span>
                    <b>{pr.t}</b>
                    <span className="pp-cuenta">{pr.steps.length} pasos</span>
                  </button>
                  <ol className="pp-pasos">{pr.steps.map((st, j) => <li key={j} dangerouslySetInnerHTML={H(corrida(st))} />)}</ol>
                </section>
              ))}
            </div>
          </section>
        );
        if (s.t === "dt") return (
          <section key={si} className="cs-seg">
            {t}
            <ol className="dt">
              {s.rows.map((d, k) => <li key={k} className="rv"><span className="dt-n" aria-hidden="true">{dos(s.desde + k + 1)}</span><p dangerouslySetInnerHTML={H(corrida(d))} /></li>)}
            </ol>
          </section>
        );
        if (s.t === "nm") return (
          <section key={si} className="cs-seg">
            {t}
            <dl className="nm">{s.rows.map((r, k) => <div key={k} className="nm-f rv"><dt>{r.a}</dt><dd dangerouslySetInnerHTML={H(r.b)} /></div>)}</dl>
          </section>
        );
        return (
          <section key={si} className="cs-seg">
            {t}
            <dl className="gl">
              {s.rows.map((g, k) => {
                const L = inicial(g.t);
                const nueva = k === 0 || inicial(s.rows[k - 1].t) !== L;
                return (
                  <div key={k} className={`gl-e rv ${nueva ? "nueva" : ""}`}>
                    <span className="gl-l" aria-hidden="true">{nueva ? L : ""}</span>
                    <div><dt>{g.t}</dt> <dd>{g.d}</dd></div>
                  </div>
                );
              })}
            </dl>
          </section>
        );
      })}
    </Plana>
  );
}

function Cuaderno({ clave, pregunta, n }: { clave: string; pregunta: string; n?: number }) {
  const [v, setV] = useState("");
  useEffect(() => { try { setV(localStorage.getItem("cuaderno:" + clave) || ""); } catch {} }, [clave]);
  return (
    <label className="q rv">
      {n ? <span className="q-n" aria-hidden="true">{n}</span> : null}
      <span className="q-t">{pregunta}</span>
      <textarea value={v} placeholder="Escribe aquí…" aria-label={pregunta}
        onChange={(e) => { setV(e.target.value); try { localStorage.setItem("cuaderno:" + clave, e.target.value); } catch {} }} />
    </label>
  );
}

function Taller({ i, h, m, conCita }: { i: number; h: Hoja; m: Modulo; conCita: boolean }) {
  const { detalle } = useLibro();
  const cita = conCita && m.destacada;
  const largo = m.taller.join("").length;
  return (
    <Plana i={i} h={h} rubro="Taller" clase={`ta-pg ${cita ? "con-cita" : ""} ${largo > 1150 ? "largo" : largo < 960 ? "corto" : ""}`}>
      <p className="r-k rv">Caso o taller</p>
      <h2 className="r-t ta-t rv">Así se trabajó en el aula</h2>
      <div className="ta-txt rv">{m.taller.map((t, k) => <p key={k} dangerouslySetInnerHTML={H(t)} />)}</div>
      {cita ? <blockquote className="ta-cita rv"><p>{m.destacada}</p><cite>{m.docente}</cite></blockquote> : null}
      <button type="button" className="r-mas ta-mas rv" onClick={() => detalle({ titulo: "Así se trabajó en el aula", contexto: `Módulo ${m.n} · Caso o taller`, html: m.taller })}>Abrir en modo lectura</button>
    </Plana>
  );
}

function Reflexion({ i, h, m }: { i: number; h: Hoja; m: Modulo }) {
  return (
    <Plana i={i} h={h} rubro="Cuaderno de trabajo" clase="rf-pg">
      <Titulo t="Para reflexionar" />
      <p className="r-ayuda rv">Escribe sobre las líneas. Tus respuestas se guardan solo en este dispositivo.</p>
      <div className="rf">{m.preguntas.map((q, k) => <Cuaderno key={k} n={k + 1} clave={`m${m.n}-q${k}`} pregunta={q} />)}</div>
    </Plana>
  );
}

function Cita({ i, m }: { i: number; m: Modulo }) {
  return (
    <div className={`pg cita ${m.destacada.length > 100 ? "larga" : ""}`}>
      <div className="pg-in">
        <p className="ci-k rv"><b>{dos(m.n)}</b>{m.corto}</p>
        <span className="ci-comilla" aria-hidden="true">“</span>
        <blockquote className="rv"><p>{m.destacada}</p><cite><b>{m.docente}</b>Docente · Módulo {m.n}</cite></blockquote>
      </div>
      <Pie i={i} sec="" />
    </div>
  );
}

function Laminas({ i, h, m }: { i: number; h: Hoja; m: Modulo }) {
  const n = m.laminas.length;
  return (
    <Plana i={i} h={h} rubro="Láminas" clase="la-pg">
      <Titulo t="Láminas del módulo" />
      <div className={`la n${n}`}>
        {m.laminas.map((l, k) => (
          <figure key={k} className={`rv la-${k}`}>
            <Ampliable fotos={m.laminas} i={k} sizes={k === 0 ? "(max-width: 760px) 95vw, 45vw" : "(max-width: 760px) 45vw, 20vw"} />
            <figcaption><b>Lámina {dos(k + 1)}</b>{l.cap}</figcaption>
          </figure>
        ))}
      </div>
    </Plana>
  );
}


/* ---------------- preliminares ---------------- */
function Guarda({ i }: { i: number }) {
  return (
    <div className="pg guarda" data-i={i}>
      <div className="pg-in gu-in">
        <p className="gu-k rv">Créditos</p>
        <h2 className="gu-t rv">Alcaldía de Popayán y Uniautónoma del Cauca</h2>
        <p className="gu-sub rv">Convenio de cooperación para la formación de los ediles del municipio.</p>
        <div className="gu-s rv">
          <h3>Autoridades</h3>
          <ul>{C.autoridades.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul>
        </div>
        <div className="gu-s rv">
          <h3>Equipo académico</h3>
          <ul>{C.docentes.map(([a, b]) => <li key={a}><b>{a}</b><span>{b}</span></li>)}</ul>
        </div>
      </div>
      <Logos clase="pie-logos" />
    </div>
  );
}

function Presentacion({ i, h }: { i: number; h: Hoja }) {
  const f = C.fotos.presentacion;
  return (
    <Plana i={i} h={h} rubro="Presentación" clase="pre-pg" fuera={
      <div className={`pre-fotos rv n${f.length}`}>{f.map((x, k) => <figure key={k}><Ampliable fotos={f} i={k} sizes="(max-width: 760px) 50vw, 25vw" /></figure>)}</div>
    }>
      <h2 className="r-t pre-t rv">Una escuela para quienes gobiernan desde el barrio</h2>
      <p className="pre-lead rv">Las Juntas Administradoras Locales son la forma de gobierno más cercana a la gente: el lugar donde la necesidad de una vereda o de un barrio se convierte en propuesta, presupuesto y obra.</p>
      <div className="pre-cols rv">
        <p>El I Congreso de Ediles de Popayán 2026 nació del convenio entre la Secretaría de Gobierno Municipal y la Corporación Universitaria Autónoma del Cauca para fortalecer las capacidades técnicas, jurídicas, administrativas y de liderazgo de los ediles del municipio.</p>
        <p>Durante cuatro jornadas recorrieron ocho módulos y 32 horas académicas. Esta cartilla es la memoria de ese proceso, pensada para volver a ella antes de una sesión, un derecho de petición o un debate de control político.</p>
      </div>
    </Plana>
  );
}

function Indice({ i, h }: { i: number; h: Hoja }) {
  const { ir } = useLibro();
  const fila = (t: string, id: string, o: { k?: string; sub?: string } = {}) => (
    <button key={id} type="button" className="ix rv" onClick={() => ir(IDX[id])}>
      <span className="ix-p">{IDX[id] + 1}</span>
      <span className="ix-t">{o.k ? <small className="ix-k">{o.k}</small> : null}<b>{t}</b>{o.sub ? <small>{o.sub}</small> : null}</span>
    </button>
  );
  const mod = (n: number) => { const m = C.modulos[n - 1]; return fila(m.corto, `mod-${n}`, { k: `Módulo ${dos(n)}`, sub: m.docente }); };
  const dia = (n: string, t: string) => <h3 className="ix-d rv"><b>{n}</b><span>{t}</span></h3>;
  return (
    <Plana i={i} h={h} rubro="Contenido" clase="ix-pg">
      <Titulo t="Contenido" />
      <div className="ix-g">
        <div>
          <div className="ix-pre">{fila("El Congreso en cifras", "cifras")}{fila("Cronograma", "cronograma")}</div>
          {dia("1", "Martes 1 de diciembre")}
          {fila("Instalación oficial", "instalacion")}{mod(1)}{mod(2)}
          {dia("2", "Miércoles 2 de diciembre")}
          {fila("Capacitación de la Contraloría", "contraloria")}{mod(3)}{mod(4)}
        </div>
        <div>
          {dia("3", "Jueves 3 de diciembre")}
          {mod(5)}{mod(6)}
          {dia("4", "Viernes 4 de diciembre")}
          {mod(7)}{mod(8)}
          {dia("·", "Cierre")}
          {fila("Clausura y certificación", "clausura")}
          {fila("Bienestar y logística", "bienestar")}
          {fila("Directorio de ediles", "directorio")}
        </div>
      </div>
    </Plana>
  );
}

function Cifras({ i, h }: { i: number; h: Hoja }) {
  return (
    <Plana i={i} h={h} rubro="El Congreso en cifras" clase="cf-pg">
      <Titulo t="El Congreso en cifras" />
      <div className="cf-a rv">
        <p className="cf-heroe"><b>86</b><span>ediles convocados de comunas y corregimientos</span></p>
        <div className="cf-lado">
          <p><b>32</b><span>horas académicas certificadas</span></p>
          <p><b>8</b><span>módulos, del marco jurídico al liderazgo digital</span></p>
        </div>
      </div>
      <div className="cf-linea rv">
        <p className="cf-lt"><b>4</b><span>jornadas, del 1 al 4 de diciembre</span></p>
        <ol>
          {C.cronograma.map((d) => (
            <li key={d.dia}>
              <span className="cf-dia">{d.fecha}</span>
              {d.items.filter((x) => x.mod).map((x) => <span key={x.mod} className="cf-mod"><i>{dos(x.mod)}</i>{C.modulos[x.mod - 1].corto}</span>)}
            </li>
          ))}
        </ol>
      </div>
      <div className="cf-b rv">
        <p><b>3</b><span>docentes, más la Contraloría</span></p>
        <p><b>442</b><span>diapositivas sintetizadas en esta cartilla</span></p>
      </div>
      <div className="sedes rv">
        <div><img src="/logos/SEDE-PPAL.png" alt="" /><p><b>Auditorio La Quimera</b>Sede Principal · jornadas 1, 3 y 4</p></div>
        <div><img src="/logos/iso-aljibe.png" alt="" /><p><b>Campus El Aljibe</b>Sede campestre · jornada 2</p></div>
      </div>
    </Plana>
  );
}

function Cronograma({ i, h }: { i: number; h: Hoja }) {
  const [d, setD] = useState(0);
  const dia = C.cronograma[d];
  return (
    <Plana i={i} h={h} rubro="Cronograma" clase="crono">
      <Titulo t="La agenda académica" />
      <div className="tabs rv" role="tablist" aria-label="Días del Congreso">
        {C.cronograma.map((x, k) => (
          <button key={k} role="tab" type="button" aria-selected={k === d} className={k === d ? "on" : ""} onClick={() => setD(k)}>
            <b>{x.fecha.split(" ")[1]}</b><span>{x.fecha.split(" ")[0]}</span>
          </button>
        ))}
      </div>
      <p className="tsede rv">{dia.sede}</p>
      <ol className="agenda rv">
        {dia.items.map((it, k) => (
          <li key={`${d}-${k}`} className={it.mod ? "m" : ""}>
            <span className="ag-h">{it.h}</span>
            <span className="ag-t">{it.mod ? <small>Módulo {dos(it.mod)}</small> : null}<b>{it.t}</b><span>{it.w}</span></span>
          </li>
        ))}
      </ol>
    </Plana>
  );
}

function Jornada({ i, h, d }: { i: number; h: Hoja; d: number }) {
  const D = C.dias[String(d)];
  return (
    <div className={`pg jornada ${D.foto ? "" : "sin"}`}>
      {D.foto ? <Imagen f={D.foto} sizes="(max-width: 760px) 95vw, 45vw" className="jo-img" /> : null}
      <div className="jo-velo" aria-hidden="true" />
      <p className="jo-n rv"><span>Jornada</span><b>{d}</b></p>
      <div className="jo-txt">
        <h2 className="jo-t rv">{D.titulo}</h2>
        <p className="jo-f rv">{D.fecha} · {D.sede}</p>
        <ol className="jo-ag rv">{D.agenda.map(([a, b], k) => <li key={k}><span>{a}</span>{b}</li>)}</ol>
      </div>
      <Pie i={i} sec={h.sec} claro />
    </div>
  );
}


function Clausura({ i, h }: { i: number; h: Hoja }) {
  return (
    <div className="pg clausura">
      <Imagen f={C.fotos.clausura.portada} sizes="(max-width: 760px) 95vw, 45vw" className="cl-img" />
      <div className="cl-txt">
        <p className="rv">Viernes 4 de diciembre · 5:00 p. m.</p>
        <h2 className="rv">Clausura y certificación de 32 horas académicas</h2>
        <p className="rv">Acto protocolario, entrega de certificados, reconocimiento a la trayectoria y una noche de música, danza y cena compartida.</p>
      </div>
      <Pie i={i} sec={h.sec} claro />
    </div>
  );
}


/* ---------------- reportajes de fotos (composición de revista) ---------------- */
function Reportaje({ i, h, p }: { i: number; h: Hoja; p: Extract<Hoja, { k: "reportaje" }> }) {
  const exterior = i % 2 === 1 ? "izq" : "der"; // la foto principal sangra por el borde exterior del pliego
  const n = p.fotos.length;
  const tamano = (k: number) => (p.forma === "retratos" ? "(max-width: 760px) 30vw, 12vw" : k === 0 ? "(max-width: 760px) 100vw, 50vw" : "(max-width: 760px) 50vw, 22vw");
  return (
    <div className="pg rep-pg">
    <div className={`rep rep-${p.forma} n${n} sangra-${exterior}`}>
      <div className="rep-texto">
        <h2 className="rep-t rv">{p.titulo}{p.parte ? <span className="pg-parte"> · {p.parte}</span> : null}</h2>
        {p.lead ? <p className="rep-lead rv">{p.lead}</p> : null}
        {p.texto ? <p className="rep-cuerpo rv">{p.texto}</p> : null}
      </div>
      {p.fotos.map((f, k) => (
        <figure key={f.src} className={`rep-f f${k}`}>
          <Ampliable fotos={p.fotos} i={k} sizes={tamano(k)} />
          {f.cap && p.forma !== "retratos" ? <figcaption>{f.cap}</figcaption> : null}
        </figure>
      ))}
      <Pie i={i} sec={h.sec} />
    </div>
    </div>
  );
}

function Bienestar({ i, h }: { i: number; h: Hoja }) {
  const f = C.fotos.bienestar;
  const t: [string, string][] = [["Transporte", "Bus institucional hasta el Campus El Aljibe."], ["Enfermería", "Acompañamiento preventivo en cada jornada."], ["Alimentación", "Desayuno y refrigerios para todos los ediles."], ["Asistencia", "Planillas de firma por módulo para certificar."], ["Almuerzo", "Comida compartida en la sede campestre."], ["Auxilio", "Auxilio de transporte con constancia de asistencia."]];
  return (
    <div className="pg blanca bien-pg">
      <div className="pg-in">
        <h2 className="pg-t rv">Las condiciones para aprender</h2>
        <ul className="bien">
          {t.map(([a, b], k) => (
            <li key={a} className="rv">
              <Ampliable fotos={f} i={k} sizes="(max-width: 760px) 45vw, 16vw" />
              <p><b>{a}</b>{b}</p>
            </li>
          ))}
        </ul>
      </div>
      <Pie i={i} sec={h.sec} />
    </div>
  );
}

function Directorio({ i, h, p }: { i: number; h: Hoja; p: Extract<Hoja, { k: "directorio" }> }) {
  const { resaltado } = useLibro();
  return (
    <Plana i={i} h={h} rubro="Directorio" clase={`dir ${p.primera ? "primera" : ""}`}>
      {p.primera ? (
        <>
          <Titulo t="Directorio de ediles" />
          <p className="r-ayuda rv">Ediles preinscritos con su comuna o corregimiento. Por protección de datos personales no se publican identificaciones, teléfonos ni correos.</p>
        </>
      ) : <Titulo t="Directorio de ediles" parte="continuación" clase="chico" />}
      <ol className="roster">
        {p.rows.map((r) => (
          <li key={r.n} className={resaltado === r.n ? "hl" : ""} id={`edil-${r.n}`}><span className="ro-n" aria-hidden="true">{dos(r.n)}</span><b>{r.nombre}</b>{r.comuna ? <span className="ro-c">{r.comuna}</span> : null}</li>
        ))}
      </ol>
    </Plana>
  );
}

function Notas({ i, h }: { i: number; h: Hoja }) {
  return (
    <Plana i={i} h={h} rubro="Notas" clase="no-pg">
      <Titulo t="Mis compromisos" />
      <p className="r-ayuda rv">Anota aquí lo que te llevas del Congreso para tu trabajo como edil.</p>
      <Cuaderno clave="notas" pregunta="Después del Congreso me comprometo a…" />
    </Plana>
  );
}

function Contraportada() {
  return (
    <div className="pg contra">
      <div className="co-foto"><Imagen f={C.fotos.clausura.portada} sizes="(max-width: 760px) 100vw, 50vw" /></div>
      <div className="co-cuerpo">
        <img className="co-logo" src="/logos/logo-portal.svg" alt="Uniautónoma del Cauca" />
        <p className="co-q">La democracia más cercana a la gente se construye en las comunas y los corregimientos. Formar a sus ediles es fortalecer a Popayán.</p>
        <p className="co-h">#FormandoLíderesParaPopayán</p>
        <p className="co-i">I Congreso de Ediles de Popayán 2026 · 1 al 4 de diciembre · Uniautónoma del Cauca</p>
      </div>
      <Logos clase="co-logos" />
    </div>
  );
}

/** Renderiza la página i del libro. */
export function Pagina({ i }: { i: number }) {
  const h = HOJAS[i];
  if (!h) return <div className="pg vacia" />;
  switch (h.k) {
    case "portada": return <Portada />;
    case "guarda": return <Guarda i={i} />;
    case "presentacion": return <Presentacion i={i} h={h} />;
    case "indice": return <Indice i={i} h={h} />;
    case "cifras": return <Cifras i={i} h={h} />;
    case "cronograma": return <Cronograma i={i} h={h} />;
    case "jornada": return <Jornada i={i} h={h} d={h.d} />;
    case "apertura-foto": return <AperturaFoto i={i} m={h.m} />;
    case "apertura": return <Apertura i={i} h={h} m={h.m} />;
    case "ruta": return <Ruta i={i} h={h} m={h.m} />;
    case "ideas": return <Ideas i={i} h={h} p={h} />;
    case "consulta": return <Consulta i={i} h={h} p={h} />;
    case "taller": return <Taller i={i} h={h} m={h.m} conCita={h.conCita} />;
    case "reflexion": return <Reflexion i={i} h={h} m={h.m} />;
    case "cita": return <Cita i={i} m={h.m} />;
    case "laminas": return <Laminas i={i} h={h} m={h.m} />;
    case "reportaje": return <Reportaje i={i} h={h} p={h} />;
    case "clausura": return <Clausura i={i} h={h} />;
    case "bienestar": return <Bienestar i={i} h={h} />;
    case "directorio": return <Directorio i={i} h={h} p={h} />;
    case "notas": return <Notas i={i} h={h} />;
    case "contraportada": return <Contraportada />;
  }
}
