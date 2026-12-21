import { hget, P, SE, hash, body, keyOk } from '../lib/store.js';

// Confere a senha (pelo token) e devolve só os dados trancados deste participante.
async function run(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { key, token } = body(req);
  if (!keyOk(key) || !token) return res.status(400).json({ error: 'Dados inválidos.' });
  const p = await hget(P, key);
  if (!p) return res.status(404).json({ error: 'notfound' });
  if (p.auth !== hash(token)) return res.status(401).json({ error: 'wrong' });
  const s = await hget(SE, key);
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ key, name: p.name, fp: p.fp, wk: p.wk, sealed: s && s.fp === p.fp ? s.ct : null });
}

export default async function handler(req, res) {
  try { await run(req, res); }
  catch (e) { console.error(e); res.status(500).json({ error: e.code === 'NO_DB' ? e.message : 'Erro no servidor: ' + (e.message || e) }); }
}
