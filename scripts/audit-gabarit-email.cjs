#!/usr/bin/env node
// scripts/audit-gabarit-email.cjs
// ════════════════════════════════════════════════════════════════════════════
// (11 déc., lot emails-da-vrm — Julien : « fais le mail qu'on va envoyer aux utilisateurs à chaque fois. Fais des mails
// dans la DA de VRM. ») UN gabarit pour TOUS les e-mails : il EXÉCUTE le gabarit (loi 10) et juge :
//   G1 l'INVENTAIRE : chaque envoi d'e-mail du code (`envoyerSmtp(…)`, et les `envoyer({…})` / `envoyerMail({…})`
//      injectés des modules qui envoient) porte le HTML du gabarit (`html`), ou n'est qu'un essai de connexion
//      (`seulementConnexion: true`) ; un NOUVEL envoi sans HTML rougit. La liste fichier:ligne est imprimée.
//   G2 chaque e-mail du catalogue (scripts/emails-catalogue.cjs : 40 e-mails de VRM, fabriqués par leurs vraies
//      fonctions) ET chaque modèle Supabase (docs/emails/supabase/*.html = supabase/templates/*.html) passe par la forme
//      commune : la feuille `styleVerre()` telle quelle, la page, la carte, la tête ;
//   G3 un texte brut existe pour chaque e-mail du code (multipart), il porte le titre ;
//   G4 au plus UN bouton plein ;
//   G5 aucune ressource distante : ni `<img`, ni `src=`, ni `url(` ; chaque lien est https (ou la variable Supabase) ;
//   G6 poids < 100 Ko (Gmail coupe à 102 Ko) ;
//   G7 ÉCHAPPEMENT : un titre, un paragraphe, une liste, des chiffres, un mot de bouton, un pied, un nom de boutique
//      HOSTILES ne posent jamais de balise ni d'attribut ; une URL `javascript:` ou `http:` n'est jamais posée.
//   G8 (18 déc., le kit de Julien) le NOIR du kit déclaré (`color-scheme: dark`, meta) et aucune variante claire ;
//   G9 le code d'un bloc, centré, insécable ; G10 le préentête (la ligne grise de la boîte) ne montre jamais un code ;
// `--prouve` : chaque règle rougit sur une mutation (G7 : le gabarit recopié avec un échappement retiré, EXÉCUTÉ).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');

