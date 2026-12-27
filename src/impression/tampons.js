// ════════════════════════════════════════════════════════════════════════════
//  LES TAMPONS DES BORDEREAUX : UN SEUL RÉGLAGE, TOUTES LES IMPRESSIONS (16 nov.)
//  Julien : « je veux que l'on puisse simplement y modifier tous les tamponnages ;
//  dans un onglet des paramètres, tous les types/formats de bordereaux et où les
//  tamponnages sont placés sur chaque bordereau » — puis « je veux vraiment un
//  visuel avec TOUS les bordereaux, que je peux modifier si jamais le tamponnage
//  n'est pas au bon endroit ».
//
//  Deux tampons sur un bordereau :
//    · le CARTOUCHE (`n`) : « N° 124 », le titre, la taille — ce que la personne
//      qui prépare le colis lit ;
//    · la MENTION (`m`) « Créé par vrm.center » — petite, secondaire.
//
//  CE FICHIER EST PUR (aucun PDF, aucun DOM) : le réglage `vrm_tampons`, sa
//  migration depuis les choix d'avant, ce qui s'applique à UN bordereau (réglage
//  « pour tous » + exception par type + place posée à la main pour sa forme), et la
//  règle qui REPOUSSE une place posée à la main hors des zones interdites (codes,
//  QR, adresse). `src/App.jsx` (`tamponnerBordereau`, `poserBordereau`) l'applique
//  à CHAQUE impression ; l'onglet Paramètres → Tampons des bordereaux l'écrit.
//
//  ⚠️ UN SEUL PROPRIÉTAIRE (§11) : `vrm_tampons` (SYNC_KEYS). Les clés d'avant
//  (`vrm_impression.tamponA4` / `.tamponTh`, `vrm_tampon_positions`) ne sont plus
//  lues QUE par la migration ci-dessous, tant que `vrm_tampons` n'a jamais été
//  écrit : son choix d'avant est repris tel quel (audit-tampons le vérifie).
// ════════════════════════════════════════════════════════════════════════════

export const CLE_TAMPONS = 'vrm_tampons';

// La taille du texte, par tampon : un facteur sur la taille d'origine.
export const TAILLES_TAMPON = Object.freeze({ S: 0.8, M: 1, L: 1.25 });
// Les places rapides du cartouche : « auto » (la règle de toujours : la première
// zone blanche, jamais sur un code ni l'adresse), ou la zone blanche la plus
// proche d'un coin / du haut / du bas.
export const PLACES_N = Object.freeze(['auto', 'hg', 'hd', 'bg', 'bd', 'haut', 'bas']);
// La mention : « qr » = juste AU-DESSUS du QR code, centrée sur son axe (décision
// de Julien du 16 nov. : « comme ça même si on met du scotch on le voit ») ; sinon
// juste dessous ; sans QR, centrée sous l'adresse du destinataire.
export const PLACES_M = Object.freeze(['qr', 'bas', 'hg', 'hd', 'bg', 'bd']);
// La cible d'une place rapide, en fractions de la page (centre de la boîte voulue).
export const CIBLES = Object.freeze({ hg: [0, 0], hd: [1, 0], bg: [0, 1], bd: [1, 1], haut: [0.5, 0], bas: [0.5, 1] });

// Les contenus possibles (cases à cocher).
// (20 déc., lot etiquetage) + `sku` : SA référence écrite dans SON annonce, lue par SA règle (`lireSku`, plus bas) —
// éteinte par défaut : un réglage rangé sans `sku` se relit `false`, rien ne change pour qui ne la coche pas.
export const CONTENUS = Object.freeze(['num', 'titre', 'taille', 'mention', 'sku']);
const C_A4 = Object.freeze({ num: true, titre: true, taille: false, mention: true, sku: false });
const C_TH = Object.freeze({ num: true, titre: false, taille: false, mention: true, sku: false });   // le titre se lirait par le transporteur
// (20 déc., lot etiquetage) LA RÈGLE DE SA RÉFÉRENCE : 'titre' (le dernier nombre du titre), 'description' (le dernier nombre de
// la description) ou 'prefixe' (le code écrit après SON préfixe : « SKU: », « # », « Réf »…). `vu` : la question « Étiquetage »
// posée une fois (à la première impression) — jamais reposée ensuite, le réglage se change dans Réglages.
// (26 déc., bordereau à 9,99 €, l'extension) + 'numero' (SON N° reconnu par `numeroVendeur.js`, donné par l'appelant),
// 'mots_titre' et 'mots_desc' (les `mots` derniers mots du titre / de la description) : le même réglage, l'app et l'extension.
export const REGLES_SKU = Object.freeze(['titre', 'description', 'prefixe', 'numero', 'mots_titre', 'mots_desc']);
export const MOTS_SKU = Object.freeze({ min: 1, max: 8, defaut: 3 });
export const MAX_PREFIXE_SKU = 12;
export const MAX_SKU = 24;
const ETIQ_ORIGINE = Object.freeze({ regle: 'titre', prefixe: '', vu: false, mots: 3 });
export const ORIGINE = Object.freeze({ v: 1, a4: C_A4, th: C_TH, texte: 'M', texteMention: 'M', place: 'auto', placeMention: 'qr', types: Object.freeze({}), formes: Object.freeze({}), etiquetage: ETIQ_ORIGINE });

