#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// audit-partenaires-pages — les VIREMENTS AUTOMATIQUES des créateurs lisent TOUTES leurs lignes (CLAUDE.md §4.5)
// ═══════════════════════════════════════════════════════════════════════════
// Supabase rend 1 000 lignes au plus, sans le dire, quel que soit `limit=`. Le passage du matin
// (api/_lib/partenaires-connect.js `passagePartenaires`) calcule le montant d'un VIREMENT Stripe à partir des
// commissions et des versements du créateur : une liste coupée à 1 000 lignes ⇒ un montant faux (argent faux).
// Ce banc EXÉCUTE le vrai passage contre un faux PostgREST qui coupe à 1 000 lignes comme le vrai (et sert l'ordre et
// le décalage), et un faux Stripe qui note le montant du transfert :
//   P1  1 500 commissions dues (1 € chacune) d'un créateur ⇒ UN transfert de 1 500,00 € (pas 1 000,00 €).
//   P2  un versement déjà fait parmi 1 200 lignes de versements ⇒ jamais reversé (le reste exact).
//   P3  les lectures portent un ordre (`order=`) : un décalage sans ordre n'est pas une pagination.
//   P4  le tableau de l'Administration (affiliation.js `donneesTableau`) compte plus de 1 000 parrains.
// Aucun réseau réel : `globalThis.fetch` est remplacé. Mutation : `--mutation=coupe` remet la lecture d'une page.
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'); const path = require('path'); const os = require('os');
const { pathToFileURL } = require('url');
const R = path.resolve(__dirname, '..');
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${l}${!ok && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); };

const PID = '11111111-2222-4333-8444-555555555555';
const PROPRIO = '99999999-2222-4333-8444-555555555555';
const MAINTENANT = Date.parse('2027-03-15T10:00:00Z');

function tables({ nCom = 1500, nVers = 0, verseMois = null } = {}) {
  const com = [];
  for (let i = 0; i < nCom; i++) com.push({ facture: 'in_' + String(i).padStart(6, '0'), partenaire: PID, filleul: 'f' + i, mois: i % 2 ? '2027-01' : '2027-02', montant_centimes: 100, facture_centimes: 1000, rembourse_centimes: 0, paye_le: '2027-01-10', due_le: '2027-02-10T00:00:00Z', annulee_le: null, annulee_raison: null });
  const vers = [];
  for (let i = 0; i < nVers; i++) vers.push({ id: 'v' + String(i).padStart(6, '0'), partenaire: PID, mois: verseMois || '2026-01', montant_centimes: 0, verse_le: '2026-02-01' });
  return {
    vrm_reglages: [{ cle: 'partenaire_pourcentage', valeur: '20' }, { cle: 'partenaire_versement_auto', valeur: '1' }, { cle: 'partenaire_seuil_versement', valeur: '5000' }, { cle: 'proprietaire', valeur: PROPRIO }],
    partenaires: [{ id: PID, code: 'CREA', type: 'createur', pause_le: null, acces_compte: null, acces_echeance: null, acces_ferme_le: '2027-01-01T00:00:00Z', acces_raison: 'x', prevenu_j7_le: 'x', prevenu_j0_le: 'x', connect_compte: 'acct_TEST1', connect_pret: true }],
    partenaire_commissions: com, partenaire_versements: vers, partenaire_transferts: [],
  };
}

