// api/_lib/vendu-retirer.js
// ════════════════════════════════════════════════════════════════════════════
//  VENDU SUR UN SITE ⇒ « À RETIRER SUR LES AUTRES », DÈS L'E-MAIL (18 déc. 2026, lot vendue-retirer-partout)
// ════════════════════════════════════════════════════════════════════════════
// Julien (18 déc.) : « dès qu'un article est vendu sur un site, il faut le retirer sur les autres » — et RECEVOIR une
// notification qui le dit : « attention, j'ai remarqué que le N°125 est vendu (vu par e-mail) : va vérifier, et retire-le
// sur Leboncoin / eBay ». Cas réel : une vente Vinted arrivée SEULEMENT par e-mail (l'extension Orion ne l'avait pas
// captée) n'a déclenché ni retrait ni alerte : l'alerte d'avant (`notificationDoubleVente`) se taisait dès que Leboncoin
// n'était pas PROUVÉ en ligne (« Mes annonces » lue il y a plus de 24 h), et rien ne rejoignait la liste « Retirée partout ».
//
// Ici, PUR (aucun réseau, aucune base) : le serveur (api/email-inbound.js), l'app (Comptabilite.jsx) et le banc
// (scripts/bancs/vendu-retirer-email.cjs) exécutent LES MÊMES fonctions.
//   1. `planVenduRetirer` — ce que la vente rencontre ailleurs, par N° (identité, jamais un titre : les Map viennent de
//      api/_lib/double-vente.js) : EN LIGNE (prouvé), DÉJÀ RETIRÉ (journal eBay de VRM), À VÉRIFIER (son annonce Leboncoin
//      existe, en vente d'après la règle, mais « en ligne » n'est pas prouvé). Un site « pas su » ne dit rien.
//   2. `notifVenduRetirer` — UNE notification par vente (étiquette `vr-{site}-{N°}` : le bordereau et l'e-mail « vendu »
//      d'une même vente, ou un e-mail rejoué, donnent la même) : « Vendu : N°125 · Air Max 90 » / « À retirer sur
//      Leboncoin · retiré d'eBay ✓ · vu par e-mail : ouvre Vinted pour confirmer ». Elle ouvre la feuille « Retirée
//      partout » de CE N°. Texte refait dans la langue du compte (`redaction`, sorte `venduRetirer`).
//   3. La ligne du serveur `vrm_vendu_email` : la vente vue par e-mail et ses annonces ailleurs, PAR IDENTITÉ. ⚠️ PAS le
//      préfixe `ebay_tokens` (comme `ebay_tokens_vendu_direct`) : depuis la migration 058 (10 déc.), le navigateur ne LIT
//      plus aucune ligne `ebay_tokens*` — l'app n'y verrait rien. Ce que le navigateur du vendeur pourrait y écrire ne
//      vise que SES propres annonces (RLS) : au pire il se ferait proposer de retirer les siennes.
//      L'app la JOINT à ses listes (`fusionnerVenduEmail`) :
//        · vente PROUVÉE (Vinted : SA transaction captée ⇒ son annonce ⇒ sa fiche ⇒ le N°, le même que celui du titre ;
//          Leboncoin / eBay : l'e-mail SÛR, expéditeur signé, et l'annonce vendue ⇒ son N° par identité) ⇒ `items` :
//          le chemin existant agit (Leboncoin EN PAUSE par l'extension, Vinted MASQUÉE ; eBay : le retrait du serveur ;
//          Vestiaire : « à toi »), avec ses gardes (compte de l'onglet, plafonds, captcha, geste appris) ;
//        · vue par e-mail SEULEMENT (pas su) ⇒ `pasSurs` (raison `email`) : RIEN d'automatique, la feuille le DIT et
//          montre chaque annonce à retirer avec le pas à pas ;
//        · dès que l'app a LU la vente elle-même (`lues` : sa transaction, sa commande), SA liste fait foi (une vente
//          annulée depuis ne reste pas) ; 48 h au plus ; on AJOUTE seulement, `complet` ne change pas.
// Jamais une suppression ; jamais un N° deviné ; un lot (« 12+15 ») : chaque N°.
// ════════════════════════════════════════════════════════════════════════════
import { cleNum } from './numerotation.js';

