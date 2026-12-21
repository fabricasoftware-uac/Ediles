"use client";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";

// Registro único de plugins (un solo punto de carga).
let registrado = false;
export function cargarGsap() {
  if (!registrado && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin);
    registrado = true;
  }
  return gsap;
}
export const prefiereMenosMovimiento = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export { gsap, ScrollTrigger, SplitText, Draggable };
