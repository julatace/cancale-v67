// (3 déc., capte-en-direct) La veille (src/tempsReel.js) contre une base qui suit la VRAIE forme :
//   · `updated_at` n'est JAMAIS estampillé par l'extension (`supabaseUpsert` sans `updated_at`, aucun déclencheur, §4.3) :
//     une ligne réécrite garde sa date de création ;
//   · `meta` = `vrm_meta(id, data)` (migration 004) : les scalaires de PREMIER niveau de `data` (≤ 600 car.) ;
//   · les lignes telles que l'extension les écrit : `lbc_listings` (`updatedAt`), `capte_journal_*` (`at`),
//     `panel_colis_relais` (aucune date de premier niveau : { [tx]: {...} }), `harvest_*_orders_sold` (`capturedAt`) ;
//   · le message Realtime = exactement la charge du déclencheur de la 040 : { id, owner, updated_at, cap, rev, sup, pg }.
// La requête de la sonde est celle de l'app (`requeteVeille`, src/tempsReel.js ; sur une version qui ne l'a pas, la
// chaîne exacte d'App.jsx d'avant), évaluée ici comme PostgREST (`or=(…gt.…)`, `select=` alias:meta->>clé).
// node --test scripts/tests/capte-en-direct.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as TR from '../../src/tempsReel.js';
const { creerVeille, SEL_VEILLE, quoiDe } = TR;
const requete = TR.requeteVeille || ((uid, x) => { const q = `%22${encodeURIComponent(x)}%22`; return `owner=eq.${uid}&or=(updated_at.gt.${q},meta->>capturedAt.gt.${q},meta->>purgedAt.gt.${q})&select=${SEL_VEILLE}`; });

const iso = (t) => new Date(t).toISOString();
const vrmMeta = (d) => { const m = {}; for (const [k, v] of Object.entries(d || {})) if (['string', 'number', 'boolean'].includes(typeof v) && JSON.stringify(v).length <= 600) m[k] = v; return m; };

function base(h) {
  const rows = new Map();
  const ecouteurs = [];
  return {
    rows,
    // Un upsert de l'EXTENSION (merge-duplicates) : `updated_at` garde la date de création.
    ecrire(owner, id, data) {
      const avant = rows.get(id);
      const r = { id, owner, updated_at: avant ? avant.updated_at : iso(h.t), data, meta: vrmMeta(data) };
      rows.set(id, r);
      const m = r.meta;
      for (const f of ecouteurs) f({ id, owner, updated_at: r.updated_at, cap: m.capturedAt ?? null, rev: m.rev != null ? String(m.rev) : null, sup: m.supprime != null ? String(m.supprime) : null, pg: m.purgedAt ?? null });
    },
    surRealtime(f) { ecouteurs.push(f); },
    // GET app_data?<requête> comme PostgREST.
    get(qs) {
      const params = qs.split('&').map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i), decodeURIComponent(kv.slice(i + 1))]; });
      let L = [...rows.values()]; let sel = '';
      for (const [k, v] of params) {
        if (k === 'owner') L = L.filter((r) => r.owner === v.replace(/^eq\./, ''));
        else if (k === 'select') sel = v;
        else if (k === 'or') {
          const conds = v.replace(/^\(|\)$/g, '').split(/,(?=updated_at\.|meta->>)/).map((c) => {
            const m = /^(updated_at|meta->>([A-Za-z_]+))\.gt\."(.*)"$/.exec(c); assert.ok(m, 'condition inconnue : ' + c);
            return (r) => { const val = m[2] ? r.meta[m[2]] : r.updated_at; return val != null && String(val) > m[3]; };
          });
          L = L.filter((r) => conds.some((f) => f(r)));
        }
      }
      return L.map((r) => { const o = {}; for (const ch of sel.split(',')) { const m = /^(?:([^:]+):)?(?:meta->>(.+)|(.+))$/.exec(ch); const nom = m[1] || m[3] || m[2]; o[nom] = m[2] ? (r.meta[m[2]] != null ? String(r.meta[m[2]]) : null) : r[m[3]]; } return o; });
    },
  };
}
function horloge(t0 = Date.parse('2026-12-03T09:00:00Z')) {
  const h = { t: t0, timers: [] };
  h.maintenant = () => h.t;
  h.minuteur = (f, ms) => { const x = { f, at: h.t + ms }; h.timers.push(x); return x; };
  h.annuler = (x) => { h.timers = h.timers.filter((y) => y !== x); };
  h.avancer = (ms) => { h.t += ms; for (const x of h.timers.slice().sort((a, b) => a.at - b.at)) if (x.at <= h.t) { h.timers = h.timers.filter((y) => y !== x); x.f(); } };
  return h;
}
function monter(h, db, { realtime = false } = {}) {
  const recus = [];
  const v = creerVeille({ uid: 'U', maintenant: h.maintenant, minuteur: h.minuteur, annuler: h.annuler,
    lireDepuis: async (x) => db.get(requete('U', x)), diffuser: (d) => recus.push(d) });
  if (realtime) db.surRealtime((r) => v.recu(r));
  const signaux = (quoi) => recus.filter((d) => d.quoi.some((q) => q.quoi === quoi)).length;
  return { v, recus, signaux };
}

