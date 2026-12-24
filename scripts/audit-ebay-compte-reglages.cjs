// ════════════════════════════════════════════════════════════════════════════════
//  eBAY › PARAMÈTRES DU COMPTE (22 déc. 2026, lot ebay-poli) — node scripts/audit-ebay-compte-reglages.cjs [--prouve]
//  Exécute api/_lib/ebay-compte-reglages.js sur un faux eBay (réponses INVENTÉES, forme de l'Account API) :
//   C1 chaque paramètre du compte est classé (géré dans VRM / lu / page eBay) et porte une action ou une page ;
//   C2 la page eBay suit le SITE du compte (ebay.de pour un compte allemand), jamais ebay.fr en dur ;
//   C3 rejoindre un programme : refusé sans SON toucher, refusé pour un programme inconnu ;
//   C4 « fait » seulement si eBay RELIT le programme parmi ceux rejoints ; sinon dit, rien d'affirmé ;
//   C5 déjà rejoint ⇒ aucun envoi ; liste illisible ⇒ rien n'est envoyé (pas su) ;
//   C6 l'en-tête X-EBAY-C-MARKETPLACE-ID est celui du site du compte.
//  Mutations : `sans-confirme`, `sans-relire`.
// ════════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (process.argv.includes('--prouve')) {
  let r = 0; const ms = ['sans-confirme', 'sans-relire'];
  for (const m of ms) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { c = e.status || 1; } console.log(`${c ? '🟥 rouge' : '🟩 VERT (mauvais)'} · ${m}`); if (c) r++; }
  console.log(`\n${r}/${ms.length} mutations rouges`); process.exit(r === ms.length ? 0 : 1);
}
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-cr-'));
  fs.mkdirSync(path.join(tmp, 'api/_lib'), { recursive: true });
  const f = 'api/_lib/ebay-compte-reglages.js';
  let s = fs.readFileSync(path.join(RACINE, f), 'utf8');
  const remplace = (a, b) => { if (!s.includes(a)) { console.log('mutation introuvable'); process.exit(3); } s = s.replace(a, b); };
  if (MUT === 'sans-confirme') remplace("if (b.confirme !== true) return", "if (false) return");
  if (MUT === 'sans-relire') remplace("if (apres && apres.includes(prog)) return", "if (r && r.ok) return { status: 200, body: { ok: true } }; if (apres && apres.includes(prog)) return");
  fs.writeFileSync(path.join(tmp, f), s); fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  RACINE = tmp;
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d !== undefined ? ' — ' + d : ''}`); };
(async () => {
  const M = await import('file://' + path.join(RACINE, 'api/_lib/ebay-compte-reglages.js'));
  const DE = { marketplace: 'EBAY_DE', domaine: 'www.ebay.de' };
  dit(M.PARAMETRES_COMPTE_EBAY.length >= 16 && M.PARAMETRES_COMPTE_EBAY.every((p) => ['vrm', 'lu', 'page'].includes(p.etat) && (p.action || p.page)), 'C1 chaque paramètre du compte est classé et porte une action ou une page', String(M.PARAMETRES_COMPTE_EBAY.length));
  const liens = M.PARAMETRES_COMPTE_EBAY.map((p) => M.lienParametre(p, DE)).filter(Boolean);
  dit(liens.length > 0 && liens.every((l) => l.startsWith('https://www.ebay.de/')) && M.lienParametre(M.PARAMETRES_COMPTE_EBAY[0], null) === null, 'C2 la page eBay suit le site du compte (ebay.de), aucune sans site connu');
  let progs = ['OUT_OF_STOCK_CONTROL'], envois = [], refuseOptIn = false, listeKo = false;
  const fetcher = async (url, o = {}) => {
    envois.push({ url, methode: o.method || 'GET', site: o.headers && o.headers['X-EBAY-C-MARKETPLACE-ID'] });
    if (/get_opted_in_programs/.test(url)) return listeKo ? { ok: false, status: 500, json: async () => ({}) } : { ok: true, status: 200, json: async () => ({ programs: progs.map((p) => ({ programType: p })) }) };
    if (/opt_in$/.test(url)) { if (!refuseOptIn) progs = [...progs, JSON.parse(o.body).programType]; return { ok: true, status: 200, json: async () => ({}) }; }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const R = M.creerReglagesCompte({ accessToken: async () => ({ ok: true, token: 't' }), fetcher, marche: () => DE });
  const ctx = { owner: 'o', compte: {} };
  let r = await R.rejoindre({ programme: 'SELLING_POLICY_MANAGEMENT' }, ctx);
  dit(r.status === 409 && envois.length === 0, 'C3 sans SON toucher : refusé, rien envoyé à eBay');
  r = await R.rejoindre({ programme: 'PIRATE', confirme: true }, ctx);
  dit(r.status === 400 && envois.length === 0, 'C3b programme inconnu : refusé, rien envoyé');
  refuseOptIn = true;
  r = await R.rejoindre({ programme: 'SELLING_POLICY_MANAGEMENT', confirme: true }, ctx);
  dit(!r.body.ok && /pas confirmé/.test(r.body.error), 'C4 eBay répond 200 mais ne relit pas le programme : « pas confirmé », jamais « fait »', r.body.error);
  refuseOptIn = false; envois = [];
  r = await R.rejoindre({ programme: 'SELLING_POLICY_MANAGEMENT', confirme: true }, ctx);
  dit(r.body.ok === true && r.body.programmes.includes('SELLING_POLICY_MANAGEMENT') && envois.filter((e) => e.methode === 'POST').length === 1, 'C4b relu parmi les programmes rejoints : fait');
  dit(envois.every((e) => e.site === 'EBAY_DE'), 'C6 chaque appel porte le site du compte (EBAY_DE)');
  envois = [];
  r = await R.rejoindre({ programme: 'SELLING_POLICY_MANAGEMENT', confirme: true }, ctx);
  dit(r.body.deja === true && envois.every((e) => e.methode === 'GET'), 'C5 déjà rejoint : aucun envoi');
  listeKo = true; envois = [];
  r = await R.rejoindre({ programme: 'OUT_OF_STOCK_CONTROL', confirme: true }, ctx);
  dit(r.status === 503 && envois.every((e) => e.methode === 'GET'), 'C5b liste illisible : pas su, rien envoyé');
  listeKo = false;
  const l = await R.lire({}, ctx);
  dit(l.body.ok && Array.isArray(l.body.parametres) && l.body.site === 'EBAY_DE' && Array.isArray(l.body.programmes), 'C1b la lecture rend tous les paramètres, leur lien et les programmes rejoints');
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
