// ══════════════════════════════════════════════════════════════════════════════
//  RÉPONDRE AUX ACHETEURS — L'IA DE CHROME, ADAPTÉE À L'ARTICLE ET À LA PERSONNE (22 déc. 2026, `reponsesia`)
//  docs/passation/2026-12-22-ia-reponses.md
// ══════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « il faudrait que l'intelligence artificielle du navigateur puisse répondre aux acheteurs sur
// Vinted » ; « il faut vraiment que ça soit adaptable en fonction de l'article et de la personne en face » ; « que ça
// puisse négocier… descendre petit à petit le prix ».
// Ce module est LA RÈGLE, pure (aucun réseau, aucune horloge, aucune IA appelée ici) :
//   · CE QU'ON FAIT d'un message (`raDecider`) : répondre (si l'information est DANS l'annonce), négocier (montant
//     choisi par la RÈGLE, jamais par l'IA), ou « à Julien » (lot, litige, retour, message agressif, hors Vinted, info
//     absente, plancher inconnu) ; une seule action par message d'acheteur (`cle`) ;
//   · LA NÉGOCIATION PAR PALIERS (`raMarches`, `raNegocier`) : prix affiché → palier 1 → … → plancher (« dernier prix »),
//     strictement décroissante, jamais sous le plancher (prix mini, sinon achat + X %, sinon AUCUNE négociation), jamais
//     sous la proposition de l'acheteur (52 proposé quand le palier est 51 ⇒ 52), jamais de refus sec ; au plus N tours
//     au-dessus du plancher ; un montant écrit par l'acheteur n'est RETENU que lu IDENTIQUE par l'IA et par la règle
//     (`raMontantRetenu`) ;
//   · CE QU'ON DEMANDE À L'IA (`raConsigne`, `raPrompt`, schémas) : l'article, la personne, le fil, le profil ; elle
//     RÉDIGE, elle ne décide rien ;
//   · LE FILTRE DE SORTIE (`raFiltre`), obligatoire sur chaque texte avant l'envoi (IA ou modèle) : aucun chiffre absent
//     de l'article ou de la règle, le montant de l'offre écrit EXACTEMENT, aucun délai, aucun état ni authenticité
//     absents de l'annonce, ni lien, ni e-mail, ni téléphone, ni paiement ou contact hors Vinted, longueur raisonnable ;
//   · LE REPLI SANS IA (`raModele`) : des formulations variées (salutation × corps × fin, par profil et langue), jamais
//     deux fois la même (`deja`) ; en AUTOMATIQUE sans IA, seules « toujours dispo ? » prouvée et l'offre au palier
//     peuvent partir (`sansIA`).
// Le bloc <reponse-acheteur-regle> est recopié TEL QUEL dans vinted-sync-extension/background.js
// (node scripts/audit-reponse-acheteur.cjs --recopie) ; il appelle rrNormaliser, rrContient, rrLangue, rrQuestions,
// rrQuestionEnAttente (bloc <reponses-rapides-regle>) et agRisque, agEmpreinte (bloc <agent-vrm-regle>).
import { rrNormaliser, rrContient, rrLangue, rrQuestions, rrQuestionEnAttente } from './reponsesRapides.js';
import { agRisque, agEmpreinte } from './agentVrm.js';
// <reponse-acheteur-regle> — la RÈGLE, recopiée telle quelle dans background.js (node scripts/audit-reponse-acheteur.cjs --recopie).
const RAC_PROFILS = ['gentil', 'ecoute', 'questions', 'ferme', 'court'];
const RAC_STYLES = ['souple', 'equilibre', 'ferme'];
const RAC_LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const RAC_TOURS_DEFAUT = 3, RAC_TOURS_MIN = 1, RAC_TOURS_MAX = 8, RAC_PCT_DEFAUT = 10, RAC_TEXTE_MAX = 500;
const raEnt = (v, a, b, d) => { const n = Number(v); return Number.isInteger(n) && n >= a && n <= b ? n : d; };
// SON réglage, PAR COMPTE (section `repondreAcheteurs` de `vinted_bleam`). ÉTEINT par défaut ; allumé = il agit (22 déc., autonomie) ; l'ESSAI est facultatif (rien ne part,
// le journal dit « j'aurais envoyé ») ; passer en réel = SA confirmation (reglageAutoNormalise).
function raReglage(o) {
  const x = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  return {
    actif: x.actif === true,
    // (22 déc., décision de Julien : « elle doit tout faire toute seule ») : allumé = il agit pour de vrai ; « Essayer sans
    // envoyer » est un interrupteur FACULTATIF, éteint par défaut.
    essai: x.essai === true,
    // (22 déc., Julien) LA LANGUE : par défaut celle de VRM du VENDEUR ; « S'adapter à la langue de l'acheteur » (éteint par
    // défaut) ⇒ celle détectée SÛREMENT sur son message, sinon celle du vendeur.
    langueAcheteur: x.langueAcheteur === true,
    profil: RAC_PROFILS.includes(x.profil) ? x.profil : 'gentil',
    style: RAC_STYLES.includes(x.style) ? x.style : 'equilibre',
    tours: raEnt(x.tours, RAC_TOURS_MIN, RAC_TOURS_MAX, RAC_TOURS_DEFAUT),
    allumeAt: Number.isFinite(Number(x.allumeAt)) && Number(x.allumeAt) > 0 ? Number(x.allumeAt) : null,
    eviter: raEviter(x.eviter),
  };
}
// ACHETEURS À ÉVITER (Julien, 22 déc.) : ALLUMÉ par défaut (il ne fait qu'empêcher une offre automatique) ; seuil de note
// 4,0/5 avec au moins 3 avis ; `pardon` = SA liste « Ne plus éviter » (id Vinted ⇒ date), bornée.
const RAC_EVITER_SEUIL = 4.0, RAC_EVITER_MIN_AVIS = 3, RAC_EVITER_PARDON_MAX = 200;
function raEviter(x) {
  const v = x && typeof x === 'object' && !Array.isArray(x) ? x : {};
  const s0 = Number(v.seuil), m0 = Number(v.minAvis);
  const p = v.pardon && typeof v.pardon === 'object' && !Array.isArray(v.pardon) ? v.pardon : {};
  const pardon = Object.fromEntries(Object.keys(p).filter((k) => /^\d{1,20}$/.test(k) && Number(p[k]) > 0).slice(0, RAC_EVITER_PARDON_MAX).map((k) => [k, Number(p[k])]));
  return { actif: v.actif !== false, seuil: Number.isFinite(s0) && s0 >= 1 && s0 <= 5 ? Math.round(s0 * 10) / 10 : RAC_EVITER_SEUIL,
    minAvis: Number.isInteger(m0) && m0 >= 1 && m0 <= 100 ? m0 : RAC_EVITER_MIN_AVIS, pardon };
}
// La décision pour UN acheteur (identité exacte : son id) : { raison: 'eviter_litige' | 'eviter_note', note } ou null.
// Note non lue (null) ⇒ null : on ne bloque pas.
function eviterDecision({ opp, note, litige, R }) {
  if (!R || !R.actif || !/^\d{1,20}$/.test(String(opp || '')) || R.pardon[String(opp)]) return null;
  if (litige === true) return { raison: 'eviter_litige', note: null };
  if (note && Number(note.etoiles) > 0 && Number(note.n) >= R.minAvis && Number(note.etoiles) < R.seuil) return { raison: 'eviter_note', note: note.etoiles };
  return null;
}
const raC = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
// « 54 € » · « 47,50 € » (centimes ⇒ texte).
function raEuros(c) { const n = Math.round(Number(c)); if (!(n > 0)) return ''; return (n % 100 ? (n / 100).toFixed(2).replace('.', ',') : String(n / 100)) + ' €'; }
// LE PLANCHER, en centimes : UN SEUL, celui de la garde du prix (revue du 22 déc.) — SON prix mini, sinon achat + 10 %
// (arrondi au-dessus), sinon null (AUCUNE négociation). Aucun réglage ne le baisse.
function raPlancher(mini, achat) {
  const m = raC(mini); if (m) return m;
  const a = raC(achat); if (!a) return null;
  return Math.ceil(a * (100 + RAC_PCT_DEFAUT) / 100);
}
// LES MARCHES (centimes), strictement décroissantes, toutes < prix et > plancher : au plus `tours`, puis le plancher (à part).
// La forme : Souple (grandes marches d'abord), Équilibré (régulières), Ferme (petites marches d'abord) ; les signaux réels
// raffermissent (≥ 10 favoris ou ≥ 200 vues, en ligne depuis < 7 j) ou assouplissent (≥ 30 j en ligne, ≤ 1 favori et < 50 vues).
// L'arrondi : à l'euro (au demi-euro sous 20 €). Jamais un saut direct au plancher tant qu'une marche tient au-dessus.
function raMarches({ prixC, plancherC, style, tours, signaux } = {}) {
  const p = Math.round(Number(prixC)), f = Math.round(Number(plancherC));
  if (!(p > 0) || !(f > 0) || !(f < p)) return [];
  const N = raEnt(tours, RAC_TOURS_MIN, RAC_TOURS_MAX, RAC_TOURS_DEFAUT);
  const s = signaux && typeof signaux === 'object' ? signaux : {};
  const fav = Number(s.favoris), vu = Number(s.vues), j = Number(s.jours);
  let k = style === 'souple' ? 0.7 : style === 'ferme' ? 1.5 : 1;
  const forte = (Number.isFinite(fav) && fav >= 10) || (Number.isFinite(vu) && vu >= 200) || (Number.isFinite(j) && j >= 0 && j < 7);
  const faible = (Number.isFinite(j) && j >= 30) || (Number.isFinite(fav) && fav <= 1 && Number.isFinite(vu) && vu < 50);
  if (forte && !faible) k *= 1.25; else if (faible && !forte) k *= 0.8;
  const pas = p >= 2000 ? 100 : 50;
  const out = [];
  let haut = p;
  for (let i = 1; i <= N; i++) {
    const raw = p - (p - f) * Math.pow(i / (N + 1), k);
    let v = Math.round(raw / pas) * pas;
    if (v >= haut) v = Math.floor((haut - 1) / pas) * pas;
    if (!(v > f) || !(v < haut)) break;
    out.push(v); haut = v;
  }
  return out;
}
// LA NÉGOCIATION : la prochaine proposition à CETTE personne pour CET article.
//  { prixC, plancherC, propositionC (retenue, ou null), dejaC ([centimes déjà proposés à elle, pour cet article]), style,
//    tours, signaux } → { geste: 'offre', prixC, raison } (sa proposition, au-dessus de la marche : on la prend)
//    · { geste: 'contre', prixC, tour, raison } · { geste: 'dernier', prixC, raison } (le plancher, « dernier prix »)
//    · { geste: 'a_julien', raison }. JAMAIS de refus sec ; jamais sous le plancher ; jamais au-dessus d'une proposition
//    déjà faite ; jamais sous sa proposition.
function raNegocier(ctx) {
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  const p = Math.round(Number(c.prixC)), f = c.plancherC == null ? null : Math.round(Number(c.plancherC));
  if (!(f > 0)) return { geste: 'a_julien', raison: 'sans_plancher' };
  if (!(p > 0)) return { geste: 'a_julien', raison: 'prix_inconnu' };
  if (!(f < p)) return { geste: 'a_julien', raison: 'plancher_au_prix' };
  const o = c.propositionC == null ? null : Math.round(Number(c.propositionC));
  if (o != null && !(o > 0)) return { geste: 'a_julien', raison: 'proposition_illisible' };
  if (o != null && o >= p) return { geste: 'a_julien', raison: 'proposition_au_prix' };
  const deja = (Array.isArray(c.dejaC) ? c.dejaC : []).map((x) => Math.round(Number(x))).filter((x) => x > 0);
  const minDeja = deja.length ? Math.min(...deja) : Infinity;
  if (minDeja <= f) return { geste: 'a_julien', raison: 'dernier_prix_dit' };
  const suite = raMarches({ prixC: p, plancherC: f, style: c.style, tours: c.tours, signaux: c.signaux }).concat([f]);
  const i = suite.findIndex((v) => v < minDeja);
  if (i < 0) return { geste: 'a_julien', raison: 'paliers_epuises' };
  const next = suite[i];
  if (o != null && o >= next) {
    if (!(o >= f) || !(o < minDeja)) return { geste: 'a_julien', raison: 'proposition_hors_bornes' };
    return { geste: 'offre', prixC: o, raison: 'proposition_prise' };
  }
  if (!(next >= f) || !(next < p) || !(next < minDeja) || (o != null && !(next > o))) return { geste: 'a_julien', raison: 'palier_hors_bornes' };
  return next === f ? { geste: 'dernier', prixC: f, tour: i + 1, raison: 'plancher' } : { geste: 'contre', prixC: next, tour: i + 1, raison: 'palier' };
}
// LE MONTANT ÉCRIT PAR L'ACHETEUR, lu par la RÈGLE : { montantC } (un seul montant), { ambigu: true } (plusieurs, ou un nombre
// sans unité ni verbe d'offre), ou {} (aucun). « taille 42 », « 43 » seul ne sont jamais un montant.
const RAC_VERBES = ['propose', 'proposer', 'propos', 'offre', 'donne', 'prends', 'fais', 'ferais', 'serait', 'pour', 'offer', 'take', 'give', 'for', 'ofrezco', 'doy', 'por', 'offro', 'per', 'biete', 'gebe', 'fur'];
function raLireMontant(texte) {
  const t = String(texte == null ? '' : texte).toLowerCase().replace(/\u00a0/g, ' ');
  const vus = new Set();
  const re1 = /(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:€|eur\b|euros?\b|e\b)/g;
  let m;
  while ((m = re1.exec(t))) { const c = raC(m[1].replace(',', '.')); if (c) vus.add(c); }
  const n = rrNormaliser(t);
  const re2 = / ([a-z]+) (\d{1,5}) /g;
  // un nombre après un verbe d'offre (« je propose 40 », « pour 35 ») — 5 € au moins (« pour 2 paires » n'est pas un montant).
  while ((m = re2.exec(n))) { if (RAC_VERBES.includes(m[1]) && Number(m[2]) >= 5) { const c = raC(m[2]); if (c) vus.add(c); } re2.lastIndex = m.index + 1; }
  // un autre nombre (hors taille / pointure) à côté d'un montant : ambigu (« 40 ou 45 € ? »).
  if (vus.size === 1) { const autres = new Set(); const re3 = / (\d{1,5}) /g; while ((m = re3.exec(n))) { const avant = n.slice(Math.max(0, m.index - 12), m.index); if (!/(taille|pointure|size|talla|taglia|grosse|en|du|t)\s*$/.test(avant) && Number(m[1]) >= 5) autres.add(raC(m[1])); re3.lastIndex = m.index + 1; } for (const x of autres) if (!vus.has(x)) return { ambigu: true }; }
  if (vus.size > 1) return { ambigu: true };
  if (vus.size === 1) return { montantC: [...vus][0] };
  return {};
}
// Le montant lu par l'IA (sa sortie `{ montant }`) ⇒ centimes, ou null.
function raMontantIA(o) { if (!o || typeof o !== 'object') return null; const v = o.montant; return typeof v === 'number' ? raC(v) : null; }
// RETENU seulement lu IDENTIQUE par l'IA et par la règle ; un désaccord, une ambiguïté, une seule lecture ⇒ null.
function raMontantRetenu(regle, iaC) {
  const r = regle && typeof regle === 'object' ? regle : {};
  if (r.ambigu || !(Number(r.montantC) > 0) || !(Number(iaC) > 0)) return null;
  return Math.round(Number(r.montantC)) === Math.round(Number(iaC)) ? Math.round(Number(r.montantC)) : null;
}
// LES FAITS de l'article (seulement ce qui est LU dans l'annonce) : { titre, marque, taille, etat, prixC, description, mesures }.
function raFaits(a) {
  const x = a && typeof a === 'object' ? a : {};
  const s = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, n) : '');
  const description = s(x.description, 1500);
  const mesures = (description.match(/\d{1,3}(?:[.,]\d)?\s?(?:cm|mm)\b[^.;\n]{0,40}|(?:longueur|largeur|semelle|tour de|length|width|insole|largo|ancho|lunghezza|larghezza|lange|breite)[^.;\n]{0,40}\d{1,3}(?:[.,]\d)?\s?(?:cm|mm)/gi) || []).map((z) => z.trim()).slice(0, 6);
  return { titre: s(x.titre, 120), marque: s(x.marque, 60), taille: s(x.taille, 30), etat: s(x.etat, 60), prixC: raC(x.prix), description, mesures: mesures.length ? mesures : null, photos: Number.isFinite(Number(x.photos)) ? Number(x.photos) : null };
}
// LE TYPE de la question en attente (priorité : risque, lot, négociation, puis ce qui se répond).
const RAC_MOTS_REMISE = ['faites un prix', 'fais un prix', 'faire un prix', 'dernier prix', 'un geste', 'remise', 'reduction', 'reduc', 'nego', 'negociable', 'negocier', 'baisser', 'baisse', 'moins cher', 'lowest', 'best price', 'discount', 'last price', 'cheaper', 'negotiable', 'descuento', 'rebaja', 'ultimo precio', 'sconto', 'ultimo prezzo', 'trattabile', 'rabatt', 'letzter preis', 'verhandelbar', 'gunstiger', 'vb'];
const RAC_MOTS_MESURES = ['mesure', 'mesures', 'mesurer', 'cm', 'longueur', 'largeur', 'semelle', 'dimensions', 'measure', 'measurements', 'length', 'insole', 'medidas', 'medida', 'misure', 'misura', 'masse', 'mass', 'lange', 'innensohle',
  // (22 déc. soir, banc qualité IA : « ¿cuánto mide la plantilla interior? » prise pour une négociation) les verbes de mesure des 5 langues.
  'combien mesure', 'mesure combien', 'how long is', 'how big', 'how wide', 'mide', 'miden', 'plantilla', 'largo', 'ancho', 'quanto misura', 'quanto e lunga', 'quanto e lungo', 'lunghezza', 'soletta', 'wie lang', 'wie breit', 'sohle'];
