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
const { VERRE, styleVerre } = require('../api/_lib/mail-verre.js');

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
    if (m.code) exige(bloc.includes('{{ .Token }}') && /data-vv="code"[\s\S]{0,500}font-size:[34][0-9]px[^>]*user-select:all/.test(bloc), `${nom} : le code {{ .Token }} manque (en GRAND, copiable)`);
    if (m.lien) {
      // (17 nov.) Trois liens : le bouton VML d'Outlook, le bouton HTML, le lien de secours.
      // (1er déc., v4) Deux liens : le bouton VML d'Outlook et le bouton HTML — plus de lien brut de secours.
      const hrefs = [...bloc.matchAll(/href="([^"]+)"/g)].map((x) => x[1]).filter((h) => h !== 'https://vrm.center');
      // (7 déc., accueil-parfait) Le lien de récupération porte la langue de SON bloc (`&amp;l=<langue>`) : la page s'ouvre dans la langue de l'e-mail.
      const lienAttendu = m.id === 'recovery' ? `${m.lien}&amp;l=${nom}` : m.lien;
      exige(hrefs.length === 2 && hrefs.every((h) => h === lienAttendu), `${nom} : le bouton (VML + HTML) doit pointer sur ${lienAttendu}`);
      exige(new RegExp(`data-vv="plein"[^>]*bgcolor="${VERRE.plein}"`).test(bloc) && new RegExp(`line-height:${VERRE.hauteurBouton}px`).test(bloc) && (bloc.match(/data-vv="plein"/g) || []).length === 1, `${nom} : UN bouton de ${VERRE.hauteurBouton} px absent`);
      exige(/<v:roundrect\b[^>]*href="/.test(bloc), `${nom} : le bouton à toute épreuve d’Outlook (VML) absent`);
      exige(!bloc.includes(SECOURS[nom]), `${nom} : une URL brute de secours est revenue (v4 : aucune)`);
    }
    exige(bloc.includes(m[nom].pied), `${nom} : pied « parce que » absent`);
    exige(new RegExp(`max-width:${VERRE.largeur}px`).test(bloc) && new RegExp(`<!--\\[if mso\\]><table role="presentation" width="${VERRE.largeur}"`).test(bloc), `${nom} : largeur ${VERRE.largeur} absente`);
    // La forme commune (api/_lib/mail-verre.js) : la même feuille, telle quelle.
    exige(bloc.includes(styleVerre()), `${nom} : la feuille commune (styleVerre) n’y est pas telle quelle`);
    // (11 déc., lot emails-da-vrm) LA FORME v4 : la page, UNE carte unie, le mot VRM en texte, titre, phrase, code ou
    // bouton d'encre 50 px, le pied sous la carte ; aucune image (rien à bloquer).
    exige(new RegExp(`data-vv="toile"[^>]*bgcolor="${VERRE.toile}"`).test(bloc) && new RegExp(`data-vv="carte"[^>]*bgcolor="${VERRE.carte}"`).test(bloc) && ['tete', 'logo', 'titre', 'phrase', 'carte', 'pied'].every((x) => bloc.includes(`data-vv="${x}"`)), `${nom} : la forme commune v4 (page, carte, mot VRM, titre, phrase, pied) manque`);
    exige(!/<img\b|\bsrc=|url\(/i.test(bloc) && (!m.code || bloc.includes('data-vv="code"')), `${nom} : aucune image (le mot VRM est du texte), le code sur sa plaque`);
    exige(!bloc.includes('data-vv="chapitre"'), `${nom} : un e-mail de compte ou de sécurité n’a aucun chapitre`);
    // (1er déc. soir — « trop de texte ») la phrase sous le titre : 10 mots au plus (12 hors français) ; le code seul sur sa plaque.
    const phrase = ((/data-vv="phrase"[^>]*>([\s\S]*?)<\/td>/.exec(bloc) || [])[1] || '').replace(/<[^>]+>/g, ' ').replace(/\{\{[^}]*\}\}/g, 'X');
    const nMots = phrase.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
    exige(nMots >= 3 && nMots <= (nom === 'fr' ? 10 : 12), `${nom} : la phrase sous le titre fait ${nMots} mots (10 au plus)`);
    if (m.code) exige(!/data-vv="code"[\s\S]*?<div/.test(bloc.split('data-vv="code"')[1].split('</table>')[0] ? `data-vv="code"${bloc.split('data-vv="code"')[1].split('</table>')[0]}` : ''), `${nom} : une légende sous le code (le code seul)`);
    exige(new RegExp(`<html lang="${nom}"`).test(bloc), `${nom} : lang du document`);
  }
  if (id === 'recovery') exige(m.lien === LIEN_RECUPERATION && src.includes('https://vrm.center/recuperation.html#token_hash={{ .TokenHash }}&amp;type=recovery'), 'le lien de récupération n’a plus la forme qui marche');
  // (1er déc.) Les notifications de sécurité : « Ce n'est pas moi » ouvre Réglages → Appareils connectés (aucun jeton).
  else if (m.securite) exige(m.lien === LIEN_SECURITE && src.includes(LIEN_SECURITE) && !/ConfirmationURL|TokenHash|\.Token\b/.test(src), 'notification de sécurité : le bouton doit ouvrir Réglages → Appareils (aucun jeton)');
  else if (m.lien) exige(src.includes('{{ .ConfirmationURL }}') && !src.includes('TokenHash'), 'le lien n’est pas {{ .ConfirmationURL }}');
  if (id === 'magic_link') exige(!!(m.code && m.lien), 'le lien de connexion doit porter le code {{ .Token }} ET le bouton (extension 5.330)');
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
if (!fautes.length) console.log(`✓ ${MODELES.length} modèles : FR par défaut, EN/ES/IT/DE si la langue la vaut, bons liens, la forme commune v4 (une carte unie, le mot VRM, code ou bouton d’encre 50 px, aucune image), 600 px, < 100 Ko, pas de violet`);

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
        && (!m.code || [fr, en].every((h) => /482<span style="padding-left:14px">913<\/span>/.test(h)))   // (1er déc. soir) le code en deux groupes de trois
        && (!m.lien ? true : m.securite ? fr.includes('section=appareils') && !fr.includes('no value') : m.id === 'recovery' ? fr.includes('recuperation.html#token_hash=0123456789abcdef') : fr.includes('lgonxzrzjcqthjtbdpzo.supabase.co/auth/v1/verify'))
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
    ['bouton violet', (s) => ({ ...s, magic_link: s.magic_link.split(VERRE.plein).join('#7C3AED') })],
    ['forme commune retirée (carte)', (s) => ({ ...s, recovery: s.recovery.split('data-vv="carte"').join('data-x="carte"') })],
    ['feuille commune changée', (s) => ({ ...s, invite: s.invite.split('.vv-carte{').join('.vv-autre{') })],
    ['feuille externe', (s) => ({ ...s, invite: s.invite.replace('</head>', '<link rel="stylesheet" href="https://exemple.test/a.css"></head>') })],
    ['code absent', (s) => ({ ...s, reauthentication: s.reauthentication.split('{{ .Token }}').join('') })],
    ['code de connexion absent', (s) => ({ ...s, magic_link: s.magic_link.split('{{ .Token }}').join('') })],
    ['pied retiré', (s) => ({ ...s, email_change: s.email_change.split('Pas toi ? Ignore ce mail et change ton mot de passe.').join('') })],
    ['sécurité : bouton vers un lien à jeton', (s) => ({ ...s, identity_linked: s.identity_linked.split(LIEN_SECURITE).join('{{ .ConfirmationURL }}') })],
    ['page redevenue bleue', (s) => ({ ...s, password_changed: s.password_changed.split(`bgcolor="${VERRE.toile}"`).join('bgcolor="#174C88"') })],
    ['URL brute de secours revenue', (s) => ({ ...s, invite: s.invite.replace('</body>', `<p style="margin:0">${SECOURS.en}</p></body>`) })],
    ['chapitre marketing dans une notification de sécurité', (s) => ({ ...s, password_changed: s.password_changed.replace('<tr><td class="vv-px vv-pied" data-vv="pied"', '<tr><td class="vv-px" data-vv="chapitre" style="padding:0">x</td></tr><tr><td class="vv-px vv-pied" data-vv="pied"') })],
    ['logo image remis', (s) => ({ ...s, email_change: s.email_change.replace('</h1>', '</h1><img src="https://vrm.center/mails/vrm-logo-plaque.png" alt="VRM">') })],
    ['mot VRM retiré', (s) => ({ ...s, recovery: s.recovery.split('data-vv="logo"').join('data-x="logo"') })],
    ['phrase bavarde (code)', (s) => ({ ...s, magic_link: s.magic_link.replace('À saisir dans VRM. Valable 1 heure.', 'Saisis ce code là où VRM te le demande pour te connecter sans mot de passe.') })],
    ['pied italien retiré', (s) => ({ ...s, invite: s.invite.split('Non te l’aspettavi? Ignora questa e-mail.').join('') })],
  ];
  for (const [nom, f] of mutations) {
    const n = audit(f(sources)).length;
    if (n) console.log(`✓ prouvé : « ${nom} » est vu (${n} faute${n > 1 ? 's' : ''})`);
    else { console.error(`✗ « ${nom} » passe inaperçu`); rouge++; }
  }
}
if (rouge) { console.error(`${rouge} faute(s).`); process.exit(1); }
console.log('OK : modèles d’e-mails de compte.');
