// ════════════════════════════════════════════════════════════════════════════
//  LES CONTRÔLES INTERNES NE SONNENT JAMAIS (18 déc. 2026) — EXÉCUTÉ, données inventées.
//  Julien, le 18 déc. à 10 h 27, devant « Ton CA de juin 2026 est passé de… · Un mois passé
//  ne devrait plus baisser : vérifie. Et 2 autres chiffres à vérifier. » sur son iPhone :
//  « encore un truc de débile ». La veille des chiffres (src/veilleChiffres.js) et le contrôle
//  de nuit (api/_lib/controle-nuit.js) comparent l'app à elle-même : ni argent ni geste (§2.7,
//  §2.10). Ils ne font ni notification, ni e-mail, ni carte de Ma journée ; ils se lisent en
//  silence dans Réglages → « Tout va bien ? ». La DÉTECTION, elle, continue.
//   S1 la porte finale : `sendPushToAll({ cat: 'veille' })` ne fait AUCUN appel réseau
//      (ni appareil, ni cloche) ; une autre famille (`vente`) n'est pas coupée par elle ;
//   S2 `pushCategorieActive('veille')` = faux, sans rien lire ;
//   S3 la veille du serveur (`notifierAlertesChiffres`, la route `/api/push` action `veille`)
//      ne pousse rien et n'écrit rien, même avec une vraie alerte ; la route répond 200 ;
//   S4 le contrôle de nuit (`notifierControle`) ne pousse rien, même avec un vrai écart ;
//   S5 l'app (`noterReleveVeille`, src/veilleLigne.js) RANGE l'alerte de juin dans la ligne
//      (la détection marche) et n'appelle PAS `/api/push` ;
//   S6 le cron du matin n'appelle plus aucun des deux notificateurs ; aucun émetteur `cat: 'veille'` ;
//   S7 Ma journée ne rend plus la carte de la veille ; Réglages → « Tout va bien ? » la garde.
//  `--prouve` : chaque mutation (qui rebranche une notification) rougit.
//  Lancer : node scripts/audit-controles-silencieux.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');

const MUTATIONS = {
  'porte finale retirée': [['api/_lib/push.js', "  if (cat && CATS_SILENCIEUSES.has(cat)) return { sent: 0, total: null, coupe: 'controle-interne' };\n", '']],
  'famille « veille » de nouveau active': [['api/_lib/push.js', '  if (CATS_SILENCIEUSES.has(cat)) return false;', '']],
  'veille du serveur rebranchée': [['api/_lib/veille-chiffres.js', 'export async function notifierAlertesChiffres() {\n', "export async function notifierAlertesChiffres(o = {}) {\n  if (o.pousser) await o.pousser({ cat: 'veille', title: 'Ton CA a baissé' });\n"]],
  'contrôle de nuit rebranché': [['api/_lib/controle-nuit.js', 'export async function notifierControle() {\n', "export async function notifierControle(o = {}) {\n  if (o.pousser) await o.pousser({ cat: 'veille', title: 'Tout va bien ? · à voir' });\n"]],
  'app qui prévient de nouveau le serveur': [['src/veilleLigne.js', '      if (neuves.length) {\n', "      if (neuves.length) {\n        try { await f('/api/push', { method: 'POST', body: JSON.stringify({ action: 'veille' }) }); } catch (_) {}\n"]],
  'cron qui notifie de nouveau': [['api/ship-reminders.js', '  if (controle) delete controle.data;\n', "  try { await notifierControle({ data: controle && controle.data, getRow, ecrire: ecrireDedup, pousser: sendPushToAll }); } catch (_) {}\n  if (controle) delete controle.data;\n"]],
  'carte remise dans Ma journée': [['src/ecrans/Comptabilite.jsx', "const CLES_VERSE_JOURNEE = ['vinted_urssaf_mois'];", "const CLES_VERSE_JOURNEE = ['vinted_urssaf_mois'];\nconst CarteVeilleJournee = () => <VeilleJournee/>;"]],
};
if (process.argv.includes('--prouve')) prouver(__filename, R, MUTATIONS, ['scripts']);

