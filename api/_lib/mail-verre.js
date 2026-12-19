// api/_lib/mail-verre.js
// ════════════════════════════════════════════════════════════════════════════
// LA FORME COMMUNE DE TOUS LES E-MAILS DE VRM. UNE source pour :
//   · api/_lib/mail-gabarit.js — les e-mails que VRM envoie lui-même (essai, cycle d'abonnement, « Ta semaine »,
//     bilan, preuve d'adresse, facture Pro, suppression, e-mail d'essai, nouvel appareil, sonde des captures…) ;
//   · scripts/modeles-email.cjs — les modèles de compte Supabase et les notifications de sécurité
//     (supabase/templates/*.html et docs/emails/supabase/*.html, à coller dans Supabase).
// Historique : « Verre dépoli » bleu (15 nov.), « v4 sobre » (1er déc.), direction C graphite + vert (1er → 10 déc.),
// v4 « carrée » EN BLANC (11 déc.) — toutes remplacées le 18 déc.
// ════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ (18 déc., lot kit-mails — Julien envoie « VRM.center – Kit professionnel » : « Voici les nouveaux mails, je veux
// que tu les implémentes tous et pour ceux que je ne t'ai pas envoyés, tu refais exactement le même design ».) LA FORME
// DU KIT, telle quelle (récit : docs/passation/2026-12-18-kit-mails.md) — elle REMPLACE le « Mail que en blanc » du 11 déc. :
//   1. la page ET le corps en noir #0D0D0F (une seule surface, aucune carte), une colonne de 500 px au plus, 28 × 25 px
//      de marge intérieure ; `color-scheme: dark` déclaré ;
//   2. en tête le mot « VRM.center » (21 px, 750) — le NOM de la boutique pour la facture d'un vendeur ; aucune image ;
//   3. le titre 32 px blanc serré, la phrase #D6D6DB 15 px ;
//   4. les rangées « libellé gris · valeur blanche en gras à droite » entre filets #2D2D30 ;
//   5. le code sur une plaque graphite #171719 (filet, coins de 16) ; le total d'un document sur une plaque graphite (coins
//      de 14) ; la ligne « PDF joint » sur un fond graphite (jamais un bouton, jamais sans la vraie pièce jointe) ;
//   6. LE bouton : une pilule blanche (coins de 28), le mot noir en gras — un seul ;
//   7. les notes en gris #A1A1AA 13 px ; le pied sous un filet, 12 px : « VRM.center » (ou « Boutique · Envoyé via
//      VRM.center »), les liens utiles (gérer, ne plus recevoir), les mentions de l'éditeur si elles sont remplies.
// Vert #4ED48A : seulement pour un statut positif RÉEL (jamais comme couleur de famille) — `VERRE.vert`, posé par
// l'appelant, jamais par défaut. Ni violet, ni rouge, ni ambre, ni slogan, ni badge.
// Tableaux, styles EN LIGNE, police du système, aucune feuille ni police ni image distante.
// ⚠️ Jamais deux accolades fermantes collées dans la feuille : les modèles Supabase passent par le moteur de Go.
export const VERRE = Object.freeze({
  largeur: 500,
  police: '-apple-system,BlinkMacSystemFont,Arial,sans-serif',
  policeCode: 'Arial,sans-serif',
  // le noir du kit (une seule surface)
  toile: '#0d0d0f', carte: '#0d0d0f', fond: '#0d0d0f',
  encre: '#ffffff', titre: '#ffffff', texte: '#d6d6db', phrase: '#d6d6db', gris: '#a1a1aa',
  filet: '#2d2d30', graphite: '#171719', puits: '#171719', lien: '#ffffff',
  // LE bouton : la pilule blanche, mot noir
  plein: '#ffffff', pleinMot: '#0d0d0f', rayonBouton: 28,
  rayonCode: 16, rayonPlaque: 14, rayonPdf: 13,
  // le vert : statut positif réel seulement (jamais par défaut)
  vert: '#4ed48a',
});

// (18 déc.) Plus aucune image : le kit n'en a pas. Ces noms restent exportés (des scripts les lisent) ; `sansSigne` ne
// retire plus rien — toute image dans un e-mail rougit dans les audits.
export const SIGNE = Object.freeze({ url: '', taille: 0 });
export const SIGNE_IMG = '';
export const VISUELS = Object.freeze({});
export const CHAPITRES = Object.freeze({});
export const sansSigne = (html) => String(html);

// La feuille : la déclaration du sombre (le kit), les dates et adresses qu'iOS souligne rendues neutres, et le téléphone.
export function styleVerre() {
  return '<style>'
    + ':root{color-scheme:dark;supported-color-schemes:dark}'
    + 'body{margin:0;padding:0;-webkit-text-size-adjust:100%}'
    + 'a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}'
    + '@media (max-width:420px){.vv-px{padding:24px 20px!important}.vv-titre{font-size:28px!important} }'
    + '</style>';
}

