const { basculerSombre } = require('./_sombre.cjs');   // 9 déc. : « Mode sombre » = la pilule « Sombre » d'Apparence
// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'HEURE DE `main` POSÉE PAR LA BASE (5 déc., chantier « échelle client », lot 0-M de R8)
//
//  R8 va poser `updated_at = now()` par la BASE (déclencheur) à chaque écriture. L'app gardait comme témoin l'heure
//  qu'ELLE avait envoyée (`_snapNuage.maj`) : avec le déclencheur, la relecture suivante (`relireNuage`, au retour sur
//  l'onglet / toutes les 60 s) verrait une heure différente et relirait `main` ENTIÈRE (~470 Ko en vrai) après CHAQUE
//  écriture. Le correctif : l'écriture demande `updated_at` en retour et garde l'heure de la BASE.
//
//  Base à état à la vraie forme (`_base-ecritures.cjs`, PATCH conditionnel), app servie depuis dist/, gestes À L'ÉCRAN
//  (l'interrupteur du mode sombre de Paramètres). Données INVENTÉES. Pour chaque scénario :
//    · N écritures de `main` (un geste chacune, attendue en base), chacune suivie d'un retour sur l'onglet
//      (`visibilitychange` ⇒ `relireNuage`) ;
//    · on COMPTE les lectures ENTIÈRES de `main` (`select=owner,data…`) parties après les écritures.
//  Scénarios : « heure de l'app » (la base garde l'heure envoyée — l'état d'aujourd'hui) et « heure de la base »
//  (le déclencheur simulé, horloge décalée). Exige : 0 relecture entière dans les DEUX ; chaque écriture acceptée.
//  Lancer : node scripts/bancs/main-heure-base.cjs  (BANC_N écritures, défaut 4)
// ════════════════════════════════════════════════════════════════════════════
const H = require('./_base-ecritures.cjs');
const N = Number(process.env.BANC_N) || 4;
const UID = '424242';
const frais = (ms) => new Date(Date.now() - ms).toISOString();
let ko = 0;
const dit = (bon, quoi, d) => { if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${d !== undefined ? ' — ' + String(d).slice(0, 300) : ''}`); };

function fabriquer() {
  return H.creerBase({
    accounts: [{ id: 1, vinted_user_id: UID, login: 'vendeur_banc', domain: 'www.vinted.fr', updated_at: frais(3600e3), created_at: frais(60 * 86400000) }],
    lignes: [
      { id: 'main', updated_at: frais(86400e3), data: { rev: 1, vrm_prenom: 'Banc', vinted_dark: false, vinted_annonce_numeros: {}, vinted_used_numeros: [], vrm_bienvenue_vue: { at: 'banc' } } },
      { id: `harvest_${UID}_profile`, data: { capturedAt: frais(60e3), payload: { user: { id: Number(UID), login: 'vendeur_banc' } } } },
      { id: `harvest_${UID}_orders_sold`, data: { capturedAt: frais(60e3), nItems: 0, payload: { my_orders: [] } } },
    ],
  });
}
const lecturesEntieres = (base, depuis) => base.lectures.filter((l) => l.at >= depuis && /[?&]id=eq\.main(&|$)/.test(l.url) && /select=(owner,)?data(,updated_at)?(&|$)/.test(l.url)).length;

async function scenario(nav, srv, heureBase) {
  const base = fabriquer();
  base.heureBase = heureBase;
  const A = await H.appareil(nav, base, { nom: 'A' });
  const p = await A.ouvrir('A');
  await p.pg.goto(srv.url + '/?tab=settings', { waitUntil: 'domcontentloaded' });
  await H.attendre(async () => (await p.pg.locator('[data-reglage-sombre], [data-categorie-ouvrir="apparence"]').count()) > 0, 20000);
  // La première synchro de l'app (lecture, fusion, éventuelle écriture de départ) se pose avant le premier geste.
  let r0 = (H.dataMain(base) || {}).rev;
  for (let k = 0; k < 10; k++) { await p.pg.waitForTimeout(2000); const r = (H.dataMain(base) || {}).rev; if (k >= 3 && r === r0) break; r0 = r; }
  const t0 = Date.now();
  let acceptees = 0;
  for (let i = 0; i < N; i++) {
    const voulu = !((H.dataMain(base) || {}).vinted_dark === true);
    const rev0 = (H.dataMain(base) || {}).rev;
    await basculerSombre(p.pg);
    const ok = await H.attendre(() => { const d = H.dataMain(base) || {}; return d.rev !== rev0; }, 15000); void voulu;
    if (ok) acceptees++;
    await p.pg.waitForTimeout(6000);   // au-delà de la garde de 5 s de `relireNuage`
    await p.pg.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await p.pg.waitForTimeout(1500);
  }
  const entieres = lecturesEntieres(base, t0);
  if (process.env.BANC_DEBUG) for (const e of H.ecrituresMain(base, t0)) console.log('    écriture', e.meth, e.resultat, (e.url.match(/data->>rev=[^&]*/) || [''])[0], JSON.stringify(e.corps && e.corps.data ? { rev: e.corps.data.rev, dark: e.corps.data.vinted_dark } : null));
  if (process.env.BANC_DEBUG) for (const l of base.lectures.filter((l) => l.at >= t0 && /id=eq\.main/.test(l.url))) console.log('    lecture', l.url.replace(/^.*app_data/, '').slice(0, 140));
  const erreurs = p.errs.slice();
  await A.fermer();
  return { acceptees, entieres, erreurs, maj: (base.lignes.get('main') || {}).updated_at };
}

(async () => {
  const srv = await H.serveur(process.env.BANC_PORT || 0);
  const nav = await H.lancer();
  try {
    for (const [nom, heureBase] of [['heure de l’app (aujourd’hui)', false], ['heure posée par la base (déclencheur simulé)', true]]) {
      console.log(`\n${nom}`);
      const r = await scenario(nav, srv, heureBase);
      dit(r.acceptees === N, `${N} écritures de main acceptées par la base (un geste chacune)`, `${r.acceptees}/${N}`);
      dit(r.entieres === 0, 'aucune relecture ENTIÈRE de main après ses propres écritures', `${r.entieres} lecture(s) entière(s)`);
      dit(!r.erreurs.length, 'aucune erreur d’app', r.erreurs.join(' | '));
    }
  } finally { await nav.close(); srv.close && srv.close(); }
  console.log(ko ? `\n❌ main-heure-base : ${ko} contrôle(s) non conforme(s)` : '\n✅ main-heure-base : l’heure de la base est gardée, main n’est jamais relue entière après ses propres écritures');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log(e && e.stack); process.exit(1); });
