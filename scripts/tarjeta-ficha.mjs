import { sinNombre } from '../src/data/titular.ts'

const tinta = '#19191b'
// Los colores y las barras del icono de riesgo de la web (.level0–3 en global.css), en grande.
const niveles = {
  Bajo: { barras: 1, fondo: '#4f9160', sobre: tinta },
  Medio: { barras: 2, fondo: '#deab15', sobre: tinta },
  Alto: { barras: 3, fondo: '#f17f30', sobre: tinta },
  'Muy alto': { barras: 4, fondo: '#c9201f', sobre: 'white' },
}
const panel = 820
const margen = 64
const ancho = panel - margen - 60
const logo = 112

/** Reparte el texto en las líneas justas y, sin añadir ninguna, iguala su longitud. */
function repartir(ctx, texto, max) {
  const partir = (limite) => {
    const lineas = ['']
    for (const palabra of texto.split(' ')) {
      const junta = (lineas.at(-1) + ' ' + palabra).trim()
      if (ctx.measureText(junta).width <= limite) lineas[lineas.length - 1] = junta
      else lineas.push(palabra)
    }
    return lineas[0] ? lineas : lineas.slice(1)
  }
  const cabe = (lineas, limite) => lineas.every((l) => ctx.measureText(l).width <= limite)
  let mejor = partir(max)
  if (!cabe(mejor, max)) return null
  for (let limite = max - 10; limite > max / 2; limite -= 10) {
    const lineas = partir(limite)
    if (lineas.length > mejor.length || !cabe(lineas, limite)) break
    mejor = lineas
  }
  return mejor
}

/** Primer cuerpo de letra con el que el texto cabe. Cada opción es [cuerpo, líneas como máximo]. */
function encajar(ctx, texto, max, fuente, opciones) {
  for (const [cuerpo, maximo] of opciones) {
    ctx.font = fuente(cuerpo)
    const lineas = repartir(ctx, texto, max)
    if (lineas && lineas.length <= maximo) return { cuerpo, lineas }
  }
  throw new Error('Texto demasiado largo para la tarjeta: ' + texto)
}

/** Tarjeta de una ficha: a la izquierda, qué pasó y a quién; a la derecha, el riesgo. */
export function pintarFicha(ctx, { huella, marca, nombre, titulo, aviso, riesgo, etiqueta, nivel }) {
  const { barras, fondo, sobre } = niveles[riesgo]
  ctx.textAlign = 'left'
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 1200, 630)
  ctx.fillStyle = fondo
  ctx.fillRect(panel, 0, 1200 - panel, 630)

  ctx.fillStyle = sobre
  ctx.font = '34px RegistroSans'
  ctx.fillText(etiqueta, panel + 40, 92, 300)
  ctx.font = '500 80px RegistroSerif'
  ctx.fillText(nivel, panel + 37, 172, 303)
  for (const [i, alto] of [110, 190, 270, 350].entries()) {
    ctx.globalAlpha = i < barras ? 1 : 0.22
    ctx.fillRect(panel + 40 + i * 78, 630 - alto, 66, alto)
  }
  ctx.globalAlpha = 1

  ctx.drawImage(huella, margen - 2, 50, 47, 50)
  ctx.fillStyle = tinta
  ctx.font = '42px RegistroSerif'
  ctx.fillText('brechas.es', margen + 56, 90)

  const escala = logo / Math.max(marca.width, marca.height)
  const w = marca.width * escala
  const h = marca.height * escala
  const y = 156
  ctx.drawImage(marca, margen + (logo - w) / 2, y + (logo - h) / 2, w, h)

  const serif = (cuerpo) => `500 ${cuerpo}px RegistroSerif`
  const cabecera = encajar(ctx, nombre, ancho - logo - 26, serif, [
    [78, 1],
    [70, 1],
    [62, 1],
    [54, 2],
    [48, 2],
    [42, 2],
    [36, 3],
    [32, 3],
  ])
  const salto = cabecera.cuerpo * 1.08
  const centro = y + logo / 2 + cabecera.cuerpo * 0.33 - ((cabecera.lineas.length - 1) * salto) / 2
  for (const [i, linea] of cabecera.lineas.entries())
    ctx.fillText(linea, margen + logo + 26, centro + i * salto)

  const sans = (cuerpo) => cuerpo + 'px RegistroSans'
  const texto = encajar(ctx, sinNombre(titulo, nombre), ancho, sans, [
    [50, 3],
    [46, 3],
    [42, 4],
    [38, 4],
    [34, 5],
  ])
  for (const [i, linea] of texto.lineas.entries())
    ctx.fillText(linea, margen, 352 + i * texto.cuerpo * 1.22)

  ctx.fillStyle = '#575759'
  ctx.font = '32px RegistroSans'
  ctx.fillText(aviso, margen, 574, ancho)
}
