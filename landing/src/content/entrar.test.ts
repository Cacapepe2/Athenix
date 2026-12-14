import test from 'node:test'
import assert from 'node:assert/strict'
import { DESTINO_PADRAO, destinoSeguro, LIMITE_EMAIL, mensagemDeErro, validarEmail } from './entrar.ts'

test('e-mail: aceita e normaliza; recusa vazio, sem @, sem domínio e longo demais', () => {
  assert.deepEqual(validarEmail('  Ana.Ribeiro@Distribuidora.com.br '), { ok: true, email: 'ana.ribeiro@distribuidora.com.br' })
  for (const ruim of ['', '   ', 'ana', 'ana@', 'ana@empresa', 'ana @empresa.com', 'ana@@empresa.com', 'a'.repeat(LIMITE_EMAIL) + '@x.com']) assert.equal(validarEmail(ruim).ok, false, ruim)
})

test('volta depois do login: só telas da demo no mesmo site', () => {
  assert.equal(destinoSeguro('/demo/tarefas?norma=ren1174'), '/demo/tarefas?norma=ren1174')
  assert.equal(destinoSeguro('/demo'), '/demo')
  for (const ruim of [null, '', 'https://mal.com', '//mal.com/demo', '/\\mal.com', '/demonio', '/', '/demo/entrar', '/demo x']) assert.equal(destinoSeguro(ruim), DESTINO_PADRAO, String(ruim))
})

test('erros do Supabase viram frases claras; convite é o caso principal', () => {
  assert.match(mensagemDeErro('Signups not allowed for otp'), /não foi convidado/)
  assert.match(mensagemDeErro('Signups not allowed for this instance'), /não foi convidado/)
  assert.match(mensagemDeErro('Email link is invalid or has expired'), /expirou/)
  assert.match(mensagemDeErro('For security purposes, you can only request this after 42 seconds.'), /Aguarde/)
  assert.equal(mensagemDeErro(null), '')
})
