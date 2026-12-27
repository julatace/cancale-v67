// Audit « le supplément par compte vendeur est RETIRÉ » — ⚠️ 19 déc. 2026 (Julien : « on peut
// faire 20, et 25 ») : Solo 20,00 € = une plateforme avec TOUS ses comptes ; Pro 25,00 € =
// toutes les plateformes. Le « +X € par compte Vinted de plus » du 13 nov. (lot 56,
// `PRIX_COMPTE_SUP_CENTIMES`, prix Stripe `vrm_compte_sup`) n'existe plus.
// Ce qui est vérifié (sur le VRAI code) :
//   1. la règle et les offres n'en portent plus rien (constantes, phrases) ;
//   2. le serveur n'achète ni ne retire jamais un compte de plus (410, aucun appel Stripe),
//      ne lit plus le prix `vrm_compte_sup`, et un ANCIEN abonnement qui en porte un article
//      n'est jamais bridé (deux articles ⇒ « pas su ») ; son prix affiché reste celui de
//      son offre (l'article de plus n'est pas compté comme « le prix ») ;
//   3. l'écran, l'accueil, l'aide et les CGV n'en parlent plus.
// `--prouve` : rejoue des MUTATIONS — chacune doit rendre du rouge.
// `AUDIT_RACINE=<arbre>` : le lancer sur un autre arbre (preuve sur le code d'avant).
// Aucune donnée réelle : tout est inventé ici.
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
let RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 2).join(' ')); } };

