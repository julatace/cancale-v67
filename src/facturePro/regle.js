import { gabaritMail } from '../../api/_lib/mail-gabarit.js';
import { traductionContenu, MESSAGE_DEFAUT_EN } from './anglais.js';
import { langueFactureValide, traductionContenuL, MESSAGE_DEFAUT_L, MESSAGE_DEFAUT_AVOIR_L, biL, langueDe, mot, detailsPropres } from './langues.js';
// ════════════════════════════════════════════════════════════════════════════
//  LA FACTURE PRO — la règle (2 novembre)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « mettre à disposition la possibilité de créer sa propre facture
// quand on est en compte Pro […] on remplit toutes les informations
// nécessaires, on peut mettre son logo, et à côté de chaque vente
// professionnelle on appuie sur “Envoyer la facture à l'acheteur” et VRM
// l'envoie. Une facture personnalisable, mais une VRAIE facture, parfaite. »
//
// Ce module est PUR (aucun accès réseau, aucun DOM) : l'app l'utilise pour
// l'aperçu et le PDF, le serveur (api/_lib/facture-pro.js) pour émettre et
// envoyer — la MÊME règle des deux côtés (§11), jamais deux copies.
//
// ── CE QU'UNE FACTURE DOIT PORTER (vente de biens à un particulier, France) ──
// Code de commerce L441-9, CGI art. 242 nonies A de l'annexe II :
//   · numéro unique, d'une séquence chronologique continue (aucun trou, aucun
//     doublon) ; date d'émission ; date de la vente (livraison) si différente ;
//   · vendeur : nom ou dénomination, forme (« EI » pour un entrepreneur
//     individuel, obligatoire depuis mai 2022), adresse, SIREN/SIRET,
//     immatriculation (RCS…) pour une société, capital pour une société,
//     n° de TVA intracommunautaire si assujetti ;
//   · acheteur : nom et adresse ;
//   · désignation, quantité, prix unitaire HT, taux et montant de TVA, total
//     HT et TTC — ou la MENTION qui remplace la TVA :
//       - franchise en base : « TVA non applicable, art. 293 B du CGI » ;
//       - régime de la marge (biens d'occasion) : « Régime particulier – Biens
//         d'occasion » (art. 297 A et 242 nonies A, I-13°), et la TVA ne doit
//         JAMAIS apparaître sur la facture (art. 297 E) ;
//   · date du paiement (facture acquittée).
//   Les pénalités de retard et l'indemnité de 40 € ne concernent que les
//   ventes entre professionnels : une vente Vinted est payée d'avance par un
//   particulier, la facture est acquittée.
//   Les nouvelles mentions de la réforme (SIREN du client, nature de
//   l'opération…) visent les factures entre entreprises ; la nature
//   « Livraison de biens » est écrite quand même (elle ne coûte rien).
//
// ── LES GARANTIES ───────────────────────────────────────────────────────────
// · Aucune donnée inventée : un champ obligatoire manquant ⇒ PAS de facture,
//   et la liste de ce qui manque, en mots (`manquantsVendeur`, `manquantsVente`).
// · Le régime de TVA n'est JAMAIS deviné (`tva` absent = pas choisi).
// · Tous les montants en CENTIMES entiers (jamais 0,1 + 0,2).
// · Une facture émise est un INSTANTANÉ (`contenuFacture`) : elle ne change
//   plus jamais, même si la fiche entreprise change ensuite.

export const MENTION_FRANCHISE = 'TVA non applicable, art. 293 B du CGI';
export const MENTION_MARGE = "Régime particulier – Biens d'occasion (art. 297 A du CGI)";
export const NATURE = 'Livraison de biens';
export const TAUX_TVA = [20, 10, 5.5, 2.1];

// Les régimes de TVA proposés, dans l'ordre de l'écran.
export const REGIMES_TVA = [
  { v: 'franchise', l: 'Franchise de TVA', d: 'Micro-entreprise sous le seuil : pas de TVA, la mention « art. 293 B » est écrite.' },
  { v: 'marge', l: 'TVA sur la marge', d: "Revente de biens d'occasion : le prix est écrit sans TVA, avec la mention « Biens d'occasion »." },
  { v: 'normal', l: 'TVA classique', d: 'La TVA est calculée sur le prix et écrite sur la facture.' },
];
export const FORMES = [
  { v: 'EI', l: 'Entrepreneur individuel (EI)', societe: false },
  { v: 'EURL', l: 'EURL', societe: true },
  { v: 'SASU', l: 'SASU', societe: true },
  { v: 'SARL', l: 'SARL', societe: true },
  { v: 'SAS', l: 'SAS', societe: true },
];
export const estSociete = (forme) => !!(FORMES.find((f) => f.v === forme) || {}).societe;

// Les couleurs proposées pour personnaliser la facture (une seule, discrète :
// le filet du tableau et le numéro). Jamais une couleur libre qui rendrait le
// texte illisible à l'impression.
// (11 déc., budget-stable) définies dans ./couleurs.js (lues aussi par ./fiche.js sans ce fichier) — réexportées ici.
import { COULEURS } from './couleurs.js';
export { COULEURS };

const txt = (v) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : v == null ? '' : String(v).replace(/\s+/g, ' ').trim());
const lignes = (v) => String(v == null ? '' : v).split(/\r?\n/).map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

