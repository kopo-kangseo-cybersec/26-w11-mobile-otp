import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decodeBase32, encodeBase32, generateSecret, generateTotp } from './totp.js'

test('Base32 encoding round-trips bytes without padding', () => {
  const bytes = new Uint8Array([0, 1, 2, 253, 254, 255])
  assert.deepEqual(decodeBase32(encodeBase32(bytes)), bytes)
})

test('generates a 160-bit secret using Base32', () => {
  const secret = generateSecret()
  assert.match(secret, /^[A-Z2-7]{32}$/u)
  assert.equal(decodeBase32(secret).length, 20)
})

test('matches the RFC 6238 SHA-1 test vector at 59 seconds', async () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'
  assert.equal(await generateTotp(secret, 59_000), '287082')
})
