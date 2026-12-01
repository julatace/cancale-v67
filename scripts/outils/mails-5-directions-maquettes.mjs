import fs from 'node:fs';
const S = '/tmp/claude-0/-home-user-cancale-v67/01ffd5bd-b42b-5f82-ac63-09da1576e3a7/scratchpad';
const M = `${S}/mails-modeles/directions/multi`;
const SITE = 'https://vrm.center', L = 'https://vrm.center/exemple';
const F = "-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display',Inter,'Segoe UI',Roboto,Arial,sans-serif";
const pre = (css, p) => css.replace(/([^{}]+)\{/g, (_, s) => s.split(',').map((x) => p + x.trim()).join(',') + '{');
const doc = ({ fond, corps, media = '', apercu = '', largeur = 480, pad = '40px 20px 40px', scheme = 'light dark' }) => `<!doctype html><html lang="fr" xmlns:v="urn:schemas-microsoft-com:vml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="${scheme}"><title>VRM</title><style>body{margin:0;padding:0;-webkit-text-size-adjust:100%}${media}</style></head><body class="f" style="margin:0;padding:0;background-color:${fond}"><div style="display:none;max-height:0;overflow:hidden">${apercu}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="f" bgcolor="${fond}" style="background-color:${fond}"><tr><td align="center" style="padding:${pad}"><!--[if mso]><table role="presentation" width="${largeur}"><tr><td><![endif]--><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:${largeur}px">${corps}</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></body></html>`;
const r = (h, pad = '0', align = 'left') => `<tr><td align="${align}" style="padding:${pad};text-align:${align}">${h}</td></tr>`;
const btn = ({ mot, fond, encre, h = 44, rayon = 22, plein = false, cls = 'b' }) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" ${plein ? 'width="100%"' : ''} style="${plein ? 'width:100%;' : ''}display:inline-table"><tr><td class="${cls}" align="center" bgcolor="${fond}" style="border-radius:${rayon}px;background-color:${fond}"><a class="${cls}" href="${L}" style="display:${plein ? 'block' : 'inline-block'};padding:0 22px;height:${h}px;line-height:${h}px;border-radius:${rayon}px;background-color:${fond};color:${encre};font-family:${F};font-size:15px;font-weight:600;text-decoration:none;white-space:nowrap">${mot}</a></td></tr></table>`;
const icone = (t = 36, r2 = 9) => `<img src="${SITE}/mail-icone-vrm.png" width="${t}" height="${t}" alt="VRM" style="display:block;border:0;width:${t}px;height:${t}px;border-radius:${r2}px">`;
const P = (t, st, cls = '') => `<p class="${cls}" style="margin:0;font-family:${F};${st}">${t}</p>`;
const ecrire = (d, nom, html) => fs.writeFileSync(`${M}/${d}/${nom}.html`, html);

// ═ d1 « Apple reçu » : blanc, centré, très fin ═
{
  const C = (t) => r(t, '0', 'center');
  const tete = r(`<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td>${icone(44, 11)}</td></tr></table>`, '0 0 28px', 'center');
  const pied = r(P('Paiement sécurisé par Stripe · vrm.center', 'font-size:11px;line-height:16px;color:#555555;text-align:center'), '40px 0 0', 'center');
  ecrire('d1', 'paiement', doc({ fond: '#FFFFFF', apercu: 'Pas de panique : VRM reste ouvert.', scheme: 'light', corps: tete
    + r(P('Ton paiement n’est pas passé', 'font-size:22px;line-height:28px;font-weight:600;letter-spacing:-0.3px;color:#000000;text-align:center'), '0 0 6px', 'center')
    + r(P('Pas de panique : VRM reste ouvert.', 'font-size:15px;line-height:21px;color:#555555;text-align:center'), '0 0 32px', 'center')
    + r(P('16,99&nbsp;€', 'font-size:44px;line-height:48px;font-weight:300;letter-spacing:-1.2px;color:#000000;text-align:center;font-variant-numeric:tabular-nums'), '0 0 6px', 'center')
    + r(P('VRM Solo · Visa •••• 4242', 'font-size:13px;line-height:18px;color:#555555;text-align:center'), '0 0 32px', 'center')
    + r(btn({ mot: 'Régler maintenant', fond: '#000000', encre: '#FFFFFF' }), '0', 'center')
    + r(P('Apple Pay et Google Pay acceptés', 'font-size:12px;line-height:16px;color:#555555;text-align:center'), '12px 0 0', 'center') + pied }));
  ecrire('d1', 'fin-essai', doc({ fond: '#FFFFFF', apercu: 'Ton essai se termine le 10 décembre.', scheme: 'light', corps: tete
    + r(P('3', 'font-size:72px;line-height:72px;font-weight:200;letter-spacing:-2px;color:#000000;text-align:center'), '0 0 2px', 'center')
    + r(P('jours d’essai restants', 'font-size:13px;line-height:18px;color:#555555;text-align:center'), '0 0 28px', 'center')
    + r(P('Ton essai se termine<br>le 10&nbsp;décembre', 'font-size:22px;line-height:28px;font-weight:600;letter-spacing:-0.3px;color:#000000;text-align:center'), '0 0 6px', 'center')
    + r(P('Ensuite 16,99&nbsp;€ par mois, sans rien faire.', 'font-size:15px;line-height:21px;color:#555555;text-align:center'), '0 0 28px', 'center')
    + r(`<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #E2E2E2;border-bottom:1px solid #E2E2E2"><tr><td style="padding:14px 20px;font-family:${F};font-size:15px;line-height:20px;color:#111111;text-align:center"><b>7</b> ventes&nbsp;&nbsp;·&nbsp;&nbsp;<b>412&nbsp;€</b> vendus&nbsp;&nbsp;·&nbsp;&nbsp;<b>5</b> colis</td></tr></table>`, '0 0 32px', 'center')
    + r(btn({ mot: 'Gérer mon abonnement', fond: '#000000', encre: '#FFFFFF' }), '0', 'center') + r(P('Résilier prend un toucher · vrm.center', 'font-size:11px;line-height:16px;color:#555555;text-align:center'), '40px 0 0', 'center') }));
}

// ═ d3 « sombre premium » : tout graphite, un grand visuel ═
{
  const media = '';
  const fond = '#1C1C20';
  const tete = r(`<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td>${icone(32, 8)}</td><td style="padding-left:10px;font-family:${F};font-size:15px;line-height:20px;font-weight:600;color:#F1F4F2">VRM</td></tr></table>`, '0 0 36px');
  const grandeCarte = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="206" bgcolor="#2E3339" style="height:206px;background-color:#2E3339;background-image:linear-gradient(135deg,#565E68 0%,#353B42 40%,#22262B 100%);border:1px solid rgba(255,255,255,0.10);border-radius:20px;padding:0 24px;vertical-align:top;box-shadow:0 24px 48px -24px rgba(0,0,0,.8)"><table role="presentation" width="100%" height="206" cellpadding="0" cellspacing="0" border="0" style="height:206px"><tr><td valign="top" style="padding-top:22px;font-family:${F};font-size:13px;line-height:20px;color:#A8B1AC">VRM Solo</td><td valign="top" align="right" style="padding-top:20px;font-family:${F};font-size:20px;line-height:24px;font-weight:800;font-style:italic;color:#FFFFFF">VISA</td></tr><tr><td valign="bottom" style="padding-bottom:22px;font-family:${F};font-size:19px;line-height:24px;letter-spacing:1.5px;color:#F1F4F2">••••&nbsp;4242</td><td valign="bottom" align="right" style="padding-bottom:22px"><span style="display:inline-block;font-family:${F};font-size:12px;line-height:24px;font-weight:600;color:#13241A;background-color:#5BD68F;border-radius:12px;padding:0 10px">À régler</span></td></tr></table></td></tr></table>`;
  ecrire('d3', 'paiement', doc({ fond, scheme: 'dark', apercu: 'Pas de panique : VRM reste ouvert.', corps: tete + r(grandeCarte, '0 0 32px')
    + r(P('Ton paiement<br>n’est pas passé', 'font-size:30px;line-height:36px;font-weight:700;letter-spacing:-0.7px;color:#F1F4F2'), '0 0 10px')
    + r(P('Pas de panique : VRM reste ouvert. Un toucher et c’est réglé.', 'font-size:16px;line-height:23px;color:#A8B1AC'), '0 0 32px')
    + r(btn({ mot: 'Régler 16,99&nbsp;€', fond: '#5BD68F', encre: '#13241A', h: 52, rayon: 18, plein: true }), '0')
    + r(P('Apple Pay et Google Pay acceptés', 'font-size:12px;line-height:16px;color:#A8B1AC'), '16px 0 0') }));
  const points = Array.from({ length: 7 }, (_, i) => `<td style="padding:0 3px"><div style="width:30px;height:6px;line-height:6px;font-size:1px;border-radius:3px;background-color:${i < 4 ? '#5BD68F' : '#383E45'}">&nbsp;</div></td>`).join('');
  ecrire('d3', 'fin-essai', doc({ fond, scheme: 'dark', apercu: 'Ton essai se termine le 10 décembre.', corps: tete
    + r(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="#2E3339" style="background-color:#2E3339;background-image:linear-gradient(160deg,#353B42 0%,#2A2F35 100%);border:1px solid rgba(255,255,255,0.08);border-radius:20px;padding:28px 24px 24px"><p style="margin:0;font-family:${F};font-size:13px;line-height:18px;color:#A8B1AC">Jours d’essai restants</p><p style="margin:2px 0 14px;font-family:${F};font-size:96px;line-height:96px;font-weight:700;letter-spacing:-4px;color:#5BD68F">3</p><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin-left:-3px"><tr>${points}</tr></table><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:22px;border-top:1px solid #3B4148"><tr>${[['7', 'ventes'], ['412&nbsp;€', 'vendus'], ['5', 'colis']].map(([v, l], i) => `<td style="padding:14px 0 0 ${i ? '14px' : '0'};${i ? 'border-left:1px solid #3B4148;' : ''}"><p style="margin:0;font-family:${F};font-size:20px;line-height:24px;font-weight:700;color:#F1F4F2">${v}</p><p style="margin:2px 0 0;font-family:${F};font-size:12px;line-height:16px;color:#A8B1AC">${l}</p></td>`).join('')}</tr></table></td></tr></table>`, '0 0 32px')
    + r(P('Ton essai se termine<br>le 10&nbsp;décembre', 'font-size:30px;line-height:36px;font-weight:700;letter-spacing:-0.7px;color:#F1F4F2'), '0 0 10px')
    + r(P('Ensuite 16,99&nbsp;€ par mois, sans rien faire.', 'font-size:16px;line-height:23px;color:#A8B1AC'), '0 0 32px')
    + r(btn({ mot: 'Gérer mon abonnement', fond: '#5BD68F', encre: '#13241A', h: 52, rayon: 18, plein: true }), '0')
    + r(P('Résilier prend un toucher · vrm.center', 'font-size:12px;line-height:16px;color:#A8B1AC'), '16px 0 0') }));
}