export const LIGNE_VENDU_EMAIL = 'vrm_vendu_email';
export const GARDE_VENDU_EMAIL_MS = 48 * 3600 * 1000;
export const VENTES_MAX = 100;
export const SITES_VR = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];
const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const ID_OK = /^[\w-]{3,40}$/;
const UID = /^\d{1,20}$/;
const CLE_OK = /^(vinted|leboncoin|ebay|vestiaire)-[\w+-]{1,80}$/;
const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, n);

// Les N° d'une vente (« 12+15 » pour un lot). Aucun N° ⇒ [].
export function numerosVente(numero) {
  return [...new Set(String(numero == null ? '' : numero).split('+').map(cleNum).filter((k) => k && NUM_OK.test(k)))];
}

// ── 1. LE PLAN (pur) ─────────────────────────────────────────────────────────
// `ailleurs` : { vinted, ebay, leboncoin, vestiaire } — chacune Map N° → [{ id|itemId, uid?, titre }] (lu) ou null (pas su).
// `aConfirmer` : { leboncoin: Map N° → [{ id, titre }] } (son annonce existe, « en ligne » pas prouvé) ou rien.
// `retiresEbay` : Set des N° retirés d'eBay par VRM (journal, 48 h).
// `prouve` : la vente est-elle PROUVÉE (sinon : vue par e-mail seulement).
export function planVenduRetirer({ numeros, venduSur = 'vinted', prouve = false, ailleurs = {}, aConfirmer = {}, retiresEbay = null } = {}) {
  const site = SITES_VR.includes(venduSur) ? venduSur : 'vinted';
  const nums = (Array.isArray(numeros) ? numeros : numerosVente(numeros)).map(cleNum).filter((k) => k && NUM_OK.test(k));
  const ret = retiresEbay && typeof retiresEbay.has === 'function' ? retiresEbay : new Set();
  const enLigne = [], retires = new Set(), aVerifier = new Set();
  for (const n of [...new Set(nums)]) {
    for (const p of SITES_VR) {
      if (p === site) continue;
      const m = ailleurs && ailleurs[p];
      if (!m || typeof m.get !== 'function') continue;                     // pas su : ce site ne dit rien
      const hits = (m.get(n) || []).filter(Boolean);
      if (!hits.length) continue;
      if (p === 'ebay' && ret.has(n)) { retires.add('ebay'); continue; }    // VRM l'a déjà retiré (journal relu)
      enLigne.push({ site: p, num: n, annonces: hits.map((a) => ({ id: String(a.itemId || a.id), ...(a.uid ? { uid: String(a.uid) } : {}), titre: txt(a.titre, 80) })) });
    }
    if (site !== 'ebay' && ret.has(n)) retires.add('ebay');
    const lc = aConfirmer && aConfirmer.leboncoin;
    if (site !== 'leboncoin' && lc && typeof lc.get === 'function' && (lc.get(n) || []).length && !enLigne.some((h) => h.site === 'leboncoin' && h.num === n)) aVerifier.add('leboncoin');
    // (31 déc., v19-ebay) La même chose pour Vinted : vendu sur eBay, son annonce Vinted existe mais « en ligne » n'est pas prouvé.
    const vi = aConfirmer && aConfirmer.vinted;
    if (site !== 'vinted' && vi && typeof vi.get === 'function' && (vi.get(n) || []).length && !enLigne.some((h) => h.site === 'vinted' && h.num === n)) aVerifier.add('vinted');
  }
  const sitesEnLigne = [...new Set(enLigne.map((h) => h.site))];
  return { numeros: [...new Set(nums)], venduSur: site, prouve: !!prouve, enLigne, sitesEnLigne, retires: [...retires], aVerifier: [...aVerifier].filter((s) => !sitesEnLigne.includes(s)) };
}

