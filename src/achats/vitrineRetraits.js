// ── LA VITRINE D'ACHATS : CE QUE « À RETIRER » PUBLIE (4 déc., chantier A2 — Julien : « Le c est bien ») ─────────────────
// L'écran Achats est fait de trois morceaux : la section des colis (src/ecrans/Comptabilite.jsx, `colisDans="achats"`, qui
// porte « À retirer » : les points de `pointsARetirer` sur `pickupUnion`, et le comptoir des codes), ses outils, et la liste.
// La vitrine (src/natif/ecrans/AchatsVitrine.jsx) est posée par la liste ; les colis à retirer, elle ne les calcule PAS : la
// section des colis PUBLIE ici les mêmes points et les mêmes aides qu'elle passait à `RetraitsPoints` — une règle, un
// propriétaire (§5 « Les chiffres »). Rien n'est écrit en base : une mémoire de la page, vidée au changement de compte.
// `etat` : undefined (pas encore publié — lecture) · { points, aides, Photo, Logo, at }.

import { useState, useEffect } from 'react';
import { MQ_TELEPHONE } from '../coque.js';   // (17 déc., tablette) LA règle de coque, src/coque.js
import { designV2Actif } from '../designV2/reglage.js';

const ecouteurs = new Set();
let etat;
let videEnAttente = 0, videPropose = null;
const VIDE_CONFIRME_MS = 1500;

export function poserRetraitsVitrine(v) {
  const n = v ? { points: Array.isArray(v.points) ? v.points : [], aides: v.aides || null, Photo: v.Photo || null, Logo: v.Logo || null, lu: v.lu !== false, at: Date.now() } : undefined;
  // (26 déc.) + l'article du colis (relié par SON toucher, photo lue après) : avant, la carte restait « sans article » jusqu'à la prochaine ouverture.
  const article = (c) => { const k = c && c.contenu; return k ? '~' + [k.titre, typeof k.photo === 'string' ? k.photo : !!k.photo, k.prix, c.txLie, c.limite && (c.limite.jour || c.limite.at)].map((v) => String(v == null ? '' : v)).join('/') : ''; };
  // Même liste (mêmes identités, mêmes codes) ⇒ rien ne bouge (évite une boucle de rendus).
  const sig = (x) => (x ? (x.lu ? '1' : '0') + '|' + x.points.map((p) => (p.cle || p.numero || '') + ':' + (p.arrives || []).map((c) => (c && (c.cle || c.id)) + '=' + (c && c.code || '') + (c && c.aVerifier ? '?' : '') + article(c)).join(',')).join(';') : '');
  // Les aides (fonctions recréées à chaque rendu) sont mises à jour sans prévenir personne.
  if (sig(n) === sig(etat)) { if (n && etat) etat = { ...etat, aides: n.aides, Photo: n.Photo, Logo: n.Logo }; if (n && n.lu) { clearTimeout(videEnAttente); videEnAttente = 0; videPropose = null; } return; }
  // (10 déc., train-10dec-b — banc onglets-v3 « rien ne bouge », Achats 1512 : « En route » remontait de 363 px puis redescendait
  // 260 ms plus tard) Une RELECTURE ne vide pas ce qui a été lu : des points lus suivis d'un « pas encore lu » gardent les points ;
  // des points lus suivis d'une liste vide n'effacent le bloc que si le vide est confirmé (la même liste vide encore là 1,5 s après).
  // Un vrai retrait (son toucher) passe donc, 1,5 s plus tard ; un changement de compte (`poserRetraitsVitrine()` sans rien) passe tout de suite.
  if (n && etat && etat.lu && etat.points.length) {
    if (!n.lu) { etat = { ...etat, aides: n.aides, Photo: n.Photo, Logo: n.Logo }; return; }   // le vide en attente, s'il y en a un, continue
    if (!n.points.length) {
      videPropose = n;   // le dernier vide publié ; le minuteur, lui, n'est PAS relancé (une liste vide republiée à chaque rendu passe quand même)
      if (!videEnAttente) videEnAttente = setTimeout(() => { videEnAttente = 0; if (videPropose) { etat = videPropose; videPropose = null; for (const f of [...ecouteurs]) { try { f(); } catch (_) {} } } }, VIDE_CONFIRME_MS);
      etat = { ...etat, aides: n.aides, Photo: n.Photo, Logo: n.Logo }; return;
    }
  }
  clearTimeout(videEnAttente); videEnAttente = 0; videPropose = null;   // des points (ou un autre compte) : le vide proposé tombe
  etat = n;
  // Publié pendant un rendu : les abonnés sont prévenus APRÈS (jamais un setState dans le rendu d'un autre composant).
  setTimeout(() => { for (const f of [...ecouteurs]) { try { f(); } catch (_) {} } }, 0);
}
export const lireRetraitsVitrine = () => etat;
export function abonnerRetraitsVitrine(f) { ecouteurs.add(f); return () => ecouteurs.delete(f); }

