#!/usr/bin/env node
// scripts/mails-neuf/mails.mjs — trois directions d'e-mails « neuf » (1er déc., lot mails-neuf), chacune sur
// trois e-mails : fin d'essai J-3, paiement refusé, inscrit sans abonnement J+1. MODÈLES À CHOISIR : rien n'est
// posé sur le gabarit unique (api/_lib/mail-verre.js). HTML d'e-mail : tableaux, styles en ligne, 600 px, le
// bloc <style> ne sert qu'au téléphone et au sombre ; chaque image a son texte alternatif et l'e-mail se lit
// sans elles (le mot « VRM » en texte quand le logo est bloqué).
//   node scripts/mails-neuf/mails.mjs --sortie <dossier> [--base https://vrm.center/mails/neuf/] [--captures]
// Les chiffres de « Pendant ton essai » (7 ventes, 412 €) sont des EXEMPLES de mise en page : l'e-mail réel
// porte ceux de `calculerBilan` (cycle-mails.js), sinon le bloc n'existe pas. La carte « Visa •••• 4242 » de
// même (`carteDe`, lue chez Stripe).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const RACINE = path.join(ICI, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SORTIE = arg('--sortie', path.join(RACINE, '.mails-neuf'));
const BASE = arg('--base', pathToFileURL(path.join(RACINE, 'public/mails/neuf')).href + '/');
const SITE = 'https://vrm.center';

const POLICE = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter','Helvetica Neue',Helvetica,Arial,sans-serif";
const AFFICHE = "-apple-system,BlinkMacSystemFont,'SF Pro Display','Inter Display','Inter','Helvetica Neue',Helvetica,Arial,sans-serif";
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const img = (nom, l, h, alt, style = '', cls = 'img') => `<img src="${BASE}${nom}" width="${l}" height="${h}" alt="${esc(alt)}" class="${cls}" style="display:block;width:${l}px;max-width:100%;height:auto;border:0;outline:none;text-decoration:none;${style}">`;
// Le mot « VRM » : l'image du logo, et son texte si l'image est bloquée (alt stylé).
const logo = (couleur, l = 64) => img(couleur === 'blanc' ? 'vrm-mot-blanc.png' : 'vrm-mot-noir.png', l, Math.round(l * 59 / 240), 'VRM', `font:800 18px ${AFFICHE};color:${couleur === 'blanc' ? '#FFFFFF' : '#000000'};letter-spacing:-0.02em`, 'logo');
// Le bouton « à l'épreuve d'Outlook » : une cellule colorée, le lien en bloc.
const bouton = (mot, url, { fond = '#000000', encre = '#FFFFFF', rayon = 999, h = 52, cls = '' } = {}) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="${cls}"><tr><td align="center" bgcolor="${fond}" style="border-radius:${rayon}px;background:${fond}" class="btn-td"><a href="${url}" class="btn-a" style="display:inline-block;padding:0 32px;font:600 16px ${POLICE};line-height:${h}px;color:${encre};text-decoration:none;border-radius:${rayon}px;white-space:nowrap">${esc(mot)}</a></td></tr></table>`;
const sp = (h) => `<tr><td style="height:${h}px;line-height:${h}px;font-size:0">&nbsp;</td></tr>`;

function coque({ titre, apercu, fond = '#FFFFFF', corps, style = '', schema = 'light' }) {
  return `<!doctype html>
<html lang="fr" xmlns="http://www.w3.org/1999/xhtml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="${schema}"><meta name="supported-color-schemes" content="${schema}"><title>${esc(titre)}</title>
<style>
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
a{text-decoration:none}
@media (max-width:520px){
  .w{width:100%!important}
  .px{padding-left:24px!important;padding-right:24px!important}
  .col{display:block!important;width:100%!important;max-width:100%!important;padding:0!important}
  .colpad{padding:0 0 28px 0!important}
  .img{width:100%!important;height:auto!important}
  .cache-tel{display:none!important}
${style.split('@@')[0]}
}
${style.split('@@')[1] || ''}
</style></head>
<body style="margin:0;padding:0;background:${fond}" class="corps">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${fond}">${esc(apercu)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${fond}" class="corps"><tr><td align="center">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" class="w" style="width:600px;max-width:600px">
${corps}
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
}

