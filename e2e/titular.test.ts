import { expect, test } from 'bun:test'
import { sinNombre } from '../src/data/titular'

test('quita el nombre que ya encabeza la tarjeta', () => {
  const casos = [
    [
      'Descarga de datos de clientes de Olistic en un proveedor',
      'Olistic',
      'Descarga de datos de clientes en un proveedor',
    ],
    [
      'Un ciberataque a GMR Canarias interrumpió la tramitación',
      'GMR Canarias',
      'Un ciberataque interrumpió la tramitación',
    ],
    [
      'Robo de datos de clientes de la agencia de viajes Destinia',
      'Destinia',
      'Robo de datos de clientes de la agencia de viajes',
    ],
    [
      'Intrusión en los sistemas de ZeroTier, el servicio para crear redes',
      'ZeroTier',
      'Intrusión en los sistemas del servicio para crear redes',
    ],
    [
      'Accés a dades de clients d’UFD, la distribuïdora elèctrica de Naturgy',
      'UFD',
      'Accés a dades de clients de la distribuïdora elèctrica de Naturgy',
    ],
    [
      'Datos de reservas de R2 Hotels, usados para estafar por WhatsApp',
      'R2 Hotels',
      'Datos de reservas, usados para estafar por WhatsApp',
    ],
  ]
  for (const [titulo, nombre, corto] of casos) expect(sinNombre(titulo, nombre)).toBe(corto)
})

test('no toca un titular que quedaría cojo', () => {
  const casos = [
    ['Acceso irregular a datos de clientes de Movistar y O2', 'Movistar'],
    ['Ataque a Add4u, proveedor informático de ayuntamientos', 'Add4u'],
    ['Consultas a un fichero de solvencia hechas en nombre de Ayvens', 'Ayvens'],
    ['Robo de datos de clientes de varias corredurías que usan MPM Software', 'MPM Software'],
    ['Accesos no autorizados a datos personales en Boston Scientific Ibérica', 'Boston Scientific'],
    ['Extracción de datos de clientes de Aena Parking tras un ataque a Aena', 'Aena'],
    ['Datos de Iberia Plus expuestos en el proveedor SITA', 'Iberia'],
    ['Ataque informático a Parques Reunidos', 'Parques Reunidos'],
    ['Marchena publica los nombres y turnos de sus policías locales', 'Ayuntamiento de Marchena'],
  ]
  for (const [titulo, nombre] of casos) expect(sinNombre(titulo, nombre)).toBe(titulo)
})