// ── SIREN / SIRET : clé de Luhn (La Poste à part) ───────────────────────────
const luhnOk = (ch) => { let s = 0; for (let i = 0; i < ch.length; i++) { let n = Number(ch[ch.length - 1 - i]); if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; } s += n; } return s % 10 === 0; };
export function verifierSiret(brut) {
  const ch = String(brut || '').replace(/[\s.-]/g, '');
  if (!ch) return { etat: 'vide' };
  if (!/^\d+$/.test(ch)) return { etat: 'invalide', raison: 'il ne doit contenir que des chiffres' };
  if (ch.length !== 9 && ch.length !== 14) return { etat: 'invalide', raison: `${ch.length} chiffres — un SIREN en a 9, un SIRET 14` };
  const siren = ch.slice(0, 9);
  if (!luhnOk(siren)) return { etat: 'invalide', raison: 'la clé de contrôle ne correspond pas (faute de frappe ?)' };
  if (ch.length === 14 && !(siren === '356000000' ? ch.split('').reduce((s, c) => s + Number(c), 0) % 5 === 0 : luhnOk(ch))) return { etat: 'invalide', raison: 'la clé de contrôle du SIRET ne correspond pas (faute de frappe ?)' };
  return { etat: 'ok', siren, siret: ch.length === 14 ? ch : '' };
}
// N° de TVA intracommunautaire français : FR + 2 caractères + SIREN.
export const tvaIntraValide = (v) => /^FR[0-9A-Z]{2}\d{9}$/.test(String(v || '').replace(/\s/g, '').toUpperCase());
export const emailValide = (v) => /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(String(v || '').trim());
export const prefixeValide = (v) => /^[A-Z0-9]{1,6}$/.test(String(v || ''));

// ── LA FICHE DU VENDEUR (ligne `vrm_pro_facture`) ───────────────────────────
// Rend la liste de ce qui manque pour émettre une facture conforme, en mots,
// chacun avec le nom du champ (l'écran met le doigt dessus). Vide = prête.
export function manquantsVendeur(cfg) {
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  const m = [];
  if (!txt(c.nom)) m.push({ champ: 'nom', l: c.forme === 'EI' || !c.forme ? 'ton nom et prénom (ou ton nom commercial)' : 'la raison sociale' });
  if (!FORMES.some((f) => f.v === c.forme)) m.push({ champ: 'forme', l: 'la forme de ton entreprise (EI, SASU…)' });
  const s = verifierSiret(c.siret);
  if (s.etat === 'vide') m.push({ champ: 'siret', l: 'ton SIRET' });
  else if (s.etat !== 'ok') m.push({ champ: 'siret', l: `un SIRET valide (${s.raison})` });
  if (!txt(c.adresse)) m.push({ champ: 'adresse', l: "l'adresse de ton entreprise" });
  if (!/^\d{5}$/.test(txt(c.codePostal))) m.push({ champ: 'codePostal', l: 'le code postal (5 chiffres)' });
  if (!txt(c.ville)) m.push({ champ: 'ville', l: 'la ville' });
  if (!REGIMES_TVA.some((r) => r.v === c.tva_regime)) m.push({ champ: 'tva_regime', l: 'ton régime de TVA' });
  if (c.tva_regime === 'normal' && !TAUX_TVA.includes(Number(c.tva_taux))) m.push({ champ: 'tva_taux', l: 'le taux de TVA' });
  if ((c.tva_regime === 'normal' || c.tva_regime === 'marge') && !tvaIntraValide(c.tva)) m.push({ champ: 'tva', l: 'ton n° de TVA intracommunautaire (FR + 11 caractères)' });
  if (estSociete(c.forme)) {
    if (!txt(c.rcs)) m.push({ champ: 'rcs', l: "l'immatriculation (ex. RCS Rennes)" });
    if (!txt(c.capital)) m.push({ champ: 'capital', l: 'le capital social' });
  }
  if (c.prefixe != null && c.prefixe !== '' && !prefixeValide(c.prefixe)) m.push({ champ: 'prefixe', l: 'un préfixe de numéro en lettres majuscules et chiffres (6 au plus)' });
  return m;
}

// ── LA VENTE ────────────────────────────────────────────────────────────────
// `v` = { acheteur: {nom, adresse, email}, designation, centimes, venteLe,
//         reference, plateforme }.
export function manquantsVente(v, { pourEnvoi = false } = {}) {
  const x = v && typeof v === 'object' ? v : {};
  const a = x.acheteur || {};
  const m = [];
  if (!txt(a.nom)) m.push({ champ: 'acheteurNom', l: "le nom de l'acheteur" });
  if (!lignes(a.adresse).length) m.push({ champ: 'acheteurAdresse', l: "l'adresse de l'acheteur" });
  if (pourEnvoi && !emailValide(a.email)) m.push({ champ: 'acheteurEmail', l: "l'adresse e-mail de l'acheteur" });
  if (!txt(x.designation)) m.push({ champ: 'designation', l: "la désignation de l'article" });
  if (!(Number.isInteger(x.centimes) && x.centimes > 0)) m.push({ champ: 'prix', l: 'le prix' });
  if (!Number.isFinite(Date.parse(x.venteLe || ''))) m.push({ champ: 'venteLe', l: 'la date de la vente' });
  return m;
}

// ── LES MONTANTS ────────────────────────────────────────────────────────────
// Le prix payé par l'acheteur pour l'article est un prix TTC. Rend des
// centimes entiers : { ht, tva, ttc, taux } — `tva` null quand elle ne doit
// pas apparaître (franchise : il n'y en a pas ; marge : elle est interdite
// sur la facture, art. 297 E).
export function montants(centimesTTC, regime, taux) {
  const ttc = Math.round(Number(centimesTTC));
  if (!Number.isInteger(ttc) || ttc <= 0) return null;
  if (regime === 'normal') {
    const t = Number(taux);
    if (!TAUX_TVA.includes(t)) return null;
    const ht = Math.round(ttc * 1000 / (1000 + t * 10));
    return { ht, tva: ttc - ht, ttc, taux: t };
  }
  if (regime === 'franchise' || regime === 'marge') return { ht: ttc, tva: null, ttc, taux: null };
  return null;
}

