import { C, type Foto, type Idea, type Modulo, type Participante } from "./contenido";

/** Descriptor de una página del libro. El orden del arreglo es el orden del libro. */
export type Pagina =
  | { k: "portada" }
  | { k: "guarda" }
  | { k: "presentacion" }
  | { k: "indice" }
  | { k: "cifras" }
  | { k: "cronograma" }
  | { k: "jornada"; d: number }
  | { k: "apertura-foto"; m: Modulo }
  | { k: "apertura"; m: Modulo }
  | { k: "ruta"; m: Modulo }
  | { k: "ideas"; m: Modulo; items: Idea[]; desde: number; parte: string }
  | { k: "consulta"; m: Modulo; segs: Seg[] }
  | { k: "taller"; m: Modulo; conCita: boolean }
  | { k: "reflexion"; m: Modulo }
  | { k: "cita"; m: Modulo }
  | { k: "laminas"; m: Modulo }
  | { k: "reportaje"; titulo: string; lead?: string; texto?: string; fotos: Foto[]; forma: Forma; parte?: string }
  | { k: "clausura" }
  | { k: "bienestar" }
  | { k: "directorio"; rows: Participante[]; primera: boolean }
  | { k: "notas" }
  | { k: "contraportada" };

/** Composiciones de las páginas de fotos (como en una revista):
 *  arriba: foto principal a sangre arriba, texto y fila de fotos debajo.
 *  lado: foto principal a sangre por el borde exterior, texto y fotos apiladas al otro lado.
 *  mosaico: foto principal grande con cuatro o cinco fotos alrededor.
 *  retratos: retícula uniforme de retratos. */
export type Forma = "arriba" | "lado" | "mosaico" | "retratos";
/** Tramo de una página de consulta: paso a paso, datos, normas o glosario, uno tras otro. */
export type Seg =
  | { t: "pp"; procs: Modulo["procs"]; desde: number; sigue: boolean }
  | { t: "dt"; rows: string[]; desde: number; sigue: boolean }
  | { t: "nm"; rows: Modulo["normas"]; sigue: boolean }
  | { t: "gl"; rows: Modulo["glosario"]; sigue: boolean };
export type Hoja = Pagina & { id?: string; sec: string; dura?: boolean };

const trozos = <T,>(arr: T[], max: number) => {
  const n = Math.ceil(arr.length / max); const size = Math.ceil(arr.length / n);
  return Array.from({ length: n }, (_, i) => arr.slice(i * size, (i + 1) * size));
};

const lineas = (s: string, ancho: number) => Math.ceil(s.replace(/<[^>]+>/g, "").replace(/&[a-z]+;/g, "x").length / ancho);

type Pieza = { t: Seg["t"]; x: unknown; w: number };
const ALTO = 101;
function consulta(m: Modulo): Seg[][] {
  const base = empacar(m, ALTO);
  // equilibrio: mismo número de páginas pero repartidas parejas, sin una última casi vacía
  for (let alto = ALTO * 0.6; alto < ALTO; alto += 1) { const r = empacar(m, alto); if (r.length <= base.length) return r; }
  return base;
}
function empacar(m: Modulo, ALTO: number): Seg[][] {
  const L = (s: string, c: number) => lineas(s, c);
  const piezas: Pieza[] = [
    ...m.procs.map((x) => ({ t: "pp" as const, x, w: 0.5 * (14 + x.steps.reduce((a, st) => a + L(st, 32) * 3.05 + 0.9, 0)) })),
    ...m.datos.map((x) => ({ t: "dt" as const, x, w: 0.54 * (L(x, 30) * 3.1 + 4.4) })),
    ...m.normas.map((x) => ({ t: "nm" as const, x, w: 0.9 * (Math.max(L(x.a, 24) * 2.75, L(x.b, 46) * 3.05) + 2.6) })),
    ...[...m.glosario].sort((a, b) => a.t.localeCompare(b.t, "es", { sensitivity: "base" })).map((x) => ({ t: "gl" as const, x, w: 1.1 * (L(x.t + " — " + x.d, 66) * 3.05 + 2.8) })),
  ];
  const pags: Seg[][] = []; let pag: Seg[] = []; let usado = 0; const cuenta = { pp: 0, dt: 0 } as Record<string, number>;
  const vistos = new Set<string>();
  for (const pz of piezas) {
    let seg = pag[pag.length - 1];
    const cab = seg && seg.t === pz.t ? 0 : pag.length === 0 ? (vistos.has(pz.t) ? 9 : 13) : 11.5;
    if (pag.length && usado + cab + pz.w > ALTO) { pags.push(pag); pag = []; usado = 0; seg = undefined as unknown as Seg; }
    if (!seg || seg.t !== pz.t || pag.length === 0) {
      const sigue = vistos.has(pz.t);
      usado += pag.length === 0 ? (sigue ? 9 : 13) : 11.5;
      seg = pz.t === "pp" ? { t: "pp", procs: [], desde: cuenta.pp, sigue } : pz.t === "dt" ? { t: "dt", rows: [], desde: cuenta.dt, sigue } : pz.t === "nm" ? { t: "nm", rows: [], sigue } : { t: "gl", rows: [], sigue };
      pag.push(seg); vistos.add(pz.t);
    }
    if (seg.t === "pp") { seg.procs.push(pz.x as Modulo["procs"][number]); cuenta.pp++; }
    else if (seg.t === "dt") { seg.rows.push(pz.x as string); cuenta.dt++; }
    else if (seg.t === "nm") seg.rows.push(pz.x as Modulo["normas"][number]);
    else seg.rows.push(pz.x as Modulo["glosario"][number]);
    usado += pz.w;
  }
  if (pag.length) pags.push(pag);
  return pags;
}

