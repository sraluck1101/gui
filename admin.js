import { publicEncrypt, constants, randomInt, timingSafeEqual } from 'node:crypto';
import { hgetall, hset, hdel, del, setCfg, P, SE, body, keyOk } from '../lib/store.js';

const ADMIN_PW = process.env.ADMIN_PASSWORD;

function same(a, b) {
  const x = Buffer.from(String(a ?? '')), y = Buffer.from(String(b ?? ''));
  return x.length === y.length && timingSafeEqual(x, y);
}

// Tranca o nome sorteado com a chave pública de quem tirou: só a senha dele abre.
function seal(pub, text) {
  return publicEncrypt(
    { key: Buffer.from(pub, 'base64'), format: 'der', type: 'spki', padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' },
    Buffer.from(text, 'utf8')
  ).toString('base64');
}

async function run(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!ADMIN_PW) return res.status(500).json({ error: 'A variável ADMIN_PASSWORD não está configurada na Vercel.' });
  const { password, action, key } = body(req);
  if (!same(password, ADMIN_PW)) return res.status(401).json({ error: 'Senha do organizador incorreta.' });

  if (action === 'check') return res.status(200).json({ ok: true });

  if (action === 'draw') {
    const pl = Object.entries(await hgetall(P));
    if (pl.length < 3) return res.status(400).json({ error: 'Precisa de pelo menos 3 pessoas.' });
    for (let i = pl.length - 1; i > 0; i--) { const j = randomInt(i + 1); [pl[i], pl[j]] = [pl[j], pl[i]]; }
    // Um único ciclo: ninguém tira a si mesmo. Os pares não são guardados em lugar nenhum.
    await del(SE);
    for (let i = 0; i < pl.length; i++) {
      const [k, p] = pl[i];
      const target = pl[(i + 1) % pl.length][1].name;
      await hset(SE, k, { ct: seal(p.pub, target), fp: p.fp });
    }
    await setCfg({ phase: 'sorteado', drawId: Date.now().toString(36) });
    return res.status(200).json({ ok: true });
  }

  if (action === 'reopen') {
    await del(SE);
    await setCfg({ phase: 'cadastro', drawId: null });
    return res.status(200).json({ ok: true });
  }

  if (action === 'remove') {
    if (!keyOk(key)) return res.status(400).json({ error: 'Dados inválidos.' });
    await hdel(P, key);
    await hdel(SE, key);
    return res.status(200).json({ ok: true });
  }

  res.status(400).json({ error: 'Ação desconhecida.' });
}

export default async function handler(req, res) {
  try { await run(req, res); }
  catch (e) { console.error(e); res.status(500).json({ error: e.code === 'NO_DB' ? e.message : 'Erro no servidor: ' + (e.message || e) }); }
}
