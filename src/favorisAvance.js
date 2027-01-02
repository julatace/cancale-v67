// ── src/favorisAvance.js — OÙ EN SONT LES FAVORIS AUTOMATIQUES (27 déc.) ─────────────────────────────────────────────
// Julien : « je veux une vraie barre de progression […] combien sont partis, le prochain, pourquoi c'est arrêté ».
// UNE règle, la même pour le panneau de l'extension (`GARDES_APP`, scripts/recopier-gardes-extension.cjs), pour l'app
// (favorisPilote/AvanceFavoris.jsx) et pour le serveur (api/_lib/favoris-auto.js compte le jour).
//   · un message ne compte « envoyé » que relu chez Vinted (le journal du serveur : `etat: 'envoye'`) ;
//   · arrêté ⇒ JAMAIS de « prochain » ni d'heure de départ : la vraie raison, et le geste qui relance ;
//   · « pas su » (aucun tour récent, compte pas lu) se dit, jamais « tout va bien ».
import { jourParis } from './dateParis.js';

// <favoris-avance-regle>
// Au-delà, le dernier tour de l'agent ne dit plus rien de maintenant (il passe toutes les 2 à 5 min).
export const AVANCE_FRAIS_MS = 20 * 60000;
// La raison d'un arrêt : l'état du dernier tour, ou le code du dernier refus « rien n'est parti ».
const AV_ARRETS = { 'tout-arrete': 'tout', tout_arrete: 'tout', pause_agent: 'pause', session_vinted: 'session', vrm_attend: 'session', session: 'session', compte_vinted_absent: 'session', compte_vinted_different: 'compte',
  verification: 'captcha', vinted_robot: 'captcha', pause: 'vinted', pause_vinted: 'vinted', vinted_frein: 'vinted', quota_heure: 'heure', quota_extension: 'heure', quota_jour: 'jour', hors_horaires: 'horaires',
  onglet: 'onglet', onglet_vinted: 'onglet', extension: 'vrm', extension_indisponible: 'vrm', session_extension: 'vrm', precieux: 'precieux', a_verifier: 'verifier', reglages: 'message', message_risque: 'message',
  destinataire_non_prouve: 'cloche', capture: 'cloche', capture_ancienne: 'cloche', reseau: 'reseau', stockage: 'reseau', vrm: 'serveur', 'permis-pas-su': 'serveur', vrm_muet: 'serveur', exclusion_pas_sue: 'serveur', lecture: 'serveur', offre: 'offre', vacances: 'vacances', eteint: 'eteint' };
// Une GARDE de l'extension (elle repart seule, à l'heure dite) : la vraie limite, jamais « maintenant ».
const AV_GARDES = { jour: 'jour', heure: 'heure', sorte: 'heure', 'file-pause': 'file' };
// Le geste qui relance, quand il y en a un : `reprendre` (SA pause) · `reprendre_tout` (« Tout arrêter ») · `vinted` (ouvrir Vinted)…
const AV_GESTES = { pause: 'reprendre', tout: 'reprendre_tout', session: 'vinted', compte: 'vinted', captcha: 'vinted', onglet: 'vinted', cloche: 'cloche', message: 'message', vrm: 'vrm', offre: 'offre' };
// Les raisons d'un favori écarté, regroupées par ce qu'elles veulent dire (un seul mot par sens). 29 déc. (revue favoris, §5 « Vendue
// se PROUVE ») : en pause, fermée, absente du dressing lu ⇒ 'hors_ligne', jamais « vendu ».
const AV_ECARTS = { contacte_30j: 'contacte_30j', conversation_existante: 'conversation_existante', conversation_deja_contactee: 'conversation_existante', historique_non_verifie: 'conversation_existante', acheteur_a_repondu: 'conversation_existante',
  vendue: 'vendu', vendue_ailleurs: 'vendu', vendueailleurs: 'vendu', fermee: 'hors_ligne', reservee: 'vendu', en_pause: 'hors_ligne', annonce_absente: 'hors_ligne', article_vendu: 'vendu', annonce_indisponible: 'vendu', expire: 'expire',
  destinataire_non_prouve: 'destinataire_non_prouve', identite_non_confirmee: 'destinataire_non_prouve', offre_sous_plancher: 'mini', sous_prix_mini: 'mini', offre_garde_prix: 'mini', offre_sans_plancher: 'sans_mini', filtre: 'filtre', exclu: 'filtre', conversation_refusee: 'refus', offre_refusee: 'refus', texte_refuse: 'refus' };
