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
import { creerVenteDirect, lecteurIdentites, venduDirectApres, LIGNE_VENDU_EBAY } from './ebay-vente-direct.js';
import { planVenduRetirer, notifVenduRetirer } from './vendu-retirer.js';
import { rediger } from './notif-redaction.js';
import { estPropose } from './plateformes-ouvertes.js';
// (9 déc., ebay-instantane) la vente relue, la paire retirée ailleurs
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
// (31 déc., v19-ebay) VENDU SUR eBAY ⇒ 1. la ligne que l'extension lit (elle masque l'annonce sur Vinted, réversible, avec ses gardes) ;
// 2. UNE notification urgente par N° : « Vendu : N°17 · à retirer sur Vinted » (ou « à vérifier » : en ligne pas prouvé, deux annonces
// sous ce N°). Elle ouvre « Retirée partout » sur CE N°. Un site fermé n'est pas nommé.
const reserverPush = (tag) => modifierCas('push_dedup', (d) => { const ks = (d && Array.isArray(d.keys)) ? d.keys.filter((x) => typeof x === 'string') : []; if (ks.includes(tag)) return undefined; return { ...(d || {}), keys: [tag, ...ks].slice(0, 300) }; });
async function annoncerVenteEbay({ owner, orderId, plan, identites, titre }) {
  if (plan.masquer.length) await modifierDonnee(LIGNE_VENDU_EBAY, owner, (d) => venduDirectApres(d, { orderId, masquer: plan.masquer, retirer: [] }));
  const doute = new Map(identites.vintedAConfirmer || []);
  for (const n of plan.pasSurs || []) doute.set(n, (identites.vinted && identites.vinted.get(n)) || []);
  const sur = new Map([...(identites.vinted || new Map())].filter(([n]) => !(plan.pasSurs || []).includes(n)));
  const p = planVenduRetirer({ numeros: plan.numeros, venduSur: 'ebay', prouve: true, ailleurs: { vinted: sur, leboncoin: estPropose('leboncoin') ? identites.lbc : null }, aConfirmer: { vinted: doute } });
  // (1er janv. 2027, v25-deux-sens) SANS N° : l'annonce Vinted reliée par identifiants, nommée par son titre.
  const sans = plan.masquer.filter((m) => !m.num), red = { sorte: 'venduRetirer', venduSur: 'ebay', sansNumero: true, titre: String(titre || '').slice(0, 80), enLigne: ['vinted'] };
  const n = notifVenduRetirer(p, { titre, rediger }) || (sans.length ? { ...(rediger(red) || {}), tag: 'vr-ebay-' + sans[0].id, url: `/?tab=journee&cible=retirerpartout&num=vinted:${sans[0].id}`, urgent: true, redaction: red } : null);
  if (n && !n.title) return;
  if (!n) return;
  await contexteVendeur.run({ owner }, async () => { if ((await reserverPush(n.tag + '-' + orderId)) === true) await sendPushToAll({ ...n, cat: 'doublevente', site: 'ebay' }); });
}
export const venteDirect = creerVenteDirect({
  annoncer: annoncerVenteEbay,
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
  if (sorte === 'message') return notifVeille({ sorte: 'messages', id: objet.id, titre: objet.titre, extrait: objet.extrait || '' }, pseudoCompte);
  return notifPlus(sorte, objet);
}

// (23 déc., lot idees-dix) LES ÉVÉNEMENTS EN PLUS : un texte court, la famille de préférences existante (`cat`), un tag
// par objet (la même étape ne sonne jamais deux fois ; plusieurs à la fois se GROUPENT par famille dans sendPushToAll,
// réglage « Regrouper »). Jamais le pseudo ni le texte de l'acheteur. Rend null pour une sorte inconnue (rien ne sonne).
const TITRES_PLUS = {
  retour: { ouvert: 'Retour demandé sur eBay', renvoye: 'Retour renvoyé par l’acheteur', arrive: 'Retour arrivé chez toi', ebay: 'Retour transmis à eBay',
    clos: 'Retour clos sur eBay', attend: 'eBay attend ta réponse (retour)', retard: 'Réponse en retard (retour)', remboursement: 'Remboursement attendu (retour)' },
  litige: { ouvert: 'Demande ouverte sur eBay', ebay: 'Litige transmis à eBay', clos: 'Litige clos sur eBay', attend: 'Réponds au litige eBay',
    rappel: 'Colis non reçu : réponds avant le litige', payer: 'Paiement attendu (litige eBay)' },
  annulation: { demandee: 'Annulation demandée sur eBay' },
  fin: { invendue: 'Annonce eBay terminée sans vente', suspendue: 'eBay a suspendu une annonce' },
  avis: { positif: 'Avis positif reçu sur eBay', neutre: 'Avis neutre reçu sur eBay', negatif: 'Avis négatif reçu sur eBay', 'pas-su': 'Avis reçu sur eBay' },
};
export function notifPlus(sorte, objet) {
  const o = objet || {};
  const id = String(o.id || '');
  if (!id) return null;
  if (sorte === 'contreoffre') {
    return { title: 'Contre-offre sur eBay', body: [o.titre, o.eur != null ? `${o.eur} €` : ''].filter(Boolean).join(' · ') || 'Réponds dans VRM',
      cat: 'offre', evt: 'offre', site: 'ebay', tag: `ebay-offre-${id}`, cle: `ebay-offre-${id}`, url: lienNotif('ventes', { site: 'ebay', section: 'offres' }), ...(o.expire ? { echeance: o.expire } : {}) };
  }
  const t = TITRES_PLUS[sorte];
  if (!t) return null;
  const cle = sorte === 'avis' ? (o.note || 'pas-su') : (o.etape || '');
  const title = t[cle] || (sorte === 'retour' ? 'Retour mis à jour sur eBay' : sorte === 'litige' ? 'Litige mis à jour sur eBay' : sorte === 'fin' ? 'Annonce eBay terminée' : t['pas-su']);
  const cat = sorte === 'avis' ? (o.note === 'negatif' || o.note === 'neutre' ? 'avis' : 'vente') : sorte === 'fin' && o.etape === 'invendue' ? 'enligne' : 'vente';
  const url = sorte === 'fin' ? lienNotif('annonces', { site: 'ebay' }) : lienNotif('ventes', { site: 'ebay', section: 'agent' });
  const lettre = { retour: 'retour', litige: 'litige', fin: 'fin', avis: 'avis', annulation: 'annulation' }[sorte];
  return { title, body: sorte === 'annulation' ? [o.titre, 'Ne poste pas, réponds d’abord'].filter(Boolean).join(' · ') : o.titre || 'Ouvre VRM pour voir', cat, site: 'ebay', tag: `ebay-${lettre}-${id}`, cle: `ebay-${lettre}-${id}`, url };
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
