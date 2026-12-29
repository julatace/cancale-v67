// ═════════════════════════════════════════════════════════════════════════════
//  LES FAVORIS, TOUT VOIR ET MIEUX CHOISIR (17 déc. 2026, lot favoris-app-17dec)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « Messages favoris : je veux que ce soit beaucoup mieux dans l'application, sur téléphone et sur ordi,
// qu'on puisse voir absolument tout depuis l'application. On doit pouvoir mieux sélectionner pour envoyer des messages aux
// favoris. »
//
// RÈGLE PURE (aucune lecture, aucun rendu, aucune langue) — l'écran : ./Centre.jsx et ./FeuilleEcrire.jsx.
//  1. LES PERSONNES (Vinted) : chaque favori de l'aperçu, avec ce que VRM SAIT, jamais deviné :
//       · l'état du message — la règle de ./pilote.js (`vuePilote`) : envoyé (relu), en cours, en file (et l'heure du prochain
//         quand la file la donne), pas parti (sa raison LUE dans la file ou l'aperçu), déjà contacté, à vérifier, indisponible,
//         jamais envoyé (« à écrire ») ;
//       · l'offre faite (`offreFaite` de l'aperçu) et son RÉSULTAT, lu dans ce que l'extension publie (`favoris_reponses_*` :
//         `r` réponse, `oa` notre offre acceptée, `ob` l'acheteur a fait SON offre) — relié PAR IDENTITÉ (annonce + acheteur, §5),
//         sinon rien n'est dit.
//  2. LES ARTICLES : les personnes groupées par annonce ; les autres sites, en NOMBRES seulement (Leboncoin et eBay ne disent
//     pas qui ; Vestiaire garde les pseudos dans le navigateur) — « pas fourni par <site> », jamais une personne inventée.
//  3. LES FILTRES : site, compte, article, « depuis », déjà écrit ou pas, prix (de … à …).
//  4. LA SÉLECTION : seulement des favoris « à écrire » (cochables), d'UN compte, 15 au plus par envoi (la borne de l'extension
//     et du serveur, `FAVORIS_CARTE_MAX`) ; « Tout sélectionner » prend les premiers du filtre et DIT combien restent.
//  5. L'OFFRE : la règle de l'extension (`offreFavoriDetail`, background.js) recopiée ici pour la DIRE avant l'envoi : le prix au %
//     choisi, REMONTÉ au plancher (prix mini, sinon SA règle générale) s'il tombe dessous ; plancher ≥ prix de l'annonce ⇒ ni offre
//     ni message pour cette personne ; (23 déc.) sans plancher (ni prix mini ni règle générale) ⇒ pas d'offre. Jamais SOUS le plancher.
//     `scripts/audit-favoris-centre.cjs` EXÉCUTE la vraie fonction de background.js et compare.
//  6. LE RYTHME : SA cadence (`vinted_cadence`, défauts 20–60 s, 15/h) dite en mots, et la durée estimée par la MÊME formule que
//     l'extension (`estimerFinSerie`, exécutée et comparée par l'audit). Rien ne change dans les plafonds ni les défauts.
// ═════════════════════════════════════════════════════════════════════════════
import { PILOTE_MAX } from './pilote.js';
import { prixOffreFavori } from '../favorisMessage.js';
import { plancherBaisse } from '../reglesAuto.js';

export const FC_MAX = PILOTE_MAX;                               // 15 : la borne d'un envoi (jamais relevée ici)
export const FC_SITES = Object.freeze(['vinted', 'vestiaire', 'leboncoin', 'ebay']);
export const FC_DEPUIS = Object.freeze({ tout: 0, h24: 864e5, j7: 7 * 864e5, j30: 30 * 864e5 });
export const FC_FILTRES_DEFAUT = Object.freeze({ site: 'tous', article: '', depuis: 'tout', ecrit: 'tous', prixMin: null, prixMax: null, q: '' });
// Le temps d'UN favori pour l'extension (ouverture, écriture, envoi) — `FAVORI_DUREE_MS` de background.js (l'audit compare).
export const FC_DUREE_FAVORI_MS = 15000;
// Les défauts de SA cadence quand rien n'est posé — `RA_CADENCE_DEFAUT` de background.js et de src/reglagesAutoLigne.js.
export const FC_CADENCE_DEFAUT = Object.freeze({ favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60, repubJour: 30 });   // 23 déc. : + repubJour (30 par défaut), la même que RA_CADENCE_DEFAUT
// « Plus prudent » : 2 à 4 min (`RYTHMES_FAVORIS.prudent`, api/_lib/favoris-file.js).
export const FC_PRUDENT = Object.freeze({ pauseMin: 120, pauseMax: 240 });

