// api/_lib/ebay-direct-route.js
// ────────────────────────────────────────────────────────────────────────────
// eBAY EN DIRECT — le branchement de `ebay-temps-reel.js` sur les vraies dépendances (4 déc. 2026).
// Séparé de `api/ebay.js` (qui ne fait que l'appeler : `?mode=direct` et les actions `directlire` /
// `directregler`) : aucune fonction serverless de plus (plafond de 12, `audit-fonctions-api`).
//   · `?mode=direct` (POST d'eBay, sans session) : l'adresse publique est `/api/ebay-direct` (vercel.json) ;
//   · `directlire` / `directregler` : l'app, session exigée, SON clic dans Réglages → eBay.
// ────────────────────────────────────────────────────────────────────────────
import { creerTempsReel, creerAbonnementDirect } from './ebay-temps-reel.js';
import { lireDonnee, modifierDonnee, lireComptes, comptesActifs, cleCompteDe, identiteEbay, accessToken } from './ebay.js';
import { contexteVendeur } from './owner.js';
import { modifierCas } from './suivi-vinted.js';
import { sendPushToAll } from './push.js';
import { notifVeille } from './ebay-veille.js';
import { appelTrading } from './ebay-crm.js';
import { texteVendu } from './notif-apercus.js';
import { donneesVendu } from './ventes-sites-notif.js';
import { lienNotif } from './lien-notif.js';
import { creerVenteDirect, lecteurIdentites } from './ebay-vente-direct.js';   // (9 déc., ebay-instantane) la vente relue, la paire retirée ailleurs
import { portee } from './ebay.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { sbCle } from './cle.js';
import { ordreStable, finALaFrontiere } from './ordre-stable.js';

const SB_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
// Les lignes d'UN vendeur, projetées et paginées (§4.4, §4.5) : null = pas su (jamais une demi-liste).
export async function lirePagineVendeur(owner, requete, { fetcher = fetchAvecDelai, cle = () => process.env.SUPABASE_SERVICE_KEY || '' } = {}) {
  const p = await portee(owner);
  const k = cle();
  if (!p || !k) return null;
  const out = []; const page = 1000;
  for (let from = 0; from < 20000; from += page) {
    let r;
    try { r = await fetcher(ordreStable(`${SB_URL()}/rest/v1/app_data?${requete}${p.filtre}`), { headers: { ...sbCle(k), 'Range-Unit': 'items', Range: `${from}-${from + page - 1}` } }); }
    catch (_) { return null; }
    if (finALaFrontiere(r, from)) return out;
    if (!r.ok) return null;
    let j; try { j = await r.json(); } catch (_) { return null; }
    if (!Array.isArray(j)) return null;
    out.push(...j);
    if (j.length < page) return out;
  }
  return null;
}
// getOrder (Fulfillment API) — la commande RELUE avec le jeton de CE compte : jamais le corps de la notification seul.
export async function lireCommandeEbay(token, orderId, { fetcher = fetchAvecDelai } = {}) {
  try {
    const r = await fetcher(`https://api.ebay.com/sell/fulfillment/v1/order/${encodeURIComponent(orderId)}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    const raw = await r.text().catch(() => '');
    let data = null; try { data = raw ? JSON.parse(raw) : null; } catch (_) {}
    return { status: r.status, ok: r.ok && !!data, data };
  } catch (_) { return { status: 0, ok: false, data: null }; }
}
export const venteDirect = creerVenteDirect({
  accessToken: (owner, suffixe) => accessToken(owner, suffixe),
  lireCommande: (token, id) => lireCommandeEbay(token, id),
  lireIdentites: lecteurIdentites({ lirePagine: (owner, q) => lirePagineVendeur(owner, q) }),
  modifierDonnee,
});

// L'adresse que eBay appelle. `EBAY_DIRECT_URL` la remplace (un domaine de test), sinon vrm.center.
export const urlDirect = () => String(process.env.EBAY_DIRECT_URL || 'https://vrm.center/api/ebay-direct').trim();

// La notification d'un objet : la vente par la famille « Vendu ! » existante, l'offre et la question par celle de la
// veille (mêmes clés : jamais deux fois).
export function notifObjet(sorte, objet, pseudoCompte) {
  if (sorte === 'vente') return { ...texteVendu(donneesVendu({ site: 'ebay', titre: objet.titre, eur: objet.eur, num: '' })), tag: `vendu-ebay-${objet.id}`, cle: `vendu-ebay-${objet.id}`, url: lienNotif('ventes', { site: 'ebay' }), cat: 'vente', evt: 'vente', site: 'ebay' };
  if (sorte === 'offre') return notifVeille({ sorte: 'offres', id: objet.id, titre: objet.titre, eur: objet.eur, expire: objet.expire || null }, pseudoCompte);
  return notifVeille({ sorte: 'messages', id: objet.id, titre: objet.titre, extrait: objet.extrait || '' }, pseudoCompte);
}

// Le corps BRUT (la signature porte sur le texte reçu) : le flux s'il est encore lisible, sinon ce que la
// plateforme a gardé (texte ou octets). Jamais un objet ré-sérialisé : un XML ne se « parse » pas en JSON.
export async function corpsTexte(req) {
  const morceaux = [];
  try {
    if (req && typeof req[Symbol.asyncIterator] === 'function' && !req.readableEnded) {
      const lire = (async () => { for await (const c of req) morceaux.push(Buffer.isBuffer(c) ? c : Buffer.from(c)); })();
      let m; await Promise.race([lire.catch(() => {}), new Promise((ok) => { m = setTimeout(ok, 2000); })]); clearTimeout(m);
    }
  } catch (_) {}
  if (morceaux.length) return Buffer.concat(morceaux).toString('utf8');
  const b = req && (req.rawBody != null ? req.rawBody : req.body);
  if (Buffer.isBuffer(b)) return b.toString('utf8');
  return typeof b === 'string' ? b : '';
}

const tempsReel = creerTempsReel({
  lireDonnee, modifierDonnee, lireComptes, comptesActifs, cleCompteDe,
  avecVendeur: (owner, fn) => contexteVendeur.run({ owner }, fn),
  reserverTag: (tag) => modifierCas('push_dedup', (d) => { const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : []; if (ks.includes(tag)) return undefined; return { ...(d || {}), keys: [tag, ...ks].slice(0, 300) }; }),
  pousser: (n) => sendPushToAll(n),
  notifObjet,
  venteDirect,
});

export async function handleDirect(req, res) {
  if (req.method !== 'POST') { res.status(405).json({ ok: false, error: 'POST' }); return; }
  let r;
  try { r = await tempsReel.traiter(await corpsTexte(req)); }
  catch (_) { r = { status: 503, body: { ok: false, reason: 'panne', error: 'Notification non traitée — eBay la renverra.' } }; }
  res.status(r.status).json(r.body);
}

export const abonnementDirect = creerAbonnementDirect({
  jeton: (ctx) => accessToken(ctx.owner, (ctx.compte && ctx.compte.suffixe) || ''),
  tradingCall: appelTrading, identiteEbay, lireDonnee, modifierDonnee, lireComptes, comptesActifs, urlDirect,
});
