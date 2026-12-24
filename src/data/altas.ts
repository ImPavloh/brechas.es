/** Fichas que lleva el canal RSS. En las tandas grandes se añaden más de 40 en un par de días. */
export const altasCanal = 50

interface Alta {
  /** Crece con cada ficha añadida (el rowid de D1). */
  alta: number
  revision: string
}

/**
 * Las últimas fichas añadidas al registro, de la más nueva a la más antigua, con el día en que se
 * publicaron. D1 no guarda ese día, pero se deduce: ninguna ficha se añadió después de su revisión ni
 * después de las que la siguen. Así, revisar una ficha antigua no la hace pasar por nueva.
 */
export function ultimasAltas<T extends Alta>(brechas: readonly T[], cantidad = altasCanal) {
  let publicada = '9999-12-31'
  return brechas
    .toSorted((a, b) => b.alta - a.alta)
    .slice(0, cantidad)
    .map((b) => {
      if (b.revision < publicada) publicada = b.revision
      return { ...b, publicada }
    })
}
