// Convierte el contenido de la cartilla (../cartilla) en datos para la web.
// Salida: src/content/cartilla.json + imágenes que falten en public/.
// Uso: node scripts/contenido.mjs   (desde D:\FabSoft\Ediles\web)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import matter from "gray-matter";
import { marked } from "marked";
import sharp from "sharp";

const WEB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CART = path.resolve(WEB, "../cartilla");
const data = await import(pathToFileURL(path.join(CART, "src/data.mjs")).href);
const { evento, autoridades, docentes, modMeta, docenteDe, cronograma, dias, modFoto, modGaleria, clausura } = data;

// ---------- texto ----------
const clean = (s = "") => s.replace(/\s*\[VERIFICAR[^\]]*\]/g, "").trim();
const inline = (md = "") => marked.parseInline(clean(md));
const plain = (md = "") => clean(md).replace(/\*\*|__|`/g, "").replace(/\*(.+?)\*/g, "$1").replace(/\[(.+?)\]\(.+?\)/g, "$1");
const paras = (md = "") => clean(md).split(/\n\s*\n/).map((p) => inline(p.replace(/^[-*]\s+/gm, "• ")));
function sections(body) {
  const out = {};
  body.split(/^## /m).slice(1).forEach((c) => { const i = c.indexOf("\n"); out[c.slice(0, i).trim()] = c.slice(i + 1).trim(); });
  return out;
}
const listItems = (t = "") => t.split("\n").filter((l) => /^\s*(-|\d+\.)\s+/.test(l)).map((l) => l.replace(/^\s*(-|\d+\.)\s+/, "").trim());
const isNA = (t) => !t || /^"?n\/?a/i.test(t.trim());

// ---------- imágenes ----------
const need = new Map(); // clave -> origen
const photo = (p) => { const k = "img/" + p.replace(/[\[\]]/g, "").replace(/\//g, "-"); need.set(k, path.join(CART, "assets/photos", p + ".jpg")); return k; };

// ---------- módulos ----------
const corto = { 1: "Competencias de las JAL", 2: "JAL y gobernanza local", 3: "Planeación territorial", 4: "Presupuesto participativo", 5: "Proyectos y MGA", 6: "Contratación estatal", 7: "Control social y ética", 8: "Liderazgo y comunicación" };

function laminas(n, txt) {
  if (isNA(txt)) return [];
  const res = [];
  for (const line of listItems(txt)) {
    const m = line.match(/^`?((m\d)\/image\d+\.(png|jpe?g)|s\d{3})`?\s*[—-]+\s*(.*)$/i);
    if (!m || /logo|uniaut/i.test(m[4])) continue;
    const name = m[2] ? path.parse(m[1]).name : m[1];
    const f = path.join(CART, "assets/laminas", `m${n}-${name}.jpg`);
    if (!fs.existsSync(f)) continue;
    const k = `lam/m${n}-${name}`; need.set(k, f);
    res.push({ src: k, cap: plain(m[4]).replace(/`/g, "") });
  }
  return res.slice(0, 4);
}

const modulos = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => {
  const { data: fm, content } = matter(fs.readFileSync(path.join(CART, "content", `modulo${n}.md`), "utf8"));
  const S = sections(content);
  const ideas = (S["Ideas clave"] || "").split(/^### /m).slice(1).map((c) => { const i = c.indexOf("\n"); const t = c.slice(0, i).trim(); const b = c.slice(i + 1).trim(); return { t: plain(t), ex: plain(b), html: paras(b) }; });
  const procs = [];
  if (!isNA(S["Paso a paso"])) S["Paso a paso"].split(/\n(?=\*\*[^*]+\*\*\s*$)/m).forEach((b) => {
    const tm = b.trim().split("\n")[0].match(/^\*\*(.+?)\*\*/); const steps = listItems(b).map(inline);
    if (steps.length) procs.push({ t: tm ? plain(tm[1]) : "Procedimiento", steps });
  });
  const normas = listItems(S["Normas que debes conocer"] || "").map((l) => { const m = l.match(/^\*\*(.+?)\*\*\s*[—–:-]*\s*(.*)$/); return m ? { a: plain(m[1]), b: inline(m[2]) } : { a: "Norma", b: inline(l) }; });
  const glosario = listItems(S["Glosario"] || "").map((g) => { const m = g.match(/^\*\*(.+?)\*\*\s*:?\s*(.*)$/); return m ? { t: plain(m[1]).replace(/:$/, ""), d: plain(m[2]) } : { t: g.split(":")[0], d: plain(g) }; });
  const frase = (S["Frase destacada"] || "").replace(/^>\s*/gm, "").trim().replace(/^["“]|["”]$/g, "");
  const foto = modFoto[n] ? { src: photo(modFoto[n][0]), cap: modFoto[n][1] } : null;
  const gal = modGaleria[n] ? { titulo: modGaleria[n].titulo, tipo: modGaleria[n].tipo, fotos: modGaleria[n].fotos.map(([f, c]) => ({ src: photo(f), cap: c })) } : null;
  return {
    n, titulo: fm.titulo, corto: corto[n], docente: docenteDe[n], ...modMeta[n],
    frase: plain(S["En una frase"] || ""), objetivo: inline(S["Objetivo"] || ""),
    ruta: listItems(S["Ruta del módulo"] || "").map(inline),
    ideas, procs, datos: isNA(S["Datos y cifras"]) ? [] : listItems(S["Datos y cifras"]).map(inline),
    normas, glosario, taller: S["Caso o taller"] ? paras(S["Caso o taller"]) : [], tallerEx: S["Caso o taller"] ? plain(S["Caso o taller"]) : "",
    preguntas: listItems(S["Para reflexionar"] || "").map(plain), destacada: plain(frase),
    laminas: laminas(n, S["Diapositivas sugeridas como imagen"]), foto, galeria: gal,
  };
});