const P = () => VERRE.police;
// La tête : le mot « VRM.center » (ou le NOM de la boutique), puis le titre.
export function marqueVerre(marqueHtml = '') {
  return `<p data-vv="marque" style="margin:0 0 28px;font-family:${P()};color:${VERRE.encre};font-weight:750;letter-spacing:-.6px;font-size:21px;line-height:1.2;word-break:break-word">${marqueHtml || 'VRM.center'}</p>`;
}
export function teteVerre({ titreHtml, marqueHtml = '' }) {
  // Un mot composé (« e-mail ») ne se coupe jamais à son tiret : trait d'union insécable.
  const t = String(titreHtml).replace(/([A-Za-zÀ-ÿ])-(?=[A-Za-zÀ-ÿ])/g, '$1‑');
  return marqueVerre(marqueHtml)
    + `<h1 class="vv-titre" data-vv="titre" style="margin:0;font-family:${P()};font-size:32px;line-height:1.04;letter-spacing:-1.1px;font-weight:bold;color:${VERRE.titre};word-break:break-word">${t}</h1>`;
}
// La phrase (et chaque paragraphe du corps) : #D6D6DB, 15 px.
export const phraseVerre = (html, marge = '14px 0 0') => `<p data-vv="phrase" style="margin:${marge};font-family:${P()};color:${VERRE.texte};font-size:15px;line-height:1.55">${html}</p>`;
export const paraVerre = (html) => `<p style="margin:14px 0 0;font-family:${P()};color:${VERRE.texte};font-size:15px;line-height:1.55">${html}</p>`;
// Une note en petit gris.
export const noteVerre = (html, marge = '18px 0 0') => `<p data-vv="note" style="margin:${marge};font-family:${P()};color:${VERRE.gris};font-size:13px;line-height:1.55">${html}</p>`;

// Les rangées : [[libelléHtml, valeurHtml, noteHtml?]] (déjà échappés). Libellé gris à gauche, valeur blanche en gras
// à droite ; une note, s'il y en a, en petit sous le libellé.
export function lignesVerre(lignes) {
  if (!lignes || !lignes.length) return '';
  const td = `padding:11px 8px 11px 0;border-bottom:1px solid ${VERRE.filet};font-family:${P()};color:${VERRE.gris};font-size:14px;line-height:1.4`;
  const tv = `padding:11px 0 11px 8px;border-bottom:1px solid ${VERRE.filet};font-family:${P()};color:${VERRE.encre};font-weight:bold;font-size:14px;line-height:1.4;overflow-wrap:anywhere;font-variant-numeric:tabular-nums`;
  return `<table data-vv="lignes" width="100%" role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:22px;border-top:1px solid ${VERRE.filet}">`
    + lignes.map(([l, v, n]) => `<tr><td valign="top" style="${td}">${l}${n ? `<br><span style="font-size:12px;color:${VERRE.gris}">${n}</span>` : ''}</td><td valign="top" align="right" style="${tv}">${v}</td></tr>`).join('')
    + '</table>';
}
// Le total d'un document (ou LE chiffre d'un bilan) : plaque graphite, libellé en petit, montant en grand.
export function totalVerre([libelle, valeur, note]) {
  return `<table data-vv="total" width="100%" role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:16px"><tr><td bgcolor="${VERRE.graphite}" style="background:${VERRE.graphite};border-radius:${VERRE.rayonPlaque}px;padding:13px 15px;font-family:${P()};color:${VERRE.texte};font-size:13px;line-height:1.4">${libelle}`
    + `<div class="vv-heros" style="font-size:29px;line-height:1.2;font-weight:bold;color:${VERRE.encre};margin-top:5px;font-variant-numeric:tabular-nums">${valeur}</div>`
    + (note ? `<div style="font-size:12px;color:${VERRE.gris};margin-top:4px">${note}</div>` : '')
    + '</td></tr></table>';
}
// L'ancien nom (bilan, essai) : les rangées puis LE chiffre sur sa plaque.
export function ecranVerre(lignes, heros = null) { return lignesVerre(lignes) + (heros ? totalVerre(heros) : ''); }

// Le code : plaque graphite, 37 px en gras, d'UN bloc (un appui long copie « 123456 » : l'écart vient de letter-spacing).
export function codeVerre({ codeHtml }) {
  return `<table data-vv="code" width="100%" role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:22px 0 16px"><tr><td align="center" bgcolor="${VERRE.graphite}" data-vv="chiffres" style="background:${VERRE.graphite};border:1px solid ${VERRE.filet};border-radius:${VERRE.rayonCode}px;padding:20px 10px;color:${VERRE.encre};font-family:${VERRE.policeCode};font-weight:bold;font-size:37px;line-height:1.1;letter-spacing:5px;white-space:nowrap;-webkit-user-select:all;user-select:all">${codeHtml}</td></tr></table>`;
}
// La ligne « PDF joint » : jamais un bouton, et seulement quand la pièce jointe est VRAIMENT là (l'appelant le sait).
export const pdfVerre = (html) => `<div data-vv="pdf" style="font-family:${P()};font-size:13px;color:${VERRE.texte};margin:23px 0 0;padding:13px 14px;background:${VERRE.graphite};border-radius:${VERRE.rayonPdf}px">${html}</div>`;
// Le geste à faire : la même plaque graphite (aucune couleur : le kit n'a ni ambre ni rouge), le texte en blanc.
export const aFaireVerre = (html) => `<div data-vv="afaire" style="font-family:${P()};font-size:14px;line-height:1.5;color:${VERRE.encre};margin:18px 0 0;padding:13px 14px;background:${VERRE.graphite};border-radius:${VERRE.rayonPdf}px">${html}</div>`;
// Une liste à puces sobres.
export const listeVerre = (items) => `<table data-vv="liste" role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="margin-top:12px">${items.map((x) => `<tr><td valign="top" style="width:16px;padding:2px 0 6px;font-family:${P()};color:${VERRE.gris};font-size:15px;line-height:1.55">·</td><td style="padding:2px 0 6px;font-family:${P()};color:${VERRE.texte};font-size:15px;line-height:1.55">${x}</td></tr>`).join('')}</table>`;

