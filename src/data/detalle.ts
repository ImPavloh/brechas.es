import { codigoDatos, type Dato } from './guias.ts'

// Se buscan en el texto en minúsculas y sin tildes.
const patrones: [letra: string, patron: RegExp][] = [
  [
    'n',
    /\bnombres?\b(?! de usuario| y clave de la red)|\bapellidos?\b|datos identificativos|datos (basicos|de (identidad|identificacion))/,
  ],
  [
    'g',
    /(copias?|imagen|imagenes|fotocopias?|fotos?|fotografias?) (escaneadas? )?(de los?|del|de) (dni|documento|pasaporte)|documentos? de identidad escaneados?|el documento escaneado|\bdni( o nie)? (y su archivo|\([^)]*imagen)/,
  ],
  [
    'h',
    /\bfoto(grafia)?s?\b(?! (de los?|del|de) (dni|documento|pasaporte))|\bselfie?s?\b|imagen del rostro/,
  ],
  ['f', /(fecha|ano|lugar) (y el lugar )?de nacimiento/],
  ['e', /\bcorreos?\b(?! postal)/],
  ['o', /\btelefonos?\b|\bmoviles\b|\bmovil\b/],
  ['a', /\bdireccion(es)?\b(?! (ip|de correo|del? correo|electronica|profesional))|\bdomicilios?\b/],
  ['q', /seguridad social/],
  ['x', /\bsexo\b|(?<!violencia de )\bgenero\b|\bnacionalidad\b|estado civil/],
  [
    'l',
    /\bnominas?\b(?! de (empleados|la plantilla))|salariales|laborales|\bpuestos?\b|curriculos?|\bprofesion\b|situacion laboral|academicos?|\bnotas?\b(?! guardadas| de sesion)|curso realizado|demandante de empleo|perfil profesional/,
  ],
  ['k', /\bpolizas?\b|\bcontratos?\b|\bcups\b|comercializadora|productos? contratados?/],
  [
    'p',
    /\bpedidos?\b|(?<!tarjeta para |usada en la )\bcompras?\b|comprados|precio del producto|(?<!se cobran las )\bfacturas?\b|historial de facturacion/,
  ],
  [
    'r',
    /\breservas?\b|\bestancia\b|\bbilletes?\b|\btrayectos\b|\bhotel(es)?\b|\bviajes\b|alojamiento|datos de vuelos/,
  ],
  ['v', /\bmatriculas?\b|bastidor/],
]

const sinTildes = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** Desde aquí, la frase dice qué queda fuera, qué se ignora o qué asegura solo el atacante. */
const descarte =
  /\b(no|ni|sin|exclu\w+|descart\w+|qued\w+ fuera|niega|nego|atacantes? (dicen?|afirm\w+|asegur\w+)|qilin afirma|los atacantes aseguran)\b.*/
const sinConfirmar = /^(no hay datos afectados confirmados|sin confirmar|no ha confirmado)/
export const estaSinConfirmar = (texto: string) => sinConfirmar.test(sinTildes(texto))
const sinDetalle =
  /\b(no|sin)\b[^.]*\b(detall|aclar|precis|concret|trascend|dice\b|dijo\b|publicado)|\bocult|\bcensur/
export const estaSinDetallar = (texto: string) => sinDetalle.test(sinTildes(texto))

const fuera = /(?<!\bno (?:se |le )?)\b(?:exclu\w+|descart\w+|qued\w+ fuera)\b(.*)/
/** Solo los delicados: son los que más tranquiliza saber que no están. */
const patronesFuera: [letra: string, patron: RegExp][] = [
  ['d', /\bdni\b|documentos? de identidad/],
  ['c', /\bcontrasenas?\b|\bclaves\b|\bcredenciales\b/],
  ['t', /\btarjetas?\b(?! de (fidelizacion|residencia))|\bde pago\b/],
  ['i', /\bbancari[oa]s?\b(?<!tarjetas? bancarias?)|\biban\b|numeros? de cuenta/],
  ['s', /\bsalud\b|\bmedicos?\b|\bclinic[oa]s?\b|\bsanitarios\b/],
]
/** Letras de los datos delicados que la entidad descarta, salvo los que la ficha da por expuestos. */
export function descartar(texto: string, expuestas: string) {
  const frases = sinTildes(texto).split(/[.;:]\s+/)
  const dicho = frases
    .map((frase) => frase.match(fuera)?.[1].replace(/\bno le consta\b.*/, '') ?? '')
    .join('. ')
  // Si otra frase habla del mismo dato, puede matizarlo o contradecirlo.
  const resto = frases.filter((frase) => !fuera.test(frase)).join('. ')
  return patronesFuera
    .filter(([letra, patron]) => !expuestas.includes(letra) && patron.test(dicho) && !patron.test(resto))
    .map(([letra]) => letra)
    .join('')
}

/**
 * Letras de `cruzables` que cita el texto de una ficha. Los datos con guía salen de `expuestos`, que se
 * revisa a mano. El resto se busca en el texto, sin lo que la entidad excluye.
 */
export function detallar(texto: string, expuestos: Dato[]) {
  const limpio = sinTildes(texto)
  const afirmado = sinConfirmar.test(limpio)
    ? ''
    : limpio
        // Lo que sigue a «De la plantilla» es de empleados, y la lista es de clientes.
        .replace(/(^|\. )de la plantilla.*/, '')
        .split(/[.;:]\s+/)
        .filter((frase) => !frase.includes('fue un error'))
        .map((frase) => frase.replace(descarte, ''))
        .join('. ')
  const contacto = expuestos.includes('contacto')
  const letras = patrones
    .filter(([letra, patron]) => (contacto || !'eoa'.includes(letra)) && patron.test(afirmado))
    .map(([letra]) => letra)
  const detallado = letras.some((letra) => 'eoa'.includes(letra))
  const guias = codigoDatos(expuestos.filter((dato) => dato !== 'contacto' || !detallado))
  return guias + letras.join('')
}
