// ════════════════════════════════════════════════════════════════════════════
//  « BRAVO, TON COMPTE VINTED EST UN COMPTE PRO » → SON SIRET → LE REGISTRE OFFICIEL
//  → « MA FACTURE » ET L'URSSAF REMPLIES SUR SON « C'EST BIEN MOI » (16 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien (dicté) : « quand tu connectes le compte pro sur Vinted, ça dit bravo, j'ai vu
// que tu avais un compte professionnel, puis ça regarde le numéro de SIRET rattaché,
// puis ça va directement chercher sur le site du gouvernement toutes les informations
// pour faire la facture, pour tout renseigner, pour l'URSSAF ».
//
// Module PUR (aucun réseau, aucun DOM) : src/CompteProSiret.jsx l'affiche,
// scripts/audit-compte-pro-siret.cjs l'exécute (mutations comprises).
//
// 1. PRO SEULEMENT SI LU (`typeCompteVinted`, profil `users/current` rangé par
//    l'extension) : la carte « Bravo » ne s'ouvre que pour un compte PROUVÉ Pro, une
//    fois par compte (`vrm_pro_bravo_vu`, écrit sur SON toucher seulement).
// 2. LE SIRET RATTACHÉ : AUCUN nom de champ n'est inventé. La forme de
//    `business_account` n'a jamais été mesurée chez lui (tous ses profils lus disaient
//    `business_account: null` ; la base n'était pas joignable depuis cette session). On
//    parcourt donc ses VALEURS : une seule valeur de 14 chiffres dont la clé de Luhn est
//    juste (La Poste à part) = un SIRET LU, avec la clé où il a été trouvé. Zéro ou
//    plusieurs ⇒ rien de lu, il le tape (un champ, 14 chiffres, clé vérifiée).
// 3. LE REGISTRE : l'API publique et gratuite « Recherche d'entreprises » de l'État
//    (recherche-entreprises.api.gouv.fr), SANS clé, appelée par le serveur
//    (`/api/compte?mode=entreprise`, api/_lib/entreprise.js, débit par vendeur). Jamais
//    impots.gouv (pas d'API publique, il faut s'y connecter) : le RÉGIME vient de LUI.
// 4. RIEN N'EST ÉCRIT SANS SON TOUCHER, ET UNE SAISIE N'EST JAMAIS ÉCRASÉE : seuls les
//    champs VIDES de « Ma facture » reçoivent la valeur du registre (qu'il peut corriger
//    dans la feuille avant de toucher « C'est bien moi ») ; un champ qu'il avait écrit
//    reste le sien. Entreprise cessée, établissement fermé, ou nom différent de celui de
//    son compte Vinted Pro ⇒ AUCUN remplissage, dit.
// 5. LE RÉGIME N'EST JAMAIS DEVINÉ (§5) : micro ou société, franchise de TVA ou non, ne
//    sont pas au registre ⇒ une question, avec « Je ne sais pas » qui dit où le trouver.
//    Le taux URSSAF 12,4 % n'est qu'une SUGGESTION (code NAF du commerce), posée
//    seulement s'il choisit micro-entreprise et qu'aucun taux n'est déjà enregistré.
// 6. LE N° DE TVA CALCULÉ (FR + clé + SIREN) est montré « calculé, à confirmer » ; il
//    n'est écrit que si le registre le porte parmi les n° actifs, ou s'il choisit un
//    régime AVEC TVA (classique, marge) dans la même feuille.
// ════════════════════════════════════════════════════════════════════════════

import { verifierSiret, manquantsVendeur, REGIMES_TVA, emailValide } from './facturePro/regleFiche.js';   // (24 déc., vitesse) la part légère : sans le gabarit des e-mails
import { cleTvaIntra, etatRecherche, formeDeNature, rueDe, natureEI, natureSociete } from './entrepriseRecherche.js';
import { tauxMicro } from './profilFiscal.js';
import { trOu } from './i18n/index.js';   // (18 déc., train #2226) libellés NAF dans la langue choisie

export { cleTvaIntra, verifierSiret };

export const CLE_BRAVO_VU = 'vrm_pro_bravo_vu';

const propre = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();

