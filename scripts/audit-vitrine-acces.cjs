// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA VITRINE NE PROMET JAMAIS « SANS CARTE » QUAND L'ACCÈS EST COUPÉ (ni l'inverse)
//        node scripts/audit-vitrine-acces.cjs [--mutation]
//  (18 déc., revue de lancement n°5) L'interrupteur du jour J vit en deux endroits : la base
//  (`vrm_reglages.abonnement_obligatoire`, lue par `vrm_acces`) et la page publique (`ACCES_OFFERT`,
//  src/accueil-reglages.js, lue au build). En basculer un seul ⇒ la page ment. Ce contrôle :
//   V1 api/_lib/vitrine-acces.js IMPORTE ACCES_OFFERT (la valeur de la page servie, jamais une copie) et lit la
//      base avec la règle de `vrm_acces` (seul '1' exige ; absent ⇒ offert — même `coalesce(…,'0') = '1'`) ;
//   V2 exécuté, les 4 combinaisons + les pannes : base '1' et page « offert » ⇒ diverge ; base '0'/absente et page
//      « payant » ⇒ diverge ; d'accord ⇒ ok ; base muette (500, réseau, forme inconnue) ⇒ « pas su », jamais ok ;
//   V3 le VRAI /api/sante (api/compte.js, monde simulé scripts/_monde-paiement.cjs) publie `vitrine` et passe à
//      « diverge » quand la base exige l'abonnement alors que la page l'offre ;
//   V4 la surveillance horaire (scripts/surveiller-prod.mjs, exécutée sur un faux /api/sante) et la sonde après
//      mise en ligne (scripts/verifier-production.mjs) font une ALERTE sur « diverge ».
//  La page elle-même (« Gratuit pour l'instant », « Sans carte bancaire » sous ACCES_OFFERT) est jugée par le banc
//  scripts/bancs/accueil.cjs et scripts/audit-sans-carte.cjs.
//  --mutation : chaque règle rougit sur une copie affaiblie (dossier jetable, rien n'est écrit dans le dépôt).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const FICHIERS = ['api/_lib/vitrine-acces.js', 'api/_lib/cle.js', 'api/_lib/fetch-delai.js', 'src/accueil-reglages.js', 'src/extensionLien.js', 'api/_lib/plan-offres.js', 'api/_lib/plan-regle.js', 'api/_lib/plateformes-ouvertes.js', 'scripts/surveiller-prod.mjs', 'scripts/verifier-production.mjs', 'api/compte.js'];
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel), 'utf8'); } catch (_) { return ''; } };
const etat = () => Object.fromEntries(FICHIERS.map((f) => [f, lire(f)]));
const sc = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

let n = 0;
// Écrit l'arbre (affaibli ou non) dans un dossier jetable et importe un module de cet arbre.
async function arbre(x) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), `vrm-vitrine-${n++}-`));
  fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
  // (21 déc.) les prix de l'accueil viennent d'api/_lib/plan-offres.js : copié aussi ; (21 déc., landing-seo) et l'année
  // (MOIS_PAYES_ANNUEL) d'api/_lib/plan-regle.js. (23 déc.) plan-regle lit la liste « Bientôt » d'api/_lib/plateformes-ouvertes.js : copiée aussi.
  for (const f of ['api/_lib/vitrine-acces.js', 'api/_lib/cle.js', 'api/_lib/fetch-delai.js', 'src/accueil-reglages.js', 'src/extensionLien.js', 'api/_lib/plan-offres.js', 'api/_lib/plan-regle.js', 'api/_lib/plateformes-ouvertes.js', 'scripts/surveiller-prod.mjs']) {
    fs.mkdirSync(path.join(d, path.dirname(f)), { recursive: true });
    fs.writeFileSync(path.join(d, f), x[f]);
  }
  return { d, imp: (f) => import('file://' + path.join(d, f)), fin: () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} } };
}
const rep = (status, corps) => ({ ok: status >= 200 && status < 300, status, json: async () => (typeof corps === 'string' ? JSON.parse(corps) : corps), text: async () => (typeof corps === 'string' ? corps : JSON.stringify(corps)), headers: { get: () => 'application/json' } });