// ── 2. LA NOTIFICATION (pure) ───────────────────────────────────────────────
// Rend null quand il n'y a rien à dire ailleurs (ni en ligne, ni retiré, ni à vérifier) : la notification de la vente
// elle-même est déjà partie. `rediger` : la règle de rédaction (api/_lib/notif-redaction.js), passée par l'appelant.
export function redactionVenduRetirer(plan, titre = '') {
  if (!plan || !plan.numeros || !plan.numeros.length) return null;
  if (!plan.sitesEnLigne.length && !plan.retires.length && !plan.aVerifier.length) return null;
  return { sorte: 'venduRetirer', venduSur: plan.venduSur, numeros: plan.numeros.slice(0, 4), titre: txt(titre, 80),
    enLigne: plan.sitesEnLigne, retires: plan.retires, aVerifier: plan.aVerifier, email: !plan.prouve };
}
export function notifVenduRetirer(plan, { titre = '', rediger } = {}) {
  const redaction = redactionVenduRetirer(plan, titre);
  if (!redaction) return null;
  const r = typeof rediger === 'function' ? rediger(redaction) : null;
  const n0 = plan.numeros[0];
  return {
    title: (r && r.title) || `Vendu : N°${plan.numeros.join(', N°')}`,
    body: (r && r.body) || '',
    tag: `vr-${plan.venduSur}-${plan.numeros.join('+')}`.slice(0, 120),
    url: `/?tab=journee&cible=retirerpartout&num=${encodeURIComponent(n0)}`,
    urgent: plan.sitesEnLigne.length > 0 || plan.aVerifier.length > 0,
    redaction,
  };
}

// ── 3. LA LIGNE DU SERVEUR (pure, rejouable) ────────────────────────────────
// `vente` : { cle, venduSur, nums, prouve, titre, plan } — `cle` = `{site}-{identité de la vente}` (n° de transaction,
// de commande, d'annonce) ; les annonces à retirer viennent du PLAN (par identité). Rend la ligne neuve ou undefined
// (rien de neuf). Une vente déjà rangée NON prouvée devient prouvée si une lecture ultérieure la prouve ; jamais l'inverse.
export function entreeVenduEmail({ cle, venduSur, plan, titre = '', maintenant = Date.now() }) {
  if (!plan || !CLE_OK.test(String(cle || '')) || !SITES_VR.includes(venduSur)) return null;
  const retirer = [], masquer = [];
  for (const h of plan.enLigne || []) {
    for (const a of h.annonces || []) {
      if (!ID_OK.test(String(a.id))) continue;
      if (h.site === 'vinted') { if (UID.test(String(a.uid || '')) && !masquer.some((x) => x.id === a.id)) masquer.push({ id: String(a.id), uid: String(a.uid), num: h.num }); }
      else if (!retirer.some((x) => x.site === h.site && x.id === a.id)) retirer.push({ site: h.site, id: String(a.id), num: h.num, titre: txt(a.titre, 80) });
    }
  }
  if (!retirer.length && !masquer.length) return null;
  return { cle: String(cle), venduSur, nums: plan.numeros.slice(0, 4), prouve: !!plan.prouve, titre: txt(titre, 80), at: maintenant, retirer: retirer.slice(0, 20), masquer: masquer.slice(0, 20) };
}
export function venduEmailApres(d, entree, maintenant = Date.now()) {
  const base = d && typeof d === 'object' ? d : {};
  const avant = Array.isArray(base.ventes) ? base.ventes : [];
  const frais = avant.filter((e) => e && typeof e === 'object' && Number(e.at) > 0 && maintenant - Number(e.at) < GARDE_VENDU_EMAIL_MS);
  let ventes = frais, change = frais.length !== avant.length;
  if (entree) {
    const i = frais.findIndex((e) => e.cle === entree.cle);
    if (i < 0) { ventes = [entree, ...frais]; change = true; }
    else {
      const e = frais[i];
      const fusion = { ...e, prouve: e.prouve || entree.prouve, retirer: [...e.retirer, ...entree.retirer.filter((x) => !e.retirer.some((y) => y.site === x.site && y.id === x.id))].slice(0, 20),
        masquer: [...e.masquer, ...entree.masquer.filter((x) => !e.masquer.some((y) => y.id === x.id))].slice(0, 20) };
      if (JSON.stringify(fusion) !== JSON.stringify(e)) { ventes = frais.map((x, j) => (j === i ? fusion : x)); change = true; }
    }
  }
  if (!change) return undefined;
  const { rev: _r, ...reste } = base;
  return { ...reste, v: 1, maj: maintenant, ventes: ventes.slice(0, VENTES_MAX) };
}

