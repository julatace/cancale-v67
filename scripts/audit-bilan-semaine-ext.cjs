#!/usr/bin/env node
// audit-bilan-semaine-ext (23 déc., ext. 5.779 `bilansemaine`) — « BILAN DE LA SEMAINE » (idée 1 validée par Julien).
// « Cette semaine : N republications, M messages aux favoris, V ventes, dont X après un message ou une republication. »
//  B1. le bloc <bilan-semaine-regle> est le même dans src/bilanSemaine.js et background.js (--recopie le recopie) ;
//  B2. la règle, sur une semaine INVENTÉE dont on connaît la réponse : 50 annonces au même titre, une seule reliée par
//      identité ; le message à un AUTRE membre, sur une autre annonce, 15 jours avant, après la vente : jamais compté ;
//      l'ancienne annonce d'une republication : non ; une vente qui coche les deux : une fois ; acheteur pas lu : à part ;
//      « pas su » ⇒ null, jamais 0 ; liste incomplète ⇒ « au moins » ;
//  B3. le VRAI background.js (`_fond-vm.cjs`, fausse base à la vraie forme : lignes de tous les navigateurs, commandes
//      vendues, transactions projetées, preuve des ventes) : `bilanSemaineTick` écrit `vrm_semaine_{uid}` avec les nombres
//      attendus ; lecture ratée ⇒ null ; deux navigateurs ⇒ un envoi compté une fois ; calcul espacé de 30 min ;
//  B4. le panneau (`vrm-badge.js`) écrit la phrase depuis `site.semaine`, « — » pour un nombre pas su, « au moins » ;
//  B5. l'app (`bilanDesComptes`) : additionne les comptes sélectionnés, écarte une ligne d'une autre semaine ou périmée,
//      « au moins » quand un compte manque, rien de lu ⇒ null ;
//  --prouve : chaque règle réaffaiblie dans une copie ⇒ rouge.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const F_REGLE = path.join(R, 'src/bilanSemaine.js'), F_BG = path.join(R, 'vinted-sync-extension/background.js');
const DEB = '// <bilan-semaine-regle>', FIN = '// </bilan-semaine-regle>';
const bloc = (t) => { const i = t.indexOf(DEB), j = t.indexOf(FIN); return i < 0 || j < 0 ? null : t.slice(i, j + FIN.length); };
if (process.argv.includes('--recopie')) {
  const b = bloc(fs.readFileSync(F_REGLE, 'utf8')); const bg = fs.readFileSync(F_BG, 'utf8'); const v = bloc(bg);
  if (!b || !v) { console.log('❌ bloc introuvable'); process.exit(1); }
  fs.writeFileSync(F_BG, bg.replace(v, () => b)); console.log('✅ bloc recopié'); process.exit(0);
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const J = 864e5;

(async () => {
  const BG = fs.readFileSync(F_BG, 'utf8');
  const bR = bloc(fs.readFileSync(F_REGLE, 'utf8')), bB = bloc(BG);
  dit(!!bR && bR === bB, 'B1 le bloc <bilan-semaine-regle> est le même dans la règle et le fond');
  const M = await import('file://' + F_REGLE + '?t=' + Date.now());
  // Mercredi 23 déc. 2026, 15 h : lundi 21 à minuit.
  const NOW = new Date(2026, 11, 23, 15, 0).getTime();
  const LUN = new Date(2026, 11, 21).getTime();
  dit(M.bsDebutSemaine(NOW) === LUN && M.bsDebutSemaine(new Date(2026, 11, 27, 23).getTime()) === LUN && M.bsDebutSemaine(new Date(2026, 11, 28, 0, 1).getTime()) === new Date(2026, 11, 28).getTime(), 'B2 la semaine va du lundi 0 h au lundi suivant (dimanche soir dedans, lundi matin dans la suivante)');
  // ── La semaine inventée ──
  // Annonces 1000..1049 : même titre (« Nike Air Max 90 ») — le titre n'est JAMAIS une identité.
  const envois = [
    { t: LUN + 1 * J, i: '1001', a: '501' },            // → vente 1001 à 501 le mardi : COMPTÉE (message)
    { t: LUN + 1 * J, i: '1002', a: '777' },            // message à 777, vente 1002 à 502 : NON (autre membre)
    { t: LUN + 1 * J, i: '1099', a: '503' },            // message à 503 sur 1099, vente 1003 à 503 : NON (autre annonce)
    { t: LUN - 16 * J, i: '1004', a: '504' },           // 16 jours avant la vente du mardi : NON (hors 14 j) — et hors semaine
    { t: LUN + 2 * J + 3600000, i: '1005', a: '505' },  // APRÈS la vente 1005 : NON
    { t: LUN - 3 * J, i: '1006', a: '506' },            // semaine d'avant, 3+1 j avant la vente : COMPTÉE (message), hors M
    { t: LUN + 1 * J, i: '1007', a: '507' },            // message ET republication sur 1007 : une fois
    { t: LUN + 1 * J, i: '1008', a: '508' },            // acheteur de la vente pas lu : à part (aVerifier)
  ];
  const republications = [
    { t: LUN + 1 * J, a: '9001', b: '1010' },           // nouvelle annonce 1010 vendue : COMPTÉE (republication)
    { t: LUN + 1 * J, a: '1011', b: '9002' },           // l'ANCIENNE (1011) vendue : NON
    { t: LUN + 1 * J, a: '9003', b: '1007' },           // 1007 : déjà comptée par le message, une fois
    { t: LUN - 20 * J, a: '9004', b: '1012' },          // 20 j avant : NON
  ];
  const ventes = [
    { tx: 't1', ts: LUN + 1 * J + 7200000, item: '1001', acheteur: '501' },
    { tx: 't2', ts: LUN + 2 * J, item: '1002', acheteur: '502' },
    { tx: 't3', ts: LUN + 2 * J, item: '1003', acheteur: '503' },
    { tx: 't4', ts: LUN + 1 * J, item: '1004', acheteur: '504' },
    { tx: 't5', ts: LUN + 2 * J, item: '1005', acheteur: '505' },
    { tx: 't6', ts: LUN + 1 * J, item: '1006', acheteur: '506' },
    { tx: 't7', ts: LUN + 2 * J, item: '1007', acheteur: '507' },
    { tx: 't8', ts: LUN + 2 * J, item: '1008', acheteur: '' },
    { tx: 't10', ts: LUN + 2 * J, item: '1010', acheteur: '510' },
    { tx: 't11', ts: LUN + 2 * J, item: '1011', acheteur: '511' },
    { tx: 't12', ts: LUN + 2 * J, item: '1012', acheteur: '512' },
    { tx: 'tv', ts: LUN - 1 * J, item: '1001', acheteur: '501' },   // vente de la semaine d'avant : hors V
  ];
  const b = M.bilanSemaine({ envois, republications, ventes, ventesCompletes: true, maintenant: NOW });
  dit(b.messages === 6 && b.republications === 3, 'B2 M = 6 messages partis cette semaine, N = 3 republications (la semaine d’avant ne compte pas)', JSON.stringify([b.messages, b.republications]));
  dit(b.ventes === 11, 'B2 V = 11 ventes prouvées datées de cette semaine', String(b.ventes));
  dit(b.apresMessage === 3 && b.apresRepublication === 2 && b.apres === 4, 'B2 X = 4 : 1001 et 1006 (message au même membre, même annonce, ≤ 14 j), 1010 (nouvelle annonce), 1007 une fois', JSON.stringify([b.apresMessage, b.apresRepublication, b.apres]));
  dit(b.aVerifier === 1 && b.apresAuMoins === true && b.auMoins === false, 'B2 acheteur pas lu : jamais compté, nommé à part (« au moins »)', JSON.stringify([b.aVerifier, b.apresAuMoins]));
  const sans = M.bilanSemaine({ envois: null, republications, ventes: null, maintenant: NOW });
  dit(sans.messages === null && sans.ventes === null && sans.apres === null && sans.republications === 3, 'B2 « pas su » ⇒ null (« — »), jamais 0', JSON.stringify(sans));
  const inc = M.bilanSemaine({ envois, republications, ventes, ventesCompletes: false, maintenant: NOW });
  dit(inc.auMoins === true && inc.apresAuMoins === true, 'B2 liste des ventes qui ne remonte pas au lundi ⇒ « au moins »');
  const vide = M.bilanSemaine({ envois: [], republications: [], ventes: [], maintenant: NOW });
  dit(vide.messages === 0 && vide.ventes === 0 && vide.apres === 0 && vide.apresAuMoins === false, 'B2 rien fait, rien vendu, tout lu ⇒ 0 (un vrai zéro, lu)');

  // ── B3 — le vrai background.js ──
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111';
  const ventesBase = ventes.filter((v) => v.tx !== 'tv');
  const lignesDe = (opts = {}) => {
    const L = {};
    L[`favoris_reponses_${UID}_aaaaaaaaaaaaaaaa`] = { uid: UID, e: envois.slice(0, 4).map((e) => ({ ...e, k: 'a1' })) };
    L[`favoris_reponses_${UID}_bbbbbbbbbbbbbbbb`] = { uid: UID, e: envois.slice(3).map((e) => ({ ...e, k: 'a2' })) };   // 1004 dans les deux : une fois
    L[`favoris_reponses_222_cccccccccccccccc`] = { uid: '222', e: [{ t: LUN + J, i: '1003', a: '503' }] };            // un AUTRE compte : jamais
    L[`journal_vrm_${UID}_aaaaaaaaaaaaaaaa`] = { e: republications.map((r) => ({ s: 'republiee', ...r })).concat([{ s: 'baisse_prix', t: LUN + J, a: '1003' }]) };
    const orders = [...ventesBase, { tx: 'tv', ts: LUN - J }, { tx: 'tz', ts: LUN - 2 * J }].map((v, i) => ({ transaction_id: 7000 + i, date: new Date(v.ts).toISOString(), title: 'Nike Air Max 90' }));
    L[`harvest_${UID}_orders_sold`] = { capturedAt: new Date(NOW).toISOString(), payload: { my_orders: orders } };
    // Une commande NON prouvée (annulée, conversation) sur 1001 à 501 cette semaine : jamais une vente.
    L[`harvest_${UID}_orders_sold`].payload.my_orders.push({ transaction_id: 7900, date: new Date(LUN + 2 * J).toISOString(), title: 'Nike Air Max 90' });
    L[`harvest_${UID}_txn_7900`] = { capturedAt: new Date(NOW).toISOString(), payload: { transaction: { id: 7900, item_id: 1001, buyer: { id: 501 } } } };
    ventesBase.forEach((v, i) => { L[`harvest_${UID}_txn_${7000 + i}`] = { capturedAt: new Date(NOW).toISOString(), payload: { transaction: { id: 7000 + i, item_id: Number(v.item), buyer: v.acheteur ? { id: Number(v.acheteur), login: 'b' + v.acheteur } : null, title: 'Nike Air Max 90' } } }; });
    return L;
  };
  const monter = (opts = {}) => {
    const L = lignesDe(opts);
    const f = faireFond({ src: opts.src || F_BG, lignes: L, connecte: UID, lectureKO: opts.lectureKO || (() => false) });
    const ventesTx = new Set(ventesBase.map((v, i) => String(7000 + i)));
    f.ctx.lireVentesProuvees = async () => (opts.preuvesKO ? null : { tx: ventesTx, vendus: new Set(ventesBase.map((v) => v.item)) });
    f.ctx.compteConnecte = async () => UID;
    return f;
  };
  // L'horloge du fond : `Date.now()` du vm est la vraie ; on passe `maintenant` et la semaine est calculée sur NOW.
  // (`entreesBilanSemaine` lit `bsDebutSemaine(Date.now())` pour la couverture : on fige Date.now dans le vm.)
  const figer = (f) => { vm.runInContext(`Date.now = () => ${NOW};`, f.ctx); };
  let f = monter(); figer(f);
  let r = await f.ctx.bilanSemaineTick(NOW);
  const l = f.lignes[`vrm_semaine_${UID}`];
  dit(l && l.messages === 6 && l.republications === 3 && l.ventes === 11 && l.apres === 4 && l.apresMessage === 3 && l.apresRepublication === 2 && l.aVerifier === 1 && l.de === LUN, 'B3 vrai fond : `vrm_semaine_111` porte M=6, N=3, V=11, X=4 (deux navigateurs, un envoi une fois ; l’autre compte jamais)', JSON.stringify(l));
  dit(l && l.auMoins === false && !('envois' in l) && !JSON.stringify(l).includes('501'), 'B3 la ligne ne porte que des nombres (aucun identifiant de membre ni d’annonce)', JSON.stringify(l));
  r = await f.ctx.bilanSemaineTick(NOW + 10 * 60000);
  dit(r && r.saute === 'espace', 'B3 recalculé au plus toutes les 30 min', JSON.stringify(r));
  const g = await f.ctx.bilanSemaineGarde(UID, NOW);
  dit(g && g.apres === 4, 'B3 le panneau lit le bilan GARDÉ (aucune lecture à l’ouverture)', JSON.stringify(g && g.apres));
  f = monter({ lectureKO: (u) => /favoris\\?_reponses/.test(String(u))   /* (23 déc.) le motif passe par prefixeLike (le _ échappé) */ }); figer(f);
  await f.ctx.bilanSemaineTick(NOW);
  const l2 = f.lignes[`vrm_semaine_${UID}`];
  dit(l2 && l2.messages === null && l2.apresMessage === null && l2.apres === 2 && l2.apresAuMoins === true, 'B3 envois illisibles ⇒ M = null (« — »), X « au moins » (les republications seules)', JSON.stringify(l2));
  f = monter({ preuvesKO: true }); figer(f);
  await f.ctx.bilanSemaineTick(NOW);
  const l3 = f.lignes[`vrm_semaine_${UID}`];
  dit(l3 && l3.ventes === null && l3.apres === null, 'B3 preuve des ventes pas lue ⇒ V et X = null, jamais une vente devinée', JSON.stringify(l3));

  // ── B4 — le panneau ──
  const BD = fs.readFileSync(path.join(R, 'vinted-sync-extension/vrm-badge.js'), 'utf8');
  const i0 = BD.indexOf('function semaineHtml(b)');
  const corps = i0 > 0 ? BD.slice(i0, BD.indexOf('\n  }\n', i0) + 4) : '';
  let html = null, html2 = null;
  try {
    const UI = { c_semaine: 'S:{r}|{m}|{v}|{x}', c_au_moins: '≥{n}', c_semaine_pq: 'pq{j}' };
    const fab = new Function('TU', 'esc', 'nbFr', corps + '\nreturn semaineHtml;');
    const sh = fab((k, v) => String(UI[k] || k).replace(/\{(\w+)\}/g, (_, x) => (v && v[x] != null ? v[x] : '')), (s) => String(s), (n) => String(n));
    html = sh({ republications: 3, messages: 6, ventes: 11, apres: 4, auMoins: false, apresAuMoins: true, jours: 14 });
    html2 = sh({ republications: 3, messages: null, ventes: null, apres: null, auMoins: false, jours: 14 });
  } catch (e) { html = 'err ' + e.message; }
  dit(/S:3\|6\|11\|≥4/.test(String(html)) && /data-x="4"/.test(String(html)), 'B4 panneau : la phrase vient des nombres du fond, « au moins » quand X est partiel', html);
  dit(/S:3\|—\|—\|—/.test(String(html2)), 'B4 panneau : un nombre pas su s’écrit « — », jamais 0', html2);
  const UIs = fs.readFileSync(path.join(R, 'vinted-sync-extension/vrm-ui.js'), 'utf8');
  dit(['c_semaine', 'c_semaine_pq', 'c_au_moins'].every((k) => new RegExp(`${k}: \\{ fr: '[^']+', en: '[^']+', es: '[^']+', it: '[^']+', de: '[^']+' \\}`).test(UIs)), 'B4 les textes du panneau existent en cinq langues');

  // ── B5 — l'app ──
  const ligneDe = (uid, d) => ({ id: `vrm_semaine_${uid}`, data: { uid, de: LUN, at: new Date(NOW - 3600000).toISOString(), ...d } });
  const L5 = [ligneDe('111', { messages: 6, republications: 3, ventes: 11, apres: 4 }), ligneDe('112', { messages: 2, republications: 0, ventes: 1, apres: 1 }),
    ligneDe('113', { messages: 50, republications: 9, ventes: 9, apres: 9 }),                                                      // compte ÉCARTÉ (pas dans la sélection)
    { id: 'vrm_semaine_114', data: { uid: '114', de: LUN - 7 * J, at: new Date(NOW).toISOString(), messages: 99, ventes: 99, apres: 99, republications: 99 } },   // autre semaine
    { id: 'vrm_semaine_115', data: { uid: '115', de: LUN, at: new Date(NOW - 40 * 3600000).toISOString(), messages: 99, ventes: 99, apres: 99, republications: 99 } }];   // périmée
  const s = M.bilanDesComptes(L5, ['111', '112', '114', '115'], NOW);
  dit(s && s.messages === 8 && s.ventes === 12 && s.apres === 5 && s.republications === 3 && s.comptes === 2 && s.sur === 4 && s.auMoins === true, 'B5 app : 111 + 112 additionnés ; compte écarté, autre semaine, ligne périmée exclus ; « sur 2 de 4 », « au moins »', JSON.stringify(s));
  const s2 = M.bilanDesComptes(L5, ['111', '112'], NOW);
  dit(s2 && s2.auMoins === false && s2.apresAuMoins === false, 'B5 app : tous les comptes sélectionnés ont leur bilan ⇒ pas de « au moins »', JSON.stringify(s2));
  dit(M.bilanDesComptes(null, ['111'], NOW) === null, 'B5 app : rien de lu ⇒ null (« — »)');
  // (29 déc., revue Aujourd'hui) le seul compte n'a pu lire ni ses ventes ni « après » : « — », jamais « au moins 0 » (§5).
  const s3 = M.bilanDesComptes([ligneDe('111', { messages: 8, republications: 3, ventes: null, apres: null })], ['111'], NOW);
  dit(s3 && s3.ventes === null && s3.apres === null && s3.messages === 8, 'B5 app : ventes pas lues sur tous les comptes ⇒ null (« — »), jamais « au moins 0 »', JSON.stringify(s3));
  const JSX = fs.readFileSync(path.join(R, 'src/semaine/BilanSemaine.jsx'), 'utf8');
  dit(/bilanDesComptes\(lignes, comptes/.test(JSX) && /tr\('bs\.phrase'/.test(JSX), 'B5 l’écran écrit la phrase depuis `bilanDesComptes` (une seule source)');

  console.log(`\n${ko ? '❌' : '✅'} audit-bilan-semaine-ext : ${ok} vert(s), ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) prouver();
  else process.exitCode = ko ? 1 : 0;
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exitCode = 1; });

function prouver() {
  const MUT = [
    ['membre ignoré', 'src/bilanSemaine.js', '&& bsId(e.a) === ach && avant(e.t, ts)', '&& avant(e.t, ts)'],
    ['fenêtre ignorée', 'src/bilanSemaine.js', 'const avant = (t, v) => v >= Number(t) && v - Number(t) <= fen;', 'const avant = (t, v) => v >= Number(t);'],
    ['message après la vente', 'src/bilanSemaine.js', 'const avant = (t, v) => v >= Number(t) && v - Number(t) <= fen;', 'const avant = (t, v) => v - Number(t) <= fen;'],
    ['ancienne annonce', 'src/bilanSemaine.js', 'R.some((x) => bsId(x.b) === item', 'R.some((x) => (bsId(x.b) === item || bsId(x.a) === item)'],
    ['compté deux fois', 'src/bilanSemaine.js', 'if (m || r) l1++;', 'if (m) l1++; if (r) l1++;'],
    ['pas su = 0', 'src/bilanSemaine.js', 'messages: E ? E.filter((e) => dans(e.t)).length : null', 'messages: E ? E.filter((e) => dans(e.t)).length : 0'],
    ['app : écarté compté', 'src/bilanSemaine.js', '    if (ids && !ids.includes(m[1])) continue;\n', ''],
    ['app : périmée', 'src/bilanSemaine.js', ' || maintenant - at > BS_FRAIS_MS ||', ' ||'],
    ['fond : autre compte', 'vinted-sync-extension/background.js', "for (const r of fr) if (new RegExp(`^favoris_reponses_${u}_`).test(String(r && r.id || '')) && Array.isArray(r.e))", 'for (const r of fr) if (Array.isArray(r.e))', "id=like.${prefixeLike(`favoris_reponses_${u}_`)}&select", "id=like.${prefixeLike('favoris_reponses_')}&select"],
    ['fond : vente non prouvée', 'vinted-sync-extension/background.js', 'datees.filter((d) => d.ts >= lun && pr.tx.has(d.tx))', 'datees.filter((d) => d.ts >= lun)'],
  ];
  let rouges = 0;
  for (const [nom, fic, avant, apres, avant2, apres2] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-bs-'));
    try {
      for (const x of ['src/bilanSemaine.js', 'src/semaine', 'vinted-sync-extension/background.js', 'vinted-sync-extension/vrm-badge.js', 'vinted-sync-extension/vrm-ui.js']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
      let s = fs.readFileSync(path.join(t, fic), 'utf8');
      if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : ancre introuvable`); continue; }
      s = s.replace(avant, () => apres);
      if (avant2) { if (!s.includes(avant2)) { console.log(`❌ mutation « ${nom} » : 2e ancre introuvable`); continue; } s = s.replace(avant2, () => apres2); }
      fs.writeFileSync(path.join(t, fic), s);
      if (fic.startsWith('src/')) { const bg = fs.readFileSync(path.join(t, 'vinted-sync-extension/background.js'), 'utf8'); const b2 = bloc(s); if (b2) fs.writeFileSync(path.join(t, 'vinted-sync-extension/background.js'), bg.replace(bloc(bg), () => b2)); }
      const r = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 300000 });
      const rouge = r.status !== 0 && /rouge\(s\)/.test(r.stdout || '');
      if (rouge) rouges++;
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'toujours vert'}${rouge ? '  · ' + ((r.stdout || '').split('\n').find((x) => x.startsWith('❌')) || '').slice(0, 120) : ''}`);
    } finally { fs.rmSync(t, { recursive: true, force: true }); }
  }
  console.log(`${rouges === MUT.length ? '✅' : '❌'} --prouve : ${rouges}/${MUT.length} mutations attrapées`);
  process.exitCode = rouges === MUT.length && ko === 0 ? 0 : 1;
}
