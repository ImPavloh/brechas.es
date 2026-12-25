import { datosConGuia } from './guias.ts'

const { salud, dni, tarjeta, iban, contrasena, contacto } = datosConGuia

export interface Cruzable {
  letra: string
  nombre: string
  /** Trazado del icono, de 24 × 24. */
  icono: string
  /** Los más peligrosos en malas manos: van primero y en rojo. */
  delicado?: boolean
  /** Guía con lo que se puede hacer. */
  ruta?: string
}

/**
 * Datos que se pueden juntar entre las brechas de varias empresas, en el orden en que se muestran.
 * La letra los abrevia en /datos/registro.json.
 */
export const cruzables: Cruzable[] = [
  {
    ...dni,
    nombre: 'DNI o pasaporte',
    icono: 'M3 5h18v14H3ZM10.5 10.5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5.5 16q3-3.5 6 0M14.5 10H18M14.5 14H18',
    delicado: true,
  },
  {
    letra: 'g',
    nombre: 'Copia del DNI',
    icono: 'M3 9h13v11H3ZM7 9V5h14v11h-5M6 13h7M6 16.5h4',
    delicado: true,
    ruta: dni.ruta,
  },
  {
    ...contrasena,
    icono: 'M5 11h14v10H5ZM8 11V7.5a4 4 0 0 1 8 0V11M12 15v2',
    delicado: true,
  },
  { ...tarjeta, nombre: 'Tarjeta', icono: 'M3 5h18v14H3ZM3 10h18M6.5 15H11', delicado: true },
  {
    ...iban,
    nombre: 'Cuenta bancaria',
    icono: 'M3.5 9.5 12 4l8.5 5.5ZM3.5 20h17M6 9.5V17m4-7.5V17m4-7.5V17m4-7.5V17',
    delicado: true,
  },
  {
    ...salud,
    nombre: 'Salud',
    icono: 'M12 20.5C5 15.5 3 12.5 3 9a4.7 4.7 0 0 1 9-2 4.7 4.7 0 0 1 9 2c0 3.5-2 6.5-9 11.5Z',
    delicado: true,
  },
  {
    letra: 'q',
    nombre: 'Seguridad Social',
    icono: 'M12 3 3.5 6v5c0 5 4 9 8.5 10 4.5-1 8.5-5 8.5-10V6ZM12 8.5v7M8.5 12h7',
    delicado: true,
  },
  { letra: 'n', nombre: 'Nombre', icono: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21c0-9 16-9 16 0' },
  {
    letra: 'h',
    nombre: 'Fotografía',
    icono: 'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  },
  {
    letra: 'o',
    nombre: 'Teléfono',
    icono: 'M8.5 2.5h7q1.5 0 1.5 1.5v16q0 1.5-1.5 1.5h-7Q7 21.5 7 20V4q0-1.5 1.5-1.5ZM11 18.5h2',
    ruta: contacto.ruta,
  },
  { letra: 'e', nombre: 'Correo', icono: 'M3 5h18v14H3ZM3 6l9 7 9-7', ruta: contacto.ruta },
  {
    letra: 'a',
    nombre: 'Dirección',
    icono: 'M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5M10 20v-6h4v6',
    ruta: contacto.ruta,
  },
  // Solo cuando la ficha habla de «datos de contacto» sin decir cuáles.
  {
    letra: 'm',
    nombre: 'Contacto',
    icono: 'M4 4h16v13h-9l-4 4v-4H4ZM8 9h8M8 12.5h5',
    ruta: contacto.ruta,
  },
  {
    letra: 'f',
    nombre: 'Nacimiento',
    icono: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M8 3v4m8-4v4',
  },
  {
    letra: 'x',
    nombre: 'Sexo o nacionalidad',
    icono: 'M8 4h12v16H8ZM8 8H4m4 4H4m4 4H4M11.5 9H17M11.5 13H17',
  },
  { letra: 'l', nombre: 'Trabajo o estudios', icono: 'M4 8h16v11H4ZM9 8V5h6v3M4 13h16' },
  { letra: 'k', nombre: 'Contratos', icono: 'M6 3h8l4 4v14H6ZM14 3v4h4M9 12h6M9 16h6' },
  { letra: 'p', nombre: 'Compras', icono: 'M5 8h14l1 13H4ZM8.5 11V7a3.5 3.5 0 0 1 7 0v4' },
  { letra: 'r', nombre: 'Viajes y reservas', icono: 'M4 8h16v12H4ZM9 8V4h6v4M8.5 8v12M15.5 8v12' },
  {
    letra: 'v',
    nombre: 'Vehículo',
    icono: 'M3 17v-5l2.5-6h13L21 12v5ZM3 12h18M6 17v2.5M18 17v2.5M6.5 14.5h1M16.5 14.5h1',
  },
]

const nombresCa: Record<string, string> = {
  d: 'DNI o passaport',
  g: 'Còpia del DNI',
  c: 'Contrasenya',
  t: 'Targeta',
  i: 'Compte bancari',
  s: 'Salut',
  q: 'Seguretat Social',
  n: 'Nom',
  h: 'Fotografia',
  o: 'Telèfon',
  e: 'Correu',
  a: 'Adreça',
  m: 'Contacte',
  f: 'Naixement',
  x: 'Sexe o nacionalitat',
  l: 'Feina o estudis',
  k: 'Contractes',
  p: 'Compres',
  r: 'Viatges i reserves',
  v: 'Vehicle',
}
export const datosCruzables = (ca: boolean) =>
  ca ? cruzables.map((dato) => ({ ...dato, nombre: nombresCa[dato.letra] })) : cruzables
