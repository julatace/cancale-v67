// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : LA VIDÉO DE LA PAGE D'ACCUEIL EST PRÊTE ET JAMAIS CASSÉE (1er déc., accueil-public)
//    node scripts/audit-accueil-video.cjs [--mutation]
//  Julien : une vidéo explicative tournée plus tard — voix humaine (a) ou sans voix, en musique (b) ; tout doit être prêt.
//  UNE constante (src/accueil/video.js) dit les fichiers ; ce contrôle relit les FICHIERS eux-mêmes :
//   V1 la constante : état connu, chemins sous /accueil/, durée > 0, largeur × hauteur, 5 langues ;
//   V2 MP4 en H.264 (boîte `avc1`) et WebM (en-tête EBML, `webm`), présents ; l'affiche est un WebP
//      aux dimensions dites ;
//   V3 la durée dite = celle du MP4 (boîte `mvhd`) à 1,5 s près ;
//   V4 cinq pistes WebVTT (fr en es it de) : en-tête WEBVTT, au moins une réplique, autant dans chaque langue ;
//   V5 le lecteur (src/accueil/AccueilVideo.jsx) : `preload="none"`, `playsInline`, `controls`, ni
//      lecture automatique ni boucle, WebM puis MP4 lus dans la constante, les pistes, l'affiche,
//      une fenêtre (<dialog>) et la transcription ;
//   V6 le jour J (`etat: 'definitive'`) : une piste audio (voix ou musique), 60 à 180 s, plus le film provisoire ;
//      le lecteur coupe le son SEULEMENT d'une vidéo sans piste audio (`muted={!VIDEO.son}`), une voix suppose du son ;
//   V7 les règles pures : la durée dite (« 40 s », « 2 min »), la transcription (texte des sous-titres).
//   V8 (1er déc., Julien : « les vidéos, c'est nul, on les fera plus tard » ; « les motion design, c'est nul ») les trois
//      interrupteurs de src/accueil-reglages.js (VIDEO_ACCUEIL, SIMULATIONS_ACCUEIL, MOUVEMENT_ACCUEIL) sont des booléens et
//      la page leur obéit : la section vidéo et les simulations ne sont rendues (donc leur morceau demandé) QUE sous leur
//      interrupteur ; le mouvement : l'attribut data-mouvement, la règle CSS qui coupe toute animation quand il vaut « non »,
//      le curseur avant/après sans invitation. Le banc (blocs `video`, `immobile`) juge la page RENDUE.
//  --mutation : chaque règle rougit sur une copie affaiblie (rien n'est écrit sur le disque).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel)); } catch (_) { return null; } };
const pub = (u) => lire(path.join('public', String(u || '').replace(/^\//, '')));

// La durée d'un MP4 : la boîte `mvhd` (version 0 : 32 bits ; 1 : 64 bits).
function dureeMp4(b) {
  if (!b) return null;
  const i = b.indexOf(Buffer.from('mvhd'));
  if (i < 0) return null;
  const v = b[i + 4];
  if (v === 1) { const ts = b.readUInt32BE(i + 4 + 4 + 16); const d = Number(b.readBigUInt64BE(i + 4 + 4 + 20)); return d / ts; }
  const ts = b.readUInt32BE(i + 4 + 4 + 8), d = b.readUInt32BE(i + 4 + 4 + 12);
  return ts ? d / ts : null;
}
// Les dimensions d'un WebP (VP8, VP8L, VP8X).
function dimsWebp(b) {
  if (!b || b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WEBP') return null;
  const t = b.toString('ascii', 12, 16);
  if (t === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
  if (t === 'VP8 ') return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  if (t === 'VP8L') { const x = b.readUInt32LE(21); return { w: (x & 0x3fff) + 1, h: ((x >> 14) & 0x3fff) + 1 }; }
  return null;
}
const repliques = (t) => (String(t || '').match(/-->/g) || []).length;

async function etat() {
  const M = await import(pathToFileURL(path.join(R, 'src', 'accueil', 'video.js')).href + '?v=' + Math.random());
  const V = JSON.parse(JSON.stringify(M.VIDEO));
  return { V, M, lecteur: (lire('src/accueil/AccueilVideo.jsx') || '').toString(), fichiers: {},
    reglages: (lire('src/accueil-reglages.js') || '').toString(), page: (lire('src/Accueil.jsx') || '').toString(),
    css: (lire('src/accueil/accueil.css') || '').toString(), avant: (lire('src/accueil/AccueilAvant.jsx') || '').toString() };
}

function juger(x) {
  let ko = 0, ok = 0;
  const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
  const { V, M, lecteur } = x;
  const f = (u) => (u in x.fichiers ? x.fichiers[u] : pub(u));
  console.log('── V1. la constante');
  const chemin = (u) => typeof u === 'string' && /^\/accueil\/[\w.-]+$/.test(u);
  dit(['provisoire', 'definitive'].includes(V.etat), 'V1 état connu (provisoire · definitive)', V.etat);
  dit(chemin(V.mp4) && /\.mp4$/.test(V.mp4) && chemin(V.webm) && /\.webm$/.test(V.webm) && chemin(V.affiche) && /\.webp$/.test(V.affiche), 'V1 MP4, WebM et affiche WebP sous /accueil/', [V.mp4, V.webm, V.affiche].join(' · '));
  dit(Number(V.duree) > 0 && Number(V.largeur) > 0 && Number(V.hauteur) > 0, 'V1 durée, largeur et hauteur dites', `${V.duree} s · ${V.largeur}×${V.hauteur}`);
  dit(LANGUES.every((l) => chemin(V.sousTitres && V.sousTitres[l]) && /\.vtt$/.test(V.sousTitres[l])), 'V1 une piste .vtt par langue (fr en es it de)');
  console.log('── V2. les fichiers');
  const mp4 = f(V.mp4), webm = f(V.webm), aff = f(V.affiche);
  dit(!!mp4 && mp4.toString('ascii', 4, 8) === 'ftyp' && mp4.indexOf(Buffer.from('avc1')) > 0, 'V2 le MP4 existe, en H.264 (avc1)', mp4 ? `${Math.round(mp4.length / 1024)} Ko` : 'absent');
  dit(!!webm && webm.readUInt32BE(0) === 0x1A45DFA3 && webm.indexOf(Buffer.from('webm')) > 0, 'V2 le WebM existe (EBML, webm)', webm ? `${Math.round(webm.length / 1024)} Ko` : 'absent');
  const d = dimsWebp(aff);
  dit(!!d && d.w === Number(V.largeur) && d.h === Number(V.hauteur), 'V2 l’affiche est un WebP aux dimensions dites', d ? `${d.w}×${d.h}` : 'absente ou pas un WebP');
  console.log('── V3. la durée');
  const dm = dureeMp4(mp4);
  dit(dm != null && Math.abs(dm - Number(V.duree)) <= 1.5, 'V3 la durée dite = celle du MP4 (±1,5 s)', `MP4 ${dm == null ? '?' : dm.toFixed(1)} s · dite ${V.duree} s`);
  console.log('── V4. les sous-titres');
  const vtt = LANGUES.map((l) => { const b = f(V.sousTitres && V.sousTitres[l]); return b ? b.toString('utf8') : ''; });
  dit(vtt.every((t) => /^﻿?WEBVTT/.test(t) && repliques(t) >= 1), 'V4 cinq pistes WebVTT, chacune au moins une réplique', vtt.map((t, i) => `${LANGUES[i]} ${repliques(t)}`).join(' · '));
  dit(new Set(vtt.map(repliques)).size === 1, 'V4 autant de répliques dans chaque langue', vtt.map(repliques).join(' / '));
  console.log('── V5. le lecteur');
  const L = lecteur.replace(/\/\/.*$/gm, '');
  dit(/preload="none"/.test(L) && !/preload="(?:auto|metadata)"/.test(L), 'V5 rien n’est chargé avant le toucher (preload="none")');
  dit(/playsInline/.test(L) && /\bcontrols\b/.test(L) && !/autoPlay|\bloop\b/.test(L), 'V5 lu en ligne sur iPhone, avec ses commandes, jamais seul ni en boucle');
  dit(/src=\{VIDEO\.webm\}[^>]*type="video\/webm"/.test(L) && /src=\{VIDEO\.mp4\}[^>]*type="video\/mp4"/.test(L) && L.indexOf('VIDEO.webm}') < L.indexOf('VIDEO.mp4}'), 'V5 WebM puis MP4, lus dans la constante');
  dit(/<track[^>]*kind="subtitles"[^>]*src=\{VIDEO\.sousTitres\[x\]\}/.test(L) && /poster=\{VIDEO\.affiche\}/.test(L), 'V5 les pistes et l’affiche viennent de la constante');
  dit(/<dialog\b/.test(L) && /data-video-transcription/.test(L) && /transcriptionDe\(/.test(L), 'V5 une fenêtre (<dialog>) et la transcription');
  console.log('── V6. le jour J');
  if (V.etat === 'definitive') dit(V.son === true && Number(V.duree) >= 60 && Number(V.duree) <= 180 && !/film-45s/.test(V.mp4), 'V6 vidéo définitive : avec son (voix ou musique), 1 à 3 min, plus le film provisoire', `son ${V.son} · ${V.duree} s · ${V.mp4}`);
  else dit(V.son === false && V.voix === false, 'V6 provisoire : dite muette (son: false, voix: false)', `son ${V.son} · voix ${V.voix}`);
  dit(!(V.voix === true && V.son !== true), 'V6 une voix suppose une piste audio (voix ⇒ son)', `son ${V.son} · voix ${V.voix}`);
  dit(/muted=\{!VIDEO\.son\}/.test(L), 'V6 le lecteur ne coupe le son que d’une vidéo sans piste audio (muted={!VIDEO.son})');
  console.log('── V7. les règles pures');
  dit(M.dureeDite(39.6) === '40 s' && M.dureeDite(124) === '2 min' && M.dureeDite(0) === null, 'V7 la durée dite (« 40 s », « 2 min », rien sans durée)', [M.dureeDite(39.6), M.dureeDite(124), M.dureeDite(0)].join(' · '));
  const tr = M.transcriptionDe('WEBVTT\n\n1\n00:00:00.000 --> 00:00:02.000\nBonjour.\n\n2\n00:00:02.000 --> 00:00:04.000\nBonjour.\n\n3\n00:00:04.000 --> 00:00:05.000\nFin.\n');
  dit(JSON.stringify(tr) === '["Bonjour.","Fin."]', 'V7 la transcription : le texte, sans horodatage ni doublon', JSON.stringify(tr));
  console.log('── V8. les interrupteurs (vidéo, simulations, mouvement)');
  const sansCom = (t) => String(t).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '');
  const val = (n) => { const m = new RegExp(`export const ${n}\\s*=\\s*(true|false)\\s*;`).exec(sansCom(x.reglages)); return m ? m[1] : null; };
  const vI = val('VIDEO_ACCUEIL'), sI = val('SIMULATIONS_ACCUEIL'), mI = val('MOUVEMENT_ACCUEIL');
  dit(vI !== null && sI !== null && mI !== null, 'V8 trois interrupteurs booléens dans src/accueil-reglages.js', `vidéo ${vI} · simulations ${sI} · mouvement ${mI}`);
  const P = sansCom(x.page);
  const rendus = (balise) => [...P.matchAll(new RegExp(`<${balise}\\b`, 'g'))].map((m) => P.slice(Math.max(0, m.index - 260), m.index));
  const video = rendus('AccueilVideo'), sims = rendus('Simulations');
  dit(video.length >= 1 && video.every((av) => /\{VIDEO_ACCUEIL\s*&&[^{}]*$/.test(av.replace(/\{[^{}]*\}/g, ''))), 'V8 la section vidéo n’est rendue que sous VIDEO_ACCUEIL (sinon ni section ni morceau)', `${video.length} rendu(s)`);
  dit(sims.length >= 1 && sims.every((av) => /\{SIMULATIONS_ACCUEIL\s*\?/.test(av)), 'V8 les simulations ne sont rendues que sous SIMULATIONS_ACCUEIL', `${sims.length} rendu(s)`);
  dit(/IntersectionObserver/.test(P) && /SIMULATIONS_ACCUEIL\s*&&\s*new IntersectionObserver/.test(P), 'V8 l’approche des simulations n’est même pas guettée quand elles sont éteintes');
  dit(/data-mouvement=\{MOUVEMENT_ACCUEIL\s*\?\s*'oui'\s*:\s*'non'\}/.test(P) && /moinsSysteme\s*\|\|\s*!MOUVEMENT_ACCUEIL/.test(P), 'V8 la page pose data-mouvement et se comporte, éteinte, comme sous « Réduire les animations »');
  const C = sansCom(x.css);
  dit(!/@keyframes|animation\s*:\s*(?!none)|transition\s*:\s*(?!none)/.test(C.replace(/\/\*[\s\S]*?\*\//g, '')) && /\.av\[data-mouvement="non"\] \.av-reveil\{opacity:1!important/.test(C), 'V8 aucune animation dans la feuille (13 déc.) ; les apparitions sont posées d’emblée quand data-mouvement vaut « non »');
  // (7 déc., accueil-design) Le curseur avant/après est retiré de la page : la règle vaut pour tout curseur RENDU.
  const avecCurseur = /<AccueilAvant\b/.test(P);
  dit(!avecCurseur || /useMoinsDeMouvement\(\)\s*\|\|\s*!MOUVEMENT_ACCUEIL/.test(sansCom(x.avant)), 'V8 le curseur avant/après (s’il est rendu) ne glisse pas seul quand le mouvement est éteint', avecCurseur ? 'rendu' : 'retiré de la page');
  return ko;
}

const MUTATIONS = {
  'vidéo rendue sans interrupteur': (x) => { x.page = x.page.replace('{VIDEO_ACCUEIL && <React.Suspense', '{<React.Suspense'); },
  'simulations rendues sans interrupteur': (x) => { x.page = x.page.replace('{SIMULATIONS_ACCUEIL ? (', '{true ? ('); },
  'interrupteur absent': (x) => { x.reglages = x.reglages.replace('export const MOUVEMENT_ACCUEIL = false;', ''); },
  'mouvement ignoré par la page': (x) => { x.page = x.page.replace('moinsSysteme || !MOUVEMENT_ACCUEIL', 'moinsSysteme'); },
  'feuille qui laisse les animations': (x) => { x.css = x.css.replace('{animation:none!important}', '{}'); },
  'curseur remis, qui glisse seul': (x) => { x.page += '\n<AccueilAvant Capture={Capture} />'; x.avant = 'const moins = useMoinsDeMouvement();'; },
  'durée fausse': (x) => { x.V.duree = 120; },
  'WebM absent': (x) => { x.fichiers[x.V.webm] = null; },
  'affiche aux mauvaises dimensions': (x) => { x.V.largeur = 1080; },
  'une langue sans piste': (x) => { x.fichiers[x.V.sousTitres.de] = Buffer.from('WEBVTT\n'); },
  'préchargement': (x) => { x.lecteur = x.lecteur.replaceAll('preload="none"', 'preload="metadata"'); },
  'lecture automatique': (x) => { x.lecteur = x.lecteur.replace('controls playsInline', 'controls playsInline autoPlay'); },
  'définitive sans son': (x) => { x.V.etat = 'definitive'; },
  'voix sans son': (x) => { x.V.voix = true; },
  'musique coupée par le lecteur': (x) => { x.lecteur = x.lecteur.replaceAll('muted={!VIDEO.son}', 'muted'); },
};

(async () => {
  const mut = process.argv.includes('--mutation');
  const base = await etat();
  const ko = juger(base);
  console.log(ko ? `\n❌ audit-accueil-video : ${ko} rouge(s)` : '\n✅ audit-accueil-video : tout est vert');
  if (!mut) process.exit(ko ? 1 : 0);
  console.log('\n── MUTATIONS : chacune doit rougir');
  let tenues = 0;
  for (const [nom, m] of Object.entries(MUTATIONS)) {
    const x = await etat(); m(x);
    const log = console.log; console.log = () => {};
    const k = juger(x); console.log = log;
    console.log(`  ${k > 0 ? '✅' : '❌'} « ${nom} » ⇒ ${k} rouge(s)`); if (k > 0) tenues++;
  }
  const toutes = tenues === Object.keys(MUTATIONS).length;
  console.log(toutes ? '✅ chaque mutation est vue' : '❌ une mutation passe inaperçue');
  process.exit(ko || !toutes ? 1 : 0);
})().catch((e) => { console.log('❌ l’audit a levé : ' + ((e && e.stack) || e)); process.exit(1); });
