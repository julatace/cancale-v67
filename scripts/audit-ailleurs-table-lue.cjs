#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « VENDU AILLEURS » JAMAIS COMPTÉ EN DOUBLE AVANT LA TABLE (4 déc., chasse chiffres)
//          node scripts/audit-ailleurs-table-lue.cjs [--mutation=garde|evenement|deps]
// ════════════════════════════════════════════════════════════════════════════
// `ventesAilleursDe` retire des ventes « vendu ailleurs » celles dont l'annonce a AUSSI
// une vente Vinted, par l'identité transaction → annonce (`_txnItemConnu`). Tant que
// `fetchTxnItemIds` n'avait pas tourné, la table valait {} : la même paire était comptée
// deux fois (une ligne Vinted + une ligne « Ailleurs ») dans Vendu, le CA, l'URSSAF ; et
// les useMemo ne dépendant pas de la table, le double compte restait affiché après son
// arrivée. Cet audit EXÉCUTE les vraies déclarations d'App.jsx (`fetchTxnItemIds`,
// `ventesAilleursDe`, `useTxnItemVer`) sur des données INVENTÉES, puis vérifie que CHAQUE
// useMemo qui appelle `ventesAilleursDe` dépend du numéro de `useTxnItemVer()`.
// `--mutation=…` réaffaiblit la règle dans une copie : rouge exigé.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const muter = (txt, avant, apres) => { if (!txt.includes(avant)) { console.log('❌ mutation impossible : motif absent — ' + avant.slice(0, 90)); process.exit(2); } return txt.replace(avant, apres); };

const FICHIERS = ['src/App.jsx', 'src/ecrans/Compta.jsx', 'src/ecrans/Comptabilite.jsx'];
const src = {}; for (const f of FICHIERS) src[f] = lire(f);
if (MUT === 'garde') src['src/App.jsx'] = muter(src['src/App.jsx'], '((_txnItemLu || !Array.isArray(vinted) || !vinted.length) ?', '((true) ?');
else if (MUT === 'evenement') src['src/App.jsx'] = muter(src['src/App.jsx'], "try { window.dispatchEvent(new Event('vrm:txn-item')); }", 'try { }');
else if (MUT === 'deps') src['src/ecrans/Compta.jsx'] = muter(src['src/ecrans/Compta.jsx'], 'excluAutre, decAilleurs, txnVer]);', 'excluAutre, decAilleurs]);');
else if (MUT) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }

