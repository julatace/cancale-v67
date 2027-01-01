// api/_lib/montee-offre.js — les lectures et les routes de l'essai du dessus et de la prolongation d'un essai.
// Les règles (pures) et le récit : api/_lib/montee-regle.js.
import { CLE_DESSUS, PROLONGATION_JOURS, essaiDessusDeLigne, essaiDessusPossible, prolongationPossible, finEssaiProlonge } from './montee-regle.js';
export * from './montee-regle.js';
import { paiementsOuverts, REFUS_PAIEMENTS_FERMES } from './ouverture-paiements.js';

// ── LECTURES (clé de service) — trois états : valeur · null (aucune) · undefined (pas su) ─────────────────────────
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
const entetes = (S) => ({ apikey: S, Authorization: `Bearer ${S}` });
async function lireJson(url, fetcher) {
  const S = service();
  if (!S) return undefined;
  try {
    const r = await fetcher(url, { headers: entetes(S) });
    if (!r || !r.ok) return { ko: r ? r.status : 0 };
    const j = await r.json();
    return Array.isArray(j) ? { l: j } : { ko: 0 };
  } catch (_) { return undefined; }
}
const fetchDefaut = async (...a) => { const { fetchAvecDelai } = await import('./fetch-delai.js'); return fetchAvecDelai(...a); };

export async function lireEssaiDessus(owner, fetcher = fetchDefaut) {
  if (!UUID.test(String(owner || ''))) return undefined;
  const x = await lireJson(`${SUPABASE_URL}/rest/v1/essais_gratuits?cle=eq.${encodeURIComponent(CLE_DESSUS(owner))}&select=cle,abonnement_stripe,cree&limit=1`, fetcher);
  if (!x || !x.l) return undefined;
  return x.l[0] ? (essaiDessusDeLigne(x.l[0]) || null) : null;
}
// true / false / undefined (pas su, ou 080 pas appliquée : la table n'existe pas ⇒ jamais « oui »).
export async function lireProlongation(owner, fetcher = fetchDefaut) {
  if (!UUID.test(String(owner || ''))) return undefined;
  const x = await lireJson(`${SUPABASE_URL}/rest/v1/essais_prolonges?owner=eq.${encodeURIComponent(owner)}&select=owner&limit=1`, fetcher);
  if (!x || !x.l) return undefined;
  return x.l.length > 0;
}
// L'extension a-t-elle déjà lu QUELQUE CHOSE pour ce compte ? — true / false / undefined.
// ⚠️ (24 déc., revue sécurité) Une ligne `harvest_*` ne suffit pas comme preuve d'absence : le client peut effacer SES lignes
// (RLS). La preuve est la table SERVEUR `extension_vue` (migration 080 : un déclencheur y pose l'owner à la 1re ligne
// `harvest_*` / `ext_appareil_*`, rattrapage compris ; aucun rôle client ne peut la lire ni l'effacer). L'une OU l'autre ⇒ lu.
// Table absente ou lecture ratée ⇒ undefined (« pas su » : jamais de prolongation).
export async function extensionALu(owner, fetcher = fetchDefaut) {
  if (!UUID.test(String(owner || ''))) return undefined;
  const o = encodeURIComponent(owner);
  const [vue, h] = await Promise.all([
    lireJson(`${SUPABASE_URL}/rest/v1/extension_vue?owner=eq.${o}&select=owner&limit=1`, fetcher),
    lireJson(`${SUPABASE_URL}/rest/v1/app_data?owner=eq.${o}&id=like.harvest_*&select=id&limit=1`, fetcher),
  ]);
  if ((vue && vue.l && vue.l.length) || (h && h.l && h.l.length)) return true;
  if (!vue || !vue.l || !h || !h.l) return undefined;
  return false;
}

// ── ROUTES ─────────────────────────────────────────────────────────────────────────────────────────────────────
const repondre = (res, code, corps) => { res.status(code).json(corps); };
const PAS_SU = { ok: false, raison: 'pas-su', message: 'Je n’ai pas pu vérifier ton abonnement. Réessaie dans un instant.' };

