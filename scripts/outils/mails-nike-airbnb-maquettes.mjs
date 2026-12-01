import fs from 'node:fs';
const S = '/tmp/claude-0/-home-user-cancale-v67/01ffd5bd-b42b-5f82-ac63-09da1576e3a7/scratchpad';
const D = `${S}/mails-modeles/directions/nike-airbnb/mails`;
const SITE = 'https://vrm.center', L = 'https://vrm.center/exemple';
const F = "-apple-system,BlinkMacSystemFont,'SF Pro Display','SF Pro Text',Inter,'Helvetica Neue',Arial,sans-serif";
const nuit = `.f{background-color:#22262B!important}.t{color:#FFFFFF!important}.g{color:#A8B1AC!important}.b,.b a{background-color:#5BD68F!important;color:#13241A!important}.l{border-color:#3B4148!important}`;
const pre = (css, p) => css.replace(/([^{}]+)\{/g, (_, s) => s.split(',').map((x) => p + x.trim()).join(',') + '{');
function mail({ hero, alt, titre, phrase, bouton, tuiles = null, pied, apercu }) {
  const tu = tuiles ? `<tr><td style="padding:40px 24px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>`
    + tuiles.map(([img, a], i) => `<td width="50%" style="width:50%;padding:0 ${i ? '0 0 6px' : '6px 0 0'};vertical-align:top"><img src="${SITE}/mails/${img}" width="270" alt="${a}" style="display:block;width:100%;max-width:270px;height:auto;border:0;border-radius:16px;background-color:#22262B;color:#F1F4F2;font-family:${F};font-size:15px"></td>`).join('')
    + `</tr></table></td></tr>` : '';
  return `<!doctype html><html lang="fr" xmlns:v="urn:schemas-microsoft-com:vml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${titre.replace(/<[^>]+>/g, ' ')}</title><style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}@media (prefers-color-scheme:dark){${nuit}}${pre(nuit, '[data-ogsc] ')}</style></head>`
    + `<body class="f" style="margin:0;padding:0;background-color:#FFFFFF"><div style="display:none;max-height:0;overflow:hidden">${apercu}</div>`
    + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="f" bgcolor="#FFFFFF" style="background-color:#FFFFFF"><tr><td align="center" style="padding:0">`
    + `<!--[if mso]><table role="presentation" width="600"><tr><td><![endif]--><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">`
    // Le grand visuel bord à bord ; images bloquées : un aplat graphite qui porte le texte de remplacement.
    + `<tr><td bgcolor="#1C1C20" style="background-color:#1C1C20;padding:0"><img src="${SITE}/mails/${hero}" width="600" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;color:#F1F4F2;font-family:${F};font-size:17px;line-height:24px;text-align:center"></td></tr>`
    + `<tr><td style="padding:36px 24px 0"><h1 class="t" style="margin:0;font-family:${F};font-size:38px;line-height:40px;font-weight:800;letter-spacing:-1.4px;color:#000000">${titre}</h1></td></tr>`
    + `<tr><td style="padding:14px 24px 0"><p class="g" style="margin:0;font-family:${F};font-size:17px;line-height:24px;color:#555555">${phrase}</p></td></tr>`
    + `<tr><td style="padding:28px 24px 0"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="b" bgcolor="#000000" style="border-radius:26px;background-color:#000000"><!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="${L}" style="height:52px;v-text-anchor:middle;width:240px" arcsize="50%" stroke="f" fillcolor="#000000"><center style="color:#FFFFFF;font-family:Arial,sans-serif;font-size:16px;font-weight:bold">${bouton}</center></v:roundrect><![endif]--><!--[if !mso]><!-- --><a class="b" href="${L}" style="display:inline-block;padding:0 28px;height:52px;line-height:52px;border-radius:26px;background-color:#000000;color:#FFFFFF;font-family:${F};font-size:16px;font-weight:700;text-decoration:none;white-space:nowrap">${bouton}</a><!--<![endif]--></td></tr></table></td></tr>`
    + tu
    + `<tr><td style="padding:40px 24px 40px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="l" style="border-top:1px solid #E2E2E2"><tr><td class="g" style="padding-top:16px;font-family:${F};font-size:12px;line-height:16px;color:#555555">${pied}</td></tr></table></td></tr>`
    + `</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
}
const M = {
  'fin-essai': mail({ hero: 'fin-essai.jpg', alt: 'J-3 avant la fin de ton essai VRM', titre: 'Encore 3 jours.<br>Tu continues ?', phrase: 'Ton essai se termine le 10 décembre. Ensuite 16,99 € par mois.', bouton: 'Gérer mon abonnement', tuiles: [['tuile-ventes.jpg', '7 ventes rangées'], ['tuile-vendu.jpg', '412 € vendus pendant l’essai']], pied: 'Résilier prend un toucher · vrm.center', apercu: 'Ton essai se termine le 10 décembre.' }),
  'paiement': mail({ hero: 'paiement.jpg', alt: 'Ta carte Visa •••• 4242 : paiement à régler', titre: 'Ton paiement<br>n’est pas passé.', phrase: 'Pas de panique, VRM reste ouvert. Un toucher et c’est réglé.', bouton: 'Régler 16,99 €', pied: 'Paiement sécurisé par Stripe · vrm.center', apercu: 'Pas de panique : VRM reste ouvert.' }),
  'code': mail({ hero: 'code.jpg', alt: 'Ton code VRM : 482 913, valable 1 heure', titre: 'Ton code :<br>482 913', phrase: 'Tape-le dans VRM, ou touche le bouton. Valable 1 heure.', bouton: 'Me connecter', pied: 'Pas toi ? Ignore ce message · vrm.center', apercu: 'Ton code VRM : 482 913' }),
  'semaine': mail({ hero: 'semaine.jpg', alt: '612 € vendus cette semaine, 9 ventes', titre: 'Belle semaine :<br>612 € vendus.', phrase: 'Du 23 au 29 novembre. Bénéfice 214 €, sur 7 ventes de 9.', bouton: 'Voir ma semaine', tuiles: [['tuile-envoyer.jpg', '3 colis à envoyer'], ['tuile-retirer.jpg', '2 colis à retirer']], pied: 'Chaque lundi · Ne plus recevoir · vrm.center', apercu: '612 € vendus cette semaine.' }),
};
fs.mkdirSync(D, { recursive: true });
for (const [k, h] of Object.entries(M)) fs.writeFileSync(`${D}/${k}.html`, h);
console.log('ok');
