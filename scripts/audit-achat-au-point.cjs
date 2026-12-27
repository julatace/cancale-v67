#!/usr/bin/env node
// audit-achat-au-point — Julien, 27 déc. au soir : « mon achat est « à vérifier » alors qu'il n'est pas retiré », « ni code ni QR, seulement un prix ».
// LA CAUSE mesurée (copie, lecture seule) : l'e-mail de Vinted dit le point, jamais le code ; celui du transporteur porte le code et le n° de suivi, jamais
// l'achat. Le n° de l'achat pas encore lu ⇒ rien ne les relie, l'app comptait le colis à code et CACHAIT l'achat, l'extension le disait « à vérifier ».
//   P1 l'achat du même point est rendu avec le colis qui le compte (`avec`) ; P2 un autre point ⇒ jamais ; P3 un carton, un compte.
//   E1 extension : au point ⇒ « À retirer », montré DANS la carte du colis au code, compté une fois ; E2 sans colis ⇒ sa carte ; E3 « peut-être » hors compte ;
//   E4 rien n'est affirmé : le code reste à la carte, l'achat n'en hérite pas ; E5 plus de 30 jours ⇒ pas su.
//   S1 le n° d'un achat qui ATTEND au point est lu avant celui d'un achat déjà livré ; S2 « Mis à jour » lit ensuite les codes et les n°.
//   V1 app : la carte montre l'achat ; V2 mêmes mots dans les cinq langues.                    `--mutation`
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'), lit = (f, env) => fs.readFileSync(process.env[env] || path.join(R, f), 'utf8');
const FICH = { BG: 'vinted-sync-extension/background.js', PRETS: 'src/colis/pretsVinted.js', V3: 'src/natif/ecrans/AchatsV3.jsx', COMPTA: 'src/ecrans/Comptabilite.jsx', BADGE: 'vinted-sync-extension/vrm-badge.js' };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300))); };
const bg = lit(FICH.BG, 'BG'), fn = (n) => { const i = bg.indexOf('\nfunction ' + n + '('); if (i < 0) return ''; return bg.slice(i, bg.indexOf('\n}\n', i) + 3); }, cst = (n) => (new RegExp('\\nconst ' + n + ' = [^\\n]*').exec(bg) || [''])[0];
const J = 864e5, NOW = Date.now();
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'au-point-')); fs.writeFileSync(path.join(tmp, 'p.mjs'), lit(FICH.PRETS, 'PRETS')); const P = await import(pathToFileURL(path.join(tmp, 'p.mjs')).href); fs.rmSync(tmp, { recursive: true, force: true });
  const a = (tx, lieu) => ({ tx, uid: 'A', achatMs: NOW - 5 * J, arriveeMs: NOW - J, nom: 'Veste ' + tx, lieu });
  const POINT = 'SUPERETTE DU BANC, RUE DES ESSAIS, 35000 BANCVILLE';
  let r = P.pretsVinted({ achats: [a('1', POINT), a('2', 'AUTRE, 3 RUE LOIN, 35000 BANCVILLE')], orphelins: [{ uid: 'A', lieu: POINT, nom: '', cle: 'e:XX1' }], maintenant: NOW });
  const g = (t) => r.prets.find((x) => x.tx === t) || {};
  dit(g('1').avec === 'e:XX1' && g('1').dejaVu === true && g('1').compte === false, 'P1 l’achat du même point est rendu avec le colis qui le compte', g('1'));
  dit(!g('2').avec && g('2').compte === true && r.n === 1, 'P2 un achat d’un autre point garde sa carte et son compte ; P3 un carton, un compte', r.n);
  r = P.pretsVinted({ achats: [a('3', 'AILLEURS, 9 RUE X, 35000 BANCVILLE')], orphelins: [{ uid: 'A', lieu: '', nom: '', cle: 'e:XX2' }], maintenant: NOW });
  dit(!r.prets[0].avec && r.prets[0].compte === false, 'P2 un colis sans point lu : aucun achat ne lui est attribué', r.prets[0]);

  const X = {}; vm.createContext(X); vm.runInContext([fn('caseDAchat'), fn('poserCases'), 'globalThis.poser = poserCases;'].join('\n') + ['SUIVI_ACHAT_MAX_J', 'AT_RELAY', 'SUIVI_EN_ROUTE', 'pointALire'].map(cst).join('\n') + ['listeARelire', 'achatExpedie', 'rangSuivi', 'ordreSuivi'].map(fn).join('\n') + '\nglobalThis.ordre = ordreSuivi;', X);
  const ach = (tx, o) => ({ tx, conv: 'c' + tx, titre: 'Veste ' + tx, photo: 'p' + tx, prix: 20, etat: 'relais', date: NOW - 6 * J, ...o });
  const monter = (avec) => ({ at: NOW - 3600e3, liste: [{ id: 'e:XX1', tx: '', code: '123456', point: POINT }], doutes: [], avec: new Map(avec), points: { c12: 'Tabac du banc' } });
  { const G = [{ id: 'u', nom: 'banc', achats: [ach('11'), ach('12'), ach('13'), ach('14', { date: NOW - 40 * J }), ach('15', { retrait: { ms: NOW - 2 * J } })] }], L = monter([['11', 'e:XX1'], ['13', '']]); X.poser(G, L);
    const c = Object.fromEntries(G[0].achats.map((x) => [x.tx, x.case])), carte = L.liste.find((x) => x.id === 'e:XX1');
    dit(c[11] === 'retirer' && (carte.aussi || []).map((x) => x.tx).join() === '11' && !L.liste.some((x) => x.tx === '11'), 'E1 au point ⇒ À retirer, DANS la carte du colis au code, compté une fois', [c, L.liste]);
    dit(c[12] === 'retirer' && (L.liste.find((x) => x.tx === '12') || {}).point === 'Tabac du banc', 'E2 sans colis à code : sa carte, au point écrit dans SON e-mail', L.liste);
    dit((L.liste.find((x) => x.tx === '13') || {}).peutEtre === true && !(L.liste.find((x) => x.tx === '12') || {}).peutEtre, 'E3 « peut-être déjà au-dessus » : montré, marqué hors du compte');
    dit(!carte.tx && !carte.titre && !carte.photo && L.liste.filter((x) => x.code === '123456').length === 1 && !('code' in (carte.aussi || [{ code: 1 }])[0]), 'E4 le code reste au colis : l’achat n’en hérite pas (rien n’est affirmé)', carte);
    dit(c[14] === 'passu' && c[15] === 'confirmer', 'E5 plus de 30 jours ⇒ pas su ; retiré prouvé ⇒ À valider', c); }
  { const B = lit(FICH.BADGE, 'BADGE'); dit(/retirer: colis\.filter\(\(c\) => !c\.peutEtre\)\.length/.test(B) && /data-achat-aussi-tx/.test(B) && /c\.sansNum \? 'rc11_num_vide'/.test(B), 'E6 le panneau : le nombre sans les « peut-être », l’achat dans la carte, ce qui manque dit'); }

  { const o = (tx, status, j) => ({ transaction_id: tx, status, transaction_user_status: 'needs_action', date: new Date(NOW - j * J).toISOString() });
    const l = [o('21', 'Commande livrée !', 12), o('22', 'Le colis est prêt à être retiré au point relais', 3), o('23', 'Commande expédiée et en cours d’acheminement !', 9)].sort((x, y) => X.ordre(x, y, new Map(), new Set())).map((x) => x.transaction_id);
    dit(l[0] === '22', 'S1 le n° d’un achat qui attend au point est lu en premier', l); }
  { const f = bg.slice(bg.indexOf('async function relireVintedUn(')), t = f.slice(0, f.indexOf('\n}\n')), tout = t.slice(0, t.indexOf("noterDiag('relire_clic_tout')"));
    dit(/if \(r === true\) capterRetraits\(uid\)[^\n]*capterSuivisAchats\(uid\)/.test(tout), 'S2 « Mis à jour » lit ensuite les codes et les n° de suivi, seulement si la lecture a réussi'); }

  const V3 = lit(FICH.V3, 'V3'), C = lit(FICH.COMPTA, 'COMPTA');
  dit(/aussi=\{<AussiAuPoint liste=\{pretsVus\.filter\(\(t\) => avecDe\(t\) === 'e:' \+ idColis\(c\)\)\}/.test(V3) && /pretsVus\.filter\(\(t\) => !idsMontres\.has\(avecDe\(t\)\)\)/.test(V3) && /cle: normaliserSuivi\(t\.suivi\)/.test(C) && /doutes, retours, retires, avec/.test(C), 'V1 l’app montre l’achat dans la carte de son point, et le publie pour l’extension');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = fs.readFileSync(path.join(R, `src/i18n/langues/${l}/ongletsV3.js`), 'utf8'); if (!['atel.aussi', 'atel.numPasLu', 'atel.prets.ouvrir'].every((k) => t.includes(`"${k}"`))) dit(false, 'V2 textes : ' + l); }
  if (!process.env.AUP_ENFANT) dit(/"a3\.o\.confirmer": "À valider"/.test(fs.readFileSync(path.join(R, 'src/i18n/langues/fr/ongletsV3.js'), 'utf8')) && /ac9_o_confirmer: \{ fr: "À valider"/.test(fs.readFileSync(path.join(R, 'vinted-sync-extension/vrm-ui.js'), 'utf8')), 'V2 « À valider » : le même mot dans l’app et l’extension');

  // P — trié par ENDROIT : un point = une carte (vraie fonction du panneau exécutée), le plus pressé d'abord ; point pas lu ⇒ jamais regroupé.
  { const B = lit(FICH.BADGE, 'BADGE'), i = B.indexOf('  const clePoint11 ='), i0 = i < 0 ? B.indexOf('  function cartesAc11(') : i, src = B.slice(i0, B.indexOf('\n  }\n', B.indexOf('  function cartesAc11(')) + 5);
    const t = (x) => String(x == null ? '' : x); let h = '';
    try { h = new Function('U', 'esc', 'TU', 'casse11', 'cleTr11', 'vignette', 'vigAc9', 'luAc9', 'eurosL', 'anneau11', 'nomTransp9', 'lienAc9', src + '; return cartesAc11;')({ logoTransp: () => '' }, t, t, t, t, t, t, t, t, t, t, t)([
      { id: 'p1', code: '1', point: 'Café du Banc, 1 rue Test', limite: '2030-01-09' }, { id: 'p2', code: '2', point: 'Relais Essai', limite: '2030-01-02' }, { id: 'p3', code: '3', point: 'CAFE DU BANC, 1 rue test', limite: '2030-01-05' }, { id: 'p4', code: '4', point: '' }, { id: 'p5', code: '5', point: '' }]); } catch (e) { h = 'ERREUR ' + e.message; }
    const cartes = h.split('<article').slice(1).map((x) => [...x.matchAll(/data-achat-retirer="([^"]*)"/g)].map((m) => m[1]).join('+'));
    dit(cartes.join(' ') === 'p2 p3+p1 p4 p5', 'P1 un point = une carte, le plus pressé d’abord ; point pas lu ⇒ une carte chacun', cartes.join(' ') || h.slice(0, 200)); }

  if (process.argv.includes('--mutation') && !ko) {
    const M = [['PRETS', "if (x.dejaVu) x.avec = String(o.cle || '');", ''], ['BG', "vieux ? 'passu' : 'retirer'", "'passu'"], ['BG', "vieux ? 'passu' : 'retirer'", "'retirer'"], ['BG', '(c.aussi = c.aussi || []).push(v); continue;', ''], ['BG', "peutEtre: av === '' || undefined", 'peutEtre: undefined'], ['BG', 'if (at) return at;', ''],
      ['BG', 'if (r === true) capterRetraits(uid)', 'if (false) capterRetraits(uid)'], ['BADGE', 'colis.filter((c) => !c.peutEtre).length', 'colis.length'], ['BADGE', "clePoint11(c) || '?' + seul++", "'?' + seul++"], ['BADGE', "clePoint11(c) || '?' + seul++", 'clePoint11(c)'], ['V3', "avecDe(t) === 'e:' + idColis(c)", 'false'], ['BG', "v = { tx: a.tx, titre: a.titre,", "v = { tx: a.tx, code: c && c.code, titre: a.titre,"]];
    let mal = 0; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'aup-mut-'));
    for (const [k, x, y] of M) { const s = fs.readFileSync(path.join(R, FICH[k]), 'utf8'); if (!s.includes(x)) { mal++; console.log('  ❌ introuvable : ' + x); continue; }
      const p = path.join(d, k + path.extname(FICH[k])); fs.writeFileSync(p, s.split(x).join(y)); const v = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, [k]: p, AUP_ENFANT: '1' }, encoding: 'utf8' }), rouge = v.status !== 0 && /❌/.test(v.stdout); if (!rouge) mal++; console.log(`  ${rouge ? '✅ rouge' : '❌ RESTE VERT'} : ${x.slice(0, 60)}`); }
    fs.rmSync(d, { recursive: true, force: true }); ko += mal; }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ un achat au point reste à retirer, et se voit'); process.exit(ko ? 1 : 0);
})();