// ═ d4 « notification iOS » : le mail EST une notification de l'app, compact ═
{
  const media = `@media (prefers-color-scheme:dark){.f{background-color:#22262B!important}.n{background-color:#2E3339!important}.t{color:#F1F4F2!important}.g{color:#A8B1AC!important}.b,.b a{background-color:#5BD68F!important;color:#13241A!important}}`;
  const notif = (titre, corps, quand = 'maintenant') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="n" bgcolor="#F3F3F3" style="background-color:#F3F3F3;border-radius:22px;padding:14px 16px 16px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td width="38" style="width:38px;vertical-align:top">${icone(38, 9)}</td><td style="padding-left:12px;vertical-align:top"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td class="t" style="font-family:${F};font-size:15px;line-height:20px;font-weight:600;color:#000000">${titre}</td><td class="g" align="right" style="font-family:${F};font-size:13px;line-height:20px;color:#555555;white-space:nowrap">${quand}</td></tr></table><p class="t" style="margin:2px 0 0;font-family:${F};font-size:15px;line-height:20px;color:#111111">${corps}</p></td></tr></table></td></tr></table>`;
  const tete = r(P('VRM', 'font-size:13px;line-height:18px;font-weight:600;color:#555555;letter-spacing:0.2px', 'g'), '0 4px 10px');
  ecrire('d4', 'paiement', doc({ fond: '#FFFFFF', media, pad: '28px 16px', apercu: 'Ton paiement n’est pas passé.', corps: tete
    + r(notif('Paiement non passé', 'Carte Visa •••• 4242 refusée. VRM reste ouvert.'), '0 0 16px')
    + r(btn({ mot: 'Régler 16,99&nbsp;€', fond: '#000000', encre: '#FFFFFF', h: 48, rayon: 14, plein: true }), '0')
    + r(P('Apple Pay et Google Pay acceptés', 'font-size:12px;line-height:16px;color:#555555', 'g'), '12px 4px 0') }));
  ecrire('d4', 'fin-essai', doc({ fond: '#FFFFFF', media, pad: '28px 16px', apercu: 'Plus que 3 jours d’essai.', corps: tete
    + r(notif('Plus que 3 jours d’essai', 'Le 10 décembre, ton abonnement démarre : 16,99 € par mois.'), '0 0 8px')
    + r(notif('Ton essai en chiffres', '7 ventes · 412 € vendus · 5 colis', 'cette semaine'), '0 0 16px')
    + r(btn({ mot: 'Gérer mon abonnement', fond: '#000000', encre: '#FFFFFF', h: 48, rayon: 14, plein: true }), '0')
    + r(P('Résilier prend un toucher · vrm.center', 'font-size:12px;line-height:16px;color:#555555', 'g'), '12px 4px 0') }));
}

