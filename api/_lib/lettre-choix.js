// api/_lib/lettre-choix.js
// ════════════════════════════════════════════════════════════════════════════
// LES NOUVELLES DE VRM QU'ON DEMANDE SOI-MÊME (24 déc., lot arrivee-client — validé par Julien) :
//   · `lettre`  la lettre mensuelle des nouveautés — OPT-IN : éteinte tant qu'il ne l'a pas allumée (case décochée) ;
//   · `attente` « Préviens-moi quand Leboncoin / Vestiaire ouvre » : { leboncoin: iso, vestiaire: iso } (le jour de sa
//               demande) — UN e-mail le jour de l'ouverture (api/_lib/arrivee-mails.js), puis la demande est close.
// UNE ligne `vrm_lettre_choix` par vendeur, écrite par le SERVEUR seul (api/compte.js `?mode=lettre`), jamais par le
// navigateur. Lire-fusionner-réécrire : une lecture ratée n'écrit RIEN (§5).
// La désinscription en UN clic (lien signé + `List-Unsubscribe`, RFC 8058) coupe les deux : lettre et attentes.
// Une clé de signature À PART (dérivée de la clé de service, `vrm-lettre-v1`) : le lien de la lettre ne désinscrit pas des
// conseils de l'essai, et inversement.
import crypto from 'node:crypto';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { finALaFrontiere } from './ordre-stable.js';   // (24 déc., train app 7) un 416 à une frontière exacte = fin de liste

export const ID_LETTRE = 'vrm_lettre_choix';
export const SITES_ATTENTE = Object.freeze(['leboncoin', 'vestiaire']);
const SITE = 'https://vrm.center';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';
const b64url = (b) => b.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const cleLien = (service) => (service ? crypto.createHmac('sha256', String(service)).update('vrm-lettre-v1').digest() : null);

// ── LE CHOIX (pur) ──────────────────────────────────────────────────────────
// Une ligne illisible vaut « rien demandé » (jamais une inscription devinée).
export function lireChoixLettre(d) {
  const o = d && typeof d === 'object' && !Array.isArray(d) ? d : {};
  const a = o.attente && typeof o.attente === 'object' && !Array.isArray(o.attente) ? o.attente : {};
  const attente = {};
  for (const s of SITES_ATTENTE) if (typeof a[s] === 'string' && !Number.isNaN(Date.parse(a[s]))) attente[s] = a[s];
  return { lettre: o.lettre === true, attente };
}
// La demande appliquée à la ligne lue : { lettre?: bool, attente?: { site: bool } }. Rend la NOUVELLE ligne, ou null
// (demande illisible : rien n'est écrit).
export function appliquerDemande(lue, demande, maintenant = Date.now()) {
  if (!demande || typeof demande !== 'object') return null;
  const c = lireChoixLettre(lue);
  let change = false;
  if (demande.lettre !== undefined) { if (typeof demande.lettre !== 'boolean') return null; c.lettre = demande.lettre; change = true; }
  if (demande.attente !== undefined) {
    if (!demande.attente || typeof demande.attente !== 'object') return null;
    for (const [s, v] of Object.entries(demande.attente)) {
      if (!SITES_ATTENTE.includes(s) || typeof v !== 'boolean') return null;
      if (v && !c.attente[s]) c.attente[s] = new Date(maintenant).toISOString();
      if (!v) delete c.attente[s];
      change = true;
    }
  }
  return change ? { ...c, at: new Date(maintenant).toISOString() } : null;
}
// Le « un clic » : tout coupé (lettre éteinte, attentes closes).
export const toutCoupe = (maintenant = Date.now()) => ({ lettre: false, attente: {}, desinscrit: new Date(maintenant).toISOString(), at: new Date(maintenant).toISOString() });
// Ce qu'un modèle opt-in exige au moment de l'envoi (cycle-mails `envoyerCycle`, `M.optin`).
export function optinActif(choix, optin, vars = {}) {
  const c = lireChoixLettre(choix);
  if (optin === 'lettre') return c.lettre === true;
  if (optin === 'attente') return !!(vars && SITES_ATTENTE.includes(vars.site) && c.attente[vars.site]);
  return false;
}