// ═════════════════════════ LES MOTS (les mêmes dans les trois directions) ═════════════════════════
const M = {
  essai: { sujet: 'Ton essai VRM se termine le 10 décembre', apercu: 'Ensuite 16,99 € par mois. Résilier prend un toucher.', bouton: 'Gérer mon abonnement', url: `${SITE}/api/compte?mode=stripe-lien&j=…` },
  paiement: { sujet: 'Ton paiement VRM n’est pas passé', apercu: 'Carte Visa •••• 4242 refusée. VRM reste ouvert.', bouton: 'Régler 16,99 €', url: `${SITE}/api/compte?mode=stripe-lien&j=…` },
  inscrit: { sujet: 'Branche ton premier compte en 2 minutes', apercu: 'Installe l’extension, ouvre Vinted : VRM range seul tes ventes et tes colis.', bouton: 'Brancher mon compte', url: `${SITE}/?tab=extension` },
};
const DESINSCRIRE = `${SITE}/api/compte?mode=relances-essai&d=…`;
const GRILLE = [
  ['b-ventes.png', 'Une vente rangée, cochée', 'Tes ventes, rangées', 'Lues sur chaque site.'],
  ['b-colis.png', 'Un colis et son bordereau', 'Tes colis, à&nbsp;l’heure', 'Bordereaux prêts à imprimer.'],
  ['b-numeros.png', 'Trois plaques de numéros : 41, 42, 43', 'Un N° par paire', 'Jamais deux fois le même.'],
  ['b-compta.png', 'Un graphique de bénéfice', 'Ta compta, prête', 'Datée au jour du versement.'],
];

