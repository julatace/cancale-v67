// ════════════════════════════════════════════════════════════════════════════
//  « RETIRÉE PARTOUT » — LE GUIDE D'UNE VENTE (9 déc. 2026, décisions de Julien)
//  « Oui, si tu es sûr que c'est exactement le même article, tu mets en pause sur le bon coin tout seul, tu enlèves sur
//  eBay, ou alors tu mets en pause sur eBay jusqu'à ce qu'on valide. Et après retirer partout, doit être parfaitement fait. »
//  « Quand on voit qu'un article est vendu, tu proposes au vendeur d'aller retirer lui-même les articles en disant bien
//  lequel il doit retirer. »
//
//  Module PUR (aucun accès au réseau, à la base ni au navigateur) : la feuille de l'app (src/retrait/FeuilleRetrait.jsx),
//  la notification du serveur (api/_lib/retraits-retard-notif.js `notifierRetraitsBilan`) et l'audit
//  (scripts/audit-retirer-partout-auto.cjs) exécutent LES MÊMES fonctions.
//
//  L'ENTRÉE est ce qui est déjà rangé, jamais supposé :
//    · `liste`    — `vrm_retirer_partout` publiée par l'app (src/retirerPartout.js `listeRetirerPartout`) : les annonces dont
//                   la paire est VENDUE (preuve, par IDENTITÉ seulement) sur un autre site ; `pasSurs` à part (peut-être
//                   remise en vente : jamais rien d'automatique) ;
//    · `registre` — `vrm_retraits_partout` (l'extension : Leboncoin mis en pause par la page, Vestiaire « à toi ») ;
//    · `masquees` — `vinted_masquees_vrm` (l'extension : Vinted masquée, relue) ;
//    · `ebay`     — le journal `ebay_retraits_auto` (la route eBay : en pause / terminée, remise) ;
//    · `marques`  — `vrm_retraits_main` (SON « C'est fait », clé `Plateforme:compte:id`, la même que « À retirer ailleurs »).
//  Une ligne n'est « vu » (coche) QUE si le site, l'extension ou l'API l'a constaté. « C'est fait » sans constat = « VRM
//  vérifie » ; une lecture du site POSTÉRIEURE à sa marque qui montre encore l'annonce ⇒ « encore en ligne », redemandé.
// ════════════════════════════════════════════════════════════════════════════

import { estPropose } from './plateformes-ouvertes.js';
import { motsArticle } from '../../src/profilVendeur.js';

export const SITES_GUIDE = ['leboncoin', 'ebay', 'vestiaire', 'vinted'];
// (28 déc., Julien devant « Retirée partout » : « pourquoi j'ai pas eBay ? C'est débile. Enlève Le Bon Coin et Vestiaire
// Collective. ») Les sites MONTRÉS : ceux qui sont ouverts à tous (api/_lib/plateformes-ouvertes.js `PLATEFORMES_POUR_TOUS`, la
// seule liste) — Vinted et eBay aujourd'hui. Un site rouvert revient seul ; aucun moteur ne change (ce qui est montré seulement).
export const sitesGuideMontres = () => SITES_GUIDE.filter((s) => estPropose(s));
export const NOM_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
export const PLATEFORME = NOM_SITE;   // la clé de « À retirer ailleurs » (src/retirerAilleurs.js `cleSite`) : « Leboncoin:compte:id »
const ID_OK = /^[\w-]{3,40}$/;
const cle = (site, id) => String(site) + ':' + String(id);
export const cleMarque = (site, compte, id) => [PLATEFORME[site] || site, String(compte == null ? '' : compte), String(id)].join(':');

