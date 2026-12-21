"use client";
import { useEffect, useRef } from "react";
import { C, img } from "@/lib/contenido";
import { cargarGsap } from "@/lib/animacion";

// Las hojas que se hojean durante la carga: fotos reales del Congreso; la última es la portada.
const HOJAS = [
  ...C.fotos.galeria.slice(0, 7).map((f) => f.src),
  ...C.fotos.clausura.cultura.slice(0, 2).map((f) => f.src),
];

/** Carga: un libro que se hojea solo, con la palabra EDILES detrás y delante, y se abre sobre la cartilla. */
export function Intro() {
  const capa = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const html = document.documentElement;
    if (html.dataset.intro !== "si" || !capa.current) return;
    const gsap = cargarGsap();
    const c = capa.current;
    let hecho = false;
    const salir = () => { if (hecho) return; hecho = true; html.dataset.intro = "no"; window.dispatchEvent(new Event("intro:sale")); };
    const q = (s: string) => c.querySelectorAll<HTMLElement>(s);
    const cuenta = { v: 0 };
    const num = c.querySelector(".ix-num");
    const hojas = [...q(".ix-hoja")].reverse(); // la de encima primero

    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.fromTo(".ix-atras .ix-c", { yPercent: 120 }, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: "power4.out" }, 0)
      .fromTo(".ix-libro", { y: 80, rotateX: 40, rotateZ: -6, opacity: 0, scale: 0.8 }, { y: 0, rotateX: 0, rotateZ: -3, opacity: 1, scale: 1, duration: 1, ease: "power4.out" }, 0.1)
      .fromTo(".ix-delante .ix-c", { yPercent: 120 }, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: "power4.out" }, 0.25)
      .fromTo(".ix-pie > *", { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, 0.4)
      // se hojea: rápido al principio, más lento al final, como un pulgar que suelta las hojas
      .to(hojas, { rotateY: -172, duration: 0.5, ease: "power2.in", stagger: { each: 0.12, ease: "power1.in" } }, 0.75)
      .to(hojas, { opacity: 0, duration: 0.1, stagger: { each: 0.12, ease: "power1.in" } }, 1.2)
      .to(cuenta, { v: 100, duration: 1.9, ease: "power1.inOut", onUpdate: () => { if (num) num.textContent = String(Math.round(cuenta.v)).padStart(2, "0"); } }, 0.3)
      .fromTo(".ix-barra i", { scaleX: 0 }, { scaleX: 1, duration: 1.9, ease: "power1.inOut" }, 0.3)
      // salida: las letras se van, el libro crece y la capa se abre en dos tapas
      .to(".ix-atras .ix-c, .ix-delante .ix-c", { yPercent: -120, duration: 0.6, stagger: 0.03, ease: "power3.in" }, 2.25)
      .to(".ix-pie", { opacity: 0, duration: 0.3 }, 2.25)
      .to(".ix-libro", { rotateZ: 0, scale: 1.12, duration: 0.6, ease: "power2.inOut" }, 2.25)
      .call(salir, [], 2.75)
      .to(".ix-libro", { opacity: 0, scale: 1.3, filter: "blur(10px)", duration: 0.5, ease: "power2.in" }, 2.75)
      .to(".ix-tapa.izq", { xPercent: -100, duration: 0.9, ease: "power4.inOut" }, 2.8)
      .to(".ix-tapa.der", { xPercent: 100, duration: 0.9, ease: "power4.inOut" }, 2.8)
      .set(c, { display: "none" });
    const seguro = setTimeout(() => { salir(); gsap.set(c, { display: "none" }); }, 5000);
    return () => { clearTimeout(seguro); tl.kill(); };
  }, []);

  const palabra = (clase: string) => (
    <p className={`ix-palabra ${clase}`} aria-hidden="true">{[..."EDILES"].map((l, k) => <span key={k} className="ix-m"><span className="ix-c">{l}</span></span>)}</p>
  );
  return (
    <div ref={capa} className="intro" aria-hidden="true">
      <div className="ix-tapa izq" />
      <div className="ix-tapa der" />
      <div className="ix-escena">
        {palabra("ix-atras")}
        <div className="ix-libro">
          <div className="ix-hoja ix-portada"><img src={img("img/portada-hd", 640)} alt="" /><b>Ediles</b></div>
          {HOJAS.map((src, k) => <div key={k} className="ix-hoja"><img src={img(src, 640)} alt="" /></div>)}
        </div>
        {palabra("ix-delante")}
      </div>
      <div className="ix-pie">
        <p>I Congreso de Ediles de Popayán · 2026</p>
        <div className="ix-carga"><span className="ix-barra"><i /></span><span className="ix-num">00</span></div>
      </div>
    </div>
  );
}
