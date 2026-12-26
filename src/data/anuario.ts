import type { BrechaEstatica } from 'virtual:registro-estatico'
import { esInstitucion } from './filtros.ts'
import { datos } from './guias.ts'
import { diasHastaAviso, mediana } from './plazos.ts'
import { riesgos } from './registro.ts'

export const anioInforme = '2026'

type Aviso = Pick<BrechaEstatica, 'empresa' | 'fecha' | 'riesgo' | 'revisar'>
type Ficha = Aviso &
  Pick<
    BrechaEstatica,
    'publica' | 'revision' | 'sector' | 'incidente' | 'deteccion' | 'aviso' | 'expuestos' | 'origen'
  >

/** La lámina y el informe usan la misma selección y el mismo orden de trazos. */
export function resumenAnual<T extends Aviso>(registro: T[]) {
  const fichas = registro
    .filter((b) => b.fecha.startsWith(anioInforme + '-'))
    .toSorted((a, b) => a.fecha.localeCompare(b.fecha))
  return {
    fichas,
    total: fichas.length,
    entidades: new Set(fichas.map((b) => b.empresa)).size,
    ultimoAviso: fichas.at(-1)?.fecha,
    pendientes: fichas.filter((b) => b.revisar).length,
    niveles: riesgos.map((riesgo) => ({
      riesgo,
      cantidad: fichas.filter((b) => b.riesgo === riesgo).length,
    })),
  }
}

/** Un aviso equivale a una ficha. Varias entidades pueden compartir un mismo incidente. */
export function anuario<T extends Ficha>(registro: T[]) {
  const resumen = resumenAnual(registro)
  const { fichas } = resumen
  const entidades = [...Map.groupBy(fichas, (b) => b.empresa).values()]
  const instituciones = entidades.filter(([b]) => esInstitucion(b)).length
  const meses = Array.from({ length: 12 }, () => [] as T[])
  for (const b of fichas) meses[Number(b.fecha.slice(5, 7)) - 1].push(b)
  const maximo = Math.max(...meses.map((mes) => mes.length))
  const sectores = [...Map.groupBy(fichas, (b) => b.sector)]
    .map(([sector, lista]) => ({ sector, cantidad: lista.length }))
    .sort((a, b) => b.cantidad - a.cantidad || a.sector.localeCompare(b.sector, 'es'))
  const categorias = datos
    .map((dato) => ({ dato, cantidad: fichas.filter((b) => b.expuestos.includes(dato)).length }))
    .sort((a, b) => b.cantidad - a.cantidad)

  // El origen se elige editorialmente. Las marcas y los enlaces salen del registro del año.
  const yotpo = fichas.filter((b) => b.origen === 'yotpo')
  const plazos = fichas.map(diasHastaAviso)
  const espera = (desde: 'incidente' | 'deteccion') => {
    const dias = plazos.map((d) => d[desde]).filter((n) => n !== null)
    return { casos: dias.length, mediana: dias.length ? mediana(dias) : null }
  }
  return {
    ...resumen,
    meses,
    maximo,
    sectores,
    categorias,
    yotpo,
    revision: fichas
      .map((b) => b.revision)
      .sort()
      .at(-1),
    empresas: entidades.length - instituciones,
    instituciones,
    reiteradas: entidades.filter((lista) => lista.length > 1).length,
    incidente: espera('incidente'),
    deteccion: espera('deteccion'),
  }
}
