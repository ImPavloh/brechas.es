import { expect, test } from 'bun:test'
import { esProveedorAjeno } from '../src/data/proveedor-ajeno'

test('no muestra como ajeno al proveedor que es la propia empresa aunque cambien las mayúsculas', () => {
  expect(esProveedorAjeno({ id: 'ebroker', nombre: 'ebroker' }, 'ebroker', 'Ebroker')).toBe(false)
})

test('ignora diferencias de mayúsculas y tildes al comparar nombres', () => {
  expect(
    esProveedorAjeno(
      { id: 'proveedor', nombre: 'Servicios de Atención' },
      'cliente',
      'servicios de atencion',
    ),
  ).toBe(false)
})

test('mantiene como ajeno a un proveedor diferente', () => {
  expect(
    esProveedorAjeno({ id: 'proveedor', nombre: 'Proveedor externo' }, 'cliente', 'Empresa cliente'),
  ).toBe(true)
})
