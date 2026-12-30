// src/facturePro/emailCarte.js — L'E-MAIL DE LA FACTURE, « EN CASES » (30 déc., Julien : « Fais des cases pour chaque
// écriture », puis « Le mail est parfait, c'est exactement ce que je veux… mets pas la taille… mets rien »).
// Remplace la « carte noire » B2 du même jour.
// ════════════════════════════════════════════════════════════════════════════
// Une case par information, sur un fond gris :
//   · le NOIR : le logo VRM, « Facture » (ou « Avoir »), le MONTANT en très grand ;
//   · deux cases : « Payée » + la date (sarcelle ; « Remboursé » pour un avoir) · « Vendu par » + la boutique ;
//   · l'article : SA photo (lue par identité, jamais une ressemblante ; largeur seule, jamais étirée), la marque, le titre.
//     Sans photo : la marque et le titre seuls, compacts (aucune image de remplacement, aucun gris vide). Un lot :
//     « N articles ». AUCUNE TAILLE, nulle part (ce n'est pas toujours une chaussure : un livre se vend aussi) ;
//   · deux cases côte à côte : « N° de facture » · « Émise le » (un avoir : son n° · « Avoir de FA-… ») ;
//   · la mention légale, petite, sur sa case grise ;
//   · « Voir ma facture » seulement si le lien signé existe ; SON message (seulement s'il l'a écrit), petit et discret ;
//     « VRM · vrm.center ».
// ⚠️ L'e-mail n'est PAS la facture : la facture est le PDF joint (toutes les mentions, ./pdf.js, `mentionsManquantes`).
// ⚠️ Deux images seulement : le logo hébergé (LOGO_MAIL, blanc sur noir cuit dans le PNG : il survit à l'inversion de
//    Gmail) et la photo de l'article sur les serveurs d'images de Vinted (`PHOTO_MAIL_OK`). Image bloquée ⇒ le mot « VRM ».
//    `audit-emails-verre` (règles G) tient cette liste.
// ⚠️ Outlook ignore border-radius : les cases y sont carrées, rien d'autre ne change.
// ⚠️ Tout est échappé ; aucun lien qui ne soit https ; la langue est celle de l'acheteur (./langues.js), rien d'autre.
import { mot, langueDe } from './langues.js';

export const LOGO_MAIL = 'https://vrm.center/logo-vrm-mail.png';
export const PHOTO_MAIL_OK = /^https:\/\/images\d{0,2}\.vinted\.net\/[A-Za-z0-9._~\/%:=&?+-]{1,600}$/;
export const LIEN_FACTURE_OK = /^https:\/\/vrm\.center\/f\/[A-Za-z0-9_.-]{40,80}$/;