// La vitrine est l'écran d'Achats par défaut ; « Tableau détaillé » (son lien en bas) ramène le tableau d'avant, rien n'est
// retiré. Un choix de CET appareil (une préférence d'affichage, pas une donnée).
export const CLE_VUE_ACHATS = 'vrm_achats_vue';
// ⚠️ Seulement dans le design natif (le seul de l'app) : sous l'échafaudage de bancs `vrm_banc_dom_ancien` (src/designV2/reglage.js),
// les bancs qui jugent des règles métier sur le DOM d'avant gardent le tableau et la section « À retirer » d'avant.
// (8 déc., onglets v3 — Julien : « tu appliques exactement ce que j'ai validé ») Au TÉLÉPHONE, Achats est l'écran v3 (la vitrine
// dessinée en tuiles et listes groupées) : son choix « Liste » vit sous une clé À LUI (`vrm_achats_vue_tel`), posé seulement par
// « Action → Liste détaillée » ou « Photos · Liste ». Le choix d'hier (`vrm_achats_vue`, souvent posé à l'ordinateur) ne décide plus
// du téléphone. Une préférence d'affichage, jamais une donnée.
export const CLE_VUE_ACHATS_TEL = 'vrm_achats_vue_tel';
const auTelephone = () => { try { return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(MQ_TELEPHONE).matches; } catch (_) { return false; } };
const cleVue = () => (auTelephone() ? CLE_VUE_ACHATS_TEL : CLE_VUE_ACHATS);
// ⚠️ (13 déc., Julien, captures d'Achats à l'ordinateur : « j'ai honte », « le site est parfait sur iPhone mais sur ordi c'est de la
// merde ») À L'ORDINATEUR, « Liste » n'ouvre PLUS le tableau d'avant (ses six bandes empilées au-dessus du tableau) : elle range les
// MÊMES cases (En cours, Finalisés, Annulés, Retours) en rangées de tableau, dans l'écran d'Achats (src/natif/ecrans/AchatsV3.jsx,
// `CLE_RANGEES_ACHATS`). Le choix d'hier (`vrm_achats_vue` = 'tableau', posé par l'ancienne capsule) devient « Liste » UNE fois
// (`vrm_achats_vue_v2`) ; le tableau d'avant reste joignable (bancs qui jugent ses règles : ils posent les deux clés).
const MARQUE_V2 = 'vrm_achats_vue_v2';
function convertirChoixOrdi() {
  try {
    if (auTelephone() || localStorage.getItem(MARQUE_V2)) return;
    localStorage.setItem(MARQUE_V2, '1');
    if (localStorage.getItem(CLE_VUE_ACHATS) === 'tableau') localStorage.removeItem(CLE_VUE_ACHATS);
  } catch (_) { /* rien */ }
}
// ⚠️⚠️ (20 déc., Julien : « il y a photo et liste, c'est un peu la même chose… laisse en liste tout le temps, mais pas de photo »)
// PLUS DE « Photos · Liste » : à l'ordinateur, les cases d'Achats sont TOUJOURS en rangées de tableau (Article · Transporteur ·
// Point relais · Statut · Commandé le), pour chaque site, Kops compris ; au téléphone, toujours les rangées. Le choix gardé
// (`vrm_achats_rangees`) n'est plus lu ni écrit : il est effacé (`vueAchatsVitrine`), l'écran n'a plus que la liste.
const CLE_RANGEES_ACHATS = 'vrm_achats_rangees';
const oublierRangees = () => { try { localStorage.removeItem(CLE_RANGEES_ACHATS); } catch (_) { /* rien */ } };
// ⚠️ (19 déc., refonte d'Achats — Julien, sur son iPhone : « trop brouillon… catastrophique ») AU TÉLÉPHONE, le choix « tableau »
// gardé d'avant (rangée de sites, comptes, fraîcheur, recherche, « Choisir une action », Compte, Trier, Filtres, onglets soulignés :
// sept bandes avant le premier achat) est remis UNE fois à la vitrine (une rangée de statuts, UN bouton « Filtres »). Une
// préférence d'affichage, aucune donnée ; le tableau reste joignable s'il le choisit de nouveau (« Liste » du ⋯).
const MARQUE_TEL_V3 = 'vrm_achats_vue_tel_v3';
// (20 déc., plus de « Photos · Liste ») Le « Liste » du ⋯ (le tableau d'avant) et le segmenté « Photos · Liste » qui en ramenait sont
// retirés : un choix « tableau » posé au téléphone depuis le 19 déc. est remis UNE fois à la vitrine (sinon plus aucun chemin de
// retour). Les bancs qui jugent les règles du tableau d'avant posent aussi `vrm_achats_vue_tel_v4`.
const MARQUE_TEL_V4 = 'vrm_achats_vue_tel_v4';
function convertirChoixTel() {
  try {
    if (!auTelephone()) return;
    if (!localStorage.getItem(MARQUE_TEL_V3)) {
      localStorage.setItem(MARQUE_TEL_V3, '1');
      if (localStorage.getItem(CLE_VUE_ACHATS_TEL) === 'tableau') localStorage.removeItem(CLE_VUE_ACHATS_TEL);
    }
    if (!localStorage.getItem(MARQUE_TEL_V4)) {
      localStorage.setItem(MARQUE_TEL_V4, '1');
      if (localStorage.getItem(CLE_VUE_ACHATS_TEL) === 'tableau') localStorage.removeItem(CLE_VUE_ACHATS_TEL);
    }
  } catch (_) { /* rien */ }
}
export const vueAchatsVitrine = () => { if (!designV2Actif()) return false; convertirChoixOrdi(); convertirChoixTel(); oublierRangees(); try { return localStorage.getItem(cleVue()) !== 'tableau'; } catch (_) { return true; } };
export function poserVueAchats(v) {
  try { if (v === 'tableau') localStorage.setItem(cleVue(), 'tableau'); else localStorage.removeItem(cleVue()); } catch (_) {}
  try { window.dispatchEvent(new Event('vrm:achats-vue')); } catch (_) {}
}

