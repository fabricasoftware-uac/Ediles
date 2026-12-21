"use client";
import { useEffect } from "react";
import Lenis from "lenis";
import { cargarGsap, prefiereMenosMovimiento, ScrollTrigger } from "@/lib/animacion";

/** Scroll suave (Lenis) sincronizado con ScrollTrigger y entradas de las piezas de cada sección. */
export function Movimiento() {
  useEffect(() => {
    const gsap = cargarGsap();
    document.documentElement.classList.add("anim");
    if (prefiereMenosMovimiento()) return;

    const lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    (window as unknown as { lenis?: Lenis }).lenis = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    const parar = () => lenis.stop();
    const seguir = () => lenis.start();
    window.addEventListener("lenis:parar", parar);
    window.addEventListener("lenis:seguir", seguir);

    // entradas por sección: título, luego texto, luego imagen (60–90 ms entre piezas)
    const ctx = gsap.context(() => {
      ScrollTrigger.batch(".sube", {
        start: "top 88%",
        once: true,
        onEnter: (els) => gsap.fromTo(els, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "power3.out", stagger: 0.075, overwrite: true }),
      });
    });
    // las anclas internas usan Lenis con duración proporcional a la distancia
    const anclas = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!a || a.getAttribute("href") === "#") return;
      const destino = document.querySelector(a.getAttribute("href")!);
      if (!destino) return;
      e.preventDefault();
      const dist = Math.abs((destino as HTMLElement).getBoundingClientRect().top);
      lenis.scrollTo(destino as HTMLElement, { offset: -8, duration: Math.min(2.2, 0.6 + dist / 2600), easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
      history.replaceState(null, "", a.getAttribute("href")!);
    };
    document.addEventListener("click", anclas);
    return () => {
      ctx.revert(); gsap.ticker.remove(tick); lenis.destroy();
      window.removeEventListener("lenis:parar", parar); window.removeEventListener("lenis:seguir", seguir);
      document.removeEventListener("click", anclas);
    };
  }, []);
  return null;
}
