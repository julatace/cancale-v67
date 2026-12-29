// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « RETOURS ET LITIGES » DANS L'ESPACE D'UN SITE, CÔTÉ VENTES ET CÔTÉ ACHATS (24 déc. 2026, lot litiges-sites)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien (24 déc.) : « Pour les ventes ET les achats, il faut un côté litiges, à chaque fois, dans chaque plateforme. » — puis :
// « pour un achat, il n'y a pas forcément besoin d'un dossier de preuves ; il faut que tout soit adapté au cas ».
//
// Ce module NE RE-DÉCIDE RIEN (§5, une règle par notion). Il prend ce que les règles d'avant ont DÉJÀ établi :
//   · `litigesEtRetours` (src/litigesTousSites.js) : les litiges de VENTE (src/litigesEcran.js ← src/litiges.js, Vinted et eBay)
//     et les retours d'ACHAT (src/retoursAchat.js — bordereaux de retour reçus par e-mail ET lus sur Kops / V-Tools,
//     src/kopsRetours.js, reliés par le n° de transaction) ;
//   · les litiges d'ACHAT que la commande dit elle-même (`litigesEnCours(...).lignes`, sens « achat » : retour, suspendue,
//     litige ou annulation lus dans un e-mail relié par SON n°) — `litigesDesVentes` les écartait : ils n'étaient visibles nulle part.
// … et le range par SITE et par SENS, puis dit, pour CHAQUE CAS, ce qui compte (et rien d'autre) :
//   VENTE  (le vendeur) : la réclamation, la date limite pour répondre, les preuves (photo, suivi, bordereau, carton), le dossier PDF,
//                         le retour à recevoir et à contrôler ;
//   ACHAT  (l'acheteur) : où en est le retour / le remboursement, le bordereau de retour à imprimer, la date limite pour renvoyer, où
//                         déposer, le suivi du colis retour, le montant à récupérer. PAS de dossier de preuves par défaut : seulement
//                         « tes photos de l'article reçu » quand c'est LUI qui conteste (litige ouvert sur un achat).
//
// IDENTITÉ (§5) : chaque ligne garde la clé de SA règle (n° de transaction, n° de commande / retour eBay, conversation, e-mail) ;
// deux lignes ne se fondent QUE par le même n° de transaction (un litige d'achat et la carte de retour du même achat). Jamais par
// titre, jamais par ressemblance. Le bordereau d'un retour Kops est celui de la carte (déjà relié par SON n°) — jamais cherché ici.
// TROIS ÉTATS (§5) : `encours` · `passu` (une lecture a raté : « — » et la raison) · `lu`. Une date limite non lue vaut `null`
// (l'écran écrit « — »), jamais une date inventée. Module PUR (exécuté par scripts/audit-litiges-sites.cjs).

import { texteLimite } from '../litiges.js';

const str = (v) => String(v == null ? '' : v);
const ms = (v) => { const t = Date.parse(str(v)); return Number.isFinite(t) ? t : null; };

export const SITES_LITIGES = Object.freeze(['vinted', 'ebay', 'leboncoin', 'vestiaire']);
export const SENS_LITIGES = Object.freeze(['vente', 'achat']);

// ── LES CAS ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────
// Un cas = ce qui se passe, vu du sens. Chaque cas a SES champs (l'ordre est celui de la feuille) et SON geste. Le cas lui-même est le
// titre de la feuille, et LE prochain geste (`lsi.p.{sens}.{cas}`) est écrit dessous : jamais un champ « État » qui redirait le titre.
//   vente : retour (l'acheteur renvoie) · litige (réclamation : non conforme, non reçu, problème) · annulation (demandée par
//           l'acheteur) · suspendue (Vinted a gelé la transaction)
//   achat : retour (je renvoie : bordereau, dépôt, suivi) · rembourse (fini : l'argent est revenu) · litige (je conteste) ·
//           annulation · suspendue
export const CHAMPS_DU_CAS = Object.freeze({
  vente: Object.freeze({
    retour: Object.freeze(['reclamation', 'limite', 'retourARecevoir', 'preuves', 'dossier']),
    litige: Object.freeze(['reclamation', 'limite', 'preuves', 'dossier']),
    annulation: Object.freeze(['reclamation', 'limite']),
    suspendue: Object.freeze([]),
  }),
  achat: Object.freeze({
    retour: Object.freeze(['etatRetour', 'bordereau', 'limite', 'point', 'suivi', 'montant']),
    rembourse: Object.freeze(['etatRetour', 'montant']),
    litige: Object.freeze(['limite', 'photosAchat']),
    annulation: Object.freeze(['montant']),
    suspendue: Object.freeze([]),
  }),
});
// Ce que la date limite veut dire, par sens et cas (la clé de sa phrase) : répondre (vente), renvoyer (retour d'achat)…
const SORTE_LIMITE = Object.freeze({ vente: { retour: 'repondre', litige: 'repondre', annulation: 'accepter' }, achat: { retour: 'renvoyer', litige: 'repondre' } });

