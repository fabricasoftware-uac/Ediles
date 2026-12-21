import Link from "next/link";
import "@/components/sitio.css";

export default function NoEncontrada() {
  return (
    <main className="no-hay" id="contenido">
      <p className="no-hay-n" aria-hidden="true">404</p>
      <h1>Esta página no está en la cartilla</h1>
      <p>Puede que el enlace esté mal escrito o que la página haya cambiado de lugar.</p>
      <Link className="btn btn-amarillo" href="/">Volver al inicio</Link>
    </main>
  );
}
