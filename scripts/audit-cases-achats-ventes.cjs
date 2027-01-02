#!/usr/bin/env node
// audit-cases-achats-ventes — Julien, 27 déc. : « les colis retirés, mets-les dans les achats ; dans les achats, une catégorie litige et vente annulée ;
// pareil pour les ventes » ; « tous les bordereaux de retour […] c'est de l'argent perdu si on retourne pas à temps ». On EXÉCUTE le vrai background.js
// (scripts/_fond-vm.cjs) et les vraies règles de l'app ; données inventées. `AUDIT_BG=` un autre fond ; `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), SRC = process.env.AUDIT_BG || path.join(R, 'vinted-sync-extension', 'background.js'), UI = fs.readFileSync(path.join(R, 'vinted-sync-extension', 'vrm-badge.js'), 'utf8');
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }, S = { tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 }, OWNER = '11111111-1111-4111-8111-111111111111';
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
const J = 864e5, iso = (n) => new Date(Date.now() + n * J).toISOString(), jour = (n) => iso(n).slice(0, 10);
const O = (tx, status, tus) => ({ transaction_id: tx, conversation_id: tx + 1, item_id: tx + 2, title: 'Basket banc 42', price: { amount: '20.0' }, status, transaction_user_status: tus || 'needs_action', date: iso(-5) });
function monter({ casse = null } = {}) {
  const T = { 1: 'Colis en transit', 2: 'Commande finalisée', 3: 'Commande finalisée', 4: 'Commande livrée !', 5: 'Colis en transit', 6: 'Transaction en litige', 7: 'Transaction en litige', 8: 'Commande annulée', 9: 'Retour initié', 10: 'Transaction en litige', 11: 'Commande livrée !', 12: 'Commande livrée !', 13: 'Commande finalisée', 14: 'Commande livrée !', 15: 'Transaction suspendue - en attente de vérification.' };
  const orders = Object.entries(T).map(([i, s]) => O(700000 + Number(i), s, /finalis/.test(s) ? 'completed' : /annul/.test(s) ? 'failed' : 'needs_action'));
  const lignes = { main: { capturedAt: iso(0) }, [`harvest_${UID}_profile`]: { capturedAt: iso(0), payload: { user: { id: 111, login: 'banc' } } }, [`harvest_${UID}_orders_purchased`]: { capturedAt: iso(0), nItems: orders.length, payload: { my_orders: orders } } };
  const f = faireFond({ src: SRC, lignes, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 404, body: {} }) }), c = f.ctx, v = c.sbGet; c.lus = [];
  // Les scalaires (`meta`), servis par FAMILLE : chacun par son identité (n° de suivi, n° de transaction).
  const su = { 700002: 'XX0000000002', 700004: 'XX0000000004', 700005: 'XX0000000005', 700013: 'XX0000000013' };
  c.sbGet = async (q0) => { const q = String(q0); c.lus.push(q); if (casse && casse(q)) return null;
    if (/_suivi_/.test(q) && /relaisNom/.test(q)) return Object.entries(su).filter(([t]) => q.includes('_suivi_' + t)).map(([t, n]) => ({ id: `harvest_${UID}_suivi_${t}`, nu: n, rn: 'Tabac du banc', tr: 'mondialrelay', lv: t === '700013' ? 'domicile' : 'point' }));
    if (/like\.transp_/.test(q)) return [{ suivi: su[700002], etat: 'retire', etatAt: iso(-3), carrier: 'mondialrelay' }, { suivi: su[700013], etat: 'livre', etatAt: iso(-3) }];
    if (/like\.email_track/.test(q) && /retireLe/.test(q)) return [{ suivi: su[700004], retire: iso(-1), sj: 'Colis retiré' }, { suivi: su[700005], retire: iso(-1), sj: 'Changement de votre point Pickup' }];
    if (/vinted_pickup_done/.test(q)) return [{ pd: {}, co: [], ca: {} }];
    if (/_retours_tiers_t1,/.test(q)) return [{ id: `harvest_${OWNER}_retours_tiers_t3`, r: { 700007: { tx: '700007', limite: jour(3), lien: 'https://exemple.test/b.pdf', transporteur: 'Chronopost' }, 700014: { tx: '700014', limite: jour(4) }, 990001: { tx: '990001', limite: jour(1), lien: 'https://exemple.test/c.pdf', compte: 'compte_achats' } }, c: { 5: { tx: '700012', litige: true, maj: iso(-1) } } }];
    if (/like\.email\\?_?.*bordretour/.test(q) && !/tiers/.test(q)) return [{ tx: '990002', lim: iso(2), pdf: 'true', suivi: 'XX9', sens: 'achat', art: 'Veste banc' }, { tx: '990003', lim: iso(2), pdf: 'true', sens: 'vente' }, { tx: '990004', lim: iso(-60), pdf: 'true', sens: 'achat' }, { tx: '990005', lim: iso(2), pdf: 'true', sens: 'achat' }];
    if (/rembachat/.test(q)) return [{ tx: '990005' }];
    if (/bordretour|retourdemande|_label_/.test(q)) return [];
    return v(q0); };
  return f;
}
(async () => {
  const lire = async (f) => { const r = await f.ctx.carteAchats({}, S).catch((e) => ({ err: String(e && e.stack) })); return { r, m: new Map((((r.groupes || [])[0] || {}).achats || []).map((a) => [a.tx, a])) }; };
  { const { r, m } = await lire(monter()), k = (i) => (m.get(String(700000 + i)) || {}).case;
    dit(m.size === 15 && [...m.values()].every((a) => typeof a.case === 'string' && a.case), 'A1 chaque achat porte UNE case', [...m.values()].map((a) => a.case));
    dit(k(2) === 'retires' && m.get('700002').retrait.source === 'transporteur' && m.get('700002').retrait.ms > 0 && /Tabac/.test(m.get('700002').relais), 'A2 fini et retiré (le transporteur, par SON n°) ⇒ Retirés, sa date et son point', m.get('700002'));
    dit(k(3) === 'termines', 'A3 fini sans retrait prouvé ⇒ Terminés (jamais « retiré »)', k(3));
    dit(k(13) === 'termines', 'A4 livré à domicile ⇒ jamais « retiré »', k(13));
    dit(k(4) === 'confirmer' && (m.get('700004').retrait || {}).source === 'email', 'A5 retiré, pas encore validé ⇒ À confirmer, avec SA date', m.get('700004'));
    dit(k(1) === 'route' && k(5) === 'route', 'A6 « Changement de point » n’est pas un retrait : toujours en livraison', [k(1), k(5)]);
    dit(k(6) === 'retours' && k(8) === 'annules' && k(9) === 'retours' && k(15) === 'retours', 'A7 litige, retour, suspendue : UNE case « Retours et litiges » (27 déc. nuit, Julien : « c’est la même chose ») ; annulé la sienne', [k(6), k(8), k(9), k(15)]);
    dit(k(7) === 'retours' && m.get('700007').retour.limite === jour(3) && m.get('700007').retour.via === 'Kops' && m.get('700007').retour.pdf === false, 'B1 un litige dont Kops donne la date limite et le bordereau ⇒ À retourner, avec où l’ouvrir', m.get('700007'));
    dit(k(14) === 'retours' && m.get('700014').retour.limite === jour(4), 'B1b une date limite lue sur Kops pour CE n° suffit : À retourner, même si Vinted dit encore « livrée »', m.get('700014'));
    dit(k(12) === 'retours' && k(11) === 'confirmer', 'B2 « Problème après la livraison » lu sur l’outil, pour CE n° ⇒ Retours et litiges ; le voisin au même titre ne bouge pas', [k(12), k(11)]);
    const s = (r.retoursSeuls || []).map((x) => x.tx).sort();
    dit(JSON.stringify(s) === '["990001","990002"]', 'B3 un bordereau dont l’achat n’est pas dans la liste se voit quand même ; jamais celui d’une vente, d’un achat remboursé, ni d’il y a 60 jours', s); }
  { const { m } = await lire(monter({ casse: (q) => /like\.transp_|email_track/.test(q) })); dit((m.get('700002') || {}).case === 'termines' && !(m.get('700002') || {}).retrait, 'A8 lecture ratée ⇒ rien n’est dit retiré', m.get('700002')); }
  { const f = monter(), C = f.ctx.caseDAchat; dit(typeof C === 'function' && C('relais', { aRetirer: true }) === 'retirer' && C('relais', {}) === 'retirer' && C('relais', { vieux: true }) === 'passu' && C('relais', { retrait: { ms: 1 } }) === 'confirmer' && C('retour', { aRetirer: true }) === 'retours', 'A9 au point et rien ne le dit retiré ⇒ À retirer (jamais « à vérifier » parce que l’app ne l’a pas listé) ; plus de 30 jours ⇒ pas su ; un retour n’est jamais à retirer'); }
  // Les ventes.
  const M = await import(pathToFileURL(path.join(R, 'src/commandeEtat.js')).href), e = (titre, x) => M.cmdFusion([{ titre, at: 1, ...x }]).etat;
  dit(M.cmdFiltre(e('Transaction suspendue - en attente')) === 'litiges' && M.cmdFiltre(e('Litige en cours')) === 'litiges' && M.cmdFiltre(e('Retour initié')) === 'retours' && M.cmdFiltre(e('Commande annulée')) === 'annulees' && M.cmdFiltre(e('Commande finalisée')) === 'terminees', 'C1 Ventes : suspendue et litige ⇒ Litiges ; retour ⇒ Retours ; annulée ⇒ Annulées ; finalisée ⇒ Terminées');
  const V = await import(pathToFileURL(path.join(R, 'src/ventes/quatreCases.js')).href);
  // (1er janv. 2027, Julien : « retour et litige, c'est la même chose ») une case, comme Achats ; un ancien choix « litiges » ouvre la même.
  dit(!V.CASES_VENTES.includes('litiges') && [{ annul: { motif: 'suspendue' } }, { annul: { motif: 'litige', sorte: 'retour' } }, { annul: { motif: 'retour', sorte: 'retour' } }, { etat: 'En transit', litige: true }, { etat: 'Litige en cours' }].every((x) => V.caseVente({ cle: 'a', ...x }) === 'retours') && V.caseVente({ cle: 'a', annul: { motif: 'acheteur' } }) === 'annulees', 'C2 l’app : litiges et retours, UNE case ; annulées à part');
  { const CV = await import(pathToFileURL(path.join(R, 'src/ventes/caseVentes.js')).href); global.localStorage = { getItem: () => 'litiges', setItem: () => {} }; dit(CV.ongletVentesSur && CV.ongletVentesSur('litiges') === 'retours' && CV.lireCaseVentes() === 'retours', 'C3 un ancien choix « Litiges » ouvre « Retours et litiges »'); delete global.localStorage; }
  { const X = monter().ctx, ven = { total: 3, liste: [['1', 'Transaction suspendue - en attente'], ['2', 'Retour initié'], ['3', 'Commande annulée']].map(([tx, titre]) => ({ tx, date: 1, _lect: [{ titre, at: Date.now() }], vendue: false })) }; X.appliquerCycleCommandes(ven, Date.now()); dit(ven.liste.find((x) => x.tx === '1').filtre === 'litiges' && ven.liste.find((x) => x.tx === '3').filtre === 'annulees', 'C1b le panneau range pareil', ven.liste.map((x) => x.filtre));
    const acc = {}; require('vm').runInNewContext(fs.readFileSync(path.join(R, 'vinted-sync-extension', 'vrm-accueil.js'), 'utf8').replace('function parJour(', 'globalThis.__pj = parJour; function parJour('), Object.assign(acc, { globalThis: acc, window: acc, document: undefined, console }));
    ven.liste.forEach((x) => { x.date = Date.now() - 1000; x.prix = 50; }); const pj = acc.__pj ? acc.__pj(ven, 7, Date.now()) : null;
    dit(!!pj && pj.eur === 0 && pj.n === 0, 'C3 suspendue, rendue, annulée : aucune ne compte dans l’argent', pj); }
  dit(/\['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules'\]\.map\(tab\)/.test(UI) && /'a_expedier', 'sans_bord', 'bord_pret', 'en_route', 'terminees', 'retours', 'annulees'/.test(UI) && !/'terminees', 'litiges', 'retours'/.test(UI), 'D1 le panneau montre toutes les cases, Achats et Ventes ; « Retours et litiges » réunis (1er janv. 2027, comme l’app)');
  { const v = cp.spawnSync(process.execPath, [path.join(__dirname, 'recopie-retrait-prouve.cjs'), '--verifie'], { encoding: 'utf8' }); if (!process.env.AUDIT_BG) dit(v.status === 0, 'D2 la règle du retrait est la même dans l’app et l’extension', v.stdout); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ cases des achats et des ventes, retours : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    const s = fs.readFileSync(SRC, 'utf8'), d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'ca-')); let mal = 0;
    for (const [n, a, b] of [['fini = retiré', "return retrait ? 'retires' : 'termines'", "return 'retires'"], ['domicile oublié', "if (livraison === 'domicile') return null;", ''], ['changement de point', 'x.sens === \'sortant\' || /changement', 'x.sens === \'sortant\' || /zzz'], ['litige avec bordereau', "if (a.etat !== 'litige' || b || t || v || k)", "if (a.etat !== 'litige')"], ['outil ignoré', 'autres.outil.has(a.tx) ||', ''], ['retour d’une vente', "b.sens === 'vente' ||", ''], ['remboursé montré', '|| A.remb.has(tx)', ''], ['suspendue annulée', "if (/suspend/.test(t)) return 'litige';", "if (/zzz/.test(t)) return 'litige';"]]) {
      if (!s.includes(a)) { console.log('  ❌ mutation introuvable : ' + n); mal++; continue; }
      const p = path.join(d, 'background.js'); fs.writeFileSync(p, s.split(a).join(b)); const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_BG: p }, encoding: 'utf8' }), rouge = x.status !== 0 && /❌/.test(x.stdout); if (!rouge) mal++; console.log(`  ${rouge ? '✅' : '❌'} mutation « ${n} » ⇒ ${rouge ? 'rouge' : 'VERT'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
