// ═══════════════════════════════════════════════════════════════════════════
// JOURNAL DE SÉCURITÉ d'un vendeur (29 déc., lot journal-securite) — RÈGLE PURE
// ═══════════════════════════════════════════════════════════════════════════
// Une ligne `vrm_journal_securite` par vendeur (SA ligne app_data, owner = lui,
// écrite par le serveur seul). Événements : connexion d'un appareil nouveau,
// changement d'e-mail, de mot de passe, de double vérification, export des
// données, demande de suppression du compte.
// Petite : 100 événements au plus (les plus récents gardés). AUCUNE IP en clair :
// une empreinte courte (SHA-256 salé, 12 caractères) ; aucune géolocalisation.
// Branchement dans api/compte.js : PAS ENCORE FAIT (voir la passation du lot).
// Tenu par scripts/audit-journal-securite.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { createHash } from 'node:crypto';

export const LIGNE_JOURNAL_SECURITE = 'vrm_journal_securite';
export const JOURNAL_MAX = 100;
export const TYPES_SECURITE = Object.freeze(['appareil_nouveau', 'email_change', 'mot_de_passe_change', 'mfa_change', 'export_donnees', 'suppression_demandee']);

// Empreinte courte d'une IP : jamais l'IP elle-même. Sans sel (variable absente) ⇒ null (pas su), jamais l'IP.
export function empreinteIp(ip, sel) {
  const s = String(ip || '').trim();
  if (!s || !sel) return null;
  return createHash('sha256').update(String(sel) + '|' + s).digest('hex').slice(0, 12);
}

// Ajoute un événement à un journal (tableau) et rend le NOUVEAU journal, borné à JOURNAL_MAX, le plus récent d'abord.
// Type inconnu ⇒ rien n'est ajouté (null). Seuls des champs courts et connus sont gardés.
export function ajouterEvenement(journal, ev, { maintenant = Date.now(), sel = '' } = {}) {
  if (!ev || !TYPES_SECURITE.includes(ev.type)) return null;
  const ligne = { type: ev.type, ts: Number.isFinite(ev.ts) ? ev.ts : maintenant };
  if (ev.appareil) ligne.appareil = String(ev.appareil).slice(0, 60);
  const h = empreinteIp(ev.ip, sel);
  if (h) ligne.ip = h;
  const avant = Array.isArray(journal) ? journal.filter(x => x && TYPES_SECURITE.includes(x.type)) : [];
  return [ligne, ...avant].sort((a, b) => b.ts - a.ts).slice(0, JOURNAL_MAX);
}

// Consigne un événement dans SA ligne (owner = l'utilisateur du JETON). Lire-fusionner-réécrire en
// comparer-et-échanger sur data.rev ; une lecture ratée n'écrit RIEN (rend false). Ne jette jamais.
// `deps` : { base, cle, user:{id}, fetcher, sel }.
export async function consignerSecurite(deps, ev) {
  try {
    const { base, cle, user, fetcher: f } = deps || {};
    if (!base || !cle || !user || !/^[0-9a-f-]{36}$/i.test(String(user.id || '')) || typeof f !== 'function') return false;
    const H = { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' };
    const url = `${base}/rest/v1/app_data?owner=eq.${user.id}&id=eq.${LIGNE_JOURNAL_SECURITE}`;
    const r = await f(`${url}&select=data&limit=1`, { headers: H });
    if (!r || !r.ok) return false;
    const j = await r.json();
    if (!Array.isArray(j)) return false;
    const avant = j[0] && j[0].data ? j[0].data : null;
    const evenements = ajouterEvenement(avant && avant.evenements, ev, { sel: deps.sel || '' });
    if (!evenements) return false;
    const data = { v: 1, rev: ((avant && Number(avant.rev)) || 0) + 1, evenements };
    const now = new Date().toISOString();
    if (avant) {
      const w = await f(`${url}&data->>rev=eq.${Number(avant.rev) || 0}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: now }) });
      const k = w && w.ok ? await w.json().catch(() => null) : null;
      return Array.isArray(k) && k.length === 1;
    }
    const w = await f(`${base}/rest/v1/app_data`, { method: 'POST', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify([{ owner: user.id, id: LIGNE_JOURNAL_SECURITE, data, updated_at: now }]) });
    return !!(w && w.ok);
  } catch (_) { return false; }
}