function fauxFetch(T, journal) {
  return async (url, opts = {}) => {
    const u = new URL(String(url)); const m = String(opts.method || 'GET').toUpperCase();
    if (u.hostname === 'api.stripe.com') {
      const corps = new URLSearchParams(String(opts.body || ''));
      journal.transferts.push(Number(corps.get('amount')));
      return new Response(JSON.stringify({ id: 'tr_TEST' + journal.transferts.length }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    const table = u.pathname.replace(/^\/rest\/v1\//, '');
    if (m !== 'GET') { journal.ecritures.push({ m, table }); return new Response(m === 'POST' || m === 'PATCH' ? '[]' : '', { status: 201 }); }
    journal.lectures.push(u.search);
    let lignes = (T[table] || []).slice();
    for (const [k, v] of u.searchParams) {
      if (['select', 'limit', 'offset', 'order'].includes(k)) continue;
      const mm = /^(eq|in|not)\.(.*)$/.exec(v); if (!mm) continue;
      if (mm[1] === 'eq') lignes = lignes.filter((x) => String(x[k]) === mm[2]);
      if (mm[1] === 'in') { const l = mm[2].replace(/^\(|\)$/g, '').split(','); lignes = lignes.filter((x) => l.includes(String(x[k]))); }
    }
    const ordre = u.searchParams.get('order');
    if (ordre) { const c = ordre.split('.')[0]; lignes.sort((a, b) => String(a[c]).localeCompare(String(b[c]))); }
    const off = Number(u.searchParams.get('offset') || 0);
    const lim = Math.min(Number(u.searchParams.get('limit') || 1e9), 1000);   // le plafond de Supabase, sans le dire
    return new Response(JSON.stringify(lignes.slice(off, off + lim)), { status: 200, headers: { 'content-type': 'application/json' } });
  };
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'partenaires-pages-'));
  try {
    fs.cpSync(path.join(R, 'api'), path.join(tmp, 'api'), { recursive: true });
    fs.cpSync(path.join(R, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    const f = path.join(tmp, 'api/_lib/partenaires-connect.js');
    if (mut === 'coupe') {
      const s = fs.readFileSync(f, 'utf8');
      const ancre = 'async function lireTout(chemin, ordre) {';
      if (!s.includes(ancre)) { console.error('ancre absente'); process.exit(2); }
      fs.writeFileSync(f, s.replace(ancre, ancre + "\n  return lireT(`${chemin}&order=${ordre}`);"));
    }
    process.env.SUPABASE_URL = 'https://base.invalid';
    process.env.SUPABASE_SERVICE_KEY = 'service-test';
    process.env.STRIPE_SECRET_KEY = 'sk_test_banc';
    process.env.AFFILIATION_VIREMENTS_AUTO = '1';
    const P = await import(pathToFileURL(f).href);

    // P1
    { const j = { transferts: [], ecritures: [], lectures: [] }; globalThis.fetch = fauxFetch(tables({ nCom: 1500 }), j);
      const r = await P.passagePartenaires({ maintenant: MAINTENANT });
      dit(j.transferts.length === 1 && j.transferts[0] === 150000, 'P1 1 500 commissions de 1 € ⇒ un virement de 1 500,00 € (toutes les lignes lues)', { transferts: j.transferts, r });
      const sansOrdre = j.lectures.filter((q) => /offset=/.test(q) && !/order=/.test(q));
      dit(!sansOrdre.length, 'P3 chaque page porte un ordre', sansOrdre.slice(0, 3)); }
    // P2 : 1 200 versements (anciens, 0 €) + 1 versement réel de 1 000 € sur le mois 2027-01 : reste = 1 500 − 1 000 = 500 €.
    { const T = tables({ nCom: 1500, nVers: 1200 }); T.partenaire_versements.push({ id: 'zzzz', partenaire: PID, mois: '2027-01', montant_centimes: 75000, verse_le: '2027-02-12' });
      const j = { transferts: [], ecritures: [], lectures: [] }; globalThis.fetch = fauxFetch(T, j);
      await P.passagePartenaires({ maintenant: MAINTENANT });
      dit(j.transferts.length === 1 && j.transferts[0] === 75000, 'P2 un versement déjà fait (1 201e ligne) n’est jamais reversé : 1 500 € − 750 € = 750 €', j.transferts); }
    // P4 : le tableau de l'Administration (api/_lib/affiliation.js `donneesTableau`) : 1 500 codes de parrainage, tous comptés.
    { const T = { parrainage_codes: Array.from({ length: 1500 }, (_, i) => ({ owner: 'o' + String(i).padStart(5, '0'), code: 'C' + String(i).padStart(7, '0') })) };
      const j = { transferts: [], ecritures: [], lectures: [] }; globalThis.fetch = fauxFetch(T, j);
      const A = await import(pathToFileURL(path.join(tmp, 'api/_lib/affiliation.js')).href);
      const d = await A.donneesTableau();
      dit(d && Array.isArray(d.codesParrain) && d.codesParrain.length === 1500, 'P4 le tableau des parrains lit les 1 500 codes (pas 1 000)', d && d.codesParrain && d.codesParrain.length); }
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-partenaires-pages : ${n - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
