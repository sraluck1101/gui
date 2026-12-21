import { createHash } from 'node:crypto';

// Onde os dados ficam (o primeiro que estiver configurado na Vercel):
// 1. Supabase / Postgres  → POSTGRES_URL (a integração Supabase da Vercel cria sozinha)
// 2. Upstash Redis        → KV_REST_API_URL + KV_REST_API_TOKEN (ou UPSTASH_REDIS_REST_*)
// 3. Nada configurado     → memória (só para testar no computador)
// Aceita as variáveis com ou sem prefixo (ex.: STORAGE_POSTGRES_URL).
const env = (re) => { const k = Object.keys(process.env).filter((n) => re.test(n) && process.env[n]).sort((a, b) => a.length - b.length)[0]; return k ? process.env[k] : undefined; };
const PG_URL = env(/(^|_)POSTGRES_URL$/) || env(/(^|_)DATABASE_URL$/) || env(/(^|_)SUPABASE_DB_URL$/) || env(/(^|_)POSTGRES_URL_NON_POOLING$/);
const URL_ = env(/(^|_)KV_REST_API_URL$/) || env(/(^|_)UPSTASH_REDIS_REST_URL$/);
const TOK = env(/(^|_)KV_REST_API_TOKEN$/) || env(/(^|_)UPSTASH_REDIS_REST_TOKEN$/);
export const storage = PG_URL ? 'supabase/postgres' : URL_ ? 'upstash/redis' : 'memória';
// Na Vercel, memória não serve (cada parte do site teria a sua): melhor avisar.
const NO_DB = !PG_URL && !URL_ && !!process.env.VERCEL;

export const P = 'amg:players';
export const SE = 'amg:sealed';
const CFG = 'amg:cfg';

/* ---------- Postgres (Supabase) ---------- */
// Uma tabela só, criada sozinha: (grupo, campo, valor).
let pg = null, ready = null;
export function setTestDb(fn) { pg = { unsafe: fn }; ready = null; } // só para testes
async function q(text, params = []) {
  if (!pg) {
    const { default: postgres } = await import('postgres');
    const u = new URL(PG_URL);
    for (const k of [...u.searchParams.keys()]) u.searchParams.delete(k); // tira opções extras (ex.: supa=...) que o driver recusa
    pg = postgres(u.toString(), { prepare: false, max: 1, idle_timeout: 20, ssl: u.hostname === 'localhost' ? false : 'require' });
  }
  if (!ready) ready = pg.unsafe('create table if not exists amigolate_kv (h text not null, f text not null, v text not null, primary key (h, f))');
  await ready;
  return pg.unsafe(text, params);
}
const pgCmd = {
  async GET(k) { const r = await q('select v from amigolate_kv where h = $1 and f = $2', ['_', k]); return r[0]?.v ?? null; },
  async SET(k, v) { await q('insert into amigolate_kv (h, f, v) values ($1, $2, $3) on conflict (h, f) do update set v = excluded.v', ['_', k, v]); return 'OK'; },
  async HGETALL(k) { const r = await q('select f, v from amigolate_kv where h = $1', [k]); return r.flatMap((x) => [x.f, x.v]); },
  async HGET(k, f) { const r = await q('select v from amigolate_kv where h = $1 and f = $2', [k, f]); return r[0]?.v ?? null; },
  async HSET(k, f, v) { await q('insert into amigolate_kv (h, f, v) values ($1, $2, $3) on conflict (h, f) do update set v = excluded.v', [k, f, v]); return 1; },
  async HSETNX(k, f, v) { const r = await q('insert into amigolate_kv (h, f, v) values ($1, $2, $3) on conflict (h, f) do nothing returning f', [k, f, v]); return r.length; },
  async HDEL(k, f) { await q('delete from amigolate_kv where h = $1 and f = $2', [k, f]); return 1; },
  async DEL(k) { await q("delete from amigolate_kv where h = $1 or (h = '_' and f = $1)", [k]); return 1; },
};

/* ---------- Upstash Redis ---------- */
async function redis(c) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOK, 'Content-Type': 'application/json' },
    body: JSON.stringify(c),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

/* ---------- Memória (teste local) ---------- */
const mem = globalThis.__amg || (globalThis.__amg = { h: {}, s: {} });
function memCmd([op, k, ...a]) {
  const h = () => mem.h[k] || (mem.h[k] = {});
  switch (op) {
    case 'GET': return mem.s[k] ?? null;
    case 'SET': mem.s[k] = a[0]; return 'OK';
    case 'HGETALL': return Object.entries(mem.h[k] || {}).flat();
    case 'HGET': return mem.h[k]?.[a[0]] ?? null;
    case 'HSET': h()[a[0]] = a[1]; return 1;
    case 'HSETNX': if (a[0] in h()) return 0; h()[a[0]] = a[1]; return 1;
    case 'HDEL': if (mem.h[k]) delete mem.h[k][a[0]]; return 1;
    case 'DEL': delete mem.h[k]; delete mem.s[k]; return 1;
  }
}

async function cmd(...c) {
  if (NO_DB && !pg) { const e = new Error('Banco de dados não configurado na Vercel: conecte o Supabase (variável POSTGRES_URL) e faça um Redeploy.'); e.code = 'NO_DB'; throw e; }
  if (PG_URL || pg) return pgCmd[c[0]](...c.slice(1));
  if (URL_) return redis(c);
  return memCmd(c);
}

export async function hgetall(k) {
  const a = (await cmd('HGETALL', k)) || [];
  const o = {};
  for (let i = 0; i < a.length; i += 2) o[a[i]] = JSON.parse(a[i + 1]);
  return o;
}
export const hget = async (k, f) => { const v = await cmd('HGET', k, f); return v ? JSON.parse(v) : null; };
export const hset = (k, f, v) => cmd('HSET', k, f, JSON.stringify(v));
export const hsetnx = (k, f, v) => cmd('HSETNX', k, f, JSON.stringify(v));
export const hdel = (k, f) => cmd('HDEL', k, f);
export const del = (k) => cmd('DEL', k);
export const getCfg = async () => { const v = await cmd('GET', CFG); return v ? JSON.parse(v) : { phase: 'cadastro', drawId: null }; };
export const setCfg = (c) => cmd('SET', CFG, JSON.stringify(c));

export const hash = (t) => createHash('sha256').update(String(t)).digest('base64');
export const body = (req) => (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {});
export const keyOk = (k) => typeof k === 'string' && /^[a-z0-9-]{1,40}$/.test(k);