// ── G1 l'inventaire (lecture du code) ───────────────────────────────────────
function fichiersApi(dossier = path.join(RACINE, 'api')) {
  const out = [];
  for (const e of fs.readdirSync(dossier, { withFileTypes: true })) {
    const p = path.join(dossier, e.name);
    if (e.isDirectory()) out.push(...fichiersApi(p)); else if (e.name.endsWith('.js')) out.push(p);
  }
  return out;
}
function inventaire(lire = (p) => fs.readFileSync(p, 'utf8')) {
  const envois = [];
  for (const p of fichiersApi()) {
    if (p.endsWith(path.join('_lib', 'smtp.js'))) continue;
    const src = lire(p);
    const envoie = /from '\.\/(?:_lib\/)?smtp\.js'/.test(src) || /envoyerMail/.test(src);
    if (!envoie) continue;
    const re = /\b(envoyerSmtp|envoyer|deps\.envoyerMail)\(\{/g;
    let m;
    while ((m = re.exec(src))) {
      const ligne = src.slice(0, m.index).split('\n').length;
      const avant = src.slice(src.lastIndexOf('\n', m.index) + 1, m.index);
      if (/^\s*\/\//.test(avant)) continue;
      // L'appel : jusqu'à la parenthèse qui le ferme (comptée), 2 000 caractères au plus.
      let prof = 0, i = m.index + m[0].length - 1, fin = Math.min(src.length, m.index + 2000);
      for (; i < fin; i++) { const c = src[i]; if (c === '(' || c === '{') prof++; else if (c === ')' || c === '}') { prof--; if (prof < 0) break; } }
      const appel = src.slice(m.index, i + 1);
      // `envoyer({ cat: …, title: … })` d'une notification n'est pas un e-mail.
      if (m[1] === 'envoyer' && !/\b(sujet|hote|a):/.test(appel) && !/\.\.\.m\b/.test(appel)) continue;
      const ok = /seulementConnexion: true/.test(appel) || /\bhtml\b/.test(appel) || /\.\.\.(m\b|mailBoiteEssai\()/.test(appel);
      envois.push({ ou: `${path.relative(RACINE, p)}:${ligne}`, ok, essai: /seulementConnexion: true/.test(appel) });
    }
  }
  return envois;
}

(async () => {
  const imp = (p) => import(pathToFileURL(p).href);
  const MV = await imp(path.join(RACINE, 'api/_lib/mail-verre.js'));
  const { catalogue } = require('./emails-catalogue.cjs');
  const { MODELES, blocsLangues, DOSSIER_DOCS, DOSSIER } = require('./modeles-email.cjs');
  const FEUILLE = MV.styleVerre();
  const vrm = await catalogue(RACINE, 'fr');
  const supa = MODELES.map((m) => ({ id: m.id, src: fs.readFileSync(path.join(DOSSIER_DOCS, `${m.id}.html`), 'utf8') }));

  function juger({ envois, mails, modeles, gab }) {
    const f = [];
    const exige = (ok, quoi) => { if (!ok) f.push(quoi); };
    // G1
    exige(envois.length >= 10, `G1 inventaire : ${envois.length} envoi(s) trouvé(s) seulement (lecture du code ratée ?)`);
    for (const e of envois) exige(e.ok, `G1 ${e.ou} : un e-mail part sans le HTML du gabarit`);
    // G2–G6 sur chaque e-mail
    const tous = [...mails.map((m) => ({ nom: m.id, html: m.html, texte: m.texte, marque: !!m.marque })),
      ...modeles.flatMap((m) => { const b = blocsLangues(m.src); return b ? Object.entries(b).map(([l, html]) => ({ nom: `supabase ${m.id} ${l}`, html, texte: null })) : [{ nom: `supabase ${m.id}`, html: '', texte: null }]; })];
    for (const m of tous) {
      // (11 déc. nuit) LA seule image permise : le signe de VRM (balise exacte, hébergée sur vrm.center) ; toute autre rougit.
      const h = MV.sansSigne(m.html);
      // (31 déc.) La facture et l'avoir d'un vendeur (`marque`) ont LEUR forme, approuvée par Julien le 30 déc. : la carte en cases
      // (src/facturePro/emailCarte.js, règles G d'audit-emails-verre) — le noir avec le mot VRM et le montant, la boutique, le pied.
      if (m.marque) exige(['heros', 'logo', 'montant', 'boutique', 'pied'].every((x) => h.includes(`data-carte="${x}"`)), `G2 ${m.nom} : ne passe pas par la forme de la facture (emailCarte.js)`);
      else exige(h.includes(FEUILLE) && h.includes('data-vv="toile"') && h.includes('data-vv="carte"') && h.includes('data-vv="marque"') && h.includes('data-vv="titre"'), `G2 ${m.nom} : ne passe pas par la forme commune`);
      if (m.texte !== null) {
        const titre = ((/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(h) || [])[1] || '').replace(/<[^>]+>/g, '').replace(/‑/g, '-').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
        exige(typeof m.texte === 'string' && m.texte.trim().length > 20 && (m.marque || m.texte.includes(titre.trim())), `G3 ${m.nom} : texte brut absent ou sans le titre`);
      }
      exige((h.match(/data-vv="plein"/g) || []).length <= 1, `G4 ${m.nom} : plus d’un bouton plein`);
      exige(!/<img\b|\bsrc=|url\(/i.test(h), `G5 ${m.nom} : ressource chargée (${(h.match(/<img\b[^>]*>|\bsrc="[^"]*"|url\([^)]*\)/i) || [''])[0].slice(0, 60)})`);
      const hrefs = [...h.matchAll(/href="([^"]*)"/g)].map((x) => x[1]);
      // (7 déc., fix-mails-cycle) « Ton adresse a changé » : le bouton ÉCRIT à VRM (mailto, src/contact.js) — là seulement.
      exige(hrefs.every((x) => /^https:\/\//.test(x) || x === '{{ .ConfirmationURL }}' || (/^supabase email_changed /.test(m.nom) && /^mailto:[^\s"<>@?]+@[^\s"<>?]+\?subject=/.test(x))), `G5 ${m.nom} : lien pas https (${hrefs.filter((x) => !/^https:\/\//.test(x)).join(' ')})`);
      exige(Buffer.byteLength(h) < 100 * 1024, `G6 ${m.nom} : ${Math.round(Buffer.byteLength(h) / 1024)} Ko`);
      // G8 (18 déc., le kit de Julien — remplace « Mail que en blanc » du 11 déc.) le NOIR du kit, déclaré (meta + feuille),
      // et aucune variante claire (ni media query, ni « light », ni règle Outlook `[data-ogsc]`/`[data-ogsb]`).
      // (31 déc.) La carte de la facture (approuvée) se lit en clair ET en sombre : les deux déclarés, sa variante sombre présente.
      if (m.marque) exige(h.includes('<meta name="color-scheme" content="light dark">') && /:root\{color-scheme:light dark;/.test(h) && /@media \(prefers-color-scheme:dark\)\{\s*\.k-page\{background:#000000!important\}/.test(h), `G8 ${m.nom} : la carte de la facture ne déclare pas ses deux apparences`);
      else exige(!/prefers-color-scheme|data-ogs[cb]|color-scheme"\s+content="[^"]*light|color-scheme:[^;}"]*light/i.test(h)
        && h.includes('<meta name="color-scheme" content="dark">') && h.includes('<meta name="supported-color-schemes" content="dark">') && h.includes(':root{color-scheme:dark;') && h.includes(`bgcolor="${MV.VERRE.toile}"`), `G8 ${m.nom} : le noir du kit n’est pas déclaré, ou une variante claire est revenue`);
      // G10 (le kit : « L’aperçu de boîte ne doit jamais exposer un code ») : ni la variable du code, ni 4 chiffres de suite.
      const apercu = (/<div style="display:none;max-height:0[^>]*>([\s\S]*?)<\/div>/.exec(h) || [])[1] || '';
      exige(apercu && !/\.Token|\d{4}/.test(apercu.replace(/&#\d+;/g, '')), `G10 ${m.nom} : le préentête montre un code (« ${apercu.slice(0, 50)} »)`);
      // G9 (11 déc., « améliore pour le code ») le code d'UN bloc dans le texte copiable (aucun espace, aucun morceau), CENTRÉ.
      if (h.includes('data-vv="code"')) {
        const ch = (/<td align="center"[^>]*data-vv="chiffres"[^>]*style="([^"]*)"[^>]*>([^<]*)<\/td>/.exec(h) || []);
        exige(ch[2] === '{{ .Token }}' && /white-space:nowrap/.test(ch[1] || '') && /user-select:all/.test(ch[1] || ''), `G9 ${m.nom} : le code n'est pas d'un bloc, centré, insécable (« ${ch[2]} »)`);
      }
    }
    // G7 l'échappement, EXÉCUTÉ
    const X = '<img src=x onerror=alert(1)>"\'&<script>alert(2)</script>';
    const r = gab.gabaritMail({ titre: `Titre ${X}`, preentete: `Avant ${X}`, paras: [`Un ${X}`, `Deux ${X}`], liste: [`Liste ${X}`], chiffres: [[`Lib ${X}`, `12,00 € ${X}`, `note ${X}`], [`Autre ${X}`, `3 ${X}`]], suite: [`Suite ${X}`], apres: `Après ${X}`,
      bouton: { mot: `Mot ${X}`, url: 'https://vrm.center/?a="><script>alert(3)</script>' }, pied: { texte: `Pied ${X}`, lien: 'https://vrm.center/x"onmouseover="alert(4)', motLien: `lien ${X}` }, titreEcran: `Écran ${X}` });
    const rm = gab.gabaritMail({ titre: 'Facture', paras: ['x'], marque: { nom: `Boutique ${X}` } });
    for (const [nom, html] of [['e-mail', r.html], ['facture (nom de boutique)', rm.html]]) {
      const sansFeuille = MV.sansSigne(html).replace(FEUILLE, '');
      exige(!/<script|<img|<[^>]*\son(?:error|mouseover)=/i.test(sansFeuille), `G7 ${nom} : une valeur hostile a posé une balise ou un attribut`);
      exige(/&lt;img src=x onerror=alert\(1\)&gt;&quot;&#39;&amp;&lt;script&gt;/.test(html), `G7 ${nom} : la valeur n’est pas écrite échappée (elle doit se LIRE telle quelle)`);
    }
    const rj = gab.gabaritMail({ titre: 'T', paras: ['p'], bouton: { mot: 'Ouvrir', url: 'javascript:alert(1)' }, pied: { texte: 'p', lien: 'http://exemple.test/' } });
    exige(!/javascript:|http:\/\/exemple/i.test(rj.html + rj.texte), 'G7 une URL javascript: ou http: a été posée');
    return f;
  }

  const gab = await imp(path.join(RACINE, 'api/_lib/mail-gabarit.js'));
  const envois = inventaire();
  let rouge = 0;
  const fautes = juger({ envois, mails: vrm, modeles: supa, gab });
  for (const x of fautes) console.error('✗ ' + x);
  rouge += fautes.length;
  // Les deux copies des modèles Supabase sont identiques.
  for (const m of MODELES) {
    const a = fs.readFileSync(path.join(DOSSIER, `${m.id}.html`), 'utf8'), b = fs.readFileSync(path.join(DOSSIER_DOCS, `${m.id}.html`), 'utf8');
    if (a !== b) { console.error(`✗ ${m.id} : supabase/templates et docs/emails/supabase diffèrent (node scripts/modeles-email.cjs --ecrire)`); rouge++; }
  }
  if (!fautes.length) {
    console.log('✓ G1 inventaire — chaque envoi porte le HTML du gabarit :');
    for (const e of envois) console.log(`    ${e.ou}${e.essai ? ' (essai de connexion, aucun message)' : ''}`);
    console.log(`✓ G2–G6 ${vrm.length} e-mails de VRM et ${MODELES.length} modèles Supabase × 5 langues : forme commune (le kit), texte brut, un bouton au plus, aucune ressource distante, liens https, < 100 Ko ; G8 le noir du kit ; G9 code d’un bloc, centré ; G10 aucun code dans le préentête`);
    console.log('✓ G7 échappement : titre, phrases, liste, chiffres, bouton, pied, nom de boutique hostiles écrits tels quels, jamais interprétés');
  }

  if (process.argv.includes('--prouve')) {
    const muter = async (nom, args) => {
      const n = juger({ envois, mails: vrm, modeles: supa, gab, ...args }).length;
      if (n) console.log(`✓ prouvé : « ${nom} » est vu (${n})`); else { console.error(`✗ « ${nom} » passe inaperçu`); rouge++; }
    };
    // G1 : l'alerte de la sonde repart sans HTML (le code d'avant ce lot).
    await muter('G1 un envoi sans HTML', { envois: inventaire((p) => { const s = fs.readFileSync(p, 'utf8'); return p.endsWith('ship-reminders.js') ? s.replace("nomDe: 'VRM', a: adr.email, sujet, texte, html });", "nomDe: 'VRM', a: adr.email, sujet, texte });") : s; }) });
    await muter('G2 un e-mail hors de la forme', { mails: vrm.map((m) => (m.id === 'sonde' ? { ...m, html: `<html><body><p>${m.texte}</p></body></html>` } : m)) });
    await muter('G3 texte brut vide', { mails: vrm.map((m) => (m.id === 'appareil' ? { ...m, texte: '' } : m)) });
    await muter('G4 deux boutons', { mails: vrm.map((m) => (m.id === 'essai-j1' ? { ...m, html: m.html.replace(/(<td data-vv="plein"[\s\S]*?<\/td>)/, '$1$1') } : m)) });
    await muter('G5 image distante', { modeles: supa.map((m) => (m.id === 'recovery' ? { ...m, src: m.src.replace('</h1>', '</h1><img src="https://suivi.exemple.test/o.gif">') } : m)) });
    await muter('G8 variante claire remise', { mails: vrm.map((m) => (m.id === 'bilan' ? { ...m, html: m.html.replace('</head>', '<style>@media (prefers-color-scheme:light){.vv-px{background-color:#FFFFFF!important}}</style></head>') } : m)) });
    await muter('G8 « light dark » remis', { modeles: supa.map((m) => (m.id === 'invite' ? { ...m, src: m.src.split('content="dark"').join('content="light dark"') } : m)) });
    await muter('G2 facture hors de sa forme', { mails: vrm.map((m) => (m.id === 'facture' ? { ...m, html: m.html.split('data-carte="heros"').join('data-x="heros"') } : m)) });
    await muter('G8 facture sans son sombre', { mails: vrm.map((m) => (m.id === 'avoir' ? { ...m, html: m.html.split('prefers-color-scheme:dark').join('prefers-color-scheme:x') } : m)) });
    await muter('G5 logo de la facture remis en image', { mails: vrm.map((m) => (m.id === 'facture' ? { ...m, html: m.html.replace(/<div data-carte="logo"[^>]*>VRM<\/div>/, '<img data-carte="logo" src="https://vrm.center/logo-vrm-mail.png" alt="VRM">') } : m)) });
    await muter('G8 page redevenue blanche', { mails: vrm.map((m) => (m.id === 'appareil' ? { ...m, html: m.html.split(`bgcolor="${MV.VERRE.toile}"`).join('bgcolor="#F4F4F6"') } : m)) });
    await muter('G10 code dans le préentête', { modeles: supa.map((m) => (m.id === 'magic_link' ? { ...m, src: m.src.replace(/(<div style="display:none;max-height:0[^>]*>)/g, '$1Votre code : {{ .Token }} ') } : m)) });
    await muter('G9 code coupé en deux (espace)', { modeles: supa.map((m) => (m.id === 'magic_link' ? { ...m, src: m.src.split('>{{ .Token }}</td>').join('>{{ slice .Token 0 3 }} {{ slice .Token 3 }}</td>') } : m)) });
    await muter('G9 code collé à gauche', { modeles: supa.map((m) => (m.id === 'reauthentication' ? { ...m, src: m.src.split('<td align="center" bgcolor="#171719" data-vv="chiffres"').join('<td align="left" bgcolor="#171719" data-vv="chiffres"') } : m)) });
    await muter('G5 logo en image (pisteur)', { mails: vrm.map((m) => (m.id === 'ta-semaine' ? { ...m, html: m.html.replace('>VRM.center</p>', '><img src="https://suivi.exemple.test/vrm.png" alt="VRM"></p>') } : m)) });
    await muter('G6 trop lourd', { mails: vrm.map((m) => (m.id === 'bilan' ? { ...m, html: m.html.replace('</body>', `<p style="margin:0">${'x'.repeat(110 * 1024)}</p></body>`) } : m)) });
    // G7 : le gabarit RECOPIÉ avec un échappement retiré, puis exécuté.
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-gabarit-'));
    try {
      for (const f of ['mail-gabarit.js', 'mail-verre.js', 'mail-textes.js', 'mail-textes-cycle.js', 'mail-textes-gabarit.js']) fs.copyFileSync(path.join(RACINE, 'api/_lib', f), path.join(t, f));
      const g = fs.readFileSync(path.join(t, 'mail-gabarit.js'), 'utf8');
      const sansEchap = g.replace('const para = (t) => echapperHtml(insecables(t)).replace(', 'const para = (t) => insecables(t).replace(');
      if (sansEchap === g) { console.error('✗ G7 mutation : texte introuvable'); rouge++; }
      fs.writeFileSync(path.join(t, 'mail-gabarit.js'), sansEchap);
      await muter('G7 paragraphes non échappés', { gab: await imp(path.join(t, 'mail-gabarit.js')) });
      fs.writeFileSync(path.join(t, 'mail-gabarit-2.js'), g.replace("export const urlSure = (u) => (/^https:\\/\\/[^\\s\"'<>]+$/i.test(String(u || '').trim()) ? String(u).trim() : '');", "export const urlSure = (u) => String(u || '');"));
      const g2 = await imp(path.join(t, 'mail-gabarit-2.js'));
      if (g2.urlSure('javascript:x') === '') { console.error('✗ G7 mutation (URL) : texte introuvable'); rouge++; } else await muter('G7 URL javascript: acceptée', { gab: g2 });
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  if (rouge) { console.error(`${rouge} faute(s).`); process.exit(1); }
  console.log('OK : un seul gabarit pour tous les e-mails de VRM.');
})().catch((e) => { console.error('✗ ' + (e && e.stack || e)); process.exit(1); });
