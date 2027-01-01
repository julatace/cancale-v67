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
//     strictement décroissante, jamais sous le plancher (prix mini, sinon SA règle générale, sinon AUCUNE négociation — 23 déc. : l'achat + X % est RETIRÉ), jamais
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
import { rrNormaliser, rrContient, rrLangue, rrQuestions, rrQuestionEnAttente, rrRemerciement, rrHostile, rrCoupe, rrPointureDemandee } from './reponsesRapides.js';
import { agRisque, agEmpreinte } from './agentVrm.js';
// (22 déc., train ext 12) Les MOTS et les FORMULATIONS en 5 langues (données de langue, comme src/i18n/) : bloc <reponse-acheteur-langues>,
// recopié lui aussi tel quel dans background.js, juste avant <reponse-acheteur-regle> (node scripts/audit-reponse-acheteur.cjs --recopie).
import { RAC_LANGUE_MOTS_L, RAC_MOTS_ENVOI_L, RAC_MOTS_QUAND_L, RAC_MOTS_RESERVE_L, RAC_MOTS_COUPE_Q_L, RAC_MOTS_BOITE_L, RAC_MOTS_REMISE_L, RAC_MOTS_MESURES_L, RAC_HORS_VINTED_L, RAC_DELAIS_L, RAC_ETATS_L, RAC_AUTH_L, RAC_COUPE_L, RAC_SAL, RAC_FIN, RAC_CORPS, RAC_RESUME, RAC_ACCUSE_L, RAC_INTERRO_L, RAC_DEMANDE_L, RAC_POLITESSE_L, RAC_SYSTEME_L } from './i18n/reponsesAcheteurLangues.js';
// (train ext 14) SON RÉGLAGE (constantes, raReglage, raEviter) : bloc <reponse-acheteur-reglage> de src/reponseAcheteurReglage.js, recopié
// lui aussi avant la règle — léger, pour que l'app le lise au démarrage sans charger toute la règle.
import { RAC_PROFILS, RAC_STYLES, RAC_LANGUES, RAC_TOURS_DEFAUT, RAC_TOURS_MIN, RAC_TOURS_MAX, RAC_PCT_DEFAUT, RAC_TEXTE_MAX, raEnt, raReglage, raEviter, RAC_EVITER_SEUIL, RAC_EVITER_MIN_AVIS, RAC_EVITER_PARDON_MAX } from './reponseAcheteurReglage.js';
import { sansPrixMini } from './plancherPrix.js';   // (23 déc.) dans background.js : <plancher-prix-regle>
// <reponse-acheteur-regle> — la RÈGLE, recopiée telle quelle dans background.js (node scripts/audit-reponse-acheteur.cjs --recopie).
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
// LE PLANCHER, en centimes : UN SEUL, celui de la garde du prix (revue du 22 déc.) — SON prix mini, sinon SA règle générale
// (`regle` = vrm_regle_prix, sur le prix affiché `prix` en euros : `sansPrixMini`), sinon null (AUCUNE négociation).
// (23 déc., Julien) L'achat + 10 % est RETIRÉ ; aucun réglage de cette règle ne le baisse.
function raPlancher(mini, regle, prix) {
  const m = raC(mini); if (m) return m;
  const s = regle && typeof regle === 'object' ? sansPrixMini({ prixC: raC(prix), regle }) : null;
  return s ? s.c : null;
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
//    · { geste: 'au_vendeur', raison }. JAMAIS de refus sec ; jamais sous le plancher ; jamais au-dessus d'une proposition
//    déjà faite ; jamais sous sa proposition.
function raNegocier(ctx) {
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  const p = Math.round(Number(c.prixC)), f = c.plancherC == null ? null : Math.round(Number(c.plancherC));
  if (!(f > 0)) return { geste: 'au_vendeur', raison: 'sans_plancher' };
  if (!(p > 0)) return { geste: 'au_vendeur', raison: 'prix_inconnu' };
  if (!(f < p)) return { geste: 'au_vendeur', raison: 'plancher_au_prix' };
  const o = c.propositionC == null ? null : Math.round(Number(c.propositionC));
  if (o != null && !(o > 0)) return { geste: 'au_vendeur', raison: 'proposition_illisible' };
  if (o != null && o >= p) return { geste: 'au_vendeur', raison: 'proposition_au_prix' };
  const deja = (Array.isArray(c.dejaC) ? c.dejaC : []).map((x) => Math.round(Number(x))).filter((x) => x > 0);
  const minDeja = deja.length ? Math.min(...deja) : Infinity;
  if (minDeja <= f) return { geste: 'au_vendeur', raison: 'dernier_prix_dit' };
  // (26 déc., Julien : « s'ils arrivent à se mettre d'accord sur 50 ») une négociation d'offre en cours : un montant écrit au plancher ou
  // au-dessus est pris tout de suite, sans nouvelle marche.
  if (c.accord === true && o != null && o >= f && o < minDeja) return { geste: 'offre', prixC: o, raison: 'proposition_prise' };
  const suite = raMarches({ prixC: p, plancherC: f, style: c.style, tours: c.tours, signaux: c.signaux }).concat([f]);
  const i = suite.findIndex((v) => v < minDeja);
  if (i < 0) return { geste: 'au_vendeur', raison: 'paliers_epuises' };
  const next = suite[i];
  if (o != null && o >= next) {
    if (!(o >= f) || !(o < minDeja)) return { geste: 'au_vendeur', raison: 'proposition_hors_bornes' };
    return { geste: 'offre', prixC: o, raison: 'proposition_prise' };
  }
  if (!(next >= f) || !(next < p) || !(next < minDeja) || (o != null && !(next > o))) return { geste: 'au_vendeur', raison: 'palier_hors_bornes' };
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
// (27 déc., audit) LE PLUS HAUT montant qu'il a ÉCRIT (centimes, 0 = aucun), même mal compris (« 48 ou 47 € », « baisser à 48 ? ») : une
// contre-offre à ce montant ou dessous ferait perdre de l'argent au vendeur. Tailles, mesures, pourcentages, quantités : jamais.
function raHautEcrit(texte, prixC) {
  const t = String(texte == null ? '' : texte).toLowerCase().replace(/\u00a0/g, ' '), re = /(\d{1,5}(?:[.,]\d{1,2})?)(?![\d])\s*(€|(?:eur|euros?|e|cm|mm|kg|g|ans?|h|jours?|mois|x|fois|paires?|articles?)\b|%|\/)?/g;
  let haut = 0, m;
  while ((m = re.exec(t))) {
    const c = raC(m[1].replace(',', '.')); if (!c) continue;
    if (/^(?:€|eur|e$)/.test(m[2] || '')) { haut = Math.max(haut, c); continue; }
    if (m[2] || c < 500 || (Number(prixC) > 0 && c > prixC) || /(?:^|[^a-zà-ÿ])(?:taille|pointure|size|talla|taglia|größe|en|du|t)\s*$/.test(t.slice(Math.max(0, m.index - 12), m.index))) continue;
    haut = Math.max(haut, c);
  }
  return haut;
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
// (train ext 12) Les mots par langue (src/i18n/reponsesAcheteurLangues.js) mis à plat, plus les mots SANS langue (marques, « cm »).
const racMots = (parLangue, communs) => [...new Set([].concat(...RAC_LANGUES.map((l) => (parLangue && parLangue[l]) || []), communs || []))];
const RAC_MOTS_REMISE = /*#__PURE__*/ racMots(RAC_MOTS_REMISE_L);
const RAC_MOTS_MESURES = /*#__PURE__*/ racMots(RAC_MOTS_MESURES_L, ['cm']);
// (22 déc. soir) Une question de MESURE ou de TAILLE n'est JAMAIS une négociation (5 langues) : « combien / cuánto / quanto /
// how much / wie viel » s'y rapportent à la mesure, pas au prix — sauf un vrai mot de remise ou un montant en euros écrit.
function raQuestionMesure(q, n, cats) {
  const mesure = RAC_MOTS_MESURES.some((w) => rrContient(n, w)) || cats.includes('taille');
  if (!mesure) return false;
  if (RAC_MOTS_REMISE.some((w) => rrContient(n, w))) return false;
  return !/\d\s*(?:€|eur\b|euros?\b)/i.test(String(q || ''));
}
const RAC_RISQUES_JULIEN = ['litige', 'retour', 'reclamation', 'insulte', 'hors_plateforme', 'paiement', 'lien'];
// (30 déc., « l'IA doit vraiment répondre ») les mots que les réponses rapides ne couvrent pas (src/i18n/reponsesAcheteurLangues.js).
const RAC_MOTS_ENVOI = /*#__PURE__*/ racMots(RAC_MOTS_ENVOI_L);
// La langue par ses PETITS MOTS (au moins 2, et devant les autres) : sinon null — jamais devinée sur un mot.
function raLangueMots(q) {
  const n = rrNormaliser(q), sc = RAC_LANGUES.map((l) => [l, (RAC_LANGUE_MOTS_L[l] || []).filter((w) => rrContient(n, w)).length]).sort((a, b) => b[1] - a[1]);
  return sc[0][1] >= 2 && sc[0][1] > sc[1][1] ? sc[0][0] : null;
}
const RAC_MOTS_QUAND = /*#__PURE__*/ racMots(RAC_MOTS_QUAND_L);
const RAC_MOTS_RESERVE = /*#__PURE__*/ racMots(RAC_MOTS_RESERVE_L);
const RAC_MOTS_COUPE_Q = /*#__PURE__*/ racMots(RAC_MOTS_COUPE_Q_L);
const RAC_MOTS_BOITE = /*#__PURE__*/ racMots(RAC_MOTS_BOITE_L);
// Une POINTURE demandée en anglais, italien, allemand (« do you have it in 45? », « ce l'hai in 43? », « hast du sie in 44? ») :
// la règle des réponses rapides ne lit que « en / du / size… 43 ».
const raPointureIn = (n) => { const m = / (?:have|got|hai|avete|hast|habt|haben) .{0,24}?\bin (3[4-9]|4[0-9])(?: (5|½))? /.exec(n); return m ? m[1] + (m[2] ? ',5' : '') : ''; };
function raType(question) {
  const q = String(question == null ? '' : question);
  const n = rrNormaliser(q);
  // (30 déc.) UN LIEN dans le message de l'acheteur (« paie ici : http://… ») : jamais une réponse seule — l'arnaque la plus courante.
  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(?:com|fr|net|org|io|ly|me|app|example|link|site|xyz)\b\//i.test(q)) return { type: 'risque', risque: 'lien' };
  const risque = agRisque(q);
  if (risque && RAC_RISQUES_JULIEN.includes(risque)) return { type: 'risque', risque };
  // (30 déc.) Un paiement ou un contact HORS VINTED nommé par l'acheteur (Bizum, espèces, « fuera de Vinted »…) : à Julien, comme la garde de sortie.
  if (RAC_HORS_VINTED.some((w) => rrContient(n, w))) return { type: 'risque', risque: 'hors_plateforme' };
  // (23 déc., Julien : « les suggestions sont pas ouf ») un message hostile revient au vendeur (jamais une réponse de prix) ;
  // un remerciement appelle un merci (jamais « l'envoi se fait par Vinted ») ; une demande de PHOTO passe avant la mesure
  // (« une photo de la semelle ») ; une question de COUPE n'est pas une question de taille ; une POINTURE autre que la sienne.
  if (rrHostile(q)) return { type: 'risque', risque: 'insulte' };
  if (rrRemerciement(q)) return { type: 'remercie' };
  const cats = rrQuestions(q).map((x) => x.cat);
  if (cats.includes('lot')) return { type: 'lot' };
  if (cats.includes('photos') && !cats.includes('prix')) return { type: 'photos' };
  if (cats.includes('echange')) return { type: 'echange' };
  // (30 déc.) RÉSERVER : rien ne se promet seul (« je vérifie », le vendeur décide).
  if (RAC_MOTS_RESERVE.some((w) => rrContient(n, w))) return { type: 'reserve' };
  if (rrCoupe(q) || RAC_MOTS_COUPE_Q.some((w) => rrContient(n, w))) return { type: 'coupe' };
  { const p = rrPointureDemandee(q) || raPointureIn(n); if (p) return { type: 'pointure', pointure: p }; }
  if (raQuestionMesure(q, n, cats)) return { type: RAC_MOTS_MESURES.some((w) => rrContient(n, w)) ? 'mesures' : 'taille' };
  const lu = raLireMontant(q);
  if (lu.ambigu || lu.montantC) return { type: 'nego', lu };
  if (cats.includes('prix') || RAC_MOTS_REMISE.some((w) => rrContient(n, w))) return { type: 'nego', lu };
  if (RAC_MOTS_MESURES.some((w) => rrContient(n, w))) return { type: 'mesures' };
  // (30 déc.) L'ENVOI : le moment demandé (« quand », « demain ») est noté — un délai n'est jamais promis seul.
  const envoi = cats.includes('envoi') || RAC_MOTS_ENVOI.some((w) => rrContient(n, w));
  const quand = RAC_MOTS_QUAND.some((w) => rrContient(n, w));
  // « La boîte d'origine ? » n'est pas une question d'authenticité : une question sur l'article, à vérifier.
  const boite = RAC_MOTS_BOITE.some((w) => rrContient(n, w));
  for (const c of ['dispo', 'taille', 'etat', 'envoi', 'authenticite', 'photos', 'echange']) {
    if (c === 'envoi' && envoi) return { type: 'envoi', quand };
    if (c === 'authenticite' && boite) continue;
    if (cats.includes(c)) return { type: c };
  }
  return { type: 'autre' };
}
const RAC_ACCUSE = /*#__PURE__*/ new Set(racMots(RAC_ACCUSE_L));
// Un accusé de réception : aucune question, aucun chiffre, et TOUS ses mots sont des mots d'accusé (un émoji seul en est un).
function raAccuse(q) { const s = String(q == null ? '' : q), l = rrNormaliser(s).trim().split(' ').filter(Boolean); return !!s.trim() && !/[?\d]/.test(s) && l.length <= 12 && l.every((w) => RAC_ACCUSE.has(w)); }
// <besoin-reponse-regle> (30 déc., Julien : « Les messages doivent être vraiment envoyés lorsque les personnes ont des questions ») —
//    UN MESSAGE ATTEND-IL UNE RÉPONSE ? Une règle FIXE (aucune IA : l'IA ne choisit que les mots de la réponse) sur ce que l'acheteur a
//    écrit depuis le dernier message du vendeur :
//      · vide, ou ce que la PLATEFORME écrit (« Vérifie ta commande avant le 31 déc. ») ⇒ non ('vide', 'systeme') ;
//      · un « ? » / « ¿ », un mot ou une tournure de question (5 langues), une demande ou une proposition (« envoie-moi », « je te propose »)
//        ⇒ oui — sauf si TOUS ses mots sont des politesses (« Bonjour, ça va ? ») ⇒ non ('salutation') ;
//      · sinon : seulement des politesses ⇒ 'salutation' ; seulement un accusé (« merci, bien reçu ») ⇒ 'accuse' ; un remerciement ⇒ 'merci' ;
//      · le reste (« elles sont top ») ⇒ non, 'pas_sur' : rien ne part, la conversation est à lui (« à toi de répondre »).
//    → { oui: bool, raison: 'point' | 'mot' | 'demande' | 'vide' | 'systeme' | 'salutation' | 'accuse' | 'merci' | 'pas_sur' }
const RAC_INTERRO = /*#__PURE__*/ racMots(RAC_INTERRO_L), RAC_DEMANDE = /*#__PURE__*/ racMots(RAC_DEMANDE_L), RAC_SYSTEME = /*#__PURE__*/ racMots(RAC_SYSTEME_L);
const RAC_POLITESSE = /*#__PURE__*/ new Set(racMots(RAC_POLITESSE_L));
function raAttendReponse(texte) {
  const s = String(texte == null ? '' : texte).trim(), n = rrNormaliser(s), mots = n.trim().split(' ').filter(Boolean);
  if (!s || !mots.length) return { oui: false, raison: /\?/.test(s) ? 'salutation' : 'vide' };
  if (RAC_SYSTEME.some((m) => rrContient(n, m))) return { oui: false, raison: 'systeme' };
  const politesse = mots.every((w) => RAC_POLITESSE.has(w));
  const point = /[?¿]/.test(s), mot = RAC_INTERRO.some((m) => rrContient(n, m)), demande = RAC_DEMANDE.some((m) => rrContient(n, m));
  if (point || mot || demande) return politesse ? { oui: false, raison: 'salutation' } : { oui: true, raison: point ? 'point' : mot ? 'mot' : 'demande' };
  if (politesse) return { oui: false, raison: 'salutation' };
  if (mots.every((w) => RAC_POLITESSE.has(w) || RAC_ACCUSE.has(w))) return { oui: false, raison: 'accuse' };
  if (rrRemerciement(s)) return { oui: false, raison: 'merci' };
  return { oui: false, raison: 'pas_sur' };
}
// </besoin-reponse-regle>
// (23 déc.) LA COUPE écrite dans la description (« taille normalement », « taille petit, prendre une au-dessus ») : la phrase telle
// quelle, sinon '' (jamais devinée).
function raCoupeDe(f) {
  const d = String((f && f.description) || '');
  const m = /(?:^|[.;!\n]\s*)([^.;!\n]{0,40}\b(?:taill(?:e|ent)\s+(?:normalement|grand|petit|large|juste)|true to size|runs? (?:small|big|large))[^.;,!\n]{0,40})/i.exec(d);
  return m ? m[1].trim().replace(/\s+/g, ' ').slice(0, 90) : '';
}
// L'information est-elle DANS l'annonce ? (jamais devinée)
function raSait(type, f, ctx) {
  const c = ctx && typeof ctx === 'object' ? ctx : {};
  if (type === 'dispo') return c.enLigne === true && c.vendue !== true;
  if (type === 'taille') return !!(f && f.taille);
  if (type === 'mesures') return !!(f && f.mesures && f.mesures.length);
  if (type === 'etat') return !!(f && f.etat);
  if (type === 'coupe') return !!raCoupeDe(f);
  if (type === 'pointure') return !!(f && f.taille);
  return false;
}
// LA DÉCISION sur une conversation.
//  ctx : { mode: 'manuel' | 'auto', conv, messages ([{ deMoi, texte }]), faits (raFaits), enLigne (true = PROUVÉE en ligne par
//        <enligne-regle> ; false/null = vendue, à confirmer, pas su), vendue, plancherC, dejaC, reglage (raReglage), signaux,
//        montantIaC (le montant lu par l'IA, s'il a été demandé), repondues (Set de clés), langueUi }
//  → { geste: 'repondre' | 'negocier' | 'au_vendeur' | 'rien', type, cle, question, langue, action?, sansIA, raison }
//  `sansIA` : un texte du REPLI peut partir en automatique (seulement « dispo » prouvée et la négociation).
// <ra-role-regle> (28 déc., Julien : « l'IA répond seulement aux acheteurs de MES annonces, jamais quand c'est moi qui achète ») —
//    PAR IDENTITÉ, jamais le texte : le côté que Vinted donne dans la transaction (`current_user_side`), sinon l'annonce du fil est
//    EXACTEMENT une annonce de SON dressing lu (`parId`, son n°). Ni l'un ni l'autre ⇒ 'pas_su' : aucune réponse, et c'est DIT.
function raRoleConv(f, parId) {
  if (!f) return 'pas_su';
  if (f.achat === true) return 'achat';
  if (f.vend === true) return 'vend';
  return f.item && parId && typeof parId === 'object' && parId[f.item] ? 'vend' : 'pas_su';
}
// </ra-role-regle>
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
  const lgA = RAC_LANGUES.includes(c.langueDetectee) ? c.langueDetectee : rrLangue(question) || raLangueMots(question);
  const langue = R0.langueAcheteur && RAC_LANGUES.includes(lgA) ? lgA : langueVendeur;
  const T = raType(question);
  const base = { type: T.type, cle, question, langue, langueVendeur };
  if (T.pointure) base.pointure = T.pointure;
  // « Vous l'avez en 42 ? » sur une annonce en 42 : c'est la taille de l'annonce (« c'est une taille 42 »), pas « je n'ai que… ».
  { const f0 = c.faits || {}; if (T.type === 'pointure' && f0.taille && String(f0.taille).replace(/\s|eu|fr/gi, '').replace('.', ',') === T.pointure) base.type = T.type = 'taille'; }
  const aJulien = (raison) => Object.assign({ geste: 'au_vendeur', raison, sansIA: false }, base);
  // (30 déc.) ce que la PLATEFORME écrit (« Ton colis a été livré ») n'est ni une question ni un litige de l'acheteur : rien, personne dérangé.
  if (auto && raAttendReponse(question).raison === 'systeme') return { geste: 'rien', raison: 'pas_de_question_systeme', cle };
  if (T.type === 'risque') return aJulien('risque_' + T.risque);
  if (T.type === 'lot') return aJulien('lot');
  // (revue du 22 déc.) Le DRAPEAU « lot » de la transaction (lu dans la conversation), pas seulement les mots : un lot va à lui.
  if (c.lot === true) return aJulien('lot');
  // (30 déc.) <besoin-reponse-regle> : en AUTOMATIQUE, rien ne part si l'acheteur n'a rien DEMANDÉ ; pas sûr ⇒ à lui (« à toi de répondre »).
  if (auto) { const B = raAttendReponse(question); base.besoin = B.raison; if (!B.oui) return B.raison === 'pas_sur' ? aJulien('pas_de_question') : { geste: 'rien', raison: B.raison === 'accuse' ? 'accuse' : 'pas_de_question_' + B.raison, cle }; }
  const f = c.faits || raFaits({});
  if (T.type === 'nego') {
    const R = c.reglage || raReglage(null);
    const propositionC = raMontantRetenu(T.lu, c.montantIaC);
    const n = raNegocier({ prixC: f.prixC, plancherC: c.plancherC, propositionC, dejaC: c.dejaC, style: R.style, tours: R.tours, signaux: c.signaux, accord: c.accord === true });
    const montantLu = T.lu && T.lu.montantC ? T.lu.montantC : null;
    if (n.geste === 'au_vendeur') return Object.assign(aJulien(n.raison), { montantLu });
    // (27 déc., audit) Il a écrit un montant qu'aucune double lecture ne confirme : jamais une contre-offre à ce montant ou dessous.
    const hautC = Math.max(raHautEcrit(question, f.prixC), Number(c.montantIaC) || 0);
    if (propositionC == null && hautC > 0 && !(n.prixC > hautC)) return Object.assign(aJulien('proposition_pas_confirmee'), { montantLu });
    return Object.assign({ geste: 'negocier', action: n, sansIA: true, raison: n.raison, montantLu, montantRetenu: propositionC }, base);
  }
  // (22 déc., contexte) Un sujet demandé qu'AUCUN fait ne couvre (`manques`, src/iaContexte.js) : rien d'inventé — « je vérifie »
  // (un modèle sûr, sans chiffre) et la conversation passe au vendeur, le sujet nommé.
  const verif = (sujet) => Object.assign({ geste: 'au_vendeur', raison: 'info_absente', verifier: true, manque: String(sujet || T.type), sansIA: true }, base);
  const manques = (Array.isArray(c.manques) ? c.manques : []).filter((m) => m && m.sujet);
  if (manques.length && T.type !== 'dispo' && T.type !== 'envoi') return verif(manques[0].sujet);
  // (30 déc., Julien : « l'IA doit vraiment répondre aux messages ») Un FAIT de l'annonce (taille, mesures, état, coupe, pointure) se
  //   répond aussi SANS l'IA de Chrome : une phrase toute prête, variée, filtrée, qui ne dit QUE ce fait (`sansIA`). L'IA, si elle est
  //   prête, rédige d'abord (avec le fil, la mémoire) ; elle n'est plus une condition pour répondre.
  if (['dispo', 'taille', 'mesures', 'etat', 'coupe', 'pointure'].includes(T.type)) {
    // La COUPE absente de l'annonce : l'IA peut la dire si une règle CONFIRMÉE du vendeur l'écrit (le filtre l'exige) — `iaEssai` ; sinon « je vérifie ».
    if (!raSait(T.type, f, c)) return T.type === 'dispo' ? aJulien('dispo_pas_prouvee') : Object.assign(verif(T.type), T.type === 'coupe' ? { iaEssai: true } : {});
    // `repli` : la phrase toute prête est un REPLI (IA absente) — une IA seulement injoignable un instant, on l'attend (elle se reprend).
    return Object.assign({ geste: 'repondre', sansIA: true, repli: T.type !== 'dispo', raison: T.type }, base);
  }
  if (auto && ['remercie', 'autre'].includes(T.type) && raAccuse(question)) return { geste: 'rien', raison: 'accuse', cle };   // « merci », « d'accord » : rien à répondre
  // L'ENVOI : « par Vinted, avec le suivi » se dit seul ; un MOMENT demandé (« tu l'envoies demain ? ») ⇒ « je vérifie » (jamais un délai promis).
  if (T.type === 'envoi') return T.quand && auto ? verif('envoi') : Object.assign({ geste: 'repondre', sansIA: true, repli: true, raison: 'envoi' }, base);
  // Un REMERCIEMENT qui dit plus qu'un merci (« merci, je commande ce soir ») : un merci court, sans rien promettre. Un chiffre dedans
  //   (« je prends à 40 € merci ») est une proposition : à lui.
  if (auto && T.type === 'remercie') return /\d/.test(question) ? aJulien('hors_automatique_remercie') : Object.assign({ geste: 'repondre', sansIA: true, repli: true, raison: 'remercie' }, base);
  // Ce que seul le vendeur sait ou fait (authenticité, photo à prendre, réservation, autre question) : « je vérifie et je reviens
  //   vers toi » part (rien d'affirmé, aucun chiffre) ET le vendeur est prévenu, le sujet nommé — l'acheteur n'attend plus en silence.
  if (auto && ['authenticite', 'photos', 'reserve'].includes(T.type)) return verif(T.type);
  if (auto && T.type === 'autre' && /\?/.test(question)) return verif('autre');
  if (auto) return aJulien('hors_automatique_' + T.type);
  // (23 déc.) une demande de photo : « je t'envoie ça » proposé (il l'envoie d'ici, « + photo ») ; jamais en automatique.
  if (T.type === 'authenticite') return aJulien(T.type);
  if (T.type === 'photos' || T.type === 'remercie' || T.type === 'echange') return Object.assign({ geste: 'repondre', sansIA: false, raison: T.type }, base);
  return Object.assign({ geste: 'repondre', sansIA: false, raison: T.type }, base);
}
// ── CE QU'ON DEMANDE À L'IA ──
// (22 déc., train ext 12) Les CONSIGNES sont en anglais, comme celles de Publier (src/publier/iaPublier.js, train ext 11) : l'IA de
// Chrome les suit le mieux en anglais, et la RÉPONSE est demandée dans la langue de l'acheteur (`RAC_LANGUE_NOM`).
const RAC_LANGUE_NOM = { fr: 'French', en: 'English', es: 'Spanish', it: 'Italian', de: 'German' };
const RAC_TONS = {
  gentil: 'Warm, polite, natural tone.',
  ecoute: 'Attentive tone: show in a few words that you understood the request, then answer.',
  questions: 'End with ONE useful, simple question to the buyer (promise nothing).',
  ferme: 'Direct, firm tone, short sentences, no filler — NEVER insulting, condescending or rude.',
  court: 'One or two very short sentences.',
};
function raConsigne(profil, langue) {
  const L = RAC_LANGUE_NOM[langue] || RAC_LANGUE_NOM.fr;
  return 'You write on behalf of a private seller on Vinted, to a buyer. Write the reply in ' + L + ' (informal if the buyer is informal), '
    + '1 to 3 sentences, fitted to THIS item and THIS person. ' + (RAC_TONS[profil] || RAC_TONS.gentil) + ' '
    + 'ABSOLUTE RULES: use ONLY the information given about the item; never invent a measurement, a condition, a flaw, '
    + 'authenticity, a shipping time, a date or a price. The only amount allowed is the one you are given. No link, no address, '
    + 'no e-mail, no phone number, no payment or contact outside Vinted. Sound like a real person: no greeting formula twice, at most one '
    + 'exclamation mark, no pressure, no emoji spam. Read the whole conversation and do not repeat what the seller already said. '
    + 'Answer STRICTLY with {"texte":"…"}.';
}
const RAC_SCHEMA_REPONSE = { type: 'object', additionalProperties: false, required: ['texte'], properties: { texte: { type: 'string', minLength: 2, maxLength: RAC_TEXTE_MAX } } };
const RAC_SCHEMA_MONTANT = { type: 'object', additionalProperties: false, required: ['montant'], properties: { montant: { type: 'number', minimum: 0 } } };   // une FORME acceptée par l'IA en ligne aussi (pas de type multiple) : 0 = aucun
function raPromptMontant(question) {
  return 'Buyer message: ' + JSON.stringify(String(question || '').slice(0, 600)) + '\nWhat amount in euros does the buyer OFFER for the item? '
    + 'If none, or if it is unclear, answer 0. Answer STRICTLY with {"montant": number}.';
}
// Ce que l'IA doit faire, selon la décision : une consigne d'ACTION (le montant est fixé ici, jamais par elle).
function raConsigneAction(plan, faits) {
  const a = plan && plan.action;
  if (plan && plan.type === 'relance') return 'The buyer\'s offer was accepted' + (plan.montantC ? ' (' + raEuros(plan.montantC) + ')' : '') + ' but they have not paid yet. Gently remind them to complete the purchase on Vinted. Promise NO shipping time.';
  if (plan && plan.type === 'merci') return 'You just accepted their offer' + (plan.montantC ? ' of ' + raEuros(plan.montantC) : '') + '. Simply thank them. Promise no shipping time.';
  // (30 déc., « beaucoup plus intelligent ») UNE consigne par intention : ce qu'il faut dire, et ce qu'il ne faut jamais promettre.
  if (!a) {
    const T = plan && plan.type, sz = faits && faits.taille ? ' (listed size: ' + faits.taille + ')' : '';
    const CONS = {
      dispo: 'The listing is live: confirm the item is available, and invite them to buy or make an offer on Vinted.',
      taille: 'Give the listed size' + sz + '. Do not say how it fits unless the item information says so.',
      pointure: 'They ask for another size: say you only have the listed size' + sz + ', kindly.',
      mesures: 'Give ONLY the measurements written in the item information, exactly as written.',
      etat: 'Describe the condition using ONLY the listed condition and what the description says (wear, flaws). Invite them to look at the photos.',
      coupe: 'Say how it fits ONLY if the item information or the seller rules say it; quote it.',
      envoi: 'Shipping is done through Vinted with tracking, with the carrier they choose at checkout. Promise no date and no delay.',
      remercie: 'Thank them warmly in one short sentence. Promise nothing.',
    };
    return CONS[T] || 'Answer their question with the item information only. If the answer is not in it, say you will check and get back to them.';
  }
  const m = raEuros(a.prixC);
  if (a.geste === 'offre') return 'You accept their offer: say you agree to ' + m + ' and that a Vinted offer at this price is being sent to them. Write the amount EXACTLY "' + m + '".';
  if (a.geste === 'dernier') return 'You make a last concession: offer ' + m + ' as your FINAL price (a Vinted offer at this price is being sent to them). Argue briefly with the item (condition, price already low…) only if it is given. Write the amount EXACTLY "' + m + '".';
  return 'You make an effort: offer ' + m + ', presented as a concession and almost your limit (a Vinted offer at this price is being sent to them). Argue briefly with the item only if it is given. Write the amount EXACTLY "' + m + '", no other price.';
}
function raPrompt({ plan, faits, messages, pseudo, profil, deja, contexteTexte } = {}) {
  // (22 déc.) LE CONTEXTE complet (src/iaContexte.js : faits avec leur source, fil, mémoire du vendeur, savoir commun, borné).
  if (typeof contexteTexte === 'string' && contexteTexte.trim()) {
    const ev = (Array.isArray(deja) ? deja : []).slice(-5).map((t) => String(t).slice(0, 160));
    return contexteTexte.slice(0, 4000) + '\nBuyer username: ' + JSON.stringify(String(pseudo || '').slice(0, 40)) + '\nWhat you must do: ' + raConsigneAction(plan, faits || {})
      + '\nTone: ' + (RAC_TONS[profil] || RAC_TONS.gentil) + (ev.length ? '\nDo NOT reuse these already-sent wordings: ' + JSON.stringify(ev) : '');
  }
  const f = faits || {};
  const art = {};
  for (const k of ['titre', 'marque', 'taille', 'etat', 'description']) if (f[k]) art[k] = f[k];
  if (f.prixC) art.prix_affiche = raEuros(f.prixC);
  if (f.mesures) art.mesures = f.mesures;
  const fil = (Array.isArray(messages) ? messages : []).filter((m) => m && String(m.texte || '').trim()).slice(-8)
    .map((m) => (m.deMoi ? 'Seller: ' : 'Buyer: ') + String(m.texte).slice(0, 500));
  const evite = (Array.isArray(deja) ? deja : []).slice(-5).map((t) => String(t).slice(0, 160));
  return 'Item (the only certain information): ' + JSON.stringify(art) + '\nBuyer username: ' + JSON.stringify(String(pseudo || '').slice(0, 40))
    + '\nConversation:\n' + fil.join('\n') + '\nWhat you must do: ' + raConsigneAction(plan, f) + '\nTone: ' + (RAC_TONS[profil] || RAC_TONS.gentil)
    + (evite.length ? '\nDo NOT reuse these already-sent wordings: ' + JSON.stringify(evite) : '');
}
// La sortie de l'IA ⇒ son texte, ou null (la forme seulement ; le FILTRE juge le fond).
function raTexteIA(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  if (Object.keys(o).some((k) => k !== 'texte')) return null;
  const t = typeof o.texte === 'string' ? o.texte.replace(/\s+/g, ' ').trim() : '';
  return t || null;
}
// ── LE FILTRE DE SORTIE ── { ok: true } ou { ok: false, raison }.
const RAC_HORS_VINTED = /*#__PURE__*/ racMots(RAC_HORS_VINTED_L, ['paypal', 'lydia', 'iban', 'western union', 'revolut', 'wise', 'whatsapp', 'whats app', 'telegram', 'snapchat', 'snap', 'instagram', 'insta', 'messenger', 'sms', 'gmail', 'hotmail', 'e mail', 'email', 'mail', 'leboncoin', 'ebay']);
const RAC_DELAIS = /*#__PURE__*/ racMots(RAC_DELAIS_L);
const RAC_ETATS = /*#__PURE__*/ racMots(RAC_ETATS_L);
const RAC_AUTH = /*#__PURE__*/ racMots(RAC_AUTH_L);
// (revue du 22 déc.) La COUPE : jamais affirmée si l'annonce ne l'écrit pas (« taille grand », « true to size »…).
const RAC_COUPE = /*#__PURE__*/ racMots(RAC_COUPE_L);
const montantCQ = (plan) => { const a = plan && plan.action; return (a && Number(a.prixC) > 0) || (plan && Number(plan.montantC) > 0); };
const raNombres = (s) => (String(s || '').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => Number(x.replace(',', '.'))).filter((x) => Number.isFinite(x));
// (29 déc., Julien : « court, naturel, pas expressif ; pas de pression ») LE TON d'une réponse ÉCRITE PAR L'IA : '' (bon) ou la raison —
//   'ton_exclamations' (plus d'un « ! »), 'ton_long' (plus de 3 phrases ou plus de 280 caractères), 'ton_pression' (« bientôt », « dépêchez-vous »,
//   « dernière chance »… en 5 langues). Un refus ⇒ la réponse ne part pas, la raison est dite (comme les autres filtres).
const RAC_PRESSION = /\bbient[ôo]t\b|d[ée]p[êe]ch|\bne\s+tard(?:ez|e)\s+pas|derni[èe]re\s+chance|\bpress[ée]e?s?\b|\bhurry\b|last\s+chance|before\s+it['’]?s\s+gone|don['’]?t\s+wait|date\s+prisa|[úu]ltima\s+oportunidad|sbrigat|ultima\s+occasione|beeil|letzte\s+chance/i;
function raTonIa(texte) {
  const t = String(texte == null ? '' : texte).trim();
  if ((t.match(/!/g) || []).length > 1) return 'ton_exclamations';
  if (t.length > 280 || (t.match(/[.!?…]+(?=\s|$)/g) || []).length > 3) return 'ton_long';
  if (RAC_PRESSION.test(t)) return 'ton_pression';
  return '';
}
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
const raMaj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
// Toutes les formulations possibles (déjà remplies), ou [] si une variable manque.
function raVariantes({ type, action, profil, langue, faits, pseudo, pointure, plan } = {}) {
  const L = RAC_LANGUES.includes(langue) ? langue : 'fr';
  const cle = type === 'nego' && action ? action.geste : type;
  const corps = RAC_CORPS[cle] && RAC_CORPS[cle][L];
  if (!corps) return [];
  const f = faits || {};
  const V = { t: f.titre || '', taille: f.taille || '', etat: f.etat ? f.etat.charAt(0).toLowerCase() + f.etat.slice(1) : '', mesures: f.mesures ? f.mesures.join(', ') : '', m: action && action.prixC ? raEuros(action.prixC) : '',
    coupe: raCoupeDe(f) ? raCoupeDe(f).charAt(0).toLowerCase() + raCoupeDe(f).slice(1) : '', p: pointure || (plan && plan.pointure) || '' };
  const P = RAC_PROFILS.includes(profil) ? profil : 'gentil';
  // (23 déc.) un pseudo d'IDENTIFIANT (« lea_92 », « sneak.addict ») ne s'écrit pas : « Bonjour ! » sonne juste, « Bonjour lea_92 » non.
  const ps0 = String(pseudo || '').replace(/[^\p{L}\p{N}_.-]/gu, '').slice(0, 30);
  const ps = /[\d_.-]/.test(ps0) ? '' : ps0;
  const sals = P === 'court' ? [''] : RAC_SAL[L].map((s) => s.replace(' {p}', ps ? ' ' + ps : '').replace(', {p}', ps ? ', ' + ps : '').replace('{p}', ps));
  const fins = RAC_FIN[P][L];
  const out = new Set();
  for (const c of corps) {
    let manque = false;
    const cc = c.replace(/\{(t|taille|etat|mesures|m|coupe|p)\}/g, (x, k) => { if (!V[k]) manque = true; return V[k]; });
    if (manque) continue;
    for (const s of sals) for (const fi of fins) if (!(fi && rrNormaliser(cc).includes(rrNormaliser(fi).trim()))) out.add([s ? s + ', ' + cc : raMaj(cc), fi].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim());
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
function raResume({ raison = '', manque = '', offresC = [], dernierC = null, langue = 'fr', note = null, titre = '' } = {}) {
  const T = RAC_RESUME[RAC_LANGUES.includes(langue) ? langue : 'fr'];
  // (22 déc., Julien) MESURES demandées et absentes : il les donne UNE fois (sa réponse dans la conversation), elles sont retenues.
  if (manque === 'mesures') return T.mesures.replace('{t}', String(titre || '—').slice(0, 60)).slice(0, 220);
  const r = String(raison || '');
  const cle = r === 'eviter_litige' || r === 'eviter_note' ? r : /^risque_litige|litige/.test(r) ? 'litige' : /retour/.test(r) ? 'retour' : /agress|insulte/.test(r) ? 'agressif' : r === 'lot' ? 'lot' : r === 'info_absente' ? 'info_absente' : /garde|plancher_au_geste/.test(r) ? 'garde' : r === 'dernier_refuse' ? 'dernier_refuse' : r === 'proposition_pas_confirmee' ? 'proposition' : /^ia_quota/.test(r) ? 'quota' : /^ia_/.test(r) ? 'ia' : r === 'vinted_refuse' ? 'refus' : r === 'plafond' ? 'securite' : '';
  const out = [];
  if (cle) out.push(T.sujet.replace('{s}', T.raisons[cle].replace('{n}', Number(note) > 0 ? String(note).replace('.', langue === 'en' ? '.' : ',') : '—')));
  const l = (Array.isArray(offresC) ? offresC : []).filter((c) => Number(c) > 0).map((c) => raEuros(c));
  if (l.length) out.push(T.offres.replace('{l}', l.join(', ')));
  if (Number(dernierC) > 0) out.push(T.dernier.replace('{m}', raEuros(dernierC)));
  if (manque) out.push(T.manque.replace('{m}', String(manque).slice(0, 40)));
  return out.join(' · ').slice(0, 220);
}
// </reponse-acheteur-regle>
export { RAC_PROFILS, RAC_STYLES, RAC_LANGUES, RAC_TEXTE_MAX, RAC_SCHEMA_REPONSE, RAC_SCHEMA_MONTANT, raReglage, raEuros, raPlancher, raMarches, raNegocier, raLireMontant, raMontantIA, raMontantRetenu, raHautEcrit, raAccuse, raFaits, raType, raSait, raDecider, raConsigne, raPromptMontant, raConsigneAction, raPrompt, raTexteIA, raFiltre, raTonIa, raVariantes, raModele, raResume, raEviter, eviterDecision, raRoleConv, raAttendReponse };
