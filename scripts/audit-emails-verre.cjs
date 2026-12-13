// scripts/audit-emails-verre.cjs
// ════════════════════════════════════════════════════════════════════════════
// AUDIT « TOUS LES E-MAILS EN VERRE DÉPOLI » (15 nov., Julien : « intègre les e-mails
// à l'agent design »). Il EXÉCUTE chaque gabarit — les e-mails que VRM envoie (essai
// j1/j3/j6, bilan du mois, preuve d'adresse, facture Pro, essai de la boîte des
// factures, e-mail d'essai, suppression prévue / faite, fin d'abonnement) et les six
// modèles de compte Supabase (supabase/templates/*.html, français ET anglais) — sur des
// données INVENTÉES, et juge sur le HTML produit :
//   F1 la forme commune d'api/_lib/mail-verre.js, TELLE QUELLE : la même feuille
//      (`styleVerre()`), le fond bleu uni + dégradé, la tête, le titre sur le bleu, la
//      carte, le pied — dans CHAQUE e-mail ;
//   F2 au plus UN plein d'encre de 48 px ;
//   F3 tableaux et styles EN LIGNE : aucune feuille ni police externe (`<link`,
//      `@import`, `url(` dans une feuille), aucun script, chaque `<td>`, `<p>`, `<a>`,
//      `<h1>` porte son `style=` ; largeur 600 (table fantôme d'Outlook comprise) ;
//   F4 images : seulement le logo HÉBERGÉ sur vrm.center (jamais en base64), et pas
//      sur la facture d'un vendeur (rien de VRM) ;
//   F5 poids < 100 Ko ;
//   F6 (11 déc., Julien : « Mail que en blanc ») AUCUNE variante sombre : ni `prefers-color-scheme`, ni `[data-ogsc]`/`[data-ogsb]`,
//      `color-scheme: light only` + `<meta name="color-scheme" content="light only">` + `supported-color-schemes: light` ;
//   F7 Supabase : chaque variable attendue est là (`{{ .ConfirmationURL }}`,
//      `{{ .Token }}`, `{{ .TokenHash }}`, `{{ .Email }}`, `{{ .NewEmail }}` au
//      changement d'adresse seulement), le code en GRAND et sélectionnable ;
//   F8 contrastes AA des couleurs de la forme (calculés sur les jetons) ;
//   F9 aucun violet, aucun montant écrit par la forme elle-même.
// `--prouve` : chaque règle doit rougir sur un e-mail abîmé exprès.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const L = (h) => { const n = h.replace('#', ''); const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16)); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const C = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