const str = (v) => String(v == null ? '' : v);
const nombre = (v) => (v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v) : null);
const RAISONS_DEJA = ['conversation_deja_contactee', 'conversation_existante'];

// La raison d'un « pas parti » : celle de la file (la plus fraîche), sinon celle de l'aperçu. '' si aucune n'est lue.
function raisonDe(x, j) {
  const r = str(j && j.raison) || str(x && x.pasEnvoye) || str(x && x.raisonEnvoi) || str(x && x.raison);
  return /^[a-z_]{2,40}$/.test(r) ? r : '';
}

// Les envois PUBLIÉS par l'extension (`favoris_reponses_{uid}_{nav}` : { id, e: [...] }), pour CE compte, indexés par annonce.
export function envoisParAnnonce(rows, uid) {
  const out = new Map();
  if (!Array.isArray(rows)) return out;
  const vus = new Set();
  for (const r of rows) {
    const m = /^favoris_reponses_(\d{1,20})_[A-Za-z0-9-]{1,64}$/.exec(str(r && r.id));
    if (!m || m[1] !== str(uid) || !Array.isArray(r.e)) continue;
    for (const e of r.e) {
      if (!e || e.i == null) continue;
      const k = `${e.t}:${e.i}:${e.a || ''}`;
      if (vus.has(k)) continue; vus.add(k);
      const i = str(e.i);
      if (!out.has(i)) out.set(i, []);
      out.get(i).push(e);
    }
  }
  return out;
}
// Le résultat d'UN contact, par identité : l'envoi de CETTE annonce à CET acheteur (acheteur lu des deux côtés), sinon rien.
// 'offreAcceptee' (notre offre acceptée) · 'offreAcheteur' (il a fait SON offre après) · 'reponse' (il a répondu) · '' (rien de lu).
export function resultatDe(envois, itemId, acheteurId) {
  const L = envois instanceof Map ? envois.get(str(itemId)) || [] : [];
  if (!acheteurId) return '';
  const e = L.filter((x) => str(x.a) === str(acheteurId)).sort((a, b) => (Number(b.t) || 0) - (Number(a.t) || 0))[0];
  if (!e) return '';
  if (e.oa) return 'offreAcceptee';
  if (e.ob) return 'offreAcheteur';
  if (Number(e.r) > 0) return 'reponse';
  return '';
}

