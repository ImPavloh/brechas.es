export const riesgos = ['Muy alto', 'Alto', 'Medio', 'Bajo'] as const
export type Riesgo = (typeof riesgos)[number]

/** Columnas de la empresa que deciden sus etiquetas. */
export interface Distintivos {
  /** Sociedad del IBEX 35: la propia empresa o su matriz. */
  ibex35: string | null
  /** 1 si factura más de 1.000 millones de euros al año. */
  gran_empresa: number
  /** Empresa pública, organismo público o null si es privada. */
  publica: 'empresa' | 'organismo' | null
  /** Administración con menos de la mitad del capital, como «SEPI, 10 %». */
  participacion_publica: string | null
}
export interface Resumen extends Distintivos {
  empresa: string
  nombre: string
  fecha: string
  riesgo: Riesgo
  resumen: string
  titulo: string
  datos: string
  /** Día en que hay que volver a mirar el caso, o null si el alcance está claro. */
  revisar: string | null
}
export interface Brecha extends Resumen {
  hechos: string
  respuesta: string
  consejo: string
  revision: string
  fuentes: [string, string][]
}
export interface Sancion {
  empresa: string
  fecha: string
  autoridad: string
  /** Una resolución es un procedimiento cuyo resultado no recoge la ficha. */
  tipo: 'multa' | 'infraccion' | 'apercibimiento' | 'resolucion'
  /** Multa fijada, en euros, o null si no consta. */
  importe: number | null
  /** Lo que se pagó con las reducciones, si consta. */
  pagado: number | null
  nota: string | null
  expediente: string | null
  url: string | null
}
/** Certificado de seguridad vigente cuando ocurrió el incidente. */
export interface Certificacion {
  empresa: string
  fecha: string
  norma: 'ENS' | 'ISO 27001'
  /** Solo en el ENS. */
  categoria: 'BÁSICA' | 'MEDIA' | 'ALTA' | null
  /** Proveedor o filial con el certificado, o null si es la propia entidad. */
  titular: string | null
  desde: string
  hasta: string | null
  /** Día o mes del incidente. Si no consta, el de su detección o publicación, según `hito`. */
  momento: string
  hito: 'Ataque' | 'Incidente' | 'Se detectó' | 'Se conoció'
  cubre: string
  /** Si se sabe que el certificado incluía lo atacado. */
  incluia: 'Sí' | 'No consta' | 'No lo menciona'
  nota: string
  url: string
}
export interface Empresa extends Distintivos {
  id: string
  nombre: string
  brechas: number
  ultima: string
}

/** Casos que destaca la portada: los de mayor riesgo entre los más recientes. */
export const graves = { riesgos: ['Muy alto', 'Alto'], dias: 30, cantidad: 4 } as const

export const slug = (b: Pick<Resumen, 'empresa' | 'fecha'>) => b.empresa + '-' + b.fecha
export const original = (id: string) => '/logos/' + id + '.png'
export const miniatura = (id: string) => '/logos/' + id + '.avif'
// Crear un formateador cuesta más que usarlo, y cada lista escribe cientos de fechas.
const formato = (month: 'short' | 'long', locale = 'es-ES') =>
  new Intl.DateTimeFormat(locale, { timeZone: 'UTC', day: 'numeric', month, year: 'numeric' })
// PURE los deja fuera del JavaScript del buscador, que no escribe fechas.
const largo = /* @__PURE__ */ formato('long')
const corto = /* @__PURE__ */ formato('short')
const llarg = /* @__PURE__ */ formato('long', 'ca-ES')
// Algunos motores incluyen «de» y «del» incluso en el formato corto. Evitamos que
// una misma fecha cambie al filtrar o se desborde de la columna.
const mesos = [
  'gen.',
  'febr.',
  'març',
  'abr.',
  'maig',
  'juny',
  'jul.',
  'ag.',
  'set.',
  'oct.',
  'nov.',
  'des.',
]
export const fecha = (iso: string, corta = false, ca = false) => {
  if (ca && corta) {
    const [anyo, mes, dia] = iso.split('-')
    return Number(dia) + ' ' + mesos[Number(mes) - 1] + ' ' + anyo
  }
  const formato = ca ? llarg : corta ? corto : largo
  return formato.format(new Date(iso))
}

// La lectura de los días 1 y 11 empieza por una vocal: «l’1», «de l’11».
export function articleData(iso: string, prep: 'de' | 'a' | '' = '') {
  if (['01', '11'].includes(iso.slice(8, 10))) return (prep ? prep + ' ' : '') + 'l’'
  return prep === 'de' ? 'del ' : prep === 'a' ? 'al ' : 'el '
}
export const avisoDel = (iso: string, ca: boolean) =>
  ca ? 'Avís ' + articleData(iso, 'de') : 'Aviso del '