// LE bouton : la pilule blanche du kit ; Outlook : en VML (même pilule).
export const largeurBoutonVml = (mot) => Math.max(160, Math.min(420, Math.round(String(mot || '').replace(/&[a-z#0-9]+;/gi, 'x').length * 8 + 44)));
export function boutonVerre({ urlHtml, motHtml }) {
  const vml = `<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${urlHtml}" style="height:44px;v-text-anchor:middle;width:${largeurBoutonVml(motHtml)}px" arcsize="50%" stroke="f" fillcolor="${VERRE.plein}"><w:anchorlock/><center style="color:${VERRE.pleinMot};font-family:Arial,sans-serif;font-size:14px;font-weight:bold">${motHtml}</center></v:roundrect><![endif]-->`;
  return `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-top:24px"><tr><td data-vv="plein" bgcolor="${VERRE.plein}" style="background:${VERRE.plein};border-radius:${VERRE.rayonBouton}px;mso-padding-alt:13px 20px">`
    + vml
    + `<!--[if !mso]><!-- --><a href="${urlHtml}" style="display:inline-block;padding:13px 20px;text-decoration:none;color:${VERRE.pleinMot};font-family:${P()};font-size:14px;line-height:18px;font-weight:bold;border-radius:${VERRE.rayonBouton}px">${motHtml}</a><!--<![endif]-->`
    + '</td></tr></table>';
}

// Le pied, sous un filet : « VRM.center » (ou « Boutique · Envoyé via VRM.center »), puis les liens, puis les mentions.
export function piedVerre({ signatureHtml = 'VRM.center', liens = [], mentionsHtml = '' } = {}) {
  const l = liens.map(([url, mot]) => `<a href="${url}" style="color:${VERRE.gris};text-decoration:underline">${mot}</a>`).join(' · ');
  return `<p data-vv="pied" style="border-top:1px solid ${VERRE.filet};font-family:${P()};color:${VERRE.gris};font-size:12px;line-height:1.6;padding-top:14px;margin:28px 0 0">${signatureHtml}${l ? `<br>${l}` : ''}${mentionsHtml ? `<br>${mentionsHtml}` : ''}</p>`;
}
// (anciens noms, gardés pour les appelants) le pied de carte n'existe plus : tout est dans `piedVerre`.
export const piedCarteVerre = () => '';
export const visuelVerre = () => '';
export const chapitreVerre = () => '';

// Le préentête : la ligne grise sous le sujet. Le kit : une phrase par famille, jamais un code.
export const BOURRE = '&nbsp;&#8204;'.repeat(60);
// L'enveloppe : le document, le préentête caché, la colonne de 500 px sur le noir.
//   corpsHtml : tous les blocs, dans l'ordre (teteVerre, phraseVerre, codeVerre, lignesVerre, boutonVerre, noteVerre,
//   piedVerre…).
export function enveloppeVerre({ lang = 'fr', titreDoc = 'VRM.center', apercuHtml = '', corpsHtml = '', hautHtml = '', piedHtml = '', avant = '', langAttr = '' }) {
  const L = VERRE.largeur;
  return `${avant}<!doctype html><html lang="${langAttr || lang}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">`
    + '<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark">'
    + '<meta name="format-detection" content="telephone=no,date=no,address=no,email=no">'
    + `<title>${titreDoc}</title>${styleVerre()}</head>`
    + `<body style="margin:0;padding:0;background:${VERRE.toile}">`
    + `<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all">${apercuHtml}${BOURRE}</div>`
    + `<table role="presentation" data-vv="toile" width="100%" bgcolor="${VERRE.toile}" cellspacing="0" cellpadding="0" border="0" style="background:${VERRE.toile}"><tr><td align="center" style="padding:0">`
    + `<!--[if mso]><table role="presentation" width="${L}" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td><![endif]-->`
    + `<table role="presentation" data-vv="carte" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:${L}px;background:${VERRE.carte};font-family:${P()};color:${VERRE.encre};text-align:left"><tr><td class="vv-px" style="padding:28px 25px">`
    + hautHtml + corpsHtml + piedHtml
    + '</td></tr></table>'
    + '<!--[if mso]></td></tr></table><![endif]-->'
    + '</td></tr></table></body></html>';
}