// ── 1. LE SIRET À 14 CHIFFRES (le champ de la feuille) ──────────────────────
// 'vide' · 'court' (pas 14 chiffres) · 'cle' (clé de Luhn fausse) · 'ok'.
export function siretSaisi(brut) {
  const ch = String(brut == null ? '' : brut).replace(/[\s.-]/g, '');
  if (!ch) return { etat: 'vide', ch: '' };
  if (!/^\d{14}$/.test(ch)) return { etat: 'court', ch };
  return verifierSiret(ch).etat === 'ok' ? { etat: 'ok', ch, siren: ch.slice(0, 9) } : { etat: 'cle', ch };
}

// ── 2. CE QUE LE PROFIL VINTED PRO DIT (sans inventer un nom de champ) ──────
// Parcourt les valeurs de `business_account` (deux niveaux au plus).
function valeurs(o, chemin = '', prof = 0, out = []) {
  if (!o || typeof o !== 'object' || prof > 2) return out;
  for (const [k, v] of Object.entries(o)) {
    const c = chemin ? `${chemin}.${k}` : k;
    if (v && typeof v === 'object') valeurs(v, c, prof + 1, out);
    else if (typeof v === 'string' || typeof v === 'number') out.push([c, String(v)]);
  }
  return out;
}
// Rend { siret, cle } quand UNE seule valeur est un SIRET valide ; sinon null.
export function siretDuProfilVinted(businessAccount) {
  const trouves = new Map();
  for (const [c, v] of valeurs(businessAccount)) {
    const ch = v.replace(/[\s.-]/g, '');
    if (/^\d{14}$/.test(ch) && siretSaisi(ch).etat === 'ok' && !trouves.has(ch)) trouves.set(ch, c);
  }
  if (trouves.size !== 1) return null;
  const [[siret, cle]] = [...trouves];
  return { siret, cle };
}
// Les NOMS que le profil Pro porte (clé qui contient « name », valeur avec des lettres).
export function nomsDuProfilVinted(businessAccount) {
  const out = [];
  for (const [c, v] of valeurs(businessAccount)) {
    if (/name/i.test(c.split('.').pop()) && /\p{L}{2}/u.test(v) && !out.includes(propre(v))) out.push(propre(v));
  }
  return out;
}

// ── 3. LE NOM DU REGISTRE = CELUI DE SON COMPTE VINTED PRO ? ────────────────
const FORMES_MOTS = new Set(['SAS', 'SASU', 'SARL', 'EURL', 'EI', 'SA', 'SNC', 'SCI', 'MONSIEUR', 'MADAME', 'M', 'MME', 'ENTREPRISE', 'STE', 'SOCIETE', 'ET', 'DE', 'LA', 'LE', 'LES', 'DU', 'DES']);
export function motsNom(v) {
  return propre(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/\(.*?\)/g, ' ').split(/[^A-Z0-9]+/)
    .filter((m) => m.length >= 2 && !FORMES_MOTS.has(m));
}
// 'oui' (un mot significatif commun) · 'non' (des noms des deux côtés, aucun mot commun) ·
// 'passu' (le profil Vinted ne dit aucun nom : on ne peut pas comparer, rien n'est bloqué).
export function nomCorrespond(nomRegistre, nomsVinted) {
  const r = new Set(motsNom(nomRegistre));
  const noms = (nomsVinted || []).map(motsNom).filter((x) => x.length);
  if (!noms.length || !r.size) return 'passu';
  return noms.some((ms) => ms.some((m) => r.has(m))) ? 'oui' : 'non';
}

