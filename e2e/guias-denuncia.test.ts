import { expect, test } from 'bun:test'
import { guias } from '../src/data/guias-textos'

const policiaOnline = 'denuncias.policia.es/OVD'
const guardiaCivilOnline = 'guardiacivil.sede.gob.es'
const texto = (dato: string) => JSON.stringify(guias[dato as keyof typeof guias])

test('solo las guías de IBAN y tarjeta enlazan a la denuncia online de la Policía', () => {
  const conEnlace = Object.keys(guias).filter((dato) => texto(dato).includes(policiaOnline))
  expect(conEnlace.sort()).toEqual(['iban', 'tarjeta'])
})

test('las guías de IBAN y tarjeta ofrecen también la denuncia online de la Guardia Civil', () => {
  expect(texto('iban')).toContain(guardiaCivilOnline)
  expect(texto('tarjeta')).toContain(guardiaCivilOnline)
})

test('las guías de DNI y salud mandan a denunciar en persona', () => {
  expect(texto('dni')).toContain('no se puede denunciar por internet')
  expect(texto('salud')).toContain('no se pueden denunciar por internet')
})