// LES PERSONNES d'un compte Vinted. `p` : la sortie de `vuePilote` ; `apercu`, `vue` : les mêmes lectures ; `nums` :
// `vinted_annonce_numeros` (le N° par annonce, identité). Une personne = un favori (une notification).
export function personnesVinted({ p, apercu, vue, uid, compte = '', reponses = null, nums = null } = {}) {
  if (!p || !Array.isArray(p.lignes)) return [];
  const brut = new Map((apercu && Array.isArray(apercu.tous) ? apercu.tous : []).filter((x) => x && x.id).map((x) => [str(x.id), x]));
  const jobs = new Map((vue && Array.isArray(vue.jobs) ? vue.jobs : []).filter((j) => j && j.notificationId).map((j) => [str(j.notificationId), j]));
  const envois = envoisParAnnonce(reponses, uid);
  // L'heure du PROCHAIN envoi n'appartient qu'au premier « en file » (la file ne la donne que pour lui).
  const prochain = vue && vue.active && Number(vue.prochain) > 0 ? Number(vue.prochain) : null;
  let premierFile = true;
  return dedoublerFavoris(p.lignes.map((l) => {
    const x = brut.get(l.id) || {};
    const j = jobs.get(l.id) || null;
    const etat = l.etat;
    let vers = null;
    if (etat === 'attente' && premierFile) { vers = prochain; premierFile = false; }
    const acheteurId = /^[1-9]\d{0,19}$/.test(str(x.acheteurId)) ? str(x.acheteurId) : '';
    const fiche = nums && l.itemId && nums[l.itemId] ? nums[l.itemId] : null;
    return {
      cle: `vinted:${str(uid)}:${l.id}`, id: l.id, site: 'vinted', uid: str(uid), compte: str(compte || uid), itemId: l.itemId,
      titre: l.titre, photo: l.photo, prix: l.prix, pseudo: l.pseudo, taille: str(x.taille), recu: l.recu, etat, heure: l.heure, vers,
      raison: etat === 'pas' || etat === 'verifier' || etat === 'indispo' || (etat === 'deja' && !RAISONS_DEJA.includes(raisonDe(x, j))) ? raisonDe(x, j) : '',
      offre: l.offre, offreFaite: x.offreFaite === true || !!(j && j.offre), resultat: resultatDe(envois, l.itemId, acheteurId),
      ecrit: etat === 'envoye' || etat === 'deja', cochable: l.cochable === true, aConfirmer: l.aConfirmer === true, acheteurId, num: fiche && fiche.numero != null ? str(fiche.numero) : '',
    };
  }));
}
// 29 déc. (capture de Julien : « hele_rdgs » deux fois sur le même article, le 19 et le 20 nov.) — UNE personne, UN article, UNE
// rangée. Vinted envoie une notification à chaque « J'aime » (aimé, retiré, ré-aimé) : la même personne revenait deux fois. Identité :
// l'article (`itemId`) + la personne (son numéro porté par la notification, sinon son pseudo Vinted, jamais un titre). On garde le
// favori le PLUS RÉCENT ; si un AUTRE favori du même couple a déjà un état de contact (envoyé, en file, en cours, déjà en conversation,
// à vérifier, exclu), c'est cet état qui est dit et la rangée n'est plus cochable (jamais deux messages au même couple).
const ETATS_CONTACT = ['envoye', 'cours', 'attente', 'deja', 'verifier', 'exclu'];
const cleCouple = (x) => { const qui = x.acheteurId ? 'n:' + x.acheteurId : x.pseudo ? 'p:' + str(x.pseudo).trim().toLowerCase() : ''; return x.itemId && qui ? `${x.uid}:${x.itemId}:${qui}` : ''; };
export function dedoublerFavoris(lignes) {
  const out = [], parCle = new Map();
  for (const x of lignes || []) {
    const k = cleCouple(x);
    if (!k) { out.push(x); continue; }
    const a = parCle.get(k);
    if (!a) { parCle.set(k, { i: out.length, l: [x] }); out.push(x); continue; }
    a.l.push(x);
    const recent = a.l.reduce((m, y) => ((Number(y.recu) || 0) > (Number(m.recu) || 0) ? y : m), a.l[0]);
    const contact = a.l.find((y) => ETATS_CONTACT.includes(y.etat));
    out[a.i] = contact && contact !== recent
      ? { ...recent, etat: contact.etat, heure: contact.heure, vers: contact.vers, raison: contact.raison, ecrit: contact.ecrit, cochable: false, offreFaite: contact.offreFaite, resultat: contact.resultat || recent.resultat, doublons: a.l.length - 1 }
      : { ...recent, doublons: a.l.length - 1 };
  }
  return out;
}

// LES ARTICLES : les personnes groupées par annonce (Vinted), puis les annonces des autres sites (nombres seulement).
// `autres` : [{ site, id, titre, photo, prix, favoris (nombre lu | null), compte, num, prevenues }] (Vestiaire, Leboncoin, eBay).
export function articlesFavoris(personnes, autres = []) {
  const parCle = new Map();
  for (const x of personnes || []) {
    const k = `${x.site}:${x.uid}:${x.itemId || x.id}`;
    if (!parCle.has(k)) parCle.set(k, { cle: k, site: x.site, uid: x.uid, compte: x.compte, itemId: x.itemId, titre: x.titre, photo: x.photo, prix: x.prix, num: x.num, personnes: [], qui: 'lu', favoris: 0, aEcrire: 0, dernier: null });
    const a = parCle.get(k);
    a.personnes.push(x); a.favoris += 1; if (x.cochable) a.aEcrire += 1;
    if (!a.titre && x.titre) a.titre = x.titre;
    if (x.recu && (!a.dernier || x.recu > a.dernier)) a.dernier = x.recu;
  }
  const out = [...parCle.values()];
  for (const o of autres || []) {
    if (!o || !FC_SITES.includes(o.site) || o.site === 'vinted' || o.id == null) continue;
    const n = nombre(o.favoris);
    if (!(n > 0)) continue;                         // un « 0 » ou « pas su » ne fait pas un article de favoris
    out.push({ cle: `${o.site}:${str(o.compte)}:${str(o.id)}`, site: o.site, uid: str(o.compte), compte: str(o.compte), itemId: str(o.id), titre: str(o.titre), photo: str(o.photo),
      prix: nombre(o.prix), num: str(o.num), personnes: [], qui: o.site === 'vestiaire' ? 'navigateur' : 'pasFourni', favoris: n, prevenues: nombre(o.prevenues), aEcrire: 0, dernier: nombre(o.dernier) });
  }
  return out.sort((a, b) => (b.aEcrire - a.aEcrire) || ((b.dernier || 0) - (a.dernier || 0)) || (b.favoris - a.favoris) || a.cle.localeCompare(b.cle));
}