(async () => {
  const parser = require('@babel/parser');
  const app = src['src/App.jsx'];
  const ast = parser.parse(app, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const NOMS = ['_txnItemConnu', '_txnItemLu', '_txnItemVer', '_txnItemEnCours', 'fetchTxnItemIds', 'ventesAilleursDe', 'useTxnItemVer'];
  const decl = {};
  for (const n of ast.program.body) {
    const d0 = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    if (!d0 || d0.type !== 'VariableDeclaration') continue;
    for (const d of d0.declarations) if (d.id && NOMS.includes(d.id.name) && !decl[d.id.name]) decl[d.id.name] = d0.kind + ' ' + app.slice(d.start, d.end) + ';';
  }
  for (const n of NOMS) dit(!!decl[n], n + ' existe dans App.jsx');
  if (!decl.fetchTxnItemIds || !decl.ventesAilleursDe) { console.log(`\n❌ audit-ailleurs-table-lue : ${ko} rouge(s)`); process.exit(1); }
  // Un arbre d'avant (sans drapeau ni hook) : le comportement est jugé quand même (A1 doit y être rouge).
  for (const n of ['_txnItemLu', '_txnItemVer', '_txnItemEnCours']) if (!decl[n]) decl[n] = `let ${n};`;
  if (!decl.useTxnItemVer) decl.useTxnItemVer = 'const useTxnItemVer = () => 0;';

  const VA = await import('file://' + path.join(R, 'src', 'venteAilleurs.js'));
  const RG = await import('file://' + path.join(R, 'api', '_lib', 'ventes-regle.js'));
  const evts = [];
  const ecoutes = {};
  const ctx = vm.createContext({
    ventesAilleursPour: VA.ventesAilleursPour, classifyOrderStatus: RG.classifyOrderStatus, CYCLE_DECISIONS: 'vrm_cycle_decisions',
    __dec: {}, __rows: null, TXN_ETATS_LU: undefined, noterEtatsTxn: () => {},
    Event: class { constructor(t) { this.type = t; } },
    window: { dispatchEvent: (e) => { evts.push(e.type); (ecoutes[e.type] || []).forEach((f) => f()); }, addEventListener: (t, f) => { (ecoutes[t] = ecoutes[t] || []).push(f); }, removeEventListener: () => {} },
    Promise, Set, Object, Number, Date, isFinite, Math, String, Array,
  });
  ctx.lireObjet = () => ctx.__dec;
  ctx.lireTxnMeta = async () => ctx.__rows;
  // Un faux React minimal : l'état et l'effet du hook, exécutés pour de vrai.
  ctx.__etat = []; ctx.useState = (v0) => { const i = ctx.__etat.length; ctx.__etat.push(v0); return [v0, (v) => { ctx.__etat[i] = v; }]; };
  ctx.useEffect = (fn) => { fn(); };
  vm.runInContext(NOMS.map((n) => decl[n]).join('\n') + '\nthis.F = fetchTxnItemIds; this.VAD = ventesAilleursDe; this.HOOK = useTxnItemVer; this.lu = () => _txnItemLu; this.ver = () => _txnItemVer;', ctx);

  ctx.__dec = {
    '9001': { choix: 'vendu-main', numero: '124', montant: 45, date: '2026-11-15' },
    '9002': { choix: 'vendu-main', numero: '125', montant: 80, date: '2026-11-20' },   // vendue AUSSI sur Vinted (tx 900)
  };
  const vinted = [{ transaction_id: 900, status: 'Commande finalisée', price: { amount: '80.0' }, date: '2026-11-19T10:00:00Z', _acc: { vinted_user_id: '111' } }];
  const ids = (l) => l.map((x) => x.id).sort().join(',');

  // A1 — table pas encore lue, une vente Vinted à côté : la paire 9002 n'est JAMAIS comptée deux fois.
  const avant = ctx.VAD(vinted);
  dit(!avant.some((x) => x.id === '9002'), 'A1 table pas lue + ventes Vinted ⇒ la paire vendue aussi sur Vinted n’est pas comptée en « ailleurs »', ids(avant) || '(aucune)');
  // A2 — sans liste Vinted (rien à retirer), les décisions comptent.
  dit(ids(ctx.VAD(null)) === '9001,9002' && ids(ctx.VAD([])) === '9001,9002', 'A2 aucune vente Vinted à côté ⇒ les ventes « ailleurs » comptent', ids(ctx.VAD(null)));
  // A3 — une lecture ratée (null) ne vaut pas une table lue.
  ctx.__rows = null; await ctx.F();
  dit(!ctx.lu() && !ctx.VAD(vinted).some((x) => x.id === '9002') && !evts.length, 'A3 lecture ratée ⇒ toujours « pas lue », aucun évènement', JSON.stringify(evts));
  // A4 — le hook : monté, il lance la lecture et se met à jour quand la table arrive.
  ctx.__rows = [{ tx: '900', item: '9002', s: 450, ss: '' }];
  ctx.__etat = [];
  const v0 = ctx.HOOK();
  await new Promise((r) => setTimeout(r, 20));
  dit(ctx.lu() && evts.includes('vrm:txn-item') && ctx.__etat[0] !== v0 && ctx.__etat[0] === ctx.ver(), 'A4 useTxnItemVer lance la lecture ; la table arrivée ⇒ évènement `vrm:txn-item` et numéro changé', JSON.stringify({ v0, v: ctx.__etat[0], evts }));
  // A5 — table lue : 9001 compte, 9002 (vendue sur Vinted) jamais.
  dit(ids(ctx.VAD(vinted)) === '9001', 'A5 table lue ⇒ « ailleurs » = 9001 seule (45 €), la paire vendue sur Vinted une seule fois', ids(ctx.VAD(vinted)));

  // B — chaque useMemo qui appelle `ventesAilleursDe` dépend du numéro de la table.
  for (const f of FICHIERS) {
    const s = src[f];
    const a = parser.parse(s, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
    const nomsVer = new Set();
    const memos = [];
    (function marche(n) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'VariableDeclarator' && n.init && n.init.type === 'CallExpression' && n.init.callee.type === 'Identifier' && n.init.callee.name === 'useTxnItemVer' && n.id.type === 'Identifier') nomsVer.add(n.id.name);
      if (n.type === 'CallExpression') {
        const c = n.callee; const nom = c.type === 'Identifier' ? c.name : (c.type === 'MemberExpression' && c.property ? c.property.name : '');
        // (1er janv.) `siOuvert(ouvert, [deps])` (src/siOuvert.js) : les mêmes dépendances, neutres tant que l'écran est fermé.
        const _d = n.arguments[1]; const aDeps = _d && _d.type === 'CallExpression' && _d.callee.name === 'siOuvert' ? _d.arguments[1] : _d;
        if (nom === 'useMemo' && n.arguments.length >= 2 && /\bventesAilleursDe\(/.test(s.slice(n.arguments[0].start, n.arguments[0].end))) memos.push({ ligne: n.loc.start.line, deps: aDeps.type === 'ArrayExpression' ? aDeps.elements.filter((e) => e && e.type === 'Identifier').map((e) => e.name) : [] });
      }
      for (const k of Object.keys(n)) { if (k === 'loc') continue; const v = n[k]; if (Array.isArray(v)) v.forEach(marche); else if (v && typeof v.type === 'string') marche(v); }
    })(a.program);
    const manquants = memos.filter((m) => !m.deps.some((d) => nomsVer.has(d)));
    dit(memos.length > 0 && !manquants.length, `B ${f} : ${memos.length} calcul(s) appelant ventesAilleursDe, chacun refait quand la table arrive`, manquants.map((m) => 'ligne ' + m.ligne).join(', '));
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-ailleurs-table-lue : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