// ── 4. L'ACTIVITÉ (code NAF/APE) EN MOTS ─────────────────────────────────────
// Libellés de la nomenclature officielle NAF rév. 2 (INSEE) : les 21 sections, et les
// codes du commerce de détail qu'un revendeur porte le plus souvent. Un code absent de
// la table est montré tel quel, avec le libellé de SA section.
// (18 déc., train #2226) Chaque libellé passe par la langue choisie (`trOu`, clés naf.s.* / naf.c.*) : en français, le libellé
// officiel INSEE ; dans les autres langues, celui de la NACE rév. 2 (la nomenclature européenne dont la NAF est la déclinaison).
// Une fonction par libellé : lu au moment où il est montré, jamais figé à l'ouverture.
export const SECTIONS_NAF = {
  A: () => trOu('naf.s.A', 'Agriculture, sylviculture et pêche'),
  B: () => trOu('naf.s.B', 'Industries extractives'),
  C: () => trOu('naf.s.C', 'Industrie manufacturière'),
  D: () => trOu('naf.s.D', 'Production et distribution d\'électricité, de gaz, de vapeur et d\'air conditionné'),
  E: () => trOu('naf.s.E', 'Production et distribution d\'eau ; assainissement, gestion des déchets et dépollution'),
  F: () => trOu('naf.s.F', 'Construction'),
  G: () => trOu('naf.s.G', 'Commerce ; réparation d\'automobiles et de motocycles'),
  H: () => trOu('naf.s.H', 'Transports et entreposage'),
  I: () => trOu('naf.s.I', 'Hébergement et restauration'),
  J: () => trOu('naf.s.J', 'Information et communication'),
  K: () => trOu('naf.s.K', 'Activités financières et d\'assurance'),
  L: () => trOu('naf.s.L', 'Activités immobilières'),
  M: () => trOu('naf.s.M', 'Activités spécialisées, scientifiques et techniques'),
  N: () => trOu('naf.s.N', 'Activités de services administratifs et de soutien'),
  O: () => trOu('naf.s.O', 'Administration publique'),
  P: () => trOu('naf.s.P', 'Enseignement'),
  Q: () => trOu('naf.s.Q', 'Santé humaine et action sociale'),
  R: () => trOu('naf.s.R', 'Arts, spectacles et activités récréatives'),
  S: () => trOu('naf.s.S', 'Autres activités de services'),
  T: () => trOu('naf.s.T', 'Activités des ménages en tant qu’employeurs'),
  U: () => trOu('naf.s.U', 'Activités extra-territoriales'),
};
export const CODES_NAF = {
  '47.91A': () => trOu('naf.c.47.91A', 'Vente à distance sur catalogue général'),
  '47.91B': () => trOu('naf.c.47.91B', 'Vente à distance sur catalogue spécialisé'),
  '47.72A': () => trOu('naf.c.47.72A', 'Commerce de détail de la chaussure'),
  '47.71Z': () => trOu('naf.c.47.71Z', 'Commerce de détail d\'habillement en magasin spécialisé'),
  '47.79Z': () => trOu('naf.c.47.79Z', 'Commerce de détail de biens d\'occasion en magasin'),
  '47.89Z': () => trOu('naf.c.47.89Z', 'Autres commerces de détail sur éventaires et marchés'),
  '47.99A': () => trOu('naf.c.47.99A', 'Vente à domicile'),
  '47.99B': () => trOu('naf.c.47.99B', 'Vente par automates et autres commerces de détail hors magasin, éventaires ou marchés n.c.a.'),
  '46.42Z': () => trOu('naf.c.46.42Z', 'Commerce de gros d\'habillement et de chaussures'),
};
export function nafEnMots(code, section) {
  const c = propre(code).toUpperCase();
  if (!c) return '';
  if (CODES_NAF[c]) return `${c} · ${CODES_NAF[c]()}`;
  const s = propre(section).toUpperCase();
  return SECTIONS_NAF[s] ? `${c} · ${SECTIONS_NAF[s]()}` : c;
}
// Commerce (achat-revente) : section G, divisions 45 à 47. Rien d'autre n'est suggéré.
export function activiteDeNaf(code, section) {
  const c = propre(code);
  if (/^4[5-7]\./.test(c) || propre(section).toUpperCase() === 'G') return 'vente';
  return null;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ── 5. LA REVUE : CE QUE LE REGISTRE DIT, CE QUI SERAIT ÉCRIT ────────────────
// rep : la réponse de la route (`lireReponseEntreprise`) ; fiche : « Ma facture » telle
// qu'elle est ; nomsVinted : nomsDuProfilVinted(...) ; saisi : le SIRET cherché.
// → { etat, montre: [{cle, valeur}], champs: [{champ, valeur, actuel, cas}], tva, suggestion }
//   etat : 'trouve' · 'ferme' · 'etab-ferme' · 'inconnu' · 'passu' · 'nom-different'
export const CHAMPS_FACTURE = ['nom', 'siret', 'adresse', 'codePostal', 'ville', 'forme'];
export function revueRegistre(rep, { fiche = {}, nomsVinted = [], saisi = '' } = {}) {
  let etat = etatRecherche(rep);
  const base = { etat, montre: [], champs: [], tva: null, suggestion: null, nom: '' };
  if (etat !== 'trouve' && etat !== 'ferme' && etat !== 'etab-ferme') return base;
  const ei = natureEI(rep);
  const montre = [];
  const m = (cle, valeur) => { if (propre(valeur)) montre.push({ cle, valeur: propre(valeur) }); };
  m('nom', rep.nom);
  m('siren', rep.siren);
  m('siret', rep.siret || saisi);
  m('adresse', [rep.adresse].filter(Boolean).join(' '));
  m('naf', nafEnMots(rep.ape, rep.section));
  m('forme', rep.nature ? String(rep.nature) : '');
  if (DATE_RE.test(propre(rep.dateCreation))) m('creation', rep.dateCreation);
  montre.push({ cle: 'etat', valeur: etat === 'trouve' ? 'active' : 'cessee' });
  if (rep.ei === true || rep.ei === false || rep.nature) montre.push({ cle: 'ei', valeur: ei ? 'oui' : 'non' });
  const calc = cleTvaIntra(rep.siren);
  const actifs = Array.isArray(rep.tva) ? rep.tva.map((x) => String(x || '').replace(/\s/g, '').toUpperCase()) : null;
  const tva = calc ? { numero: calc, auRegistre: !!(actifs && actifs.includes(calc)) } : null;
  if (etat !== 'trouve') return { ...base, etat, montre, tva, nom: propre(rep.nom) };
  if (nomCorrespond(rep.nom, nomsVinted) === 'non') etat = 'nom-different';
  const a = fiche && typeof fiche === 'object' ? fiche : {};
  const valeurs = {
    nom: propre(rep.nom),
    siret: siretSaisi(saisi).etat === 'ok' ? siretSaisi(saisi).ch : propre(rep.siret),
    adresse: rep.etabTrouve !== false ? rueDe(rep.adresse, rep.codePostal) : '',
    codePostal: rep.etabTrouve !== false && /^\d{5}$/.test(propre(rep.codePostal)) ? propre(rep.codePostal) : '',
    ville: rep.etabTrouve !== false ? propre(rep.ville) : '',
    forme: formeDeNature(rep.nature),
  };
  const champs = [];
  for (const c of CHAMPS_FACTURE) {
    const v = valeurs[c];
    if (!v) continue;
    const av = propre(a[c]);
    const egal = c === 'siret' ? av.replace(/\D/g, '') === v : av.toLowerCase() === v.toLowerCase();
    champs.push({ champ: c, valeur: v, actuel: av, cas: !av ? 'vide' : egal ? 'egal' : 'garde' });
  }
  const activite = activiteDeNaf(rep.ape, rep.section);
  const suggestion = activite ? { activite, taux: tauxMicro({ activite }) } : null;
  return { etat, montre, champs, tva, suggestion, nom: propre(rep.nom), societe: natureSociete(rep.nature), ei };
}

// ── 6. CE QUE « C'EST BIEN MOI » ÉCRIT ───────────────────────────────────────
// revue : revueRegistre(...) ; corrections : { champ: valeur } qu'il a tapées dans la
// feuille (seulement pour un champ VIDE de sa fiche) ; reponses : { regime, tvaRegime,
// taux: true|false } ; actuels : { fiche, regime, taux, microOptions } tels qu'enregistrés.
// → null (rien ne s'écrit : pas trouvé, cessée, nom différent) ou
//   { fiche: patch, regime, microOptions, taux } — chaque clé ABSENTE = rien à écrire.
export function ecritureCestMoi(revue, { corrections = {}, reponses = {}, actuels = {} } = {}) {
  if (!revue || revue.etat !== 'trouve') return null;
  const fiche = actuels.fiche && typeof actuels.fiche === 'object' ? actuels.fiche : {};
  const patch = {};
  for (const l of revue.champs || []) {
    if (l.cas !== 'vide' || propre(fiche[l.champ])) continue;          // une saisie n'est JAMAIS écrasée
    const c = corrections && Object.prototype.hasOwnProperty.call(corrections, l.champ) ? propre(corrections[l.champ]) : l.valeur;
    if (c) patch[l.champ] = c;
  }
  const r = reponses || {};
  if (!propre(fiche.tva_regime) && REGIMES_TVA.some((x) => x.v === r.tvaRegime)) patch.tva_regime = r.tvaRegime;
  if (!propre(fiche.email) && emailValide(r.email)) patch.email = propre(r.email);
  const regimeTva = propre(fiche.tva_regime) || patch.tva_regime || '';
  if (!propre(fiche.tva) && revue.tva && (revue.tva.auRegistre || regimeTva === 'normal' || regimeTva === 'marge')) patch.tva = revue.tva.numero;
  const out = { fiche: patch };
  const regimeDeja = actuels.regime != null && actuels.regime !== '';
  if (!regimeDeja && (r.regime === 'micro' || r.regime === 'societe')) out.regime = r.regime;
  const regime = regimeDeja ? actuels.regime : out.regime;
  const tauxDeja = actuels.taux != null && actuels.taux !== '';
  if (regime === 'micro' && !tauxDeja && revue.suggestion && r.taux === true) {
    out.taux = revue.suggestion.taux;
    const o = actuels.microOptions && typeof actuels.microOptions === 'object' ? actuels.microOptions : {};
    if (!o.activite) out.microOptions = { ...o, activite: revue.suggestion.activite };
  }
  return out;
}

// ── 7. « TOUT RENSEIGNER » : ce qui est complet, ce qui manque encore ───────
// Les gestes de la liste (liste FERMÉE : chacun a son libellé `cps.tout.geste.*`, audit-traduction C6).
export const GESTES_TOUT = ['facture', 'regime', 'tva', 'email'];
// fiche : la fiche APRÈS l'écriture prévue ; regime : `vinted_regime` après.
// → [{ cle, ok, geste }] — geste : 'regime' · 'tva' · 'email' · 'facture' (ouvrir Ma facture)
export function toutRenseigner(fiche, regime) {
  const f = fiche && typeof fiche === 'object' ? fiche : {};
  const manque = new Set(manquantsVendeur(f).map((x) => x.champ));
  const L = [];
  L.push({ cle: 'identite', ok: !manque.has('nom') && !manque.has('forme') && !manque.has('siret'), geste: 'facture' });
  L.push({ cle: 'adresse', ok: !manque.has('adresse') && !manque.has('codePostal') && !manque.has('ville'), geste: 'facture' });
  L.push({ cle: 'tva', ok: !manque.has('tva_regime') && !manque.has('tva_taux') && !manque.has('tva'), geste: manque.has('tva_regime') ? 'tva' : 'facture' });
  L.push({ cle: 'regime', ok: regime === 'micro' || regime === 'societe' || regime === 'marge' || regime === 'particulier', geste: 'regime' });
  L.push({ cle: 'email', ok: emailValide(f.email), geste: 'email' });
  return L;
}

// ── 8. LES COMPTES PRO À FÉLICITER (une fois chacun) ─────────────────────────
// profils : lignes projetées `{ uid, business, business_account_id, business_account, login }`;
// typeCompte : la règle `typeCompteVinted` ; vus : `vrm_pro_bravo_vu` ({ uids: [] }).
export function comptesProAFeliciter(profils, typeCompte, vus) {
  const deja = new Set((vus && Array.isArray(vus.uids) ? vus.uids : []).map(String));
  const out = [];
  for (const r of Array.isArray(profils) ? profils : []) {
    if (!r) continue;
    const uid = String(r.uid || ((String(r.id || '').match(/^harvest_(\d+)_profile$/) || [])[1]) || '');
    if (!/^\d{1,20}$/.test(uid) || deja.has(uid)) continue;
    const pro = typeof typeCompte === 'function' ? typeCompte({ user: { business: r.business, business_account_id: r.business_account_id, business_account: r.business_account } }) : null;
    if (pro !== true) continue;
    const ba = r.business_account && typeof r.business_account === 'object' ? r.business_account : null;
    out.push({ uid, login: propre(r.login), siretLu: siretDuProfilVinted(ba), noms: nomsDuProfilVinted(ba) });
  }
  return out;
}
export function marquerVu(vus, uid) {
  const l = (vus && Array.isArray(vus.uids) ? vus.uids : []).map(String);
  if (!l.includes(String(uid))) l.push(String(uid));
  return { uids: l, at: new Date().toISOString() };
}

// ── 9. LA FEUILLE NE REVIENT PAS (19 déc., bug de Julien : « ça n'enregistre pas, elle revient à chaque fois ») ──
// Avant : un drapeau « vu » dans le localStorage de CE navigateur seulement — un autre profil Chrome (un par compte
// Vinted), un autre ordinateur ou une reconnexion la remontrait, même avec « Ma facture » déjà remplie.
// ⚠️⚠️ (20 déc., Julien : « ça m'a encore proposé de renseigner mon entreprise, c'est pas possible ») UNE FOIS, POUR DE BON
// (§2.10 « pas chiant ») — remplace le « Plus tard = 7 jours » du 19 déc. Tout se lit dans SON compte :
//   · « Ma facture » (`vrm_pro_facture`) ENTAMÉE — un seul champ de son entreprise écrit (nom, SIRET, adresse, forme, TVA,
//     e-mail…), même incomplète — ⇒ plus jamais (la suite se fait dans Argent → Factures → Ma facture, quand il facture) ;
//   · la ligne `vrm_pro_bravo` : `fermee` (« Plus tard », la croix) ou un `fait[uid]` / `reporte[uid]` quelconque ⇒ plus
//     jamais, pour AUCUN de ses comptes Vinted (une seule invitation par vendeur, pas une par compte) ;
//   · l'ancien drapeau du navigateur (`vrm_pro_bravo_vu`, avant le 19 déc.) dit qu'il l'a déjà vue ⇒ plus jamais ;
//   · une lecture ratée (fiche ou ligne `null`) ⇒ on se tait (« pas su » ne vaut pas « montre-la »).
export const CLE_BRAVO_LIGNE = 'vrm_pro_bravo';
const objet = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Les champs qu'IL écrit (pas les défauts de la fiche : préfixe « FA », couleur, envoi par VRM…).
export const CHAMPS_ENTREPRISE = ['nom', 'siret', 'adresse', 'codePostal', 'ville', 'forme', 'tva_regime', 'tva', 'rcs', 'capital', 'email', 'telephone', 'nif', 'partitaIva', 'codiceFiscale', 'rea', 'steuernummer', 'ustIdNr', 'utr', 'vatGb', 'bce', 'kvk', 'btwNl', 'nifPt', 'tvaIntra', 'ein'];   // (23 déc.) + l'EIN américain   // (22 déc.) + les numéros des autres pays (src/pays.js)
export function ficheASiret(fiche) { return objet(fiche) && verifierSiret(String(fiche.siret || '').replace(/[\s.-]/g, '')).etat === 'ok'; }
export function ficheEntamee(fiche) { return objet(fiche) && CHAMPS_ENTREPRISE.some((c) => propre(fiche[c]) !== ''); }
const nonVide = (o) => objet(o) && Object.keys(o).length > 0;
export function bravoDejaTranche(etat, vuLocal) {
  if (objet(etat) && (etat.fermee || nonVide(etat.fait) || nonVide(etat.reporte))) return true;
  return !!(vuLocal && Array.isArray(vuLocal.uids) && vuLocal.uids.length);
}
// ── 10. (22 déc., Julien : « dès que je me connecte sur mon ordi, ça me demande de renseigner mon entreprise, je l'ai
// déjà fait au moins 10 fois ») ── Cause mesurée : jusqu'au 22 déc. au matin, la production portait encore le drapeau « vu »
// du NAVIGATEUR (un profil Chrome par compte Vinted ⇒ la feuille dans chacun) ; la règle §9 n'y est arrivée que le 22 déc.
// (train app 3). Ce qui restait ouvert, fermé ici :
//   · son entreprise rangée sous une ANCIENNE clé (les réglages de reçu d'avant « Ma facture » : `vinted_invoice_settings`,
//     `vinted_entreprises` de la ligne `main`, ou des noms de champs anciens dans la fiche) compte comme renseignée — rien
//     n'est redemandé, rien n'est réécrit à sa place ;
//   · « Non merci » dont l'écriture dans SON compte a échoué (réseau coupé) : la feuille revenait à l'ouverture suivante.
//     Désormais l'écriture est retentée ; si elle échoue encore, le choix est gardé EN ATTENTE sur cet appareil
//     (`vrm_pro_bravo_attente`), la feuille se tait, et l'ouverture suivante renvoie le choix dans son compte.
export const CLE_BRAVO_ATTENTE = 'vrm_pro_bravo_attente';
const ANCIENS_CHAMPS = { companyName: 'nom', raisonSociale: 'nom', raison_sociale: 'nom', companyAddress: 'adresse', companyType: 'forme', siret: 'siret', siren: 'siret', email: 'email' };
const champsAnciens = (o) => {
  const out = {};
  if (!objet(o)) return out;
  for (const [a, n] of Object.entries(ANCIENS_CHAMPS)) if (propre(o[a]) !== '' && !out[n]) out[n] = propre(o[a]);
  return out;
};
// Ce que les anciennes clés disent déjà de son entreprise : { nom?, adresse?, forme?, siret?, email? } (vide = rien).
export function entrepriseDesAnciennes({ fiche = null, invoiceSettings = null, entreprises = null } = {}) {
  const ents = Array.isArray(entreprises) ? entreprises.filter(objet) : [];
  return { ...champsAnciens(invoiceSettings), ...ents.reduce((acc, e) => ({ ...champsAnciens(e), ...acc }), {}), ...champsAnciens(fiche) };
}
export function entrepriseConnue(fiche, anciennes = null) {
  if (ficheEntamee(fiche)) return true;
  return Object.keys(entrepriseDesAnciennes({ fiche, ...(objet(anciennes) ? anciennes : {}) })).length > 0;
}
// Un choix gardé en attente sur cet appareil (`{ at, quoi: 'fermee' | 'fait', uid? }`).
export function attenteValide(a) { return objet(a) && (a.quoi === 'fermee' || a.quoi === 'fait') && Number.isFinite(Date.parse(a.at || '')); }
export function etatDepuisAttente(etat, a) {
  if (!attenteValide(a)) return null;
  const t = Date.parse(a.at);
  return a.quoi === 'fait' && a.uid ? etatFait(etat, a.uid, t) : etatFerme(etat, t);
}
// (27 déc., Julien : « le bravo, j'ai vu que tu avais un compte pro, tout le temps […] c'est une fois ») TROIS voix disaient la même chose
// (cette feuille, « Compte pro détecté », le robot) et chacune ne retenait que SA fermeture. `dejaDit` : l'une d'elles l'a DÉJÀ dit
// (registre des comptes pro, questions posées, mémoire du robot) ⇒ plus jamais. Et c'est retenu dès l'AFFICHAGE, plus à la fermeture.
export function proDejaDit({ registre = null, questions = null, robot = null } = {}) {
  const r = objet(registre) ? registre : {}, q = objet(questions) && objet(questions.q) ? questions.q : {}, m = objet(robot) && objet(robot.m) ? robot.m : {};
  return nonVide(r.vus) || nonVide(r.liens) || Object.keys(q).some((k) => k.startsWith('comptePro:')) || objet(m.pro);
}
export function bravoAMontrer({ fiche, etat, vuLocal = null, anciennes = null, attente = null, dejaDit = false }) {
  if (dejaDit === true) return false;
  if (!objet(fiche) || !objet(etat)) return false;            // pas su ⇒ rien
  if (entrepriseConnue(fiche, anciennes)) return false;
  if (attenteValide(attente)) return false;                   // son choix attend d'être renvoyé : déjà tranché
  return !bravoDejaTranche(etat, vuLocal);
}
// « Plus tard », la croix : fermée POUR DE BON (la date dit seulement quand).
export function etatFerme(etat, maintenant = Date.now()) {
  const e = objet(etat) ? etat : {};
  return { ...e, fermee: e.fermee || new Date(maintenant).toISOString() };
}
export function etatFait(etat, uid, maintenant = Date.now()) {
  const e = objet(etat) ? etat : {};
  return { ...e, fermee: e.fermee || new Date(maintenant).toISOString(), fait: { ...(objet(e.fait) ? e.fait : {}), [String(uid)]: new Date(maintenant).toISOString() } };
}
