#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « VUE D'ENSEMBLE » DU PROPRIÉTAIRE (20 déc.) — src/admin/vueEnsemble.js + les trois routes du propriétaire
//  EXÉCUTE la règle et les VRAIES routes serveur (api/_lib/pilotage.js, usage-pilotage.js, admin-tableau.js) :
//   S · porte SERVEUR : un compte qui n'est pas le propriétaire ⇒ 403 sur les trois routes, et AUCUNE lecture de données
//       après la porte (le faux serveur compte les requêtes) ; sans session ⇒ 401 ;
//   R · trois états : en lecture ⇒ undefined ; route refusée / panne ⇒ null + la raison (jamais 0) ; valeurs lues telles quelles ;
//       revenus de la base ⇒ « au moins » ; publications et offres ⇒ « pas agrégé », jamais estimées ;
//   P · rien de personnel : la règle ne recopie aucune chaîne venue des routes sauf les clés de fonction (liste fermée) ;
//   C · branché : Pilotage (propriétaire seul) monte la vue, chargée à la demande ; 5 langues.
//  `--mutation` : chaque règle affaiblie doit rougir.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const os = require('os');
const R = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log('  ❌ ' + q + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } };

async function verifier(racine, { muet = false } = {}) {
  let okL = 0, koL = 0;
  const d = (b, q, x) => { if (b) okL++; else koL++; if (!muet) dit(b, q, x); };
  const imp = (f) => import('file://' + path.join(racine, f) + '?t=' + Date.now() + Math.random());
  const { vueEnsemble } = await imp('src/admin/vueEnsemble.js');

  // ── S : la porte serveur ──────────────────────────────────────────────────────────────────────────────────────────────
  const PROPRIO = '11111111-1111-4111-8111-111111111111', AUTRE = '22222222-2222-4222-8222-222222222222';
  const env = { SUPABASE_URL: 'https://base.test', SUPABASE_SERVICE_KEY: 'cle-inventee', VRM_OWNER_UID: PROPRIO };
  const routes = [
    ['pilotage', (await imp('api/_lib/pilotage.js')).routePilotage, { prix: { solo: 2000, pro: 2500 } }],
    ['usage', (await imp('api/_lib/usage-pilotage.js')).routeUsageAdmin, {}],
    ['tableau', (await imp('api/_lib/admin-tableau.js')).routeTableauAdmin, {}],
  ];
  for (const [nom, route, extra] of routes) {
    const lus = [];
    const fetcher = async (u) => { lus.push(String(u)); return { ok: true, status: 200, json: async () => [], headers: { get: () => null } }; };
    const r = await route({ utilisateur: { id: AUTRE }, env, fetcher, frais: true, ...extra });
    d(r && r.code === 403 && r.corps && r.corps.ok === false, `S · ${nom} : un autre compte ⇒ 403`, r && r.code);
    d(lus.length === 0, `S · ${nom} : aucune donnée lue avant la porte`, lus);
    const s = await route({ utilisateur: null, env, fetcher, frais: true, ...extra });
    d(s && s.code === 401, `S · ${nom} : sans session ⇒ 401`, s && s.code);
  }

  // ── R : les trois états ───────────────────────────────────────────────────────────────────────────────────────────────
  const lecture = vueEnsemble({});
  d(['utilisateurs', 'actifs', 'extensions', 'favoris', 'revenus'].every((k) => lecture.tuiles[k].valeur === undefined) && lecture.fonctions === undefined, 'R · en lecture ⇒ undefined partout (squelettes)', lecture.tuiles);
  const refus = vueEnsemble({ pilotage: { ok: false, raison: 'proprietaire' }, usage: { ok: false, raison: 'proprietaire' }, tableau: { ok: false, raison: 'proprietaire' } });
  d(Object.values(refus.tuiles).every((t) => t.valeur === null && t.raison === 'proprietaire'), 'R · route refusée ⇒ null + « proprietaire », jamais 0', refus.tuiles);
  const panne = vueEnsemble({ pilotage: null, usage: null, tableau: null });
  d(Object.values(panne.tuiles).every((t) => t.valeur === null && t.raison), 'R · panne ⇒ null + une raison', panne.tuiles);
  const pilotage = { ok: true, inscrits: { total: 412, nouveaux30: 37 }, actifs: { j7: 120, j30: 260 }, revenus: { etat: 'base', mensuelCentimes: 184500, abonnements: 81, auMoins: true }, raisons: {} };
  const usage = { ok: true, usage: { versions: [{ version: '5.735.0', vendeurs: 50 }, { version: '5.720.0', vendeurs: 12 }, { version: 'aucune', vendeurs: 30 }], fonctions: [{ cle: 'favoris', vendeurs: 44 }, { cle: 'republier', vendeurs: 31 }], parcours: [{ cle: 'republier', etapes: [{ cle: 'f:republier', n: 40 }, { cle: 'e:repub-lance', n: 29 }] }] }, favoris: { messages: 1530, vendues: 96 }, raisons: {} };
  const tableau = { ok: true, garde: { totaux: { captcha: 3, pause: 2, '429': 1, '403': 0 }, comptesTouches: 4 }, raisons: {} };
  const v = vueEnsemble({ pilotage, usage, tableau });
  d(v.tuiles.utilisateurs.valeur === 412 && v.tuiles.utilisateurs.sous === 37, 'R · utilisateurs = inscrits.total (+ nouveaux 30 j)', v.tuiles.utilisateurs);
  d(v.tuiles.actifs.valeur === 120 && v.tuiles.actifs.sous === 260, 'R · actifs 7 j (30 j dessous)', v.tuiles.actifs);
  d(v.tuiles.extensions.valeur === 62 && v.tuiles.extensions.sous === 92, 'R · extensions connectées = versions vues hors « aucune »', v.tuiles.extensions);
  d(v.tuiles.favoris.valeur === 1530 && v.tuiles.favoris.sous === 96, 'R · messages aux favoris envoyés, vendus ensuite', v.tuiles.favoris);
  d(v.tuiles.revenus.valeur === 184500 && v.tuiles.revenus.auMoins === true && v.tuiles.revenus.abonnes === 81, 'R · revenus de la base ⇒ « au moins »', v.tuiles.revenus);
  d(v.actions.republier.valeur === 29, 'R · republier = vendeurs au bout du parcours (lancé)', v.actions.republier);
  d(v.actions.publications.valeur === null && v.actions.publications.raison === 'pas-agrege' && v.actions.offres.valeur === null && v.actions.offres.raison === 'pas-agrege', 'R · publications et offres : « pas agrégé », jamais estimées', v.actions);
  d(v.garde && v.garde.captcha === 3 && v.garde.pauses === 3, 'R · garde : captchas et pauses de la semaine', v.garde);
  const sansUsage = vueEnsemble({ pilotage, usage: { ok: true, usage: null, favoris: null, raisons: { usage: 'migration-062', favoris: 'base' } }, tableau });
  d(sansUsage.tuiles.extensions.valeur === null && sansUsage.tuiles.extensions.raison === 'migration-062' && sansUsage.fonctions === null && sansUsage.fonctionsRaison === 'migration-062', 'R · migration 062 absente ⇒ « — » et la raison', sansUsage);
  const zero = vueEnsemble({ pilotage: { ok: true, inscrits: { total: 0, nouveaux30: 0 }, actifs: { j7: 0, j30: 0 }, revenus: { etat: 'stripe-absent' }, raisons: {} }, usage, tableau });
  d(zero.tuiles.utilisateurs.valeur === 0 && zero.tuiles.revenus.valeur === null && zero.tuiles.revenus.raison === 'stripe-absent', 'R · un vrai 0 reste 0 ; Stripe absent sans base ⇒ pas su', zero.tuiles);

  // ── P : rien de personnel ─────────────────────────────────────────────────────────────────────────────────────────────
  const piege = vueEnsemble({ pilotage: { ...pilotage, email: 'quelqu.un@exemple.test' }, usage: { ...usage, usage: { ...usage.usage, fonctions: [{ cle: 'favoris', vendeurs: 1, pseudo: 'vendeur_x' }] } }, tableau });
  const txt = JSON.stringify(piege);
  d(!/exemple\.test|vendeur_x/.test(txt), 'P · aucune chaîne personnelle recopiée', txt.slice(0, 200));

  // ── C : branché ───────────────────────────────────────────────────────────────────────────────────────────────────────
  const reg = fs.readFileSync(path.join(racine, 'src/ecrans/Reglages.jsx'), 'utf8');
  d(/const VueEnsemble = lazySur\(\(\) => import\('\.\.\/admin\/VueEnsemble\.jsx'\)\)/.test(reg), 'C · chargée à la demande');
  d(/proprioInst && \{ id:'pilotage-usage'[^\n]*<VueEnsemble entetes=\{enTeteSession\}\/>/.test(reg), 'C · montée dans Pilotage, propriétaire seul');
  const comp = fs.readFileSync(path.join(racine, 'src/admin/VueEnsemble.jsx'), 'utf8');
  d(!/localStorage|sessionStorage|save\(|method:\s*'POST'/.test(comp), 'C · aucune écriture, rien rangé dans le navigateur');
  const cles = [...comp.matchAll(/tr\('(ve\.[a-zA-Z0-9_.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')).concat(['proprietaire', 'session', 'migration_062', 'stripe_absent', 'pas_agrege', 'base'].map((r) => 've.raison.' + r));
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const f = path.join(racine, `src/i18n/langues/${lg}/vueEnsemble.js`);
    const t = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
    d(cles.every((k) => t.includes(`"${k}"`)), `C · textes en ${lg}`);
  }
  return { ok: okL, ko: koL };
}

async function mutation() {
  const MUT = [
    ['porte ouverte (pilotage)', 'api/_lib/pilotage.js', "if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403", "if (false) return { code: 403"],
    ['pas su devient 0', 'src/admin/vueEnsemble.js', "const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);", "const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);"],
    ['« aucune » comptée comme extension', 'src/admin/vueEnsemble.js', "x.version !== 'aucune'", "x.version !== 'jamais'"],
    ['offres estimées', 'src/admin/vueEnsemble.js', "offres: { valeur: ub === undefined ? undefined : null,", "offres: { valeur: ub === undefined ? undefined : 0,"],
    ['au moins oublié', 'src/admin/vueEnsemble.js', "auMoins: !!(rb && rb.revenus && (rb.revenus.auMoins || rb.revenus.etat === 'base'))", 'auMoins: false'],
  ];
  let tues = 0;
  for (const [nom, f, a, b] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ve-'));
    for (const x of ['src', 'api', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true, filter: (s) => !/node_modules/.test(s) });
    const p = path.join(t, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('  ⚠️ mutation introuvable : ' + nom); ko++; continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = await verifier(t, { muet: true });
    if (r.ko > 0) { tues++; console.log('  ✅ mutation « ' + nom + ' » ⇒ rouge (' + r.ko + ')'); } else { ko++; console.log('  ❌ mutation « ' + nom + ' » reste verte'); }
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`  ${tues}/${MUT.length} mutations tuées`);
}

(async () => {
  await verifier(R);
  if (process.argv.includes('--mutation')) await mutation();
  console.log(`\n${ko ? '❌' : '✅'} audit-vue-ensemble : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
