import { storage } from '../lib/store.js';

// Diagnóstico: mostra qual banco o site encontrou (sem mostrar senhas).
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    banco: storage,
    senha_do_organizador_configurada: !!process.env.ADMIN_PASSWORD,
    variaveis_encontradas: Object.keys(process.env).filter((n) => /POSTGRES|SUPABASE|KV_|UPSTASH|DATABASE_URL|ADMIN_PASSWORD/.test(n)).sort(),
  });
}