export const numeroFacture = (prefixe, annee, n, type = 'facture') =>
  `${type === 'avoir' ? 'AV' : (prefixeValide(prefixe) ? prefixe : 'FA')}-${annee}-${String(n).padStart(4, '0')}`;

// Les chiffres à l'écran et sur le PDF : « 1 234,50 € » (espace fine insécable
// remplacée par une espace simple : la police standard du PDF ne l'a pas).
export const euros = (c) => {
  const neg = c < 0; const a = Math.abs(Math.round(c));
  const e = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${neg ? '-' : ''}${e},${String(a % 100).padStart(2, '0')}\u00a0€`;
};
const pad = (n) => String(n).padStart(2, '0');
// Une date « jj/mm/aaaa » à l'heure de Paris (une vente à 23 h 30 le 31 ne
// devient pas le 1er sur un serveur réglé en UTC).
export function jourParis(t) {
  const d = new Date(typeof t === 'number' ? t : Date.parse(t || ''));
  if (isNaN(d)) return '';
  try {
    const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(d);
    const g = (k) => (p.find((x) => x.type === k) || {}).value;
    return `${g('day')}/${g('month')}/${g('year')}`;
  } catch (_) { return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`; }
}
export const anneeParis = (t) => Number(jourParis(t).slice(-4)) || new Date(t).getFullYear();

// (11 nov., lot ventes-lot) UNE VENTE EN LOT : une facture, UNE LIGNE PAR ARTICLE. `vente.lignes`
// = [{ designation, centimes }] (src/venteLot.js `lignesFactureLot`, parts réparties au centime).
// Elles ne valent que si leur somme est EXACTEMENT le prix de la vente ; sinon la ligne unique
// d'avant (jamais un total qui diffère du prix encaissé). Le HT de chaque ligne suit la règle du
// régime ; la dernière ligne prend l'écart d'arrondi pour que la somme soit le HT de la facture.
export function lignesDeVente(vente, mt, c, signe = 1) {
  const L = Array.isArray(vente && vente.lignes) ? vente.lignes : null;
  const unique = [{ designation: txt(vente.designation), quantite: 1, unite: signe * mt.ht, total: signe * mt.ht }];
  if (!L || L.length < 2 || !L.every((l) => l && txt(l.designation) && Number.isInteger(l.centimes) && l.centimes > 0)) return unique;
  if (L.reduce((s, l) => s + l.centimes, 0) !== vente.centimes) return unique;
  let reste = mt.ht;
  return L.map((l, i) => {
    const m = montants(l.centimes, c.tva_regime, c.tva_taux);
    const ht = i === L.length - 1 ? reste : (m ? m.ht : l.centimes);
    reste -= ht;
    return { designation: txt(l.designation).slice(0, 400), quantite: 1, unite: signe * ht, total: signe * ht };
  });
}