// Le cas d'une ligne de VENTE (genre de src/litiges.js : retour · probleme · annulation · suspendue ; eBay : retour, et les litiges
// de la branche ebay-litiges — `inquiry` (non reçu), `case`, `paiement` : un litige).
export function casVente(genre) {
  const g = str(genre);
  if (g === 'retour') return 'retour';
  if (g === 'annulation') return 'annulation';
  if (g === 'suspendue') return 'suspendue';
  return 'litige';
}
// Le cas d'une carte de retour d'ACHAT (src/retoursAchat.js) : remboursé (prouvé) ⇒ fini ; sinon un retour à faire ou en cours.
export const casRetourAchat = (c) => (c && c.etape === 'rembourse' ? 'rembourse' : 'retour');
// Le cas d'une ligne d'achat de src/litiges.js (sans carte de retour).
export function casAchat(genre) {
  const g = str(genre);
  if (g === 'retour') return 'retour';
  if (g === 'annulation') return 'annulation';
  if (g === 'suspendue') return 'suspendue';
  return 'litige';
}

// L'identité d'une ligne, dite (pour les repères et l'audit) : { sorte, valeur } — jamais un titre.
export function identiteDe(l) {
  const c = (l && l.carte) || l || {};
  const tx = str(c.tx || (l && l.tx)).trim();
  if (tx) return { sorte: 'transaction', valeur: tx };
  if (str(c.returnId).trim()) return { sorte: 'retour-ebay', valeur: str(c.returnId).trim() };
  if (str(c.orderId).trim()) return { sorte: 'commande', valeur: str(c.orderId).trim() };
  if (str(c.conv).trim()) return { sorte: 'conversation', valeur: str(c.conv).trim() };
  const cle = str((l && l.cle) || c.cle);
  { const m = /^(?:v:)?ebay:(\d{1,24})$/.exec(cle); if (m) return { sorte: 'retour-ebay', valeur: m[1] }; }
  if (/^(?:a:)?d:/.test(cle)) return { sorte: 'email', valeur: cle.replace(/^(?:a:)?d:/, '') };
  if (/^(?:v:)?e:/.test(cle)) return { sorte: 'email', valeur: cle.replace(/^(?:v:)?e:/, '') };
  return { sorte: 'cle', valeur: cle };
}

