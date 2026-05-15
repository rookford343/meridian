import bcrypt from 'bcryptjs'
import { SignJWT, jwtVerify } from 'jose'
import { config } from './config.js'

export async function hashPassphrase(passphrase: string): Promise<string> {
  return bcrypt.hash(passphrase, 12)
}

export async function verifyPassphrase(passphrase: string, hash: string): Promise<boolean> {
  return bcrypt.compare(passphrase, hash)
}

function getJwtKey(): Uint8Array {
  return new TextEncoder().encode(config.jwtSecret)
}

export async function signToken(userId: number): Promise<string> {
  return new SignJWT({ sub: String(userId) })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('24h')
    .sign(getJwtKey())
}

export async function verifyToken(token: string): Promise<{ sub: string }> {
  const { payload } = await jwtVerify(token, getJwtKey())
  if (typeof payload.sub !== 'string') throw new Error('Invalid token payload')
  return { sub: payload.sub }
}

// Derive a 32-byte AES-GCM key from the encryption salt
async function deriveKey(salt: string): Promise<CryptoKey> {
  const raw = new TextEncoder().encode(salt.padEnd(32, '0').slice(0, 32))
  return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])
}

export async function encryptString(plaintext: string): Promise<string> {
  const key = await deriveKey(config.encryptionSalt)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encoded = new TextEncoder().encode(plaintext)
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded)
  const ivB64 = Buffer.from(iv).toString('base64')
  const ctB64 = Buffer.from(ciphertext).toString('base64')
  return `${ivB64}:${ctB64}`
}

export async function decryptString(combined: string): Promise<string> {
  const [ivB64, ctB64] = combined.split(':')
  if (!ivB64 || !ctB64) throw new Error('Invalid encrypted format')
  const key = await deriveKey(config.encryptionSalt)
  const iv = Buffer.from(ivB64, 'base64')
  const ciphertext = Buffer.from(ctB64, 'base64')
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ciphertext)
  return new TextDecoder().decode(plaintext)
}
