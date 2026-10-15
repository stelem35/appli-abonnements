// Accès Supabase : connexion Google + table `contracts` (protégée par RLS : chaque utilisateur ne voit que ses lignes)
import { CONFIG } from './config.js';

export const isConfigured = () => !CONFIG.SUPABASE_URL.startsWith('COLLER_ICI');

export const sb = isConfigured()
  ? window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
    })
  : null;

export const signIn = () =>
  sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } });
export const signOut = () => sb.auth.signOut();
export const getSession = async () => {
  try { return (await sb.auth.getSession()).data.session; } catch { return null; }
};

// Copie locale des contrats : permet de les consulter sans réseau (lecture seule).
const CACHE_KEY = 'abonnements-contrats-cache';
export const hasCache = () => { try { return !!localStorage.getItem(CACHE_KEY); } catch { return false; } };
export const offlineMode = { value: false };

export async function listContracts() {
  try {
    const { data, error } = await sb.from('contracts').select('*').order('created_at');
    if (error) throw new Error(error.message);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* stockage plein ou bloqué */ }
    offlineMode.value = false;
    return data;
  } catch (e) {
    const raw = (() => { try { return localStorage.getItem(CACHE_KEY); } catch { return null; } })();
    if (raw && (!navigator.onLine || /fetch|network/i.test(e.message))) { offlineMode.value = true; return JSON.parse(raw); }
    throw e;
  }
}

// Sans `id` : création. Avec `id` : mise à jour (champs partiels acceptés).
export async function saveContract({ id, ...fields }) {
  const q = id ? sb.from('contracts').update(fields).eq('id', id) : sb.from('contracts').insert(fields);
  const { data, error } = await q.select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteContract(id) {
  const { error } = await sb.from('contracts').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
