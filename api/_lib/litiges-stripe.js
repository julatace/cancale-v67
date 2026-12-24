// ═══════════════════════════════════════════════════════════════════════════
// LES LITIGES STRIPE — ALERTE AU PROPRIÉTAIRE (24 déc. 2026, vérification des abonnements, défaut D6)
// ═══════════════════════════════════════════════════════════════════════════
// Un client CONTESTE un paiement d'abonnement auprès de sa banque (`charge.dispute.created`) : jusqu'ici rien ne le
// disait, et l'abonnement serait reprélevé le mois suivant. Ici, Julien est PRÉVENU ; c'est LUI qui décide (répondre au
// litige, résilier) — VRM ne coupe RIEN tout seul. (L'annulation des commissions partenaire et des gains de parrainage
// de la facture reste dans api/compte.js, inchangée.)
//   · LA CARTE : une ligne `app_data` du PROPRIÉTAIRE de l'installation (`litiges_stripe`, aucune migration), écrite par
//     le serveur seul en comparer-et-échanger sur `rev` ; une entrée par litige (`dp_…`) : l'identifiant du client
//     Stripe (`cus_…`, jamais un nom ni un e-mail), le montant contesté, la raison donnée par la banque, la date, le lien
//     vers le litige dans le tableau de bord Stripe. Montrée dans Paramètres → Tout va bien ? (propriétaire seul,
//     `?mode=alertes`, src/composants/AlertesProduction.jsx).
//   · LA NOTIFICATION : une, au PREMIER passage de ce litige (un webhook rejoué ne re-sonne pas), par le chemin existant
//     (`sendPushToAll` au nom du propriétaire, famille « signalement »), dans SA langue.
//   · Une écriture ratée ⇒ `ok:false` (le webhook répond 503 : Stripe rejoue) ; une notification ratée ne fait rien rejouer.
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const ID_LITIGES = 'litiges_stripe';
export const LITIGES_MAX = 100;
// Les audits (scripts/audit-litige-alerte.cjs) comptent les notifications ici ; jamais posé en production.
export const _bancLitiges = { pousser: null };
const RE_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const idDe = (v) => (typeof v === 'string' ? v : (v && typeof v === 'object' && typeof v.id === 'string' ? v.id : ''));

// Le lien du litige dans le tableau de bord Stripe (mode test : sous /test/).
export const lienLitige = (id, livemode = true) => `https://dashboard.stripe.com/${livemode ? '' : 'test/'}disputes/${encodeURIComponent(id)}`;

// PUR : l'objet Dispute de Stripe ⇒ l'entrée de la carte (sans le client, lu à part), ou null (pas un litige lisible).
export function litigeDeLObjet(obj, livemode = true) {
  if (!obj || typeof obj !== 'object') return null;
  const id = idDe(obj.id);
  if (!/^du_[A-Za-z0-9]+$|^dp_[A-Za-z0-9]+$/.test(id)) return null;
  const montant = Number.isInteger(obj.amount) && obj.amount > 0 ? obj.amount : null;
  const devise = /^[a-z]{3}$/.test(String(obj.currency || '')) ? String(obj.currency) : null;
  const cree = Number(obj.created) > 0 ? new Date(Number(obj.created) * 1000).toISOString() : null;
  const charge = idDe(obj.charge);
  const client = /^cus_[A-Za-z0-9]+$/.test(idDe(obj.customer)) ? idDe(obj.customer)
    : (obj.charge && typeof obj.charge === 'object' && /^cus_[A-Za-z0-9]+$/.test(idDe(obj.charge.customer)) ? idDe(obj.charge.customer) : null);
  return {
    id, client, montant, devise, cree,
    charge: /^(ch|py)_[A-Za-z0-9]+$/.test(charge) ? charge : null,
    raison: /^[a-z_]{1,40}$/.test(String(obj.reason || '')) ? String(obj.reason) : null,
    lien: lienLitige(id, livemode !== false),
  };
}

