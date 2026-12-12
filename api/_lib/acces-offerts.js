// ════════════════════════════════════════════════════════════════════════════
//  L'ACCÈS OFFERT AUX TESTEURS (12 déc.) — `/api/compte?mode=acces-offerts`, JULIEN SEUL
// ════════════════════════════════════════════════════════════════════════════
// Julien : Stripe sera branché plus tard ; des testeurs utilisent VRM maintenant. Il
// leur offre l'accès complet (niveau Pro) jusqu'à une date, et le leur retire.
//
// · La session doit être celle du PROPRIÉTAIRE de l'installation (`vrm_reglages.proprietaire`,
//   lu par la clé de service) — jamais un champ envoyé par le navigateur. Pas su ⇒ 503, rien n'est écrit.
// · L'écriture passe par trois fonctions de la base réservées à `service_role`
//   (migration 062) : la table `acces_offerts` n'a aucune politique, un navigateur ne la
//   lit ni ne l'écrit — même celui du testeur, avec sa propre session.
// · La règle d'accès reste UNE (`vrm_acces_pour`, 006 + 062) : rien ici ne décide
//   qui entre ; ce module range seulement le geste de Julien.
// · 062 pas appliquée (fonction absente : 404 / PGRST202) ⇒ `installe: false`, rien ne casse.
// ════════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^(\d{4})-(\d{2})-(\d{2})$/;
export const JOURS_MAX = 366;

// La fin du jour `AAAA-MM-JJ` à Paris (23:59:59, heure d'hiver ou d'été), en ISO ; `null` si illisible.
export function finDeJourParis(jour) {
  const m = JOUR.exec(String(jour || ''));
  if (!m) return null;
  for (const decalage of ['+01:00', '+02:00']) {
    const t = Date.parse(`${m[1]}-${m[2]}-${m[3]}T23:59:59${decalage}`);
    if (!Number.isFinite(t)) return null;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    if (`${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}` === `${m[1]}-${m[2]}-${m[3]} 23:59`) return new Date(t).toISOString();
  }
  return null;
}

// Ce que Julien envoie, vérifié avant toute écriture. Rend `{ ok, ... }` ou `{ ok: false, raison }`.
export function lireDemande(corps, maintenant = Date.now()) {
  if (!corps || typeof corps !== 'object') return { ok: false, raison: 'corps' };
  if (corps.action === 'retirer') {
    return UUID.test(String(corps.owner || '')) ? { ok: true, action: 'retirer', owner: String(corps.owner).toLowerCase() } : { ok: false, raison: 'owner' };
  }
  if (corps.action !== 'offrir') return { ok: false, raison: 'action' };
  const email = String(corps.email || '').trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, raison: 'adresse' };
  const jusquAu = finDeJourParis(corps.jusquAu);
  if (!jusquAu) return { ok: false, raison: 'date' };
  const t = Date.parse(jusquAu);
  if (t <= maintenant || t > maintenant + JOURS_MAX * 86400000) return { ok: false, raison: 'date' };
  const note = typeof corps.note === 'string' ? corps.note.trim().slice(0, 80) : '';
  return { ok: true, action: 'offrir', email, jusquAu, note };
}

const absente = (r, texte) => r.status === 404 || /PGRST202|PGRST205|42883|does not exist|Could not find/i.test(texte || '');

// Un appel `rpc/<nom>` par la clé de service. Rend `{ ok, json }`, `{ absente: true }` ou `{ ok: false }`.
async function rpc(env, fetcher, nom, corps, base) {
  const url = String(base || env.SUPABASE_URL || '').replace(/\/+$/, '');
  const service = env.SUPABASE_SERVICE_KEY || '';
  if (!url || !service) return { ok: false };
  try {
    const r = await fetcher(`${url}/rest/v1/rpc/${nom}`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify(corps || {}) });
    const texte = await r.text().catch(() => '');
    if (!r.ok) return absente(r, texte) ? { absente: true } : { ok: false };
    let json = null; try { json = JSON.parse(texte); } catch (_) { return { ok: false }; }
    return { ok: true, json };
  } catch (_) { return { ok: false }; }
}

const ligneApp = (l) => ({
  owner: String(l.owner || ''),
  email: typeof l.email === 'string' ? l.email : '',
  jusquAu: l.jusqu_au || null,
  note: typeof l.note === 'string' ? l.note : '',
  offertLe: l.offert_le || null,
  retireLe: l.revoque_le || null,
  actif: l.actif === true,
});

// La route. `proprietaire` : l'identifiant du propriétaire lu par la clé de service, `null` = pas su. `utilisateur` : la session vérifiée.
export async function routeAccesOfferts({ methode, corps, utilisateur, proprietaire, url = '', env = process.env, fetcher = fetch, maintenant = Date.now() }) {
  if (!utilisateur) return { http: 401, corps: { ok: false, raison: 'session' } };
  if (!env.SUPABASE_SERVICE_KEY) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if (!proprietaire) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if (String(proprietaire).toLowerCase() !== String(utilisateur.id || '').toLowerCase()) return { http: 403, corps: { ok: false, raison: 'proprietaire' } };
  if (methode === 'GET') {
    const r = await rpc(env, fetcher, 'vrm_acces_offerts_liste', {}, url);
    if (r.absente) return { http: 200, corps: { ok: true, installe: false, testeurs: [] } };
    if (!r.ok || !Array.isArray(r.json)) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
    return { http: 200, corps: { ok: true, installe: true, au: new Date(maintenant).toISOString(), testeurs: r.json.map(ligneApp) } };
  }
  if (methode !== 'POST') return { http: 405, corps: { ok: false, raison: 'methode' } };
  const d = lireDemande(corps, maintenant);
  if (!d.ok) return { http: 400, corps: d };
  const r = d.action === 'offrir'
    ? await rpc(env, fetcher, 'vrm_offrir_acces', { p_email: d.email, p_jusqu_au: d.jusquAu, p_note: d.note || null }, url)
    : await rpc(env, fetcher, 'vrm_retirer_acces', { p_owner: d.owner }, url);
  if (r.absente) return { http: 409, corps: { ok: false, raison: 'non-installe' } };
  if (!r.ok || !r.json || typeof r.json !== 'object') return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if (r.json.ok !== true) {
    const raison = ['adresse', 'date', 'inconnu', 'proprietaire'].includes(r.json.raison) ? r.json.raison : 'pas-su';
    return { http: raison === 'pas-su' ? 503 : 400, corps: { ok: false, raison } };
  }
  return { http: 200, corps: d.action === 'offrir' ? { ok: true, jusquAu: d.jusquAu } : { ok: true, retire: Number(r.json.retire) || 0 } };
}
