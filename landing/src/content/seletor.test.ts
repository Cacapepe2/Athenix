import test from 'node:test'
import assert from 'node:assert/strict'
import { buscarPorTexto, moverAtiva } from './seletor.ts'

test('setas, Home/End e páginas, sem dar a volta nas pontas', () => {
  assert.equal(moverAtiva(0, 'ArrowDown', 5), 1)
  assert.equal(moverAtiva(4, 'ArrowDown', 5), 4)
  assert.equal(moverAtiva(0, 'ArrowUp', 5), 0)
  assert.equal(moverAtiva(2, 'Home', 5), 0)
  assert.equal(moverAtiva(2, 'End', 5), 4)
  assert.equal(moverAtiva(1, 'PageDown', 5), 4)
  assert.equal(moverAtiva(1, 'a', 5), null)
  assert.equal(moverAtiva(0, 'ArrowDown', 0), null)
})

test('busca pela primeira letra: sem acento, repetir a letra avança, várias letras refinam', () => {
  const r = ['Ana Ribeiro', 'Bruno Costa', 'Carla Mendes', 'Concluída', 'Élisa Ramos']
  assert.equal(buscarPorTexto(r, 'c', 0), 2)
  assert.equal(buscarPorTexto(r, 'c', 2), 3)
  assert.equal(buscarPorTexto(r, 'c', 3), 2, 'dá a volta')
  assert.equal(buscarPorTexto(r, 'con', 2), 3)
  assert.equal(buscarPorTexto(r, 'e', 0), 4, 'ignora acento')
  assert.equal(buscarPorTexto(r, 'z', 0), null)
})