// La date limite : LUE seulement ({ iso, texte, sorte }) ; sinon null (« — »).
function limiteDe(iso, texte, sorte) {
  return iso && ms(iso) != null && str(texte).trim() ? { iso: new Date(ms(iso)).toISOString(), texte: str(texte).trim(), sorte: sorte || 'agir' } : null;
}
// Le montant à récupérer d'un achat : remboursé prouvé (montant lu ou non), sinon ce qu'il a payé (lu), sinon « pas su ».
// `montantDe(achat)` : ce qu'il a payé, lu sur SA commande (la règle de l'app `montantCommandeLu`), ou null.
function montantAchat(c, montantDe = null) {
  const r = c && c.rembourse;
  if (r && r.etat === 'oui') return { etat: 'rembourse', valeur: Number.isFinite(Number(r.montant)) && r.montant != null ? Number(r.montant) : null, partiel: !!r.partiel };
  let paye = NaN;
  if (c && c.achat && typeof montantDe === 'function') { try { const v = montantDe(c.achat); paye = v == null ? NaN : Number(v); } catch (_) { paye = NaN; } }
  return Number.isFinite(paye) && paye > 0 ? { etat: 'attendu', valeur: paye } : { etat: 'passu', valeur: null };
}
// Le bordereau de retour d'un achat : prêt (son PDF est rangé : e-mail ou page de l'outil), pas encore récupéré (l'outil l'a ; le
// lien pour l'ouvrir dans l'outil), contredit (le n° est une de SES ventes ⇒ rien n'est imprimé), ou aucun reçu.
function bordereauAchat(c) {
  if (!c) return { etat: 'aucun' };
  if (c.pdf) return { etat: 'pret', via: str(c.via) || 'email' };
  const s = c.sansPdf || {};
  if (s.raison === 'contredit') return { etat: 'contredit' };
  if (s.raison === 'outil-pas-recupere') return { etat: 'pas-recupere', via: str(c.via), lien: /^https:\/\//.test(str(s.lien)) ? str(s.lien) : '' };
  if (s.raison === 'pdf-absent') return { etat: 'pdf-absent' };
  return { etat: 'aucun' };
}
// Le suivi du colis retour : { n, etat, libelle } (trois états de src/retoursAchat.js `etatSuivi`), ou null (aucun n° lu).
function suiviAchat(c) {
  const s = c && c.statut;
  if (!c || !str(c.suivi).trim() || !s || s.etat === 'aucun') return null;
  return { n: str(c.suivi).trim(), etat: s.etat, libelle: s.etat === 'ok' ? str(s.libelle) : '' };
}

// ── LA FICHE D'UNE LIGNE ────────────────────────────────────────────────────────────────────────────────────────────────────
// Une ligne de `litigesEtRetours(...).lignes` (vente ou retour d'achat) ⇒ la fiche que l'écran dessine. `litigeOutil` : le litige
// lu sur l'outil pour CE n° (src/kopsRetours.js `litigesParTx`) ou null.
export function ficheVente(l) {
  const c = l.carte || {};
  const cas = casVente(l.genre || c.genre);
  const champs = CHAMPS_DU_CAS.vente[cas];
  const p = c.preuves || null;
  // Les preuves déjà rangées pour CETTE vente (par sa transaction, src/litigesEcran.js `preuvesVente`) : comptées, jamais inventées.
  const preuves = p ? ['photo', 'suivi', 'bordereau', 'carton'].map((k) => ({ cle: k, etat: p[k] && p[k].etat ? str(p[k].etat) : 'passu' })) : null;
  return {
    cle: l.cle, site: l.site || 'vinted', sens: 'vente', cas, champs, identite: identiteDe(l),
    titre: str(l.titre || c.titre), num: str(l.num || c.num), compte: str(l.compte && typeof l.compte === 'object' ? '' : l.compte),
    photo: p && p.photo && p.photo.etat === 'ok' ? str(p.photo.src) : '',
    reclamation: { genre: str(l.genre || c.genre), qui: str(c.qui), raison: str(c.raison), aConfirmer: !!c.aConfirmer, ageEtatJ: c.ageEtatJ == null ? null : c.ageEtatJ },
    limite: limiteDe(l.limiteIso, l.limiteTexte, SORTE_LIMITE.vente[cas]),
    retourARecevoir: cas === 'retour' ? { etape: str(c.etape) } : null,
    preuves: champs.includes('preuves') ? preuves : null,
    dossier: champs.includes('dossier') && !!str(c.tx || l.tx).trim(),   // le dossier PDF se fabrique par la TRANSACTION (src/dossierLitige.js)
    geste: l.geste && (l.geste.url || l.geste.vrm) ? { url: str(l.geste.url), libelle: str(l.geste.libelle), vrm: l.geste.vrm || (c.geste && c.geste.vrm) || null } : null,
    presse: !!l.presse, depassee: !!l.depassee, t: ms(l.depuis) || ms(c.depuis) || null, carte: c,
  };
}
export function ficheRetourAchat(l, litigeOutil = null, montantDe = null) {
  const c = l.carte || {};
  const cas = casRetourAchat(c);
  return {
    cle: l.cle, site: l.site || 'vinted', sens: 'achat', cas, champs: CHAMPS_DU_CAS.achat[cas], identite: identiteDe(l),
    titre: str(l.titre || c.titre), num: str(l.num || c.num), compte: str(l.compte), photo: str(c.photo),
    etatRetour: str(c.etape || 'a-deposer'),
    limite: cas === 'retour' ? limiteDe(l.limiteIso, l.limiteTexte, 'renvoyer') : null,
    bordereau: bordereauAchat(c),
    point: str(c.point).trim(), transporteur: str(c.transporteur).trim(),
    suivi: suiviAchat(c),
    montant: montantAchat(c, montantDe),
    // Le litige que l'outil (Kops, V-Tools) dit pour CE n° — dit en tête, sans changer le cas (le retour reste le geste).
    litigeOutil: litigeOutil && (litigeOutil.litige || litigeOutil.statut) ? { statut: str(litigeOutil.statut), litige: !!litigeOutil.litige, via: str(litigeOutil.via) } : (c.litige ? { statut: str(c.statutOutil), litige: true, via: str(c.via) } : null),
    via: str(c.via),
    geste: l.geste && l.geste.url ? { url: str(l.geste.url), cle: str(l.geste.cle) } : null,
    presse: !!l.presse, depassee: !!l.depassee, t: ms(c._recuLe) || ms(c.avis && c.avis.recuLe) || null, carte: c,
  };
}
// Une ligne d'achat de src/litiges.js (`litigesEnCours(...).lignes`, sens « achat ») sans carte de retour.
export function ficheLitigeAchat(x) {
  const cas = casAchat(x.genre);
  const lim = x.limite && ms(x.limite) != null ? x.limite : null;
  return {
    cle: 'la:' + str(x.cle), site: x.plateforme || 'vinted', sens: 'achat', cas, champs: CHAMPS_DU_CAS.achat[cas], identite: identiteDe(x),
    titre: str(x.titre || x.article), num: str(x.num), compte: '', photo: '',
    etat: str(x.genre),
    // La date du litige d'achat : seulement celle de l'e-mail relié (texte « jour mois » fabriqué par l'écran depuis l'ISO lue).
    limite: lim ? limiteDe(lim, texteLimite({ limite: lim }), SORTE_LIMITE.achat[cas] || 'agir') : null,
    montant: cas === 'annulation' ? { etat: 'passu', valeur: null } : null,
    photosAchat: cas === 'litige',
    geste: x.geste && x.geste.url ? { url: str(x.geste.url), libelle: str(x.geste.libelle) } : null,
    presse: !!x.presse, depassee: !!x.depassee, t: ms(x.recuLe), carte: x,
  };
}

// ── LE CÔTÉ « RETOURS ET LITIGES » D'UN ESPACE ─────────────────────────────────────────────────────────────────────────────
// `tous`    : `litigesEtRetours(...)` (src/litigesTousSites.js) — trois états ;
// `achats`  : les lignes d'achat de `litigesEnCours` ({ etat, lignes }) ou undefined/null ;
// `litigesOutil` : Map tx → litige lu sur l'outil (src/kopsRetours.js `litigesParTx`) ou null ; `montantDe(achat)` : ce qu'il a payé ;
// `site`, `sens` : l'espace et l'onglet (Ventes / Commandes · Retours ⇒ « vente » ; Achats ⇒ « achat »).
// Rend { etat, fiches, raison, nPresses } — `fiches` triées (pressé, date limite lue la plus proche, puis les plus récentes).
// `dejaMontres` : Set d'identités (« transaction:123 », « retour-ebay:5 ») qu'un AUTRE groupe du même écran montre déjà avec ses gestes
// (Ventes : « Retours et litiges · N » des colis retour, src/natif/ecrans/RetoursVentes.jsx) — écartées ici, comptées (`nDejaMontres`) :
// UNE place par retour (Julien, 20 nov. : « 4 litiges avec 2 écritures différentes »).
export function litigesDuSiteSens({ tous, achats = null, litigesOutil = null, montantDe = null, dejaMontres = null, achatDe = null, site, sens } = {}) {
  if (!SITES_LITIGES.includes(site) || !SENS_LITIGES.includes(sens)) return { etat: 'passu', fiches: [], raison: 'site', nPresses: 0 };
  const ps = tous && Array.isArray(tous.parSite) ? tous.parSite.find((p) => p && p.site === site && p.sens === sens) : null;
  // L'état de CE site et de CE sens : celui que la règle d'avant a publié ; un site qu'aucune règle ne lit encore (les achats eBay,
  // Leboncoin et Vestiaire) est « jamais vu » — jamais « aucun ».
  const etatSite = tous === undefined || (tous && tous.etat === 'encours' && !ps) ? 'encours' : ps ? ps.etat : 'jamais-vu';
  const raison = ps ? str(ps.raison) : '';
  const fiches = [];
  const txVus = new Set(), idsVus = new Set();   // (27 déc., Julien : « le manteau est affiché deux fois ») + la conversation et l'e-mail de chaque carte
  let nDeja = 0;
  if (tous && Array.isArray(tous.lignes)) {
    for (const l of tous.lignes) {
      if (!l || (l.site || 'vinted') !== site || l.sens !== sens) continue;
      const lit = sens === 'achat' && litigesOutil instanceof Map ? litigesOutil.get(str(l.carte && l.carte.tx)) || null : null;
      const f = sens === 'vente' ? ficheVente(l) : ficheRetourAchat(l, lit, montantDe);
      if (f.identite.sorte === 'transaction') txVus.add(f.identite.valeur);
      if (dejaMontres && typeof dejaMontres.has === 'function' && dejaMontres.has(f.identite.sorte + ':' + f.identite.valeur)) { nDeja++; continue; }
      fiches.push(f);
      if (sens === 'achat') { const c = l.carte || {}; if (c.conv) idsVus.add('conversation:' + str(c.conv).trim().toLowerCase()); if (c.avis && c.avis.id) idsVus.add('email:' + str(c.avis.id)); if (/^d:/.test(str(c.cle))) idsVus.add('email:' + str(c.cle).slice(2)); }
    }
  }
  // Les litiges d'achat que la commande (ou SON e-mail) dit, sans carte de retour au même n° (le même n° = la même ligne, une fois).
  let etatAchats = null;
  if (sens === 'achat' && site === 'vinted') {
    etatAchats = achats === undefined || (achats && achats.etat === 'encours') ? 'encours' : !achats || achats.etat !== 'lu' ? 'passu' : 'lu';
    if (etatAchats === 'lu') {
      for (const x of achats.lignes || []) {
        if (!x || x.sens !== 'achat' || (x.plateforme || 'vinted') !== site || x.ancien) continue;
        const tx = str(x.tx).trim();
        if (tx && txVus.has(tx)) continue;
        if (tx) txVus.add(tx);
        const f = ficheLitigeAchat(x);
        // (27 déc.) sa carte de retour est juste au-dessus : par SON n°, SA conversation ou SON e-mail (des identités), jamais le titre.
        const cles = [f.identite.sorte + ':' + f.identite.valeur, x.conv ? 'conversation:' + str(x.conv).trim() : '', /^e:/.test(str(x.cle)) ? 'email:' + str(x.cle).slice(2) : ''].filter(Boolean);
        if (dejaMontres && typeof dejaMontres.has === 'function' && cles.some((k) => dejaMontres.has(k))) { nDeja++; continue; }
        if (cles.some((k) => idsVus.has(/^conversation:/.test(k) ? k.toLowerCase() : k))) continue;
        const a = tx && typeof achatDe === 'function' ? achatDe(tx) : null;   // SON achat, par SON n° : la photo, le prix, le compte
        if (a) { f.photo = str(a.photo); f.compte = str(a.compte); if (a.montant != null && !f.montant) f.montant = { etat: 'attendu', valeur: a.montant }; }
        fiches.push(f);
      }
    }
  }
  const rang = (f) => (f.depassee ? 2 : 0) + (f.presse ? -1 : 0) + (f.cas === 'rembourse' ? 3 : 0);
  fiches.sort((a, b) => rang(a) - rang(b)
    || ((a.limite ? 0 : 1) - (b.limite ? 0 : 1))
    || ((a.limite ? ms(a.limite.iso) : 0) - (b.limite ? ms(b.limite.iso) : 0))
    || ((b.t || 0) - (a.t || 0))
    || str(a.cle).localeCompare(str(b.cle)));
  // L'état rendu : lu si la règle de CE sens a lu (et la lecture des litiges d'achat aussi, côté achat Vinted) ; une moitié ratée ⇒
  // « pas su » NOMMÉ, les fiches connues restent montrées (« au moins »).
  let etat = etatSite;
  if (etatSite === 'lu' && etatAchats && etatAchats !== 'lu') etat = etatAchats === 'encours' ? 'lu' : 'passu';
  if (etatSite !== 'lu' && fiches.length && etatSite !== 'encours') etat = 'passu';
  return { etat, fiches, raison, partiel: etat === 'passu', nDejaMontres: nDeja, nPresses: fiches.filter((f) => f.presse).length };
}

// Les fiches « nouvelles » possibles (registre unique src/vu/nouveaute.js) : identité de la fiche + temps de capture.
export const itemsNouveaute = (fiches) => (Array.isArray(fiches) ? fiches.filter((f) => f && f.cas !== 'rembourse').map((f) => ({ id: f.cle, t: f.t })) : []);

// (27 déc. soir, Julien : « une catégorie litige ») « Litiges » et « Retours » : deux onglets. Un retour (à faire, en cours, remboursé) est un retour ;
// tout le reste (réclamation, suspendue, annulation demandée) est un litige. Chaque fiche dans UNE case, par SON cas — jamais par un mot du titre.
export const caseDeFiche = (f) => (f && (f.cas === 'retour' || f.cas === 'rembourse') ? 'retours' : 'litiges');
export const fichesDeCase = (fiches, laCase) => (Array.isArray(fiches) ? fiches.filter((f) => caseDeFiche(f) === laCase) : []);