// POST ?mode=essai-dessus { plan } — deps : { utilisateurDe, accesDe, ligneDe, ouvertes(), fetcher?, maintenant? }
export async function routeEssaiDessus(req, res, corps, deps) {
  const fetcher = deps.fetcher || fetchDefaut;
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, PAS_SU);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  if (!paiementsOuverts()) return repondre(res, 503, REFUS_PAIEMENTS_FERMES);   // (1er janv. 2027) caisse fermée : l'essai du dessus ne se brûle pas
  const [acc, ligne, ed] = await Promise.all([deps.accesDe(req), deps.ligneDe(req), lireEssaiDessus(u.id, fetcher)]);
  if (acc === undefined || ligne === undefined) return repondre(res, 503, PAS_SU);
  const d = essaiDessusPossible({ proprietaire: !!(acc && acc.proprietaire), statut: ligne ? ligne.statut : '', plan: ligne && ligne.plan, ed, ouvertes: deps.ouvertes() });
  if (!d.ok) return repondre(res, d.raison === 'pas-su' ? 503 : 409, { ok: false, raison: d.raison });
  if (String((corps && corps.plan) || '') !== d.plan) return repondre(res, 400, { ok: false, raison: 'plan' });
  const S = service();
  if (!S) return repondre(res, 503, PAS_SU);
  const debut = new Date(deps.maintenant ? deps.maintenant() : Date.now());
  let r;
  try {
    // « Une fois » : la base le tient (clé primaire). `ignore-duplicates` + `return=representation` : une clé déjà là
    // ne rend AUCUNE ligne ⇒ l'essai a déjà été pris ; seule une ligne rendue ouvre l'essai.
    r = await fetcher(`${SUPABASE_URL}/rest/v1/essais_gratuits?on_conflict=cle`, {
      method: 'POST', headers: { ...entetes(S), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' },
      body: JSON.stringify([{ cle: CLE_DESSUS(u.id), owner: u.id, abonnement_stripe: `dessus:${d.plan}`, cree: debut.toISOString() }]),
    });
  } catch (_) { return repondre(res, 503, PAS_SU); }
  if (!r || !r.ok) return repondre(res, 503, PAS_SU);
  const j = await r.json().catch(() => null);
  if (!Array.isArray(j)) return repondre(res, 503, PAS_SU);
  if (!j.length) return repondre(res, 409, { ok: false, raison: 'essai-utilise' });
  const essai = essaiDessusDeLigne(j[0]);
  if (!essai) return repondre(res, 503, PAS_SU);
  return repondre(res, 200, { ok: true, essaiDessus: essai });
}

// POST ?mode=prolonger-essai — deps : { utilisateurDe, ligneDe, lireEssai(owner), fetcher?, maintenant? }
export async function routeProlongerEssai(req, res, deps) {
  const fetcher = deps.fetcher || fetchDefaut;
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(res, 503, PAS_SU);
  if (!u) return repondre(res, 401, { ok: false, raison: 'session' });
  const [ligne, essai, prolonge, aLu] = await Promise.all([deps.ligneDe(req), deps.lireEssai(u.id), lireProlongation(u.id, fetcher), extensionALu(u.id, fetcher)]);
  if (ligne === undefined || essai === undefined) return repondre(res, 503, PAS_SU);
  const abonne = !!(ligne && ['active', 'trialing', 'past_due', 'en_pause'].includes(String(ligne.statut || '')));
  const maintenant = deps.maintenant ? deps.maintenant() : Date.now();
  const d = prolongationPossible({ essai, prolonge, aLu, abonne, maintenant });
  if (!d.ok) return repondre(res, ['pas-su', 'pas-ouvert'].includes(d.raison) ? 503 : 409, { ok: false, raison: d.raison });
  const S = service();
  if (!S) return repondre(res, 503, PAS_SU);
  let r;
  try {
    r = await fetcher(`${SUPABASE_URL}/rest/v1/essais_prolonges`, {
      method: 'POST', headers: { ...entetes(S), 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify([{ owner: u.id, jours: PROLONGATION_JOURS }]),
    });
  } catch (_) { return repondre(res, 503, PAS_SU); }
  if (r && r.status === 409) return repondre(res, 409, { ok: false, raison: 'deja-prolonge' });
  if (!r || !r.ok) return repondre(res, 503, PAS_SU);
  return repondre(res, 200, { ok: true, fin: finEssaiProlonge(essai, true) });
}
