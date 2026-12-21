import { hget, hset, getCfg, P, hash, body, keyOk } from '../lib/store.js';

// Marca que o participante já girou a roleta (o bombom fica mordido).
async function run(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { key, token } = body(req);
  if (!keyOk(key) || !token) return res.status(400).json({ error: 'Dados inválidos.' });
  const p = await hget(P, key);
  if (!p || p.auth !== hash(token)) return res.status(401).json({ error: 'wrong' });
  const cfg = await getCfg();
  await hset(P, key, { ...p, opened: cfg.drawId });
  res.status(200).json({ ok: true });
}

export default async function handler(req, res) {
  try { await run(req, res); }
  catch (e) { console.error(e); res.status(500).json({ error: e.code === 'NO_DB' ? e.message : 'Erro no servidor: ' + (e.message || e) }); }
}
