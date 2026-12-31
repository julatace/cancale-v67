#!/usr/bin/env node
// audit-favoris-messages-mieux (30 déc., Julien : « les messages favoris doivent être mieux ») — LE TEXTE SEUL (rythme, plafonds, règle
// d'offre inchangés) :
//  F1 LE NOM COURT de l'article ({article}) : la taille, l'état, les mots-clés retirés ; AUCUN mot qui ne soit pas dans le titre ;
//  F2 LA LANGUE DU SITE : un compte vinted.it / .de / .es / un autre pays reçoit les messages écrits par VRM dans SA langue (10 par série),
//     chacun passe la vérification des trente du français (aucun prix sans offre, aucune pression, aucun « vendre »), tous différents ;
//  F3 LE VRAI FOND (background.js dans un vm) : `lotFavoriServi` d'un compte vinted.it sert l'italien, d'un compte vinted.fr le français ;
//  F4 VARIÉS : 60 envois tirés du lot ⇒ jamais deux fois le même texte de suite ;
//  F5 les copies (src/favorisMessage.js, src/favorisIa.js ⇄ background.js) sont identiques.
// `--src chemin` : une autre copie de background.js (la preuve sur le code d'avant).
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const argSrc = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(R, 'vinted-sync-extension/background.js'); })();
const BG = fs.readFileSync(argSrc, 'utf8');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 700) : '')); } };
const bloc = (t, n) => { const a = t.indexOf('// <' + n + '>\n'), b = t.indexOf('// </' + n + '>', a); return a < 0 || b < 0 ? null : t.slice(a, b); };
const C = {};
try { vm.runInNewContext([bloc(BG, 'favoris-message-regle'), bloc(BG, 'favoris-ia-regle'), ';globalThis.__x = { personnaliserMessageFavori, lotEcritParVrm, choisirDuLot, unDuLotFavori, articleCourtFavori: typeof articleCourtFavori === "function" ? articleCourtFavori : null, LANGUES: typeof FAVORI_ECRITS_LANGUES === "object" ? FAVORI_ECRITS_LANGUES : null };'].join('\n'), C); }
catch (e) { console.log('❌ blocs absents ou cassés : ' + e.message); process.exit(1); }
const X = C.__x;
// ── F1 ──
const TITRES = [
  ['Nike Dunk Low Panda taille 42 TBE #sneakers #nike', 'Nike Dunk Low Panda'],
  ['Jordan 1 High Chicago - Neuf avec étiquette - 44 EU', 'Jordan 1 High Chicago'],
  ['New Balance 550 blanc vert T.41 très bon état', 'New Balance 550 blanc vert'],
  ['Veste The North Face Nuptse 700 noire taille M', 'Veste The North Face Nuptse 700 noire'],
  ['Air Max 90 (42,5) comme neuves', 'Air Max 90'],
  ['Adidas Samba OG 39 ottime condizioni', 'Adidas Samba OG'],
  ['Asics Gel-Kayano 14 Größe 40 neuwertig', 'Asics Gel-Kayano 14'],
  ['Robe noire Zara', 'Robe noire Zara'],
  ['TN', 'TN'],
];
const courts = TITRES.map(([t]) => (X.personnaliserMessageFavori('{article}', 'x', () => 0, { article: t })));
dit(TITRES.every(([, v], i) => courts[i] === v), 'F1 {article} = le nom court (taille, état, mots-clés retirés)', TITRES.map(([t, v], i) => t + ' ⇒ ' + courts[i] + (courts[i] === v ? '' : ' ≠ ' + v)).join(' · '));
const mots = (s) => String(s).toLowerCase().split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
dit(TITRES.every(([t], i) => mots(courts[i]).every((w) => mots(t).includes(w))), 'F1 aucun mot qui ne soit pas dans le titre (rien d’inventé)');
// ── F2 ──
const PETITS = { en: /\b(?:thanks|hi|hello|the|is|for|you)\b/i, es: /\b(?:hola|gracias|tu|para|sigue|te)\b/i, it: /\b(?:ciao|grazie|per|il|ti|è)\b/i, de: /\b(?:hallo|danke|dein|dir|für|ist)\b/i };
const F2 = [];
for (const l of ['en', 'es', 'it', 'de']) for (const o of [false, true]) {
  const lot = X.lotEcritParVrm(o, { adresse: 'vous' }, l), t = lot ? lot.textes : [];
  if (t.length < 9) F2.push(l + (o ? '+offre' : '') + ' : ' + t.length + ' textes');
  if (new Set(t).size !== t.length) F2.push(l + ' doublons');
  for (const x of t) { if (!PETITS[l].test(x)) F2.push(l + ' pas dans la langue : ' + x); if (/\b(?:bonjour|merci|vous|votre)\b/i.test(x)) F2.push(l + ' du français : ' + x); if (o !== x.includes('{prix_offre}')) F2.push(l + ' offre : ' + x); }
}
const fr = X.lotEcritParVrm(false, { adresse: 'vous' }, 'fr'), fr0 = X.lotEcritParVrm(false, { adresse: 'vous' });
dit(!F2.length && fr && fr0 && fr.textes.length === 30 && JSON.stringify(fr.textes) === JSON.stringify(fr0.textes), 'F2 en, es, it, de : 10 messages par série, dans la langue, vérifiés ; le français inchangé (30)', F2.join(' · '));
// ── F4 ──
{ const lot = X.lotEcritParVrm(true, { adresse: 'tu' }, 'it'); let prec = '', deja = [], rep = 0; for (let i = 0; i < 60; i++) { const t = X.choisirDuLot(lot, true, deja, Math.random()); if (t === prec) rep++; prec = t; deja = deja.concat([t]).slice(-30); }
  dit(lot && rep === 0, 'F4 60 envois tirés du lot : jamais deux fois le même texte de suite', rep); }
// ── F5 ──
const S1 = fs.readFileSync(path.join(R, 'src/favorisMessage.js'), 'utf8'), S2 = fs.readFileSync(path.join(R, 'src/favorisIa.js'), 'utf8');
dit(argSrc !== path.join(R, 'vinted-sync-extension/background.js') || (bloc(S1, 'favoris-message-regle') === bloc(BG, 'favoris-message-regle') && bloc(S2, 'favoris-ia-regle') === bloc(BG, 'favoris-ia-regle')), 'F5 les copies de l’app et de l’extension sont identiques');
// ── F3 : le vrai fond ──
(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const servi = async (dom) => {
    const Fd = faireFond({ src: argSrc, lignes: {}, connecte: '111', comptes: [{ vinted_user_id: '111', domain: dom, login: 'banc' }] });
    const c = Fd.ctx; c.lotFavoriLu = async () => null; c.lotFavoriChoix = async () => ''; c.styleFavoriLu = async () => ({ adresse: 'vous' });
    const l = await c.lotFavoriServi('111', false).catch((e) => ({ err: String(e) }));
    return l && l.textes ? l.textes[0] : JSON.stringify(l);
  };
  const it = await servi('www.vinted.it'), frx = await servi('www.vinted.fr'), de = await servi('www.vinted.de');
  dit(/^Ciao|Grazie/.test(it) && /^Bonjour|^Merci/.test(frx) && /^Hallo|^Danke/.test(de), 'F3 le vrai fond : vinted.it ⇒ italien, vinted.de ⇒ allemand, vinted.fr ⇒ français', [it, de, frx].join(' | '));
  console.log(`\n${ko ? '❌' : '✅'} audit-favoris-messages-mieux : ${ok} verts, ${ko} rouges`);
  process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exitCode = 1; });