// LES FILTRES (personnes Vinted). Le compte est choisi en amont (une lecture par compte, un envoi par compte).
export function filtrerPersonnes(personnes, f = FC_FILTRES_DEFAUT, maintenant = Date.now()) {
  const F = { ...FC_FILTRES_DEFAUT, ...(f || {}) };
  const dt = FC_DEPUIS[F.depuis] || 0;
  const min = nombre(F.prixMin), max = nombre(F.prixMax);
  const q = str(F.q).trim().toLowerCase();
  return (personnes || []).filter((x) => {
    if (F.site !== 'tous' && x.site !== F.site) return false;
    if (F.article && `${x.site}:${x.uid}:${x.itemId || x.id}` !== F.article) return false;
    if (dt && !(x.recu && maintenant - x.recu <= dt)) return false;      // date pas lue ⇒ pas « depuis 24 h » (jamais devinée)
    if (F.ecrit === 'non' && !x.cochable) return false;
    if (F.ecrit === 'oui' && !x.ecrit) return false;
    if (min != null && !(x.prix != null && x.prix >= min)) return false;
    if (max != null && !(x.prix != null && x.prix <= max)) return false;
    if (q && ![x.titre, x.pseudo, x.num].some((s) => str(s).toLowerCase().includes(q))) return false;
    return true;
  });
}
// Les articles des AUTRES sites passent les filtres qui ont un sens pour eux (site, prix, recherche) ; « déjà écrit » et
// « depuis » ne s'y appliquent pas (aucune personne lue) : filtrés sur « non », ils sortent.
export function filtrerArticles(articles, f = FC_FILTRES_DEFAUT, personnesVisibles = null) {
  const F = { ...FC_FILTRES_DEFAUT, ...(f || {}) };
  const vis = personnesVisibles ? new Set(personnesVisibles.map((x) => x.cle)) : null;
  const min = nombre(F.prixMin), max = nombre(F.prixMax);
  const q = str(F.q).trim().toLowerCase();
  return (articles || []).map((a) => {
    if (F.site !== 'tous' && a.site !== F.site) return null;
    if (a.site === 'vinted') {
      const ps = vis ? a.personnes.filter((x) => vis.has(x.cle)) : a.personnes;
      return ps.length ? { ...a, personnes: ps } : null;
    }
    if (F.article && a.cle !== F.article) return null;
    if (F.ecrit !== 'tous' || F.depuis !== 'tout') return null;
    if (min != null && !(a.prix != null && a.prix >= min)) return null;
    if (max != null && !(a.prix != null && a.prix <= max)) return null;
    if (q && ![a.titre, a.num].some((s) => str(s).toLowerCase().includes(q))) return null;
    return a;
  }).filter(Boolean);
}

// LA SÉLECTION. `choix` : Set de clés (`vinted:uid:id`). Toucher une personne : cochable seulement, d'UN compte, 15 au plus.
// Rend { choix, refus } — refus : '' · 'pasCochable' · 'autreCompte' · 'plein'.
export function basculerChoix(choix, personne) {
  const s = new Set(choix instanceof Set ? choix : []);
  if (!personne || !personne.cochable) return { choix: s, refus: 'pasCochable' };
  if (s.has(personne.cle)) { s.delete(personne.cle); return { choix: s, refus: '' }; }
  const autre = [...s].find((k) => k.split(':')[1] !== personne.uid);
  if (autre) return { choix: s, refus: 'autreCompte' };
  if (s.size >= FC_MAX) return { choix: s, refus: 'plein' };
  s.add(personne.cle);
  return { choix: s, refus: '' };
}
// « Tout sélectionner » DANS le filtre : les cochables visibles (dans l'ordre de la liste), du compte de la sélection (sinon du
// premier visible), 15 au plus. Rend { choix, pris, restent } — `restent` : les cochables visibles laissés pour un autre envoi.
export function toutSelectionner(visibles, choix = new Set()) {
  const s = new Set(choix instanceof Set ? choix : []);
  const cochables = (visibles || []).filter((x) => x && x.cochable);
  const uid = s.size ? [...s][0].split(':')[1] : (cochables[0] ? cochables[0].uid : '');
  const duCompte = cochables.filter((x) => x.uid === uid);
  for (const x of duCompte) { if (s.size >= FC_MAX) break; s.add(x.cle); }
  const pris = duCompte.filter((x) => s.has(x.cle)).length;
  return { choix: s, pris, restent: cochables.length - pris };
}
// « Choisir cet article » : ses personnes à écrire (même règle, même borne).
export function choisirArticle(article, choix = new Set()) {
  return toutSelectionner(article && Array.isArray(article.personnes) ? article.personnes : [], choix);
}
// Les personnes choisies, dans l'ordre de la liste (jamais une clé qui n'est plus cochable).
export function personnesChoisies(personnes, choix) {
  const s = choix instanceof Set ? choix : new Set();
  return (personnes || []).filter((x) => x.cochable && s.has(x.cle)).slice(0, FC_MAX);
}