test('quoiDe : le journal capté est une famille (sans compte)', () => {
  assert.deepEqual(quoiDe('capte_journal_0123456789abcdef'), { quoi: 'capte', uid: null });
});

test('sonde seule : une ligne Leboncoin réécrite (updatedAt) est revue à CHAQUE écriture', async () => {
  const h = horloge(); const db = base(h);
  db.ecrire('U', 'lbc_listings', { items: {}, updatedAt: iso(h.t) });
  h.avancer(2 * 3600000); const m = monter(h, db);
  h.avancer(60000); await m.v.sonder();               // premier passage : ce qui était là avant n'est pas neuf
  assert.equal(m.signaux('lbc'), 0);
  h.avancer(60000); db.ecrire('U', 'lbc_listings', { items: { a: 1 }, updatedAt: iso(h.t) });
  h.avancer(15000); await m.v.sonder();
  assert.equal(m.signaux('lbc'), 1, 'la 2e écriture (updated_at inchangé) doit être vue');
  h.avancer(120000); db.ecrire('U', 'lbc_listings', { items: { a: 1, b: 2 }, updatedAt: iso(h.t) });
  h.avancer(15000); await m.v.sonder();
  assert.equal(m.signaux('lbc'), 2, 'la 3e aussi');
  h.avancer(15000); await m.v.sonder();
  assert.equal(m.signaux('lbc'), 2, 'rien de redit sans écriture');
});

test('sonde seule : le journal capté (at) réécrit est revu', async () => {
  const h = horloge(); const db = base(h);
  const id = 'capte_journal_0123456789abcdef';
  db.ecrire('U', id, { nav: 'x', at: iso(h.t), e: [] });
  h.avancer(2 * 3600000); const m = monter(h, db);
  h.avancer(5000); await m.v.sonder();
  h.avancer(60000); db.ecrire('U', id, { nav: 'x', at: iso(h.t), e: [{ s: 'ventes' }] });
  h.avancer(15000); await m.v.sonder();
  assert.equal(m.signaux('capte'), 1);
});

test('Realtime : un code de retrait (panel_colis_relais, aucune date) est dit à CHAQUE écriture, une fois', async () => {
  const h = horloge(); const db = base(h);
  db.ecrire('U', 'panel_colis_relais', { 1: { tx: '1' } });
  h.avancer(2 * 3600000); const m = monter(h, db, { realtime: true });
  h.avancer(5000); await m.v.sonder();
  h.avancer(60000); db.ecrire('U', 'panel_colis_relais', { 1: { tx: '1' }, 2: { tx: '2' } });
  assert.equal(m.signaux('retrait'), 1, '1re écriture vue');
  h.avancer(60000); db.ecrire('U', 'panel_colis_relais', { 1: { tx: '1' }, 2: { tx: '2' }, 3: { tx: '3' } });
  assert.equal(m.signaux('retrait'), 2, '2e écriture vue (même version au message)');
  h.avancer(15000); await m.v.sonder();
  assert.equal(m.signaux('retrait'), 2, 'la sonde ne la redit pas');
});

test('Realtime + sonde : une écriture Leboncoin dite une fois, pas deux', async () => {
  const h = horloge(); const db = base(h);
  db.ecrire('U', 'lbc_ventes', { ventes: [], updatedAt: iso(h.t) });
  h.avancer(2 * 3600000); const m = monter(h, db, { realtime: true });
  h.avancer(5000); await m.v.sonder();
  h.avancer(60000); db.ecrire('U', 'lbc_ventes', { ventes: [1], updatedAt: iso(h.t) });
  assert.equal(m.signaux('lbc'), 1);
  h.avancer(15000); await m.v.sonder();
  assert.equal(m.signaux('lbc'), 1, 'la sonde retrouve la même écriture : rien de redit');
  h.avancer(60000); db.ecrire('U', 'lbc_ventes', { ventes: [1, 2], updatedAt: iso(h.t) });
  assert.equal(m.signaux('lbc'), 2);
});

test('Realtime + sonde : une vente Vinted (capturedAt) reste dite une fois (comme avant)', async () => {
  const h = horloge(); const db = base(h);
  db.ecrire('U', 'harvest_42_orders_sold', { capturedAt: iso(h.t), nItems: 1 });
  h.avancer(2 * 3600000); const m = monter(h, db, { realtime: true });
  h.avancer(5000); await m.v.sonder();
  h.avancer(60000); db.ecrire('U', 'harvest_42_orders_sold', { capturedAt: iso(h.t), nItems: 2, at: iso(h.t) });
  assert.equal(m.signaux('ventes'), 1);
  h.avancer(15000); await m.v.sonder();
  assert.equal(m.signaux('ventes'), 1);
});