// LES TYPES DE BORDEREAU (une exception « seulement … » se pose sur l'un d'eux).
// `mise` : la forme du bordereau d'EXEMPLE (src/impression/bordereauExemple.js —
// formes reconstruites, aucune donnée réelle) ; `transporteur` : le nom écrit
// dessus ; `imprime: false` : VRM ne l'imprime pas (eBay fournit son étiquette).
export const FAMILLES = Object.freeze([
  { id: 'mondialrelay', mise: 'a4-notice', transporteur: 'Mondial Relay', service: 'Point Relais · 24R' },
  { id: 'relaiscolis', mise: '10x15-couchee', transporteur: 'Relais Colis', service: 'Relais · R12' },
  { id: 'chronopost', mise: 'a4-colonnes', transporteur: 'Chronopost', service: 'Shop2Shop' },
  { id: 'colissimo', mise: '10x15', transporteur: 'Colissimo', service: 'Point retrait' },
  { id: 'vintedgo', mise: 'a4-notice', transporteur: 'Vinted Go', service: 'Casier · VG12' },
  { id: 'ups', mise: '10x15', transporteur: 'UPS', service: 'Access Point' },
  { id: 'dpd', mise: '10x15', transporteur: 'DPD', service: 'Pickup' },
  { id: 'international', mise: 'a4-2', transporteur: 'Hermes', service: 'International' },
  { id: 'leboncoin', mise: 'a4-notice', transporteur: 'Mondial Relay', service: 'Point Relais · 24R', site: 'leboncoin' },
  { id: 'vestiaire', mise: 'a4-colonnes', transporteur: 'Chronopost', service: 'Shop2Shop', site: 'vestiaire', rotation: 270 },
  { id: 'retour', mise: 'a4-notice', transporteur: 'Mondial Relay', service: 'Retour · 24R', retour: true },
  { id: 'ebay', imprime: false },
]);
export const IDS_FAMILLES = Object.freeze(FAMILLES.map((f) => f.id));
// Les supports : l'A4 telle quelle, 4 par page (les étiquettes isolées comme en
// thermique), et chaque papier thermique (`FORMATS_THERMIQUES` de thermique.js).
export const SUPPORTS = Object.freeze(['a4', 'planche4', '10x15', '10x10', '10x15m', 'dymo4xl', 'ql62']);