// ── L'OFFRE : la règle de l'extension (background.js `offreFavoriDetail`), sans lecture — le plancher est passé. ─────────────
// <favoris-offre-plancher> (comparée à la vraie fonction par scripts/audit-favoris-centre.cjs)
export function offreDetail(prixAnnonce, offre, plancher) {
  const p0 = prixOffreFavori(prixAnnonce, offre);
  if (!p0) return { raison: 'offre_prix_inconnu' };
  const pl = plancher && Number.isInteger(plancher.c) ? plancher : null;
  const base = Math.round(Number(p0) * 100);
  if (!pl) return { raison: 'offre_sans_plancher', base: base / 100, de: null };
  let c = base;
  if (c < pl.c) c = pl.c;
  if (c >= Math.round(Number(prixAnnonce) * 100)) return { raison: 'offre_sous_plancher', base: base / 100, de: pl ? pl.de : null };
  return { prix: (c / 100).toFixed(2), base: base / 100, remontee: c !== base, de: pl ? pl.de : null };
}
// </favoris-offre-plancher>
// Le plancher d'une annonce Vinted, par SA fiche (identité : l'annonce → `vinted_annonce_numeros[itemId]`) — la règle de la
// baisse et des favoris (`plancherBaisse` : prix mini, sinon SA règle générale sur le prix de l'annonce, sinon null).
export function plancherDe(itemId, fiches, regle, prix) {
  const f = fiches && itemId ? fiches[str(itemId)] : null;
  const p = Number(String(prix == null ? '' : prix).replace(',', '.'));
  return plancherBaisse(f || {}, { prixC: Number.isFinite(p) && p > 0 ? Math.round(p * 100) : null, regle: regle || null });
}
// L'offre RÉGLÉE de l'aperçu (`apercu.reglages`) : { mode, valeur, arrondi } ou null (aucune offre réglée).
export function offreReglee(reglages) {
  const r = reglages && typeof reglages === 'object' ? reglages : null;
  if (!r || !r.offreMode) return null;
  const valeur = r.offreMode === 'pct' ? Number(r.pourcentage) : Number(r.offreValeur);
  if (!(Number.isFinite(valeur) && valeur > 0)) return null;
  return { mode: str(r.offreMode), valeur, arrondi: r.arrondi === true };
}
// LA FEUILLE « ÉCRIRE » : pour chaque personne choisie, ce qui partira. `taux` : le % choisi dans la feuille (1–90) ou null
// (l'offre de SES réglages, telle quelle). Rend { lignes, partent (ids), sansMessage (ids), remontees, sansPlancher }.
export function composer({ choisis, taux = null, reglees = null, fiches = null, regle = null } = {}) {
  const offre = taux != null ? { mode: 'pct', valeur: Number(taux), arrondi: false } : reglees;
  const lignes = [];
  for (const x of choisis || []) {
    if (!offre) { lignes.push({ cle: x.cle, id: x.id, part: true, offre: null }); continue; }
    const d = offreDetail(x.prix, offre, plancherDe(x.itemId, fiches, regle, x.prix));
    // Le prix illisible ⇒ l'extension ne fait ni offre ni message (`offre_prix_inconnu`) ; plancher ≥ prix ⇒ idem.
    lignes.push({ cle: x.cle, id: x.id, part: !!d.prix, offre: d.prix ? Number(d.prix) : null, base: d.base != null ? d.base : null, remontee: !!d.remontee, de: d.de || null, raison: d.raison || '' });
  }
  return {
    lignes, avecOffre: !!offre,
    partent: lignes.filter((l) => l.part).map((l) => l.id),
    sansMessage: lignes.filter((l) => !l.part).map((l) => l.id),
    remontees: lignes.filter((l) => l.remontee).length,
    sansPlancher: lignes.filter((l) => l.part && l.offre != null && !l.de).length,
  };
}

