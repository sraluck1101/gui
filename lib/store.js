import { createHash, randomUUID } from 'node:crypto';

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
const NO_DB = !PG_URL && !URL_ && (!!process.env.VERCEL || process.env.NODE_ENV === 'production');

export const P = 'amg:players';
export const SE = 'amg:sealed';
const CFG = 'amg:cfg';

export const hash = (t) => createHash('sha256').update(String(t)).digest('base64');
export const body = (req) => (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {});
export const keyOk = (k) => typeof k === 'string' && /^[a-z0-9-]{1,40}$/.test(k);

export function reject(status, error) {
  const e = new Error(error);
  e.statusCode = status;
  throw e;
}

export const endpoint = (method, fn) => async (req, res) => {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== method) return res.status(405).end();
  try {
    let data;
    try { data = body(req); } catch { reject(400, 'Dados inválidos.'); }
    const result = await fn(data || {});
    res.status(200).json(result);
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ error: err.message });
    console.error('Falha ao processar o sorteio', err.code || err.name);
    res.status(500).json({ error: 'Não foi possível concluir. Confira a conexão e tente novamente.' });
  }
};

// Conserva tabela, chaves, senhas, resultados e marcações da versão anterior.
// Cada leitura traz uma visão consistente. Cada escrita compara a revisão da
// configuração na mesma transação que grava jogadores e envelopes.
const empty = () => ({ phase: 'cadastro', drawId: null });
let pg, ready;
async function database() {
  if (!pg) {
    const { default: postgres } = await import('postgres');
    const u = new URL(PG_URL);
    u.search = '';
    pg ??= postgres(u.toString(), { prepare: false, max: 1, idle_timeout: 20, ssl: ['localhost','127.0.0.1'].includes(u.hostname) ? false : 'require' });
  }
  ready ??= pg.unsafe('create table if not exists amigolate_kv (h text not null, f text not null, v text not null, primary key (h, f))');
  try { await ready; } catch (err) { ready = null; throw err; }
  return pg;
}
async function redis(script, args=[]) {
  const r = await fetch(URL_, {
    method:'POST', cache:'no-store', headers:{ Authorization:'Bearer '+TOK, 'Content-Type':'application/json' },
    body:JSON.stringify(['EVAL',script,3,CFG,P,SE,...args])
  });
  const j = await r.json();
  if (!r.ok || j.error) throw new Error('Redis');
  return j.result;
}
const loadScript = `return {redis.call('GET', KEYS[1]) or '', redis.call('HGETALL', KEYS[2]), redis.call('HGETALL', KEYS[3])}`;
const saveScript = `
if (redis.call('GET',KEYS[1]) or '') ~= ARGV[1] then return 0 end
local ops = cjson.decode(ARGV[3])
for _,op in ipairs(ops) do
  local k = KEYS[op[1]]
  if op[2] == '' then redis.call('DEL',k)
  elseif op[3] == '' then redis.call('HDEL',k,op[2])
  else redis.call('HSET',k,op[2],op[3]) end
end
redis.call('SET',KEYS[1],ARGV[2])
return 1`;

const local = { raw:'', players:new Map(), sealed:new Map() };
function pack(raw, p, s) {
  const unpack = list => {
    const obj = Object.create(null);
    for(let j=0;j<list.length;j+=2) obj[list[j]] = JSON.parse(list[j+1]);
    return obj;
  };
  return { raw, cfg:raw ? JSON.parse(raw) : empty(), players:unpack(p), sealed:unpack(s) };
}
export async function snapshot() {
  if (NO_DB) reject(503, 'Configure o banco de dados do sorteio.');
  if (PG_URL) {
    const sql=await database();
    const rows=await sql`select h,f,v from amigolate_kv where h in (${P},${SE}) or (h='_' and f=${CFG})`;
    let raw='';
    const p=[],s=[];
    for(const row of rows) {
      if (row.h==='_') raw=row.v;
      else (row.h===P?p:s).push(row.f,row.v);
    }
    return pack(raw,p,s);
  }
  if (URL_) return pack(...await redis(loadScript));
  return pack(local.raw,[...local.players].flat(),[...local.sealed].flat());
}
async function commit(raw,next,ops) {
  if (PG_URL) {
    const sql=await database();
    return sql.begin(async tx=>{
      // Bloqueia a versão anterior antes de aplicar qualquer mudança, inclusive na primeira inscrição.
      const rows = raw
        ? await tx`update amigolate_kv set v=${next} where h='_' and f=${CFG} and v=${raw} returning f`
        : await tx`insert into amigolate_kv(h,f,v) values('_',${CFG},${next}) on conflict do nothing returning f`;
      if (!rows.length) return false;
      const upserts=[];
      for(const [n,k,v] of ops) {
        const h=n===2?P:SE;
        if (!k) await tx`delete from amigolate_kv where h=${h}`;
        else if (!v) await tx`delete from amigolate_kv where h=${h} and f=${k}`;
        else upserts.push({h,f:k,v});
      }
      if (upserts.length) await tx`insert into amigolate_kv ${tx(upserts,'h','f','v')} on conflict (h,f) do update set v=excluded.v`;
      return true;
    });
  }
  if (URL_) return Number(await redis(saveScript,[raw,next,JSON.stringify(ops)]))===1;
  if (local.raw!==raw) return false;
  for(const [n,k,v] of ops) {
    const map = n===2 ? local.players : local.sealed;
    if (!k) map.clear(); else if (!v) map.delete(k); else map.set(k,v);
  }
  local.raw=next;
  return true;
}
export async function change(update) {
  for(let attempt=0;attempt<32;attempt++) {
    const db=await snapshot();
    const ops=[];
    const write=(group,key='',value=null)=>ops.push([group===P?2:3,key,value===null?'':JSON.stringify(value)]);
    const result=update(db,write);
    const next=JSON.stringify({...db.cfg, revision:randomUUID()});
    if (await commit(db.raw,next,ops)) return result;
    // Revalidar o sorteio, o acesso e o giro caso outra aba tenha gravado antes.
    if (PG_URL || URL_) await new Promise(r=>setTimeout(r, Math.random()*Math.min(250,15*(attempt+1))));
  }
  reject(503,'Muita gente ao mesmo tempo. Tente novamente.');
}
export function authenticate(db,key,token) {
  if(!keyOk(key) || typeof token!=='string' || !token) reject(400,'Dados inválidos.');
  const p=db.players[key];
  if(!p) reject(404,'notfound');
  if(p.auth!==hash(token)) reject(401,'wrong');
  const {drawId,phase}=db.cfg;
  const s=db.sealed[key];
  const ready=!!drawId && phase==='sorteado' && s?.fp===p.fp && !!s.ct;
  return {p,drawId,ready,opened:ready && p.opened===drawId};
}
