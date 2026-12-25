interface Fechas {
  incidente: string | null
  deteccion: string | null
  aviso: string
}

const entre = (desde: string | null, hasta: string) =>
  desde ? Math.round((Date.parse(hasta) - Date.parse(desde)) / 864e5) : null

/** Días hasta el aviso desde el incidente y desde que la entidad lo detectó. Null si no consta el día. */
export const diasHastaAviso = ({ incidente, deteccion, aviso }: Fechas) => ({
  incidente: entre(incidente, aviso),
  deteccion: entre(deteccion, aviso),
})

export const enDias = (n: number, ca = false) =>
  ca ? (n === 1 ? '1 dia' : n + ' dies') : n === 1 ? '1 día' : n + ' días'
const pasaron = (n: number) => (n === 1 ? 'Pasó 1 día' : `Pasaron ${n} días`)

/** «Pasaron 15 días desde el incidente hasta el aviso y 2 desde que se detectó». */
export function frasePlazo(fechas: Fechas, ca = false) {
  const { incidente, deteccion } = diasHastaAviso(fechas)
  if (ca) {
    const vanPassar = (n: number) => (n === 1 ? 'Va passar 1 dia' : `Van passar ${n} dies`)
    if (incidente === 0) return 'L’avís va arribar el mateix dia de l’incident.'
    if (incidente !== null)
      return (
        vanPassar(incidente) +
        ' entre l’incident i l’avís' +
        (deteccion === null || deteccion === incidente
          ? ''
          : deteccion === 0
            ? ', que va arribar el mateix dia que es va detectar'
            : ` i ${deteccion} des que es va detectar`) +
        '.'
      )
    if (deteccion === null) return ''
    return deteccion === 0
      ? 'L’avís va arribar el mateix dia que es va detectar.'
      : vanPassar(deteccion) + ' des que es va detectar fins a l’avís.'
  }
  if (incidente === 0) return 'El aviso llegó el mismo día del incidente.'
  if (incidente !== null)
    return (
      pasaron(incidente) +
      ' desde el incidente hasta el aviso' +
      (deteccion === null || deteccion === incidente
        ? ''
        : deteccion === 0
          ? ', que llegó el mismo día en que se detectó'
          : ` y ${deteccion} desde que se detectó`) +
      '.'
    )
  if (deteccion === null) return ''
  return deteccion === 0
    ? 'El aviso llegó el mismo día en que se detectó.'
    : pasaron(deteccion) + ' desde que se detectó hasta el aviso.'
}

export function mediana(valores: number[]) {
  const orden = valores.toSorted((a, b) => a - b)
  const centro = orden.length >> 1
  return orden.length % 2 ? orden[centro] : (orden[centro - 1] + orden[centro]) / 2
}