// ═════════════════════════ A « NIKE » ═════════════════════════
// Fond blanc, typographie noire énorme et serrée, images bord à bord en studio gris, blocs alternés, bouton pilule
// noir, fermeture sur une bande noire. Ce qu'on prend à Nike : l'échelle et le rognage ; à Apple : le blanc.
const A = (() => {
  const h1 = (t) => `<h1 class="h1" style="margin:0;font:800 60px/0.92 ${AFFICHE};letter-spacing:-0.045em;color:#000000;text-transform:uppercase">${t}</h1>`;
  const h2 = (t) => `<h2 class="h2" style="margin:0;font:800 34px/0.96 ${AFFICHE};letter-spacing:-0.04em;color:#000000;text-transform:uppercase">${t}</h2>`;
  const p = (t, c = '#111111') => `<p style="margin:0;font:400 17px/1.45 ${POLICE};color:${c}">${t}</p>`;
  const tete = `<tr><td class="px" style="padding:26px 40px 22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td valign="middle"><a href="${SITE}">${logo('noir', 76)}</a></td>
    <td valign="middle" align="right" style="font:500 14px ${POLICE}"><a href="${SITE}/?tab=journee" style="color:#000000">Aujourd’hui</a><span class="cache-tel">&nbsp;&nbsp;&nbsp;&nbsp;<a href="${SITE}/?tab=colis" style="color:#000000">Colis</a>&nbsp;&nbsp;&nbsp;&nbsp;<a href="${SITE}/?tab=ventes" style="color:#000000">Ventes</a></span></td></tr></table></td></tr>`;
  const plein = (nom, h, alt) => `<tr><td>${img(nom, 600, h, alt)}</td></tr>`;
  const accroche = (titre, texte, b) => `<tr><td class="px" style="padding:40px 40px 0">${h1(titre)}</td></tr>${sp(20)}<tr><td class="px" style="padding:0 40px">${p(texte)}</td></tr>${sp(28)}<tr><td class="px" style="padding:0 40px">${bouton(b.bouton, b.url)}</td></tr>${sp(64)}`;
  const legende = (titre, texte) => `${sp(28)}<tr><td class="px" style="padding:0 40px">${h2(titre)}</td></tr>${sp(12)}<tr><td class="px" style="padding:0 40px">${p(texte, '#555555')}</td></tr>${sp(64)}`;
  const deux = (g, d) => `<tr><td style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${[g, d].map(([nom, alt, t, x], i) => `<td class="col${i === 0 ? ' colpad' : ''}" width="290" valign="top" style="width:290px;padding:0 ${i === 0 ? 10 : 0}px 0 ${i === 0 ? 0 : 10}px">${img(nom, 290, 360, alt)}<div class="px" style="padding:20px 20px 0"><div><h3 style="margin:0;font:800 22px/1.05 ${AFFICHE};letter-spacing:-0.03em;color:#000;text-transform:uppercase">${t}</h3><p style="margin:8px 0 0;font:400 15px/1.45 ${POLICE};color:#555555">${x}</p></div></div></td>`).join('')}</tr></table></td></tr>${sp(64)}`;
  const chiffres = (titre, l) => `<tr><td class="px" bgcolor="#F3F3F3" style="background:#F3F3F3;padding:40px 40px 44px">
    <h2 style="margin:0 0 26px;font:700 18px/1.2 ${POLICE};color:#000">${titre}</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${l.map(([n, t], i) => `<td valign="top" width="${Math.floor(100 / l.length)}%" style="padding-right:${i < l.length - 1 ? 16 : 0}px"><div class="gros" style="font:800 64px/0.9 ${AFFICHE};letter-spacing:-0.05em;color:#000;white-space:nowrap">${n}</div><div style="margin-top:10px;font:400 15px/1.3 ${POLICE};color:#555555">${t}</div></td>`).join('')}</tr></table></td></tr>${sp(64)}`;
  const etapes = (titre, l) => `<tr><td class="px" bgcolor="#F3F3F3" style="background:#F3F3F3;padding:40px 40px 36px">
    <h2 style="margin:0 0 18px;font:700 18px/1.2 ${POLICE};color:#000">${titre}</h2>
    ${l.map(([n, t], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:${i ? '1px solid #D6D6D6' : '0'}"><tr><td width="56" valign="middle" style="padding:16px 0;font:800 34px/1 ${AFFICHE};letter-spacing:-0.04em;color:#000">${n}</td><td valign="middle" style="padding:16px 0;font:500 17px/1.35 ${POLICE};color:#111">${t}</td></tr></table>`).join('')}</td></tr>${sp(64)}`;
  const bande = (texte, lien) => `<tr><td class="px" bgcolor="#000000" style="background:#000000;padding:56px 40px 52px">
    ${logo('blanc', 132)}
    <p style="margin:26px 0 0;font:500 20px/1.35 ${AFFICHE};letter-spacing:-0.01em;color:#FFFFFF">${texte}</p>
    ${lien ? `<p style="margin:18px 0 0;font:600 15px ${POLICE}"><a href="${lien[1]}" style="color:#FFFFFF;text-decoration:underline">${lien[0]}</a></p>` : ''}</td></tr>`;
  const pied = (raison, desinscription) => `<tr><td class="px" style="padding:26px 40px 40px;font:400 12.5px/1.6 ${POLICE};color:#555555">${raison}${desinscription ? ` <a href="${DESINSCRIRE}" style="color:#555555;text-decoration:underline">Ne plus recevoir</a>.` : ''}<br><a href="${SITE}" style="color:#000;font-weight:600">vrm.center</a></td></tr>`;
  const style = `  .h1{font-size:46px!important;line-height:0.94!important}
  .h2{font-size:28px!important}
  .gros{font-size:48px!important}`;
  return {
    essai: () => coque({ titre: M.essai.sujet, apercu: M.essai.apercu, style, corps: tete
      + plein('a-iphone-main.jpg', 640, 'L’écran « Aujourd’hui » de VRM sur un iPhone')
      + accroche('Encore<br>3 jours.', 'Ton essai se termine le 10&nbsp;décembre. Ensuite 16,99&nbsp;€ par mois, sans rien faire.', M.essai)
      + chiffres('Pendant ton essai', [['7', 'ventes rangées'], ['412&nbsp;€', 'vendus']])
      + plein('a-etagere.jpg', 440, 'Une étagère de boîtes, chacune sous son numéro')
      + legende('Chaque paire<br>à sa place.', 'Un N° par boîte, jamais deux fois.')
      + deux(['a-colis.jpg', 'Un colis fermé, son bordereau collé', 'Colis prêts<br>à temps', 'Les bordereaux s’impriment d’un coup.'], ['a-extension.jpg', 'L’extension VRM, reliée', 'Tout se range<br>tout seul', 'Ventes, colis, numéros.'])
      + bande('Résilier prend un toucher. Rien n’est supprimé.', ['Gérer mon abonnement', M.essai.url])
      + pied('Tu reçois cet e-mail parce que ton essai VRM est en cours.') }),
    paiement: () => coque({ titre: M.paiement.sujet, apercu: M.paiement.apercu, style, corps: tete
      + plein('a-carte.jpg', 560, 'Une carte bancaire noire')
      + accroche('Ton paiement<br>n’est pas passé.', 'Carte Visa •••• 4242 refusée. VRM reste ouvert.', M.paiement)
      + etapes('Régler en deux touchers', [['1', 'Touche « Régler 16,99 € »'], ['2', 'Apple Pay, Google Pay ou ta carte'], ['3', 'C’est réglé, tout continue']])
      + plein('a-etagere.jpg', 440, 'Une étagère de boîtes, chacune sous son numéro')
      + legende('Rien n’est<br>supprimé.', 'Tes ventes et tes N° restent là.')
      + bande('Paiement sécurisé par Stripe. VRM ne voit jamais ta carte.', null)
      + pied('Tu reçois cet e-mail parce que tu as un abonnement VRM.') }),
    inscrit: () => coque({ titre: M.inscrit.sujet, apercu: M.inscrit.apercu, style, corps: tete
      + plein('a-navigateur.jpg', 560, 'Une page d’annonces avec l’extension VRM ouverte : compte relié')
      + accroche('Ton premier<br>compte.<br>2 minutes.', 'Installe l’extension, ouvre Vinted&nbsp;: VRM range seul tes ventes et tes colis.', M.inscrit)
      + deux(['a-extension.jpg', 'L’extension VRM, reliée', 'Installe<br>l’extension', 'Un clic dans Chrome, puis ouvre Vinted.'], ['a-colis.jpg', 'Un colis fermé, son bordereau collé', 'Tes colis,<br>prêts', 'Bordereaux imprimés d’un coup.'])
      + plein('a-etagere.jpg', 440, 'Une étagère de boîtes, chacune sous son numéro')
      + legende('Chaque paire<br>reçoit son N°.', 'Écris-le sur la boîte, c’est tout.')
      + `<tr><td>${img('a-plateformes.png', 600, 120, 'Vinted, Leboncoin, eBay, Vestiaire Collective')}</td></tr>${sp(12)}<tr><td class="px" style="padding:0 40px">${p('Leboncoin, eBay et Vestiaire se branchent pareil.', '#555555')}</td></tr>${sp(56)}`
      + bande('Un compte VRM, toutes tes plateformes.', ['Brancher mon compte', M.inscrit.url])
      + pied('Tu reçois cet e-mail parce que tu as créé un compte VRM.', true) }),
  };
})();

// ═════════════════════════ B « AIRBNB » ═════════════════════════
// Chaleureux et aéré : grandes cartes arrondies (20–24) avec illustration douce, titres moyens, une grille 2×2
// « ce que VRM fait pour toi », vert pâle de l'app en fond d'illustration. Sombre : les couleurs de l'app.
const B = (() => {
  const style = `  .h1{font-size:26px!important;line-height:1.15!important}
  .tuile{padding:0 0 12px 0!important}