let verts = 0, rouges = 0;
const vrai = (c, m, d) => { if (c) { verts++; console.log('✅ ' + m); } else { rouges++; console.log('❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const imp = (f) => import(path.join(R, f));

// Le réseau, compté : aucune requête ne sort (une réponse vide si une sortait).
const appels = [];
global.fetch = async (url, o = {}) => { appels.push({ url: String(url), method: (o && o.method) || 'GET' }); return { ok: true, status: 200, json: async () => [], text: async () => '[]', headers: { get: () => null } }; };

(async () => {
  // ── S1, S2 : la porte finale (api/_lib/push.js), le VRAI module ──────────────
  process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://banc.invalid';
  process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY || 'cle-de-banc';
  const P = await imp('api/_lib/push.js');
  appels.length = 0;
  let r = null, err = null;
  try { r = await P.sendPushToAll({ cat: 'veille', title: '⚠️ Ton CA de juin 2026 est passé de 3 669 € à 1 526 €', body: 'Un mois passé ne devrait plus baisser : vérifie.', url: '/?tab=compta', tag: 'veille-x' }); } catch (e) { err = String(e && e.message || e); }
  vrai(!err && r && r.sent === 0 && r.coupe === 'controle-interne' && appels.length === 0, 'S1 sendPushToAll « veille » : rien envoyé, rien rangé dans la cloche, aucune requête', { r, err, appels: appels.length });
  appels.length = 0;
  let rv = null;
  try { rv = await P.sendPushToAll({ cat: 'vente', title: 'Vendu', body: 'x', tag: 'vente-1' }); } catch (e) { rv = { erreur: String(e && e.message || e) }; }
  vrai(!(rv && rv.coupe === 'controle-interne'), 'S1 une vente n’est pas coupée par la porte des contrôles internes', rv);
  appels.length = 0;
  const act = await P.pushCategorieActive('veille');
  vrai(act === false && appels.length === 0, 'S2 la famille « veille » est éteinte, sans rien lire', { act, appels: appels.length });

  // ── La vraie alerte de juin (données inventées) ─────────────────────────────
  const V = await imp('src/veilleChiffres.js');
  const J17 = Date.parse('2026-12-17T21:00:00Z'), J18 = Date.parse('2026-12-18T09:30:00Z');
  const urssaf = (ca, n) => ({ mois: [{ ym: '2026-06', ca, n }, { ym: '2026-07', ca: 800, n: 20 }], sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' } });
  const sel = ['null', '[]'];
  const L1 = V.ajouterPoint(null, V.pointDuJour({ maintenant: J17, urssaf: urssaf(3000, 80), selection: sel }));
  const L2 = V.ajouterPoint(L1, V.pointDuJour({ maintenant: J18, urssaf: urssaf(1500, 40), selection: sel }, L1.points[0]));
  vrai(V.alertesAMontrer(L2, J18).some((a) => a.type === 'mois' && a.ym === '2026-06'), 'détection : le CA de juin qui baisse fait toujours une alerte (rangée, lisible dans « Tout va bien ? »)');

  // ── S3 : la veille du serveur ───────────────────────────────────────────────
  const S = await imp('api/_lib/veille-chiffres.js');
  const envois = [], ecrits = [];
  let rs = null;
  try {
    rs = await S.notifierAlertesChiffres({ getRow: async (id) => (id === V.CLE_VEILLE ? L2 : null), ecrire: async (id, d) => { ecrits.push(id); return true; }, pousser: async (n) => { envois.push(n); return { sent: 1 }; }, maintenant: J18 + 60e3 });
  } catch (e) { rs = { erreur: String(e && e.message || e) }; }
  vrai(envois.length === 0 && ecrits.length === 0 && rs && rs.envoye === false, 'S3 la veille du serveur, avec une vraie alerte : rien poussé, rien écrit', { rs, envois: envois.length, ecrits });
  const route = await S.notifierAlertesDuVendeur();
  vrai(route && route.status === 200 && route.envoye === false, 'S3 la route /api/push « veille » (anciennes apps) : 200, rien envoyé', route);

  // ── S4 : le contrôle de nuit ────────────────────────────────────────────────
  const CN = await imp('api/_lib/controle-nuit.js');
  const C = await imp('src/controleNuit.js');
  const data = C.resultatControle({ 'numeros-double': ['12'] }, {}, J18);
  const envoisC = [];
  let rc = null;
  try { rc = await CN.notifierControle({ data, getRow: async () => null, ecrire: async () => true, pousser: async (n) => { envoisC.push(n); return { sent: 1 }; }, maintenant: J18 }); } catch (e) { rc = { erreur: String(e && e.message || e) }; }
  vrai(envoisC.length === 0 && rc && rc.envoye === false, 'S4 le contrôle de nuit, avec un vrai écart : rien poussé', { rc, envois: envoisC.length });

  // ── S5 : l'app range l'alerte et ne prévient pas le serveur ─────────────────
  const VL = await imp('src/veilleLigne.js');
  const reseau = [];
  let ligne = JSON.parse(JSON.stringify(L1));
  let ecrite = null;
  VL.brancherVeille({
    url: 'https://banc.invalid', auth: () => ({}), withOwner: (x) => x, owner: () => 'vendeur-banc', session: () => ({}),
    fetcher: async (url, o = {}) => {
      const u = String(url), m = (o && o.method) || 'GET';
      reseau.push({ u, m });
      if (m === 'GET') return { ok: true, status: 200, json: async () => (u.includes('id=eq.') ? [{ data: ligne }] : []) };
      if (m === 'PATCH') { ecrite = JSON.parse(o.body).data; ligne = ecrite; return { ok: true, status: 200, json: async () => [{ id: V.CLE_VEILLE }] }; }
      return { ok: true, status: 200, json: async () => ({}) };
    },
  });
  const rn = await VL.noterReleveVeille({ urssaf: urssaf(1500, 40), selection: sel }, { maintenant: J18, forcer: true });
  const rangee = !!(ecrite && Array.isArray(ecrite.alertes) && ecrite.alertes.some((a) => a.type === 'mois' && a.ym === '2026-06'));
  vrai(rn && rn.etat === 'ok' && rn.neuves >= 1 && rangee, 'S5 l’app RANGE l’alerte de juin dans sa ligne (la détection marche)', { rn, alertes: ecrite && ecrite.alertes && ecrite.alertes.length });
  vrai(!reseau.some((x) => /\/api\/push/.test(x.u)), 'S5 et n’appelle PAS /api/push', reseau.map((x) => x.m + ' ' + x.u.replace(/\?.*/, '')));

  // ── S6 : le cron et les émetteurs ───────────────────────────────────────────
  const lire = (f) => sansCommentaires(fs.readFileSync(path.join(R, f), 'utf8'));
  const cron = lire('api/ship-reminders.js');
  vrai(!/notifierControle\s*\(/.test(cron) && !/notifierAlertesChiffres\s*\(/.test(cron), 'S6 le cron du matin n’appelle plus aucun notificateur de contrôle');
  const emetteurs = [];
  const parcourir = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) parcourir(p); else if (/\.js$/.test(e.name) && /cat\s*:\s*['"]veille['"]/.test(lire(p))) emetteurs.push(p); } };
  parcourir('api');
  vrai(emetteurs.length === 0, 'S6 aucun émetteur serveur ne pose encore `cat: \'veille\'`', emetteurs);

  // ── S7 : Ma journée et « Tout va bien ? » ───────────────────────────────────
  const journee = lire('src/ecrans/Comptabilite.jsx');
  vrai(!/<VeilleJournee\b/.test(journee), 'S7 Ma journée ne rend plus la carte de la veille des chiffres');
  vrai(/<VeilleJournee\s*\/>/.test(lire('src/ecrans/Reglages.jsx')), 'S7 Réglages → « Tout va bien ? » la garde, en silence');

  console.log(`\n${rouges ? '❌' : '✅'} audit-controles-silencieux : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ audit-controles-silencieux — ' + (e && e.stack || e)); process.exit(1); });
