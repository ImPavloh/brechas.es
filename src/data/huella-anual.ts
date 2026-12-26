import { type Riesgo, riesgos } from './registro.ts'

// La portada, el gráfico de riesgo y las imágenes para compartir usan los mismos trazos.
export const tintas = ['#ff6c92', '#ffbc68', '#aa9fff', '#73edd6'] as const
export const fondoAnual = '#25194a'

/** Crestas de la huella de brechas.es, en un cuadrado de 600 unidades. Cada
 * cresta tiene dos colas y un arco. Su parámetro es la distancia recorrida. */
function cresta(radio: number) {
  const cola = 286 * (1 - (radio / 264) ** 1.6) ** 0.65
  const arco = Math.PI * radio
  const largo = 2 * cola + arco
  const punto = (distancia: number) => {
    let x, y
    if (distancia < cola || distancia > cola + arco) {
      const izquierda = distancia < cola
      y = izquierda ? cola - distancia : distancia - cola - arco
      x = (izquierda ? -1 : 1) * (radio + 0.00094 * y * y) - 0.00021 * y * y
    } else {
      const angulo = (distancia - cola) / radio
      x = -radio * Math.cos(angulo)
      y = -radio * Math.sin(angulo)
    }
    // Inclinación de 22° del símbolo original.
    return [300 + x * 0.927 - y * 0.375, 287 + x * 0.375 + y * 0.927]
  }
  return { largo, punto }
}

export function huellaAnual(fichas: { riesgo: Riesgo }[]) {
  const total = fichas.length
  const surcos = Math.min(14, Math.max(1, Math.floor(total / 3)))
  const paso = 252 / surcos
  const ancho = Math.round(paso * 0.63)
  const curvas = Array.from({ length: surcos }, (_, i) => cresta(252 - i * paso))
  const recorrido = curvas.reduce((suma, curva) => suma + curva.largo, 0)
  const trazos = []
  let acumulado = 0
  for (const { largo, punto } of curvas) {
    // Redondear el acumulado evita perder o inventar fichas entre dos surcos.
    acumulado += largo
    const n = Math.round((total * acumulado) / recorrido) - trazos.length
    for (let i = 0; i < n; i++) {
      const salto = largo / n
      const margen = Math.min(ancho * 0.78, salto * 0.36)
      const inicio = i * salto + margen
      const longitud = salto - 2 * margen
      const partes = Math.ceil(longitud / 9)
      let d = ''
      for (let j = 0; j <= partes; j++) {
        const [x, y] = punto(inicio + (j * longitud) / partes)
        d += (j ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1)
      }
      const nivel = riesgos.indexOf(fichas[trazos.length].riesgo)
      trazos.push({ d, nivel, color: tintas[nivel] })
    }
  }
  return { ancho, trazos }
}