// Le lien direct vers CETTE annonce (sur iPhone, le lien https ouvre l'app du site quand elle est installée).
export function lienAnnonce(site, id, lien) {
  if (typeof lien === 'string' && /^https:\/\/[\w.-]*(vinted\.fr|leboncoin\.fr|ebay\.[a-z.]+|vestiairecollective\.com)\//i.test(lien)) return lien;
  const i = String(id == null ? '' : id);
  if (site === 'vinted' && /^\d{3,15}$/.test(i)) return 'https://www.vinted.fr/items/' + i;
  if (site === 'leboncoin' && /^\d{6,12}$/.test(i)) return 'https://www.leboncoin.fr/vi/' + i + '.htm';
  if (site === 'ebay' && /^\d{9,19}$/.test(i)) return 'https://www.ebay.fr/itm/' + i;
  if (site === 'vestiaire') return 'https://fr.vestiairecollective.com/members/profile-items.shtml';
  return null;
}
// Le bouton à toucher sur CE site (le mini schéma du pas à pas) — une clé de traduction `rpg.bouton.<site>`.
export const BOUTON_SITE = { leboncoin: 'rpg.bouton.leboncoin', vinted: 'rpg.bouton.vinted', ebay: 'rpg.bouton.ebay', vestiaire: 'rpg.bouton.vestiaire' };

// L'état d'UNE annonce dans le guide :
//   etat  'vu'       — constaté retiré (coche) ; `mot` : 'pause' (Leboncoin, eBay en pause) · 'masquee' (Vinted) · 'terminee' (eBay)
//                      · 'retiree' (le site ne la montre plus) ;
//         'aFaire'   — encore en ligne ; `vrm` : VRM s'en charge seul (Leboncoin allumé, eBay allumé, Vinted masqué) ;
//         'verifier' — envoyé sans constat (« je ne sais pas ») : regarder sur le site ;
//         'note'     — SON « C'est fait » ; VRM vérifie à la prochaine lecture ;
//         'aToi'     — VRM ne peut pas (Vestiaire, refus, geste pas appris, réglage éteint, marque démentie) ;
//         'pasSur'   — peut-être une autre paire : rien d'automatique, SON toucher, dit.
//   `raison` : une clé courte (`rpg.raison.*`) quand il y a quelque chose à dire.
export function etatLigne({ item, registre, masquees, ebay, marques, reglage, ebayAuto = true, pasSur = false }) {
  const it = item && typeof item === 'object' ? item : {};
  const site = it.site, id = String(it.id == null ? '' : it.id);
  const rg = reglage && typeof reglage === 'object' ? reglage : {};
  const r = registre && typeof registre === 'object' ? registre[cle(site, id)] : null;
  const m = marques && typeof marques === 'object' ? marques[cleMarque(site, it.compte, id)] : null;
  const marqueAt = m && Number(m.at) > 0 ? Number(m.at) : null;
  const lu = Number(it.lu) > 0 ? Number(it.lu) : null;
  // 1. CONSTATÉ (seulement des faits relus).
  if (site === 'vinted') {
    const q = masquees && typeof masquees === 'object' ? masquees[id] : null;
    if (q && q.etat === 'masquee') return { etat: 'vu', mot: 'masquee' };
  } else if (site === 'ebay') {
    const j = ebay && typeof ebay === 'object' ? ebay[id] : null;
    if (j && j.mode === 'pause' && !j.remisAt) return { etat: 'vu', mot: 'pause' };
    if (j && (j.mode === 'fin' || !j.mode)) return { etat: 'vu', mot: 'terminee' };
  } else if (r && r.etat === 'retiree') return { etat: 'vu', mot: site === 'leboncoin' ? 'pause' : 'retiree' };
  // (20 déc., Julien : « les annonces ne sont même plus en ligne ») `prouve === false` : la lecture COMPLÈTE la plus récente du site
  // (< 24 h) ne la porte plus, ou la porte fermée (src/retrait/aMontrer.js `preuve*`) — retrait CONSTATÉ, rien à lui demander.
  if (it.enLigne === false) return { etat: 'vu', mot: site === 'leboncoin' ? 'pause' : site === 'vinted' ? 'masquee' : site === 'ebay' ? 'terminee' : 'retiree' };
  if (it.prouve === false) return { etat: 'vu', mot: site === 'vinted' ? 'masquee' : 'retiree' };
  // 2. SA MARQUE « C'est fait » : tant qu'aucune lecture postérieure ne la dément.
  if (marqueAt) {
    if (lu != null && lu > marqueAt) return { etat: 'aToi', raison: 'encore' };
    return { etat: 'note' };
  }
  // (18 déc.) Une vente vue par E-MAIL seulement (api/_lib/vendu-retirer.js) : « pas sûr » aussi, avec SA raison (confirmer sur le site).
  // (22 déc.) Le même N° qu'une vente sur un AUTRE compte Vinted, sans preuve d'identité (src/retirerPartout.js `pasSursComptesVinted`).
  if (pasSur) return { etat: 'pasSur', raison: it.raison === 'email' ? 'email' : it.raison === 'vinted-compte' ? 'vintedCompte' : 'pasSur' };
  // 3. ENVOYÉ SANS CONSTAT, REFUSÉ, PAS APPRIS.
  if (site === 'vinted') {
    const q = masquees && typeof masquees === 'object' ? masquees[id] : null;
    if (q && (q.etat === 'envoye' || q.etat === 'ecart')) return { etat: 'verifier', raison: 'envoye' };
    if (q && q.etat === 'refuse') return { etat: 'aToi', raison: 'refuse' };
    return { etat: 'aFaire', vrm: true };
  }
  if (r && (r.etat === 'envoye' || r.etat === 'incertain')) return { etat: 'verifier', raison: 'envoye' };
  if (r && r.etat === 'refuse') return { etat: 'aToi', raison: 'refuse' };
  if (r && r.etat === 'pas-appris') return { etat: 'aToi', raison: 'pasAppris' };
  if (site === 'vestiaire') return { etat: 'aToi', raison: 'vestiaire' };
  if (site === 'leboncoin') return rg.leboncoin === false ? { etat: 'aToi', raison: 'eteint' } : { etat: 'aFaire', vrm: true, raison: r && /^(onglet|autre-compte)$/.test(String(r.raison || '')) ? 'onglet' : '' };
  if (site === 'ebay') return ebayAuto === false ? { etat: 'aFaire', vrm: false } : { etat: 'aFaire', vrm: true };
  return { etat: 'aToi', raison: '' };
}

// Le guide : une carte par VENTE (N°), ses annonces encore à retirer ailleurs, et la progression. `null` = pas su (liste absente
// ou illisible : rien n'est dit, jamais « rien à retirer »).
export function guideRetraits({ liste, registre, masquees, ebay, marques, reglage, ebayAuto = true, sites = SITES_GUIDE }) {
  if (!liste || typeof liste !== 'object' || !Array.isArray(liste.items)) return null;
  const parNum = new Map();
  const ajouter = (e, pasSur) => {
    if (!e || typeof e !== 'object' || !SITES_GUIDE.includes(e.site) || !(Array.isArray(sites) ? sites : SITES_GUIDE).includes(e.site) || e.id == null || !ID_OK.test(String(e.id))) return;
    const num = String(e.num || '');
    // (1er janv. 2027, v25-deux-sens) Un article SANS N° (relié par ses identifiants d'annonces) : une carte par annonce à retirer.
    const cle = num || String(e.site) + ':' + String(e.id);
    if (!parNum.has(cle)) parNum.set(cle, { cle, num, venduSur: String(e.venduSur || ''), venteC: Number.isInteger(e.venteC) ? e.venteC : null, titre: String(e.titre || ''), photo: e.photo || null, taille: e.taille || '', lignes: [] });
    const g = parNum.get(cle);
    if (g.venteC == null && Number.isInteger(e.venteC)) g.venteC = e.venteC;
    if (!g.photo && e.photo) g.photo = e.photo;
    if (g.lignes.some((l) => l.site === e.site && l.id === String(e.id))) return;
    const st = etatLigne({ item: e, registre, masquees, ebay, marques, reglage, ebayAuto, pasSur });
    g.lignes.push({ site: e.site, id: String(e.id), compte: String(e.compte || ''), compteNom: String(e.compteNom || ''), titre: String(e.titre || ''), photo: e.photo || null,
      prixC: Number.isInteger(e.prixC) ? e.prixC : null, lien: lienAnnonce(e.site, e.id, e.lien), pasSur: !!pasSur,
      // (20 déc.) la preuve « en ligne » de CETTE annonce : true · false · null (pas su) — seule `true` peut monter dans la rangée.
      prouve: e.prouve === true ? true : e.prouve === false ? false : null, ...st });
  };
  for (const e of liste.items) ajouter(e, false);
  for (const e of Array.isArray(liste.pasSurs) ? liste.pasSurs : []) ajouter(e, true);
  const ventes = [...parNum.values()].map((g) => {
    g.lignes.sort((a, b) => SITES_GUIDE.indexOf(a.site) - SITES_GUIDE.indexOf(b.site));
    const total = g.lignes.length, fait = g.lignes.filter((l) => l.etat === 'vu').length;
    return { ...g, total, fait, fini: total > 0 && fait === total, aToi: g.lignes.filter((l) => l.etat === 'aToi' || l.etat === 'pasSur' || l.etat === 'verifier').length };
  });
  return ventes.sort((a, b) => (a.fini === b.fini ? a.num.localeCompare(b.num, 'fr', { numeric: true }) : a.fini ? 1 : -1));
}

// La notification d'UNE vente, une fois (la clé de l'étiquette la rend unique par vente).
//   « Vendu sur Vinted · retiré sur Leboncoin, eBay » · « … · reste à faire : Vestiaire »
// (29 déc., revue api) L'accord suit le mot du vendeur (`mots`, motsServeur : « article », masculin — 11 déc.), jamais
// l'ancien féminin de « paire » ; `redaction` porte les mêmes faits pour la traduction (notif-sortes.js `retraitBilan`).
export function texteBilan(v, mots = motsArticle('autre')) {
  if (!v) return null;
  const m = mots || motsArticle('autre');
  const e = m.e == null ? '' : m.e;
  const faits = [...new Set(v.lignes.filter((l) => l.etat === 'vu').map((l) => NOM_SITE[l.site]))];
  const reste = [...new Set(v.lignes.filter((l) => l.etat !== 'vu').map((l) => NOM_SITE[l.site]))];
  const tete = `Vendu${e} sur ${v.venduSur || '—'}${v.num ? ' · N°' + v.num : ''}`;
  if (!faits.length && !reste.length) return null;
  const body = [faits.length ? `retiré${e} sur ${faits.join(', ')}` : '', reste.length ? `reste à faire : ${reste.join(', ')}` : ''].filter(Boolean).join(' · ');
  return { title: v.fini ? `✅ ${tete}` : tete, body: v.fini ? `Retiré${e} partout · ${body}` : body,
    redaction: { sorte: 'retraitBilan', venduSur: v.venduSur || '', num: v.num || '', faits, reste, fini: !!v.fini, mots: { e } } };
}
// Une vente est-elle prête à être dite ? Tout est constaté, ou il ne reste que ce que VRM ne peut pas faire seul (à lui),
// ou 30 min ont passé depuis le premier retrait vu à faire (`depuis`, registre) — jamais pendant qu'un retrait part.
export function bilanPret(v, { depuis = null, maintenant = Date.now() } = {}) {
  if (!v || !v.lignes.length) return false;
  if (v.lignes.every((l) => l.etat === 'vu' || l.etat === 'aToi' || l.etat === 'pasSur' || l.etat === 'note')) return true;
  return Number(depuis) > 0 && maintenant - Number(depuis) > 30 * 60000;
}
// Les entrées du journal eBay (de tous les comptes) en carte itemId → la plus récente.
export function journalEbayParId(items) {
  const out = {};
  for (const e of Array.isArray(items) ? items : []) if (e && e.itemId != null && (!out[String(e.itemId)] || Number(e.at) > Number(out[String(e.itemId)].at))) out[String(e.itemId)] = e;
  return out;
}

// VENTE ANNULÉE ⇒ L'ANNONCE eBAY MISE EN PAUSE PAR VRM REVIENT (pur). Seulement :
//   · une pause de VRM (journal : `mode:'pause'`, ni remise, ni terminée) ;
//   · une liste COMPLÈTE (toutes les plateformes relues, aucun N° ambigu) qui ne la porte plus, ni dans `items` ni dans `pasSurs` ;
//   · une annonce eBay VUE dans cette même lecture (`vues` : itemId → compte) — une annonce que la lecture n'a pas rendue
//     (synchro qui l'oublie) n'est jamais « plus vendue ailleurs ».
// Journal ou liste illisible ⇒ rien. Rend [{ itemId, compte }].
export function aRemettreEbay({ journal, liste, vues }) {
  if (!journal || typeof journal !== 'object' || !liste || liste.complet !== true || !Array.isArray(liste.items) || !vues || typeof vues !== 'object') return [];
  const encore = new Set([...liste.items, ...(Array.isArray(liste.pasSurs) ? liste.pasSurs : [])].filter((e) => e && e.site === 'ebay').map((e) => String(e.id)));
  const out = [];
  for (const [id, e] of Object.entries(journal)) {
    if (!e || e.mode !== 'pause' || e.remisAt || e.termineeAt || encore.has(String(id)) || !Object.prototype.hasOwnProperty.call(vues, String(id))) continue;
    out.push({ itemId: String(id), compte: String(vues[String(id)] || 'principal') });
  }
  return out;
}