// ── LE LIEN « NE PLUS RECEVOIR » (signé) ────────────────────────────────────
export function jetonLettre(owner, service = SERVICE()) {
  const k = cleLien(service);
  if (!k || !UUID.test(String(owner || ''))) return null;
  const o = String(owner).toLowerCase();
  return `${o}.${b64url(crypto.createHmac('sha256', k).update(o).digest()).slice(0, 32)}`;
}
export function lireJetonLettre(t, service = SERVICE()) {
  const m = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{32})$/.exec(String(t || '').trim());
  if (!m || !UUID.test(m[1])) return null;
  const attendu = jetonLettre(m[1], service);
  if (!attendu) return null;
  const a = Buffer.from(attendu), b = Buffer.from(`${m[1]}.${m[2]}`);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? m[1] : null;
}
export const lienDesinscriptionLettre = (owner, service = SERVICE()) => {
  const t = jetonLettre(owner, service);
  return t ? `${SITE}/api/compte?mode=lettre&d=${t}` : null;
};

// ── LES LECTURES ET L'ÉCRITURE (clé de service) ─────────────────────────────
// undefined = pas su ; {} = rien demandé.
export async function lireLigneLettre(owner, { fetcher = fetchAvecDelai, service = SERVICE() } = {}) {
  if (!service || !UUID.test(String(owner || ''))) return undefined;
  try {
    const r = await fetcher(`${SUPABASE_URL()}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_LETTRE}&select=data&limit=1`, { headers: { ...sbCle(service) } });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    const d = j[0] && j[0].data;
    return d && typeof d === 'object' ? d : {};
  } catch (_) { return undefined; }
}
export async function ecrireLigneLettre(owner, data, { fetcher = fetchAvecDelai, service = SERVICE() } = {}) {
  if (!service || !UUID.test(String(owner || ''))) return false;
  try {
    const r = await fetcher(`${SUPABASE_URL()}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify([{ owner, id: ID_LETTRE, data, updated_at: new Date().toISOString() }]),
    });
    if (!r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1;
  } catch (_) { return false; }
}
// Toutes les lignes (le passage du matin) : [{ owner, data }] ou null (pas su).
// ⚠️ (24 déc., revue sécurité) La ligne est écrite par le CLIENT aussi (RLS) : jamais `select=data` (une ligne gonflée pèserait
// sur l'égress et la mémoire du cron) — des scalaires projetés, bornés, et `data` refait avec ce que `lireChoixLettre` lit.
const SELECT_LETTRE = 'owner,lettre:data->>lettre,lb:data->attente->>leboncoin,vc:data->attente->>vestiaire';
const courte = (v) => (typeof v === 'string' && v.length <= 40 ? v : undefined);
export const ligneLettreProjetee = (x) => ({ owner: x && x.owner, data: { lettre: !!x && x.lettre === 'true', attente: { ...(courte(x && x.lb) ? { leboncoin: x.lb } : {}), ...(courte(x && x.vc) ? { vestiaire: x.vc } : {}) } } });
export async function listerLignesLettre({ fetcher = fetchAvecDelai, service = SERVICE() } = {}) {
  if (!service) return null;
  const out = [];
  for (let de = 0; de < 20000; de += 1000) {
    try {
      const r = await fetcher(`${SUPABASE_URL()}/rest/v1/app_data?id=eq.${ID_LETTRE}&select=${SELECT_LETTRE}&order=owner.asc`, { headers: { ...sbCle(service), Range: `${de}-${de + 999}` } });
      if (finALaFrontiere(r, de)) return out;   // 1 000 lignes pile à la page d'avant : la liste est finie, ce n'est pas une panne
      if (!r.ok) return null;
      const j = await r.json();
      if (!Array.isArray(j)) return null;
      out.push(...j.map(ligneLettreProjetee));
      if (j.length < 1000) return out;
    } catch (_) { return null; }
  }
  return out;
}
