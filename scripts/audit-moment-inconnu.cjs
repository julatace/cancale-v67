// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « UN ?moment= INCONNU NE FAIT RIEN » (24 déc., moment-inconnu)
//
//  api/ship-reminders.js : une valeur de `?moment=` que la route ne connaît pas
//  (`ebayprevues` appelé par une tâche pg_cron avant sa route, une faute de
//  frappe) tombait dans le passage par DÉFAUT, celui du MATIN : rappels et
//  notifications à TOUS les vendeurs — toutes les 5 min si la tâche tourne
//  toutes les 5 min. Désormais : liste fermée `MOMENTS_CONNUS`, un inconnu
//  répond 400 `{ ok: false, raison: 'moment-inconnu' }` et ne fait RIEN.
//
//  Exécute le VRAI handler sur une fausse base (global.fetch) qui note CHAQUE
//  requête, et un faux web-push qui note chaque envoi :
//  M1 moment inconnu (`nimportequoi`, `ebayprevue` (faute de frappe ; `ebayprevues` est connu depuis le train app 7), `MATIN`, `soir ` avec
//     espace, deux valeurs) ⇒ 400 moment-inconnu, ZÉRO requête (aucun bail,
//     aucune lecture de vendeur), zéro notification ;
//  M2 chaque moment connu (absent, matin, soir, soir&passage=heure, reveil,
//     sondes, sauvegarde, colis, factures, groupe, alertes, ebayauto,
//     ebayveille) ⇒ accepté : pas de 400, et la route touche la base ;
//  M3 statique : chaque `moment === '…'` de la route et chaque `?moment=…`
//     appelé par un workflow GitHub, vercel.json, une migration pg_cron ou
//     un fichier api/ (relance des sondes) est
//     dans la liste — un appelant oublié serait refusé en production.
//  Clé absente ⇒ 401 AVANT la garde (rien ne fuit sur les moments connus).
//
//  Mutations (doivent être ROUGES) :
//    --mutation=sansgarde   la garde retirée ⇒ l'inconnu repart en « matin » ;
//    --mutation=sanscolis   `colis` retiré de la liste ⇒ un appelant refusé.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };

process.env.CRON_SECRET = 'secret-cron';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-test';
process.env.VRM_OWNER_UID = '11111111-2222-4333-8444-555555555555';
process.env.VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';

// Fausse base : note tout, sert des listes vides (la route termine vite, sans rien envoyer).
const journal = [];
const J = (status, x) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => x, text: async () => JSON.stringify(x), arrayBuffer: async () => new ArrayBuffer(0) });
global.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url));
  const m = (o.method || 'GET').toUpperCase();
  journal.push({ u, m });
  if (!/\/rest\/v1\//.test(u)) return J(200, {});
  return m === 'GET' ? J(200, []) : J(201, null);
};
// Faux web-push : un envoi noté ici est une notification partie.
const envois = [];
try {
  const wp = require(require.resolve('web-push', { paths: [R] }));
  wp.sendNotification = async (...a) => { envois.push(a); return { statusCode: 201 }; };
} catch (_) { /* la route l'importe en ESM ; la fausse base vide suffit à n'avoir aucun abonné */ }

const SRC = path.join(R, 'api/ship-reminders.js');
let handler = null, connus = null;
async function charger() {
  let t = fs.readFileSync(SRC, 'utf8');
  if (MUT === 'sansgarde') {
    const a = "if (!MOMENTS_CONNUS.includes(momentDemande)) {";
    if (!t.includes(a)) { console.error('mutation : texte introuvable'); process.exit(2); }
    t = t.replace(a, 'if (false) {');
  } else if (MUT === 'sanscolis') {
    const a = "'sauvegarde', 'colis', ";
    if (!t.includes(a)) { console.error('mutation : texte introuvable'); process.exit(2); }
    t = t.replace(a, "'sauvegarde', ");
  } else if (MUT) { console.error('mutation inconnue'); process.exit(2); }
  if (!MUT) { const mod = await import(pathToFileURL(SRC).href); handler = mod.default; connus = mod.MOMENTS_CONNUS; return; }
  const copie = path.join(R, 'api', `.mut-moment-${process.pid}.mjs`);
  fs.writeFileSync(copie, t);
  try { const mod = await import(pathToFileURL(copie).href); handler = mod.default; connus = mod.MOMENTS_CONNUS; } finally { fs.unlinkSync(copie); }
}

async function appel(query, auth = 'Bearer secret-cron') {
  const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; }, send(x) { this.corps = x; return this; }, end() { return this; } };
  const d = journal.length, e = envois.length;
  const limite = new Promise((r) => setTimeout(() => r('delai'), 60000));
  const fin = await Promise.race([handler({ method: 'GET', query, headers: auth ? { authorization: auth } : {} }, res).then(() => 'fini', (err) => 'exception: ' + String((err && err.message) || err).slice(0, 120)), limite]);
  return { res, fin, requetes: journal.slice(d), notifs: envois.length - e };
}

