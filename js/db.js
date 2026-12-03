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
// La copie locale est effacée à la déconnexion
export const signOut = async () => {
  await sb.auth.signOut();
  try { localStorage.removeItem(CACHE_KEY); } catch { /* stockage bloqué */ }
};
// Faux si Supabase ne répond pas (réseau absent ou trop faible, projet en pause)
export const isReachable = async () => {
  if (!navigator.onLine) return false;
  try {
    await fetch(`${CONFIG.SUPABASE_URL}/auth/v1/health`, { headers: { apikey: CONFIG.SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(5000) });
    return true;
  } catch { return false; }
};
export const getSession = async () => {
  try { return (await sb.auth.getSession()).data.session; } catch { return null; }
};

// Copie locale des contrats : permet de les consulter sans réseau (lecture seule).
const CACHE_KEY = 'abonnements-contrats-cache';
export const hasCache = () => { try { return !!localStorage.getItem(CACHE_KEY); } catch { return false; } };
export const offlineMode = { value: false };

const readCache = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY)); } catch { return null; } };

export async function listContracts() {
  // Sans réseau : la copie locale tout de suite, sans attendre les tentatives de connexion
  if (!navigator.onLine && hasCache()) { offlineMode.value = true; return readCache(); }
  try {
    const { data, error } = await sb.from('contracts').select('*').order('created_at');
    if (error) throw new Error(error.message);
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* stockage plein ou bloqué */ }
    offlineMode.value = false;
    return data;
  } catch (e) {
    const cache = readCache();
    // « Load failed » est le message d'erreur réseau de l'iPhone
    if (cache && (!navigator.onLine || /fetch|network|load failed/i.test(e.message))) { offlineMode.value = true; return cache; }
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
