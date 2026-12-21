import { hgetall, getCfg, P, SE } from '../lib/store.js';

// Estado público: só nomes e quem já girou. Nada do resultado.
async function run(req, res) {
  const [pl, se, cfg] = await Promise.all([hgetall(P), hgetall(SE), getCfg()]);
  const players = Object.entries(pl).map(([key, p]) => ({
    key,
    name: p.name,
    opened: !!cfg.drawId && p.opened === cfg.drawId,
    ready: !!se[key] && se[key].fp === p.fp,
  }));
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ cfg: { phase: cfg.phase, drawId: cfg.drawId }, players });
}

export default async function handler(req, res) {
  try { await run(req, res); }
  catch (e) { console.error(e); res.status(500).json({ error: e.code === 'NO_DB' ? e.message : 'Erro no servidor: ' + (e.message || e) }); }
}