// (4 déc. soir, A2) Le choix de vue, suivi : vrai ⇒ la vitrine est l'écran d'Achats (les listes des autres sites publient leurs
// tuiles dans la grille et ne montrent plus leur propre liste — src/achats/tuilesAchatsSites.js).
export function useVueAchatsVitrine() {
  const [v, setV] = useState(vueAchatsVitrine);
  useEffect(() => { const f = () => setV(vueAchatsVitrine()); window.addEventListener('vrm:achats-vue', f); return () => window.removeEventListener('vrm:achats-vue', f); }, []);
  return v;
}

// (8 déc., onglets v3 — « rien ne bouge au chargement ») Les colis à retirer sont-ils publiés (lus) ? L'écran Achats ne pose ses blocs
// d'APRÈS la liste (sources, pour acheter, reçus) qu'une fois la liste posée : avant, la liste arrivait et les poussait (layout-shift).
export function useRetraitsVitrineLus() {
  const [lus, setLus] = useState(() => !!(etat && etat.lu));
  useEffect(() => { const f = () => setLus(!!(etat && etat.lu)); f(); return abonnerRetraitsVitrine(f); }, []);
  return lus;
}

// (8 déc.) La vitrine POSÉE (sa section rendue) : les blocs d'après la liste attendent ce signal (sinon ils arrivent avant la liste
// et la liste les pousse). Posé par src/natif/ecrans/AchatsVitrine.jsx au montage, retiré au démontage.
const ecouteursMontee = new Set();
let montee = false;
export function poserVitrineMontee(v) { if (montee === !!v) return; montee = !!v; setTimeout(() => { for (const f of [...ecouteursMontee]) { try { f(); } catch (_) {} } }, 0); }
// (31 déc., banc onglets-v3 V1 à 1512) La vitrine RENDUE une première fois : son morceau est arrivé, ses étapes et sa barre sont là. Avant, les
// achats lus mais ce morceau encore en route, la carte du mois et le tableau se peignaient seuls, puis descendaient de 63 px. Vrai pour toute
// la visite : au retour sur Achats, le morceau est déjà là, rien n'attend.
const ecouteursRendue = new Set();
let rendue = false;
export function noterVitrineRendue() { if (rendue) return; rendue = true; setTimeout(() => { for (const f of [...ecouteursRendue]) { try { f(); } catch (_) {} } }, 0); }
export function useVitrineRendue() {
  const [r, setR] = useState(rendue);
  useEffect(() => { const f = () => setR(rendue); f(); ecouteursRendue.add(f); return () => { ecouteursRendue.delete(f); }; }, []);
  return r;
}
export function useVitrineMontee() {
  const [m, setM] = useState(montee);
  useEffect(() => { const f = () => setM(montee); f(); ecouteursMontee.add(f); return () => { ecouteursMontee.delete(f); }; }, []);
  return m;
}
