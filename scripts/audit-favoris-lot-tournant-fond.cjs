#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  SES 30 MESSAGES ÉCRITS PAR L'IA DE CHROME — À TOUR DE RÔLE, REMPLIS PAR LE FAVORI (5.818, 28 déc. 2026)
//  Julien : « c'est l'IA de Chrome qui propose les 30 templates, et après c'est envoyé automatiquement par VRM… on tourne sur les 30 ».
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) : la ligne `vrm_favoris_lot_{uid}` est servie par la fausse base, et
//  ce sont les vraies `lotFavoriLu`, `duLotFavori`, `choisirDuLot`, `texteFavoriIa`, `personnaliserMessageFavori` qui choisissent.
//   L1  chaque texte envoyé est UN des 30 du lot (jamais un autre) ;
//   L2  jamais deux fois le même de suite ; les 30 servent avant qu'un revienne ; sur 90 envois, chacun exactement 3 fois ;
//   L3  {pseudo} / {article} / {prix_offre} remplis depuis CE favori ; une valeur pas sue ⇒ le modèle qui la demande est laissé,
//       un autre du lot part ; aucun ne convient ⇒ rien du lot (jamais une valeur inventée, jamais une accolade envoyée) ;
//       un lot sans offre ne sert pas un envoi avec offre (et l'inverse) ;
//   L4  la règle « jamais deux fois » : la file du serveur ne reprépare jamais un même article + acheteur, et le mode auto
//       n'écrit plus à une personne contactée ces 30 jours (api/_lib) ;
//   L5  l'aperçu de l'app (src/favorisPilote/LotFavoris.jsx) n'écrit aucune valeur inventée (ni pseudo, ni prix d'exemple).
//  `--prouve` : chaque mutation doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const args = process.argv.slice(2);
const MUTATIONS = {
  'sans-tour': ["const d = (Array.isArray(derniers) ? derniers : []).filter((t) => L.includes(t)), servis = L.length > 1 ? d.slice(-(L.length - 1)) : []", 'const d = [], servis = []'],
  'variable-ignoree': ['const val0 = fpValeurs(fav, offre), convient = (t) => { if (fpManque(t, val0).length || refusee(t)) return false;', 'const val0 = fpValeurs(fav, offre), convient = (t) => { if (refusee(t)) return false;'],
};
if (args.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 300000 });
    const rouge = r.status === 1 && /❌ L\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`); if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
let BG = cheminSource();
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const M = MUTATIONS[mut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + mut); process.exit(2); }
  BG = path.join(os.tmpdir(), `lot-${mut}-${process.pid}.js`); fs.writeFileSync(BG, s.split(M[0]).join(M[1]));
  process.on('exit', () => { try { fs.unlinkSync(BG); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const UID = '111';
const SAL = ['Coucou', 'Bonjour', 'Salut', 'Hello', 'Hey', 'Re', 'Yo', 'Bonsoir', 'Coucou toi', 'Salut toi'];
const CORPS = ['merci pour ton favori sur {article}', 'ravi que {article} te plaise', '{article} est toujours dispo', 'je vois que {article} t’intéresse'];
const FIN = [' !', ', belle journée !', ', à bientôt !'];
// 30 textes : les pairs nomment {pseudo}, les impairs non.
const LOT = Array.from({ length: 30 }, (_, i) => `${SAL[i % 10]}${i % 2 ? '' : ' {pseudo}'}, ${CORPS[i % 4]}${FIN[Math.floor(i / 10)]}`);
const LOT_OFFRE = Array.from({ length: 10 }, (_, i) => `${SAL[i]} {pseudo}, je te propose {article} à {prix_offre}${FIN[i % 3]}`);

(async () => {
  try {
    const monter = (lot) => { const f = faireFond({ src: BG, connecte: UID, lignes: { [`vrm_favoris_lot_${UID}`]: { v: 1, lot } } }); f.ctx.messageFavoriFinal = async () => ({ source: 'muet', raison: 'banc' }); return f.ctx; };
    const C = monter({ at: 1, offre: false, textes: LOT });
    const lu = await C.lotFavoriLu(UID, true);
    dit(lu && lu.textes.length === 30, 'L0 le lot de 30 est lu (la vraie validation de l’extension)', lu && lu.textes.length);
    // L1–L2 : 90 envois, tous les modèles conviennent (favori complet).
    const tirages = [];
    for (let i = 0; i < 90; i++) tirages.push(await C.duLotFavori(UID, false, () => true));
    dit(tirages.every((t) => LOT.includes(t)), 'L1 chaque texte choisi est un des 30 du lot', tirages.filter((t) => !LOT.includes(t)).slice(0, 2));
    const deSuite = tirages.slice(1).filter((t, i) => t === tirages[i]).length;
    dit(deSuite === 0, 'L2 jamais deux fois le même de suite', deSuite);
    dit(new Set(tirages.slice(0, 30)).size === 30, 'L2 les 30 servent avant qu’un revienne (pas bloqué sur les premiers)', new Set(tirages.slice(0, 30)).size);
    const compte = LOT.map((t) => tirages.filter((x) => x === t).length);
    dit(compte.every((n) => n === 3), 'L2 sur 90 envois, chacun exactement 3 fois', compte);
    // L3 : le texte final, depuis CE favori.
    const r = { ok: true, version: { texte: 'Bonjour {pseudo}', cle: 'm1', modele: 'Bonjour {pseudo}' } };
    const body = { itemId: '5001', recipientId: '7001', notificationId: 'n1' };
    const final = (x, fav, prix) => C.personnaliserMessageFavori(x.texte, fav.pseudo, () => 0, { article: fav.article, prix }).trim();
    const sansPseudo = [];
    for (let i = 0; i < 15; i++) { const x = await C.texteFavoriIa({ uid: UID, body, fav: { pseudo: '', article: 'Air Max 90', prix: 80 }, op: null, r, sur: () => true, refusee: () => false }); sansPseudo.push(x); }
    dit(sansPseudo.every((x) => x && !/\{pseudo\}/.test(x.modele) && LOT.includes(x.modele)), 'L3 pseudo pas su : seuls les modèles SANS {pseudo} partent', sansPseudo.map((x) => x && x.modele).filter((m) => !m || /\{pseudo\}/.test(m)).slice(0, 2));
    dit(new Set(sansPseudo.map((x) => x && x.modele)).size === 15, 'L3 … et ils tournent aussi entre eux (15 différents)', new Set(sansPseudo.map((x) => x && x.modele)).size);
    const avec = await C.texteFavoriIa({ uid: UID, body, fav: { pseudo: 'lea_banc', article: 'Air Max 90', prix: 80 }, op: null, r, sur: () => true, refusee: () => false });
    const fa = avec && final(avec, { pseudo: 'lea_banc', article: 'Air Max 90' }, 80);
    dit(fa && !/[{}]/.test(fa) && fa.includes('Air Max 90') && (!/\{pseudo\}/.test(avec.modele) || fa.includes('lea_banc')), 'L3 favori connu : pseudo et article de CE favori, aucune accolade envoyée', fa);
    const Co = monter({ at: 1, offre: true, textes: LOT_OFFRE });
    const sansOffre = await Co.texteFavoriIa({ uid: UID, body, fav: { pseudo: 'lea_banc', article: 'Air Max 90', prix: 80 }, op: null, r, sur: () => true, refusee: () => false });
    dit(sansOffre === null, 'L3 un lot « avec offre » ne sert pas un envoi sans offre (rien du lot, jamais un prix inventé)', sansOffre);
    const ao = await Co.texteFavoriIa({ uid: UID, body, fav: { pseudo: 'lea_banc', article: 'Air Max 90', prix: 80 }, op: { prix: 72 }, r, sur: () => true, refusee: () => false });
    const fo = ao && Co.personnaliserMessageFavori(ao.texte, 'lea_banc', () => 0, { article: 'Air Max 90', prix: 72 }).trim();
    dit(fo && /72/.test(fo) && !/[{}]/.test(fo) && fo.includes('lea_banc'), 'L3 avec offre : {prix_offre} = le prix de l’offre de CE favori', fo);
    const aucun = await Co.texteFavoriIa({ uid: UID, body, fav: { pseudo: '', article: 'Air Max 90', prix: 80 }, op: { prix: 72 }, r, sur: () => true, refusee: () => false });
    dit(aucun === null, 'L3 aucun modèle ne convient (tous demandent le pseudo, pas su) ⇒ rien du lot, l’IA ou SON modèle prennent le relais', aucun);
    // L4 : jamais deux fois (la règle du serveur).
    const F = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-file.js')).href), A = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'favoris-auto.js')).href);
    const T = Date.parse('2026-12-28T15:00:00Z'), cb = { notificationId: 'x1', itemId: '5001', recipientId: '7001', initiator: 'want_it' };
    let d = F.lancerFile(null, { owner: 'o', targets: [cb], message: 'Bonjour', intervalleMinutes: 1, maintenant: T }).data;
    let refus = ''; try { F.lancerFile(d, { owner: 'o', targets: [{ ...cb, notificationId: 'x2' }], message: 'Bonjour', intervalleMinutes: 1, maintenant: T + 1000 }); } catch (e) { refus = String(e.message); }
    dit(/déjà été préparés/.test(refus), 'L4 même article + même acheteur : jamais repréparé', refus);
    d.groupes.o.jobs[0].etat = 'envoye'; d.groupes.o.jobs[0].traiteLe = T;
    dit(A.contacteRecemment(d, '7001', T + 86400000) && !A.contacteRecemment(d, '7001', T + 31 * 86400000), 'L4 mode auto : une personne contactée n’est plus écrite pendant 30 jours');
    // L5 : l'aperçu de l'app.
    const src = fs.readFileSync(path.join(RACINE, 'src', 'favorisPilote', 'LotFavoris.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(!/marie_35|'24 €'|fpm\.lot\.article/.test(src) && /data-vfl-var/.test(src) && /fpm\.lot\.repere/.test(src), 'L5 l’aperçu de l’app : aucune valeur inventée ; une valeur pas sue reste un repère [pseudo], dit');
  } catch (e) { dit(false, 'L0 exception', e && e.stack); }
  console.log(ko ? `❌ audit-favoris-lot-tournant-fond : ${ko} rouge(s)` : `✅ audit-favoris-lot-tournant-fond : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
