#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — LES RÈGLES DE STATUT DU SERVEUR SONT CELLES DE L'APP (17 déc., constats D3 et D4)
//   node scripts/audit-statuts-serveur.cjs
// 1. api/_lib/statuts-regle.js = src/App.jsx (copie refabriquée par scripts/_recopie-statuts-serveur.cjs).
// 2. La copie EXÉCUTÉE : « pas une vente » (refusée, paiement en échec, `failed`), « à expédier » (le détail de
//    transaction plus frais gagne : litige 440, colis parti lu après la liste), « au relais » (casier, consigne,
//    Vinted Go ; jamais livré à domicile ni annulé).
// 3. Personne ne garde sa propre copie : push-capte et le widget importent la règle, sans regex à eux.
// 4. La VRAIE route du widget (api/widget.js), exécutée en REPLI (aucun résumé de l'extension) sur une fausse
//    base : la vente en litige et la vente dont le détail relu dit « parti » ne comptent plus, l'achat en casier
//    Vinted Go compte (§4.10 : une route n'est vérifiée que si un banc l'exécute).
// Tout est inventé (dépôt public). `--racine <dossier>` : lance l'audit sur un autre arbre (preuve §6.1).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-service-audit';
const fs = require('fs'), path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const R = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 400) : '')); };

