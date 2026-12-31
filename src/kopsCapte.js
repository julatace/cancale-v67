// ═══════════════════════════════════════════════════════════════════════════
// LES ACHATS ET COMPTES LUS SUR L'OUTIL DE SES COMPTES D'ACHAT (7 déc., ext. 5.577 `kopscapte`) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « j'ai acheté des comptes Kops… ça doit intégrer les comptes qui sont connectés à Kops et qui ne le
// sont pas avec l'extension, leurs achats, absolument tout » ; « sans être sur Vinted avec l'extension ».
// L'extension range, quand il navigue sur kops.gg (ou par « Tout lire »), la ligne
//   `harvest_{compte VRM}_achats_tiers_{t1|t3|t4}` = { achats: { 'tx:N'|'item:N': rec }, comptes: { 'id:N'|'p:pseudo':
//   { pseudo, id, etat } }, ecartes: { 'sans-identite': n, … } }
// (t3 = kops.gg). Un `rec` a la forme d'un enregistrement de l'import CSV (src/importAchatsCsv.js) : ce module le
// REVÉRIFIE (liste blanche, identité exigée), le marque « via Kops » et le rend à `fusionAchatsImportes`, qui le réunit
// aux achats Vinted captés par identité (n° de transaction, puis id d'article) — jamais par titre (CLAUDE.md §5).
//   · un montant `montantIncertain` (nombre entier, devise pas dite, prix lu à l'écran) est MONTRÉ, jamais posé comme prix
//     d'achat (règle 5 : le reçu de CET achat seulement, sûr) ;
//   · un compte n'est jamais dédoublé : même identifiant Vinted qu'un compte connecté ⇒ la même rangée
//     (`listeComptes`, src/comptesAjoutes.js) ; un pseudo seul reste « à confirmer » (jamais relié par le pseudo) ;
//   · « pas su » ≠ vide : une lecture ratée rend `null`, rien n'est montré comme « aucun ».
// ═══════════════════════════════════════════════════════════════════════════

import { fusionnerRec, identitesRec, indexAchats } from './importAchatsCsv.js';
import { estAdresseCollectrice } from '../api/_lib/proprietaire-email.js';
import { conflitAdresseCompte } from './receptionEmail.js';
import { etatKops } from './kopsEtats.js';

export const PREFIXE_TIERS = 'harvest_';
export const MOTIF_LIGNES_TIERS = 'harvest_*_achats_tiers_*';
// Le code de l'outil d'après l'identifiant de la ligne : t3 = kops.gg (le seul nommé à l'écran, « via Kops »).
// t1 (getkops.com, jamais vu) reste « outil » ; (21 déc., ext. 5.753) t4 = souk.to ⇒ « via Souk ».
// (30 déc., Julien : « on enlève [l'autre outil], on laisse Kops ») t2 n'est plus lu : une ligne t2 restée en base n'est ni supprimée
// ni relue (`ligneTiersLue`), elle ne s'affiche nulle part.
export const ligneTiersLue = (id) => !/_tiers_t2$/.test(String(id || ''));
export const viaDeLigne = (id) => (/_achats_tiers_t3$/.test(String(id || '')) ? 'kops' : /_achats_tiers_t4$/.test(String(id || '')) ? 'souk' : /_achats_tiers_t1$/.test(String(id || '')) ? 'outil' : '');

