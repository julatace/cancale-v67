// ════════════════════════════════════════════════════════════════════════════
//  LES NOTIFICATIONS SIMPLES, « COMME VINTED » (3 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Julien (3 déc.) : « les notifications, quand l'extension est connectée, je veux que tu envoies juste « tu as reçu une
// offre, machin, ou te propose un nouveau prix de… ». Tu vois, en gros comme Vinted, des choses simples. »
//
// UNE phrase concrète par événement, la même règle pour les deux voies qui annoncent ce que l'extension capte :
// `api/_lib/push-capte.js` (vente, offre, message captés) et `api/_lib/push-serveur.js` (la veille de l'ordinateur
// allumé). Rien d'autre : pas de « Répondre » ni « Imprimer le bordereau » collé au texte (le toucher ouvre l'écran, le
// bouton d'action de la notification dit le geste), pas d'identifiant, pas de compte quand il n'y en a qu'un.
//   Offre   : « Nouvelle offre : 45 € »          · « De @pseudo pour Nike Dunk Low (compte boutique_a) »
//   Message : « Nouveau message de @pseudo »     · « <son texte, s'il est connu> · Nike Dunk Low (compte boutique_a) »
//   Vente   : « Vendu : Nike Dunk Low taille 42 » · « 60 € (compte boutique_a) »
// Leboncoin / Vestiaire : « sur Leboncoin » à la fin (le compte n'y a pas de nom lisible). Montant pas lu ⇒ pas de montant
// (jamais un montant supposé). Pseudo pas sûr ⇒ pas de pseudo. Pur : aucune lecture, aucune écriture.
// ════════════════════════════════════════════════════════════════════════════
import { montantClair } from './notif-redaction.js';

const T = {
  fr: { offre: 'Nouvelle offre', msg: 'Nouveau message', msgDe: 'Nouveau message de', vendu: 'Vendu', de: 'De', pour: 'pour', Pour: 'Pour', taille: 'taille', compte: 'compte', sur: 'sur', sep: ' : ' },
  en: { offre: 'New offer', msg: 'New message', msgDe: 'New message from', vendu: 'Sold', de: 'From', pour: 'for', Pour: 'For', taille: 'size', compte: 'account', sur: 'on', sep: ': ' },
  es: { offre: 'Nueva oferta', msg: 'Nuevo mensaje', msgDe: 'Nuevo mensaje de', vendu: 'Vendido', de: 'De', pour: 'por', Pour: 'Por', taille: 'talla', compte: 'cuenta', sur: 'en', sep: ': ' },
  it: { offre: 'Nuova offerta', msg: 'Nuovo messaggio', msgDe: 'Nuovo messaggio da', vendu: 'Venduto', de: 'Da', pour: 'per', Pour: 'Per', taille: 'taglia', compte: 'account', sur: 'su', sep: ': ' },
  de: { offre: 'Neues Angebot', msg: 'Neue Nachricht', msgDe: 'Neue Nachricht von', vendu: 'Verkauft', de: 'Von', pour: 'für', Pour: 'Für', taille: 'Größe', compte: 'Konto', sur: 'auf', sep: ': ' },
};
export const LANGUES_SIMPLES = Object.keys(T);
const lng = (l) => (T[l] ? l : 'fr');
const SITES = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
const s = (v) => String(v == null ? '' : v).trim();
// Une phrase qui commence par « sur Leboncoin » prend sa majuscule.
const nette = (x) => { const y = String(x).replace(/^ · /, '').trim(); return y ? y.charAt(0).toUpperCase() + y.slice(1) : ''; };
const echapper = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// `d` : { prix, pseudo, titre, taille, nom (compte), site ('vinted' · 'leboncoin' · 'vestiaire'), texte (message) }.
// `nomDit` : le nom du compte est dit (le vendeur a plusieurs comptes sur ce site).
function suffixe(t, d, nomDit) {
  const site = SITES[d.site] ? ` · ${t.sur} ${SITES[d.site]}` : '';
  const compte = nomDit && s(d.nom) ? ` (${t.compte} ${s(d.nom)})` : '';
  return { site, compte };
}
export function texteOffreSimple(d = {}, langue = 'fr', nomDit = true) {
  const L = lng(langue), t = T[L];
  const prix = d.prix != null ? montantClair(d.prix, L) : '';
  const { site, compte } = suffixe(t, d, nomDit);
  const qui = s(d.pseudo) ? `${t.de} @${s(d.pseudo)}` : '';
  const quoi = s(d.titre) ? `${qui ? t.pour : t.Pour} ${s(d.titre)}` : '';
  const phrase = [qui, quoi].filter(Boolean).join(' ');
  return { title: prix ? `${t.offre}${t.sep}${prix}` : t.offre, body: nette(phrase + compte + site) };
}
export function texteMessageSimple(d = {}, langue = 'fr', nomDit = true) {
  const t = T[lng(langue)];
  const { site, compte } = suffixe(t, d, nomDit);
  const fin = nette(s(d.titre) + compte + site);
  return { title: s(d.pseudo) ? `${t.msgDe} @${s(d.pseudo)}` : t.msg, body: [s(d.texte), fin].filter(Boolean).join(' · '), fin, texte: s(d.texte) };
}
export function texteVenteSimple(d = {}, langue = 'fr', nomDit = true) {
  const L = lng(langue), t = T[L];
  const taille = s(d.taille) && !new RegExp(`\\b${echapper(s(d.taille))}\\b`, 'i').test(s(d.titre)) ? `${t.taille} ${s(d.taille)}` : '';
  const quoi = [s(d.titre), taille].filter(Boolean).join(' ');
  const prix = d.prix != null ? montantClair(d.prix, L) : '';
  const { site, compte } = suffixe(t, d, nomDit);
  return { title: quoi ? `${t.vendu}${t.sep}${quoi}` : t.vendu, body: nette(prix + compte + site) };
}