// Le client du litige : celui de l'objet, sinon celui du PAIEMENT contesté (lu chez Stripe, en lecture). `null` = pas su
// (la carte le dit « — » : le lien Stripe mène quand même au litige).
export async function clientDuLitige(litige, stripeApi) {
  if (!litige) return null;
  if (litige.client) return litige.client;
  if (!litige.charge || typeof stripeApi !== 'function') return null;
  try {
    const r = await stripeApi('GET', `charges/${encodeURIComponent(litige.charge)}`);
    const c = r && r.ok && r.data ? idDe(r.data.customer) : '';
    return /^cus_[A-Za-z0-9]+$/.test(c) ? c : null;
  } catch (_) { return null; }
}

// PUR : la carte après ce litige. `{ data, nouveau }` — déjà là ⇒ inchangée (`nouveau:false`).
export function apresLitige(precedent, litige, maintenant = Date.now()) {
  const p = precedent && typeof precedent === 'object' ? precedent : {};
  const litiges = { ...(p.litiges && typeof p.litiges === 'object' ? p.litiges : {}) };
  if (!litige || !litige.id) return { data: { v: 1, rev: Number(p.rev) || 0, litiges }, nouveau: false };
  if (litiges[litige.id]) return { data: { v: 1, rev: Number(p.rev) || 0, litiges }, nouveau: false };
  litiges[litige.id] = { ...litige, vu: new Date(maintenant).toISOString() };
  const cles = Object.keys(litiges).sort((a, b) => String(litiges[b].vu || '').localeCompare(String(litiges[a].vu || '')));
  for (const k of cles.slice(LITIGES_MAX)) delete litiges[k];
  return { data: { v: 1, rev: Number(p.rev) || 0, litiges }, nouveau: true };
}

async function lireCarte(env, fetcher, proprio) {
  const { url, service } = cfg(env);
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${proprio}&id=eq.${ID_LITIGES}&select=data&limit=1`, { headers: sbCle(service) });
    if (!r || !r.ok) return undefined;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return undefined;
    return j[0] && j[0].data && typeof j[0].data === 'object' ? j[0].data : null;
  } catch (_) { return undefined; }
}

// Range le litige sur la carte du propriétaire. `{ ok, nouveau }` ; `ok:false` = rien d'écrit (à rejouer).
export async function noterLitige({ proprio, litige, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const p = String(proprio || '').trim().toLowerCase();
  const { url, service } = cfg(env);
  if (!service || !RE_UUID.test(p) || !litige) return { ok: false };
  for (let essai = 0; essai < 4; essai++) {
    const avant = await lireCarte(env, fetcher, p);
    if (avant === undefined) return { ok: false };
    const r = apresLitige(avant, litige, maintenant);
    if (!r.nouveau) return { ok: true, nouveau: false };
    const data = { ...r.data, rev: (Number(avant && avant.rev) || 0) + 1 };
    const at = new Date(maintenant).toISOString();
    let rep;
    try {
      rep = avant === null
        ? await fetcher(`${url}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=representation' }, body: JSON.stringify([{ owner: p, id: ID_LITIGES, data, updated_at: at }]) })
        : await fetcher(`${url}/rest/v1/app_data?owner=eq.${p}&id=eq.${ID_LITIGES}&data->>rev=${Number.isSafeInteger(Number(avant.rev)) && avant.rev != null ? 'eq.' + Number(avant.rev) : 'is.null'}`, { method: 'PATCH', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: at }) });
    } catch (_) { return { ok: false }; }
    if (!rep || !rep.ok) return { ok: false };
    const j = await rep.json().catch(() => null);
    if (!Array.isArray(j)) return { ok: false };
    if (j.length === 1) return { ok: true, nouveau: true };
    // écrite entre-temps : relire
  }
  return { ok: false };
}