// ═ d5 « éditorial » : grand titre, une phrase, un bouton, une illustration au trait ═
{
  const ill = (n) => `<img src="${SITE}/mail-trait-${n}.png" width="320" height="180" alt="" style="display:block;border:0;width:320px;max-width:100%;height:auto">`;
  const tete = r(P('VRM', 'font-size:17px;line-height:22px;font-weight:800;letter-spacing:-0.3px;color:#000000'), '0 0 24px');
  const pied = (t) => r(P(t, 'font-size:12px;line-height:16px;color:#555555'), '40px 0 0');
  ecrire('d5', 'paiement', doc({ fond: '#FFFFFF', scheme: 'light', pad: '36px 24px', apercu: 'Pas de panique : VRM reste ouvert.', corps: tete + r(ill('carte'), '0 0 28px')
    + r(P('Ton paiement<br>n’est pas passé.', 'font-size:36px;line-height:40px;font-weight:700;letter-spacing:-1.2px;color:#000000'), '0 0 14px')
    + r(P('Pas de panique, VRM reste ouvert : règle-le quand tu veux, en un toucher.', 'font-size:17px;line-height:25px;color:#111111'), '0 0 28px')
    + r(btn({ mot: 'Régler 16,99&nbsp;€', fond: '#000000', encre: '#FFFFFF', h: 48, rayon: 24 }), '0') + pied('Paiement sécurisé par Stripe · vrm.center') }));
  ecrire('d5', 'fin-essai', doc({ fond: '#FFFFFF', scheme: 'light', pad: '36px 24px', apercu: 'Ton essai se termine le 10 décembre.', corps: tete + r(ill('calendrier'), '0 0 28px')
    + r(P('Encore trois jours.', 'font-size:36px;line-height:40px;font-weight:700;letter-spacing:-1.2px;color:#000000'), '0 0 14px')
    + r(P('Ton essai se termine le 10&nbsp;décembre. En sept jours : 7 ventes, 412&nbsp;€ vendus. Ensuite, 16,99&nbsp;€ par mois.', 'font-size:17px;line-height:25px;color:#111111'), '0 0 28px')
    + r(btn({ mot: 'Gérer mon abonnement', fond: '#000000', encre: '#FFFFFF', h: 48, rayon: 24 }), '0') + pied('Résilier prend un toucher · vrm.center') }));
}
console.log('ok');
