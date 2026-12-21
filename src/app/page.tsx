import { Cartilla } from "@/components/Cartilla";
import { Banner, Galeria, Pie } from "@/components/Banner";
import { Movimiento } from "@/components/Movimiento";
import { Intro } from "@/components/Intro";
import "@/components/sitio.css";

export default function Inicio() {
  return (
    <>
      <Intro />
      <main id="contenido" tabIndex={-1}>
        <Cartilla />
        <Banner />
        <Galeria />
      </main>
      <Pie />
      <Movimiento />
    </>
  );
}
