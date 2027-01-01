// ── OÙ MÈNE UNE NOTIFICATION (31 octobre, Julien : « quand on reçoit une
// notification, ça doit nous amener précisément à l'endroit où ça doit nous
// amener ») ────────────────────────────────────────────────────────────────
// Une notification porte une adresse `/?tab=…` (le serveur la pose, voir
// `api/_lib/lien-notif.js`). L'onglet, le filtre de site (`site`) et la section
// (`section`) existaient déjà ; ce module ajoute la CIBLE : l'élément précis de
// l'écran à mettre en évidence (ou à ouvrir).
//
//   cible=conv     conv=<id conversation> compte=<uid>   Messages · la conversation ouverte
//   cible=offres                                        Messages · le filtre « Offres »
//   cible=vente    tx=<transaction>                     Ventes · la vente ouverte
//   cible=colis    tx=<transaction>                     Colis · la carte du colis à poster
//   cible=retrait  tx=<transaction> suivi=<n° de suivi> Colis · « À retirer » · la carte
//   cible=colonne  colonne=prets|attente|retirer|partis Colis · la colonne
//   cible=achat    tx=<transaction>                     Achats · la ligne de l'achat
//   cible=retour   tx=<transaction>                     Achats · la carte du bordereau de retour (15 nov.)
//   cible=urssaf                                        Comptabilité · « Ta déclaration URSSAF »
//   cible=bilanmois mois=<AAAA-MM>                      Comptabilité · « Bilan du mois » de CE mois
//                  (13 nov., lot 53 : le bouton de l'e-mail du bilan mensuel)
//   cible=doublon  num=<N°> plat=ebay|leboncoin         l'écran où se règle la double vente
//
// ⚠️ IDENTITÉS SEULEMENT (§5) : un n° de transaction, de suivi, de conversation,
// un N° (`cleNum` côté écran). Jamais un titre : « mieux vaut un blanc qu'un
// faux » — une cible absente rend l'écran nu, avec une ligne qui le dit.
// Aucune donnée sensible dans l'adresse (pas de pseudo, pas de montant).
//
// Ce module ne porte que la RÈGLE, sans React ni DOM : quels sélecteurs
// essayer, dans quel ordre, et la phrase quand rien ne répond. L'app (`CibleNotif`)
// et les bancs la lisent.
//
// (5 nov., Julien : « cliquer une notification amène directement sur ce qui est
// arrivé, mis en évidence, pour TOUTES les notifications de VRM ») UN SEUL
// CROCHET DANS L'ÉCRAN : l'attribut `data-cible`, une liste de jetons
// « type:identité » séparés par des espaces, posé par `attrCible(...)` sur
// chaque élément qu'une notification peut viser (une ligne de vente, la carte
// d'un colis, une conversation…). `selecteursCible` cherche D'ABORD ce jeton
// (`[data-cible~="vente:7001"]`) ; les anciens attributs restent un repli.
//
//   cible=offre    conv=<id> compte=<uid>               Messages · la conversation ouverte, l'offre en évidence
//   cible=vcvente  vc=<productId Vestiaire>              Ventes · Vestiaire · la vente
//   cible=lbcvente tx=<n° de transaction Leboncoin>       Ventes · Leboncoin · la carte du colis (16 nov., douchette)
//   cible=case     meuble=<id du meuble> i=<n° de case>  Stock · LA case (sélectionnée, défilée,
//                  éclairée) — « Ranger » (une vente, une fiche, « Où ranger à l'arrivée ») et
//                  « Voir au stock » (6 nov., vague 3). Identité = la PLACE (meuble + case), jamais
//                  le titre ; une case vide se vise aussi (là où ranger).