// ---------- fotos sueltas ----------
const F = (list) => list.map(([f, c]) => ({ src: photo(f), cap: c || "" }));
const fotos = {
  heroe: F([["d4/DSC03626", "Ediles certificados en la clausura"], ["d1/DSC09859", "Módulo 1 en el Auditorio La Quimera"], ["inf/p9_i3_1200x900", "Foto grupal en el Campus El Aljibe"], ["d1/DSC00039", "Instalación oficial del Congreso"]]),
  presentacion: F([["d1/DSC00039", "Instalación oficial · 1 de diciembre"], ["d1/DSC09816", "Himnos en el acto de apertura"]]),
  instalacion: F([["inf/p3_i2_1200x900", "Mesa principal y asistentes"], ["d1/DSC00032", "Intervención institucional"], ["inf/p4_i5_1200x900", "Ediles con el material de trabajo"], ["d1/DSC09814", "Himnos de Colombia, del Cauca y de Popayán"]]),
  contraloria: F([["inf/p9_i0_1200x900", "Exposición del delegado de la Contraloría"], ["inf/p9_i1_1200x900", "Control fiscal y participación"], ["inf/p9_i2_1200x900", "Salón principal de El Aljibe"]]),
  cifras: F([["inf/p9_i3_1200x900", "Ediles y equipo organizador · Campus El Aljibe"]]),
  bienestar: F([["inf/p7_i0_1200x900", "Bus institucional"], ["inf/p7_i3_1200x900", "Atención de enfermería"], ["inf/p8_i3_1200x900", "Desayuno en El Aljibe"], ["inf/p8_i1_1200x900", "Firma de planillas"], ["inf/p11_i0_1200x900", "Almuerzo en la sede campestre"], ["inf/p6_i0_1200x900", "Auxilio de transporte"]]),
  galeria: F([["d1/DSC09859", "Módulo 1 · Auditorio La Quimera"], ["inf/p10_i1_1200x900", "Módulo 3 · El Aljibe"], ["d4/DSC03276", "Chirimía infantil"], ["d4/DSC03626", "Ediles certificados"], ["inf/p12_i0_1200x900", "Módulo 4 · Presupuesto"], ["d4/DSC03294", "Tambor y tradición"], ["d1/DSC09903", "Jornada del 1 de diciembre"], ["d4/DSC03562", "Reconocimiento a la trayectoria"], ["inf/p9_i3_1200x900", "Foto grupal · El Aljibe"], ["d4/DSC03695", "Cena de cierre"], ["d4/DSC03250", "Danza en el acto cultural"], ["inf/p10_i0_1200x900", "Toma de apuntes en el Módulo 3"]]),
  clausura: { portada: photo("d4/DSC03626"), cultura: F(clausura.cultura), discursos: F(clausura.discursos), certificados: clausura.certificados.map((f) => ({ src: photo(f), cap: "" })), cena: F([...clausura.cena, ...clausura.publico.slice(0, 2)]) },
};
const diasOut = Object.fromEntries(Object.entries(dias).map(([k, d]) => [k, { ...d, foto: d.foto ? photo(d.foto) : null, agenda: d.agenda.filter((a) => a[1]) }]));

// Directorio: SOLO número, nombre y comuna (sin asistencia ni datos personales).
const P = JSON.parse(fs.readFileSync(path.join(CART, "content/participantes.json"), "utf8")).participantes.map((x) => ({ n: x.n, nombre: x.nombre, comuna: x.comuna || "" }));

const out = { evento, autoridades, docentes, cronograma: cronograma.map((d) => ({ ...d, items: d.items.map(([h, t, w, m]) => ({ h, t: t.replace(/<em>M(\d)<\/em>\s*/, ""), mod: (t.match(/<em>M(\d)<\/em>/) || [])[1] ? Number(t.match(/<em>M(\d)<\/em>/)[1]) : 0, w, destacado: !!m })) })), dias: diasOut, modulos, fotos, participantes: P };
fs.mkdirSync(path.join(WEB, "src/content"), { recursive: true });
fs.writeFileSync(path.join(WEB, "src/content/cartilla.json"), JSON.stringify(out));

// ---------- generar imágenes que falten ----------
let nuevas = 0;
for (const [k, src] of need) {
  for (const w of [640, 1280, 1920]) {
    const o = path.join(WEB, "public", `${k}-${w}.webp`);
    if (fs.existsSync(o)) continue;
    if (!fs.existsSync(src)) { console.warn("falta", src); break; }
    fs.mkdirSync(path.dirname(o), { recursive: true });
    await sharp(src).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: w === 640 ? 78 : 84, smartSubsample: true, effort: 5 }).toFile(o);
    nuevas++;
  }
}
// PDF público (el anexo interno NUNCA se copia)
const pdf = path.join(CART, "dist/Cartilla_Memoria_I_Congreso_Ediles_Popayan_2026.pdf");
const pdfOut = path.join(WEB, "public/cartilla-ediles-popayan-2026.pdf");
if (fs.existsSync(pdf) && !fs.existsSync(pdfOut)) fs.copyFileSync(pdf, pdfOut);
console.log(`contenido ok · ${modulos.length} módulos · ${P.length} ediles · ${need.size} imágenes (${nuevas} nuevas)`);