const _objT = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const _finiT = (x) => typeof x === 'number' && Number.isFinite(x);
// Un contenu lu : quatre booléens (un champ absent ⇒ `d`).
// (17 nov., lot tampon-qr) Julien : « ne donne pas la possibilité d'enlever créé par vrm ». La mention est TOUJOURS
// posée : une case `mention: false` rangée avant (réglage, exception d'un type, ancien mode « rien ») est relue `true`.
// Sa place suit la règle « juste au-dessus du code » (`placeMention` toujours 'qr', taille M, jamais posée à la main).
const contenuLu = (x, d) => { const o = _objT(x) ? x : {}; const r = {}; for (const k of CONTENUS) r[k] = typeof o[k] === 'boolean' ? o[k] : d[k]; r.mention = true; return r; };
const tailleLue = (x, d) => (x in TAILLES_TAMPON ? x : d);
// La règle de la référence lue (toujours complète) : une règle inconnue ⇒ 'titre' ; le préfixe coupé, sans saut de ligne.
export const etiquetageLu = (x) => {
  const o = _objT(x) ? x : {};
  return { regle: REGLES_SKU.includes(o.regle) ? o.regle : ETIQ_ORIGINE.regle, prefixe: typeof o.prefixe === 'string' ? o.prefixe.replace(/[\r\n\t]+/g, ' ').slice(0, MAX_PREFIXE_SKU) : '', vu: o.vu === true, mots: Number.isInteger(o.mots) && o.mots >= MOTS_SKU.min && o.mots <= MOTS_SKU.max ? o.mots : MOTS_SKU.defaut };
};
// Le mode d'avant (num · num_titre · num_titre_taille · rien) → les cases.
export function contenuDuMode(mode) {
  if (mode === 'rien') return { num: false, titre: false, taille: false, mention: true };
  if (mode === 'num') return { num: true, titre: false, taille: false, mention: true };
  if (mode === 'num_titre') return { num: true, titre: true, taille: false, mention: true };
  if (mode === 'num_titre_taille') return { num: true, titre: true, taille: true, mention: true };
  return null;
}
// Les cases → le mode d'avant (pour la liste courte de Paramètres → Impression), ou null.
export function modeDuContenu(c) {
  if (!c || c.sku) return null;
  if (!c.num && !c.titre && !c.taille) return 'rien';
  if (c.num && !c.titre && !c.taille) return 'num';
  if (c.num && c.titre && !c.taille) return 'num_titre';
  if (c.num && c.titre && c.taille) return 'num_titre_taille';
  return null;
}
// Une place posée à la main : le cartouche { vx, vy, vw, v } (fractions de la page
// AFFICHÉE, coin haut-gauche et largeur ; `v` la variante), la mention { vx, vy, vw }.
export const placeValide = (p) => _objT(p) && [p.vx, p.vy, p.vw].every(_finiT) && p.vw > 0 && p.vw <= 1.0001 && p.vx > -0.0001 && p.vy > -0.0001 && p.vx < 1 && p.vy < 1;
// (2 déc., lot bordereau-format) 10 et 11 : les variantes LISIBLES de l'imprimante classique (le N° à 12 mm, App.jsx
// `CARTOUCHES_LISIBLES`) — gardées telles quelles, sinon un tampon déplacé « pour tous » retomberait au petit cartouche.
const VARIANTES_GARDEES = [0, 1, 2, 10, 11];
const placeLue = (p) => (placeValide(p) ? { vx: +p.vx.toFixed(5), vy: +p.vy.toFixed(5), vw: +p.vw.toFixed(5), v: VARIANTES_GARDEES.includes(p.v | 0) ? p.v | 0 : 0 } : null);

// LE réglage lu, toujours complet et valide. `brut` : `vrm_tampons` ; tant qu'il
// n'a jamais été écrit (null), la MIGRATION reprend ses choix d'avant tels quels :
// `impression` (`vrm_impression` brut : tamponA4, tamponTh) et `positions`
// (`vrm_tampon_positions` : { [forme]: { vx, vy, vw, v } }).
export function reglageTampons(brut, { impression = null, positions = null } = {}) {
  if (!_objT(brut)) {
    const imp = _objT(impression) ? impression : {};
    const formes = {};
    if (_objT(positions)) for (const [cle, p] of Object.entries(positions)) {
      const n = placeLue(p); if (!n) continue;
      formes[cle] = { n };
      // La page Vestiaire (Chronopost tourné) a désormais son type : sa place gardée la suit.
      if (/^chronopost·.*·r\d+/.test(cle)) { const cv = cle.replace(/^chronopost/, 'vestiaire'); if (!formes[cv]) formes[cv] = { n }; }
    }
    return {
      ...ORIGINE,
      a4: contenuDuMode(imp.tamponA4) || { ...C_A4 },
      th: contenuDuMode(imp.tamponTh) || { ...C_TH },
      types: {}, formes, etiquetage: { ...ETIQ_ORIGINE }, migre: true,
    };
  }
  const types = {};
  if (_objT(brut.types)) for (const [id, e] of Object.entries(brut.types)) {
    if (!IDS_FAMILLES.includes(id) || !_objT(e)) continue;
    const x = {};
    if (_objT(e.contenu)) x.contenu = contenuLu(e.contenu, C_A4);
    if (e.texte in TAILLES_TAMPON) x.texte = e.texte;
    if (PLACES_N.includes(e.place)) x.place = e.place;
    if (Object.keys(x).length) types[id] = x;
  }
  const formes = {};
  if (_objT(brut.formes)) for (const [cle, f] of Object.entries(brut.formes)) {
    if (!_objT(f) || typeof cle !== 'string' || cle.length > 120) continue;
    const n = placeLue(f.n);   // la mention n'a pas de place à la main (elle suit le code)
    if (n) formes[cle] = { n };
  }
  return {
    v: 1,
    a4: contenuLu(brut.a4, C_A4), th: contenuLu(brut.th, C_TH),
    texte: tailleLue(brut.texte, 'M'), texteMention: 'M',
    place: PLACES_N.includes(brut.place) ? brut.place : 'auto',
    placeMention: 'qr',
    types, formes, etiquetage: etiquetageLu(brut.etiquetage), migre: false,
  };
}
// Ce qu'on écrit (sans le drapeau de lecture).
export const aEcrire = (r) => { const { migre, ...x } = r; return x; };
// Un réglage déjà lu, ou brut, ou absent ⇒ le réglage lu (la migration ne vaut que pour la lecture du stockage).
const _normT = (reg) => reglageTampons(_objT(reg) ? aEcrire(reg) : reg);

