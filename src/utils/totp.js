const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP_MILLISECONDS = 30_000

export function encodeBase32(bytes) {
  let output = ''
  let bits = 0
  let value = 0

  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }

  if (bits > 0) output += BASE32_ALPHABET[(value << (5 - bits)) & 31]
  return output
}

export function decodeBase32(secret) {
  const normalized = secret.toUpperCase().replace(/=+$/u, '').replace(/\s/gu, '')
  if (!normalized || /[^A-Z2-7]/u.test(normalized)) {
    throw new Error('유효하지 않은 Base32 Secret입니다.')
  }

  const bytes = []
  let bits = 0
  let value = 0
  for (const character of normalized) {
    value = (value << 5) | BASE32_ALPHABET.indexOf(character)
    bits += 5
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255)
      bits -= 8
    }
  }
  return new Uint8Array(bytes)
}

export function generateSecret(byteLength = 20) {
  if (!Number.isInteger(byteLength) || byteLength < 16 || byteLength > 64) {
    throw new Error('Secret 길이는 16~64바이트여야 합니다.')
  }
  if (!globalThis.crypto?.getRandomValues) {
    throw new Error('안전한 난수 생성 API를 사용할 수 없습니다.')
  }

  const bytes = new Uint8Array(byteLength)
  globalThis.crypto.getRandomValues(bytes)
  return encodeBase32(bytes)
}

export async function generateTotp(secret, epochMilliseconds = Date.now()) {
  const counter = Math.floor(epochMilliseconds / STEP_MILLISECONDS)
  if (!Number.isSafeInteger(counter) || counter < 0) {
    throw new Error('유효하지 않은 시간 값입니다.')
  }

  const counterBytes = new Uint8Array(8)
  new DataView(counterBytes.buffer).setBigUint64(0, BigInt(counter), false)
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    decodeBase32(secret),
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  )
  const signature = new Uint8Array(
    await globalThis.crypto.subtle.sign('HMAC', key, counterBytes),
  )
  const offset = signature[signature.length - 1] & 0x0f
  const binary =
    (((signature[offset] & 0x7f) << 24) |
      (signature[offset + 1] << 16) |
      (signature[offset + 2] << 8) |
      signature[offset + 3]) >>>
    0

  return String(binary % 1_000_000).padStart(6, '0')
}
