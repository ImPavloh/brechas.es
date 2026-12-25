import { createCanvas, loadImage } from '@napi-rs/canvas'
import { columnas } from '../src/data/mosaico.ts'
import { original } from '../src/data/registro.ts'
import { leerRegistro } from './registro.mjs'

/** Se ven a 24–28 px: 48 px basta para las pantallas de alta densidad. */
const lado = 48

/** Todos los logos en una sola imagen, en el orden de las empresas de /datos/registro.json. */
export async function mosaico(
  empresas = leerRegistro().empresas,
  cargar = (id) => loadImage('public' + original(id)),
) {
  const lienzo = createCanvas(columnas * lado, Math.ceil(empresas.length / columnas) * lado)
  const pincel = lienzo.getContext('2d')
  pincel.imageSmoothingQuality = 'high'
  const logos = await Promise.all(empresas.map(({ id }) => cargar(id)))
  for (const [i, logo] of logos.entries()) {
    const escala = lado / Math.max(logo.width, logo.height)
    const w = logo.width * escala
    const h = logo.height * escala
    const x = (i % columnas) * lado + (lado - w) / 2
    const y = Math.floor(i / columnas) * lado + (lado - h) / 2
    pincel.drawImage(logo, x, y, w, h)
  }
  return lienzo.encode('avif', { quality: 50, speed: 6 })
}