const MUTS = {
  constante: ['api/_lib/plan-offres.js', 'export const PRIX_PRO_CENTIMES = 2000;', 'export const PRIX_PRO_CENTIMES = 2000;\nexport const PRIX_COMPTE_SUP_CENTIMES = 300;'],
  route: ['api/compte.js', "if (corps && (corps.action === 'ajouter-sup' || corps.action === 'retirer-sup')) return repondre(res, 410,", "if (false) return repondre(res, 410,"],
  ancienArticle: ['api/compte.js', ".filter((x) => !(x && (x.price || x.plan) && String((x.price || x.plan).lookup_key || '') === 'vrm_compte_sup'))", ''],
  cgv: ['public/legal/cgv.html', '<p><b>Offre à 24,99 € par mois : toutes les plateformes, tout VRM.</b>', '<p><b>Compte vendeur de plus : 3,00 € par mois.</b></p><p><b>Offre à 24,99 € par mois : toutes les plateformes, tout VRM.</b>'],
};
const ARG = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (process.argv.includes('--prouve')) {
  let tous = true;
  for (const m of Object.keys(MUTS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: process.env });
    const rouge = r.status !== 0 && /❌/.test(r.stdout || '') && !/motif introuvable|mutation inconnue/.test(r.stdout || '');
    if (!rouge) tous = false;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'VERTE (le contrôle ne la voit pas)'}`);
  }
  process.exit(tous ? 0 : 1);
}
if (ARG) {
  const m = MUTS[ARG];
  if (!m) { console.log('mutation inconnue : ' + ARG); process.exit(2); }
  const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-sup-'));
  for (const d of ['api', 'src', 'public', 'scripts']) if (fs.existsSync(path.join(RACINE, d))) fs.cpSync(path.join(RACINE, d), path.join(dest, d), { recursive: true });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dest, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dest, 'node_modules'));
  const f = path.join(dest, m[0]); const src = fs.readFileSync(f, 'utf8');
  if (!src.includes(m[1])) { console.log('mutation « ' + ARG + ' » : motif introuvable'); process.exit(2); }
  fs.writeFileSync(f, src.split(m[1]).join(m[2]));
  RACINE = dest;
  console.log('⚠️  MUTATION « ' + ARG + ' » — ce contrôle DOIT sortir rouge.');
}

(async () => {
  console.log('── 1. La règle et les offres');
  await essaie('règle', async () => {
    const R = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-regle.js'));
    const O = await import('file://' + path.join(RACINE, 'api', '_lib', 'plan-offres.js'));
    const rest = ['PRIX_COMPTE_SUP_CENTIMES', 'prixCompteSupTexte', 'listeComptesSup', 'CLE_PRIX_COMPTE_SUP'].filter((k) => k in R || k in O);
    dit(rest.length === 0, 'plus aucune constante du supplément (règle, offres)', rest.join(', '));
    const phrases = JSON.stringify(O.OFFRES || {});
    dit(!/de plus|par compte|supplément|\+\s*\d/.test(phrases), 'les phrases des offres ne vendent plus de compte de plus', phrases.slice(0, 200));
    const sub = { items: { data: [{ id: 'si_1', quantity: 1, price: { lookup_key: 'vrm_mensuel' } }, { id: 'si_2', quantity: 3, price: { lookup_key: 'vrm_compte_sup' } }] }, metadata: { cgv_version: '2026-12-19', vrm_plateforme_solo: 'leboncoin' } };
    const lu = R.planDeLAbonnement(sub, { cleSolo: 'vrm_mensuel' });
    dit(lu.plan === null && !R.regleVentes({ plan: lu.plan, plateformeSolo: lu.plateforme }).bride, 'un ANCIEN abonnement avec des comptes de plus : « pas su », jamais bridé (il garde tout ce qu’il a payé)', JSON.stringify(lu));
  });

  console.log('── 2. Le serveur');
  const A = '11111111-1111-4111-8111-111111111111';
  let stripe = [], sub;
  const rep = (corps, status = 200) => new Response(typeof corps === 'string' ? corps : JSON.stringify(corps), { status, headers: { 'content-type': 'application/json' } });
  global.fetch = async (url, opts = {}) => {
    const u = String(url), m = opts.method || 'GET', h = opts.headers || {};
    const qui = String(h.Authorization || h.authorization || '').endsWith('aa.bb.A') ? { id: A, email: 'a@exemple.test' } : null;
    if (u.includes('/auth/v1/user')) return qui ? rep(qui) : rep({}, 401);
    if (u.includes('/rest/v1/rpc/vrm_acces_pour')) return rep(true);
    if (u.includes('/rest/v1/rpc/vrm_acces')) return qui ? rep({ obligatoire: false, proprietaire: false, acces: true, lecture: true }) : rep({}, 401);
    if (u.includes('/rest/v1/abonnements')) return rep(m === 'GET' ? [{ owner: A, statut: 'active', client_stripe: 'cus_A', abonnement_stripe: 'sub_A' }] : []);
    if (u.includes('/rest/v1/')) return rep([]);
    if (u.startsWith('https://api.stripe.com/v1/')) {
      const [chemin, qs = ''] = u.slice('https://api.stripe.com/v1/'.length).split('?');
      stripe.push({ m, chemin, qs: decodeURIComponent(qs) });
      if (chemin === 'prices') {
        const k = new URLSearchParams(qs).get('lookup_keys[]');
        const P = { vrm_mensuel: 2000, vrm_pro_mensuel: 2500, vrm_compte_sup: 300 }[k];
        return rep({ data: P ? [{ id: 'price_' + k, lookup_key: k, unit_amount: P, currency: 'eur', recurring: { interval: 'month', interval_count: 1 }, active: true }] : [] });
      }
      if (chemin === 'subscriptions/sub_A') return rep(sub);
      return rep({ data: [] });
    }
    return rep({}, 404);
  };
  process.env.STRIPE_SECRET_KEY = 'sk_test_banc'; process.env.STRIPE_WEBHOOK_SECRET = 'whsec_banc'; process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
  delete process.env.STRIPE_PRIX_PRO; delete process.env.STRIPE_PRIX_COMPTE_SUP;
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r; r.send = () => r; return r; };
  const req = ({ method = 'GET', mode, corps = null }) => {
    const buf = corps == null ? null : Buffer.from(JSON.stringify(corps), 'utf8');
    return { method, query: { mode }, headers: { authorization: 'Bearer aa.bb.A' }, async *[Symbol.asyncIterator]() { if (buf) yield buf; } };
  };
  await essaie('serveur', async () => {
    const compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default;
    const appel = async (o) => { const r = faireRes(); await compte(req(o), r); return r; };
    sub = { id: 'sub_A', status: 'active', customer: 'cus_A', metadata: { owner: A, cgv_version: '2026-11-13' },
      items: { data: [{ id: 'si_1', quantity: 1, price: { id: 'price_vrm_mensuel', lookup_key: 'vrm_mensuel', unit_amount: 1699, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } } },
        { id: 'si_2', quantity: 2, price: { id: 'price_vrm_compte_sup', lookup_key: 'vrm_compte_sup', unit_amount: 300, currency: 'eur', recurring: { interval: 'month', interval_count: 1 } } }] } };
    for (const action of ['ajouter-sup', 'retirer-sup']) {
      stripe = [];
      const r = await appel({ method: 'POST', mode: 'compte-vendeur', corps: { action, uid: '1008', cgv: true } });
      dit(r.code === 410 && !stripe.some((x) => x.m === 'POST'), `« ${action} » : 410, aucune écriture chez Stripe, rien prélevé`, `HTTP ${r.code} · ${stripe.filter((x) => x.m === 'POST').length} POST`);
    }
    stripe = [];
    const r = await appel({ mode: 'abonnement' });
    const c = r.corps || {};
    dit(r.code === 200 && !('comptesSup' in c) && !(c.offres && 'compteSup' in c.offres) && !stripe.some((x) => /vrm_compte_sup/.test(x.qs)),
      'la carte d’abonnement ne lit plus le prix `vrm_compte_sup` et n’offre plus de compte de plus', JSON.stringify({ sup: c.comptesSup, offre: c.offres && c.offres.compteSup }));
    dit(c.prixAbonnement && c.prixAbonnement.texte === '16,99 € / mois' && c.plan === null,
      'son ANCIEN abonnement (16,99 € + 2 comptes de plus) : il voit le prix de son offre, rien n’est bridé', JSON.stringify({ prix: c.prixAbonnement, plan: c.plan }));
  });

  console.log('── 3. L’écran, l’accueil, l’aide, les CGV');
  const ecran = ['src/abonnement/PlansSoloPro.jsx', 'src/abonnement/OffresVitrine.jsx', 'src/ecrans/Reglages.jsx', 'src/accueil-reglages.js', 'src/i18n/langues/fr/offres2025.js', 'src/i18n/langues/fr/tarifs.js']
    .map((f) => [f, sansCommentaires(lire(f))]);
  const fautifs = ecran.filter(([, t]) => /compte(s)? (Vinted )?de plus|ajouter-sup|retirer-sup|COMPTE_SUP|\bcomptesSup\b|prixCompteSup/.test(t)).map(([f]) => f);
  dit(fautifs.length === 0, 'l’écran d’abonnement, l’accueil et les tarifs ne vendent plus de compte de plus', fautifs.join(', '));
  const cgv = lire('public/legal/cgv.html').replace(/<[^>]+>/g, ' ');
  // (26 déc., noms de Julien : Starter, Pro, Elite — docs/passation/2026-12-26-offres-promesses.md) chaque prix avec SON nom, exact.
  // (24 déc., train app 7) Les CGV v10 nommaient les offres (« Offre Essentiel à 9,99 € », « Offre Tout VRM à 19,99 € »).
  dit(!/Compte vendeur de plus|par compte (Vinted )?(vendeur )?de plus/i.test(cgv) && /Offre Starter à 9,99 € par mois/.test(cgv) && /Offre Pro à 19,99 € par mois/.test(cgv) && /Offre Elite à 24,99 € par mois/.test(cgv) && !/Offre Une plateforme : 15,00/.test(cgv), 'les CGV (22 déc.) disent 9,99 €, 19,99 € et 24,99 €, sans supplément par compte');
  const aide = fs.existsSync(path.join(RACINE, 'public', 'aide')) ? fs.readdirSync(path.join(RACINE, 'public', 'aide')).filter((f) => f.endsWith('.html')).filter((f) => /compte(s)? (Vinted )?de plus/i.test(lire('public/aide/' + f))) : [];
  dit(aide.length === 0, 'l’aide en ligne n’en parle plus', aide.join(', '));

  console.log(`\n${ko ? '❌' : '✅'} audit-comptes-sup : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
