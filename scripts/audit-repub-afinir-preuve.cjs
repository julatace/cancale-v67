// ════════════════════════════════════════════════════════════════════════
//  AUDIT « REPUBLICATION PAS FINIE : SEULEMENT PROUVÉE » (21 déc., <repub-afinir-preuve>)
//  Julien (5.743.0) : « Republier 2 articles · 1 annonce en ligne · republication pas finie… c'est totalement débile…
//  on voit même pas l'annonce que c'est… on peut même pas marquer non… propose pas ça, sauf si c'est vraiment vrai qu'on
//  n'a pas pu republier l'annonce ».
//  Le VRAI background.js dans un vm (`_fond-vm.cjs`), données INVENTÉES :
//   P1. `repubAFinirProuve` : vrai SEULEMENT pour l'ancienne supprimée (Vinted a dit oui), sans nouvelle, sans geste parti
//       sans réponse ; faux pour « brouillon fait, ancienne encore en ligne », « mise en ligne partie sans réponse »,
//       « intacte », « en ligne ».
//   P2. `repubsAFinir` rend la photo du coffre (https seulement, jamais une donnée embarquée) pour nommer l'article.
//   P3. la liste du panneau (`carteListes`) filtre par la preuve ET par SON « Non, laisser » (source jugée sans commentaires).
//   P4. `repubLaisser` (« Non, laisser ») garde l'annonce pour de bon, par compte et par annonce, sans confirmation ;
//       un identifiant quelconque est refusé.
//  `--mutation` : chaque règle réaffaiblie ⇒ rouge. `--src <background.js>` : le code d'AVANT (rouge attendu).
// ════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const iSrc = process.argv.indexOf('--src');
const SRC = iSrc > 0 ? process.argv[iSrc + 1] : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d ? ' — ' + String(d).slice(0, 300) : ''}`); } };
const UID = '111';

async function principal() {
  const coffre = (vb, extra) => Object.assign({ id: 'x', uid: UID, title: 'Article', photos: ['https://images1.vinted.net/banc/a.jpg'] }, extra || {}, { versBrouillon: Object.assign({ at: '2026-12-21T10:00:00Z', titre: 'Article', publier: true, uid: UID, suivi: 2 }, vb) });
  const lignes = {
    [`coffre_${UID}_7000001`]: coffre({ etat: 'supprime', draftId: '7100001', supprime: true }),                                  // prouvée
    [`coffre_${UID}_7000002`]: coffre({ etat: 'brouillon-range', draftId: '7100002' }),                                          // ancienne en ligne
    [`coffre_${UID}_7000003`]: coffre({ etat: 'mise-en-ligne-incertaine', draftId: '7100003', supprime: true }),                 // partie sans réponse
    [`coffre_${UID}_7000004`]: coffre({ etat: 'supprime', draftId: '7100004', supprime: true }, { photos: ['data:image/png;base64,AAAA'] }),
  };
  const f = faireFond({ src: SRC, connecte: UID, lignes });
  const c = f.ctx;
  // P1
  const pv = typeof c.repubAFinirProuve === 'function' ? c.repubAFinirProuve : null;
  const vrai = (o) => !!(pv && pv(o));
  dit(pv && vrai({ geste: 'reprendre', cachee: true, enVol: '', derniere: 'supprimee' }), 'P1a — ancienne supprimée, pas de nouvelle, rien en vol ⇒ prouvée');
  dit(pv && !vrai({ geste: 'reprendre', cachee: false, enVol: '', derniere: 'brouillon' }), 'P1b — brouillon fait, ancienne ENCORE en ligne ⇒ rien à montrer');
  dit(pv && !vrai({ geste: 'reprendre', cachee: true, enVol: 'mise-en-ligne', derniere: 'supprimee' }), 'P1c — mise en ligne partie sans réponse ⇒ pas su ⇒ rien');
  dit(pv && !vrai({ geste: '', cachee: false, enVol: '', derniere: 'coffre' }) && !vrai(null) && !vrai({ geste: 'relancer', cachee: false, derniere: 'coffre' }), 'P1d — intacte / rien / pas su ⇒ rien');
  // P2 + le filtre réel sur des coffres
  let l = null; try { l = await c.repubsAFinir(UID); } catch (e) { l = null; }
  const prouvees = Array.isArray(l) && pv ? l.filter((x) => pv(x)).map((x) => x.id).sort() : null;
  dit(Array.isArray(prouvees) && prouvees.join(',') === '7000001,7000004', 'P2a — sur 4 coffres, seules les 2 republications prouvées (ancienne supprimée) passent la preuve', JSON.stringify(l));
  const x1 = Array.isArray(l) ? l.find((x) => x.id === '7000001') : null, x4 = Array.isArray(l) ? l.find((x) => x.id === '7000004') : null;
  dit(x1 && x1.photo === 'https://images1.vinted.net/banc/a.jpg' && x4 && x4.photo === '', 'P2b — la photo du coffre nomme l’article (https seulement ; une donnée embarquée n’est jamais rendue)', JSON.stringify([x1, x4]));
  // P3 — la liste du panneau
  const brut = fs.readFileSync(SRC, 'utf8').replace(/\/\/[^\n]*/g, '');
  const lg = brut.split('\n').find((s) => /let repubAFinir = plateforme === 'vinted'/.test(s)) !== undefined ? brut.split('\n')[brut.split('\n').findIndex((s) => /let repubAFinir = plateforme === 'vinted'/.test(s)) + 1] : '';
  dit(/repubAFinirProuve\(x\)/.test(lg) && /laisses\.has\(String\(x\.id\)\)/.test(lg) && /await repubLaisses\(u\)/.test(lg), 'P3 — la liste du panneau ne garde que les prouvées, moins celles qu’il a laissées', lg.trim().slice(0, 200));
  // P4 — « Non, laisser »
  c.ongletCarte = () => ({ url: 'https://www.vinted.fr/', id: 7 });
  c.compteConnecte = async () => UID;
  const r = typeof c.repubLaisser === 'function' ? await c.repubLaisser({ id: '7000001' }, { tab: { id: 7, url: 'https://www.vinted.fr/' } }) : null;
  const r2 = typeof c.repubLaisser === 'function' ? await c.repubLaisser({ id: '../x' }, { tab: { id: 7 } }) : null;
  const laisses = typeof c.repubLaisses === 'function' ? await c.repubLaisses(UID) : null;
  const autre = typeof c.repubLaisses === 'function' ? await c.repubLaisses('222') : null;
  dit(r && r.ok === true && laisses && laisses.has('7000001') && laisses.size === 1 && autre && autre.size === 0 && r2 && r2.ok === false, '« Non, laisser » garde CETTE annonce, sur CE compte, sans confirmation ; un identifiant quelconque est refusé', JSON.stringify({ r, r2, l: laisses && [...laisses] }));
  const routeur = /msg\.action === 'repubLaisser'\) \{ repubLaisser\(msg, sender\)/.test(brut);
  dit(routeur, 'P4b — le message du panneau `repubLaisser` est routé');
}

function mutations() {
  console.log('\n— mutations (chacune doit rougir)');
  const src0 = fs.readFileSync(SRC, 'utf8');
  const MUT = [
    ['l’ancienne encore en ligne compte comme « pas finie » (la règle d’avant)', "x.cachee === true && !x.enVol && x.derniere === 'supprimee'", '!x.enVol'],
    ['une mise en ligne sans réponse compte comme prouvée', "x.cachee === true && !x.enVol && x.derniere === 'supprimee'", "x.cachee === true && x.derniere === 'supprimee'"],
    ['la liste du panneau sans la preuve (comme avant)', 'repubAFinir.filter((x) => repubAFinirProuve(x) && !laisses.has(String(x.id)) && x.id !== enCours)', "repubAFinir.filter((x) => x.geste === 'reprendre' && !laisses.has(String(x.id)) && x.id !== enCours)"],
    ['« Non, laisser » oublié', 'repubAFinir.filter((x) => repubAFinirProuve(x) && !laisses.has(String(x.id)) && x.id !== enCours)', 'repubAFinir.filter((x) => repubAFinirProuve(x) && x.id !== enCours)'],
    ['une photo embarquée rendue', "photo: /^https:\\/\\/[^\\s\"'<>]{1,500}$/.test(String(x.ph || '')) ? String(x.ph) : ''", "photo: String(x.ph || '')"],
  ];
  for (const [nom, a, b] of MUT) {
    if (!src0.includes(a)) { dit(false, `mutation « ${nom} » : le texte visé existe`, a); continue; }
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'repub-preuve-')); const p = path.join(d, 'background.js');
    fs.writeFileSync(p, src0.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--src', p], { encoding: 'utf8', timeout: 120000 });
    dit(r.status !== 0, `mutation « ${nom} » ⇒ rouge`, (r.stdout || '').split('\n').filter((s) => /❌/.test(s)).slice(0, 2).join(' | '));
    fs.rmSync(d, { recursive: true, force: true });
  }
}

(async () => {
  console.log('audit-repub-afinir-preuve');
  try { await principal(); } catch (e) { dit(false, 'l’audit a tourné', e && e.stack); }
  if (process.argv.includes('--mutation')) mutations();
  console.log(`\n${ko ? '❌' : '✅'} audit-repub-afinir-preuve : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
