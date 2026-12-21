// Junta capturas en una hoja: node scripts/hoja.mjs salida.jpg columnas ancho archivo1 archivo2 ...
import sharp from "sharp";
const [out, cols, w, ...files] = process.argv.slice(2);
const C = Number(cols), W = Number(w);
const bufs = await Promise.all(files.map((f) => sharp(f).resize({ width: W }).toBuffer({ resolveWithObject: true })));
const H = Math.max(...bufs.map((b) => b.info.height));
const rows = Math.ceil(bufs.length / C);
await sharp({ create: { width: C * (W + 8), height: rows * (H + 8), channels: 3, background: "#777" } })
  .composite(bufs.map((b, i) => ({ input: b.data, left: (i % C) * (W + 8), top: Math.floor(i / C) * (H + 8) })))
  .jpeg({ quality: 80 }).toFile(out);
console.log(out);
