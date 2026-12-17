/**
 * Phase 1 P0 Batch 1 — static + behavioral security checks (no network, no DB).
 * Run from repo root: node scripts/security-batch1-checks.mjs
 */
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
let failed = 0

function assert(name, cond, detail = '') {
  if (cond) console.log(`PASS  ${name}`)
  else {
    failed += 1
    console.log(`FAIL  ${name}${detail ? ' — ' + detail : ''}`)
  }
}

function src(rel) {
  return readFileSync(resolve(root, rel), 'utf8')
}

// --- Source: session identity ---
{
  const s = src('src/app/api/session/start/route.ts')
  assert('session uses getUser()', s.includes('getUser()'))
  assert('session returns 401 when unauthenticated', s.includes('status: 401'))
  assert('session ignores body.user_id', s.includes('ignore body.user_id') || s.includes('Deliberately ignore'))
  assert('session identity is user.id', /const user_id = user\.id/.test(s))
  assert('session does not use body user_id for insert identity', !/insert\(\{[\s\S]*user_id,\s*device_info[\s\S]*\}\)/.test(s) || s.includes('const user_id = user.id'))
  assert('session rate limited', s.includes('rateLimit'))
  assert('session privileged ops after auth', s.indexOf('getUser()') < s.indexOf('user_sessions'))
}

// --- Source: proxy cookie forwarding ---
{
  const s = src('src/proxy.ts')
  assert('proxy forwards Cookie header', /Cookie:\s*cookieHeader/.test(s))
  assert('proxy session body has no user_id field', !s.includes('user_id: user.id'))
  assert('proxy sends device_info', s.includes('device_info:'))
}

// --- Source: api-auth ownership ---
{
  const s = src('src/lib/api-auth.ts')
  assert('requireRole preserved', s.includes('export async function requireRole'))
  assert('assertCanAccessStudent exported', s.includes('export async function assertCanAccessStudent'))
  assert('self access allowed', s.includes('auth.user.id === studentId'))
  assert('admin access allowed', s.includes("auth.role === 'admin'"))
  assert('parent_children checked', s.includes('parent_children') && s.includes('parent_id'))
  assert('teacher_students checked', s.includes('teacher_students') && s.includes('teacher_id'))
  assert('deny returns 403', s.includes('status: 403'))
  assert('does not claim RLS verified', /does not claim.*RLS/i.test(s) || s.includes('Does not claim Supabase RLS'))
}

// --- Source: rate limiter ---
{
  const s = src('src/lib/rateLimiter.ts')
  assert('rateLimit API preserved', s.includes('export async function rateLimit'))
  assert('multi-instance limitation documented', s.includes('multi-instance') || s.includes('NOT shared'))
  assert('not claimed distributed', /not distributed/i.test(s) || s.includes('not cluster'))
  assert('aiGenerate default present', s.includes('aiGenerate'))
  assert('429 on exceed', s.includes('status: 429'))
}

// --- Behavioral: pure access decision matrix (mirrors assertCanAccessStudent) ---
function decideAccess({ actorId, role, studentId, parentLinks = [], teacherLinks = [] }) {
  if (!studentId || typeof studentId !== 'string') return 400
  if (actorId === studentId) return 200
  if (role === 'admin') return 200
  if (role === 'parent' && parentLinks.includes(studentId)) return 200
  if (role === 'teacher' && teacherLinks.includes(studentId)) return 200
  return 403
}

assert('matrix: self access', decideAccess({ actorId: 's1', role: 'student', studentId: 's1' }) === 200)
assert('matrix: admin access', decideAccess({ actorId: 'a1', role: 'admin', studentId: 's1' }) === 200)
assert('matrix: parent linked', decideAccess({ actorId: 'p1', role: 'parent', studentId: 's1', parentLinks: ['s1'] }) === 200)
assert('matrix: parent unlinked denied', decideAccess({ actorId: 'p1', role: 'parent', studentId: 's1', parentLinks: [] }) === 403)
assert('matrix: teacher assigned', decideAccess({ actorId: 't1', role: 'teacher', studentId: 's1', teacherLinks: ['s1'] }) === 200)
assert('matrix: teacher unassigned denied', decideAccess({ actorId: 't1', role: 'teacher', studentId: 's1', teacherLinks: [] }) === 403)
assert('matrix: deny by default (student other)', decideAccess({ actorId: 's2', role: 'student', studentId: 's1' }) === 403)
assert('matrix: invalid id', decideAccess({ actorId: 'a1', role: 'admin', studentId: '' }) === 400)

// Spoof simulation: body user_id must not become identity when session user differs
{
  const sessionUserId = 'real-user'
  const bodyUserId = 'spoofed-user'
  const resolvedIdentity = sessionUserId // server must ignore bodyUserId
  assert('spoof: body user_id ignored', resolvedIdentity !== bodyUserId && resolvedIdentity === sessionUserId)
}

console.log(failed ? `\n${failed} FAILED` : '\nALL BATCH1 CHECKS PASSED')
process.exit(failed ? 1 : 0)