// LE TYPE D'UN BORDEREAU, pour le réglage : un retour est un retour ; un bordereau
// Leboncoin ou Vestiaire suit sa plateforme ; un bordereau Vinted, son transporteur
// (`typeBordereau` de l'app, lu sur la page — jamais deviné ailleurs).
export function familleDe({ retour = false, site = '', type = '' } = {}) {
  if (retour) return 'retour';
  const s = String(site || '').toLowerCase();
  if (s === 'leboncoin' || s === 'vestiaire') return s;
  const t = String(type || '');
  return IDS_FAMILLES.includes(t) ? t : 'autre';
}

// CE QUI S'APPLIQUE À UN BORDEREAU : le réglage « pour tous » (contenu de l'A4 ou
// du thermique), remplacé par l'exception de SON type quand il y en a une.
// `sources` dit d'où vient chaque choix (l'onglet l'affiche).
export function resoudreTampon(reg, { famille = 'autre', thermique = false } = {}) {
  const r = reg && reg.v === 1 && 'migre' in reg ? reg : _normT(reg);
  const ex = (r.types && r.types[famille]) || {};
  const contenu = { ...(ex.contenu ? ex.contenu : (thermique ? r.th : r.a4)), mention: true };
  const texte = ex.texte || r.texte, texteMention = 'M';
  return {
    famille, contenu,
    texte, k: TAILLES_TAMPON[texte] || 1,
    texteMention, kMention: TAILLES_TAMPON[texteMention] || 1,
    place: ex.place || r.place, placeMention: 'qr',
    sources: { contenu: ex.contenu ? 'type' : 'tous', texte: ex.texte ? 'type' : 'tous', texteMention: 'tous', place: ex.place ? 'type' : 'tous', placeMention: 'tous' },
  };
}
// Les places posées à la main pour une FORME (type · format · sens [· tourné] [· thermique]).
export const placesDeForme = (reg, cle) => { const f = reg && reg.formes && reg.formes[cle]; return { n: f && f.n ? f.n : null, m: null }; };