(async () => {
  await charger();

  console.log('── M0. sans clé : 401 avant tout');
  const a0 = await appel({ moment: 'nimportequoi' }, null);
  dit(a0.res.code === 401 && a0.requetes.length === 0, 'sans clé ⇒ 401, aucune requête', `code ${a0.res.code}, ${a0.requetes.length} requête(s)`);

  console.log('── M1. moment inconnu ⇒ 400, rien ne part');
  for (const q of [{ moment: 'nimportequoi' }, { moment: 'ebayprevue' }, { moment: 'MATIN' }, { moment: 'soir ' }, { moment: ['colis', 'matin'] }, { moment: 'nimportequoi', relance: '1' }]) {
    const a = await appel(q);
    const bail = a.requetes.filter((x) => /cron_bail_/.test(x.u)).length;
    const vendeurs = a.requetes.length - bail;
    const bon = a.res.code === 400 && a.res.corps && a.res.corps.ok === false && a.res.corps.raison === 'moment-inconnu' && a.requetes.length === 0 && a.notifs === 0;
    dit(bon, `${JSON.stringify(q)} ⇒ 400 moment-inconnu, aucun bail, aucune lecture, aucune notification`,
      `code ${a.res.code}, ${JSON.stringify(a.res.corps).slice(0, 120)}, bail ${bail}, autres requêtes ${vendeurs}, notifs ${a.notifs}, ${a.fin}`);
  }

  console.log('── M2. chaque moment connu est accepté');
  const ATTENDUS = ['', 'matin', 'soir', 'reveil', 'sondes', 'sauvegarde', 'colis', 'factures', 'groupe', 'alertes', 'ebayauto', 'ebayveille'];
  const cas = [{}, ...ATTENDUS.filter(Boolean).map((m) => ({ moment: m })), { moment: 'soir', passage: 'heure' }, { moment: 'soir', relance: '1' }, { relance: '1' }];
  for (const q of cas) {
    const a = await appel(q);
    const refuse = a.res.code === 400 || (a.res.corps && a.res.corps.raison === 'moment-inconnu');
    dit(!refuse && a.requetes.length > 0 && a.fin === 'fini', `${JSON.stringify(q)} ⇒ accepté, la route travaille`, `code ${a.res.code}, ${a.requetes.length} requête(s), ${a.fin}`);
  }

  console.log('── M3. la liste couvre la route et tous ses appelants');
  const liste = Array.isArray(connus) ? connus : [];
  dit(liste.length > 0, '`MOMENTS_CONNUS` exporté par la route', JSON.stringify(liste));
  const src = fs.readFileSync(SRC, 'utf8').replace(/^\s*\/\/.*$/gm, '');
  const dansRoute = [...new Set([...src.matchAll(/\bmoment\s*===\s*'([a-z0-9_-]+)'/g)].map((m) => m[1]))];
  const manqueRoute = dansRoute.filter((m) => !liste.includes(m));
  dit(dansRoute.length >= 10 && manqueRoute.length === 0, `chaque branche \`moment === '…'\` est dans la liste (${dansRoute.length})`, manqueRoute.length ? 'manque : ' + manqueRoute.join(', ') : dansRoute.join(', '));
  const fichiers = [];
  const wf = path.join(R, '.github/workflows');
  for (const f of fs.readdirSync(wf)) fichiers.push(path.join(wf, f));
  const mig = path.join(R, 'supabase/migrations');
  for (const f of fs.readdirSync(mig)) if (f.endsWith('.sql')) fichiers.push(path.join(mig, f));
  fichiers.push(path.join(R, 'vercel.json'));
  // les appels internes (api/_lib/statut-sondes.js relance `?moment=sondes`)
  for (const d of ['api', 'api/_lib']) for (const f of fs.readdirSync(path.join(R, d))) if (/\.m?js$/.test(f) && f !== 'ship-reminders.js') fichiers.push(path.join(R, d, f));
  const appelants = [];
  for (const f of fichiers) {
    const t = fs.readFileSync(f, 'utf8');
    // seuls les APPELS (lignes non commentées) comptent
    const code = t.split('\n').filter((l) => !/^\s*(--|#|\/\/)/.test(l)).join('\n');
    for (const m of code.matchAll(/ship-reminders\?([^"'`$\s)]*)/g)) {
      const mm = /(?:^|&)moment=([^&]*)/.exec(m[1]);
      appelants.push({ f: path.relative(R, f), moment: mm ? mm[1] : '' });
    }
  }
  // la réécriture /api/rappel-soir → ?moment=soir (vercel.json) est prise ci-dessus ; les crons Vercel appellent sans moment
  const vercel = JSON.parse(fs.readFileSync(path.join(R, 'vercel.json'), 'utf8'));
  for (const c of vercel.crons || []) if (/ship-reminders/.test(c.path)) { const mm = /moment=([^&]*)/.exec(c.path); appelants.push({ f: 'vercel.json (cron)', moment: mm ? mm[1] : '' }); }
  const refuses = appelants.filter((a) => !liste.includes(a.moment));
  dit(appelants.length >= 15 && refuses.length === 0, `chaque appelant (workflows, vercel.json, migrations pg_cron, api/) a un moment connu (${appelants.length} appels)`,
    refuses.length ? 'refusés : ' + refuses.map((a) => `${a.f}:${a.moment}`).join(', ') : [...new Set(appelants.map((a) => a.moment || '(absent)'))].join(', '));

  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
