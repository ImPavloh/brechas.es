import { expect, test } from 'bun:test'
import { guias } from '../src/data/guias-textos'

const policiaOnline = 'denuncias.policia.es/OVD'
const guardiaCivilOnline = 'guardiacivil.sede.gob.es'
const texto = (dato: string) => JSON.stringify(guias[dato as keyof typeof guias])

// La Policía solo admite por internet los cargos hechos con los datos de una tarjeta, no los recibos.
test('solo la guía de tarjeta enlaza a la denuncia online de la Policía', () => {
  const conEnlace = Object.keys(guias).filter((dato) => texto(dato).includes(policiaOnline))
  expect(conEnlace).toEqual(['tarjeta'])
})

test('las guías de IBAN y tarjeta ofrecen la denuncia online de la Guardia Civil', () => {
  expect(texto('iban')).toContain(guardiaCivilOnline)
  expect(texto('tarjeta')).toContain(guardiaCivilOnline)
})

test('las guías de DNI y salud mandan a denunciar en persona', () => {
  expect(texto('dni')).toContain('no se puede denunciar por internet')
  expect(texto('salud')).toContain('no se pueden denunciar por internet')
})
