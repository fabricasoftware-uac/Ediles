const P: Record<string, string> = {
  cerrar: "M6 6l12 12M18 6L6 18",
  izq: "M15 5l-7 7 7 7",
  der: "M9 5l7 7-7 7",
  flecha: "M4 12h15m-6-6 6 6-6 6",
  indice: "M4 6h16M4 12h16M4 18h10",
  buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4.5 4.5",
  bajar: "M12 4v11m-5-5 5 5 5-5M5 20h14",
  pantalla: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5",
  arriba: "M12 20V5m-6 6 6-6 6 6",
  libro: "M4 5.5C6.5 4.3 9.3 4.3 12 6c2.7-1.7 5.5-1.7 8-.5V19c-2.5-1.2-5.3-1.2-8 .5-2.7-1.7-5.5-1.7-8-.5V5.5ZM12 6v13.5",
};

export function Icono({ n, className = "" }: { n: keyof typeof P | string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n]} />
    </svg>
  );
}