// ── L'INSTANTANÉ D'UNE FACTURE ──────────────────────────────────────────────
// Tout ce que le PDF dessine, et rien d'autre : il se refait à l'identique des
// années plus tard. Lève une erreur (avec la liste) si quelque chose manque —
// l'appelant vérifie AVANT avec `manquantsVendeur` / `manquantsVente`.
export function contenuFacture(cfg, vente, { numero, emiseLe, type = 'facture', origine = null, langue = 'fr' }) {
  const mv = manquantsVendeur(cfg); const mvt = manquantsVente(vente);
  if (mv.length || mvt.length) { const e = new Error('incomplet'); e.manquants = [...mv, ...mvt]; throw e; }
  const c = cfg;
  const signe = type === 'avoir' ? -1 : 1;
  const mt = montants(vente.centimes, c.tva_regime, c.tva_taux);
  const s = verifierSiret(c.siret);
  const forme = c.forme;
  const nomVendeur = txt(c.nom);
  // « EI » accolé au nom pour un entrepreneur individuel (sauf s'il y est déjà).
  const nomAffiche = forme === 'EI' && !/(^|\s)(EI|Entrepreneur individuel)(\s|$)/i.test(nomVendeur) ? `${nomVendeur} EI` : nomVendeur;
  const legal = [];
  if (forme && forme !== 'EI') legal.push(`${forme}${txt(c.capital) ? ` au capital de ${txt(c.capital).replace(/\s*€?$/, '')}\u00a0€` : ''}`);
  legal.push(s.siret ? `SIRET ${s.siret.replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, '$1 $2 $3 $4')}` : `SIREN ${s.siren.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}`);
  if (txt(c.rcs)) legal.push(txt(c.rcs));
  if (tvaIntraValide(c.tva)) legal.push(`TVA ${String(c.tva).replace(/\s/g, '').toUpperCase()}`);
  const mentions = [];
  if (c.tva_regime === 'franchise') mentions.push(MENTION_FRANCHISE);
  if (c.tva_regime === 'marge') mentions.push(MENTION_MARGE);
  const venteLe = Date.parse(vente.venteLe);
  // (10 nov., lot T) « Facture en anglais » : la traduction est FIGÉE dans
  // l'instantané (./anglais.js) ; le français reste, mot pour mot.
  // (1er déc.) La langue suit la DESTINATION de l'acheteur (./langues.js) : l'anglais garde
  // sa forme connue (`anglais`), l'espagnol, l'italien et l'allemand vont dans `traduction`.
  // Français ⇒ aucune clé ajoutée (l'instantané d'avant, octet pour octet).
  const lg = langueFactureValide(langue) || 'fr';
  const anglais = lg === 'en' ? { anglais: traductionContenu({ mentions, venteJour: jourParis(venteLe), plateforme: txt(vente.plateforme) }) }
    : lg !== 'fr' ? { traduction: traductionContenuL({ mentions, venteJour: jourParis(venteLe), plateforme: txt(vente.plateforme), langue: lg }) } : {};
  // (1er déc.) Le détail de l'article (marque, taille, couleur, état, N°) sur une vente d'UN article ;
  // absent ⇒ aucune clé (l'instantané d'avant).
  const details = detailsPropres(vente.details);
  const lignesV = lignesDeVente(vente, mt, c, signe);
  if (details && lignesV.length === 1) lignesV[0] = { ...lignesV[0], details };
  const contenu = {
    v: 1,
    type,
    numero: String(numero),
    origine: origine ? String(origine) : null,             // la facture qu'un avoir annule
    emiseLe: new Date(emiseLe).toISOString(),
    emiseJour: jourParis(emiseLe),
    venteJour: jourParis(venteLe),
    vendeur: {
      nom: nomAffiche,
      adresse: [txt(c.adresse), `${txt(c.codePostal)} ${txt(c.ville)}`.trim()],
      legal,
      email: emailValide(c.email) ? txt(c.email) : '',
      telephone: txt(c.telephone),
    },
    acheteur: {
      nom: txt(vente.acheteur.nom),
      adresse: lignes(vente.acheteur.adresse),
      email: emailValide(vente.acheteur.email) ? txt(vente.acheteur.email) : '',
    },
    lignes: lignesV,
    regime: c.tva_regime,
    taux: mt.taux,
    totaux: { ht: signe * mt.ht, tva: mt.tva == null ? null : signe * mt.tva, ttc: signe * mt.ttc },
    nature: NATURE,
    paiement: type === 'avoir'
      ? 'Montant remboursé à l\'acheteur.'
      : `Facture acquittée — payée le ${jourParis(venteLe)}${txt(vente.plateforme) ? ` via ${txt(vente.plateforme)}` : ''}.${txt(c.mentionPaiement) ? ` ${txt(c.mentionPaiement).slice(0, 200)}` : ''}`,
    reference: txt(vente.reference) ? `${txt(vente.plateforme) || 'Vente'} n° ${txt(vente.reference)}` : '',
    mentions,
    note: String(c.note || '').slice(0, 600).trim(),
    couleur: COULEURS.includes(c.couleur) ? c.couleur : COULEURS[0],
    logo: typeof c.logo === 'string' && /^data:image\/(png|jpeg);base64,/.test(c.logo) && c.logo.length <= LOGO_MAX ? c.logo : '',
    ...anglais,
  };
  // (11 nov., lot tva-marge) Régime de la marge : AUCUNE TVA apparente (CGI art. 297 E).
  // Une facture qui en porterait une n'est jamais produite — l'appelant le sait AVANT de
  // prendre un numéro (`refusMarge`).
  const ta = tvaApparente(contenu);
  if (ta) { const e = new Error(ta); e.code = 'tva_apparente'; e.manquants = [{ champ: 'tva_regime', l: ta }]; throw e; }
  return contenu;
}

// ── TVA SUR MARGE : PAS DE TVA APPARENTE (11 nov., lot tva-marge) ───────────
// CGI art. 297 E (source citée, page Légifrance pas joignable depuis la session : à
// vérifier sur la page officielle) : l'assujetti-revendeur au régime de la marge ne peut
// pas faire apparaître la TVA sur ses factures ; la facture porte la mention
// « Régime particulier – Biens d'occasion » (ann. II art. 242 nonies A, I-13°).
// Rend la RAISON du refus (texte), ou '' si la facture est conforme (ou pas en marge).
const TVA_CHIFFREE_RE = /\bTVA\b[^\n]{0,24}?\d+(?:[.,]\d+)?\s*%|\b(?:HT|TTC)\b|hors\s+taxes?|toutes\s+taxes/i;
export function tvaApparente(c) {
  if (!c || c.regime !== 'marge') return '';
  const T = c.totaux || {};
  if (T.tva != null || c.taux != null) return 'TVA sur marge : la facture ne doit montrer aucun montant de TVA (CGI art. 297 E).';
  if (Number.isInteger(T.ht) && Number.isInteger(T.ttc) && T.ht !== T.ttc) return 'TVA sur marge : pas de « HT » distinct du total (CGI art. 297 E).';
  if ((c.lignes || []).some((l) => l && (l.tva != null || l.taux != null))) return 'TVA sur marge : une ligne porte de la TVA (CGI art. 297 E).';
  const mentions = Array.isArray(c.mentions) ? c.mentions : [];
  if (!mentions.includes(MENTION_MARGE)) return "TVA sur marge : la mention « Régime particulier – Biens d'occasion » manque.";
  if (mentions.includes(MENTION_FRANCHISE)) return 'TVA sur marge : la mention de franchise (art. 293 B) ne peut pas y figurer.';
  const textes = [...(c.lignes || []).map((l) => l && l.designation), c.note, c.paiement].filter((x) => typeof x === 'string');
  if (textes.some((t) => TVA_CHIFFREE_RE.test(t))) return 'TVA sur marge : un texte de la facture parle de TVA chiffrée ou de « HT/TTC » — retire-le (CGI art. 297 E).';
  return '';
}
// Le contrôle AVANT le numéro (serveur) : l'instantané d'essai, sans rien écrire.
export function refusMarge(cfg, vente) {
  if (!cfg || cfg.tva_regime !== 'marge') return '';
  try { contenuFacture(cfg, vente, { numero: 'FA-2000-0001', emiseLe: Date.now() }); return ''; } catch (e) { return e && e.code === 'tva_apparente' ? e.message : ''; }
}
// Le logo : une image PNG ou JPEG, réduite par l'app avant d'être rangée.
export const LOGO_MAX = 200 * 1024;

