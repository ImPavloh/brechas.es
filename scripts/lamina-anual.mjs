import { createCanvas, GlobalFonts, Path2D } from '@napi-rs/canvas'
import { resumenAnual } from '../src/data/anuario.ts'
import { fondoAnual, huellaAnual, tintas } from '../src/data/huella-anual.ts'
import { elegirIdioma, nivel } from '../src/data/idioma.ts'
import { articleData, fecha } from '../src/data/registro.ts'
import { encodePng8 } from './png8.mjs'

// En desarrollo el servidor de Astro no pasa por la generación de las demás tarjetas.
export function laminaAnual(brechas, ca, vertical) {
  for (const nombre of ['RegistroSans', 'RegistroSerif'])
    if (!GlobalFonts.has(nombre)) GlobalFonts.registerFromPath('src/fonts/' + nombre + '.woff2', nombre)

  const t = elegirIdioma(ca)
  const { fichas, total, entidades, ultimoAviso, niveles, pendientes } = resumenAnual(brechas)
  const { ancho, trazos } = huellaAnual(fichas)
  const [w, h] = vertical ? [1080, 1920] : [1200, 630]
  const ctx = createCanvas(w, h).getContext('2d')
  ctx.fillStyle = fondoAnual
  ctx.fillRect(0, 0, w, h)
  const marfil = '#fff8f1'
  const claro = '#d9d2fa'
  function texto(s, x, y, tam, { serif = false, color = marfil, max = 950 } = {}) {
    ctx.fillStyle = color
    ctx.font = tam + 'px ' + (serif ? 'RegistroSerif' : 'RegistroSans')
    ctx.letterSpacing = (serif ? -0.05 : -0.025) * tam + 'px'
    ctx.fillText(s, x, y, max)
  }
  function huella(x, y, lado) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(lado / 600, lado / 600)
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.lineWidth = ancho
    for (const { d, color } of trazos) {
      ctx.strokeStyle = color
      ctx.stroke(new Path2D(d))
    }
    ctx.restore()
  }

  const titular = t('La huella', 'L’empremta')
  const segunda = t('de 2026', 'del 2026')
  const avisos = total + t(' avisos de brechas en España', ' avisos de bretxes a Espanya')
  const corte =
    t('Último aviso del ', 'Últim avís ' + articleData(ultimoAviso, 'de')) +
    fecha(ultimoAviso, false, ca)
  if (vertical) {
    ctx.textAlign = 'center'
    texto(titular + ' ' + segunda, 540, 195, ca ? 103 : 119, { serif: true })
    texto(avisos, 540, 287, 51)
    texto(entidades + t(' entidades', ' entitats'), 540, 353, 46, { color: claro })
    huella(130, 375, 820)
    texto(t('Riesgo estimado por aviso', 'Risc estimat per avís'), 540, 1260, 45, { serif: true })
    for (const [i, { riesgo, cantidad }] of niveles.entries()) {
      const x = 181 + 239 * i
      texto(String(cantidad), x, 1394, 97, { color: tintas[i] })
      texto(nivel(riesgo, ca), x, 1459, 40)
    }
    texto(
      pendientes + t(' casos con alcance por confirmar', ' casos amb l’abast per confirmar'),
      540,
      1575,
      40,
      { color: claro },
    )
    texto(corte, 540, 1631, 39, { color: claro })
    texto(t('brechas.es/2026/', 'brechas.es/ca/2026/'), 540, 1790, 70, { serif: true, color: tintas[1] })
  } else {
    huella(598, 19, 592)
    texto('brechas.es', 69, 91, 48, { serif: true, color: tintas[1] })
    texto(titular, 65, 260, ca ? 117 : 134, { serif: true, max: 555 })
    texto(segunda, 65, 389, 134, { serif: true, max: 555 })
    texto(avisos, 68, 504, 36, { max: 550 })
    texto(corte, 68, 554, 26, { color: claro })
  }
  return encodePng8(ctx.getImageData(0, 0, w, h).data, w, h)
}