// Le texte de la notification, dans la langue du propriétaire (serveur : pas de `tr()` ici, cinq langues comme les
// autres notifications du serveur). Le montant en devise du litige.
const T = {
  fr: { t: 'Litige Stripe sur un abonnement', b: (m, c) => `Un client conteste ${m}${c ? ` (client ${c})` : ''}. Rien n'est coupé : à toi de décider dans Stripe.` },
  en: { t: 'Stripe dispute on a subscription', b: (m, c) => `A customer disputes ${m}${c ? ` (customer ${c})` : ''}. Nothing was stopped: you decide in Stripe.` },
  es: { t: 'Disputa de Stripe en una suscripción', b: (m, c) => `Un cliente impugna ${m}${c ? ` (cliente ${c})` : ''}. No se ha cortado nada: tú decides en Stripe.` },
  it: { t: 'Contestazione Stripe su un abbonamento', b: (m, c) => `Un cliente contesta ${m}${c ? ` (cliente ${c})` : ''}. Nulla è stato interrotto: decidi tu su Stripe.` },
  de: { t: 'Stripe-Anfechtung eines Abos', b: (m, c) => `Ein Kunde ficht ${m} an${c ? ` (Kunde ${c})` : ''}. Nichts wurde gestoppt: du entscheidest in Stripe.` },
};
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
export function montantLitige(centimes, devise, langue = 'fr') {
  if (!Number.isInteger(centimes) || !devise) return '—';
  try { return new Intl.NumberFormat(LOCALES[langue] || 'fr-FR', { style: 'currency', currency: devise.toUpperCase() }).format(centimes / 100); }
  catch (_) { return `${(centimes / 100).toFixed(2)} ${devise.toUpperCase()}`; }
}
export function notifLitige(litige, langue = 'fr') {
  const t = T[langue] || T.fr;
  return { title: t.t, body: t.b(montantLitige(litige.montant, litige.devise, langue), litige.client), url: '/?tab=settings', tag: `vrm-litige-${litige.id}`, cle: `litige:${litige.id}`, cat: 'signalement', urgent: true };
}

// LE WEBHOOK (`charge.dispute.created`) : lit le litige, le range sur la carte du propriétaire, prévient UNE fois.
// `pousser(notif, proprio)` : le chemin push existant. Rend `{ ok, nouveau, notifie }`.
export async function alerterLitige({ obj, livemode = true, proprio, stripeApi, env = process.env, fetcher = fetchAvecDelai, pousser = null, langue = null, maintenant = Date.now() }) {
  const l = litigeDeLObjet(obj, livemode);
  if (!l) return { ok: true, nouveau: false, ignore: 'illisible' };
  if (!proprio) return { ok: false, raison: 'proprietaire' };
  const litige = { ...l, client: await clientDuLitige(l, stripeApi) };
  const n = await noterLitige({ proprio, litige, env, fetcher, maintenant });
  if (!n.ok) return { ok: false, raison: 'base' };
  if (!n.nouveau) return { ok: true, nouveau: false, notifie: false };
  let notifie = false;
  const envoyer = _bancLitiges.pousser || pousser;
  if (typeof envoyer === 'function') {
    try {
      const lg = typeof langue === 'function' ? await langue() : (langue || 'fr');
      const x = await envoyer(notifLitige(litige, lg), String(proprio).toLowerCase());
      notifie = !!(x && x.sent > 0);
    } catch (_) {}
  }
  return { ok: true, nouveau: true, notifie };
}

// Pour le panneau du propriétaire : les litiges, le plus récent d'abord. `null` = pas su.
export async function listerLitiges({ proprio, env = process.env, fetcher = fetchAvecDelai }) {
  const p = String(proprio || '').trim().toLowerCase();
  if (!cfg(env).service || !RE_UUID.test(p)) return null;
  const d = await lireCarte(env, fetcher, p);
  if (d === undefined) return null;
  const l = d && d.litiges && typeof d.litiges === 'object' ? Object.values(d.litiges) : [];
  return l.filter((x) => x && x.id).sort((a, b) => String(b.cree || b.vu || '').localeCompare(String(a.cree || a.vu || '')))
    .map((x) => ({ id: x.id, client: x.client || null, montant: Number.isInteger(x.montant) ? x.montant : null, devise: x.devise || null, raison: x.raison || null, cree: x.cree || x.vu || null, lien: typeof x.lien === 'string' && x.lien.startsWith('https://dashboard.stripe.com/') ? x.lien : null }));
}