import { motsVendeur } from './profilVendeur.js';
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const COLONNES = ['prets', 'attente', 'retirer', 'partis'];
const TYPES = ['conv', 'offre', 'offres', 'vente', 'vcvente', 'lbcvente', 'colis', 'retrait', 'colonne', 'achat', 'retour', 'urssaf', 'doublon', 'case', 'bilanmois', 'ailleurs', 'seuils'];   // (15 nov., lot argent-plus) + « seuils » : l'alerte d'un seuil de l'année
const MOIS = /^\d{4}-(0[1-9]|1[0-2])$/;
// (13 nov., lot 53) Le mois demandé par l'e-mail du bilan mensuel : la carte « Bilan du
// mois » (Compta) le lit à son montage pour montrer CE mois (s'il est l'un des deux qu'elle sait).
export const DEMANDE_BILAN_MOIS = { ym: null, at: 0 };
const propre = (v) => { const s = String(v == null ? '' : v).trim(); return ID.test(s) ? s : ''; };
// Échappe une valeur d'attribut CSS (les identités sont déjà filtrées par `ID`).
const q = (s) => String(s).replace(/["\\]/g, '\\$&');
// La clé d'un N° — la même que `cleNum` (App.jsx, api/_lib/numerotation.js) :
// « 007 » = « 7 », « b125 » = « B125 ». `audit-flux-divers.cjs` les compare.
export const cleNumCible = (v) => {
  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, '');
  if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1');
  return s;
};

// La cible lue dans l'adresse ; `null` si rien de reconnu (l'écran s'ouvre nu).
export function lireCible(params) {
  const g = (k) => { try { return params && typeof params.get === 'function' ? params.get(k) : (params ? params[k] : null); } catch (_) { return null; } };
  const type = String(g('cible') || '');
  if (!TYPES.includes(type)) return null;
  const c = { type, tx: propre(g('tx')), suivi: propre(g('suivi')), conv: propre(g('conv')), compte: propre(g('compte')), num: propre(g('num')), vc: propre(g('vc')), colonne: COLONNES.includes(g('colonne')) ? g('colonne') : '', plat: ['ebay', 'leboncoin'].includes(g('plat')) ? g('plat') : '' };
  if (type === 'bilanmois') { const m = String(g('mois') == null ? '' : g('mois')).trim(); c.mois = MOIS.test(m) ? m : ''; }
  if (type === 'case') { c.meuble = propre(g('meuble')); const i = String(g('i') == null ? '' : g('i')).trim(); c.i = /^\d{1,4}$/.test(i) ? String(Number(i)) : ''; if (!c.meuble || !c.i) return null; }
  if ((type === 'conv' || type === 'offre') && !c.conv) return null;
  if (type === 'vcvente' && !c.vc) return null;
  if ((type === 'vente' || type === 'colis' || type === 'achat' || type === 'retour' || type === 'lbcvente') && !c.tx) return null;
  // (17 nov., lot scan-instantane) `fiche` : la fiche que le scanner a DÉJÀ ouverte pour cette vente (sa clé,
  // src/ScannerRetrouver.jsx). La ligne n'est alors pas « touchée » (aucun clic simulé) : la fiche ouverte devient
  // celle de la ligne trouvée. Une clé d'une autre forme est ignorée.
  if (type === 'vente') { const f = String(g('fiche') == null ? '' : g('fiche')).trim(); if (/^vente:vinted:scan-\d{1,20}$/.test(f) && f === `vente:vinted:scan-${c.tx}`) { c.fiche = f; c.depuisFiche = true; } }
  if (type === 'retrait' && !c.tx && !c.suivi) return null;
  if (type === 'colonne' && !c.colonne) return null;
  return c;
}

// ── LE CROCHET `data-cible` ────────────────────────────────────────────────
// `attrCible(['vente', tx], ['colis', tx])` ⇒ « vente:7001 colis:7001 » — la
// valeur de l'attribut `data-cible` d'un élément. Une identité absente ou mal
// formée n'écrit PAS de jeton (jamais « vente: » vide qui répondrait à tout) ;
// rien du tout ⇒ `undefined` (React n'écrit pas l'attribut).
// Un N° passe par `cleNumCible` (« 007 » = « 7 »).
export function attrCible(...paires) {
  const out = [];
  for (const p of paires) {
    if (!Array.isArray(p) || !p.length) continue;
    const [type, ...ids] = p;
    if (!TYPES.includes(type)) continue;
    if (!ids.length) { out.push(type); continue; }
    const morceaux = ids.map((v, i) => (type === 'doublon' && i === ids.length - 1 && ids.length === 2 ? propre(cleNumCible(v)) : propre(v)));
    if (morceaux.some((m) => !m)) continue;
    out.push([type, ...morceaux].join(':'));
  }
  const u = [...new Set(out)];
  return u.length ? u.join(' ') : undefined;
}
// (31 déc., v19) LE CROCHET D'UNE RANGÉE DE VENTES (la liste du téléphone, le tableau de l'ordinateur, « Toutes »). Ces rangées, refaites en
// novembre, n'en portaient AUCUN : « Vendu ! » et « bordereau reçu » ouvraient Ventes et disaient la vente absente, alors qu'elle était à
// l'écran. `r` : { site, tx | id | cle } — identités seulement ; `cle` « v:7001 » / « vinted:7001 » porte le n° de transaction Vinted.
export function cibleRangVente(r) {
  if (!r) return undefined;
  const site = r.site || 'vinted', id = String(r.tx || r.id || (r.preuve && r.preuve.tx) || (/^(?:v|vinted):(\d{1,20})$/.exec(String(r.cle || '')) || [])[1] || '');
  if (site === 'vinted') return /^\d{1,20}$/.test(id) ? attrCible(['vente', id], ['colis', id]) : undefined;
  return site === 'leboncoin' ? attrCible(['lbcvente', id]) : site === 'vestiaire' ? attrCible(['vcvente', id]) : undefined;
}
// Les jetons qu'une cible cherche, du plus précis au moins précis.
export function jetonsCible(c) {
  if (!c) return [];
  switch (c.type) {
    case 'conv': case 'offre': return [c.compte ? `conv:${c.compte}:${c.conv}` : null, `conv:${c.conv}`].filter(Boolean);
    case 'offres': return ['offres'];
    case 'vente': return [`vente:${c.tx}`];
    case 'vcvente': return [`vcvente:${c.vc}`];
    // (16 nov.) Une vente Leboncoin : SA carte dans Ventes · Leboncoin, par SON n° de transaction (la douchette).
    case 'lbcvente': return [`lbcvente:${c.tx}`];
    case 'colis': return [`colis:${c.tx}`];
    case 'retrait': return [c.tx ? `retrait:tx:${c.tx}` : null, c.suivi ? `retrait:suivi:${c.suivi}` : null].filter(Boolean);
    case 'colonne': return [`colonne:${c.colonne}`];
    case 'achat': return [`achat:${c.tx}`];
    // (15 nov.) La carte d'un bordereau de retour d'achat (src/RetoursLitiges.jsx), par SON n°.
    case 'retour': return [`retour:${c.tx}`];
    case 'urssaf': return ['urssaf'];
    case 'seuils': return ['seuils'];
    case 'bilanmois': return c.mois ? [`bilanmois:${c.mois}`] : ['bilanmois'];
    case 'doublon': { const n = c.num ? cleNumCible(c.num) : ''; return n ? [`doublon:${c.plat || 'ebay'}:${n}`] : [`doublon:${c.plat || 'ebay'}`]; }
    case 'case': return c.meuble && c.i ? [`case:${c.meuble}:${c.i}`] : [];
    // (15 nov., retrait-ailleurs) « À retirer ailleurs » de Ma journée : la paire (son N°), sinon le bloc.
    case 'ailleurs': { const n = c.num ? cleNumCible(c.num) : ''; return n ? [`ailleurs:${n}`] : []; }
    case 'annonce': return c.id ? [`annonce:${c.id}`] : [];
    default: return [];
  }
}
const parJeton = (c) => jetonsCible(c).map((j) => `[data-cible~="${q(j)}"]`);

// Les sélecteurs à essayer, du plus précis au moins précis — chacun une
// IDENTITÉ. `ouvrir` : le sélecteur (dans l'élément trouvé, ou l'élément lui-
// même) à toucher pour l'ouvrir ; `deplier` : ce qu'il faut déplier d'abord si
// l'élément est replié derrière « Voir les N autres ».
// `puis` : une fois l'élément ouvert, ce qu'il faut AUSSI mettre en évidence
// (l'offre dans la conversation ouverte).
export function selecteursCible(c) {
  if (!c) return { essais: [], ouvrir: null, deplier: [], puis: null };
  const r = selecteursAnciens(c);
  // (6 nov., recherche) `appuyer` : le bouton À TOUCHER une fois l'élément ouvert —
  // un colis trouvé par SON code de retrait passe « En grand » (le code et le QR).
  const appuyer = c.type === 'retrait' && c.grand ? '[data-colis-plein-ecran]' : null;
  return { puis: null, ...r, appuyer, essais: [...new Set([...parJeton(c), ...r.essais])] };
}
const OUVRE_VENTE = '.vrm-ledger-sale-toggle, .n-v3-ligne-corps, .n-rangee-corps, [data-tt-ouvrir]';
function selecteursAnciens(c) {
  switch (c.type) {
    case 'conv': return {
      essais: [c.compte ? `.vrm-inbox-row[data-conv="${q(c.conv)}"][data-conv-compte="${q(c.compte)}"]` : null, `.vrm-inbox-row[data-conv="${q(c.conv)}"]`].filter(Boolean),
      ouvrir: '', deplier: [] };
    // (5 nov.) Une offre : SA conversation ouverte, puis la carte de l'offre (dans le fil).
    case 'offre': return {
      essais: [c.compte ? `.vrm-inbox-row[data-conv="${q(c.conv)}"][data-conv-compte="${q(c.compte)}"]` : null, `.vrm-inbox-row[data-conv="${q(c.conv)}"]`].filter(Boolean),
      ouvrir: '', deplier: [], puis: '[data-cible~="offre"]' };
    case 'vcvente': return { essais: [`.vrm-sale-row[data-vc-vente="${q(c.vc)}"]`], ouvrir: '.vrm-ledger-sale-toggle', deplier: [] };
    case 'lbcvente': return { essais: [`[data-lbc-vente="${q(c.tx)}"]`], ouvrir: null, deplier: [] };
    case 'offres': return { essais: ['[data-offres-au-mini]'], ouvrir: '', deplier: [] };
    // (31 déc., v19) `ouvrir` : le corps de la rangée d'aujourd'hui aussi. `cases` : les cases de l'écran à montrer l'une après l'autre,
    // une fois sa `liste` lue, si la cible n'est pas dans celle qui s'ouvre (une vente partie ou annulée n'est pas dans « À expédier »).
    case 'vente': return { essais: [`.vrm-sale-row[data-tx="${q(c.tx)}"]`], ouvrir: OUVRE_VENTE, deplier: [],
      cases: ['[data-vq-toutes]'], liste: '[data-vn-rang], [data-vn-route], [data-vt-rang], .vrm-main [data-tt-ligne]', ouverte: '[data-vn-detail]:not([data-vn-detail=""]), [data-toutes-fiche-vente]' };
    case 'colis': return {
      // (2 nov.) Colis → « À envoyer » : la carte détaillée porte l'identité.
      essais: [`[data-colis-ident="v:${q(c.tx)}"]`, `[data-bord-card][data-tx-colis="${q(c.tx)}"]`],
      ouvrir: null, deplier: ['[data-cc-colonne="prets"] [data-cc-plus]', '[data-cc-colonne="attente"] [data-cc-plus]'] };
    case 'retrait': return {
      essais: [c.tx ? `[data-cc-carte="r:v:${q(c.tx)}"]` : null, c.tx ? `[data-cc-carte="r:c:${q(c.tx)}"]` : null, c.suivi ? `[data-cc-carte="r:e:${q(c.suivi)}"]` : null].filter(Boolean),
      // (5 nov., Julien : « la notification doit ouvrir directement le colis, mis en
      // évidence, AVEC SON CODE ») La ligne s'ouvre (le code est dans son détail).
      // Une ville choisie qui cache le point ⇒ « Toutes » ; « À vérifier » replié
      // s'ouvre tout seul (tout `<details>` qui contient la cible, `CibleNotif`).
      ouvrir: '.vrm-rpf-ouvrir', deplier: ['[data-retirer-villes] [data-ville=""][aria-pressed="false"]'] };
    // (2 nov.) Plus de colonnes : le groupe de la liste (« Prêts à imprimer », « En
    // attente du bordereau »), « À retirer », ou « Partis » (replié).
    // (5 nov.) « Prêts » / « En attente » : la liste « À envoyer » (`data-cible`
    // posé sur elle) — l'ancien intertitre `data-groupe` n'existe plus depuis le 2 nov.
    case 'colonne': return { essais: [`[data-cc-colonne="${q(c.colonne)}"]`, ...(c.colonne === 'prets' || c.colonne === 'attente' ? ['[data-vn-liste="envoyer"]'] : [])], ouvrir: null, deplier: [] };
    // (31 déc., v19) Achats d'aujourd'hui : la carte à retirer (`retrait:tx`), la carte d'un colis en route ou livré (`data-av-tuile`), par SON n°.
    case 'achat': return { essais: [`.vrm-buy-row[data-achat-tx="${q(c.tx)}"]`, `[data-cible~="retrait:tx:${q(c.tx)}"]`, `[data-av-rangee-tx="${q(c.tx)}"]`, `[data-av-tuile$=":${q(c.tx)}"]`, `[data-av-tuile="${q(c.tx)}"]`], ouvrir: null, deplier: [],
      cases: ['[data-av-pastille="route"]', '[data-av-pastille="confirmer"]', '[data-av-pastille="termines"]'], liste: '[data-av-rangee], [data-av-tuile], [data-cc-carte]' };
    case 'urssaf': return { essais: ['[data-compta-urssaf]', '#compta-urssaf'], ouvrir: null, deplier: [] };
    case 'seuils': return { essais: ['[data-alertes-seuils]', '[data-dac7]'], ouvrir: null, deplier: [] };
    case 'bilanmois': return { essais: c.mois ? [`.vrm-bilan-mois[data-bilan-mois="${q(c.mois)}"]`] : ['.vrm-bilan-mois'], ouvrir: null, deplier: [] };
    // ⚠️ (1er nov., audit A5) Avec un N°, SEULE la ligne de ce N° répond —
    // jamais un repli sur « la première ligne » : la notification parlait du
    // N°40 et l'écran surlignait le N°12. Le N° de la notification est une
    // `cleNum` (`api/_lib/double-vente.js`) ; la ligne Leboncoin porte la clé de
    // chacun de ses N° (`data-lbc-retirer-num`, liste séparée par des espaces,
    // un lot « 12+15 » répond à 12 ET à 15), la ligne eBay son N° (déjà une clé).
    // Ligne absente ⇒ l'écran reste, une phrase le dit (`phraseAbsente`). Sans
    // N° (aucune identité), on montre le BLOC où se règle la double vente.
    case 'doublon': {
      const n = c.num ? cleNumCible(c.num) : '';
      return {
        essais: c.plat === 'leboncoin'
          ? (n ? [`[data-lbc-retirer-num~="${q(n)}"]`] : ['[data-lbc-retirer-bloc]'])
          : (n ? [`[data-ebay-doublon="${q(n)}"]`, `[data-ebay-doublon-ailleurs="${q(n)}"]`] : ['[data-ebay-a-retirer]', '[data-ebay-a-retirer-ailleurs]']),
        ouvrir: null, deplier: [] };
    }
    // (15 nov., retrait-ailleurs) La paire dans « À retirer ailleurs » (par SON N°, jamais une autre) ;
    // sans N° : le bloc. Paire absente ⇒ la phrase le dit (déjà retirée, ou pas encore relue).
    case 'ailleurs': { const n = c.num ? cleNumCible(c.num) : ''; return { essais: n ? [`[data-retirer-ailleurs-liste] [data-ra-numero="${q(n)}"]`] : ['[data-retirer-ailleurs-liste]'], ouvrir: null, deplier: [] }; }
    // (6 nov., vague 3) La case du Stock : son repli d'ancien attribut est `data-case-ici`.
    case 'case': return { essais: c.meuble && c.i ? [`[data-case-ici="${q(c.meuble)}:${q(c.i)}"]`] : [], ouvrir: null, deplier: [] };
    // (6 nov., recherche) Une annonce sans N° : SA carte dans Annonces (l'id Vinted de l'annonce).
    case 'annonce': return { essais: c.id ? [`[data-carte-annonce="${q(c.id)}"]`] : [], ouvrir: null, deplier: [] };
    // (15 nov.) La carte d'un bordereau de retour : son ancien attribut.
    case 'retour': return { essais: [`[data-retour-achat="${q(c.tx)}"]`], ouvrir: null, deplier: ['[data-av-pastille="retours"][aria-checked="false"]', '[data-av-pastille="retours"][aria-pressed="false"]', '[data-av-pastille="retours"][aria-selected="false"]'] };   // (27 déc.) l'onglet « Retours » d'Achats
    default: return { essais: [], ouvrir: null, deplier: [] };
  }
}

// La ligne dite quand l'élément n'est plus là (une phrase, le geste s'il y en a un).
export function phraseAbsente(c) {
  switch (c && c.type) {
    case 'conv': return "Cette conversation n'est plus dans la liste : elle a peut-être été retirée, ou l'extension ne l'a pas encore relue.";
    case 'offre': return "Cette offre n'est plus dans tes conversations : elle a peut-être été acceptée, refusée ou retirée, ou l'extension ne l'a pas encore relue.";
    case 'offres': return "Plus aucune offre au-dessus de ton prix mini : elle a déjà été acceptée, refusée ou retirée.";
    case 'vente': return "Cette vente n'est pas dans la liste affichée : regarde les filtres (période, état) ou repasse sur Vinted.";
    // (revue du 5 nov.) La vente est écrite par l'e-mail lui-même : absente, elle est soit hors des 30 montrées, soit pas relue.
    case 'vcvente': return "Cette vente Vestiaire n'est pas dans la liste affichée : elle est peut-être plus ancienne que les 30 montrées, ou la lecture n'est pas encore à jour.";
    // (revue du 5 nov.) La conversation est ouverte, mais son fil ne montre aucune offre en cours.
    // ⚠️ (5 nov., Julien) Une offre VINTED n'expire pas : ne jamais écrire « a expiré » ici.
    case 'offre-fil': return "La conversation est ouverte, mais je n'y vois pas d'offre en cours : elle a peut-être été acceptée, refusée ou retirée, ou le fil n'est pas encore relu.";
    case 'colis': return "Ce colis n'est plus à poster : il est peut-être déjà parti.";
    case 'lbcvente': return "Cette vente Leboncoin n'est pas dans la liste affichée : elle est peut-être déjà postée, ou l'extension ne l'a pas encore relue.";
    case 'retrait': return "Ce colis n'est plus dans « À retirer » : il est peut-être déjà retiré.";
    case 'colonne': return 'Rien dans cette colonne pour l\u2019instant.';
    case 'achat': return "Cet achat n'est pas dans la liste affichée.";
    case 'retour': return "Ce retour n'est pas dans la liste affichée : le bordereau n'est peut-être pas encore relu, ou le retour est fini.";
    case 'urssaf': return 'La carte URSSAF ne s\u2019affiche pas pour ton statut.';
    case 'seuils': return 'Les seuils de l\u2019année se lisent dans Argent, quand l\u2019écran Ventes a calculé ton chiffre d\u2019affaires.';
    case 'bilanmois': return 'Le « Bilan du mois » montre ce mois-ci et le mois dernier : pour un mois plus ancien, « Rapport du mois » le donne en PDF.';
    // Ne promet pas « réglée » : la ligne peut manquer parce que la liste n'est
    // pas encore relue. Le geste est dit.
    case 'doublon': return `${motsVendeur().Ce} n\u2019est plus dans la liste « à retirer » : la double vente est sans doute déjà réglée. Vérifie dans tes annonces de la plateforme si tu as un doute.`;
    case 'ailleurs': return `${motsVendeur().Ce} n\u2019est plus dans « À retirer ailleurs » : elle est sans doute déjà retirée partout — ou la vérification n\u2019est pas encore passée. Regarde dans tes annonces de la plateforme si tu as un doute.`;
    case 'case': return 'Cette case n\u2019est plus sur tes meubles : le meuble a peut-être été modifié ou supprimé.';
    case 'annonce': return "Cette annonce n'est pas dans la liste affichée : regarde le compte et les filtres choisis, ou repasse sur Vinted.";
    default: return '';
  }
}

// Les paramètres d'adresse qui portent une cible : retirés de la barre
// d'adresse une fois lus (un rechargement ne rejoue pas la cible).
export const PARAMS_CIBLE = ['cible', 'tx', 'suivi', 'conv', 'compte', 'num', 'vc', 'colonne', 'plat', 'vue', 'meuble', 'i'];