// ── LE RYTHME, EN MOTS : SA cadence (jamais changée ici). `cadence` : `cadenceDe(vinted_cadence, uid)` (src/reglagesAutoLigne.js).
export function cadenceAffichee(cadence, prudent = false) {
  const c = { ...FC_CADENCE_DEFAUT, ...(cadence && typeof cadence === 'object' ? cadence : {}) };
  const pm = prudent ? FC_PRUDENT.pauseMin : Number(c.pauseMin), px = prudent ? FC_PRUDENT.pauseMax : Number(c.pauseMax);
  const ok = Number.isFinite(pm) && Number.isFinite(px) && px > pm;
  return { pauseMin: ok ? pm : FC_CADENCE_DEFAUT.pauseMin, pauseMax: ok ? px : FC_CADENCE_DEFAUT.pauseMax,
    parHeure: Number(c.favorisHeure) > 0 ? Math.floor(Number(c.favorisHeure)) : FC_CADENCE_DEFAUT.favorisHeure,
    actionsHeure: Number(c.actionsHeure) > 0 ? Math.floor(Number(c.actionsHeure)) : FC_CADENCE_DEFAUT.actionsHeure,
    parJour: Number(c.parJour) > 0 ? Math.floor(Number(c.parJour)) : null };
}
// <favoris-fin-serie> la formule de background.js `estimerFinSerie` (l'audit l'exécute et compare)
export function finSerie({ reste, maintenant, prochain, pauseMin, pauseMax, parHeure } = {}) {
  const n = Math.max(0, Math.floor(Number(reste) || 0));
  if (!n) return null;
  const t0 = Math.max(Number(maintenant) || 0, Number(prochain) || 0);
  const moy = ((Math.max(0, Number(pauseMin) || 20) + Math.max(0, Number(pauseMax) || 60)) / 2) * 1000 + FC_DUREE_FAVORI_MS;
  const h = Math.max(1, Math.floor(Number(parHeure) || 15));
  const tranches = Math.floor((n - 1) / h);
  return Math.round(t0 + moy * (n - 1) + FC_DUREE_FAVORI_MS + tranches * Math.max(0, 3600000 - moy * h));
}
// </favoris-fin-serie>
// La durée d'un envoi de N messages, en minutes entières (≥ 1), avec la cadence affichée.
export function dureeEnvoi(n, cadence, maintenant = 0) {
  const c = cadenceAffichee(cadence);
  const fin = finSerie({ reste: n, maintenant, prochain: 0, pauseMin: c.pauseMin, pauseMax: c.pauseMax, parHeure: c.parHeure });
  return fin == null ? null : Math.max(1, Math.round((fin - maintenant) / 60000));
}

// Le geste à faire pour un « pas parti » (une clé courte ; l'écran la traduit). Inconnue ⇒ « regarder la conversation ».
const GESTES = {
  onglet_vinted: 'onglet', compte_vinted_absent: 'onglet', compte_vinted_different: 'onglet', extension_indisponible: 'extension', session_extension: 'extension',
  texte_interdit: 'texte', texte_refuse: 'texte', variable_manquante: 'texte', offre_annonce_demande: 'texte',
  pause_vinted: 'attendre', vinted_frein: 'attendre', vinted_robot: 'attendre', quota_extension: 'attendre', notification_pas_trouvee: 'attendre',
  element_introuvable: 'relancer', fil_non_relu: 'relancer', ecran_inactif: 'relancer', trop_tard: 'relancer', tout_arrete: 'relancer', autorisation_expiree: 'relancer',
  telephone_a_verifier: 'telephone', offre_sous_plancher: 'plancher', offre_sans_plancher: 'plancher', sous_prix_mini: 'plancher', offre_garde_prix: 'plancher', vrm_muet: 'attendre', exclusion_pas_sue: 'attendre', offre_prix_inconnu: 'regarder', offre_apres_message: 'offreMain',
  acheteur_a_repondu: 'repondre', article_vendu: 'rien', annonce_indisponible: 'rien', conversation_refusee: 'rien', favori_trop_ancien: 'rien', favori_plus_3_semaines: 'rien',
};
export function gesteRaison(raison) { return GESTES[str(raison)] || 'regarder'; }