const esc = (x) => String(x == null ? '' : x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const F = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const FD = "-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
const TN = 'font-variant-numeric:tabular-nums;';
export const C = { page: '#E4E4E7', kase: '#FFFFFF', noir: '#000000', encre: '#111113', gris: '#7A7A82', grisH: '#8E8E96', teal: '#0D6A6B', tealH: '#7CC9CE', tva: '#D9D9DD', photo: '#EEF0F2' };
const G = 8;   // la gouttière entre deux cases
const T = (a = '') => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${a}>`;
const s = (sz, lh, w = 400, col = C.encre, x = '') => `font-family:${F};font-size:${sz}px;line-height:${lh}px;font-weight:${w};color:${col};${x}`;
const sd = (sz, lh, w, col = C.encre, x = '') => `font-family:${FD};font-size:${sz}px;line-height:${lh}px;font-weight:${w};color:${col};${x}`;
const esp = (h) => `<div style="height:${h}px;line-height:${h}px;font-size:0">&nbsp;</div>`;
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };

const jj = (j) => String(j || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
// « 27/12/2026 » (jourParis) ⇒ « 27 déc. » ; `annee` ⇒ « 27 déc. 2026 ». Une forme inconnue est rendue telle quelle.
export function jourCourt(j, langue = 'fr', annee = false) {
  const m = jj(j);
  if (!m) return String(j || '');
  try { return new Intl.DateTimeFormat(LOCALES[langue] || 'fr-FR', { day: 'numeric', month: 'short', ...(annee ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(Date.UTC(+m[3], +m[2] - 1, +m[1], 12)); } catch (_) { return String(j); }
}

const CSS = `
:root{color-scheme:light dark;supported-color-schemes:light dark}
body{margin:0!important;padding:0!important;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}
table{border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0}img{border:0;outline:none;text-decoration:none;-ms-interpolation-mode:bicubic}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}
@media (max-width:620px){ .k-out{padding:10px 10px 28px!important} .k-montant{font-size:68px!important;line-height:68px!important;letter-spacing:-3px!important} .k-hero{padding:22px 22px 26px!important} .k-pad{padding:16px 16px!important} }
@media (prefers-color-scheme:dark){
 .k-page{background:#000000!important} .k-case{background:#1C1C1F!important} .k-hero{border-color:#2C2C31!important}
 .k-encre{color:#F4F4F5!important} .k-gris{color:#9C9CA4!important} .k-btn{background:#FFFFFF!important} .k-btn a{color:#000000!important}
 .k-tva{background:#141416!important} .k-lien{color:#7CC9CE!important}
}
[data-ogsb] .k-page{background:#000000!important} [data-ogsb] .k-case{background:#1C1C1F!important} [data-ogsb] .k-tva{background:#141416!important} [data-ogsc] .k-encre{color:#F4F4F5!important} [data-ogsc] .k-gris{color:#9C9CA4!important}`;

// une case : cellule pleine aux coins arrondis
const kase = (contenu, { w = '', bg = C.kase, cls = 'k-case', pad = '18px 20px', x = '', attr = '' } = {}) =>
  `<td class="${cls} k-pad"${attr} ${w ? `width="${w}" ` : ''}valign="top" bgcolor="${bg}" style="${w ? `width:${w};` : ''}background:${bg};border-radius:22px;padding:${pad};${x}">${contenu}</td>`;
const gout = `<td width="${G}" style="width:${G}px;font-size:0;line-height:0">&nbsp;</td>`;
const rangee = (...cells) => `${T('width="100%" style="border-collapse:separate;table-layout:fixed"')}<tr>${cells.join(gout)}</tr></table>${esp(G)}`;
const lab = (t, col = C.gris, cls = 'k-gris') => `<div class="${cls}" style="${s(12, 16, 500, col)}">${esc(t)}</div>`;
const val = (t, k) => `<div class="k-encre" data-carte="${k}" style="padding-top:4px;${s(16, 21, 700, C.encre, 'letter-spacing:-0.2px;' + TN)}">${esc(t)}</div>`;

// `message` = SON texte (seulement s'il l'a écrit ; jamais le texte par défaut), déjà rempli (messageEmail).
export function htmlCarte(contenu, { message = '', lien = '', photo = '', preentete = '' } = {}) {
  const lg = langueDe(contenu);
  const m = (fr) => mot(fr, lg);
  const avoir = contenu.type === 'avoir';
  const Tt = contenu.totaux;
  const montant = Tt && Number.isInteger(Tt.ttc) ? (Math.abs(Tt.ttc) / 100).toFixed(2).replace('.', ',') : '';
  const lignes = Array.isArray(contenu.lignes) ? contenu.lignes : [];
  const une = lignes.length === 1 ? lignes[0] : null;
  const lot = lignes.length > 1;
  const titre = lot ? `${lignes.length} ${m('articles')}` : String((une && une.designation) || '').split('\n')[0].trim();
  const marque = une && une.details && une.details.marque ? String(une.details.marque) : '';
  // La marque est sa propre ligne : un titre qui commence par elle ne la redit pas (affichage seulement ; le PDF garde tout).
  const titreSansMarque = marque && !lot && titre.toLowerCase().startsWith(marque.toLowerCase() + ' ') ? titre.slice(marque.length).trim() : titre;
  const ph = une && PHOTO_MAIL_OK.test(String(photo || '')) ? String(photo) : '';
  const jourStatut = avoir ? contenu.emiseJour : contenu.venteJour;
  const trMentions = lg !== 'fr' ? ((contenu.anglais || contenu.traduction || {}).mentions || []) : [];
  const mentions = (Array.isArray(contenu.mentions) ? contenu.mentions : []).map((x, i) => (typeof trMentions[i] === 'string' && trMentions[i]) || x);
  const vendeur = (contenu.vendeur && contenu.vendeur.nom) || '';

  // Le NOIR : logo, « Facture », le montant.
  const heros = rangee(kase(`
  ${T('width="100%"')}<tr>
    <td valign="middle" style="padding:0"><img data-carte="logo" src="${LOGO_MAIL}" width="74" height="20" alt="VRM" style="display:block;width:74px;height:20px;background:#000000;${s(18, 20, 800, '#FFFFFF', 'letter-spacing:1px')}"></td>
    <td valign="middle" align="right" style="text-align:right;${s(13, 18, 500, C.grisH)}">${esc(m(avoir ? 'Avoir' : 'Facture'))}</td></tr></table>
  ${esp(54)}
  ${montant ? `<div class="k-montant" data-carte="montant" style="${sd(88, 88, 800, '#FFFFFF', 'letter-spacing:-4px;' + TN)}">${esc(montant)}<span style="font-size:0.5em;letter-spacing:-0.5px;padding-left:6px;font-weight:700">€</span></div>` : ''}`,
  { bg: C.noir, cls: 'k-hero', pad: '26px 28px 30px', x: 'border:1px solid #000000', attr: ' data-carte="heros"' }));

  // « Payée » + date · « Vendu par » + boutique.
  const statut = jourStatut ? kase(`${T()}<tr><td valign="middle" style="padding:0 9px 0 0"><div style="width:20px;height:20px;border-radius:20px;background:${C.tealH};text-align:center;${s(13, 20, 800, C.teal)}">&#10003;</div></td>
      <td valign="middle" style="${s(12, 16, 600, C.tealH)}">${esc(m(avoir ? 'Remboursé' : 'Payée'))}</td></tr></table>
    <div data-carte="statut" style="padding-top:10px;${s(17, 22, 700, '#FFFFFF', 'letter-spacing:-0.2px')}">${esc(jourCourt(jourStatut, lg, true))}</div>`, { bg: C.teal, cls: 'k-teal', w: '44%' }) : '';
  const boutique = kase(`${T()}<tr><td height="20" valign="middle" style="height:20px;padding:0">${lab(m('Vendu par'))}</td></tr></table><div class="k-encre" data-carte="boutique" style="padding-top:10px;${s(17, 22, 700, C.encre, 'letter-spacing:-0.2px')}">${esc(vendeur)}</div>`, statut ? { w: '56%' } : {});

  // L'article : SA photo (portrait de Vinted : LARGEUR seule, centrée dans une case de 200 px), la marque, le titre.
  const photoBloc = ph ? `${T('width="100%" style="border-collapse:separate;table-layout:fixed"')}<tr><td bgcolor="${C.photo}" height="200" align="center" valign="middle" style="height:200px;background:${C.photo};border-radius:16px;overflow:hidden;font-size:0;line-height:0;text-align:center;padding:0">
     <img data-carte="photo" src="${esc(ph)}" width="143" alt="" style="display:inline-block;width:143px;max-width:100%;height:auto;border:0;border-radius:10px"></td></tr></table>` : '';
  const avecMarque = !!(marque && !lot);
  const produit = titre ? rangee(kase(`${photoBloc}
  ${avecMarque ? `<div class="k-gris" data-carte="marque" style="padding:${ph ? 16 : 0}px 4px 0;${s(12, 16, 600, C.gris)}">${esc(marque)}</div>` : ''}
  <div class="k-encre" data-carte="titre" style="padding:${avecMarque ? 2 : (ph ? 16 : 0)}px 4px ${ph ? 2 : 0}px;${s(19, 25, 700, C.encre, 'letter-spacing:-0.3px')}">${esc(titreSansMarque)}</div>`, { pad: ph ? '8px 8px 16px' : '18px 20px', attr: ' data-carte="produit"' })) : '';

  // Deux cases côte à côte : n° · date d'émission (un avoir : son n° · « Avoir de FA-… »).
  const pieces = avoir && contenu.origine
    ? rangee(kase(`${lab(m('Avoir'))}${val(contenu.numero, 'numero')}`, { w: '50%' }), kase(`${lab(m('Avoir de'))}${val(contenu.origine, 'origine')}`, { w: '50%' }))
    : rangee(kase(`${lab(m('N° de facture'))}${val(contenu.numero, 'numero')}`, { w: '55%' }), kase(`${lab(m('Émise le'))}${val(jourCourt(contenu.emiseJour, lg, true), 'emise')}`, { w: '45%' }));

  const tva = mentions.length ? rangee(kase(mentions.map((x) => `<div class="k-gris" data-carte="mention" style="text-align:center;${s(11, 15, 500, C.gris)}">${esc(x)}</div>`).join(''), { bg: C.tva, cls: 'k-tva', pad: '11px 16px', x: 'border-radius:14px' })) : '';
  const bouton = LIEN_FACTURE_OK.test(String(lien || ''))
    ? rangee(`<td class="k-btn" data-carte="bouton" align="center" bgcolor="${C.noir}" style="background:${C.noir};border-radius:18px;mso-padding-alt:18px 0">
  <a href="${esc(lien)}" style="display:block;padding:18px 0;text-align:center;${s(16, 20, 700, '#FFFFFF', 'text-decoration:none')}">${esc(m(avoir ? 'Voir mon avoir' : 'Voir ma facture'))}</a></td>`) : '';
  const msg = String(message || '').trim();
  const pre = preentete || [montant ? `${montant} €` : '', jourStatut ? `${m(avoir ? 'Remboursé le' : 'Payée le')} ${jourCourt(jourStatut, lg)}` : '', lot ? '' : titre].filter(Boolean).join(' · ');

  const inner = `${T('width="100%"')}<tr><td class="k-out" style="padding:24px 20px 40px">
${heros}
${rangee(...[statut, boutique].filter(Boolean))}
${produit}
${pieces}
${tva}
${bouton}
${msg ? `<p class="k-gris" data-carte="message" style="margin:8px 4px 0;${s(13, 19, 400, C.gris)}">${esc(msg).replace(/\n/g, '<br>')}</p>` : ''}
<p class="k-gris" data-carte="pied" style="margin:${msg ? 18 : 8}px 0 0;text-align:center;${s(12, 16, 500, C.gris)}">VRM · <a href="https://vrm.center" class="k-lien" style="color:${C.teal};text-decoration:none;font-weight:700">vrm.center</a></p>
</td></tr></table>`;
  return `<!doctype html>
<html lang="${lg}" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no"><meta name="x-apple-disable-message-reformatting">
<title>${esc(`${m(avoir ? 'Avoir' : 'Facture')} ${contenu.numero || ''}`.trim())}</title>
<!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>table,td,div,p,a,span{font-family:Arial,sans-serif !important}</style><![endif]-->
<style>${CSS}
</style></head>
<body id="body" class="k-page" style="margin:0;padding:0;background:${C.page}" bgcolor="${C.page}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${C.page};opacity:0">${esc(pre)}&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="k-page" bgcolor="${C.page}" style="background:${C.page}"><tr><td align="center" style="padding:0">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:0"><![endif]-->
<div style="max-width:600px;margin:0 auto">
${inner}
</div>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
}
