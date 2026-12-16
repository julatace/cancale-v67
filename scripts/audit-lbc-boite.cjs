#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA BOÎTE LEBONCOIN (13 déc., extension 5.643)
//  Julien : « les messages … tout capter bien sur Le Bon Coin ».
//
//  Avant : Messages ne montrait que les conversations OUVERTES sur leboncoin.fr
//  (`lbc_fil_*`) ; la liste de la messagerie (`messaging-items-api/v3/conversations`)
//  ne servait qu'à la veille, et partait ENTIÈRE en `lbcraw` (ses aperçus passent
//  `AD_HINT`). Ce banc EXÉCUTE le vrai code (fonctions extraites du fichier) :
//    A. lbc-inject.js : la LISTE vue par la page part en `lbcboite` au nom du compte de
//       CE document (sans compte ⇒ rien) ; le détail d'une conversation part encore en
//       `lbcconvtx` ; aucune réponse `messaging-items-api` n'atteint le relais brut ;
//    B. lbc-relay.js : `lbcboite` relayé (action `lbcBoite`) ;
//    C. background.js : `fusionBoiteLbc` — une conversation neuve s'ajoute, une liste
//       plus courte n'efface rien, une plus ancienne n'écrase pas, celle d'un AUTRE compte
//       n'est jamais réécrite, rien de neuf ⇒ aucune écriture, 300 au plus ; le message
//       `lbcBoite` exige le compte de l'onglet ; la veille range aussi la boîte ;
//    D. src/leboncoin/boiteLbc.js : la fusion dans les fils (ajout n = 0, aperçu plus
//       récent, « de toi » plus su, boîte illisible ⇒ fils seuls, fils illisibles ⇒ null) ;
//    E. les deux écrans (Messages · Leboncoin et « Tous ») lisent la boîte.
//  Données inventées (dépôt public). `--src DOSSIER` : une autre copie du dépôt.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm');
const i = process.argv.indexOf('--src');
const R = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:\\'"`])\/\/.*$/, '$1')).join('\n');
let ok = 0, ko = 0;
const t = (c, m) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m); } };

// ── A. lbc-inject.js ──
const inj = lire('vinted-sync-extension/lbc-inject.js');
const deb = inj.indexOf('const RE_UUID_LBC'), fin = inj.indexOf('// L\'ORDRE `lecture`');
const posts = [];
let moi = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
let ctx = null;
if (deb > 0 && fin > deb) {
  ctx = { posts, URL, location: { origin: 'https://www.leboncoin.fr' }, post: (o) => posts.push(o), moiLbc: () => moi, JSON, Date, Number, String, Array, Object };
  try { vm.runInNewContext(inj.slice(deb, fin) + '\nthis.noteParite526 = noteParite526; this.convsLbc = convsLbc;', ctx); } catch (e) { ctx = null; console.log('   (inject : ' + e.message + ')'); }
}
const liste = JSON.stringify({ conversations: [
  { conversation_id: 'conv-0001', last_message_sent_at: '2026-12-12T10:00:00Z', last_message_preview: 'Bonjour, toujours dispo ?', unseen_counter: 1, item: { id: 1234567, subject: 'Baskets blanches 42' }, partners: [{ id: 'ffffffff-0000-1111-2222-333333333333', name: 'Inventé' }] },
  { conversation_id: 'conv-0002', last_message_sent_at: '2026-12-11T09:00:00Z', last_message_preview: 'Merci !', unseen_counter: 0, item: { id: 7654321, subject: 'Veste' }, partners: [] },
] });
const URL_LISTE = 'https://api.leboncoin.fr/api/messaging-items-api/v3/conversations?limit=20';
if (ctx && typeof ctx.noteParite526 === 'function') {
  posts.length = 0; ctx.noteParite526(URL_LISTE, liste);
  const b = posts.find((p) => p.kind === 'lbcboite');
  t(!!b && b.convs.length === 2 && b.moi === moi, 'A1 la LISTE vue par la page part en `lbcboite` (2 conversations, compte du document)');
  t(!!b && b.convs[0].conv === 'conv-0001' && b.convs[0].nonLu === true && b.convs[0].item === '1234567' && b.convs[0].titre === 'Baskets blanches 42', 'A2 conversation, non lu, annonce et titre pris champ par champ');
  t(!!b && !JSON.stringify(b).includes('Inventé'), 'A3 aucun nom de personne ne part');
  posts.length = 0; moi = ''; ctx.noteParite526(URL_LISTE, liste); moi = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
  t(!posts.some((p) => p.kind === 'lbcboite'), 'A4 compte du document pas su ⇒ rien ne part');
  posts.length = 0; ctx.noteParite526('https://api.leboncoin.fr/api/messaging-items-api/v3/conversations/conv-0001', JSON.stringify({ item: { id: 1234567 } }));
  t(posts.some((p) => p.kind === 'lbcconvtx') && !posts.some((p) => p.kind === 'lbcboite'), 'A5 le détail d\'une conversation reste `lbcconvtx`');
  posts.length = 0; ctx.noteParite526('https://api.leboncoin.fr/api/autre/v3/conversations', liste);
  t(!posts.length, 'A6 une autre adresse ne part pas en `lbcboite`');
} else { t(false, 'A1-A6 noteParite526 introuvable ou ne s\'exécute pas'); }
{
  const s = sansCommentaires(inj);
  const garde = s.search(/if \(\/\\\/api\\\/messaging-items-api\\\/\/i\.test\(url\)\) return;/);
  const brut = s.indexOf("post({ kind: 'lbcraw', url, body: text })");
  const note = s.indexOf('noteParite526(url, text)');
  t(garde > note && note > 0 && brut > garde, 'A7 une réponse `messaging-items-api` s\'arrête AVANT le relais brut `lbcraw` (et après sa lecture champ par champ)');
}

