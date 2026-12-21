"use client";
import { createContext, useContext } from "react";
import type { Foto } from "@/lib/contenido";

export type Detalle = { titulo: string; contexto: string; html: string[] | string; lista?: boolean };
export type LibroAPI = {
  ir: (i: number) => void;
  detalle: (d: Detalle) => void;
  ampliar: (fotos: Foto[], i: number) => void;
  resaltado: number | null;
};

export const LibroCtx = createContext<LibroAPI>({ ir: () => {}, detalle: () => {}, ampliar: () => {}, resaltado: null });
export const useLibro = () => useContext(LibroCtx);
