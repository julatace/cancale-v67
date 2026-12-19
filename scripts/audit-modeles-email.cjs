#!/usr/bin/env node
// Audit des modèles d'e-mails de compte (8 nov.).
//  1. supabase/templates/* sont ceux que fabrique scripts/modeles-email.cjs ;
//  2. chaque modèle : FR par défaut, EN / ES / IT / DE seulement si .Data.langue la vaut
//     (17 nov. : les cinq langues de l'app ; avant, fr et en seulement),
//     bon lien (récupération = /recuperation.html#token_hash…&type=recovery,
//     les autres = {{ .ConfirmationURL }}, réauthentification = {{ .Token }}),
//     (15 nov.) la forme commune « Verre dépoli » (api/_lib/mail-verre.js), plein d’encre 48 px,
//     largeur 600, logo hébergé, < 100 Ko, aucune feuille externe, pas de violet,
//     lien en clair de secours, pied « Tu reçois cet e-mail parce que… » ;
//  3. si `go` est là : rendu par le VRAI moteur de modèles de Go (html/template
//     et text/template), pour fr / en / langue absente / données absentes.
//  --prouve : chaque règle doit rougir sur un modèle abîmé exprès.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { MODELES, fichiers, DOSSIER, LIEN_RECUPERATION, LIEN_SECURITE, LANGUES, blocsLangues, SECOURS } = require('./modeles-email.cjs');
// (15 nov., « Verre dépoli ») la forme commune de TOUS les e-mails : chaque modèle doit la porter telle quelle.
const { VERRE, styleVerre, sansSigne, SIGNE_IMG } = require('../api/_lib/mail-verre.js');

const RACINE = path.join(__dirname, '..');