// Ce que le cartouche écrit, d'après les cases. `taille` : lue sur la vente (jamais
// devinée) ; pas répétée si le titre la porte déjà.
// (5 déc., remplacé le 13 déc. — voir plus bas) SANS N° PROUVÉ, le cartouche n'écrivait JAMAIS le titre seul — un titre seul se lit comme une paire reconnue par son
// titre. Il écrit l'ÉTAT (`sansNum` : « Attente Vinted » pour une vente Vinted, « Sans N° » ailleurs), donné par l'appelant ;
// sans `sansNum`, rien du titre non plus. Le titre ne paraît qu'À CÔTÉ d'un N° (et seulement si sa case est cochée).
// (20 déc., lot etiquetage) `sku` : la lecture de SA référence pour CE bordereau (`etiquetageDe`, plus bas) — écrite EN TÊTE
// de la ligne sous le N° (« A123 · Veste en jean »), jamais à la place du N° de VRM : ce n'est pas un N° de rangement.
// Case cochée mais rien lu ⇒ rien d'écrit pour elle, et `skuManque` (l'aperçu dit « Référence pas trouvée »).
export function texteDuCartouche(c, { numero = '', titre = '', taille = '', sansNum = '', sku = null } = {}) {
  const r = texteDuCartoucheSansSku(c, { numero, titre, taille, sansNum });
  if (!(c && c.sku)) return r;
  const lu = sku && sku.etat === 'lu' && typeof sku.sku === 'string' && sku.sku ? sku.sku : '';
  // (20 déc.) Case N° éteinte et référence lue ⇒ la référence prend la GRANDE ligne (`grand`, écrite telle quelle, jamais « N° … »),
  // le titre reste dessous ; une grande ligne vide ne s'imprime pas. Avec le N° : la référence en tête de la petite ligne.
  const enGrand = !!lu && !r.numero && !r.sansNum;
  const out = enGrand ? { ...r, grand: lu } : { ...r, titre: [lu, r.titre].filter(Boolean).join(' · ') };
  if (lu) out.sku = lu; else out.skuManque = (sku && sku.raison) || 'pasTrouve';
  return out;
}
function texteDuCartoucheSansSku(c, { numero = '', titre = '', taille = '', sansNum = '' } = {}) {
  const n = String(numero == null ? '' : numero).trim(), t = String(titre == null ? '' : titre).trim(), tl = String(taille == null ? '' : taille).trim();
  const cc = c || C_A4;
  // ⚠️ (13 déc., Julien : « quand VRM n'a pas encore de numéro pour le bordereau, tu mets simplement le titre et le numéro
  // point d'interrogation ») REMPLACE le 5 déc. : sans N° prouvé, le cartouche écrit « N° ? » (le manque se voit sur le colis,
  // jamais un N° deviné) et le TITRE dessous (cases du réglage). L'état `sansNum` n'est plus imprimé ; `sansNum: true` reste dit.
  const sansN = !n;
  const tt = cc.titre ? t : '';
  let titreOut = tt;
  if (cc.taille && tl) {
    const tn = tl.replace(/[^\d.,]/g, '');
    const dejaLa = !!tt && !!tn && new RegExp(`(^|[^\\d])${tn.replace(/[.,]/g, '[.,]')}([^\\d]|$)`).test(tt);
    if (!dejaLa) titreOut = tt ? `${tt} · T ${tl}` : `T ${tl}`;
  }
  // (14 déc., numeros-partout — intégration) L'appelant donne l'étiquette « <titre coupé> · N° ? » (`etiquetteSansNum`, plus bas) :
  // c'est ELLE qui s'écrit, en entier (le « N° ? » jamais coupé). Sans étiquette, la règle du 13 déc. : « ? » à la place du N° et le titre.
  const etiquetteSans = sansN && cc.num ? String(sansNum == null ? '' : sansNum).trim() : '';
  if (etiquetteSans) return { numero: '', titre: etiquetteSans, sansNum: true };
  if (sansN) return { numero: cc.num ? '?' : '', titre: titreOut, sansNum: true };
  return { numero: cc.num ? n : '', titre: titreOut };
}

// (14 déc., Julien : « attente Vinted ça veut rien dire […] je veux que ce soit le titre de l'annonce Vinted qui soit marqué avec
// un numéro, point d'interrogation après ») SANS N° PROUVÉ, ce que le tampon écrit à la place du N° : « <titre> · N° ? », sur tous
// les sites. Le titre est celui de CETTE vente / de CE bordereau (donné par l'appelant), une AIDE pour trouver l'article :
// jamais une identité, jamais un rapprochement (§5) — le « N° ? » dit que le N° n'est pas su. Pas de titre ⇒ « N° ? » seul.
// Le titre est coupé à un mot (`MAX_TITRE_SANS_NUM` caractères, « … ») pour que « N° ? » tienne toujours dans le cadre.
export const MAX_TITRE_SANS_NUM = 30;
export function titreCourt(titre, max = MAX_TITRE_SANS_NUM) {
  const t = String(titre == null ? '' : titre).replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const coupe = t.slice(0, max - 1);
  const mot = coupe.lastIndexOf(' ');
  return (mot >= Math.floor(max / 2) ? coupe.slice(0, mot) : coupe).replace(/[\s·,;:\-–—]+$/, '') + '…';
}
// `avec(titre)` : le libellé traduit « {titre} · N° ? » ; `seul` : « N° ? ».
export function etiquetteSansNum(titre, { avec, seul, max = MAX_TITRE_SANS_NUM } = {}) {
  const t = titreCourt(titre, max);
  return t && typeof avec === 'function' ? avec(t) : String(seul == null ? '' : seul);
}