function construir(): Hoja[] {
  const H: Hoja[] = [];
  const add = (p: Pagina, sec: string, o: { id?: string; dura?: boolean } = {}) => H.push({ ...p, sec, ...o });

  add({ k: "portada" }, "Portada", { id: "portada", dura: true });
  add({ k: "guarda" }, "Créditos", { dura: true });
  add({ k: "presentacion" }, "Presentación", { id: "presentacion" });
  add({ k: "indice" }, "Contenido", { id: "indice" });
  add({ k: "cifras" }, "El Congreso en cifras", { id: "cifras" });
  add({ k: "cronograma" }, "Cronograma", { id: "cronograma" });

  /** Reparte un grupo de fotos en páginas de revista, sin huecos. */
  const reportaje = (titulo: string, fotos: Foto[], sec: string, o: { lead?: string; texto?: string; id?: string; retratos?: number } = {}) => {
    let pags: Foto[][];
    if (o.retratos) {
      const n = Math.max(1, Math.floor(fotos.length / o.retratos));
      pags = Array.from({ length: n }, (_, k) => fotos.slice(k * o.retratos!, (k + 1) * o.retratos!));
    } else if (fotos.length <= 6) pags = [fotos];
    else pags = trozos(fotos, 4);
    pags.forEach((fs, k) => {
      const forma: Forma = o.retratos ? "retratos" : fs.length >= 5 ? "mosaico" : (fs.length === 4 && !o.texto) || fs.length <= 2 ? "lado" : "arriba";
      add({ k: "reportaje", titulo, fotos: fs, forma, lead: k === 0 ? o.lead : undefined, texto: k === 0 ? o.texto : undefined, parte: pags.length > 1 ? `${k + 1} de ${pags.length}` : "" }, sec, k === 0 && o.id ? { id: o.id } : {});
    });
  };

  const modulo = (m: Modulo) => {
    const sec = `Módulo ${m.n} · ${m.corto}`;
    // La apertura es un pliego: foto a la izquierda (índice impar), portadilla a la derecha.
    // Si no cae en la izquierda, la frase destacada del módulo entra antes como epígrafe.
    const epigrafe = H.length % 2 === 0;
    if (epigrafe) add({ k: "cita", m }, sec);
    add({ k: "apertura-foto", m }, sec, { id: `mod-${m.n}` });
    add({ k: "apertura", m }, sec);
    add({ k: "ruta", m }, sec);
    const grupos = trozos(m.ideas, 4);
    let desde = 0;
    grupos.forEach((items, i) => { add({ k: "ideas", m, items, desde, parte: grupos.length > 1 ? `${i + 1} de ${grupos.length}` : "" }, sec); desde += items.length; });
    // Páginas de consulta: los cuatro bloques fluyen uno tras otro y llenan cada página.
    // Pesos en cqw de alto (página de 100 × 129 cqw); el presupuesto deja margen de seguridad.
    for (const segs of consulta(m)) add({ k: "consulta", m, segs }, sec);
    add({ k: "taller", m, conCita: !epigrafe }, sec);
    if (m.preguntas.length) add({ k: "reflexion", m }, sec);
    if (m.laminas.length) add({ k: "laminas", m }, sec);
    if (m.galeria) reportaje(m.galeria.titulo, m.galeria.fotos, sec, m.galeria.tipo === "g-portraits" ? { retratos: 16, lead: "Los ediles durante la primera jornada en el Auditorio La Quimera." } : {});
  };
  const M = (n: number) => C.modulos[n - 1];

  add({ k: "jornada", d: 1 }, "Jornada 1", { id: "dia-1" });
  reportaje("La instalación del Congreso", C.fotos.instalacion, "Jornada 1 · Instalación", { lead: "El martes 1 de diciembre se instaló oficialmente el Congreso en el Auditorio La Quimera de Uniautónoma del Cauca.", texto: "La mesa principal la conformaron el alcalde Juan Carlos Muñoz Bravo, el rector Rubén Darío Mantilla Sandoval, el secretario de Gobierno Juan Guillermo Cuenca Vidal y el coordinador del Programa Democracia, Edwin Arturo Ortega. Todos destacaron la articulación entre instituciones para fortalecer a las Juntas Administradoras Locales.", id: "instalacion" });
  modulo(M(1)); modulo(M(2));
  add({ k: "jornada", d: 2 }, "Jornada 2", { id: "dia-2" });
  reportaje("Control fiscal y participación ciudadana", C.fotos.contraloria, "Jornada 2 · Contraloría", { lead: "La segunda jornada abrió en el Campus El Aljibe con una capacitación de la Contraloría sobre participación ciudadana, control fiscal y el papel del edil en la vigilancia de la gestión pública local.", texto: "Si el edil conoce cómo se planea y se ejecuta el presupuesto (módulos 3 y 4), puede ejercer control fiscal y social con argumentos y evidencias, y acudir a los órganos de control cuando haga falta.", id: "contraloria" });
  modulo(M(3)); modulo(M(4));
  add({ k: "jornada", d: 3 }, "Jornada 3", { id: "dia-3" });
  modulo(M(5)); modulo(M(6));
  add({ k: "jornada", d: 4 }, "Jornada 4", { id: "dia-4" });
  modulo(M(7)); modulo(M(8));

  const cl = C.fotos.clausura;
  add({ k: "clausura" }, "Clausura", { id: "clausura" });
  reportaje("Acto cultural", cl.cultura, "Clausura", { lead: "Chirimía infantil, tambores y danza del Cauca abrieron la noche de la certificación." });
  reportaje("Voces del cierre", cl.discursos, "Clausura", { lead: "Palabras de las instituciones y de los ediles al cerrar cuatro días de formación." });
  reportaje("Ediles certificados", cl.certificados, "Clausura", { retratos: 12, id: "certificados", lead: "32 horas académicas certificadas por Uniautónoma del Cauca." });
  reportaje("Cena y encuentro", cl.cena.filter((x) => x.cap), "Clausura", { lead: "La jornada terminó alrededor de la mesa, con un obsequio para cada participante." });
  add({ k: "bienestar" }, "Bienestar y logística", { id: "bienestar" });
  const P = C.participantes;
  const porPag = Math.ceil(P.length / Math.ceil(P.length / 30));
  for (let i = 0; i < P.length; i += porPag) add({ k: "directorio", rows: P.slice(i, i + porPag), primera: i === 0 }, "Directorio", i === 0 ? { id: "directorio" } : {});
  if ((H.length + 1) % 2) add({ k: "notas" }, "Notas");
  add({ k: "contraportada" }, "Contraportada", { id: "contraportada", dura: true });
  return H;
}

export const HOJAS = construir();
export const TOTAL = HOJAS.length;
export const IDX: Record<string, number> = Object.fromEntries(HOJAS.flatMap((h, i) => (h.id ? [[h.id, i]] : [])));
/** Página del directorio donde aparece cada edil (para "Busca tu nombre"). */
export const PAG_EDIL: Record<number, number> = Object.fromEntries(HOJAS.flatMap((h, i) => (h.k === "directorio" ? h.rows.map((r) => [r.n, i]) : [])));