// ── B. lbc-relay.js ──
const rel = sansCommentaires(lire('vinted-sync-extension/lbc-relay.js'));
t(/d\.kind === 'lbcboite'[^\n]*action: 'lbcBoite'/.test(rel), 'B1 le relais transmet `lbcboite` (action `lbcBoite`)');

// ── C. background.js ──
const bg = lire('vinted-sync-extension/background.js');
const f0 = bg.indexOf('const LBC_BOITE_MAX'), f1 = bg.indexOf('async function storeLbcBoite');
let fus = null;
if (f0 > 0 && f1 > f0) { try { const c = { Date, JSON, Number, String, Array, Object }; vm.runInNewContext(bg.slice(f0, f1) + '\nthis.f = fusionBoiteLbc;', c); fus = c.f; } catch (e) { console.log('   (fond : ' + e.message + ')'); } }
if (fus) {
  const A = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', B = 'bbbbbbbb-bbbb-cccc-dddd-eeeeeeeeeeee';
  const x = (conv, at, apercu, o = {}) => ({ conv, at: Date.parse(at), apercu, nonLu: false, titre: 'T', item: '1234567', ...o });
  const c1 = fus({}, A, [x('conv-0001', '2026-12-12T10:00:00Z', 'un'), x('conv-0002', '2026-12-11T10:00:00Z', 'deux')]);
  t(c1 && Object.keys(c1).length === 2 && c1['conv-0001'].compte === A && c1['conv-0001'].date === '2026-12-12T10:00:00.000Z', 'C1 deux conversations neuves rangées (compte, date ISO)');
  const c2 = fus(c1, A, [x('conv-0001', '2026-12-12T10:00:00Z', 'un')]);
  t(c2 === null, 'C2 une liste plus courte, rien de neuf ⇒ aucune écriture, rien d\'effacé');
  const c3 = fus(c1, A, [x('conv-0001', '2026-12-10T10:00:00Z', 'vieux')]);
  t(c3 === null, 'C3 un aperçu plus ancien n\'écrase pas celui rangé');
  const c4 = fus(c1, B, [x('conv-0001', '2026-12-13T10:00:00Z', 'autre compte')]);
  t(c4 === null, 'C4 la conversation d\'un AUTRE compte n\'est jamais réécrite');
  const c5 = fus(c1, A, [x('conv-0001', '2026-12-13T10:00:00Z', 'nouveau', { nonLu: true })]);
  t(c5 && c5['conv-0001'].apercu === 'nouveau' && c5['conv-0001'].nonLu === true && c5['conv-0002'], 'C5 un message plus récent remplace l\'aperçu, le reste demeure');
  const c6 = fus({}, A, [x('../x', '2026-12-13T10:00:00Z', 'a'), x('conv-0003', 'pas une date', 'b')]);
  t(c6 === null, 'C6 identifiant ou date invalides ⇒ rien');
  const gros = {}; for (let k = 0; k < 300; k++) gros['c-' + String(k).padStart(4, '0')] = { compte: A, date: new Date(Date.UTC(2026, 0, 1) + k * 60000).toISOString(), apercu: '', nonLu: null, titre: '', annonce: '' };
  const c7 = fus(gros, A, [x('conv-neuve', '2026-12-13T10:00:00Z', 'n')]);
  t(c7 && Object.keys(c7).length === 300 && c7['conv-neuve'] && !c7['c-0000'], 'C7 300 au plus : la plus ancienne part');
} else { t(false, 'C1-C7 fusionBoiteLbc introuvable ou ne s\'exécute pas'); }
{
  // Le fichier du fond brut : retirer les `/* */` y couperait des expressions régulières (`\/*`).
  const s = bg;
  const m = /if \(msg\.action === 'lbcBoite'\) \{([\s\S]{0,900}?)\n {10}\}/.exec(s);
  t(!!m && /compteOngletLbc\(sender\.tab\.id\)/.test(m[1]) && /String\(msg\.moi \|\| ''\)\.toLowerCase\(\) !== String\(compteOnglet\)\.toLowerCase\(\)/.test(m[1]) && /frameId > 0/.test(m[1]) && /storeLbcBoite\(compteOnglet, msg\.convs\)/.test(m[1]), 'C8 `lbcBoite` : cadre principal leboncoin.fr, compte de l\'onglet = compte du document, sinon rien');
  const v = /async function veilleUnSite[\s\S]*?\n\}/.exec(s);
  t(!!v && /site === 'leboncoin'\) await storeLbcBoite\(String\(compte\), r\.convs\)/.test(v[0]), 'C9 la veille (ordinateur allumé) range aussi la boîte');
  const st = /async function storeLbcBoite[\s\S]*?\n\}/.exec(s);
  t(!!st && /modifierLigneCas\('lbc_boite'/.test(st[0]) && /lbcSansSessionVrm\(\)/.test(st[0]), 'C10 rangée par comparer-et-échanger (`lbc_boite`), jamais sans session VRM');
}