@@@media (prefers-color-scheme:dark){
  .corps{background:#22262B!important}
  .t1{color:#F1F4F2!important}
  .t2{color:#A8B1AC!important}
  .carte{background:#2E3339!important;border-color:#3B4148!important}
  .tuile-in{background:#383E45!important}
  .btn-td{background:#5BD68F!important}
  .btn-a{color:#13241A!important}
  .logo-noir{display:none!important}
  .logo-blanc{display:block!important;max-height:none!important}
  .lien{color:#5BD68F!important}
}`;
  const logos = `<a href="${SITE}">${logo('noir', 64).replace('class="logo"', 'class="logo-noir"')}<!--[if !mso]><!--><div class="logo-blanc" style="display:none;max-height:0;overflow:hidden">${logo('blanc', 64).replace('display:block;', 'display:block;')}</div><!--<![endif]--></a>`;
  const tete = `<tr><td class="px" style="padding:28px 24px 20px">${logos}</td></tr>`;
  const heros = (nom, alt, titre, texte, b) => `<tr><td class="px" style="padding:0 24px">${img(nom, 552, 340, alt, 'border-radius:24px')}</td></tr>${sp(28)}
    <tr><td class="px" style="padding:0 24px"><h1 class="h1 t1" style="margin:0;font:700 30px/1.15 ${AFFICHE};letter-spacing:-0.025em;color:#000000">${titre}</h1>
    <p class="t2" style="margin:12px 0 0;font:400 17px/1.45 ${POLICE};color:#555555">${texte}</p></td></tr>${sp(24)}
    <tr><td class="px" style="padding:0 24px">${bouton(b.bouton, b.url, { rayon: 12, h: 50 })}</td></tr>${sp(44)}`;
  const titre2 = (t) => `<tr><td class="px" style="padding:0 24px 16px"><h2 class="t1" style="margin:0;font:700 21px/1.2 ${AFFICHE};letter-spacing:-0.015em;color:#000">${t}</h2></td></tr>`;
  const grille = (t) => titre2(t) + `<tr><td class="px" style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${[0, 2].map((k) => `<tr>${GRILLE.slice(k, k + 2).map(([nom, alt, ti, x], i) => `<td class="tuile2" width="50%" valign="top" style="width:50%;padding:0 ${i ? 0 : 6}px 12px ${i ? 6 : 0}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="carte" style="background:#F3F3F3;border-radius:20px"><tr><td style="padding:0">${img(nom, 268, 184, alt, 'border-radius:20px 20px 0 0', 'img')}</td></tr><tr><td style="padding:14px 18px 18px"><div class="t1" style="font:600 16px/1.3 ${POLICE};color:#000">${ti}</div><div class="t2" style="margin-top:4px;font:400 14px/1.4 ${POLICE};color:#555555">${x}</div></td></tr></table></td>`).join('')}</tr>`).join('')}</table></td></tr>${sp(28)}`;
  const chiffres = (t, l) => `<tr><td class="px" style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="carte" style="background:#F3F3F3;border-radius:24px"><tr><td style="padding:22px 22px 24px">
    <div class="t1" style="font:700 18px/1.2 ${AFFICHE};letter-spacing:-0.01em;color:#000">${t}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px"><tr>${l.map(([n, x], i) => `<td width="50%" valign="top" style="padding:0 ${i ? 0 : 6}px 0 ${i ? 6 : 0}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="tuile-in" style="background:#FFFFFF;border-radius:16px"><tr><td style="padding:18px 18px 16px"><div class="t1" style="font:700 34px/1 ${AFFICHE};letter-spacing:-0.035em;color:#000;white-space:nowrap">${n}</div><div class="t2" style="margin-top:6px;font:400 14px/1.3 ${POLICE};color:#555555">${x}</div></td></tr></table></td>`).join('')}</tr></table>
    </td></tr></table></td></tr>${sp(44)}`;
  const rangee = (t, x, lien) => `<tr><td class="px" style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="carte" style="border:1px solid #E2E2E2;border-radius:20px"><tr><td style="padding:18px 20px"><div class="t1" style="font:600 16px/1.3 ${POLICE};color:#000">${t}</div><div class="t2" style="margin-top:3px;font:400 14px/1.4 ${POLICE};color:#555555">${x}</div></td>${lien ? `<td align="right" valign="middle" style="padding:18px 20px 18px 0;white-space:nowrap"><a href="${lien[1]}" class="lien" style="font:600 15px ${POLICE};color:#000;text-decoration:underline">${lien[0]}</a></td>` : ''}</tr></table></td></tr>${sp(28)}`;
  const etapes = (l) => titre2('En trois gestes') + `<tr><td class="px" style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${l.map(([n, t, x], i) => `<td class="col tuile" width="33%" valign="top" style="width:33%;padding:0 ${i < 2 ? 6 : 0}px 0 ${i ? 6 : 0}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="carte" style="background:#F3F3F3;border-radius:20px"><tr><td style="padding:18px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center" valign="middle" width="34" height="34" style="width:34px;height:34px;border-radius:17px;background:#000;color:#fff;font:700 15px ${POLICE}" class="btn-td"><span class="btn-a" style="color:#fff">${n}</span></td></tr></table><div class="t1" style="margin-top:14px;font:600 16px/1.3 ${POLICE};color:#000">${t}</div><div class="t2" style="margin-top:4px;font:400 14px/1.4 ${POLICE};color:#555555">${x}</div></td></tr></table></td>`).join('')}</tr></table></td></tr>${sp(44)}`;
  const pied = (raison, desinscription) => `<tr><td class="px t2" style="padding:12px 24px 40px;font:400 12.5px/1.6 ${POLICE};color:#555555">${raison}${desinscription ? ` <a href="${DESINSCRIRE}" class="t2" style="color:#555555;text-decoration:underline">Ne plus recevoir</a>.` : ''}<br><a href="${SITE}" class="t1" style="color:#000;font-weight:600">vrm.center</a></td></tr>`;
  const coqueB = (o) => coque({ ...o, style, schema: 'light dark' });
  return {
    essai: () => coqueB({ titre: M.essai.sujet, apercu: M.essai.apercu, corps: tete
      + heros('b-essai.jpg', 'Un calendrier au 10 décembre, une paire et sa boîte n° 42', 'Ton essai se termine le 10&nbsp;décembre', 'Ensuite 16,99&nbsp;€ par mois, sans rien faire.', M.essai)
      + chiffres('Pendant ton essai', [['7', 'ventes'], ['412&nbsp;€', 'vendus']])
      + grille('Ce que VRM fait pour toi')
      + rangee('Résilier prend un toucher', 'Rien n’est supprimé.', ['Gérer', M.essai.url])
      + pied('Tu reçois cet e-mail parce que ton essai VRM est en cours.') }),
    paiement: () => coqueB({ titre: M.paiement.sujet, apercu: M.paiement.apercu, corps: tete
      + heros('b-paiement.jpg', 'Une carte bancaire et un bouclier : paiement sécurisé', 'Ton paiement n’est pas passé', 'Carte Visa •••• 4242 refusée. VRM reste ouvert, rien n’est supprimé.', M.paiement)
      + grille('Tout reste ouvert')
      + rangee('Paiement sécurisé par Stripe', 'Apple Pay et Google Pay acceptés.', null)
      + pied('Tu reçois cet e-mail parce que tu as un abonnement VRM.') }),
    inscrit: () => coqueB({ titre: M.inscrit.sujet, apercu: M.inscrit.apercu, corps: tete
      + heros('b-inscrit.jpg', 'Une page d’annonces et l’extension VRM qui s’y branche', 'Branche ton premier compte en 2&nbsp;minutes', 'Installe l’extension, ouvre Vinted&nbsp;: VRM range seul tes ventes et tes colis.', M.inscrit)
      + etapes([['1', 'Installe l’extension', 'Un clic dans Chrome.'], ['2', 'Ouvre Vinted', 'Connecté, comme d’habitude.'], ['3', 'C’est rangé', 'Ventes, colis, N°.']])
      + grille('Ce que VRM fait pour toi')
      + `<tr><td class="px" style="padding:0 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="carte" style="border:1px solid #E2E2E2;border-radius:20px;overflow:hidden"><tr><td style="padding:6px 0 0">${img('a-plateformes.png', 552, 110, 'Vinted, Leboncoin, eBay, Vestiaire Collective', 'border-radius:20px')}</td></tr><tr><td class="t2" style="padding:4px 20px 18px;font:400 14px/1.4 ${POLICE};color:#555555">Leboncoin, eBay et Vestiaire se branchent pareil.</td></tr></table></td></tr>${sp(28)}`
      + pied('Tu reçois cet e-mail parce que tu as créé un compte VRM.', true) }),
  };
})();

// ═════════════════════════ C « APP » ═════════════════════════
// Une story produit : le haut en graphite (le sombre de l'app, son vert pour LE bouton), trois écrans en
// perspective posés sur la couture graphite → blanc, puis des chapitres blancs, un écran net chacun.
const C = (() => {
  const G = '#22262B';
  const haut = (titre, texte, b) => `<tr><td class="px" bgcolor="${G}" style="background:${G};padding:30px 40px 0">${logo('blanc', 70)}</td></tr>
    <tr><td class="px" bgcolor="${G}" style="background:${G};padding:52px 40px 0"><h1 class="h1" style="margin:0;font:700 46px/1.02 ${AFFICHE};letter-spacing:-0.04em;color:#F1F4F2">${titre}</h1>
    <p style="margin:16px 0 0;font:400 17px/1.45 ${POLICE};color:#A8B1AC">${texte}</p></td></tr>
    <tr><td class="px" bgcolor="${G}" style="background:${G};padding:28px 40px 8px">${bouton(b.bouton, b.url, { fond: '#5BD68F', encre: '#13241A', rayon: 12, h: 50 })}</td></tr>`;
  const ecrans = (nom, h, alt) => `<tr><td bgcolor="#FFFFFF" style="background:#FFFFFF">${img(nom, 600, h, alt)}</td></tr>${sp(36)}`;
  const chiffres = (t, l) => `<tr><td class="px" style="padding:0 40px"><div style="font:600 15px ${POLICE};color:#555555">${t}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px"><tr>${l.map(([n, x]) => `<td valign="top" width="${Math.floor(100 / l.length)}%"><div class="gros" style="font:700 48px/1 ${AFFICHE};letter-spacing:-0.045em;color:#000;white-space:nowrap">${n}</div><div style="margin-top:6px;font:400 15px/1.3 ${POLICE};color:#555555">${x}</div></td>`).join('')}</tr></table></td></tr>${sp(56)}`;
  const chapitre = (titre, texte, nom, alt) => `<tr><td class="px" style="padding:0 40px"><h2 class="h2" style="margin:0;font:700 30px/1.05 ${AFFICHE};letter-spacing:-0.03em;color:#000">${titre}</h2><p style="margin:10px 0 0;font:400 16px/1.45 ${POLICE};color:#555555">${texte}</p></td></tr>${sp(22)}
    <tr><td class="px" style="padding:0 40px">${img(nom, 520, 347, alt, 'border-radius:20px')}</td></tr>${sp(56)}`;
  const fin = (texte, lien) => `<tr><td class="px" style="padding:8px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #E2E2E2"><tr><td style="padding:26px 0 0">${logo('noir', 56)}<p style="margin:14px 0 0;font:500 17px/1.4 ${POLICE};color:#000">${texte}</p>${lien ? `<p style="margin:10px 0 0;font:600 15px ${POLICE}"><a href="${lien[1]}" style="color:#000;text-decoration:underline">${lien[0]}</a></p>` : ''}</td></tr></table></td></tr>`;
  const pied = (raison, desinscription) => `<tr><td class="px" style="padding:22px 40px 40px;font:400 12.5px/1.6 ${POLICE};color:#555555">${raison}${desinscription ? ` <a href="${DESINSCRIRE}" style="color:#555555;text-decoration:underline">Ne plus recevoir</a>.` : ''}<br><a href="${SITE}" style="color:#000;font-weight:600">vrm.center</a></td></tr>`;
  const style = `  .h1{font-size:38px!important}
  .h2{font-size:26px!important}
  .gros{font-size:38px!important}`;
  return {
    essai: () => coque({ titre: M.essai.sujet, apercu: M.essai.apercu, style, corps: haut('Encore 3 jours<br>d’essai.', 'Il se termine le 10&nbsp;décembre. Ensuite 16,99&nbsp;€ par mois, sans rien faire.', M.essai)
      + ecrans('c-ecrans.jpg', 600, 'Trois écrans de VRM : Colis, Aujourd’hui, Ventes')
      + chiffres('Pendant ton essai', [['7', 'ventes rangées'], ['412&nbsp;€', 'vendus']])
      + chapitre('Les colis, prêts.', 'Bordereaux imprimés d’un coup.', 'c-chap-colis.jpg', 'L’écran Colis : trois bordereaux prêts')
      + chapitre('Un N° par paire.', 'Jamais deux fois le même.', 'c-chap-numeros.jpg', 'L’écran Stock : une boîte par numéro')
      + fin('Résilier prend un toucher. Rien n’est supprimé.', ['Gérer mon abonnement', M.essai.url])
      + pied('Tu reçois cet e-mail parce que ton essai VRM est en cours.') }),
    paiement: () => coque({ titre: M.paiement.sujet, apercu: M.paiement.apercu, style, corps: haut('Ton paiement<br>n’est pas passé.', 'Carte Visa •••• 4242 refusée. VRM reste ouvert.', M.paiement)
      + ecrans('c-paiement.jpg', 560, 'L’écran Abonnement de VRM : paiement en attente, bouton Régler')
      + chapitre('Rien n’est supprimé.', 'Tes ventes et tes N° t’attendent.', 'c-chap-ventes.jpg', 'L’écran Ventes de VRM')
      + fin('Paiement sécurisé par Stripe. Apple Pay et Google Pay acceptés.', null)
      + pied('Tu reçois cet e-mail parce que tu as un abonnement VRM.') }),
    inscrit: () => coque({ titre: M.inscrit.sujet, apercu: M.inscrit.apercu, style, corps: haut('Ton premier compte,<br>en 2 minutes.', 'Installe l’extension, ouvre Vinted&nbsp;: VRM range seul tes ventes et tes colis.', M.inscrit)
      + ecrans('c-inscrit.jpg', 560, 'L’écran Extension de VRM : compte relié')
      + chapitre('Tes ventes se rangent seules.', 'Lues sur chaque site.', 'c-chap-ventes.jpg', 'L’écran Ventes de VRM')
      + chapitre('Tes colis se préparent.', 'Bordereaux prêts à imprimer.', 'c-chap-colis.jpg', 'L’écran Colis de VRM')
      + `<tr><td class="px" style="padding:0 40px">${img('a-plateformes.png', 520, 104, 'Vinted, Leboncoin, eBay, Vestiaire Collective')}<p style="margin:8px 0 0;font:400 15px/1.45 ${POLICE};color:#555555">Leboncoin, eBay et Vestiaire se branchent pareil.</p></td></tr>${sp(40)}`
      + fin('Un compte VRM, toutes tes plateformes.', ['Brancher mon compte', M.inscrit.url])
      + pied('Tu reçois cet e-mail parce que tu as créé un compte VRM.', true) }),
  };
})();

export const DIRECTIONS = { A, B, C };
const SOMBRE = new Set(['B']);

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  for (const [d, mails] of Object.entries(DIRECTIONS)) {
    const dos = path.join(SORTIE, d);
    fs.mkdirSync(dos, { recursive: true });
    for (const [k, f] of Object.entries(mails)) fs.writeFileSync(path.join(dos, `${k === 'essai' ? 'fin-essai' : k}.html`), f());
  }
  if (process.argv.includes('--captures')) {
    const { chromium } = await import('playwright');
    const exe = fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
    const nav = await chromium.launch({ ...exe, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--allow-file-access-from-files'] });
    for (const d of Object.keys(DIRECTIONS)) {
      for (const k of ['fin-essai', 'paiement', 'inscrit']) {
        for (const l of [375, 600]) {
          for (const sombre of SOMBRE.has(d) ? [false, true] : [false]) {
            const page = await nav.newPage({ viewport: { width: l, height: 800 }, deviceScaleFactor: 2, colorScheme: sombre ? 'dark' : 'light' });
            await page.goto(pathToFileURL(path.join(SORTIE, d, `${k}.html`)).href);
            await page.evaluate(() => document.fonts.ready);
            await page.waitForTimeout(150);
            await page.screenshot({ path: path.join(SORTIE, d, `${k}-${l}${sombre ? '-sombre' : ''}.png`), fullPage: true });
            await page.close();
          }
        }
      }
    }
    await nav.close();
  }
  console.log(`e-mails écrits dans ${SORTIE}`);
}
