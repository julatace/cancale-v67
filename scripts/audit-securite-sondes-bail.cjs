// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LES SONDES NE SE RELANCENT PAS EN BOUCLE » (17 déc., securite-serveur, S3-3)
//
//  /api/sante est PUBLIQUE et relance le passage des sondes
//  (/api/ship-reminders?moment=sondes) quand leur état a plus de 15 min. Le frein
//  vivait en mémoire de l'instance : chaque instance froide (et chacune toutes les
//  10 min) relançait un passage complet. Désormais un bail en base
//  (`cron_bail_sondes`, propriétaire neutre, comparer-et-échanger, 4 min (< les 10 min de GitHub), PAS
//  rendu) : au plus un passage par 4 min, toutes instances confondues.
//
//  Exécute le VRAI api/ship-reminders.js (handler) sur une fausse base à état :
//  B1 premier appel : les sondes passent ;
//  B2 un second appel dans les 4 min (autre instance : module neuf) : RIEN ne
//     passe (aucune lecture des sondes), réponse 200 « passage récent » ;
//  B3 le bail échu : les sondes repassent ;
//  B4 base muette sur le bail : les sondes passent quand même (pas su ≠ tenu).
//  Mutation : --mutation=sansbail  ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const NEUTRE = '00000000-0000-0000-0000-000000000000';

process.env.CRON_SECRET = 'secret-cron';
process.env.SUPABASE_SERVICE_KEY = 'cle-service-test';
process.env.VRM_OWNER_UID = '11111111-2222-4333-8444-555555555555';

const lignes = new Map();
const journal = [];
let baseMuette = false;
const J = (status, x) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => x, text: async () => JSON.stringify(x) });
global.fetch = async (url, o = {}) => {
  const u = decodeURIComponent(String(url));
  const m = (o.method || 'GET').toUpperCase();
  const own = (/[?&]owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1] || null;
  const bail = (own === NEUTRE && /id=eq\.cron_bail_/.test(u)) || (m === 'POST' && /"id":"cron_bail_/.test(String(o.body || '')));
  journal.push({ u, m, bail });
  if (bail) {
    if (baseMuette) return J(503, { message: 'muette' });
    if (m === 'POST') { const [r] = JSON.parse(o.body); if (lignes.has(r.id)) return J(409, { code: '23505' }); lignes.set(r.id, r.data); return J(201, null); }
    const id = /id=eq\.([^&]+)/.exec(u)[1];
    if (m === 'GET') return J(200, lignes.has(id) ? [{ data: lignes.get(id) }] : []);
    const rev = (/data->>rev=([^&]+)/.exec(u) || [])[1], d = lignes.get(id);
    if (!d || (rev === 'is.null' ? d.rev != null : `eq.${d.rev}` !== rev)) return J(200, []);
    lignes.set(id, JSON.parse(o.body).data); return J(200, [{ id }]);
  }
  if (!/\/rest\/v1\//.test(u)) return J(200, {});
  return m === 'GET' ? J(200, []) : J(201, null);
};

let n0 = 0;
async function chargerCron() {
  const src = path.join(R, 'api/ship-reminders.js');
  if (MUT !== 'sansbail') return (await import(pathToFileURL(src).href + '?i=' + (n0++))).default;
  const t = fs.readFileSync(src, 'utf8');
  const a = "if (bailS.pris === false) {";
  if (!t.includes(a)) { console.error('mutation : texte introuvable'); process.exit(2); }
  const copie = path.join(R, 'api', `.mut-sr-${process.pid}-${n0++}.mjs`);
  fs.writeFileSync(copie, t.replace(a, 'if (false) {'));
  try { return (await import(pathToFileURL(copie).href)).default; } finally { fs.unlinkSync(copie); }
}
async function appel() {
  const cron = await chargerCron();   // module neuf à chaque appel : une autre instance, aucun frein en mémoire partagé
  const res = { code: 0, corps: null, setHeader() {}, status(c) { this.code = c; return this; }, json(x) { this.corps = x; return this; } };
  const d = journal.length;
  await cron({ method: 'GET', query: { moment: 'sondes' }, headers: { authorization: 'Bearer secret-cron' } }, res);
  const faits = journal.slice(d).filter((x) => !x.bail);
  return { res, lectures: faits.length };
}

(async () => {
  console.log('── B1. premier passage');
  const a1 = await appel();
  dit(a1.lectures > 0 && !(a1.res.corps && a1.res.corps.saute), 'les sondes passent', `${a1.lectures} requête(s), code ${a1.res.code}`);
  const b = lignes.get('cron_bail_sondes');
  dit(!!b && Number(b.jusqua) > Date.now() && Number(b.jusqua) <= Date.now() + 4 * 60e3 + 5000, 'bail `cron_bail_sondes` posé pour 4 min (propriétaire neutre)', JSON.stringify(b));

  console.log('── B2. une autre instance, 2 min plus tard');
  const a2 = await appel();
  dit(a2.lectures === 0 && a2.res.code === 200 && a2.res.corps && a2.res.corps.saute === 'passage-recent', 'rien ne passe : « passage récent », aucune lecture', `${a2.lectures} requête(s), ${JSON.stringify(a2.res.corps)}`);

  console.log('── B3. bail échu');
  lignes.set('cron_bail_sondes', { ...lignes.get('cron_bail_sondes'), jusqua: Date.now() - 1000 });
  const a3 = await appel();
  dit(a3.lectures > 0 && !(a3.res.corps && a3.res.corps.saute), 'les sondes repassent', `${a3.lectures} requête(s)`);

  console.log('── B4. base muette sur le bail');
  baseMuette = true;
  const a4 = await appel();
  dit(a4.lectures > 0, '« pas su » ne bloque pas : les sondes passent', `${a4.lectures} requête(s)`);

  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