async function juger(x, bavard = true, avecSante = true) {
  let ko = 0;
  const dit = (bon, quoi, detail) => { if (!bon) ko++; if (bavard) console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && detail ? ' — ' + detail : ''}`); };
  const v = sc(x['api/_lib/vitrine-acces.js']);
  // V1
  dit(/import\s*\{\s*ACCES_OFFERT\s*\}\s*from\s*'\.\.\/\.\.\/src\/accueil-reglages\.js'/.test(v) && !/ACCES_OFFERT\s*=\s*(true|false)/.test(v),
    'V1 la valeur de la page est IMPORTÉE de src/accueil-reglages.js (aucune copie)');
  dit(/vrm_reglages\?cle=eq\.abonnement_obligatoire/.test(v), 'V1 la base est lue sur `abonnement_obligatoire` (le réglage de vrm_acces)');

  const A = await arbre(x);
  try {
    let M;
    try { M = await A.imp('api/_lib/vitrine-acces.js'); } catch (e) { dit(false, 'api/_lib/vitrine-acces.js se charge', e.message); return ko; }
    const R0 = (await A.imp('src/accueil-reglages.js')).ACCES_OFFERT;
    const base = (corps, status = 200) => async () => rep(status, corps);
    const cas = async (fetcher, accesOffert) => { try { return await M.concordanceVitrine({ url: 'https://base.exemple', cle: 'eyJx', fetcher, accesOffert }); } catch (e) { return { erreur: e.message }; } };
    // V2
    const t = [
      ['base exige, page « offert »', base([{ valeur: '1' }]), true, 'diverge'],
      ['base offre (0), page « payant »', base([{ valeur: '0' }]), false, 'diverge'],
      ['réglage absent (= offert, comme vrm_acces), page « payant »', base([]), false, 'diverge'],
      ['base exige, page « payant »', base([{ valeur: '1' }]), false, 'ok'],
      ['base offre, page « offert »', base([{ valeur: '0' }]), true, 'ok'],
      ['réglage absent, page « offert »', base([]), true, 'ok'],
      ['valeur nulle (= offert), page « payant »', base([{ valeur: null }]), false, 'diverge'],
      ['base en 500', base({ message: 'panne' }, 500), true, 'pas-su'],
      ['réseau coupé', async () => { throw new Error('réseau'); }, true, 'pas-su'],
      ['forme inconnue', base({ pas: 'une liste' }), false, 'pas-su'],
    ];
    for (const [nom, f, offert, attendu] of t) {
      const r = await cas(f, offert);
      dit(r && r.etat === attendu, `V2 ${nom} ⇒ ${attendu}`, JSON.stringify(r));
    }
    const sansCle = await M.concordanceVitrine({ url: 'https://base.exemple', cle: '', fetcher: base([{ valeur: '0' }]), accesOffert: true }).catch(() => null);
    dit(sansCle && sansCle.etat === 'pas-su', 'V2 sans clé de service ⇒ « pas su », jamais ok', JSON.stringify(sansCle));
    const parDefaut = await M.concordanceVitrine({ url: 'https://base.exemple', cle: 'eyJx', fetcher: base([{ valeur: R0 === true ? '1' : '0' }]) }).catch(() => null);
    dit(parDefaut && parDefaut.etat === 'diverge' && parDefaut.vitrine === (R0 === true ? 'offert' : 'exige'), `V2 sans valeur imposée, la page jugée est celle du dépôt (ACCES_OFFERT = ${R0})`, JSON.stringify(parDefaut));

    // V4 — la surveillance horaire, exécutée sur un faux vrm.center.
    const avant = global.fetch;
    try {
      let vitrineServie = { etat: 'diverge', base: 'exige', vitrine: 'offert' };
      global.fetch = async (u) => (String(u).includes('/api/sante') ? rep(200, { ok: true, etat: { base: 'ok' }, vitrine: vitrineServie }) : { ok: true, status: 200, text: async () => '<html></html>', headers: { get: () => 'text/html' } });
      const S = await A.imp('scripts/surveiller-prod.mjs');
      const e1 = await S.essai();
      dit(e1 && e1.ok === false && e1.raisons.some((r) => /désaccord/.test(r)), 'V4 surveillance horaire : « diverge » ⇒ alerte (issue GitHub)', JSON.stringify(e1 && e1.raisons));
      vitrineServie = { etat: 'pas-su', base: null, vitrine: 'offert' };
      const e2 = await S.essai();
      dit(e2 && e2.ok === true, 'V4 surveillance horaire : « pas su » seul ne réveille personne (la base en panne a sa propre alerte)', JSON.stringify(e2 && e2.raisons));
    } catch (e) { dit(false, 'V4 surveillance horaire exécutée', e.message); } finally { global.fetch = avant; }
  } finally { A.fin(); }
  const vp = sc(x['scripts/verifier-production.mjs']);
  dit(/j\.vitrine\s*&&\s*j\.vitrine\.etat\s*===\s*'diverge'\)\s*return\s*`/.test(vp), 'V4 la sonde après mise en ligne échoue sur « diverge »');

  // V3 — le vrai /api/sante.
  const c = sc(x['api/compte.js']);
  const i = c.indexOf('async function sante(');
  const corps = i >= 0 ? c.slice(i, c.indexOf('\n}\n', i)) : '';
  dit(/concordanceVitrineMemo\(\{\s*url:\s*SUPABASE_URL,\s*cle:\s*process\.env\.SUPABASE_SERVICE_KEY/.test(corps) && /\n\s*vitrine,\n/.test(corps), 'V3 /api/sante lit la concordance avec la clé de service et la publie (`vitrine`)');
  if (avecSante) {
    try {
      const { creerMonde, appeler, brancherEnv } = require('./_monde-paiement.cjs');
      const M = creerMonde(); brancherEnv(M);
      delete process.env.CRON_SECRET;   // aucune relance des sondes vers le vrai vrm.center pendant le banc
      const avant = global.fetch; global.fetch = (u, o) => M.fetch(u, o);
      try {
        const compte = (await import('file://' + path.join(R, 'api', 'compte.js'))).default;
        const R0 = (await import('file://' + path.join(R, 'src', 'accueil-reglages.js'))).ACCES_OFFERT;
        M.base.reglages.abonnement_obligatoire = R0 === true ? '1' : '0';
        (await import('file://' + path.join(R, 'api', '_lib', 'vitrine-acces.js'))).oublierVitrine();
        const r1 = await appeler(compte, { mode: 'sante' });
        dit(r1.code === 200 && r1.corps && r1.corps.vitrine && r1.corps.vitrine.etat === 'diverge', `V3 vrai /api/sante : base « ${R0 === true ? 'exigé' : 'offert'} », page ACCES_OFFERT = ${R0} ⇒ diverge`, JSON.stringify(r1.corps && r1.corps.vitrine));
        const r1b = await appeler(compte, { mode: 'sante' });
        dit(r1b.corps && r1b.corps.vitrine && r1b.corps.vitrine.etat === 'diverge', 'V3 vrai /api/sante : la mémoire de 30 s garde le verdict');
        (await import('file://' + path.join(R, 'api', '_lib', 'vitrine-acces.js'))).oublierVitrine();
        M.base.reglages.abonnement_obligatoire = R0 === true ? '0' : '1';
        const r2 = await appeler(compte, { mode: 'sante' });
        dit(r2.code === 200 && r2.corps && r2.corps.vitrine && r2.corps.vitrine.etat === 'ok', 'V3 vrai /api/sante : les deux d’accord ⇒ ok', JSON.stringify(r2.corps && r2.corps.vitrine));
      } finally { global.fetch = avant; }
    } catch (e) { dit(false, 'V3 vrai /api/sante exécuté', e.message); }
  }
  return ko;
}

const MUTATIONS = {
  'valeur recopiée': (x) => { x['api/_lib/vitrine-acces.js'] = x['api/_lib/vitrine-acces.js'].replace("import { ACCES_OFFERT } from '../../src/accueil-reglages.js';", 'const ACCES_OFFERT = true;'); },
  'réglage absent = exigé': (x) => { x['api/_lib/vitrine-acces.js'] = x['api/_lib/vitrine-acces.js'].replace("String(j[0].valeur == null ? '0' : j[0].valeur) === '1' ? 'exige' : 'offert'", "String(j[0].valeur == null ? '1' : j[0].valeur) !== '0' ? 'exige' : 'offert'").replace("return j.length && j[0] &&", "return !j.length || j[0] &&"); },
  'pas su = ok': (x) => { x['api/_lib/vitrine-acces.js'] = x['api/_lib/vitrine-acces.js'].replace("return { etat: 'pas-su', base: null, vitrine };", "return { etat: 'ok', base: null, vitrine };"); },
  'jamais diverge': (x) => { x['api/_lib/vitrine-acces.js'] = x['api/_lib/vitrine-acces.js'].replace("etat: base === vitrine ? 'ok' : 'diverge'", "etat: 'ok'"); },
  'surveillance sourde': (x) => { x['scripts/surveiller-prod.mjs'] = x['scripts/surveiller-prod.mjs'].replace("j.vitrine.etat === 'diverge'", "j.vitrine.etat === 'jamais'"); },
  'sonde sourde': (x) => { x['scripts/verifier-production.mjs'] = x['scripts/verifier-production.mjs'].replace("if (j.vitrine && j.vitrine.etat === 'diverge') return `", "if (false) return `"); },
  'santé muette': (x) => { x['api/compte.js'] = x['api/compte.js'].replace('    vitrine,\n    config,', '    config,'); },
};

(async () => {
  console.log('── audit-vitrine-acces');
  const ko = await juger(etat());
  console.log(ko ? `❌ audit-vitrine-acces : ${ko} rouge(s)` : '✅ audit-vitrine-acces : tout est vert');
  if (process.argv.includes('--mutation')) {
    let vues = 0;
    for (const [nom, f] of Object.entries(MUTATIONS)) {
      const x = etat(); const avant = JSON.stringify(x); f(x);
      const change = JSON.stringify(x) !== avant;
      const k = change ? await juger(x, false, false) : 0;
      console.log(`  ${k ? '✅' : '❌'} mutation « ${nom} » ⇒ ${change ? k + ' rouge(s)' : 'ne s’applique pas'}`);
      if (k) vues++;
    }
    const toutes = vues === Object.keys(MUTATIONS).length;
    console.log(toutes ? '✅ chaque mutation est vue' : '❌ une mutation passe inaperçue');
    process.exit(ko || !toutes ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