(async () => {
  const imp = (p) => import(pathToFileURL(path.join(RACINE, p)).href);
  const MV = await imp('api/_lib/mail-verre.js');
  const RE = await imp('api/_lib/relances-essai.js');
  const BM = await imp('api/_lib/bilan-mois.js');
  const PA = await imp('api/_lib/preuve-adresse.js');
  const FR = await imp('src/facturePro/regle.js');
  const FP = await imp('api/_lib/facture-pro.js');
  const ME = await imp('api/_lib/mail-essai.js');
  const SD = await imp('api/_lib/suppression-differee.js');
  const SC = await imp('api/_lib/suppression-compte.js');
  const CP = await imp('api/_lib/clients-partis.js');
  const CY = await imp('api/_lib/cycle-mails.js');   // (1er déc., lot mails-cycle)
  const SM = await imp('api/_lib/bilan-semaine-mail.js');
  const { MODELES, LANGUES: LANGUES_MODELES, blocsLangues } = require('./modeles-email.cjs');
  globalThis.VRM_EDITEUR = undefined;
  const V = MV.VERRE, FEUILLE = MV.styleVerre();
  const fin = new Date(Date.now() + 3 * 86400e3).toISOString(), lien = 'https://vrm.center/api/compte?mode=relances&d=demonstration';
  const mails = {
    'essai j1': RE.texteRelance('j1', { fin, lien }).html,
    'essai j3': RE.texteRelance('j3', { fin, lien, relie: { vinted: false, emails: true, notifications: false } }).html,
    'essai j6': RE.texteRelance('j6', { fin, lien }).html,
    'bilan du mois': BM.texteBilanMois({ libelle: 'octobre 2026', vendu: { etat: 'su', n: 3, eur: 120 }, recu: { etat: 'su', eur: 100 }, benefice: { etat: 'su', brut: 40, n: 3, nCout: 3, manque: [] }, meilleure: null }, { lien: 'https://vrm.center/api/compte?mode=bilan-mois&d=demonstration' }).html,
    'preuve d’adresse': PA.emailConfirmation('demo@exemple.test', 'https://vrm.center/?confirmer-adresse=demonstration').html,
    'facture Pro': FR.emailFacture({}, { type: 'facture', numero: 'FA-2026-0001', vendeur: { nom: 'Boutique Démo' }, acheteur: { nom: 'Client Démo' }, lignes: [{ designation: 'Article de démonstration' }] }, { via: 'vrm' }).html,
    'essai de la boîte des factures': FP.mailBoiteEssai().html,
    'e-mail d’essai': ME.mailEssai().html,
    'suppression prévue': SD.mailDemande({ effaceLe: new Date(Date.now() + 30 * 86400e3).toISOString(), contact: 'contact@exemple.test' }).html,
    'suppression faite': SC.mailSuppression({ fait: ['tes ventes'], contact: 'contact@exemple.test' }).html,
    'fin d’abonnement': CP.mailAvis({ quand: '15 décembre 2026' }).html,
    // (1er déc., lot mails-cycle) le cycle d'abonnement et « Ta semaine »
    'paiement échoué': CY.mailCycle('impaye-j0', { montant: 1699, lien: 'https://vrm.center/api/compte?mode=stripe-lien&j=demo' }).html,
    'essai fini J+3': CY.mailCycle('essai-fini-j3', { lien: 'https://vrm.center/api/compte?mode=stripe-lien&j=demo', desinscription: 'https://vrm.center/api/compte?mode=relances&d=demo', chiffres: { debut: Date.now() - 9 * 86400e3, ventes: { etat: 'su', n: 4, eur: 220 }, comptes: 1 } }).html,
    'inscrit J+1': CY.mailCycle('ins-j1', { lien: 'https://vrm.center/?tab=extension', desinscription: 'https://vrm.center/api/compte?mode=relances&d=demo' }).html,   // (1er déc. soir, lot mails-neuf)
    'ta semaine': SM.texteSemaine({ lundi: '2026-11-23', dimanche: '2026-11-29', vendu: { etat: 'su', n: 3, eur: 150 }, benefice: { etat: 'pas-su' }, aEnvoyer: { etat: 'su', n: 1 }, aRetirer: { etat: 'pas-su' } }, { lien: 'https://vrm.center/x' }).html,
  };
  const supa = {};
  for (const m of MODELES) supa[m.id] = fs.readFileSync(path.join(RACINE, 'supabase', 'templates', `${m.id}.html`), 'utf8');
  // (17 nov.) Les cinq langues des modèles (scripts/modeles-email.cjs, `blocsLangues`).
  const blocs = (src) => blocsLangues(src);

  function regles(nom, html, { marque = false, modele = null, langue = 'fr' } = {}) {
    const f = [];
    const exige = (ok, quoi) => { if (!ok) f.push(`${nom} : ${quoi}`); };
    exige(html.includes(FEUILLE), 'F1 la feuille commune (styleVerre) n’y est pas telle quelle');
    // (11 déc., lot emails-da-vrm) LA FORME v4 : une carte unie (coins de 20) sur la page, le mot VRM (ou le nom de la
    // boutique), le titre à l'encre, au plus UN plein d'encre, le pied SOUS la carte.
    // (11 déc. nuit, « carrés, propres et classe ») la carte blanche CARRÉE, un filet de 1 px.
    exige(new RegExp(`data-vv="carte"[^>]*bgcolor="${V.carte}"[^>]*background-color:${V.carte};border:1px solid ${V.filet}`).test(html), 'F1 la carte blanche à filet absente');
    // F12 CARRÉ : aucun arrondi au-delà de 4 px (le signe de l'app, 4 px, est le seul) ; aucune pastille.
    const rayons = [...html.matchAll(/border-radius:(\d+)px/g)].map((x) => Number(x[1]));
    exige(rayons.every((x) => x <= 4), `F12 un arrondi de ${Math.max(...rayons)} px — les e-mails sont carrés`);
    // F4b la tête de marque : le signe de VRM, balise EXACTE (jamais sur la facture d'un vendeur).
    exige(marque ? !html.includes('data-vv="signe"') : html.includes(MV.SIGNE_IMG), 'F4 le signe de VRM absent, changé, ou posé sur la facture d’un vendeur');
    exige(['tete', 'titre', 'carte'].concat(marque ? [] : ['pied']).every((x) => html.includes(`data-vv="${x}"`)), 'F1 tête, titre, carte ou pied absent');
    exige(marque ? !html.includes('data-vv="logo"') : /data-vv="logo"[^>]*>VRM<\/span>/.test(html), 'F1 le mot « VRM » en tête (jamais sur la facture d’un vendeur)');
    exige(new RegExp(`data-vv="titre"[\\s\\S]{0,200}<h1[^>]*color:${V.encre}`).test(html), 'F1 le titre n’est pas à l’encre');
    const pleins = (html.match(/<td[^>]*data-vv="plein"/g) || []).length;
    exige(pleins <= 1 && (!pleins || new RegExp(`data-vv="plein"[^>]*bgcolor="${V.plein}"`).test(html) && new RegExp(`line-height:${V.hauteurBouton}px`).test(html) && new RegExp(`color:${V.pleinMot}`).test(html)), `F2 ${pleins} plein(s) — au plus un, d’encre, ${V.hauteurBouton} px`);
    exige(!/<link\b|@import|<script\b/i.test(html) && !/<style>[^<]*url\(/i.test(html), 'F3 feuille, police ou script externe');
    const sansStyle = [...html.replace(/<!--\[if mso\]>[\s\S]*?<!\[endif\]-->/g, "").matchAll(/<(td|p|a|h1)\b(?![^>]*\bstyle=)[^>]*>/g)].map((x) => x[0].slice(0, 60));
    exige(!sansStyle.length, `F3 sans style en ligne : ${sansStyle.slice(0, 3).join(' | ')}`);
    exige(new RegExp(`max-width:${V.largeur}px`).test(html) && new RegExp(`<!--\\[if mso\\]><table role="presentation" width="${V.largeur}"`).test(html), `F3 largeur ${V.largeur} (et table fantôme d’Outlook) absente`);
    // F4 AUCUNE ressource distante : ni image, ni fond en `url(`, ni `src=` (une image bloquée laisse un trou) ; les liens
    // sont https (ou la variable de Supabase).
    const sans = MV.sansSigne(html);
    exige(!/<img\b|\bsrc=|url\(/i.test(sans), `F4 ressource chargée : ${(sans.match(/<img\b[^>]*>|\bsrc="[^"]*"|url\([^)]*\)/i) || [''])[0].slice(0, 80)}`);
    const hrefs = [...html.matchAll(/href="([^"]*)"/g)].map((x) => x[1]);
    // (7 déc., fix-mails-cycle) « Ton adresse a changé » : le bouton peut ÉCRIRE à VRM (mailto vers l'adresse de src/contact.js).
    exige(hrefs.every((h) => /^https:\/\//.test(h) || /^\{\{ \.ConfirmationURL \}\}$/.test(h) || (modele && modele.id === 'email_changed' && /^mailto:[^\s"<>@?]+@[^\s"<>?]+\?subject=/.test(h))), `F4 lien qui n’est pas https : ${hrefs.filter((h) => !/^https:\/\//.test(h)).join(' ')}`);
    exige(!/src="data:|url\(data:/i.test(html), 'F4 image en base64');
    exige(Buffer.byteLength(html) < 100 * 1024, `F5 poids ${Math.round(Buffer.byteLength(html) / 1024)} Ko`);
    // F6 (11 déc., « Mail que en blanc ») : les e-mails n'existent qu'EN CLAIR — aucune variante sombre (ne pas la remettre).
    exige(!/prefers-color-scheme|data-ogs[cb]|color-scheme"\s+content="[^"]*dark|color-scheme:[^;}"]*dark/i.test(html), 'F6 une variante sombre est revenue (prefers-color-scheme / data-ogsc / « dark ») — e-mails en blanc seulement');
    exige(/:root\{color-scheme:light only;supported-color-schemes:light\}/.test(html) && /<meta name="color-scheme" content="light only">/.test(html) && /<meta name="supported-color-schemes" content="light">/.test(html), 'F6 « clair seulement » non déclaré (color-scheme: light only, meta, supported-color-schemes)');
    exige(!/#(?:7c3aed|8b5cf6|6d28d9|a855f7|9333ea|5b21b6)/i.test(html) && !/violet|purple/i.test(html), 'F9 violet');
    exige(new RegExp(`<html lang="${langue}"`).test(html), `lang « ${langue} »`);
    // F10 l'OBJET : la carte posée sur la page (toile), le pied SOUS la carte, bord à bord au téléphone.
    exige(new RegExp(`data-vv="toile"[^>]*bgcolor="${V.toile}"`).test(html) && /\.vv-cadre\{padding:12px 10px 28px!important\}/.test(html), 'F10 la carte sur la page (posée, jamais bord à bord, au téléphone aussi) absente');
    const iPied = html.indexOf('data-vv="pied"'), iCarte = html.indexOf('data-vv="carte"');
    const entre = iPied > iCarte && iCarte >= 0 ? html.slice(iCarte, iPied) : '';
    exige(marque || entre && (entre.match(/<table\b/g) || []).length + 1 === (entre.match(/<\/table>/g) || []).length && /class="vv-px vv-pied" data-vv="pied"/.test(html), 'F10 le pied n’est pas SOUS la carte');
    const heros = (html.match(/class="vv-heros[^"]*"[^>]*>([^<]+)</) || [])[1];
    if (heros) exige(html.split(`>${heros}<`).length === 2, `F11 le chiffre en affiche (${heros}) redit dans les rangées`);
    if (['bilan du mois', 'ta semaine'].includes(nom)) exige(!!heros, 'F11 aucun chiffre en affiche dans un e-mail de chiffres');
    if (modele) {
      // (1er déc. soir) l'adresse seulement là où elle EST le sujet (changement d'adresse) : un e-mail de code n'en a pas besoin.
      const att = ['email_change', 'email_changed'].includes(modele.id) ? ['{{ .Email }}'] : [];
      // (7 déc., fix-mails-cycle) Hors français, plus de capture de l'app (elle est en français) ; « Ton adresse a changé »
      // écrit à VRM (mailto) au lieu d'ouvrir Réglages.
      if (modele.lien) att.push(modele.id === 'email_changed' ? 'href="mailto:' : modele.lien);
      if (modele.code) att.push('{{ .Token }}');
      if (modele.id === 'email_change') att.push('{{ .NewEmail }}');
      for (const a of att) exige(html.includes(a), `F7 variable ${a} absente`);
      exige(modele.id === 'email_change' || !html.includes('{{ .NewEmail }}'), 'F7 {{ .NewEmail }} hors du changement d’adresse');
      const vars = [...html.matchAll(/\{\{\s*\.([A-Za-z]+)/g)].map((x) => x[1]);
      // (1er déc.) + les variables des notifications de sécurité (OldEmail, Provider, FactorType).
      exige(vars.every((x) => ['ConfirmationURL', 'Token', 'TokenHash', 'Email', 'NewEmail', 'Data', 'SiteURL', 'RedirectTo', 'OldEmail', 'Provider', 'FactorType'].includes(x)), `F7 variable inconnue de Supabase : ${vars.join(',')}`);
      if (modele.code) exige(/data-vv="chiffres"[^>]*font-size:(3[4-9]|40)px[^>]*user-select:all[^>]*>\{\{ \.Token \}\}</.test(html), 'F7 le code n’est pas EN GRAND et sélectionnable');
    }
    return f;
  }
  const marques = new Set(['facture Pro']);
  const tout = (M, S) => {
    const f = [];
    for (const [nom, html] of Object.entries(M)) f.push(...regles(nom, html, { marque: marques.has(nom) }));
    for (const m of MODELES) {
      const b = blocs(S[m.id]);
      if (!b) { f.push(`supabase ${m.id} : blocs par langue introuvables`); continue; }
      for (const l of LANGUES_MODELES) f.push(...regles(`supabase ${m.id} ${l}`, b[l], { modele: m, langue: l }));
    }
    return f;
  };
  // F8 : les contrastes de la forme (jetons) — en clair seulement (11 déc.).
  const paires = [
    ['encre/carte', V.encre, V.carte, 4.5], ['gris/carte', V.gris, V.carte, 4.5], ['gris/plaque', V.gris, V.puits, 4.5], ['encre/plaque', V.encre, V.puits, 4.5],
    ['mot/plein', V.pleinMot, V.plein, 4.5], ['pied/page', V.gris, V.toile, 4.5], ['texte/carte', V.texte, V.carte, 4.5], ['à faire', V.encre, V.ambreFond, 4.5],
  ];
  const fautesC = paires.filter(([, a, b, s]) => C(a, b) < s).map(([n, a, b]) => `F8 ${n} ${C(a, b).toFixed(2)}:1 < 4,5`);

  let rouge = 0;
  const fautes = tout(mails, supa).concat(fautesC);
  for (const f of fautes) console.error('✗ ' + f);
  rouge += fautes.length;
  if (!fautes.length) console.log(`✓ ${Object.keys(mails).length} e-mails de VRM et ${MODELES.length} modèles Supabase (fr + en) : la forme commune v4 (une carte unie, le mot VRM, un plein d’encre), styles en ligne, 600 px, aucune ressource distante, < 100 Ko, clair seulement, variables Supabase, contrastes AA (${paires.map(([n, a, b]) => `${n} ${C(a, b).toFixed(1)}`).join(' · ')})`);

  if (process.argv.includes('--prouve')) {
    const muter = (fn) => { const M = Object.fromEntries(Object.entries(mails).map(([k, v]) => [k, fn(v, k)])); const S = Object.fromEntries(Object.entries(supa).map(([k, v]) => [k, fn(v, k)])); return tout(M, S).length; };
    const mutations = [
      ['F1 feuille commune changée', (h, k) => (k === 'bilan du mois' ? h.split('.vv-cadre{').join('.vv-x{') : h)],
      ['F12 bouton arrondi remis', (h, k) => (k === 'essai j1' ? h.replace('class="vv-plein" data-vv="plein" align="center" bgcolor="#16181D" style="border-radius:0px', 'class="vv-plein" data-vv="plein" align="center" bgcolor="#16181D" style="border-radius:14px') : h)],
      ['F12 carte arrondie remise', (h, k) => (k === 'magic_link' ? h.replace(`border:1px solid ${V.filet};text-align:left`, `border:1px solid ${V.filet};border-radius:16px;text-align:left`) : h)],
      ['F4 signe servi d’ailleurs', (h, k) => (k === 'ta semaine' ? h.split(MV.SIGNE.url).join('https://suivi.exemple.test/s.png') : h)],
      ['F1 titre en gris', (h, k) => (k === 'magic_link' ? h.replace(/(<h1[^>]*)color:#16181D/, '$1color:#6B6B73') : h)],
      ['F1 carte retirée', (h, k) => (k === 'ta semaine' ? h.split('data-vv="carte"').join('data-vv="x"') : h)],
      ['F1 mot VRM retiré', (h, k) => (k === 'essai j6' ? h.replace(/data-vv="logo"[^>]*>VRM</, 'data-vv="logo">') : h)],
      ['F4 image distante', (h, k) => (k === 'paiement échoué' ? h.replace('</h1>', '</h1><img src="https://exemple.test/p.png" alt="" style="display:block">') : h)],
      ['F4 lien http', (h, k) => (k === 'inscrit J+1' ? h.replace(/href="https:\/\//, 'href="http://') : h)],
      ['F2 deux pleins', (h, k) => (k === 'essai j1' ? h.replace(/(<td class="vv-plein" data-vv="plein"[\s\S]*?<\/td>)/, '$1$1') : h)],
      ['F3 feuille externe', (h, k) => (k === 'invite' ? h.replace('</head>', '<link rel="stylesheet" href="https://exemple.test/a.css"></head>') : h)],
      ['F3 style en ligne retiré', (h, k) => (k === 'e-mail d’essai' ? h.replace(/<p class="vv-gris" style="[^"]*"/, '<p class="vv-gris"') : h)],
      ['F4 image en base64', (h, k) => (k === 'preuve d’adresse' ? h.replace('</h1>', '</h1><div style="background:url(data:image/png;base64,AAAA)"></div>') : h)],
      ['F1 mot VRM sur la facture d’un vendeur', (h, k) => (k === 'facture Pro' ? h.replace('</h1>', '</h1><span data-vv="logo" style="color:#000">VRM</span>') : h)],
      ['F5 trop lourd', (h, k) => (k === 'recovery' ? h.replace('</body>', `<p style="margin:0">${'x'.repeat(110 * 1024)}</p></body>`) : h)],
      ['F6 variante sombre remise', (h, k) => (k === 'suppression faite' ? h.replace('</style>', '@media (prefers-color-scheme:dark){.vv-carte{background-color:#17171A!important}}</style>') : h)],
      ['F6 Outlook sombre remis', (h, k) => (k === 'magic_link' ? h.replace('</style>', '[data-ogsc] .vv-encre{color:#F5F5F7!important}</style>') : h)],
      ['F6 « light dark » remis', (h, k) => (k === 'essai j1' ? h.split('content="light only"').join('content="light dark"') : h)],
      ['F7 code retiré', (h, k) => (k === 'reauthentication' ? h.split('{{ .Token }}').join('') : h)],
      ['F7 variable inventée', (h, k) => (k === 'email_change' ? h.split('{{ .Email }}').join('{{ .Courriel }}') : h)],
      ['F10 toile retirée', (h, k) => (k === 'essai j1' ? h.split('data-vv="toile"').join('data-vv="x"') : h)],
      ['F10 pied remis dans la carte', (h, k) => (k === 'paiement échoué' ? h.split('</table></td></tr><tr><td class="vv-px vv-pied"').join('<tr><td class="vv-px vv-pied"') : h)],
      ['F11 chiffre en affiche redit', (h, k) => (k === 'bilan du mois' ? h.replace('</table></body>', '<p style="margin:0">' + ((h.match(/class="vv-heros[^"]*"[^>]*>([^<]+)</) || [])[1] || '') + '</p></table></body>') : h)],
      ['F11 chiffre en affiche absent', (h, k) => (k === 'ta semaine' ? h.split('class="vv-heros').join('class="vv-x') : h)],
      ['F9 plein violet', (h, k) => (k === 'essai j3' ? h.split(`bgcolor="${V.plein}"`).join('bgcolor="#7C3AED"') : h)],
    ];
    for (const [nom, fn] of mutations) {
      const n = muter(fn);
      if (n) console.log(`✓ prouvé : « ${nom} » est vu (${n})`);
      else { console.error(`✗ « ${nom} » passe inaperçu`); rouge++; }
    }
  }
  if (rouge) { console.error(`${rouge} faute(s).`); process.exit(1); }
  console.log('OK : tous les e-mails ont la forme commune (v4).');
})().catch((e) => { console.error('✗ ' + (e && e.stack || e)); process.exit(1); });
