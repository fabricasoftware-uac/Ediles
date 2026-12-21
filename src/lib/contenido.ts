import datos from "@/content/cartilla.json";

export type Foto = { src: string; cap: string };
export type Idea = { t: string; ex: string; html: string[] };
export type Modulo = {
  n: number; titulo: string; corto: string; docente: string;
  dia: number; fecha: string; hora: string; sede: string;
  frase: string; objetivo: string; ruta: string[]; ideas: Idea[];
  procs: { t: string; steps: string[] }[]; datos: string[];
  normas: { a: string; b: string }[]; glosario: { t: string; d: string }[];
  taller: string[]; tallerEx: string; preguntas: string[]; destacada: string;
  laminas: Foto[]; foto: Foto | null; galeria: { titulo: string; tipo: string; fotos: Foto[] } | null;
};
export type Dia = { titulo: string; fecha: string; sede: string; foto: string | null; agenda: [string, string][] };
export type ItemAgenda = { h: string; t: string; mod: number; w: string; destacado: boolean };
export type Participante = { n: number; nombre: string; comuna: string };

type Datos = {
  evento: { nombre: string; lema: string; fechas: string; ediles: number; horas: number; modulos: number; jornadas: number; sedes: number };
  autoridades: [string, string][];
  docentes: [string, string][];
  cronograma: { dia: number; fecha: string; sede: string; items: ItemAgenda[] }[];
  dias: Record<string, Dia>;
  modulos: Modulo[];
  fotos: {
    heroe: Foto[]; presentacion: Foto[]; instalacion: Foto[]; contraloria: Foto[]; cifras: Foto[]; bienestar: Foto[]; galeria: Foto[];
    clausura: { portada: string; cultura: Foto[]; discursos: Foto[]; certificados: Foto[]; cena: Foto[] };
  };
  participantes: Participante[];
};

export const C = datos as unknown as Datos;

/** Ruta de una imagen procesada al ancho pedido. */
export const img = (k: string, w: 640 | 1280 | 1920 = 1280) => `/${k}-${w}.webp`;
export const srcset = (k: string) => `/${k}-640.webp 640w, /${k}-1280.webp 1280w, /${k}-1920.webp 1920w`;
export const PDF = "/cartilla-ediles-popayan-2026.pdf";