// ── D. src/leboncoin/boiteLbc.js ──
(async () => {
  let M = null;
  try { M = await import(path.join(R, 'src/leboncoin/boiteLbc.js')); } catch (_) { M = null; }
  if (M && typeof M.filsAvecBoiteLbc === 'function') {
    const boite = [{ c: { 'conv-0001': { compte: 'u1', date: '2026-12-13T10:00:00Z', apercu: 'récent', nonLu: true, titre: 'Baskets', annonce: '1234567' },
      'conv-0002': { compte: 'u1', date: '2026-12-10T10:00:00Z', apercu: 'jamais ouverte', nonLu: false, titre: 'Veste', annonce: '' },
      'conv-0003': { compte: 'u2', date: '2026-12-13T10:00:00Z', apercu: 'autre', nonLu: true } } }];
    const fils = [{ id: 'lbc_fil_conv-0001', conv: 'conv-0001', n: '4', da: '2026-12-12T10:00:00Z', ap: 'ancien', dm: 'true', compte: 'u1' },
      { id: 'lbc_fil_conv-0003', conv: 'conv-0003', n: '2', da: '2026-12-12T10:00:00Z', ap: 'fil', dm: 'false', compte: 'u9' }];
    const r = M.filsAvecBoiteLbc(fils, boite);
    const d = (c) => r.find((x) => x.conv === c);
    t(r.length === 3 && d('conv-0002') && d('conv-0002').n === '0' && d('conv-0002').ap === 'jamais ouverte', 'D1 une conversation jamais ouverte apparaît (n = 0, aperçu de la liste)');
    t(d('conv-0001').ap === 'récent' && d('conv-0001').dm === null && d('conv-0001').nonLu === true && d('conv-0001').n === '4', 'D2 un message plus récent : aperçu de la boîte, « de toi » plus su, non lu');
    t(d('conv-0003').ap === 'fil' && d('conv-0003').dm === 'false', 'D3 un fil d\'un autre compte n\'est pas touché');
    const r2 = M.filsAvecBoiteLbc(fils, null);
    t(r2 === fils, 'D4 boîte illisible ⇒ les fils seuls, tels quels');
    t(M.filsAvecBoiteLbc(null, boite) === null, 'D5 fils illisibles ⇒ null (jamais une liste vide)');
    const r3 = M.filsAvecBoiteLbc([{ conv: 'conv-0001', n: '4', da: '2026-12-14T10:00:00Z', ap: 'plus récent', dm: 'true', compte: 'u1' }], boite);
    t(r3[0].ap === 'plus récent' && r3[0].dm === 'true' && r3[0].nonLu === undefined, 'D6 boîte plus ancienne que le fil : rien n\'est remplacé (ni le « non lu »)');
  } else { t(false, 'D1-D6 src/leboncoin/boiteLbc.js introuvable'); }

  // ── E. les écrans ──
  const ml = sansCommentaires(lire('src/ecrans/MessagesLeboncoin.jsx')), ft = sansCommentaires(lire('src/ecrans/FilsTous.jsx'));
  t(/REQ_BOITE_LBC/.test(ml) && /filsAvecBoiteLbc\(/.test(ml), 'E1 Messages · Leboncoin lit la boîte');
  t(/REQ_BOITE_LBC/.test(ft) && /filsAvecBoiteLbc\(/.test(ft), 'E2 Messages « Tous » lit la boîte');
  t(/<FilLeboncoin[^>]*annonce=\{!!conv\.apercu\}/.test(ft), 'E3 « Tous » : une conversation pas encore ouverte dit « pas encore lue · Relire », jamais « — »');
  const fu = sansCommentaires(lire('src/filUnique.js'));
  t(/export function convLeboncoin[\s\S]{0,600}nonLu: f\.nonLu/.test(fu), 'E4 le fil unique porte le « non lu » de la boîte');
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
