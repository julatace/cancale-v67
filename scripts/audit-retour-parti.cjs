#!/usr/bin/env node
// audit-retour-parti — Julien, 1er janv. 2027 : « mon manteau est en retour, ça me demande encore d'imprimer le bordereau, c'est débile parce que j'ai déjà
// réexpédié l'article ». Un retour prouvé parti (transporteur par le n° EXACT, statut ou conversation Vinted) ou dit parti par LUI ne demande plus
// d'imprimer, nulle part ; UNE règle (api/_lib/retour-suivi.js) pour l'app, le panneau et les rappels. On EXÉCUTE le vrai background.js et les vrais modules.
// `AUDIT_BG=` `AUDIT_RACINE=` (arbre d'avant) ; `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension'), SRC = process.env.AUDIT_BG || path.join(EXT, 'background.js'), LIB = process.env.AUDIT_LIB || path.join(R, 'api/_lib/retour-suivi.js');
const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' }, S = { tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 }, PDF = 'JVBERi0' + 'A'.repeat(200);
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 400))); };
const iso = (ms) => new Date(Date.now() + ms).toISOString(), J = 864e5;
const O = (tx, status, tus) => ({ transaction_id: tx, conversation_id: tx + 1, item_id: tx + 2, title: 'Manteau banc 42', price: { amount: '20.0' }, status, transaction_user_status: tus || 'waiting', date: iso(-9 * J) });
const bord = (tx, suivi) => ({ transaction: String(tx), dateLimiteIso: iso(3 * J), pdfB64: PDF, suivi, article: 'Manteau banc 42', receivedAt: iso(-3 * J) });
const fil = (type, groupe, titre) => ({ payload: { conversation: { messages: [{ entity_type: 'action_message', event_type: type, event_group: groupe, entity: { title: titre || '' } }, { entity_type: 'message', entity: { body: 'retour expédié ?' } }] } } });
function monter({ lignes = {}, casse = null } = {}) {
  const orders = [O(700001, 'Retour initié'), O(700002, 'Retour initié'), O(700003, 'Retour initié'), O(700004, 'Retour expédié'), O(700005, 'Retour initié'), O(700006, 'Retour initié'), O(700007, 'Retour initié'), O(700008, 'Retour en attente d’expédition')];
  const L = { main: { capturedAt: iso(0) }, [`harvest_${UID}_profile`]: { capturedAt: iso(0), payload: { user: { id: 111, login: 'banc' } } },
    [`harvest_${UID}_orders_purchased`]: { capturedAt: iso(0), nItems: orders.length, payload: { my_orders: orders } },
    email_bordretour_700001: bord(700001, '11111111'), email_bordretour_700002: bord(700002, '22222222'), email_bordretour_700003: bord(700003, '33333333'), email_bordretour_700004: bord(700004, '44444444'),
    email_bordretour_700005: bord(700005, '55555555'), email_bordretour_700006: bord(700006, '66666666'), email_bordretour_700007: bord(700007, '66666666'), email_bordretour_700008: bord(700008, '88888888'),
    email_track_mondialrelay_11111111: { suivi: '11111111', status: 'transit', emailAt: iso(-J), receivedAt: iso(-J), carrier: 'mondialrelay' },
    email_track_mondialrelay_66666666: { suivi: '66666666', status: 'transit', emailAt: iso(-J), receivedAt: iso(-J), carrier: 'mondialrelay' },
    email_track_mondialrelay_99999999: { suivi: '99999999', status: 'transit', emailAt: iso(-J), receivedAt: iso(-J), carrier: 'mondialrelay' },
    depart_mondialrelay_22222222: { suivi: '22222222', carrier: 'mondialrelay', priseAt: iso(-2 * J), etat: 'en_route', etatAt: iso(-J), lastAt: iso(-J), capturedAt: iso(0) },
    [`harvest_${UID}_conv_700006`]: fil('shipped', 'return_shipment'), ...lignes };
  const f = faireFond({ src: SRC, lignes: L, connecte: UID, comptes: [ACC], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], vinted: () => ({ status: 404, body: {} }) });
  // La colonne `meta` (migration 004) et `_pdf`, refaites depuis `data` : la vraie forme, projetée.
  const c = f.ctx, v = c.sbGet; c.lus = []; c.ecrits = [];
  const val = (d, ch) => ch.replace(/^(meta|data)->>?/, '').split(/->>?/).reduce((x, k) => (k === '_pdf' ? !!(d && d.pdfB64) : x == null ? x : x[k]), d);
  const meta = (q) => { const u = decodeURIComponent(q), sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '', like = (/[?&]id=like\.([^&]*)/.exec(u) || [])[1], eq = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1], dans = (/[?&]id=in\.\(([^)]*)\)/.exec(u) || [])[1], su = (/meta->>suivi=in\.\(([^)]*)\)/.exec(u) || [])[1];
    return Object.keys(f.lignes).filter((i) => (eq != null ? i === eq : dans != null ? dans.split(',').includes(i) : like != null ? i.startsWith(like.replace(/\\/g, '').replace(/[%*]$/, '')) : false)).filter((i) => !su || su.split(',').includes(String(f.lignes[i].suivi)))
      .map((i) => Object.fromEntries(sel.split(',').map((s) => { const [n, ch] = s.includes(':') ? [s.slice(0, s.indexOf(':')), s.slice(s.indexOf(':') + 1)] : [s, s]; return [n, n === 'id' ? i : val(f.lignes[i], ch)]; }))); };
  c.sbGet = async (q, ...r) => { const s = String(q); c.lus.push(s); if (casse && casse(s)) return null;
    return /bordretour|_label_|email_track_|depart_|_conv_|retours_deposes|email_achat/.test(s) && !/select=data(&|$)/.test(s) ? meta(s) : v(q, ...r); };
  return f;
}
const achats = async (f) => { const r = await f.ctx.carteAchats({}, S).catch((e) => ({ err: String(e && e.stack) })); if (r.err) console.log(r.err); return new Map((((r.groupes || [])[0] || {}).achats || []).map((a) => [a.tx, a.retour || {}])); };
(async () => {
  const M = await import(pathToFileURL(LIB)), A = await import(pathToFileURL(path.join(R, 'src/retoursAchat.js'))), N = await import(pathToFileURL(path.join(R, 'api/_lib/retour-notifs.js'))), LOT = await import(pathToFileURL(path.join(R, 'src/impression/retoursLot.js')));
  const st = M.etapeRetourDuStatut || (() => 'absent'), ff = M.etapeRetourDuFil || (() => 'absent');
  // ── la règle ──
  dit(['Retour expédié', 'Retour en transit', 'Colis de retour déposé', 'Return shipped', 'Devolución enviada', 'Reso spedito', 'Rücksendung verschickt'].every((s) => st(s) === 'en-route'), 'R1 le statut Vinted dit que le retour est parti (5 langues)');
  const pas = ['Retour initié', 'Retour en cours', 'Retour demandé', 'Retour en attente d’expédition', 'Retour à expédier', 'Commande expédiée', 'Retournée à l’expéditeur', 'Retour livré à l’expéditeur', 'Return requested', 'Return to be shipped', 'Retour non expédié', 'Transaction suspendue', ''];
  dit(pas.every((s) => st(s) === null), 'R2 « initié », « à expédier », la commande d’ORIGINE expédiée, « retournée à l’expéditeur » : jamais une preuve', pas.filter((s) => st(s) !== null));
  dit(st('Retour livré au vendeur') === 'recu-vendeur', 'R3 livré au vendeur ⇒ reçu');
  dit(ff(fil('shipped', 'return_shipment').payload.conversation.messages) === 'en-route' && ff(fil('delivered', 'return_shipment').payload.conversation.messages) === 'recu-vendeur' && ff(fil('shipped', 'shipment').payload.conversation.messages) === null && ff(null) === null, 'R4 SA conversation : le message de Vinted sur le RETOUR seulement ; ce qu’une personne écrit ne prouve rien');
  // ── le panneau (vrai background.js) ──
  { const f = monter(), l = await achats(f), e = (t) => (l.get(String(t)) || {}).etape;
    dit(e(700001) === 'en-route', 'P1 l’e-mail du transporteur, n° EXACT du bordereau de retour ⇒ parti', l.get('700001'));
    dit(e(700002) === 'en-route', 'P2 la lecture chez le transporteur (pris en charge) ⇒ parti', l.get('700002'));
    dit(e(700003) === 'a-deposer' && l.get('700003').pdf === true, 'P3 rien ne le prouve ⇒ toujours à déposer, bordereau prêt (« pas su » ≠ « parti »)', l.get('700003'));
    dit(e(700004) === 'en-route', 'P4 « Retour expédié » chez Vinted ⇒ parti', l.get('700004'));
    dit(e(700005) === 'en-route', 'P5 SA conversation le dit ⇒ parti', l.get('700005'));
    dit(e(700006) === 'a-deposer' && e(700007) === 'a-deposer', 'P6 deux retours au même n° ⇒ ni l’un ni l’autre (jamais deviné)', [l.get('700006'), l.get('700007')]);
    dit(e(700008) === 'a-deposer', 'P7 « en attente d’expédition » ⇒ pas parti', l.get('700008'));
    dit(!f.ctx.lus.some((q) => /pdfB64/.test(q)) && !f.j.vinted.length, 'P8 aucun PDF lu, aucune requête chez Vinted'); }
  { const f = monter(), g = f.ctx.retourPartiPanneau; if (typeof g !== 'function') dit(false, 'P9 « C’est déjà parti » dans le panneau'); else {
      let ligne = null, main = 0; const deps = { modifierLigneCas: async (id, m) => { if (id === 'main') main++; const n = await m(ligne); if (n === undefined) return false; ligne = n; f.lignes[id] = n; return true; } };
      const r = await g({ tx: '700003', conv: '700004', parti: true }, S, deps), l = await achats(f), x = l.get('700003') || {};
      dit(r.ok && x.etape === 'depose' && x.source === 'clic' && !main && !!f.lignes.vrm_retours_deposes_ext, 'P9 SON « C’est déjà parti » : rangé dans SA ligne (jamais `main`), relu ⇒ parti', { r, x });
      await g({ tx: '700003', conv: '700004', parti: false }, S, deps); dit(((await achats(f)).get('700003') || {}).etape === 'a-deposer', 'P10 « Annuler » ⇒ à déposer de nouveau');
      dit((await g({ tx: '700003', parti: true }, S, { modifierLigneCas: async () => null })).ok === false, 'P11 pas écrit ⇒ dit, jamais « enregistré »');
      dit((await g({ tx: 'x', parti: true }, S, deps)).ok === false && (await g({ tx: '700003', parti: true }, { tab: { id: 9, url: 'https://exemple.fr/' } }, deps)).ok === false, 'P12 seulement depuis Vinted, par un n°'); } }
  { const f = monter({ casse: (q) => /track|depart/.test(q) }), x = (await achats(f)).get('700001') || {}; dit(x.etape === 'a-deposer', 'P13 transporteur pas lu ⇒ rien d’affirmé', x); }
  // ── l'app : la MÊME réponse ──
  { const achat = [O(700001, 'Retour initié'), O(700003, 'Retour initié'), O(700004, 'Retour expédié'), O(700005, 'Retour initié')], now = Date.now();
    const bords = [[700001, '11111111'], [700003, '33333333'], [700004, '44444444'], [700005, '55555555']].map(([tx, s]) => ({ ...bord(tx, s), tx: String(tx), pdf: true, at: iso(-3 * J) }));
    const go = (p) => { const r = A.retoursAchat({ bords, achats: achat, remb: [], track: [{ suivi: '11111111', status: 'transit', emailAt: iso(-J), carrier: 'mondialrelay' }], departs: new Map(), fils: new Map([['700005', 'en-route']]), maintenant: now, ...p }); return [r, Object.fromEntries(r.cartes.map((c) => [c.tx, c.etape]))]; };
    const [r, e] = go({}); dit(e[700001] === 'en-route' && e[700004] === 'en-route' && e[700005] === 'en-route' && e[700003] === 'a-deposer', 'A1 l’app dit la même chose que le panneau', e);
    const imp = LOT.lignesRetoursLot(r).map((l) => l.tx); dit(imp.join() === '700003' && r.aRenvoyer.map((c) => c.tx).join() === '700003', 'A2 « Tout imprimer » et Ma journée : seulement ce qui n’est pas parti', imp);
    dit(go({ deposes: { 'c:700004': iso(0) } })[1][700003] === 'depose', 'A3 SON toucher tient par la conversation quand la carte change de nom');
    const av = A.retoursAchat({ bords: [], achats: [O(700003, 'Retour initié')], remb: [], demandes: [{ id: 'm1', conv: '700004', limiteIso: iso(3 * J), article: 'Manteau banc 42' }], deposes: { 'd:m1': iso(0) }, maintenant: now }).cartes[0]; dit(av && av.etape === 'depose', 'A4 … et par l’avis reçu', av && [av.cle, av.etape]);
    const dv = M.deposesVus || (() => ({ deposes: {} })), x = dv({ 'r:1111': 'a' }, 5, { 'r:2222': { at: 9, parti: true }, 'r:1111': { at: 8, parti: false }, 'r:3333': { at: 4, parti: true }, 'x': { at: 9, parti: true } });
    dit(x.deposes['r:2222'] && !x.deposes['r:1111'] && !x.deposes['r:3333'] && !x.deposes.x && x.at === 9 && x.change, 'A5 l’app reprend ce que le panneau a posé ou annulé, une fois', x); }
  { const seul = A.retoursAchat({ bords: [], achats: [O(700004, 'Retour expédié'), O(700009, 'Retournée à l’expéditeur'), O(700010, 'Commande expédiée')], remb: [], maintenant: Date.now() });
    dit(seul.cartes.map((c) => c.tx + ':' + c.etape).join() === '700004:en-route' && !seul.aRenvoyer.length, 'A6 un retour que Vinted dit parti, sans bordereau lu, reste un retour (il passait « En livraison »)', seul.cartes.map((c) => [c.tx, c.etape])); }
  // ── les rappels du serveur ──
  { const demain = new Date(Date.now() + J); demain.setUTCHours(11, 0, 0, 0); const envoyes = async (statut, deposes) => { const out = []; await N.passeNotifsRetours({ moment: 'soir', maintenant: Date.parse(new Date().toISOString().slice(0, 10) + 'T11:00:00Z'), active: () => true, lireDeparts: async () => new Map(), lireDeposes: async () => deposes || {},
        lire: async (q) => (/bordretour/.test(q) ? [{ tx: '700003', suivi: '33333333', dateLimiteIso: demain.toISOString(), article: 'x' }] : /orders_purchased/.test(q) ? (statut === null ? null : [{ v: [O(700003, statut)] }]) : []), reserver: async () => true, envoyer: async (n) => out.push(n), texte: () => ({ title: 't', body: 'b' }), lien: () => '' }); return out.length; };
    dit(await envoyes('Retour initié') === 1 && await envoyes(null) === 1, 'S1 pas parti (ou pas lu) ⇒ le rappel de la date limite part toujours');
    dit(await envoyes('Retour expédié') === 0 && await envoyes('Retour initié', { 'r:700003': iso(0) }) === 0, 'S2 parti (Vinted le dit, ou LUI) ⇒ aucun rappel'); }
  // ── les écrans ──
  const ui = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8'), lit = (p) => fs.readFileSync(path.join(R, p), 'utf8');
  dit(/const geste = parti \?/.test(ui) && /data-retour-parti=/.test(ui) && /action: 'retourParti'/.test(ui), 'E1 le panneau : parti ⇒ plus de bouton « Imprimer » ; sinon « C’est déjà parti »');
  dit(/c && c\.pdf && c\.etape === 'a-deposer' && onImprimer/.test(lit('src/natif/ecrans/RetoursUnis.jsx')) && /i: c\.pdf && c\.etape === 'a-deposer'/.test(lit('src/RetoursLitiges.jsx')) && /\{fini \? null : pdf \?/.test(lit('src/natif/RetourAFaire.jsx')), 'E2 l’app : liste, carte et fiche n’impriment que ce qui n’est pas parti');
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ audit-retour-parti : tout est vert');
  if (process.argv.includes('--mutation') && !ko) {
    const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'rp-')); let mal = 0;
    const bg = fs.readFileSync(SRC, 'utf8'), lib = fs.readFileSync(LIB, 'utf8');
    for (const [n, ou, a, b] of [['statut ignoré', 'bg', "statut: x.a.statutVinted || ''", "statut: ''"], ['conversation ignorée', 'bg', 'if (r) juger(x, G.etapeRetourDuFil(r));', ''], ['n° partagé rejoint', 'bg', 'faits: k && !partages.has(k) ?', 'faits: k ?'], ['toucher du panneau pas relu', 'bg', 'Array.isArray(mien) && mien[0] && mien[0].l', 'null'],
      ['« pas parti » pas filtré', 'lib', '!t || RE_PAS_PARTI.test(t) ||', '!t ||'], ['annulation ignorée', 'lib', 'else if (!x.parti && out[k]) { delete out[k]; change = true; }', ''], ['expéditeur confondu', 'lib', 'RE_A_L_EXPEDITEUR.test(t) ? null', 'false ? null']]) {
      const src = ou === 'bg' ? bg : lib; if (!src.includes(a)) { console.log('  ❌ mutation introuvable : ' + n); mal++; continue; }
      const p = path.join(d, ou === 'bg' ? 'background.js' : 'retour-suivi.mjs'); fs.writeFileSync(p, src.split(a).join(b));
      const x = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, [ou === 'bg' ? 'AUDIT_BG' : 'AUDIT_LIB']: p }, encoding: 'utf8' }), rouge = x.status !== 0 && /❌/.test(x.stdout); if (!rouge) mal++; console.log(`  ${rouge ? '✅' : '❌'} mutation « ${n} » : ${rouge ? 'rouge' : 'PASSE ENCORE'}`);
    }
    fs.rmSync(d, { recursive: true, force: true }); process.exit(mal ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