(async () => {
  console.log('1. La copie serveur = la règle de l’app');
  {
    const s = path.join(R, 'scripts', '_recopie-statuts-serveur.cjs');
    const r = fs.existsSync(s) ? spawnSync(process.execPath, [s], { env: { ...process.env, RECOPIE_RACINE: R }, encoding: 'utf8' }) : null;
    dit(!!r && r.status === 0, 'api/_lib/statuts-regle.js est la copie EXACTE des déclarations de src/App.jsx', r ? (r.stdout + r.stderr).trim() : 'script de recopie absent');
  }

  console.log('\n2. La copie exécutée');
  let S = null;
  try { S = await import(pathToFileURL(path.join(R, 'api', '_lib', 'statuts-regle.js')).href); } catch (e) { dit(false, 'api/_lib/statuts-regle.js se charge', e.message); }
  if (S) {
    const v = (status, tus) => S.venteVivante({ transaction_id: 1, status, transaction_user_status: tus });
    dit(!v('Transaction refusée') && !v('Échec du paiement') && !v('Le paiement a échoué') && !v('Envoie le colis', 'failed') && v('Envoie le colis', 'needs_action'),
      'venteVivante : refusée, paiement en échec, `failed` ⇒ revenue ; une vente en cours reste vivante');
    const R0 = S.reglesColis();
    const enAnglais = { transaction_id: 5, status: 'Shipping label sent to seller' };
    dit(R0.aExpedier(enAnglais) === true, 'à expédier : un statut en anglais (vieille capture) est lu comme l’app (statutFr)');
    const LISTE = Date.parse('2026-12-10T10:00:00Z');
    const RX = S.reglesColis({
      etats: [{ tx: '11', s: '440', ss: '', cap: '2026-12-11T10:00:00Z' }, { tx: '12', s: '230', ss: 'Colis expédié', cap: '2026-12-11T10:00:00Z' }, { tx: '13', s: '230', ss: 'Colis expédié', cap: '2026-12-09T10:00:00Z' }],
      listesLues: { '111_orders_sold': LISTE },
    });
    const vente = (tx) => { const o = { transaction_id: tx, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action' }; Object.defineProperty(o, '_acc', { value: { vinted_user_id: '111' } }); return o; };
    dit(RX.aExpedier(vente(11)) === false, 'à expédier : la transaction relue dit « retour initié » (440) ⇒ pas un colis à poster');
    dit(RX.aExpedier(vente(12)) === false, 'à expédier : le détail relu APRÈS la liste dit « Colis expédié » ⇒ parti (l’état le plus frais gagne)');
    // (28 déc., matrice des états, scripts/audit-etats-vinted.cjs) Un colis PARTI ne revient pas « à envoyer » : la liste garde une copie
    // FIGÉE « Bordereau envoyé au vendeur » même relue après (la vente en litige de Julien) — l'expédition relue et datée gagne.
    dit(RX.aExpedier(vente(13)) === false, 'à expédier : un détail DATÉ qui dit le colis parti, même lu avant la liste, le sort (un état ne recule jamais)');
    { const RY = S.reglesColis({ etats: [{ tx: '14', s: '230', ss: 'Colis expédié', cap: '' }, { tx: '15', s: '230', ss: 'Colis à déposer au point relais', cap: '2026-12-11T10:00:00Z' }], listesLues: { '111_orders_sold': LISTE } });
      dit(RY.aExpedier(vente(14)) === true && RY.aExpedier(vente(15)) === true, 'à expédier : un détail NON daté ne tranche rien ; « à déposer » ne dit rien de parti'); }
    dit(S.reglesColis().aExpedier(vente(11)) === true, 'à expédier : chaque appel a SA table (rien ne fuit d’un vendeur à l’autre)');
    const relais = ['Ton colis est disponible dans le casier Vinted Go', 'Colis déposé à la consigne', 'Ton colis est prêt à être retiré'];
    const pasRelais = ['Livré à domicile', 'Commande annulée - colis déposé en point relais', 'Order cancelled - dropped off at a pick-up point'];
    dit(relais.every((s) => S.isAtRelayStatus(s)) && pasRelais.every((s) => !S.isAtRelayStatus(s)), 'au relais : casier, consigne, Vinted Go oui ; livré à domicile, annulé non',
      JSON.stringify([...relais, ...pasRelais].map((s) => [s, S.isAtRelayStatus(s)])));
  }

  console.log('\n3. Personne ne garde sa propre copie');
  {
    const sansCom = (f) => fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
    const pc = sansCom('api/_lib/push-capte.js'), w = sansCom('api/widget.js');
    dit(/import\s*\{[^}]*\bventeVivante\b[^}]*\}\s*from\s*'\.\/statuts-regle\.js'/.test(pc) && /\bventeVivante\s*\(/.test(pc) && !/PAS_UNE_VENTE\s*=/.test(pc),
      'push-capte : « pas une vente » = `venteVivante` importée, aucune regex à lui');
    dit(/from\s*'\.\/_lib\/statuts-regle\.js'/.test(w) && !/PAS_UN_ENVOI\s*=|COLIS_DEJA_BOUGE\s*=|const awaitingShip\s*=|point\\s\+relais\|bureau/.test(w),
      'widget : « à expédier » et « au relais » importés, aucune copie à la main');
  }

  console.log('\n4. La route du widget, en repli');
  {
    const CLE = 'CLE-WIDGET-AUDIT-1';
    const VENTES = [
      { transaction_id: 11, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: '2026-12-09T10:00:00Z' },   // litige relu
      { transaction_id: 12, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: '2026-12-09T10:00:00Z' },   // parti, relu après
      { transaction_id: 14, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: '2026-12-09T10:00:00Z' },   // vraiment à poster
    ];
    const ACHATS = [
      { transaction_id: 21, status: 'Ton colis est disponible dans le casier Vinted Go', transaction_user_status: 'needs_action' },
      { transaction_id: 22, status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", transaction_user_status: 'needs_action' },
    ];
    const TXN = [{ tx: '11', s: '440', ss: '', su: null, cap: '2026-12-11T10:00:00Z' }, { tx: '12', s: '230', ss: 'Colis expédié', su: null, cap: '2026-12-11T10:00:00Z' }];
    const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
    const lus = [];
    global.fetch = async (url, o = {}) => {
      const u = decodeURIComponent(String(url));
      if ((o.method || 'GET') !== 'GET') return new Response('', { status: 201 });
      lus.push(u);
      if (/select=owner&limit=1/.test(u)) return J([{ owner: 'A' }]);
      if (/id=eq\.main/.test(u) && /select=owner/.test(u) && !/owner=eq\./.test(u)) return J([{ owner: 'A', vrm_widget_token: CLE }]);
      if (!/owner=eq\.A/.test(u)) return J([]);
      if (/\/vinted_accounts\?/.test(u)) return J([{ vinted_user_id: '111' }]);
      if (/id=eq\.main/.test(u)) return J([{ vrm_widget_token: CLE, vinted_pickup_done: {} }]);
      if (/orders_sold/.test(u) && /my_orders/.test(u)) return J([{ id: 'harvest_111_orders_sold', my_orders: VENTES, cap: '2026-12-10T10:00:00Z' }]);
      if (/orders_purchased/.test(u) && /my_orders/.test(u)) return J([{ id: 'harvest_111_orders_purchased', my_orders: ACHATS, cap: '2026-12-10T10:00:00Z' }]);
      if (/orders_(sold|purchased)/.test(u)) return J([{ id: /sold/.test(u) ? 'harvest_111_orders_sold' : 'harvest_111_orders_purchased', cap: '2026-12-10T10:00:00Z' }]);   // aucun résumé posé : le repli
      if (/_txn_/.test(u) && /ship_status_title/.test(u)) return J(TXN);
      return J([]);
    };
    let corps = null, code = null;
    try {
      const mod = await import(pathToFileURL(path.join(R, 'api', 'widget.js')).href + '?audit-statuts-serveur');
      const res = { status(n) { code = n; return this; }, json(x) { corps = x; return this; }, setHeader() {}, end() { return this; }, send(x) { corps = x; return this; } };
      await mod.default({ method: 'GET', headers: {}, query: { k: CLE } }, res);
    } catch (e) { dit(false, 'la route du widget s’exécute', e && e.stack); }
    const ship = corps && corps.ship ? corps.ship.total : undefined;
    dit(code === 200 && ship === 1, 'widget (repli) : à expédier = 1 — ni la vente en litige (440), ni celle que le détail relu dit partie', `HTTP ${code} · ship=${JSON.stringify(corps && corps.ship)}`);
    dit(code === 200 && corps && corps.pickup === 2, 'widget (repli) : à retirer = 2 — l’achat en casier Vinted Go compte, comme dans l’app', `pickup=${corps && corps.pickup}`);
    dit(lus.some((u) => /_txn_/.test(u) && /owner=eq\.A/.test(u) && /meta->>/.test(u) && !/select=data/.test(u)), 'widget (repli) : le détail des transactions est lu PROJETÉ (meta->>), au nom du vendeur (§4.4)');
  }

  console.log(`\n${ko ? '❌' : '✅'} audit-statuts-serveur : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