// ── 4. L'APP JOINT LA LIGNE À SES LISTES (pure) ─────────────────────────────
// `masq` : `vinted_masquer_ailleurs` ({ items:[{ id, uid, num, site }] }) ; `rp` : `vrm_retirer_partout` ({ items, pasSurs }) ;
// `ligne` : la ligne du serveur ; `lues` : Set des clés de vente que l'app a lues elle-même (`vinted-{tx}`, `leboncoin-{id}`,
// `ebay-{commande}`, `vestiaire-{id}`) — dès qu'elle l'a lue, SA liste fait foi.
export function fusionnerVenduEmail(masq, rp, ligne, lues, maintenant = Date.now()) {
  const L = lues instanceof Set ? lues : new Set();
  const ventes = ligne && Array.isArray(ligne.ventes) ? ligne.ventes : [];
  let m = masq, r = rp, ajoutes = 0;
  const cleRp = (x) => String(x.site) + ':' + String(x.id);
  const dejaRp = new Set([...((rp && rp.items) || []), ...((rp && rp.pasSurs) || [])].filter(Boolean).map(cleRp));
  const dejaM = new Set(((masq && masq.items) || []).filter(Boolean).map((x) => String(x.id)));
  const items = [], pasSurs = [], mItems = [];
  for (const v of ventes) {
    if (!v || typeof v !== 'object' || !CLE_OK.test(String(v.cle || '')) || L.has(String(v.cle)) || !SITES_VR.includes(v.venduSur)) continue;
    const at = Number(v.at);
    if (!(at > 0) || maintenant - at >= GARDE_VENDU_EMAIL_MS || at > maintenant + 60000) continue;
    const venduSur = NOM[v.venduSur];
    for (const e of Array.isArray(v.retirer) ? v.retirer : []) {
      if (!e || !['leboncoin', 'ebay', 'vestiaire'].includes(e.site) || e.site === v.venduSur || !ID_OK.test(String(e.id)) || !NUM_OK.test(String(e.num || ''))) continue;
      const k = cleRp(e);
      if (dejaRp.has(k)) continue;
      dejaRp.add(k);
      const x = { site: e.site, id: String(e.id), compte: '', num: String(e.num).slice(0, 24), venduSur, enLigne: null, titre: txt(e.titre, 80) };
      if (v.prouve === true) items.push(x); else pasSurs.push({ ...x, raison: 'email' });
    }
    for (const e of Array.isArray(v.masquer) ? v.masquer : []) {
      if (!e || v.venduSur === 'vinted' || !/^\d{4,15}$/.test(String(e.id)) || !UID.test(String(e.uid || '')) || !NUM_OK.test(String(e.num || ''))) continue;
      if (v.prouve === true) {
        if (dejaM.has(String(e.id)) || !masq || !Array.isArray(masq.items)) continue;
        dejaM.add(String(e.id));
        mItems.push({ id: String(e.id), uid: String(e.uid), num: String(e.num).slice(0, 12), site: venduSur });
      } else {
        const k = cleRp({ site: 'vinted', id: e.id });
        if (dejaRp.has(k)) continue;
        dejaRp.add(k);
        pasSurs.push({ site: 'vinted', id: String(e.id), compte: String(e.uid), num: String(e.num).slice(0, 24), venduSur, enLigne: null, titre: txt(v.titre, 80), raison: 'email' });
      }
    }
  }
  if (rp && Array.isArray(rp.items) && (items.length || pasSurs.length)) {
    r = { ...rp, items: [...rp.items, ...items], pasSurs: [...(Array.isArray(rp.pasSurs) ? rp.pasSurs : []), ...pasSurs] };
    ajoutes += items.length + pasSurs.length;
  }
  if (mItems.length) { m = { ...masq, items: [...masq.items, ...mItems].sort((a, b) => String(a.id).localeCompare(String(b.id))) }; ajoutes += mItems.length; }
  return { masq: m, rp: r, ajoutes };
}
