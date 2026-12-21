import { C, type Participante } from "./contenido";

export const normalizar = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Busca ediles por nombre o comuna, sin importar tildes ni mayúsculas. */
export function buscarEdil(q: string, max = 8): Participante[] {
  const t = normalizar(q);
  if (t.length < 2) return [];
  const partes = t.split(/\s+/);
  return C.participantes.filter((p) => { const s = normalizar(p.nombre + " " + p.comuna); return partes.every((x) => s.includes(x)); }).slice(0, max);
}