// ── (20 déc., lot etiquetage) SA RÉFÉRENCE ÉCRITE DANS SON ANNONCE ─────────────────────────────────────────────────
// Julien : « demander à l'utilisateur s'il veut imprimer le titre ou pas, ou le dernier numéro dans son annonce […]
// étiquetage […] avec un système de SKU ; il y en a qui raisonneront pas avec VRM ». La référence est lue EXACTEMENT par
// LA règle qu'il a choisie, jamais devinée, jamais par ressemblance (§5 : mieux vaut un blanc qu'un faux) :
//   · 'titre' / 'description' : le DERNIER NOMBRE SEUL du texte — un mot fait uniquement de chiffres (« 1047 », « #1047 »,
//     « 1047. », « 42,5 »), jamais des chiffres collés à des lettres ou à un tiret (« AF1 », « BX-204 », « N°12 ») ;
//   · 'prefixe' : le code écrit juste après SON préfixe (casse ignorée, « : » ou « = » et deux espaces au plus permis),
//     dans le titre et la description ; le code porte au moins un chiffre (« #nike » n'en est pas un) ; deux codes
//     DIFFÉRENTS ⇒ rien (`ambigu`).
// ⚠️ CE N'EST PAS UN N° DE RANGEMENT : la référence ne passe jamais par `cleNum`, n'entre jamais dans le pool des N°,
// ne renumérote rien ; elle est écrite telle qu'il l'a écrite. Description pas lue (`undefined`/`null`) ⇒ « pas su ».
// Rend { etat: 'lu', sku, ou } ou { etat: 'rien', raison: 'pasTrouve' | 'ambigu' | 'descriptionPasLue' | 'prefixeVide' }.
const _BORD_AVANT = /^[(\[«"'#]+/, _BORD_APRES = /[)\]»"'.,;:!?]+$/;
export function dernierNombreSeul(texte) {
  let dernier = null;
  for (const mot of String(texte == null ? '' : texte).split(/\s+/)) {
    const m = mot.replace(_BORD_AVANT, '').replace(_BORD_APRES, '');
    if (/^\d+(?:[.,]\d+)?$/.test(m)) dernier = m;
  }
  return dernier;
}
export function codesApresPrefixe(texte, prefixe) {
  const t = String(texte == null ? '' : texte), p = String(prefixe == null ? '' : prefixe).trim();
  const out = [];
  if (!p || !t) return out;
  const bas = t.toLowerCase(), pb = p.toLowerCase(), motDebut = /[\p{L}\p{N}]/u.test(p[0]);
  for (let i = bas.indexOf(pb); i !== -1; i = bas.indexOf(pb, i + 1)) {
    if (motDebut && i > 0 && /[\p{L}\p{N}]/u.test(t[i - 1])) continue;   // « Réf » dans « PréRéf… » : pas SON préfixe
    const m = /^[ \t]{0,2}[:=]?[ \t]{0,2}([A-Za-z0-9](?:[A-Za-z0-9_\-/.]*[A-Za-z0-9])?)(?![\p{L}\p{N}])/u.exec(t.slice(i + p.length));
    if (!m || !/\d/.test(m[1]) || m[1].length > MAX_SKU) continue;
    out.push(m[1]);
  }
  return out;
}
// Les `n` derniers mots d'un texte (un mot porte au moins une lettre ou un chiffre : un émoji ou une puce n'en est pas un),
// dans l'ordre où il les a écrits ; trop long ⇒ des mots en moins DEVANT (la fin est ce qu'il a demandé), jamais un mot coupé.
export function derniersMots(texte, n = MOTS_SKU.defaut, max = MAX_TITRE_SANS_NUM) {
  const mots = String(texte == null ? '' : texte).split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).slice(-n);
  while (mots.length > 1 && mots.join(' ').length > max) mots.shift();
  return titreCourt(mots.join(' '), max);
}
export function lireSku(etiquetage, { titre = '', description, numeroVendeur = '' } = {}) {
  const e = etiquetageLu(etiquetage);
  const descSue = typeof description === 'string';
  if (e.regle === 'numero') { const v = String(numeroVendeur == null ? '' : numeroVendeur).trim(); return v && v.length <= MAX_SKU ? { etat: 'lu', sku: v, ou: 'vendeur' } : { etat: 'rien', raison: 'pasTrouve' }; }
  if (e.regle === 'mots_titre' || e.regle === 'mots_desc') {
    if (e.regle === 'mots_desc' && !descSue) return { etat: 'rien', raison: 'descriptionPasLue' };
    const m = derniersMots(e.regle === 'mots_titre' ? titre : description, e.mots);
    return m ? { etat: 'lu', sku: m, ou: e.regle === 'mots_titre' ? 'titre' : 'description' } : { etat: 'rien', raison: 'pasTrouve' };
  }
  if (e.regle === 'titre' || e.regle === 'description') {
    if (e.regle === 'description' && !descSue) return { etat: 'rien', raison: 'descriptionPasLue' };
    const n = dernierNombreSeul(e.regle === 'titre' ? titre : description);
    return n && n.length <= MAX_SKU ? { etat: 'lu', sku: n, ou: e.regle } : { etat: 'rien', raison: 'pasTrouve' };
  }
  if (!e.prefixe.trim()) return { etat: 'rien', raison: 'prefixeVide' };
  const enT = codesApresPrefixe(titre, e.prefixe), enD = descSue ? codesApresPrefixe(description, e.prefixe) : [];
  const tous = [...new Set([...enT, ...enD])];
  if (tous.length > 1) return { etat: 'rien', raison: 'ambigu' };
  if (tous.length === 1) return { etat: 'lu', sku: tous[0], ou: enT.includes(tous[0]) ? 'titre' : 'description' };
  return { etat: 'rien', raison: descSue ? 'pasTrouve' : 'descriptionPasLue' };
}
// Ce que l'étiquetage dit pour UN bordereau : `null` quand la case « Ma référence » n'est pas cochée pour lui.
export function etiquetageDe(reg, contenu, { titre = '', description, numeroVendeur = '' } = {}) {
  if (!(contenu && contenu.sku)) return null;
  const r = reg && _objT(reg.etiquetage) ? reg.etiquetage : null;
  return lireSku(r, { titre, description, numeroVendeur });
}
// La règle a-t-elle besoin de la description (pour aller la lire avant d'imprimer) ?
export const skuVeutDescription = (reg) => {
  const r = _normT(reg);
  const coche = r.a4.sku || r.th.sku || Object.values(r.types || {}).some((x) => x && x.contenu && x.contenu.sku);
  return !!coche && ['description', 'prefixe', 'mots_desc'].includes(r.etiquetage.regle);
};
// Écrire la règle (ou « la question a été posée ») : un NOUVEAU réglage.
export function avecEtiquetage(reg, patch) {
  const r = _normT(reg);
  return reglageTampons(aEcrire({ ...r, etiquetage: etiquetageLu({ ...r.etiquetage, ...(_objT(patch) ? patch : {}) }) }));
}
// LES CASES DE L'ÉTIQUETAGE, posées d'un coup : N° de VRM, sa référence, le titre — pour l'A4 ET le thermique (le choix
// vaut pour toutes ses impressions ; la taille, elle, reste à son réglage). Aucune case ⇒ rien que « Créé par vrm.center ».
export function avecCasesEtiquetage(reg, cases) {
  const c = _objT(cases) ? cases : {}, pick = {};
  for (const k of ['num', 'sku', 'titre']) if (typeof c[k] === 'boolean') pick[k] = c[k];
  let r = avecChoix(reg, 'tous', { contenu: pick }, { support: 'a4' });
  r = avecChoix(r, 'tous', { contenu: pick }, { support: 'th' });
  return r;
}

// ── ÉCRIRE LE RÉGLAGE (l'onglet) : chaque geste rend un NOUVEAU réglage ─────────
// `portee` : 'tous' (pour tous les bordereaux) ou l'id d'un type (« seulement … »).
// `support` : 'a4' ou 'th' — le contenu « pour tous » se règle à part en thermique.
export function avecChoix(reg, portee, patch, { support = 'a4' } = {}) {
  const r = _normT(reg);
  const p = _objT(patch) ? patch : {};
  if (portee === 'tous') {
    const n = { ...r };
    if (p.contenu) n[support === 'th' ? 'th' : 'a4'] = contenuLu({ ...(support === 'th' ? r.th : r.a4), ...p.contenu }, C_A4);
    if (p.texte in TAILLES_TAMPON) n.texte = p.texte;
    if (PLACES_N.includes(p.place)) n.place = p.place;
    return reglageTampons(aEcrire(n));
  }
  if (!IDS_FAMILLES.includes(portee)) return r;
  const ex = { ...(r.types[portee] || {}) };
  if (p.contenu) ex.contenu = contenuLu({ ...(ex.contenu || (support === 'th' ? r.th : r.a4)), ...p.contenu }, C_A4);
  if (p.texte in TAILLES_TAMPON) ex.texte = p.texte;
  if (PLACES_N.includes(p.place)) ex.place = p.place;
  return reglageTampons(aEcrire({ ...r, types: { ...r.types, [portee]: ex } }));
}
// « Comme tous les bordereaux » : l'exception d'un type retirée (ses places à la main restent).
export function sansException(reg, famille) {
  const r = _normT(reg);
  const types = { ...r.types }; delete types[famille];
  return reglageTampons(aEcrire({ ...r, types }));
}
// Une place posée à la main (ou `null` : la place automatique revient) pour une forme.
export function avecPlace(reg, cle, quoi, place) {
  const r = _normT(reg);
  const f = { ...(r.formes[cle] || {}) };
  const p = placeLue(place);
  if (quoi === 'm') return r;   // (17 nov.) la mention ne se pose pas à la main : elle suit le code
  if (p) f.n = p; else delete f.n;
  delete f.m;
  const formes = { ...r.formes }; if (f.n) formes[cle] = f; else delete formes[cle];
  return reglageTampons(aEcrire({ ...r, formes }));
}
// « Revenir au réglage d'origine » : tout ce que VRM fait sans réglage.
export const reglageOrigine = () => reglageTampons(aEcrire({ ...ORIGINE, a4: { ...C_A4 }, th: { ...C_TH }, types: {}, formes: {}, etiquetage: { ...ETIQ_ORIGINE } }));
// (20 déc.) « la question a été posée » (`etiquetage.vu`) n'est pas un réglage : elle ne compte pas dans « d'origine ».
const _sansVu = (r) => { const x = aEcrire(_normT(r)); return { ...x, etiquetage: { ...x.etiquetage, vu: false } }; };
export const estOrigine = (reg) => JSON.stringify(_sansVu(reg)) === JSON.stringify(_sansVu(reglageOrigine()));
// « Revenir à l'origine » garde « la question a été posée ».
export const reglageOrigineDe = (reg) => { const o = reglageOrigine(); return reglageTampons(aEcrire({ ...o, etiquetage: { ...o.etiquetage, vu: _normT(reg).etiquetage.vu } })); };

// ── LE GARDE-FOU : UNE PLACE À LA MAIN NE RECOUVRE JAMAIS UN CODE NI L'ADRESSE ──
// `boite` { x, y, w, h } (points, page affichée), `interdits` [{ x, y, w, h }]
// (codes + leur zone de silence, QR + la sienne, blocs d'adresse), page W × H.
// Rend { x, y, repousse } : la place elle-même si elle est libre, sinon la place
// libre la PLUS PROCHE (même taille, dans la page) — `repousse: true`, et l'écran
// le dit. `null` : aucune place libre de cette taille (l'appelant refuse).
export const chevauche = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export function repousserHorsInterdits(boite, interdits, W, H, pas = 2) {
  const w = Math.min(boite.w, W), h = Math.min(boite.h, H);
  const borne = (x, y) => ({ x: Math.max(0, Math.min(W - w, x)), y: Math.max(0, Math.min(H - h, y)) });
  const libre = (x, y) => !(interdits || []).some((z) => chevauche({ x, y, w, h }, z));
  const b0 = borne(boite.x, boite.y);
  if (libre(b0.x, b0.y)) return { x: b0.x, y: b0.y, repousse: false };
  let best = null;
  for (let y = 0; y <= H - h + 0.001; y += pas) for (let x = 0; x <= W - w + 0.001; x += pas) {
    if (!libre(x, y)) continue;
    const d = (x - b0.x) ** 2 + (y - b0.y) ** 2;
    if (!best || d < best.d) best = { x, y, d };
  }
  return best ? { x: best.x, y: best.y, repousse: true } : null;
}

// L'AIMANTATION de l'éditeur : à `seuil` points d'un axe (centre de la page, axe
// du QR, bords, place « au-dessus du QR »), la boîte s'y colle. Pur.
export function aimanter(boite, axes, seuil) {
  let { x, y } = boite; const w = boite.w, h = boite.h; let colle = null;
  for (const a of axes || []) {
    if (a.cx != null && Math.abs(x + w / 2 - a.cx) <= seuil) { x = a.cx - w / 2; colle = colle || a.nom; }
    if (a.x != null && Math.abs(x - a.x) <= seuil) { x = a.x; colle = colle || a.nom; }
    if (a.X != null && Math.abs(x + w - a.X) <= seuil) { x = a.X - w; colle = colle || a.nom; }
    if (a.y != null && Math.abs(y - a.y) <= seuil) { y = a.y; colle = colle || a.nom; }
    if (a.Y != null && Math.abs(y + h - a.Y) <= seuil) { y = a.Y - h; colle = colle || a.nom; }
  }
  return { ...boite, x, y, colle };
}
