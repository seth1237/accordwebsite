import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { countAdmins, createAdmin, getAdminByEmail, isMongoConfigured, updateAdminAltPassword, updateAdminEmail } from '@/lib/mongodb'
import { isMysqlConfigured } from '@/lib/mysql'

const scryptAsync = promisify(scrypt)
export const ADMIN_COOKIE = 'tarumed_admin'
export const CUSTOMER_COOKIE = 'accord_customer'
const SESSION_DAYS = 7
const CUSTOMER_SESSION_DAYS = 180

function sessionSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || 'tarumed-dev-secret'
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex')
  const derived = (await scryptAsync(password, salt, 64)) as Buffer
  return `${salt}:${derived.toString('hex')}`
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const derived = (await scryptAsync(password, salt, 64)) as Buffer
  const storedBuf = Buffer.from(hash, 'hex')
  if (storedBuf.length !== derived.length) return false
  return timingSafeEqual(storedBuf, derived)
}

function signValue(value: string) {
  const hmac = createHmac('sha256', sessionSecret()).update(value).digest('base64url')
  return `${value}.${hmac}`
}

function verifySignedValue(token: string) {
  const split = token.lastIndexOf('.')
  if (split <= 0) return null
  const value = token.slice(0, split)
  const sig = token.slice(split + 1)
  const expected = createHmac('sha256', sessionSecret()).update(value).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  return value
}

/** Ensures an admin row exists in MySQL/Mongo from env (first boot only). Login always reads the DB account. */
export async function ensureSeedAdmin() {
  if (!isMysqlConfigured() && !isMongoConfigured()) return
  const email = (process.env.ADMIN_EMAIL || 'info@accordmedical.co.ke').trim().toLowerCase()
  const username = (process.env.ADMIN_USERNAME || 'accordm_makori').trim()
  const existing = (await getAdminByEmail(username).catch(() => null)) || (await getAdminByEmail(email).catch(() => null))
  if (!existing) {
    for (const legacyEmail of ['info@tarumed.co.ke', 'admin@tarumed.co.ke', 'admin@tarumed.com', 'info@accordmedical.co.ke']) {
      const legacy = await getAdminByEmail(legacyEmail).catch(() => null)
      if (legacy) {
        await updateAdminEmail(legacyEmail, email)
        break
      }
    }
  }
  const found = (await getAdminByEmail(username).catch(() => null)) || (await getAdminByEmail(email).catch(() => null))
  if (found) return
  const count = await countAdmins().catch(() => 0)
  if (count > 0) return
  const password = process.env.ADMIN_PASSWORD
  if (!password) return
  await createAdmin({
    username,
    email,
    name: 'Accord Admin',
    passwordHash: await hashPassword(password),
  })
}

/** Loads the admin account from the database and accepts either stored password. */
export async function authenticateAdmin(email: string, password: string) {
  await ensureSeedAdmin()
  const admin = await getAdminByEmail(email)
  if (!admin) return null
  const primaryOk = await verifyPassword(password, admin.passwordHash)
  const altOk = admin.passwordHashAlt ? await verifyPassword(password, admin.passwordHashAlt) : false
  if (!primaryOk && !altOk) return null
  return { email: admin.email, name: admin.name, username: admin.username || '' }
}

/**
 * Stores a second password on the admin row in the database.
 * The original password_hash stays valid; password_hash_alt becomes the new panel password.
 */
export async function setAdminPanelPassword(login: string, currentPassword: string, nextPassword: string) {
  const admin = await authenticateAdmin(login, currentPassword)
  if (!admin) return { ok: false as const, message: 'Current password is incorrect' }
  if (nextPassword.length < 8) return { ok: false as const, message: 'New password must be at least 8 characters' }
  if (nextPassword === currentPassword) return { ok: false as const, message: 'Choose a password different from the one you just used' }
  const saved = await updateAdminAltPassword(admin.email, await hashPassword(nextPassword))
  if (!saved) return { ok: false as const, message: 'Could not save password to the database' }
  return {
    ok: true as const,
    message: 'Panel password saved in the database. The original account password still works.',
  }
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  }
}

export function createAdminSessionValue(email: string) {
  const payload = Buffer.from(JSON.stringify({
    email,
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  })).toString('base64url')
  return signValue(payload)
}

export function parseAdminSessionValue(token: string | undefined | null): { email: string } | null {
  if (!token) return null
  const payload = verifySignedValue(token)
  if (!payload) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { email?: string; exp?: number }
    if (!data.email || !data.exp || data.exp < Date.now()) return null
    return { email: data.email }
  } catch {
    return null
  }
}

export function customerCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: CUSTOMER_SESSION_DAYS * 24 * 60 * 60,
  }
}

export function createCustomerSessionValue(input: { id: string; phone: string; name: string }) {
  const payload = Buffer.from(JSON.stringify({
    id: String(input.id),
    phone: String(input.phone),
    name: String(input.name || '').slice(0, 80),
    exp: Date.now() + CUSTOMER_SESSION_DAYS * 24 * 60 * 60 * 1000,
  })).toString('base64url')
  return signValue(payload)
}

export function parseCustomerSessionValue(token: string | undefined | null): { id: string; phone: string; name: string } | null {
  if (!token) return null
  const payload = verifySignedValue(token)
  if (!payload) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { id?: string; phone?: string; name?: string; exp?: number }
    if (!data.id || !data.phone || !data.exp || data.exp < Date.now()) return null
    return { id: String(data.id), phone: String(data.phone), name: String(data.name || '') }
  } catch {
    return null
  }
}