export const avanceRaison = (c) => AV_ECARTS[String(c || '').replace(/-/g, '_')] || 'autre';
const avEnt = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; };
const avJour = (t) => jourParis(t);
// Le bilan du JOUR (heure de Paris), lu au journal du serveur : une personne compte une fois, son dernier état gagne.
// `reprise` : rien n'est parti et le favori repassera — ni envoyé ni écarté.
export function avanceJour(journal, maintenant) {
  const j = avJour(maintenant), vus = new Set(), r = { j, envoyes: 0, verifier: 0, sautes: {} };
  for (const x of [...(Array.isArray(journal) ? journal : [])].sort((a, b) => avEnt(b && b.at) - avEnt(a && a.at))) {
    if (!x || !avEnt(x.at) || avJour(x.at) !== j) continue;
    const k = String(x.notificationId || x.itemId || x.at); if (vus.has(k)) continue; vus.add(k);
    if (x.etat === 'envoye') r.envoyes++;
    else if (x.etat === 'incertain') r.verifier++;
    else if (x.reprise !== true) { const c = avanceRaison(x.raison); r.sautes[c] = (r.sautes[c] || 0) + 1; }
  }
  return r;
}
// 28 déc. (Julien : « je sais pas s'il y en a qui vont partir ») : les DERNIERS messages partis (relus « envoyé » chez Vinted : le journal
//   du serveur), trois au plus, le plus récent d'abord — la personne et l'heure, rien de deviné.
export function avanceDerniers(journal, n = 3) {
  const vus = new Set(), l = [];
  for (const x of [...(Array.isArray(journal) ? journal : [])].sort((a, b) => avEnt(b && b.at) - avEnt(a && a.at))) {
    if (!x || x.etat !== 'envoye' || !avEnt(x.at)) continue;
    const k = String(x.notificationId || x.itemId || x.at); if (vus.has(k)) continue; vus.add(k);
    l.push({ nom: String(x.nom == null ? '' : x.nom).replace(/[\u0000-\u001f<>]/g, '').slice(0, 40), at: avEnt(x.at) });
    if (l.length >= n) break;
  }
  return l;
}
// L'avance. `f` : { actif (null = pas su), pause, toutArrete: { at, ou } | null, dernier: { etat, at, jusqua, raison, quoi } | null, jour (avanceJour),
//   arretCompte ('deconnecte' | 'captcha' : l'arrêt posé sur ce compte), envoyes (compté ici, en attendant le serveur), avenir (null = pas su), suivant: { nom, titre, itemId, n, at } | null, prochain (ms), ia }.
export function favorisAvance(f, maintenant) {
  const s = f || {}, t = Number(maintenant) || 0, jour = s.jour && s.jour.j === avJour(t) ? s.jour : null, d = s.dernier && avEnt(s.dernier.at) ? s.dernier : null;
  const sautes = Object.entries((jour && jour.sautes) || {}).map(([r, n]) => ({ r, n: avEnt(n) })).filter((x) => x.n).sort((a, b) => b.n - a.n);
  const envoyes = Math.max(jour ? avEnt(jour.envoyes) : 0, avEnt(s.envoyes)), avenir = s.avenir == null || !Number.isFinite(Number(s.avenir)) ? null : avEnt(s.avenir);
  const ecartes = sautes.reduce((n, x) => n + x.n, 0), total = envoyes + (avenir || 0);
  const r = { etat: 'marche', code: 'veille', geste: '', depuis: 0, jusqua: 0, envoyes, verifier: jour ? avEnt(jour.verifier) : 0, avenir, ecartes, sautes, total, pct: total ? Math.round(envoyes / total * 100) : 0, prochain: null, ia: s.ia === true,
    derniers: Array.isArray(s.derniers) ? s.derniers.filter((x) => x && avEnt(x.at)).slice(0, 3) : [] };
  const arret = (code, x) => Object.assign(r, { etat: 'arret', code, geste: AV_GESTES[code] || '' }, x || {});
  if (s.actif !== true) return Object.assign(r, { etat: s.actif === false ? 'eteint' : 'passu', code: s.actif === false ? 'eteint' : 'passu' });
  if (s.toutArrete && avEnt(s.toutArrete.at)) return arret('tout', { depuis: avEnt(s.toutArrete.at), ou: String(s.toutArrete.ou || '') });
  if (s.arretCompte) return arret(s.arretCompte === 'deconnecte' ? 'session' : 'captcha');
  if (s.pause) return arret('pause', { depuis: typeof s.pause === 'number' ? avEnt(s.pause) : 0 });
  if (!d || t - avEnt(d.at) > AVANCE_FRAIS_MS) return Object.assign(r, { etat: 'passu', code: 'endormi', geste: 'vinted', depuis: d ? avEnt(d.at) : 0 });
  const jusqua = avEnt(d.jusqua) > t ? avEnt(d.jusqua) : 0;
  let code = (d.etat === 'onglet' && AV_ARRETS[d.raison]) || AV_ARRETS[d.etat] || AV_ARRETS[d.raison] || '';
  if (d.etat === 'garde') code = AV_GARDES[d.quoi] || (jusqua ? 'attente' : '');
  // (27 déc., « tout plafond dit lequel, sa valeur et l'heure ») `max` et `sur` : des messages aux favoris, ou toutes les actions du compte.
  if (code === 'heure' || code === 'jour') return arret(code, { jusqua, max: avEnt(d.limite), sur: d.etat === 'garde' && d.quoi !== 'sorte' ? 'actions' : 'favoris' });
  if (code === 'eteint') return Object.assign(r, { etat: 'eteint', code });
  if (code) return arret(code, { jusqua });
  if (d.etat === 'occupe' || d.etat === 'apres_repub') return Object.assign(r, { code: d.etat });   // 2 janv. : un article se republie, le message suivant part après
  // 28 déc. : le serveur TRIE encore des favoris pas vus (5 par tour, toutes les 30 s) — jamais « J'attends un nouveau favori » à la place.
  if (d.etat === 'tri') return Object.assign(r, { code: 'tri', jusqua });
  const p = s.suivant && (s.suivant.nom || s.suivant.titre || s.suivant.itemId) ? s.suivant : null, at = Math.max(p ? avEnt(p.at) : 0, jusqua);
  if (p || (avenir && at)) { r.code = 'prochain'; r.prochain = { nom: String((p && p.nom) || ''), titre: String((p && p.titre) || ''), itemId: String((p && p.itemId) || ''), n: String((p && p.n) || ''), at: at > t ? at : 0 }; }
  // 28 déc. : « en veille » avec des favoris encore comptés à voir se contredit (« À voir : 131 » et « J'attends un nouveau favori ») : c'est le tri.
  if (r.code === 'veille' && avenir > 0) r.code = 'tri';
  return r;
}
// </favoris-avance-regle>