function regles(id, src) {
  const m = MODELES.find((x) => x.id === id);
  const fautes = [];
  const exige = (ok, quoi) => { if (!ok) fautes.push(`${id} : ${quoi}`); };
  exige(src.startsWith('{{- $l := printf "%v" .Data.langue -}}'), 'la langue n’est pas lue en tête (.Data.langue)');
  // (17 nov.) Un document entier par langue : `{{ if eq $l "en" }}` … `{{ else if eq $l "de" }}` … `{{ else }}` <fr> `{{ end }}`.
  // (11 déc.) Un mot composé du titre (« e-mail ») porte un trait d'union insécable (api/_lib/mail-verre.js teteVerre).
  const B0 = blocsLangues(src);
  const B = B0 && Object.fromEntries(Object.entries(B0).map(([k, v]) => [k, v.replace(/\u2011/g, '-')]));
  exige(!!B, 'pas de bloc par langue (en, es, it, de, fr)');
  if (!B) return fautes;
  for (const l of LANGUES) {
    exige(B[l].includes(m[l].titre), `${l} : titre absent ou inversé`);
    exige(LANGUES.every((x) => x === l || m[x].titre === m[l].titre || !B[l].includes(`>${m[x].titre}<`)), `${l} : langues mélangées`);
  }
  for (const [nom, bloc] of LANGUES.map((l) => [l, B[l]])) {
    const apercu = (bloc.match(/<div style="display:none;max-height:0[^>]*>([^<]*)/) || [])[1] || '';
    if (m.code) {
      // LA PLAQUE DU CODE (le kit, 18 déc.) : graphite, centrée, le code d'UN bloc (`{{ .Token }}` seul : un appui long copie
      // « 123456 »), en grand (37 px), gras, jamais coupé, sélectionnable d'un geste ; la durée dessous, en petit.
      const plaque = (bloc.split('data-vv="code"')[1] || '').split('</table>')[0];
      const chiffres = (plaque.match(/<td align="center"[^>]*data-vv="chiffres"[^>]*style="([^"]*)"[^>]*>([\s\S]*?)<\/td>/) || []);
      const st = chiffres[1] || '';
      exige(chiffres[2] === '{{ .Token }}', `${nom} : K1 le code n'est pas d'UN bloc (« ${chiffres[2]} ») — aucun espace ni morceau dans le texte copiable`);
      exige(new RegExp(`bgcolor="${VERRE.graphite}" data-vv="chiffres"`).test(plaque) && new RegExp(`border-radius:${VERRE.rayonCode}px`).test(st), `${nom} : K2 le code n'est pas sur la plaque graphite du kit`);
      exige(/font-size:37px/.test(st) && /font-weight:bold/.test(st) && /white-space:nowrap/.test(st) && /letter-spacing:\d+px/.test(st) && /user-select:all/.test(st), `${nom} : K3 le code n'est pas en grand, gras, insécable, sélectionnable d'un geste`);
      exige(bloc.replace(/\u00A0/g, ' ').includes(m[nom].validite), `${nom} : K4 la durée (« ${m[nom].validite} ») absente`);
      // K5 (le kit : « L’aperçu de boîte ne doit jamais exposer un code ») — remplace « le code tôt dans le préentête » (11 déc.).
      exige(apercu.startsWith(m[nom].apercu) && !/Token|\d{4}/.test(apercu.replace(/&#\d+;/g, '')), `${nom} : K5 le préentête montre le code, ou n'est pas celui du kit (« ${apercu.slice(0, 40)} »)`);
      exige(!m.lien || bloc.indexOf('data-vv="code"') < bloc.indexOf('data-vv="plein"'), `${nom} : K6 le code doit venir AVANT le bouton`);
    } else exige(apercu.startsWith(m[nom].apercu), `${nom} : le préentête n'est pas celui du kit`);
    const vol = m.id === 'email_changed';
    if (m.lien || vol) {
      // Deux liens : le bouton VML d'Outlook et le bouton HTML (la pilule blanche du kit) ; aucun lien brut de secours.
      const hrefs = [...bloc.matchAll(/href="([^"]+)"/g)].map((x) => x[1]);
      const lienAttendu = m.id === 'recovery' ? `${m.lien}&amp;l=${nom}` : vol ? (/href="(mailto:[^"]+)"/.exec(bloc) || [])[1] : m.lien;
      exige(hrefs.length === 2 && hrefs.every((h) => h === lienAttendu), `${nom} : le bouton (VML + HTML) doit pointer sur ${lienAttendu}`);
      exige(new RegExp(`data-vv="plein" bgcolor="${VERRE.plein}"[^>]*border-radius:${VERRE.rayonBouton}px`).test(bloc) && (bloc.match(/data-vv="plein"/g) || []).length === 1 && new RegExp(`color:${VERRE.pleinMot}`).test(bloc), `${nom} : LA pilule blanche du kit (un bouton) absente`);
      exige(/<v:roundrect\b[^>]*href="/.test(bloc), `${nom} : le bouton à toute épreuve d’Outlook (VML) absent`);
      exige(!bloc.includes(SECOURS[nom]), `${nom} : une URL brute de secours est revenue`);
    } else exige(!bloc.includes('data-vv="plein"') && !/href=/.test(bloc), `${nom} : une alerte de sécurité du kit n'a AUCUN bouton ni lien (« ouvrez VRM.center depuis votre navigateur habituel »)`);
    for (const [lib, v] of m[nom].lignes) exige(bloc.includes(`>${lib}</td>`) && bloc.includes(`>${v}</td>`), `${nom} : la rangée « ${lib} · ${v} » absente`);
    exige(/data-vv="pied"[^>]*>VRM\.center<\/p>/.test(bloc), `${nom} : pied « VRM.center » absent`);
    exige(new RegExp(`max-width:${VERRE.largeur}px`).test(bloc) && new RegExp(`<!--\\[if mso\\]><table role="presentation" width="${VERRE.largeur}"`).test(bloc), `${nom} : largeur ${VERRE.largeur} absente`);
    exige(bloc.includes(styleVerre()), `${nom} : la feuille commune (styleVerre) n’y est pas telle quelle`);
    // LA FORME DU KIT : le noir, la colonne, « VRM.center », le titre, la phrase, le pied ; aucune image (rien à bloquer).
    exige(new RegExp(`data-vv="toile"[^>]*bgcolor="${VERRE.toile}"`).test(bloc) && /<meta name="color-scheme" content="dark">/.test(bloc) && /data-vv="marque"[^>]*>VRM\.center<\/p>/.test(bloc) && ['carte', 'titre', 'phrase', 'pied'].every((x) => bloc.includes(`data-vv="${x}"`)), `${nom} : la forme du kit (noir, « VRM.center », titre, phrase, pied) manque`);
    exige(!/<img\b|\bsrc=|url\(/i.test(sansSigne(bloc)) && (!m.code || bloc.includes('data-vv="code"')), `${nom} : aucune image ; le code sur sa plaque`);
    exige(!bloc.includes('data-vv="chapitre"'), `${nom} : un e-mail de compte ou de sécurité n’a aucun chapitre`);
    // La phrase sous le titre : celle du kit, UNE phrase (deux au plus) — 32 mots au plus (36 hors français).
    const phrase = ((/data-vv="phrase"[^>]*>([\s\S]*?)<\/p>/.exec(bloc) || [])[1] || '').replace(/<[^>]+>/g, ' ').replace(/\{\{[^}]*\}\}/g, 'X');
    const nMots = phrase.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    exige(nMots >= 3 && nMots <= (nom === 'fr' ? 32 : 36), `${nom} : la phrase sous le titre fait ${nMots} mots (32 au plus)`);
    exige(new RegExp(`<html lang="${nom}"`).test(bloc), `${nom} : lang du document`);
  }
  if (id === 'recovery') exige(m.lien === LIEN_RECUPERATION && src.includes('https://vrm.center/recuperation.html#token_hash={{ .TokenHash }}&amp;type=recovery'), 'le lien de récupération n’a plus la forme qui marche');
  // « Adresse modifiée » : la victime n'a plus le compte — le bouton ÉCRIT à l'assistance (mailto de src/contact.js) avec
  // l'ancienne et la nouvelle adresse.
  else if (id === 'email_changed') exige(/href="mailto:[^"@]+@[^"?]+\?subject=[^"]+&amp;body=\{\{ \.OldEmail \}\}[^"]*\{\{ \.Email \}\}"/.test(src) && !src.includes(LIEN_SECURITE) && !/ConfirmationURL|TokenHash|\.Token\b/.test(src), 'adresse changée : le bouton doit écrire à l’assistance (mailto, ancienne et nouvelle adresse)');
  else if (m.securite) exige(!m.lien && !/ConfirmationURL|TokenHash|\.Token\b|href=/.test(src), 'alerte de sécurité : aucun lien ni jeton (le kit)');
  else if (m.lien) exige(src.includes('{{ .ConfirmationURL }}') && !src.includes('TokenHash'), 'le lien n’est pas {{ .ConfirmationURL }}');
  if (id === 'magic_link') exige(!!(m.code && m.lien), 'le lien de connexion doit porter le code {{ .Token }} ET le bouton (extension 5.330)');
  if (id === 'confirmation') exige(!!(m.code && m.lien), 'la confirmation d’inscription doit porter le code {{ .Token }} ET le bouton (extension 5.460, écran de connexion)');
  exige(!/<link\b|@import|<script\b/i.test(src), 'feuille ou script externe');
  exige(!/#(?:7c3aed|8b5cf6|6d28d9|a855f7|9333ea|5b21b6)/i.test(src) && !/violet|purple/i.test(src), 'violet (refusé)');
  exige(Buffer.byteLength(src) < 100 * 1024, `poids ${Math.round(Buffer.byteLength(src) / 1024)} Ko (≥ 100 Ko)`);
  return fautes;
}

function audit(sources) {
  const fautes = [];
  for (const m of MODELES) fautes.push(...regles(m.id, sources[m.id]));
  return fautes;
}

const lireSources = (dossier) => Object.fromEntries(MODELES.map((m) => [m.id, fs.readFileSync(path.join(dossier, `${m.id}.html`), 'utf8')]));

let rouge = 0;
// 1. fabriqués par le générateur
for (const [p, c] of Object.entries(fichiers())) {
  if (!fs.existsSync(p) || fs.readFileSync(p, 'utf8') !== c) { console.error('✗ à refabriquer : ' + path.relative(RACINE, p)); rouge++; }
}
// 2. règles
const sources = lireSources(DOSSIER);
const fautes = audit(sources);
for (const f of fautes) console.error('✗ ' + f);
rouge += fautes.length;
if (!fautes.length) console.log(`✓ ${MODELES.length} modèles : FR par défaut, EN/ES/IT/DE si la langue la vaut, bons liens, la forme du kit (noir, « VRM.center », code sur plaque graphite, pilule blanche, rangées), préentête du kit sans code, 500 px, < 100 Ko, pas de violet`);

// 3. le vrai moteur de Go
let go = null;
try { go = execFileSync('go', ['version'], { encoding: 'utf8' }).trim(); } catch (_) { go = null; }
if (go) {
  const sortie = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-modeles-'));
  try {
    execFileSync('go', ['run', path.join(__dirname, 'outils', 'modeles-email-rendu.go'), DOSSIER, sortie], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    const sujets = JSON.parse(fs.readFileSync(path.join(sortie, 'sujets-rendus.json'), 'utf8'));
    // (1er déc.) Un titre qui porte une variable de Supabase se juge rendu (les données du banc Go).
    const rendT = (t) => String(t).split('{{ .Provider }}').join('discord');
    for (const m of MODELES) {
      const lire = (c) => fs.readFileSync(path.join(sortie, `${m.id}.${c}.html`), 'utf8').replace(/\u2011/g, '-');
      const fr = lire('fr'), en = lire('en');
      const autres = ['en', 'es', 'it', 'de'].every((l) => { const h = lire(l); return h.includes(`lang="${l}"`) && !/\{\{|\}\}/.test(h) && sujets[m.id][l] === m.sujet[l]; });
      const ok = autres && fr.includes('lang="fr"') && en.includes('lang="en"') && fr.includes(rendT(m.fr.titre)) && !fr.includes(rendT(m.en.titre))
        && ['sans-langue', 'sans-donnees', 'sans-cle'].every((c) => lire(c) === fr)
        && !/\{\{|\}\}/.test(fr + en)
        && (!m.code || [fr, en].every((h) => /data-vv="chiffres"[^>]*>482913<\/td>/.test(h) && !/display:none;max-height:0[^>]*>[^<]*482913/.test(h)))   // le code d'UN bloc, JAMAIS dans le préentête (le kit)
        && (m.id === 'email_changed' ? fr.includes('mailto:') : !m.lien ? !fr.includes('href=') : m.id === 'recovery' ? fr.includes('recuperation.html#token_hash=0123456789abcdef') : fr.includes('lgonxzrzjcqthjtbdpzo.supabase.co/auth/v1/verify'))
        && sujets[m.id].fr === m.sujet.fr && sujets[m.id].en === m.sujet.en && sujets[m.id]['sans-cle'] === m.sujet.fr;
      if (!ok) { console.error(`✗ ${m.id} : le rendu Go ne donne pas FR par défaut / EN si "en" / sujet par langue`); rouge++; }
    }
    if (!rouge) console.log(`✓ rendu par ${go} (html/template et text/template) : fr, en, es, it, de, langue absente, données absentes ; sujets par langue`);
  } catch (e) { console.error('✗ rendu Go en erreur : ' + String(e.stderr || e.message).trim()); rouge++; }
  finally { fs.rmSync(sortie, { recursive: true, force: true }); }
} else console.log('· go absent de ce conteneur : rendu Go non joué (les règles 1-2 restent jugées)');

// --prouve : chaque mutation doit être vue.
if (process.argv.includes('--prouve')) {
  const mutations = [
    ['récupération vers l’ancienne forme', (s) => ({ ...s, recovery: s.recovery.split(LIEN_RECUPERATION).join('{{ .ConfirmationURL }}') })],
    ['anglais par défaut', (s) => ({ ...s, confirmation: s.confirmation.replace('{{ if eq $l "en" }}', '{{ if ne $l "en" }}') })],
    ['allemand retiré (repli français)', (s) => ({ ...s, invite: s.invite.replace(/\n\{\{ else if eq \$l "de" \}\}\n[\s\S]*?(?=\n\{\{ else \}\}\n)/, '') })],
    ['bouton VML d’Outlook retiré', (s) => ({ ...s, recovery: s.recovery.replace(/<!--\[if mso\]><v:roundrect[\s\S]*?<!\[endif\]-->/g, '') })],
    ['bouton violet', (s) => ({ ...s, magic_link: s.magic_link.split(`data-vv="plein" bgcolor="${VERRE.plein}"`).join('data-vv="plein" bgcolor="#7C3AED"') })],
    ['bouton redevenu carré', (s) => ({ ...s, invite: s.invite.split(`border-radius:${VERRE.rayonBouton}px`).join('border-radius:0px') })],
    ['forme commune retirée (carte)', (s) => ({ ...s, recovery: s.recovery.split('data-vv="carte"').join('data-x="carte"') })],
    ['feuille commune changée', (s) => ({ ...s, invite: s.invite.split(':root{color-scheme:dark;').join(':root{color-scheme:light;') })],
    ['feuille externe', (s) => ({ ...s, invite: s.invite.replace('</head>', '<link rel="stylesheet" href="https://exemple.test/a.css"></head>') })],
    ['code absent', (s) => ({ ...s, reauthentication: s.reauthentication.split('{{ .Token }}').join('') })],
    ['code de connexion absent', (s) => ({ ...s, magic_link: s.magic_link.split('{{ .Token }}').join('') })],
    ['code d’inscription absent', (s) => ({ ...s, confirmation: s.confirmation.split('{{ .Token }}').join('') })],
    ['pied retiré', (s) => ({ ...s, email_change: s.email_change.split('data-vv="pied"').join('data-x="pied"') })],
    ['sécurité : bouton remis vers un lien à jeton', (s) => ({ ...s, identity_linked: s.identity_linked.replace('</h1>', '</h1><a href="{{ .ConfirmationURL }}" style="color:#fff">x</a>') })],
    ['page redevenue blanche', (s) => ({ ...s, password_changed: s.password_changed.split(`bgcolor="${VERRE.toile}"`).join('bgcolor="#F4F4F6"') })],
    ['URL brute de secours revenue', (s) => ({ ...s, invite: s.invite.replace('</body>', `<p style="margin:0">${SECOURS.en}</p></body>`) })],
    ['chapitre marketing dans une notification de sécurité', (s) => ({ ...s, password_changed: s.password_changed.split('<p data-vv="pied"').join('<p data-vv="chapitre" style="margin:0">x</p><p data-vv="pied"') })],
    ['logo image remis', (s) => ({ ...s, email_change: s.email_change.replace('</h1>', '</h1><img src="https://vrm.center/mails/vrm-logo-plaque.png" alt="VRM">') })],
    ['mot VRM.center retiré', (s) => ({ ...s, recovery: s.recovery.split('data-vv="marque"').join('data-x="marque"') })],
    ['K1 code remis en deux morceaux', (s) => ({ ...s, magic_link: s.magic_link.split('{{ .Token }}</td>').join('{{ slice .Token 0 3 }} {{ slice .Token 3 }}</td>') })],
    ['K2 code hors de sa plaque', (s) => ({ ...s, confirmation: s.confirmation.split(`bgcolor="${VERRE.graphite}" data-vv="chiffres"`).join('bgcolor="#0d0d0f" data-vv="chiffres"') })],
    ['K3 code coupable sur deux lignes', (s) => ({ ...s, reauthentication: s.reauthentication.split('white-space:nowrap;').join('') })],
    ['K4 durée retirée', (s) => ({ ...s, magic_link: s.magic_link.split('Expires in 60 min.').join('') })],
    ['K5 code remis dans le préentête', (s) => ({ ...s, confirmation: s.confirmation.split('Un message au sujet de votre espace VRM.center.').join('Un message au sujet de votre espace VRM.center. Votre code : {{ .Token }}') })],
    ['phrase bavarde', (s) => ({ ...s, magic_link: s.magic_link.replace('Saisissez ce code uniquement dans VRM.center.', 'Saisissez ce code uniquement dans VRM.center, là où on vous le demande, dans l’extension ou dans l’app, sur le téléphone ou sur l’ordinateur, une seule fois, rapidement, sans le donner, sans le copier ailleurs, sans le dire.') })],
    ['rangée italienne retirée', (s) => ({ ...s, invite: s.invite.replace('>Indirizzo</td>', '></td>') })],
  ];
  for (const [nom, f] of mutations) {
    const n = audit(f(sources)).length;
    if (n) console.log(`✓ prouvé : « ${nom} » est vu (${n} faute${n > 1 ? 's' : ''})`);
    else { console.error(`✗ « ${nom} » passe inaperçu`); rouge++; }
  }
}
if (rouge) { console.error(`${rouge} faute(s).`); process.exit(1); }
console.log('OK : modèles d’e-mails de compte.');
