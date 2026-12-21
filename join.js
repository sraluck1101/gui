import { hsetnx, getCfg, P, hash, body, keyOk } from '../lib/store.js';

// Cria o participante. A chave privada chega já trancada com a senha dele (wk).
async function run(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { key, name, token, pub, fp, wk } = body(req);
  if (!keyOk(key) || typeof name !== 'string' || name.trim().length < 2 || name.length > 30 || !token || !pub || !fp || !wk?.ct)
    return res.status(400).json({ error: 'Dados inválidos.' });
  const cfg = await getCfg();
  if (cfg.phase === 'sorteado') return res.status(409).json({ error: 'closed' });
  const ok = await hsetnx(P, key, { name: name.trim(), pub, fp, wk, auth: hash(token), opened: null });
  if (!ok) return res.status(409).json({ error: 'exists' });
  res.status(200).json({ ok: true });
}

export default async function handler(req, res) {
  try { await run(req, res); }
  catch (e) { console.error(e); res.status(500).json({ error: e.code === 'NO_DB' ? e.message : 'Erro no servidor: ' + (e.message || e) }); }
}