// Le nom de fichier : « Facture-FA-2026-0006.pdf ».
export const nomFichier = (contenu) => `${contenu.type === 'avoir' ? 'Avoir' : 'Facture'}-${String(contenu.numero).replace(/[^\w-]/g, '')}.pdf`;

// ── L'E-MAIL À L'ACHETEUR ───────────────────────────────────────────────────
// (14 déc. — Julien : « Le mail des factures aussi doit pouvoir être personnalisable parce qu'il est vraiment
// dégueulasse ») Un e-mail par défaut COURT (le bonjour, une phrase avec le n° et le montant, la signature) et, dans
// « Ma facture », SON objet (`cfg.sujet`) et SON texte (`cfg.message`), rangés dans sa fiche `vrm_pro_facture`
// (app_data, côté serveur : l'envoi automatique les lit là).
// Les variables, et SEULEMENT elles (accents permis : {prénom} = {prenom}, {numéro} = {numero}) :
//   {prénom}   le premier mot du nom de l'acheteur sur la facture (vide ⇒ retiré avec son espace) ;
//   {numéro}   le n° de la pièce ; {montant} le total de la pièce (positif, « 129,50 € ») ;
//   {acheteur} le nom entier ; {article} la 1re désignation ; {boutique} son nom ; {origine} la facture qu'un avoir annule.
// Une variable inconnue, une accolade seule, un texte trop long : REFUSÉ à l'enregistrement (`refusModeleMail`, dit
// sous le champ). Un modèle refusé qui serait quand même en base n'est jamais envoyé tel quel (jamais « {nom} » chez
// l'acheteur) : le texte proposé part à sa place et `modeleRefuse` le dit (l'aperçu de l'app l'écrit).
export const VARIABLES_MAIL = ['prenom', 'numero', 'montant', 'acheteur', 'article', 'boutique', 'origine'];
export const SUJET_MAX = 150;
export const MESSAGE_MAX = 2000;
const cleVariable = (k) => String(k || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
export function refusModeleMail(texte, { max = MESSAGE_MAX, sujet = false } = {}) {
  const t = String(texte == null ? '' : texte);
  if (!t.trim()) return null;                                           // vide = le texte proposé
  if (t.length > max) return { code: 'long', max };
  if (sujet && /[\r\n]/.test(t)) return { code: 'ligne' };
  const inconnues = [...t.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).filter((k) => !VARIABLES_MAIL.includes(cleVariable(k)));
  if (inconnues.length) return { code: 'inconnue', inconnues: [...new Set(inconnues)] };
  if (/[{}]/.test(t.replace(/\{[^{}]*\}/g, ''))) return { code: 'accolade' };
  return null;
}
// La phrase du refus (français : l'écran l'écrit sous le champ).
export function phraseRefusModele(r) {
  if (!r) return '';
  if (r.code === 'long') return `Trop long : ${r.max} caractères au plus.`;
  if (r.code === 'ligne') return 'L’objet tient sur une seule ligne.';
  if (r.code === 'inconnue') return `${r.inconnues.map((k) => `{${k}}`).join(', ')} n’existe pas. Utilise {prénom}, {numéro}, {montant}.`;
  return 'Une accolade { ou } est seule : écris {prénom}, {numéro} ou {montant}.';
}
// Remplir un modèle (déjà accepté) avec les valeurs de LA pièce.
export function remplirModeleMail(modele, vals) {
  return String(modele || '')
    .replace(/ ?\{([^{}]*)\}/g, (tout, k) => {
      const c = cleVariable(k);
      const v = String(vals[c] == null ? '' : vals[c]);
      if (!v && c === 'prenom') return '';                              // « Bonjour {prénom}, » ⇒ « Bonjour, »
      return (tout.startsWith(' ') ? ' ' : '') + v;
    });
}
export function valeursMail(contenu) {
  const T = contenu && contenu.totaux;
  const nom = String((contenu && contenu.acheteur && contenu.acheteur.nom) || '').trim();
  return { prenom: nom.split(/\s+/)[0] || '', numero: contenu.numero, montant: T && Number.isInteger(T.ttc) ? euros(Math.abs(T.ttc)) : '',
    acheteur: nom, article: (contenu.lignes[0] || {}).designation || '', boutique: contenu.vendeur.nom, origine: contenu.origine || '' };
}
export const MESSAGE_DEFAUT = 'Bonjour {prenom},\nVoici votre facture {numero} de {montant}, en pièce jointe.\n\nMerci et à bientôt,\n{boutique}';
export function messageEmail(cfg, contenu) {
  // (10 nov.) Facture en anglais : le message par défaut est anglais PUIS français ;
  // un message écrit par le vendeur reste le sien, jamais traduit.
  const lg = langueDe(contenu);
  // (7 déc., fix-mails-cycle) Un AVOIR sans message écrit par le vendeur : SON texte par défaut (« l'avoir …, qui annule
  // la facture … »), jamais « la facture AV-… pour votre achat ».
  const avoir = contenu.type === 'avoir';
  const baseFr = avoir ? MESSAGE_DEFAUT_AVOIR_L.fr : MESSAGE_DEFAUT;
  const defautL = avoir ? (lg !== 'fr' ? MESSAGE_DEFAUT_AVOIR_L[lg] || '' : '') : lg === 'en' ? MESSAGE_DEFAUT_EN : MESSAGE_DEFAUT_L[lg] || '';
  const defaut = defautL ? `${defautL}\n\n—\n\n${baseFr}` : baseFr;
  const sien = String((cfg && cfg.message) || '').trim();
  const sienSujet = String((cfg && cfg.sujet) || '').trim();
  const refusM = sien ? refusModeleMail(sien) : null;
  const refusS = sienSujet ? refusModeleMail(sienSujet, { max: SUJET_MAX, sujet: true }) : null;
  const vals = valeursMail(contenu);
  const corps = remplirModeleMail(sien && !refusM ? sien : defaut, vals).slice(0, 3000);
  const libDoc = contenu.type === 'avoir' ? 'Avoir' : 'Facture';
  const sujetDefaut = `${lg !== 'fr' ? `${libDoc} / ${mot(libDoc, lg)}` : libDoc} ${contenu.numero} — ${contenu.vendeur.nom}`;
  const sujet = (sienSujet && !refusS ? remplirModeleMail(sienSujet, vals).replace(/\s+/g, ' ').trim() || sujetDefaut : sujetDefaut).slice(0, 200);
  return { sujet, corps, modeleRefuse: !!(refusM || refusS) };
}

// ── L'ADRESSE DE L'ACHETEUR, TELLE QUE VINTED L'ÉCRIT DANS L'E-MAIL PRO ─────
// Mesuré (2 nov., 5 ventes Pro réelles, formes seulement) : « rue, [n°], ville,
// code postal, code pays, pays » sur une ligne. On la remet en lignes postales :
// « 12 rue X » / « 75011 Paris » / (pays s'il n'est pas la France). Rien n'est
// inventé : une forme inattendue est rendue telle quelle, virgules comprises.
export function adresseVintedLisible(brut) {
  const parts = String(brut || '').split(/\s*,\s*/).map((x) => x.trim()).filter(Boolean);
  if (parts.length < 3) return parts.join(', ');
  let pays = '';
  if (/^[A-Z]{2}$/.test(parts[parts.length - 2] || '') && /^[^\d]+$/.test(parts[parts.length - 1])) { pays = parts.pop(); parts.pop(); }
  let iCp = -1;
  for (let i = parts.length - 1; i >= 1; i--) if (/^(?=(?:\D*\d){3})[A-Z0-9 -]{3,10}$/i.test(parts[i])) { iCp = i; break; }
  if (iCp < 2) return [parts.join(', '), pays && !/^france$/i.test(pays) ? pays : ''].filter(Boolean).join('\n');
  const ville = parts[iCp - 1];
  const rue = parts.slice(0, iCp - 1);
  if (rue.length === 2 && /^\d+\s?[a-z]?$/i.test(rue[1])) rue.splice(0, 2, `${rue[1]} ${rue[0]}`);
  const fin = parts.slice(iCp + 1);
  return [rue.join(', '), `${parts[iCp]} ${ville}`, ...fin, pays && !/^france$/i.test(pays) ? pays : ''].filter(Boolean).join('\n');
}

// ════════════════════════════════════════════════════════════════════════════
//  (6 nov.) « MA FACTURE » : L'APERÇU QUI SUIT LA FRAPPE, MÊME INCOMPLET
// ════════════════════════════════════════════════════════════════════════════
// Julien : « un endroit où on met toutes ses infos et on peut visuellement voir
// à quoi elle va ressembler pour tous les futurs acheteurs ».
// `contenuFacture` refuse une fiche incomplète (il fabrique une PIÈCE
// comptable). L'aperçu, lui, doit se dessiner dès la première lettre : là où une
// mention obligatoire manque, il écrit un TROU — `{ trou: champ, t: '… : à
// compléter' }` — que l'écran montre en ambre. Le reste est le MÊME instantané
// que le PDF (on part de `contenuFacture` sur une fiche rendue complète par des
// valeurs témoins, puis chaque valeur témoin est remplacée par son trou : aucune
// n'est jamais montrée).
export const A_COMPLETER = 'à compléter';
const trou = (champ, libelle) => ({ trou: champ, t: `${libelle} : ${A_COMPLETER}` });
export const estTrou = (x) => !!(x && typeof x === 'object' && x.trou);
const SIRET_TEMOIN = '73282932000074';
export function contenuApercu(cfg, vente, { numero, emiseLe }) {
  const c = { ...(cfg && typeof cfg === 'object' ? cfg : {}) };
  const manque = manquantsVendeur(c);
  const champs = new Set(manque.map((m) => m.champ));
  const temoin = { ...c };
  if (champs.has('nom')) temoin.nom = 'X';
  if (champs.has('forme')) temoin.forme = 'EI';
  if (champs.has('siret')) temoin.siret = SIRET_TEMOIN;
  if (champs.has('adresse')) temoin.adresse = 'X';
  if (champs.has('codePostal')) temoin.codePostal = '00000';
  if (champs.has('ville')) temoin.ville = 'X';
  if (champs.has('tva_regime')) temoin.tva_regime = 'franchise';
  if (champs.has('tva_taux')) temoin.tva_taux = 20;
  if (champs.has('tva')) temoin.tva = 'FR00' + SIRET_TEMOIN.slice(0, 9);
  if (champs.has('rcs')) temoin.rcs = '§RCS§';
  if (champs.has('capital')) temoin.capital = '§CAP§';
  if (champs.has('prefixe')) temoin.prefixe = 'FA';
  const contenu = contenuFacture(temoin, vente, { numero, emiseLe });
  const v = contenu.vendeur;
  if (champs.has('nom')) v.nom = trou('nom', estSociete(c.forme) ? 'Raison sociale' : 'Ton nom et prénom');
  else if (champs.has('forme')) v.nom = txt(c.nom);
  const ligneCp = `${txt(c.codePostal)} ${txt(c.ville)}`.trim();
  v.adresse = [
    champs.has('adresse') ? trou('adresse', 'Adresse') : txt(c.adresse),
    champs.has('codePostal') || champs.has('ville') ? trou(champs.has('codePostal') ? 'codePostal' : 'ville', 'Code postal et ville') : ligneCp,
  ];
  v.legal = v.legal.map((l) => {
    if (champs.has('siret') && /^SIRE[NT] /.test(l)) return trou('siret', 'SIRET');
    if (champs.has('tva') && /^TVA FR/.test(l)) return trou('tva', 'N° de TVA intracommunautaire');
    if (champs.has('rcs') && l === '§RCS§') return trou('rcs', 'Immatriculation (RCS ou RM)');
    if (champs.has('capital') && /§CAP§/.test(l)) return String(c.forme || '');
    return l;
  });
  if (champs.has('capital')) v.legal.push(trou('capital', 'Capital social'));
  if (champs.has('forme')) v.legal.unshift(trou('forme', 'Forme de l’entreprise (EI, SASU…)'));
  if (champs.has('tva_regime')) contenu.mentions = [trou('tva_regime', 'Mention de TVA (choisis ton régime)')];
  if (champs.has('tva_taux')) contenu.mentions = [...contenu.mentions, trou('tva_taux', 'Taux de TVA')];
  if (champs.has('prefixe')) contenu.numeroTrou = trou('prefixe', 'Début des numéros');
  return { contenu, manque };
}

// ── LES MENTIONS OBLIGATOIRES, une par une (l'audit et l'écran les comptent) ─
// Vente de biens par un micro-entrepreneur à un particulier (Code de commerce
// L441-9 ; CGI art. 242 nonies A de l'annexe II ; art. 293 B ; art. L526-22 du
// Code de commerce et décret 2022-725 pour « EI ») — sources citées dans
// docs/passation/2026-11-06-facture-pro.md.
const plein = (x) => (estTrou(x) ? false : !!txt(x));
const trouDe = (liste, champ) => liste.some((l) => estTrou(l) && l.trou === champ);
export const MENTIONS_OBLIGATOIRES = [
  { cle: 'numero', l: 'Numéro unique de la facture', ok: (c) => !c.numeroTrou && /^[A-Z0-9]{1,6}-\d{4}-\d{4,}$/.test(String(c.numero)) },
  { cle: 'emise', l: "Date d'émission", ok: (c) => /^\d{2}\/\d{2}\/\d{4}$/.test(c.emiseJour) },
  { cle: 'vente', l: 'Date de la vente (livraison)', ok: (c) => /^\d{2}\/\d{2}\/\d{4}$/.test(c.venteJour) },
  { cle: 'vendeur', l: 'Nom du vendeur (avec « EI » pour un entrepreneur individuel)', ok: (c) => plein(c.vendeur.nom) && (c.vendeur.legal.some((l) => typeof l === 'string' && /^(SAS|SASU|SARL|EURL)\b/.test(l)) || /(^|\s)(EI|Entrepreneur individuel)$/i.test(String(c.vendeur.nom))) },
  { cle: 'forme', l: 'Forme juridique', ok: (c) => !trouDe(c.vendeur.legal, 'forme') },
  { cle: 'adresse', l: 'Adresse du vendeur', ok: (c) => c.vendeur.adresse.length === 2 && c.vendeur.adresse.every(plein) },
  { cle: 'siret', l: 'SIREN ou SIRET', ok: (c) => c.vendeur.legal.some((l) => typeof l === 'string' && /^SIRE[NT] \d/.test(l)) },
  { cle: 'societe', l: 'Immatriculation et capital (société)', ok: (c) => !trouDe(c.vendeur.legal, 'rcs') && !trouDe(c.vendeur.legal, 'capital') },
  { cle: 'tvaintra', l: 'N° de TVA intracommunautaire (si assujetti)', ok: (c) => !trouDe(c.vendeur.legal, 'tva') && (c.regime === 'franchise' || c.vendeur.legal.some((l) => typeof l === 'string' && /^TVA FR/.test(l))) },
  { cle: 'acheteur', l: "Nom et adresse de l'acheteur", ok: (c) => plein(c.acheteur.nom) && c.acheteur.adresse.length > 0 },
  { cle: 'designation', l: 'Désignation, quantité et prix unitaire', ok: (c) => c.lignes.length > 0 && c.lignes.every((x) => txt(x.designation) && x.quantite > 0 && Number.isInteger(x.unite)) },
  { cle: 'totaux', l: 'Total à payer', ok: (c) => Number.isInteger(c.totaux.ttc) },
  // (11 nov., lot tva-marge) En marge : la mention « Biens d'occasion » ET aucune TVA apparente (art. 297 E) —
  // la même ligne (le nombre de mentions ne change pour personne).
  { cle: 'tva', l: 'TVA (taux et montant) ou la mention qui la remplace', ok: (c) => (c.regime === 'normal' ? Number.isInteger(c.totaux.tva) && c.taux != null && !trouDe(c.mentions, 'tva_taux') : c.regime === 'marge' ? !tvaApparente(c) : c.mentions.some((m) => m === MENTION_FRANCHISE || m === MENTION_MARGE)) },
  { cle: 'paiement', l: 'Date du paiement (facture acquittée)', ok: (c) => c.type === 'avoir' || /payée le \d{2}\/\d{2}\/\d{4}/.test(c.paiement) },
];
export const mentionsManquantes = (contenu) => MENTIONS_OBLIGATOIRES.filter((m) => { try { return !m.ok(contenu); } catch (_) { return true; } }).map((m) => m.cle);

// ── L'E-MAIL DE LA FACTURE (6 nov., décision de Julien : « ça peut être VRM qui
// envoie et met en copie le vendeur ») ───────────────────────────────────────
// Le texte du vendeur (`messageEmail`) et une version HTML qui dit la même chose
// (tout est échappé : aucune valeur n'écrit du HTML), sans pied (11 nov.). Jamais de lien de désinscription : c'est un e-mail
// transactionnel (la facture d'un achat), pas une lettre d'information.
// La dernière ligne du PDF (./pdf.js) : son libellé et son montant, tels quels.
// Un total illisible ⇒ rien (jamais un « 0,00 € » qui voudrait dire « pas su »).
export function totalDocument(contenu) {
  const T = contenu && contenu.totaux;
  if (!T || !Number.isInteger(T.ttc)) return null;
  const avoir = contenu.type === 'avoir';
  const lib = contenu.regime === 'normal' ? (avoir ? 'Total TTC à rembourser' : 'Total TTC')
    : contenu.regime === 'franchise' ? (avoir ? 'Montant à rembourser' : 'Net à payer')
      : (avoir ? 'Montant à rembourser' : 'Total à payer');
  return [biL(lib, langueDe(contenu)), euros(T.ttc)];   // la traduction du PDF (./langues.js)
}
// (1er déc., lot mails-cycle — Julien : « améliorer aussi les e-mails de facture envoyés aux acheteurs ») `lien` :
// l'adresse https du lien signé de CETTE pièce (`/f/<jeton>`, api/_lib/facture-lien.js) quand il existe déjà et n'a
// pas expiré ⇒ UN bouton « Voir ma facture » (le PDF reste joint). Jamais créé ici ; absent ⇒ aucun bouton, comme avant.
// Aucune règle de calcul ni de numérotation ne change : le numéro et le total viennent toujours du contenu.
export function emailFacture(cfg, contenu, { via = 'vrm', lien = '' } = {}) {
  const { sujet, corps, modeleRefuse } = messageEmail(cfg, contenu);
  const nom = contenu.vendeur.nom;
  // (11 nov., lot DJ1) PLUS AUCUN PIED : l'e-mail ne garde que SON texte (signé de sa boutique) et la pièce jointe ; la
  // réponse de l'acheteur arrive chez lui par l'en-tête Reply-To (api/_lib/facture-pro.js).
  const texte = corps;
  // (14 déc. — « vraiment dégueulasse ») LE HTML SIMPLE : le gabarit commun (api/_lib/mail-gabarit.js, aucun bouton
  // sauf le lien signé s'il existe), le NOM de la boutique en tête, le titre « Facture FA-… », SON texte tel quel, puis
  // en petit le nom du PDF joint. Plus de grand encadré « Total payé » coincé entre « Bonjour » et le texte : le n° et
  // le montant sont DANS le texte par défaut ({numéro}, {montant}). Le texte brut reste exactement SON message.
  const lg = langueDe(contenu);
  const libDoc = contenu.type === 'avoir' ? 'Avoir' : 'Facture';
  const doc = lg !== 'fr' ? `${libDoc} / ${mot(libDoc, lg)}` : libDoc;
  const en = (fr) => (lg !== 'fr' ? `${fr} / ${mot(fr, lg)}` : fr);   // deux mots que le PDF n'a pas
  // (18 déc., kit VRM.center de Julien) La forme du kit « Facture » / « Avoir » : le nom de la boutique en tête,
  // « Votre facture », SON texte, les faits en rangées (n°, date d'émission, article, facture d'origine d'un avoir),
  // le total du PDF en grand, la pièce jointe nommée (le PDF part toujours : sans lui rien ne part, facture-pro.js),
  // la note « Répondez à cet e-mail » (la réponse arrive chez lui : Reply-To ou sa propre boîte) et au pied
  // « Boutique · Envoyé via VRM.center » quand VRM l'envoie (via 'vrm'), son nom seul depuis sa boîte.
  const avoir = contenu.type === 'avoir';
  // SON message entier d'abord (jamais une case glissée entre « Bonjour » et sa signature, 14 déc.), puis les faits.
  const paras = [corps.trim()].filter(Boolean);
  const art = Array.isArray(contenu.lignes) && contenu.lignes.length === 1 ? String(contenu.lignes[0].designation || '').split('\n')[0].trim() : '';
  const rangees = [[en(libDoc), contenu.numero], [en('Date d’émission'), contenu.emiseJour]].filter(([, v]) => v);
  if (avoir && contenu.origine) rangees.push([en('Facture d’origine'), contenu.origine]);
  else if (art) rangees.push([en('Article'), art.slice(0, 80)]);
  // Le total : l'argent déjà réglé (« Total payé », facture acquittée) ou rendu (« Montant remboursé », en positif) —
  // jamais « à payer » ; un total illisible ⇒ aucune rangée (jamais un « 0,00 € » qui voudrait dire « pas su »).
  const T = contenu.totaux;
  const total = T && Number.isInteger(T.ttc) ? [en(avoir ? 'Montant remboursé' : 'Total payé'), euros(Math.abs(T.ttc))] : null;
  const { html } = gabaritMail({
    titre: en(avoir ? 'Votre avoir' : 'Votre facture'),
    famille: avoir ? 'achat' : 'facture',
    paras,
    chiffres: total ? [...rangees, [total[0], total[1]]] : rangees,
    pdf: `${en('PDF joint')} · ${nomFichier(contenu)}`,
    ...(/^https:\/\/vrm\.center\/f\/[A-Za-z0-9_.-]{40,80}$/.test(String(lien || '')) ? { bouton: { mot: en('Voir ma facture'), url: lien } } : {}),
    apres: en('Une question sur ce document ? Répondez à cet e-mail pour joindre la boutique.'),
    pied: null,
    marque: { nom, via: via === 'vrm' },
    langue: lg,
  });
  return { sujet, texte, html, modeleRefuse, nomExpediteur: via === 'vrm' ? `${nom} via VRM`.slice(0, 120) : nom };
}
