// Visite quotidienne de la base Supabase pour éviter la mise en pause du niveau gratuit.
// La clé « anon » est publique par conception (la même que dans js/config.js).
import { CONFIG } from '../js/config.js';

export default {
  async scheduled() {
    const res = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/ping`, {
      method: 'POST',
      headers: { apikey: CONFIG.SUPABASE_ANON_KEY, Authorization: `Bearer ${CONFIG.SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
      body: '{}',
    });
    // Une erreur apparaît alors dans le tableau de bord Cloudflare
    if (!res.ok) throw new Error(`Supabase ${res.status} : ${await res.text()}`);
    console.log('Supabase actif', await res.text());
  },
};
