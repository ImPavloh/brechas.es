declare module 'cloudflare:workers' {
  export const env: {
    DB: import('@cloudflare/workers-types').D1Database
    AVISOS: import('@cloudflare/workers-types').KVNamespace
    BUSQUEDAS: import('@cloudflare/workers-types').RateLimit
    TURNSTILE?: string
  }
  export const exports: {
    Limite: import('@cloudflare/workers-types').DurableObjectNamespace<import('./limite').Limite>
  }
  export const DurableObject: typeof import('@cloudflare/workers-types').CloudflareWorkersModule.DurableObject
  export const waitUntil: (tarea: Promise<unknown>) => void
}

declare module 'virtual:aepd-portada' {
  export interface PortadaAepd {
    mes: string
    year: string
    previo: string
    url: string
    formulario: number
    recibidas: number
    anterior: string
    variacion: number
    totalPrevio: number
    totalActual: number
    veces: number
    malintencionado: number
    personasUltimo: number
    medios: [string, number][]
    severidad: [string, number][]
    notificaciones: import('./data/aepd-formato').SerieBase
  }
  export const portadaAepd: PortadaAepd
}

declare module 'virtual:registro-estatico' {
  export type BrechaEstatica = import('./data/registro').Brecha & {
    sector: string
    datosOriginales: string
    slug: string
    fechaMs: number
    /** Orden en que se añadió al registro. */
    alta: number
    /** Datos que la ficha da por expuestos o posiblemente expuestos. */
    expuestos: import('./data/guias').Dato[]
    /** Días exactos documentados, o null si las fuentes no los dan. */
    incidente: string | null
    deteccion: string | null
    aviso: string
    /** Proveedor o ataque que causó la brecha. */
    origen: string | null
    /** 1 si se atribuye a un proveedor sin nombrarlo. */
    proveedor_anonimo: number
    privacidad: string | null
    sancion: import('./data/registro').Sancion | null
    certificaciones: import('./data/registro').Certificacion[]
  }
  export type EmpresaEstatica = import('./data/registro').Distintivos & {
    id: string
    nombre: string
    sector: string
    /** Correo de protección de datos que la entidad ha dado a los afectados. */
    privacidad: string | null
  }
  export interface Origen {
    id: string
    nombre: string
    descripcion: string
  }
  export interface RegistroCliente {
    e: [
      id: string,
      nombre: string,
      ibex35: string | null,
      gran_empresa: number,
      publica: 'empresa' | 'organismo' | null,
      participacion_publica: string | null,
      sector: string,
    ][]
    b: [
      empresaIdx: number,
      fecha: string,
      riesgoIdx: number,
      resumen: string,
      extraNorm: string,
      revisar: 0 | 1,
      /** Letras de los datos expuestos, como «dneo». Ver cruzables en cruce.ts. */
      expuestos: string,
    ][]
  }
  export function registro(ca: boolean): {
    brechas: BrechaEstatica[]
    empresas: EmpresaEstatica[]
    origenes: Origen[]
    registroCliente: RegistroCliente
  }
  export const brechas: BrechaEstatica[]
  export const empresas: EmpresaEstatica[]
}