const RE_PSEUDO = /^[\p{L}\p{N}._-]{2,40}$/u;
const texte = (v, max) => (typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const TXT = { titre: 200, compte: 40, formulation: 160, statut: 80, groupe: 60, codeStatut: 60, transporteur: 60, point: 120, adressePoint: 200,
  // (21 déc., ext. `kopstout` — Julien : « on capte absolument tout de Kops ») le point en morceaux, ses horaires, son transporteur, l'étape du suivi.
  ruePoint: 120, villePoint: 60, horairesPoint: 300, transporteurPoint: 60, etapeSuivi: 120 };
const DATES = ['commandee', 'expediee', 'disponible', 'livree', 'limite', 'prevueLe', 'majLe', 'annuleeLe'];
// `autres` : les champs simples de la commande que rien d'autre ne nomme (revérifiés : un objet plat, 40 au plus, ni « @ » ni lien).
export function autresNets(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = {}; let n = 0;
  for (const [k, x] of Object.entries(v)) {
    if (n >= 40 || !/^[a-z0-9.]{1,60}$/.test(k)) continue;
    if (typeof x === 'boolean' || (typeof x === 'number' && Number.isFinite(x))) { o[k] = x; n++; }
    else if (typeof x === 'string') { const t = texte(x, 80); if (t && !/@|https?:|www\./i.test(t)) { o[k] = t; n++; } }
  }
  return n ? o : null;
}
const CENTIMES = ['prixC', 'totalC', 'protectionC', 'portC'];

// UN enregistrement capté, revérifié (liste blanche) — `null` sans identité Vinted.
export function recCapte(r, via = '') {
  if (!r || typeof r !== 'object') return null;
  const o = {};
  if (/^\d{5,20}$/.test(String(r.tx || ''))) o.tx = String(r.tx);
  const items = (Array.isArray(r.items) ? r.items : []).map(String).filter((x) => /^\d{4,20}$/.test(x));
  if (items.length) o.items = [...new Set(items)].slice(0, 20);
  if (!o.tx && !o.items) return null;
  o.cle = o.tx ? 'tx:' + o.tx : 'item:' + o.items[0];
  for (const k of CENTIMES) if (Number.isSafeInteger(r[k]) && r[k] >= 0 && r[k] < 1e8) o[k] = r[k];
  // (10 déc., revue de logique) Un prix ou un total capté à 0 est un « on ne sait pas » : jamais posé, « à vérifier ».
  if (o.prixC === 0 || o.totalC === 0) { if (o.prixC === 0) delete o.prixC; if (o.totalC === 0) delete o.totalC; o.montantIncertain = true; }
  o.devise = 'EUR';
  for (const [k, max] of Object.entries(TXT)) { const t = texte(r[k], max); if (t && !/@/.test(t)) o[k] = t; }
  if (o.compte && !RE_PSEUDO.test(o.compte)) delete o.compte;
  if (/^\d{1,20}$/.test(String(r.compteId || ''))) o.compteId = String(r.compteId);
  for (const k of DATES) { const t = texte(r[k], 40); const ms = Date.parse(t); if (t && Number.isFinite(ms)) o[k] = new Date(ms).toISOString(); }
  if (typeof r.photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(r.photo)) o.photo = r.photo;
  const su = texte(r.suivi, 40).replace(/\s+/g, '').toUpperCase(); if (/^[A-Z0-9-]{6,40}$/.test(su)) o.suivi = su;
  const cd = texte(r.codeRetrait, 30); if (/^[A-Za-z0-9]{3,24}$/.test(cd)) o.codeRetrait = cd;
  if (/^\d{5,20}$/.test(String(r.conv || ''))) o.conv = String(r.conv);
  { const cp = texte(r.cpPoint, 12).replace(/\s+/g, ''); if (/^[0-9A-Z-]{4,10}$/i.test(cp)) o.cpPoint = cp; }
  { const id = texte(r.idPoint, 30); if (/^[A-Za-z0-9_-]{1,30}$/.test(id)) o.idPoint = id; }
  if (['relais', 'consigne'].includes(r.typePoint)) o.typePoint = r.typePoint;
  if (['relais', 'consigne', 'domicile'].includes(r.livraison)) o.livraison = r.livraison;
  for (const k of ['qrRetrait', 'lienSuivi']) { const t = texte(r[k], 600); if (/^https:\/\/[^\s"'<>]{4,600}$/i.test(t)) o[k] = t; }
  { const v = texte(r.vendeur, 40); if (RE_PSEUDO.test(v) && !/@/.test(v)) o.vendeur = v; }
  if (/^\d{1,20}$/.test(String(r.vendeurId || ''))) o.vendeurId = String(r.vendeurId);
  { const a = autresNets(r.autres); if (a) o.autres = a; }
  const tailles = (Array.isArray(r.tailles) ? r.tailles : []).map((x) => texte(x, 20)).filter(Boolean).slice(0, 20);
  if (tailles.length) o.tailles = tailles;
  o.nb = Number.isSafeInteger(r.nb) && r.nb > 0 && r.nb < 1000 ? r.nb : 1;
  if (r.montantIncertain === true) o.montantIncertain = true;
  if (r.depasse === true) o.depasse = true;
  // (7 déc.) L'état : le code Vinted (3 chiffres) et la date de LECTURE de l'état (le plus frais gagne, src/kopsEtats.js).
  if (Number.isInteger(r.statutCode) && r.statutCode >= 100 && r.statutCode <= 999) o.statutCode = r.statutCode;
  { const ms = Date.parse(texte(r.etatLuLe, 40)); if (Number.isFinite(ms)) o.etatLuLe = new Date(ms).toISOString(); }
  if (via) o.via = via;
  // (5.578) La date de la dernière lecture sur l'outil : un e-mail plus FRAIS complète l'achat (src/achatsTiersEmails.js).
  if (typeof r.vuLe === 'string' && Number.isFinite(Date.parse(r.vuLe))) o.vuLe = new Date(Date.parse(r.vuLe)).toISOString();
  return o;
}

// Les lignes captées (`[{ id, achats }]`) ⇒ { [cle]: rec } fusionnés par identité ; `null` (pas su) ⇒ `null`.
export function achatsDeLignesTiers(lignes) {
  if (!Array.isArray(lignes)) return null;
  const out = {}; const idx = indexAchats();
  for (const l of lignes) {
    if (!ligneTiersLue(l && l.id)) continue;
    const via = viaDeLigne(l && l.id);
    const a = l && l.achats && typeof l.achats === 'object' && !Array.isArray(l.achats) ? l.achats : {};
    // (18 déc., Julien : « les 7 comptes doivent apparaître ») L'achat lu porte le PSEUDO de son compte d'achat, rarement son
    // identifiant : sans lui, tous les achats de l'outil tombaient sous UN compte « import ». L'identifiant est repris de la
    // liste des comptes de LA MÊME ligne, par pseudo EXACT et seulement s'il est unique (deux identifiants ⇒ rien posé).
    const idsParPseudo = new Map();
    for (const c of Object.values(l && l.comptes && typeof l.comptes === 'object' ? l.comptes : {})) {
      const ps = c && typeof c.pseudo === 'string' ? c.pseudo : '', id = c && /^\d{1,20}$/.test(String(c.id || '')) ? String(c.id) : '';
      if (!ps || !id) continue;
      const e = idsParPseudo.get(ps) || new Set(); e.add(id); idsParPseudo.set(ps, e);
    }
    for (const brut of Object.values(a)) {
      const r = recCapte(brut, via); if (!r) continue;
      if (!r.compteId && r.compte && idsParPseudo.has(r.compte) && idsParPseudo.get(r.compte).size === 1) r.compteId = [...idsParPseudo.get(r.compte)][0];
      const k = idx.trouver(identitesRec(r)); if (k === null) continue;
      const fus = k ? fusionnerRec(out[k], r) : r;
      if (k && k !== fus.cle) delete out[k];
      out[fus.cle] = fus; idx.poser(identitesRec(fus), fus.cle, k);
    }
  }
  return out;
}

// Réunit les achats importés (fichier) et les achats captés (page) : une identité = un achat ; ce que la page a lu
// complète le fichier (une case vide ne vide rien, un statut ne recule pas : `fusionnerRec`).
export function fusionImportesEtCaptes(importes, captes) {
  if (importes == null && captes == null) return null;
  const out = { ...(importes || {}) }; const idx = indexAchats();
  for (const [k, r] of Object.entries(out)) idx.poser(identitesRec(r), k);
  for (const r of Object.values(captes || {})) {
    const k = idx.trouver(identitesRec(r)); if (k === null) continue;
    if (k === undefined) { out[r.cle] = r; idx.poser(identitesRec(r), r.cle); continue; }
    const fus = fusionnerRec(out[k], r);
    if (out[k].via || r.via) fus.via = out[k].via || r.via;
    if (k !== fus.cle) delete out[k];
    out[fus.cle] = fus; idx.poser(identitesRec(fus), fus.cle, k);
  }
  return out;
}

// Les COMPTES de l'outil, en entrées « ajoutées » pour `listeComptes` (site vinted, `via`) : l'identifiant Vinted
// quand il est lu, sinon le pseudo (« à confirmer »). Ceux que nomment les achats en font partie.
export function comptesDeLignesTiers(lignes) {
  if (!Array.isArray(lignes)) return null;
  const vus = new Map();
  const poser = (pseudo, id, etat, via, photo) => {
    const p = RE_PSEUDO.test(String(pseudo || '')) && !/@/.test(String(pseudo)) ? String(pseudo) : null;
    const i = /^\d{1,20}$/.test(String(id || '')) ? String(id) : null;
    if (!p && !i) return;
    const k = i ? 'id:' + i : 'p:' + p.toLowerCase();
    // Le même pseudo déjà vu avec son identifiant (même source) : la même entrée.
    if (!i && [...vus.values()].some((e) => e.id && e.pseudo && e.pseudo.toLowerCase() === p.toLowerCase())) return;
    if (i && p && vus.has('p:' + p.toLowerCase())) vus.delete('p:' + p.toLowerCase());
    const avant = vus.get(k);
    // (21 déc., ext. 5.753) la PHOTO de profil du compte lue sur l'outil (https seule), gardée si une relecture ne la redonne pas.
    const ph = typeof photo === 'string' && /^https:\/\/[^\s"'<>]{4,600}$/i.test(photo) ? photo : (avant && avant.photo) || '';
    vus.set(k, { site: 'vinted', id: i, pseudo: p || (avant && avant.pseudo) || null, lien: null, at: 0, via, etat: texte(etat, 30) || (avant && avant.etat) || '', ...(ph ? { photo: ph } : {}) });
  };
  for (const l of lignes) {
    if (!ligneTiersLue(l && l.id)) continue;
    const via = viaDeLigne(l && l.id) || 'outil';
    const c = l && l.comptes && typeof l.comptes === 'object' ? l.comptes : {};
    for (const e of Object.values(c)) if (e && typeof e === 'object') poser(e.pseudo, e.id, e.etat, via, e.photo);
    const a = l && l.achats && typeof l.achats === 'object' ? l.achats : {};
    for (const r of Object.values(a)) if (r && typeof r === 'object' && (r.compte || r.compteId)) poser(r.compte, r.compteId, '', via);
  }
  return [...vus.values()];
}

// Le tableau « Kops : N comptes, N achats lus, N à relier » (à relier = rangées vues SANS identité : « ouvre la commande »).
// ═══════════════════════════════════════════════════════════════════════════
// QUI LIT L'OUTIL (7 déc., Julien : « fait une intermediaire » ; « juste comme ca si la petite marche pas grande on perd
// pas de temps ») — la GRANDE (l'extension VRM) ou la PETITE (« VRM Kops ») : une seule à la fois, le tour `kops_lecteur`
// (vinted-sync-extension/background.js `tiersDecisionTour`). Un tour sans battement depuis 4 min est libre : l'autre reprend.
// row : { qui, bat, depuis, secours } projetés de la ligne ; `null` (pas su) ⇒ `null` ; aucune ligne ⇒ { qui: '' }.
export const TOUR_KOPS_MS = 4 * 60 * 1000;
export function lecteurKops(row, maintenant = Date.now()) {
  if (row === null || row === undefined) return row === null ? null : undefined;
  const r = row && typeof row === 'object' ? row : {};
  const qui = r.qui === 'petite' || r.qui === 'grande' ? r.qui : '';
  const bat = Number(r.bat) || 0;
  const lit = !!qui && bat > maintenant - TOUR_KOPS_MS && bat <= maintenant + 60000;
  return { qui, lit, secours: lit && qui === 'grande' && (r.secours === true || r.secours === 'true'), depuis: Number(r.depuis) || null, bat: bat || null };
}

export function resumeTiers(lignes, via = 'kops') {
  if (!Array.isArray(lignes)) return null;
  const L = lignes.filter((l) => viaDeLigne(l && l.id) === via);
  const achats = achatsDeLignesTiers(L) || {};
  const comptes = comptesDeLignesTiers(L) || [];
  const aRelier = L.reduce((n, l) => Math.max(n, Number(l && l.ecartes && l.ecartes['sans-identite']) || 0), 0);
  const maj = L.map((l) => Date.parse((l && l.capturedAt) || '') || 0).reduce((a, b) => Math.max(a, b), 0) || null;
  const ad = comptesAdressesKops(L, via) || { rangs: [], doubles: [], comptesDoubles: [] };
  const derniere = L.slice().sort((a, b) => (Date.parse((b && b.capturedAt) || '') || 0) - (Date.parse((a && a.capturedAt) || '') || 0))[0];
  const lecteur = derniere && (derniere.lecteur === 'petite' || derniere.lecteur === 'grande') ? derniere.lecteur : '';
  return { lignes: L.length, comptes: comptes.length, achats: Object.keys(achats).length, aRelier, maj, lecteur, adresses: ad.rangs, doubles: ad.doubles, comptesDoubles: ad.comptesDoubles };
}

// ═══════════════════════════════════════════════════════════════════════════
// L'E-MAIL DE CHAQUE COMPTE D'ACHAT (7 déc., Julien : « si email pour dire quoi est relier a quoi »)
// ═══════════════════════════════════════════════════════════════════════════
// L'outil montre l'adresse e-mail de chacun de ses comptes d'achat (ceux qu'il a achetés) : elle est GARDÉE et sert
// d'IDENTITÉ EXACTE, jamais d'une ressemblance :
//   · compte de l'outil ↔ compte d'achat de VRM : le MÊME identifiant Vinted (jamais le pseudo, jamais l'adresse seule) ;
//   · compte ↔ e-mails Vinted reçus par VRM : c'est l'adresse de RÉCEPTION qui décide (CLAUDE.md §5) — l'adresse du compte
//     est rangée dans `vinted_account_emails` { uid: adresse } (ce que le serveur lit pour savoir de quel compte vient un
//     e-mail) et déclarée dans SON registre `vrm_email_owners` comme une adresse qu'il a déclarée lui-même ;
//   · adresse EXACTE : minuscules, sans espace, rien d'autre (« Ju.Lien@X.fr » = « ju.lien@x.fr », « julien@x.fr » ≠) ;
//   · la même adresse vue sur DEUX comptes, ou deux adresses pour un même compte ⇒ RIEN n'est relié, et c'est dit ;
//   · une adresse déjà posée sur un AUTRE compte, ou la boîte collective de VRM ⇒ rien ; une adresse déjà posée n'est jamais
//     remplacée ; l'adresse d'un autre vendeur n'est jamais reprise (le serveur met en quarantaine une adresse déclarée par
//     deux vendeurs : elle ne change pas de main).
const RE_EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}$/;
export const adresseExacte = (v) => { if (typeof v !== 'string') return ''; const t = v.trim().toLowerCase(); return t.length <= 254 && !/\s/.test(t) && RE_EMAIL.test(t) ? t : ''; };

// lignes : [{ id, comptes, achats }] ⇒ { liens: [{ adresse, id, pseudo, via }], doubles: [adresse], comptesDoubles: [id|pseudo] } ;
// `null` (pas su) ⇒ `null`.
export function liensAdressesKops(lignes) {
  if (!Array.isArray(lignes)) return null;
  // Un compte = son identifiant Vinted ; un pseudo seul rejoint l'identifiant du même pseudo (même règle que comptesDeLignesTiers).
  const comptes = new Map();   // cle ⇒ { id, pseudo, via, adresses: Set }
  const pseudoVersId = new Map();
  for (const l of lignes) {
    if (!ligneTiersLue(l && l.id)) continue;
    const via = viaDeLigne(l && l.id) || 'outil';
    const c = l && l.comptes && typeof l.comptes === 'object' ? l.comptes : {};
    for (const e of Object.values(c)) {
      if (!e || typeof e !== 'object') continue;
      const id = /^\d{1,20}$/.test(String(e.id || '')) ? String(e.id) : '';
      const pseudo = RE_PSEUDO.test(String(e.pseudo || '')) && !/@/.test(String(e.pseudo)) ? String(e.pseudo) : '';
      if (id && pseudo) pseudoVersId.set(pseudo.toLowerCase(), id);
      const cle = id ? 'id:' + id : pseudo ? 'p:' + pseudo.toLowerCase() : '';
      if (!cle) continue;
      const x = comptes.get(cle) || { id, pseudo, via, adresses: new Set() };
      if (!x.pseudo && pseudo) x.pseudo = pseudo;
      const a = adresseExacte(e.email); if (a) x.adresses.add(a);
      comptes.set(cle, x);
    }
  }
  for (const [cle, x] of [...comptes]) {
    if (!cle.startsWith('p:')) continue;
    const id = pseudoVersId.get(cle.slice(2));
    if (!id || !comptes.has('id:' + id)) continue;
    for (const a of x.adresses) comptes.get('id:' + id).adresses.add(a);
    comptes.delete(cle);
  }
  const parAdresse = new Map();
  const comptesDoubles = [];
  for (const [cle, x] of comptes) {
    if (x.adresses.size > 1) { comptesDoubles.push(x.id || x.pseudo); continue; }
    for (const a of x.adresses) { const l = parAdresse.get(a) || []; l.push(cle); parAdresse.set(a, l); }
  }
  const liens = [], doubles = [];
  for (const [a, cles] of parAdresse) {
    if (cles.length !== 1) { doubles.push(a); continue; }
    if (estAdresseCollectrice(a)) continue;
    const x = comptes.get(cles[0]);
    liens.push({ adresse: a, id: x.id || '', pseudo: x.pseudo || '', via: x.via });
  }
  return { liens: liens.sort((p, q) => p.adresse.localeCompare(q.adresse)), doubles: doubles.sort(), comptesDoubles: comptesDoubles.sort() };
}

// `vinted_account_emails` { uid: adresse } complété (jamais remplacé) par les liens dont l'identifiant Vinted est lu.
// Rend { mapping, ajoutes: [{ uid, adresse }], conflits: [{ uid, adresse, autre }] } — `mapping` est le MÊME objet si rien ne change.
export function emailsComptesAvecKops(mapping, liens) {
  const m = mapping && typeof mapping === 'object' ? mapping : {};
  const ajoutes = [], conflits = [];
  let out = m;
  for (const l of Array.isArray(liens) ? liens : []) {
    if (!l || !/^\d{1,20}$/.test(String(l.id || '')) || !adresseExacte(l.adresse)) continue;
    const uid = String(l.id);
    if (out[uid]) continue;                                     // une adresse posée n'est jamais remplacée
    const autre = conflitAdresseCompte(out, uid, l.adresse);
    if (autre) { conflits.push({ uid, adresse: l.adresse, autre }); continue; }
    if (out === m) out = { ...m };
    out[uid] = l.adresse;
    ajoutes.push({ uid, adresse: l.adresse });
  }
  return { mapping: out, ajoutes, conflits };
}

// Les adresses à DÉCLARER dans son registre de réception (`vrm_email_owners.adresses`) : celles des liens qui n'y sont
// pas encore (comparées exactes). `registre` null (pas lu) ⇒ null : rien n'est écrit sur une lecture ratée.
export function adressesADeclarer(registre, liens) {
  if (!registre || typeof registre !== 'object') return null;
  const deja = new Set(Object.keys(registre).map((k) => adresseExacte(k) || String(k).trim().toLowerCase()));
  const out = [];
  for (const l of Array.isArray(liens) ? liens : []) {
    const a = adresseExacte(l && l.adresse);
    if (!a || deja.has(a) || estAdresseCollectrice(a)) continue;
    deja.add(a);
    out.push({ adresse: a, label: ('Kops · ' + (l.pseudo || l.id || '')).slice(0, 60) });
  }
  return out;
}

// « tel compte ↔ telle adresse ↔ N achats » : un rang par compte qui a une adresse (ou dont l'adresse est en double).
export function comptesAdressesKops(lignes, via = 'kops') {
  if (!Array.isArray(lignes)) return null;
  const L = lignes.filter((l) => viaDeLigne(l && l.id) === via);
  const r = liensAdressesKops(L) || { liens: [], doubles: [], comptesDoubles: [] };
  const achats = Object.values(achatsDeLignesTiers(L) || {});
  const nAchats = (id, pseudo) => achats.filter((a) => (id && a.compteId === id) || (!a.compteId && pseudo && a.compte && a.compte.toLowerCase() === pseudo.toLowerCase())).length;
  return { rangs: r.liens.map((l) => ({ ...l, nAchats: nAchats(l.id, l.pseudo) })), doubles: r.doubles, comptesDoubles: r.comptesDoubles };
}

// ⚠️ (29 déc., lot kops-achats — Julien : « il faut bien que tu suives le statut avec le numéro de suivi ») LES N° DE SUIVI DES ACHATS
// KOPS À SUIVRE CHEZ LE TRANSPORTEUR. MESURÉ (base, lecture seule) : 492 achats lus sur Kops portaient un n° de suivi, 6 seulement
// étaient lus chez le transporteur — la sélection du serveur (api/_lib/transporteurs-lecture.js `lireBaseTransp`) ne connaissait
// que les e-mails, les suivis Vinted et les n° saisis. Un achat Kops lu « en route » le restait donc tant que sa page n'était pas
// relue. L'app publie ici, dans SA ligne `kops_asuivre` (au nom du vendeur), la liste compacte { s: n°, c: transporteur lu, tx } des
// achats Kops encore en chemin (ni annulés, ni remboursés, ni finalisés), par IDENTITÉ (le n° écrit sur CET achat par l'outil) ; le
// serveur la lit en scalaires (`data->suivis`, jamais `select=data`) et les suit comme un suivi Vinted. `null` (achats pas lus) ⇒ rien.
export const ID_KOPS_ASUIVRE = 'kops_asuivre';
export const KOPS_ASUIVRE_MAX = 400;
const ETATS_FINIS = new Set(['annule', 'rembourse', 'termine']);
export function suivisKopsASuivre(achats, etatDe = (r) => etatKops(r).etat) {
  if (!achats || typeof achats !== 'object') return null;
  const out = [], vus = new Set();
  const recs = Object.values(achats).filter((r) => r && r.via === 'kops' && r.suivi)
    .sort((a, b) => (Date.parse(b.commandee || '') || 0) - (Date.parse(a.commandee || '') || 0) || String(a.cle).localeCompare(String(b.cle)));
  for (const r of recs) {
    const s = String(r.suivi).replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (!/^[A-Z0-9]{8,24}$/.test(s) || vus.has(s)) continue;
    const e = typeof etatDe === 'function' ? etatDe(r) : '';
    if (ETATS_FINIS.has(e)) continue;
    vus.add(s);
    const o = { s };
    const c = String(r.transporteur || '').trim().slice(0, 40); if (c) o.c = c;
    if (/^\d{5,20}$/.test(String(r.tx || ''))) o.tx = String(r.tx);
    out.push(o);
    if (out.length >= KOPS_ASUIVRE_MAX) break;
  }
  return out;
}