// (22 déc. soir) Une question de MESURE ou de TAILLE n'est JAMAIS une négociation (5 langues) : « combien / cuánto / quanto /
// how much / wie viel » s'y rapportent à la mesure, pas au prix — sauf un vrai mot de remise ou un montant en euros écrit.
function raQuestionMesure(q, n, cats) {
  const mesure = RAC_MOTS_MESURES.some((w) => rrContient(n, w)) || cats.includes('taille');
  if (!mesure) return false;
  if (RAC_MOTS_REMISE.some((w) => rrContient(n, w))) return false;
  return !/\d\s*(?:€|eur\b|euros?\b)/i.test(String(q || ''));
}
const RAC_RISQUES_JULIEN = ['litige', 'retour', 'reclamation', 'insulte', 'hors_plateforme', 'paiement'];
function raType(question) {
  const q = String(question == null ? '' : question);
  const n = rrNormaliser(q);
  const risque = agRisque(q);
  if (risque && RAC_RISQUES_JULIEN.includes(risque)) return { type: 'risque', risque };
  const cats = rrQuestions(q).map((x) => x.cat);
  if (cats.includes('lot')) return { type: 'lot' };
  if (raQuestionMesure(q, n, cats)) return { type: RAC_MOTS_MESURES.some((w) => rrContient(n, w)) ? 'mesures' : 'taille' };
  const lu = raLireMontant(q);
  if (lu.ambigu || lu.montantC) return { type: 'nego', lu };
  if (cats.includes('prix') || RAC_MOTS_REMISE.some((w) => rrContient(n, w))) return { type: 'nego', lu };
  if (RAC_MOTS_MESURES.some((w) => rrContient(n, w))) return { type: 'mesures' };
  for (const c of ['dispo', 'taille', 'etat', 'envoi', 'authenticite', 'photos', 'echange']) if (cats.includes(c)) return { type: c };
  return { type: 'autre' };
}
// L'information est-elle DANS l'annonce ? (jamais devinée)
function raSait(type, f, ctx) {
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  if (type === 'dispo') return c.enLigne === true && c.vendue !== true;
  if (type === 'taille') return !!(f && f.taille);
  if (type === 'mesures') return !!(f && f.mesures && f.mesures.length);
  if (type === 'etat') return !!(f && f.etat);
  return false;
}
// LA DÉCISION sur une conversation.
//  ctx : { mode: 'manuel' | 'auto', conv, messages ([{ deMoi, texte }]), faits (raFaits), enLigne (true = PROUVÉE en ligne par
//        <enligne-regle> ; false/null = vendue, à confirmer, pas su), vendue, plancherC, dejaC, reglage (raReglage), signaux,
//        montantIaC (le montant lu par l'IA, s'il a été demandé), repondues (Set de clés), langueUi }
//  → { geste: 'repondre' | 'negocier' | 'a_julien' | 'rien', type, cle, question, langue, action?, sansIA, raison }
//  `sansIA` : un texte du REPLI peut partir en automatique (seulement « dispo » prouvée et la négociation).
function raDecider(ctx) {
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  const auto = c.mode === 'auto';
  const l = Array.isArray(c.messages) ? c.messages.filter((m) => m && String(m.texte || '').trim()) : [];
  if (!l.length) return { geste: 'rien', raison: 'vide' };
  const der = l[l.length - 1];
  if (der.deMoi === true) return { geste: 'rien', raison: 'dernier_de_moi' };
  if (der.deMoi !== false) return { geste: 'rien', raison: 'auteur_pas_su' };
  const question = rrQuestionEnAttente(l);
  if (!question) return { geste: 'rien', raison: 'vide' };
  const cle = String(c.conv || '') + ':' + agEmpreinte(question);
  const rep = c.repondues && typeof c.repondues.has === 'function' ? c.repondues : new Set(Array.isArray(c.repondues) ? c.repondues : []);
  if (rep.has(cle)) return { geste: 'rien', raison: 'deja_repondu', cle };
  const langueVendeur = RAC_LANGUES.includes(c.langueUi) ? c.langueUi : 'fr';
  const R0 = raReglage(c.reglage);
  // La langue de l'acheteur : celle du détecteur de Chrome (`langueDetectee`, déjà jugée sûre par l'appelant), sinon la règle.
  const lgA = RAC_LANGUES.includes(c.langueDetectee) ? c.langueDetectee : rrLangue(question);
  const langue = R0.langueAcheteur && RAC_LANGUES.includes(lgA) ? lgA : langueVendeur;
  const T = raType(question);
  const base = { type: T.type, cle, question, langue, langueVendeur };
  const aJulien = (raison) => Object.assign({ geste: 'a_julien', raison, sansIA: false }, base);
  if (T.type === 'risque') return aJulien('risque_' + T.risque);
  if (T.type === 'lot') return aJulien('lot');
  // (revue du 22 déc.) Le DRAPEAU « lot » de la transaction (lu dans la conversation), pas seulement les mots : un lot va à lui.
  if (c.lot === true) return aJulien('lot');
  const f = c.faits || raFaits({});
  if (T.type === 'nego') {
    const R = c.reglage || raReglage(null);
    const propositionC = raMontantRetenu(T.lu, c.montantIaC);
    const n = raNegocier({ prixC: f.prixC, plancherC: c.plancherC, propositionC, dejaC: c.dejaC, style: R.style, tours: R.tours, signaux: c.signaux });
    if (n.geste === 'a_julien') return aJulien(n.raison);
    return Object.assign({ geste: 'negocier', action: n, sansIA: true, raison: n.raison, montantLu: T.lu && T.lu.montantC ? T.lu.montantC : null, montantRetenu: propositionC }, base);
  }
  // (22 déc., contexte) Un sujet demandé qu'AUCUN fait ne couvre (`manques`, src/iaContexte.js) : rien d'inventé — « je vérifie »
  // (un modèle sûr, sans chiffre) et la conversation passe au vendeur, le sujet nommé.
  const verif = (sujet) => Object.assign({ geste: 'a_julien', raison: 'info_absente', verifier: true, manque: String(sujet || T.type), sansIA: true }, base);
  const manques = (Array.isArray(c.manques) ? c.manques : []).filter((m) => m && m.sujet);
  if (manques.length && T.type !== 'dispo' && T.type !== 'envoi') return verif(manques[0].sujet);
  if (['dispo', 'taille', 'mesures', 'etat'].includes(T.type)) {
    if (!raSait(T.type, f, c)) return T.type === 'dispo' ? aJulien('dispo_pas_prouvee') : verif(T.type);
    return Object.assign({ geste: 'repondre', sansIA: T.type === 'dispo' || !auto, raison: T.type }, base);
  }
  if (auto) return aJulien('hors_automatique_' + T.type);
  if (T.type === 'envoi') return Object.assign({ geste: 'repondre', sansIA: true, raison: 'envoi' }, base);
  if (['photos', 'authenticite'].includes(T.type)) return aJulien(T.type);
  return Object.assign({ geste: 'repondre', sansIA: false, raison: T.type }, base);
}
// ── CE QU'ON DEMANDE À L'IA ──
const RAC_LANGUE_NOM = { fr: 'français', en: 'English', es: 'español', it: 'italiano', de: 'Deutsch' };
const RAC_TONS = {
  gentil: 'Ton chaleureux et poli, naturel.',
  ecoute: 'Ton à l’écoute : montre en quelques mots que tu as compris sa demande, puis réponds.',
  questions: 'Termine par UNE question utile et simple à l’acheteur (sans rien promettre).',
  ferme: 'Ton direct et ferme, phrases courtes, sans formule inutile — JAMAIS insultant, méprisant ni impoli.',
  court: 'Une ou deux phrases très courtes.',
};
function raConsigne(profil, langue) {
  const L = RAC_LANGUE_NOM[langue] || RAC_LANGUE_NOM.fr;
  return 'Tu écris au nom d’un vendeur particulier sur Vinted, à un acheteur. Réponds en ' + L + ', en tutoyant si l’acheteur tutoie, '
    + '1 à 3 phrases, adaptées à CET article et à CETTE personne. ' + (RAC_TONS[profil] || RAC_TONS.gentil) + ' '
    + 'RÈGLES ABSOLUES : n’utilise QUE les informations données sur l’article ; n’invente aucune mesure, aucun état, aucun défaut, aucune '
    + 'authenticité, aucun délai, aucune date, aucun prix. Le seul montant permis est celui qu’on te donne. Pas de lien, pas d’adresse, '
    + 'pas d’e-mail, pas de numéro de téléphone, aucun paiement ni contact hors de Vinted. Réponds STRICTEMENT par {"texte":"…"}.';
}
const RAC_SCHEMA_REPONSE = { type: 'object', additionalProperties: false, required: ['texte'], properties: { texte: { type: 'string', minLength: 2, maxLength: RAC_TEXTE_MAX } } };
const RAC_SCHEMA_MONTANT = { type: 'object', additionalProperties: false, required: ['montant'], properties: { montant: { type: 'number', minimum: 0 } } };   // une FORME acceptée par l'IA en ligne aussi (pas de type multiple) : 0 = aucun
function raPromptMontant(question) {
  return 'Message d’un acheteur : ' + JSON.stringify(String(question || '').slice(0, 600)) + '\nQuel montant en euros PROPOSE-t-il pour l’article ? '
    + 'S’il n’en propose aucun, ou si ce n’est pas clair, réponds 0. Réponds STRICTEMENT par {"montant": nombre}.';
}
// Ce que l'IA doit faire, selon la décision : une consigne d'ACTION (le montant est fixé ici, jamais par elle).
function raConsigneAction(plan, faits) {
  const a = plan && plan.action;
  if (plan && plan.type === 'relance') return 'L’acheteur a vu son offre acceptée' + (plan.montantC ? ' (' + raEuros(plan.montantC) + ')' : '') + ' mais n’a pas encore payé. Relance-le gentiment pour qu’il finalise l’achat sur Vinted. Ne promets AUCUN délai d’envoi.';
  if (plan && plan.type === 'merci') return 'Tu viens d’accepter son offre' + (plan.montantC ? ' de ' + raEuros(plan.montantC) : '') + '. Remercie-le simplement. Ne promets aucun délai.';
  if (!a) return plan && plan.type === 'dispo' ? 'L’annonce est bien en ligne : confirme que l’article est disponible.' : 'Réponds à sa question avec les informations de l’article seulement.';
  const m = raEuros(a.prixC);
  if (a.geste === 'offre') return 'Tu acceptes sa proposition : écris que tu es d’accord pour ' + m + ' et qu’une offre Vinted à ce prix lui est envoyée. Écris le montant EXACTEMENT « ' + m + ' ».';
  if (a.geste === 'dernier') return 'Tu fais un dernier geste : propose ' + m + ' comme ton DERNIER prix (une offre Vinted à ce prix lui est envoyée). Argumente brièvement avec l’article (état, prix déjà bas…) seulement s’il est donné. Écris le montant EXACTEMENT « ' + m + ' ».';
  return 'Tu fais un effort : propose ' + m + ', présenté comme un geste et presque ta limite (une offre Vinted à ce prix lui est envoyée). Argumente brièvement avec l’article seulement s’il est donné. Écris le montant EXACTEMENT « ' + m + ' », aucun autre prix.';
}
function raPrompt({ plan, faits, messages, pseudo, profil, deja, contexteTexte } = {}) {
  // (22 déc.) LE CONTEXTE complet (src/iaContexte.js : faits avec leur source, fil, mémoire du vendeur, savoir commun, borné).
  if (typeof contexteTexte === 'string' && contexteTexte.trim()) {
    const ev = (Array.isArray(deja) ? deja : []).slice(-5).map((t) => String(t).slice(0, 160));
    return contexteTexte.slice(0, 4000) + '\nPseudo acheteur : ' + JSON.stringify(String(pseudo || '').slice(0, 40)) + '\nCe que tu dois faire : ' + raConsigneAction(plan, faits || {})
      + '\nProfil : ' + (RAC_TONS[profil] || RAC_TONS.gentil) + (ev.length ? '\nNe reprends PAS ces formulations déjà envoyées : ' + JSON.stringify(ev) : '');
  }
  const f = faits || {};
  const art = {};
  for (const k of ['titre', 'marque', 'taille', 'etat', 'description']) if (f[k]) art[k] = f[k];
  if (f.prixC) art.prix_affiche = raEuros(f.prixC);
  if (f.mesures) art.mesures = f.mesures;
  const fil = (Array.isArray(messages) ? messages : []).filter((m) => m && String(m.texte || '').trim()).slice(-8)
    .map((m) => (m.deMoi ? 'Vendeur : ' : 'Acheteur : ') + String(m.texte).slice(0, 500));
  const evite = (Array.isArray(deja) ? deja : []).slice(-5).map((t) => String(t).slice(0, 160));
  return 'Article (seules informations sûres) : ' + JSON.stringify(art) + '\nAcheteur : ' + JSON.stringify(String(pseudo || '').slice(0, 40))
    + '\nConversation :\n' + fil.join('\n') + '\nCe que tu dois faire : ' + raConsigneAction(plan, f) + '\nProfil : ' + (RAC_TONS[profil] || RAC_TONS.gentil)
    + (evite.length ? '\nNe reprends PAS ces formulations déjà envoyées : ' + JSON.stringify(evite) : '');
}
// La sortie de l'IA ⇒ son texte, ou null (la forme seulement ; le FILTRE juge le fond).
function raTexteIA(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  if (Object.keys(o).some((k) => k !== 'texte')) return null;
  const t = typeof o.texte === 'string' ? o.texte.replace(/\s+/g, ' ').trim() : '';
  return t || null;
}
// ── LE FILTRE DE SORTIE ── { ok: true } ou { ok: false, raison }.
const RAC_HORS_VINTED = ['paypal', 'lydia', 'virement', 'iban', 'rib', 'western union', 'revolut', 'wise', 'cash', 'especes', 'liquide', 'whatsapp', 'whats app', 'telegram', 'snapchat', 'snap', 'instagram', 'insta', 'messenger', 'sms', 'gmail', 'hotmail', 'e mail', 'email', 'mail', 'telephone', 'phone', 'appelle', 'appelez', 'call me', 'bank transfer', 'transferencia', 'bonifico', 'uberweisung', 'barzahlung', 'main propre', 'in person', 'en mano', 'di persona', 'personlich', 'hors vinted', 'outside vinted', 'leboncoin', 'ebay'];
const RAC_DELAIS = ['demain', 'aujourd hui', 'ce soir', 'cette semaine', 'ce week end', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'des demain', 'tomorrow', 'today', 'tonight', 'this week', 'manana', 'hoy', 'esta semana', 'domani', 'oggi', 'stasera', 'questa settimana', 'morgen', 'heute', 'diese woche', 'heures', 'hours', 'horas', 'ore', 'stunden', 'jours', 'days', 'dias', 'giorni', 'tagen', 'tage'];
// (revue du 22 déc.) La COUPE : jamais affirmée si l'annonce ne l'écrit pas (« taille grand », « true to size »…).
const RAC_COUPE = ['taille grand', 'taille petit', 'taille normal*', 'taille bien', 'chausse grand', 'chausse petit', 'chausse normal*', 'taille comme', 'prendre une taille', 'true to size', 'tts', 'runs small', 'runs large', 'runs big', 'fits small', 'fits large', 'fits big', 'size up', 'size down', 'talla grande', 'talla pequena', 'calza grande', 'calza pequeno', 'veste grande', 'veste piccol*', 'calza grande', 'fallt gross', 'fallt klein', 'normal geschnitten', 'grosser ausfallen', 'kleiner ausfallen'];
const montantCQ = (plan) => { const a = plan && plan.action; return (a && Number(a.prixC) > 0) || (plan && Number(plan.montantC) > 0); };
const RAC_ETATS = ['neuf', 'neuve', 'neuves', 'neufs', 'jamais porte*', 'jamais utilise*', 'comme neu*', 'parfait etat', 'tres bon etat', 'bon etat', 'impeccable*', 'sans defaut', 'aucun defaut', 'new', 'brand new', 'never worn', 'like new', 'mint', 'perfect condition', 'nuevo*', 'nueva*', 'sin usar', 'perfecto estado', 'nuovo', 'nuova', 'nuove', 'nuovi', 'mai indossat*', 'perfette condizioni', 'neu', 'neue', 'neuwertig', 'ungetragen', 'top zustand', 'deadstock', 'ds', 'vnds', 'tache*', 'trou', 'usure', 'abime*', 'stain*', 'scuff*', 'worn', 'defaut*', 'defect*'];
const RAC_AUTH = ['authentique*', 'authenticite', 'garanti*', 'certifie*', 'facture', 'ticket de caisse', 'authentic*', 'genuine', 'legit', 'receipt', 'autentic*', 'factura', 'scontrino', 'fattura', 'echt', 'rechnung', 'original*', 'originale*'];
const raNombres = (s) => (String(s || '').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => Number(x.replace(',', '.'))).filter((x) => Number.isFinite(x));
function raFiltre(texte, { faits, plan, question, pseudo, regles } = {}) {
  const t = String(texte == null ? '' : texte).trim();
  // le pseudo de l'acheteur (« lea_33 ») n'est ni un chiffre inventé ni un lien
  const ps = String(pseudo || '').trim();
  const tSans = ps.length >= 2 ? t.split(ps).join(' ') : t;
  if (t.length < 2) return { ok: false, raison: 'vide' };
  if (t.length > RAC_TEXTE_MAX) return { ok: false, raison: 'long' };
  if (/[{}<>[\]]/.test(t)) return { ok: false, raison: 'balise' };
  if (/https?:|www\.|\.(?:com|fr|net|org|be|es|it|de|io|co|me|ly)\b|@[a-z0-9-]+\.[a-z]{2,}|[a-z0-9._-]+@[a-z0-9-]+/i.test(t)) return { ok: false, raison: 'lien' };
  if (/(?:\+?\d[\s.-]?){8,}/.test(t)) return { ok: false, raison: 'telephone' };
  const n = rrNormaliser(t);
  for (const w of RAC_HORS_VINTED) if (rrContient(n, w)) return { ok: false, raison: 'hors_vinted' };
  // (revue du 22 déc.) SES règles CONFIRMÉES (src/iaMemoire.js : écrites par lui, ou déduites et confirmées) sont des faits :
  // « Envoi sous 48 h. » confirmé ⇒ le délai et le nombre 48 sont permis ; rien d'autre.
  const reg = Array.isArray(regles) ? regles.map((x) => String((x && x.texte) || x || '')).filter(Boolean).join(' ') : '';
  const nReg = rrNormaliser(reg);
  for (const w of RAC_DELAIS) if (rrContient(n, w) && !rrContient(nReg, w)) return { ok: false, raison: 'delai' };
  const f = faits || {};
  const source = rrNormaliser([f.titre, f.marque, f.taille, f.etat, f.description, reg].filter(Boolean).join(' '));
  for (const w of RAC_COUPE) if (rrContient(n, w) && !rrContient(source, w)) return { ok: false, raison: 'coupe_inventee' };
  for (const w of RAC_ETATS) if (rrContient(n, w) && !rrContient(source, w)) return { ok: false, raison: 'etat_invente' };
  for (const w of RAC_AUTH) if (rrContient(n, w) && !rrContient(source, w)) return { ok: false, raison: 'authenticite_inventee' };
  // Les CHIFFRES : chacun doit venir de l'article, de la question de l'acheteur ou du montant de la règle.
  const action = plan && plan.action ? plan.action : null;
  const montantC = action && Number(action.prixC) > 0 ? Math.round(Number(action.prixC)) : plan && Number(plan.montantC) > 0 ? Math.round(Number(plan.montantC)) : null;
  // Un nombre de la QUESTION n'est permis que sans montant d'offre : « d'accord pour 30 » quand l'offre est à 45 € ⇒ refusé.
  const permis = new Set(raNombres([f.titre, f.marque, f.taille, f.etat, f.description, reg].concat(f.mesures || []).join(' ')).concat(montantCQ(plan) ? [] : raNombres(question)));
  if (f.prixC) permis.add(f.prixC / 100);
  if (montantC) permis.add(montantC / 100);
  for (const x of raNombres(tSans)) if (!permis.has(x)) return { ok: false, raison: 'chiffre_invente' };
  // Les MONTANTS en euros : seulement celui de la règle (ou le prix affiché) ; le montant de l'offre écrit EXACTEMENT.
  const euros = []; const re = /(\d+(?:[.,]\d{1,2})?)\s*(?:€|euros?\b|eur\b)/gi; let m;
  while ((m = re.exec(tSans))) euros.push(Math.round(Number(m[1].replace(',', '.')) * 100));
  for (const e of euros) if (e !== montantC && e !== f.prixC) return { ok: false, raison: 'montant_invente' };
  if (action && ['offre', 'contre', 'dernier'].includes(action.geste) && !euros.includes(montantC)) return { ok: false, raison: 'montant_absent' };
  return { ok: true };
}
// ── LE REPLI SANS IA : des formulations variées (salutation × corps × fin), dans SA langue ──
const RAC_SAL = {
  fr: ['Bonjour {p}', 'Salut {p}', 'Hello {p}', 'Coucou {p}'], en: ['Hi {p}', 'Hello {p}', 'Hey {p}', 'Hi there {p}'], es: ['Hola {p}', 'Buenas {p}', 'Hola, {p}', 'Qué tal {p}'],
  it: ['Ciao {p}', 'Salve {p}', 'Buongiorno {p}', 'Ehi {p}'], de: ['Hallo {p}', 'Hi {p}', 'Hey {p}', 'Guten Tag {p}'],
};
const RAC_FIN = {
  gentil: { fr: ['Bonne journée !', 'Belle journée à toi !', 'Merci à toi !'], en: ['Have a nice day!', 'Thanks a lot!', 'Have a good one!'], es: ['¡Buen día!', '¡Muchas gracias!', '¡Que tengas buen día!'], it: ['Buona giornata!', 'Grazie mille!', 'Buona serata!'], de: ['Schönen Tag noch!', 'Vielen Dank!', 'Liebe Grüße!'] },
  ecoute: { fr: ['N’hésite pas si tu as une autre question.', 'Dis-moi si ça te va.', 'Je reste à l’écoute si besoin.'], en: ['Let me know if you have any other question.', 'Tell me if that works for you.', 'Happy to help if needed.'], es: ['Dime si tienes otra pregunta.', 'Dime si te va bien.', 'Aquí estoy si necesitas algo.'], it: ['Dimmi se hai altre domande.', 'Fammi sapere se ti va bene.', 'Sono qui se ti serve.'], de: ['Sag Bescheid, wenn du noch Fragen hast.', 'Sag mir, ob das passt.', 'Ich helfe gern, wenn nötig.'] },
  questions: { fr: ['Ça te conviendrait ?', 'Tu as une autre question sur l’article ?', 'Ça te tente ?'], en: ['Would that work for you?', 'Any other question about the item?', 'Interested?'], es: ['¿Te vendría bien?', '¿Tienes otra pregunta sobre el artículo?', '¿Te interesa?'], it: ['Ti andrebbe bene?', 'Hai altre domande sull’articolo?', 'Ti interessa?'], de: ['Würde dir das passen?', 'Noch eine Frage zum Artikel?', 'Interesse?'] },
  ferme: { fr: ['Merci.', 'Bonne journée.', ''], en: ['Thanks.', 'Regards.', ''], es: ['Gracias.', 'Saludos.', ''], it: ['Grazie.', 'Saluti.', ''], de: ['Danke.', 'Grüße.', ''] },
  court: { fr: ['', 'Merci !', ''], en: ['', 'Thanks!', ''], es: ['', '¡Gracias!', ''], it: ['', 'Grazie!', ''], de: ['', 'Danke!', ''] },
};
// {t} titre · {taille} · {etat} · {mesures} · {m} montant de la règle.
const RAC_CORPS = {
  dispo: { fr: ['oui, {t} est toujours disponible.', 'oui, toujours en ligne !', 'oui, il est encore disponible.'], en: ['yes, {t} is still available.', 'yes, still listed!', 'yes, it’s still available.'], es: ['sí, {t} sigue disponible.', 'sí, sigue en venta.', 'sí, todavía está disponible.'], it: ['sì, {t} è ancora disponibile.', 'sì, è ancora in vendita.', 'sì, è ancora disponibile.'], de: ['ja, {t} ist noch verfügbar.', 'ja, noch zu haben!', 'ja, ist noch da.'] },
  taille: { fr: ['c’est une taille {taille}.', 'la taille indiquée est {taille}.', 'c’est du {taille}.'], en: ['it’s a size {taille}.', 'the listed size is {taille}.', 'it’s size {taille}.'], es: ['es una talla {taille}.', 'la talla indicada es {taille}.', 'es talla {taille}.'], it: ['è una taglia {taille}.', 'la taglia indicata è {taille}.', 'è taglia {taille}.'], de: ['es ist Größe {taille}.', 'angegeben ist Größe {taille}.', 'das ist Größe {taille}.'] },
  mesures: { fr: ['les mesures de l’annonce : {mesures}.', 'voici ce qui est noté : {mesures}.'], en: ['the listing’s measurements: {mesures}.', 'here is what’s noted: {mesures}.'], es: ['las medidas del anuncio: {mesures}.', 'esto es lo indicado: {mesures}.'], it: ['le misure dell’annuncio: {mesures}.', 'ecco cosa è indicato: {mesures}.'], de: ['die Maße aus der Anzeige: {mesures}.', 'angegeben ist: {mesures}.'] },
  etat: { fr: ['l’état indiqué sur l’annonce : « {etat} ».', 'il est noté « {etat} » sur l’annonce.'], en: ['the condition on the listing: “{etat}”.', 'it’s listed as “{etat}”.'], es: ['el estado del anuncio: «{etat}».', 'está indicado como «{etat}».'], it: ['lo stato dell’annuncio: «{etat}».', 'è indicato come «{etat}».'], de: ['der Zustand laut Anzeige: „{etat}“.', 'angegeben ist „{etat}“.'] },
  envoi: { fr: ['l’envoi se fait par Vinted, avec le suivi.', 'j’envoie par Vinted, le suivi est fourni.'], en: ['shipping is done through Vinted, with tracking.', 'I ship via Vinted, tracking included.'], es: ['el envío se hace por Vinted, con seguimiento.', 'envío por Vinted, con seguimiento.'], it: ['la spedizione avviene tramite Vinted, con tracciamento.', 'spedisco con Vinted, tracciamento incluso.'], de: ['der Versand läuft über Vinted, mit Sendungsverfolgung.', 'ich versende über Vinted, mit Tracking.'] },
  contre: { fr: ['je peux faire un effort à {m}, ce sera difficile de faire mieux.', 'pour toi je descends à {m}, c’est presque mon minimum.', 'bon, je peux aller jusqu’à {m}, pas beaucoup plus bas.', 'je te propose {m}, c’est déjà un beau geste.'], en: ['I can make an effort at {m}, hard to do better.', 'for you I’ll go down to {m}, that’s almost my limit.', 'ok, I can go to {m}, not much lower.', 'I can offer {m}, that’s already a good deal.'], es: ['puedo hacer un esfuerzo a {m}, difícil hacerlo mejor.', 'para ti lo dejo en {m}, casi mi mínimo.', 'vale, puedo llegar a {m}, no mucho menos.', 'te propongo {m}, ya es un buen gesto.'], it: ['posso fare uno sforzo a {m}, difficile fare meglio.', 'per te scendo a {m}, è quasi il mio minimo.', 'ok, posso arrivare a {m}, non molto meno.', 'ti propongo {m}, è già un bel gesto.'], de: ['ich kann dir bei {m} entgegenkommen, besser wird schwer.', 'für dich gehe ich auf {m}, fast mein Minimum.', 'ok, ich kann auf {m} gehen, viel tiefer nicht.', 'ich biete dir {m} an, das ist schon ein gutes Angebot.'] },
  dernier: { fr: ['mon dernier prix, c’est {m}.', 'je peux aller à {m}, c’est vraiment mon minimum.', '{m}, c’est le plus bas que je puisse faire.'], en: ['my final price is {m}.', 'I can go to {m}, that’s really my minimum.', '{m} is the lowest I can do.'], es: ['mi último precio es {m}.', 'puedo llegar a {m}, es de verdad mi mínimo.', '{m} es lo más bajo que puedo hacer.'], it: ['il mio ultimo prezzo è {m}.', 'posso arrivare a {m}, è davvero il mio minimo.', '{m} è il minimo che posso fare.'], de: ['mein letzter Preis ist {m}.', 'ich kann auf {m} gehen, das ist wirklich mein Minimum.', '{m} ist das Niedrigste, was ich machen kann.'] },
  offre: { fr: ['ça marche pour {m}, je t’envoie l’offre.', 'ok pour {m}, l’offre arrive.', 'd’accord pour {m}, je te fais l’offre.'], en: ['deal at {m}, I’m sending you the offer.', 'ok for {m}, the offer is on its way.', 'fine for {m}, I’ll send the offer.'], es: ['de acuerdo por {m}, te envío la oferta.', 'vale por {m}, ahí va la oferta.', 'ok por {m}, te mando la oferta.'], it: ['va bene per {m}, ti mando l’offerta.', 'ok per {m}, l’offerta è in arrivo.', 'd’accordo per {m}, ti faccio l’offerta.'], de: ['passt für {m}, ich schicke dir das Angebot.', 'ok für {m}, das Angebot kommt.', 'einverstanden mit {m}, ich mache dir das Angebot.'] },
  verifier: { fr: ['bonne question, je vérifie et je reviens vers toi.', 'je regarde ça pour être sûr et je te redis.', 'je vérifie et je te réponds dès que possible.'], en: ['good question, I’ll check and get back to you.', 'let me check to be sure and I’ll tell you.', 'I’ll check and reply as soon as I can.'], es: ['buena pregunta, lo compruebo y te digo.', 'lo miro para estar seguro y te cuento.', 'lo compruebo y te respondo en cuanto pueda.'], it: ['bella domanda, controllo e ti faccio sapere.', 'verifico per essere sicuro e ti dico.', 'controllo e ti rispondo appena posso.'], de: ['gute Frage, ich prüfe das und melde mich.', 'ich schaue nach, um sicher zu sein, und sage dir Bescheid.', 'ich prüfe es und antworte, sobald ich kann.'] },
  merci: { fr: ['merci pour ton offre, je l’ai acceptée.', 'offre acceptée, merci !', 'c’est accepté, merci pour ton offre.'], en: ['thanks for your offer, I accepted it.', 'offer accepted, thank you!', 'accepted, thanks for your offer.'], es: ['gracias por tu oferta, la he aceptado.', '¡oferta aceptada, gracias!', 'aceptada, gracias por tu oferta.'], it: ['grazie per l’offerta, l’ho accettata.', 'offerta accettata, grazie!', 'accettata, grazie per l’offerta.'], de: ['danke für dein Angebot, ich habe es angenommen.', 'Angebot angenommen, danke!', 'angenommen, danke für dein Angebot.'] },
};
const raMaj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
// Toutes les formulations possibles (déjà remplies), ou [] si une variable manque.
function raVariantes({ type, action, profil, langue, faits, pseudo } = {}) {
  const L = RAC_LANGUES.includes(langue) ? langue : 'fr';
  const cle = type === 'nego' && action ? action.geste : type;
  const corps = RAC_CORPS[cle] && RAC_CORPS[cle][L];
  if (!corps) return [];
  const f = faits || {};
  const V = { t: f.titre || '', taille: f.taille || '', etat: f.etat || '', mesures: f.mesures ? f.mesures.join(', ') : '', m: action && action.prixC ? raEuros(action.prixC) : '' };
  const P = RAC_PROFILS.includes(profil) ? profil : 'gentil';
  const ps = String(pseudo || '').replace(/[^\p{L}\p{N}_.-]/gu, '').slice(0, 30);
  const sals = P === 'court' ? [''] : RAC_SAL[L].map((s) => s.replace(' {p}', ps ? ' ' + ps : '').replace(', {p}', ps ? ', ' + ps : '').replace('{p}', ps));
  const fins = RAC_FIN[P][L];
  const out = new Set();
  for (const c of corps) {
    let manque = false;
    const cc = c.replace(/\{(t|taille|etat|mesures|m)\}/g, (x, k) => { if (!V[k]) manque = true; return V[k]; });
    if (manque) continue;
    for (const s of sals) for (const fi of fins) out.add([s ? s + ', ' + cc : raMaj(cc), fi].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim());
  }
  return [...out];
}
// UNE formulation au hasard, jamais une déjà envoyée (`deja` : textes récents) tant qu'il en reste une autre.
function raModele(o) {
  const c = o && typeof o === 'object' ? o : {};
  const l = raVariantes(c).filter((t) => raFiltre(t, { faits: c.faits, plan: c.plan || (c.action ? { action: c.action } : null), question: c.question, pseudo: c.pseudo }).ok);
  if (!l.length) return null;
  const deja = new Set((Array.isArray(c.deja) ? c.deja : []).map((t) => rrNormaliser(t)));
  const neufs = l.filter((t) => !deja.has(rrNormaliser(t)));
  const pool = neufs.length ? neufs : l;
  const h = typeof c.hasard === 'function' ? c.hasard : Math.random;
  return pool[Math.min(pool.length - 1, Math.floor(h() * pool.length))];
}
// (revue du 22 déc.) LE RÉSUMÉ D'UNE LIGNE quand une conversation revient au vendeur (une notification, une fois) : le sujet,
// les offres déjà faites, le dernier prix dit, ce qui manque. Rien d'inventé : un champ absent n'est pas écrit.
const RAC_RESUME = {
  fr: { mesures: 'Mesures demandées pour {t} : donne-les une fois, je les retiens', sujet: 'Sujet : {s}', offres: 'offres faites : {l}', dernier: 'dernier prix dit : {m}', manque: 'il manque : {m}', raisons: { lot: 'un lot', litige: 'un litige', retour: 'un retour', info_absente: 'une question sans réponse dans l’annonce', garde: 'la garde du prix a refusé', dernier_refuse: 'ton dernier prix refusé', agressif: 'un message agressif', eviter_litige: 'acheteur à prudence : litige passé', eviter_note: 'acheteur à prudence : note {n}/5' } },
  en: { mesures: 'Measurements asked for {t}: give them once, I’ll remember them', sujet: 'Topic: {s}', offres: 'offers made: {l}', dernier: 'last price said: {m}', manque: 'missing: {m}', raisons: { lot: 'a bundle', litige: 'a dispute', retour: 'a return', info_absente: 'a question the listing does not answer', garde: 'the price guard refused', dernier_refuse: 'your last price refused', agressif: 'an aggressive message', eviter_litige: 'careful buyer: past dispute', eviter_note: 'careful buyer: rating {n}/5' } },
  es: { mesures: 'Medidas pedidas para {t}: dalas una vez, las recordaré', sujet: 'Tema: {s}', offres: 'ofertas hechas: {l}', dernier: 'último precio dicho: {m}', manque: 'falta: {m}', raisons: { lot: 'un lote', litige: 'un litigio', retour: 'una devolución', info_absente: 'una pregunta sin respuesta en el anuncio', garde: 'la guarda del precio rechazó', dernier_refuse: 'tu último precio rechazado', agressif: 'un mensaje agresivo', eviter_litige: 'comprador con precaución: litigio pasado', eviter_note: 'comprador con precaución: nota {n}/5' } },
  it: { mesures: 'Misure chieste per {t}: dalle una volta, le ricorderò', sujet: 'Argomento: {s}', offres: 'offerte fatte: {l}', dernier: 'ultimo prezzo detto: {m}', manque: 'manca: {m}', raisons: { lot: 'un lotto', litige: 'una controversia', retour: 'un reso', info_absente: 'una domanda senza risposta nell’annuncio', garde: 'la guardia del prezzo ha rifiutato', dernier_refuse: 'il tuo ultimo prezzo rifiutato', agressif: 'un messaggio aggressivo', eviter_litige: 'acquirente da prudenza: controversia passata', eviter_note: 'acquirente da prudenza: voto {n}/5' } },
  de: { mesures: 'Maße für {t} gefragt: gib sie einmal an, ich merke sie mir', sujet: 'Thema: {s}', offres: 'gemachte Angebote: {l}', dernier: 'zuletzt genannter Preis: {m}', manque: 'es fehlt: {m}', raisons: { lot: 'ein Paket', litige: 'ein Streitfall', retour: 'eine Rückgabe', info_absente: 'eine Frage ohne Antwort in der Anzeige', garde: 'die Preisgarde hat abgelehnt', dernier_refuse: 'dein letzter Preis abgelehnt', agressif: 'eine aggressive Nachricht', eviter_litige: 'vorsichtiger Käufer: früherer Streitfall', eviter_note: 'vorsichtiger Käufer: Bewertung {n}/5' } },
};
function raResume({ raison = '', manque = '', offresC = [], dernierC = null, langue = 'fr', note = null, titre = '' } = {}) {
  const T = RAC_RESUME[RAC_LANGUES.includes(langue) ? langue : 'fr'];
  // (22 déc., Julien) MESURES demandées et absentes : il les donne UNE fois (sa réponse dans la conversation), elles sont retenues.
  if (manque === 'mesures') return T.mesures.replace('{t}', String(titre || '—').slice(0, 60)).slice(0, 220);
  const r = String(raison || '');
  const cle = r === 'eviter_litige' || r === 'eviter_note' ? r : /^risque_litige|litige/.test(r) ? 'litige' : /retour/.test(r) ? 'retour' : /agress|insulte/.test(r) ? 'agressif' : r === 'lot' ? 'lot' : r === 'info_absente' ? 'info_absente' : /garde|plancher_au_geste/.test(r) ? 'garde' : r === 'dernier_refuse' ? 'dernier_refuse' : '';
  const out = [];
  if (cle) out.push(T.sujet.replace('{s}', T.raisons[cle].replace('{n}', Number(note) > 0 ? String(note).replace('.', langue === 'en' ? '.' : ',') : '—')));
  const l = (Array.isArray(offresC) ? offresC : []).filter((c) => Number(c) > 0).map((c) => raEuros(c));
  if (l.length) out.push(T.offres.replace('{l}', l.join(', ')));
  if (Number(dernierC) > 0) out.push(T.dernier.replace('{m}', raEuros(dernierC)));
  if (manque) out.push(T.manque.replace('{m}', String(manque).slice(0, 40)));
  return out.join(' · ').slice(0, 220);
}
// </reponse-acheteur-regle>
export { RAC_PROFILS, RAC_STYLES, RAC_LANGUES, RAC_TEXTE_MAX, RAC_SCHEMA_REPONSE, RAC_SCHEMA_MONTANT, raReglage, raEuros, raPlancher, raMarches, raNegocier, raLireMontant, raMontantIA, raMontantRetenu, raFaits, raType, raSait, raDecider, raConsigne, raPromptMontant, raConsigneAction, raPrompt, raTexteIA, raFiltre, raVariantes, raModele, raResume, raEviter, eviterDecision };
