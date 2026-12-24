// ════════════════════════════════════════════════════════════════════════════
//  LE RAPPEL « APPLICATION GROWTH CHECK » D'eBAY, AU PROPRIÉTAIRE SEUL (24 déc. 2026, lot ebay-quota)
//        node scripts/audit-ebay-growth-check.cjs [--mutation=nom] [--prouve]
//  EXÉCUTE api/_lib/ebay-growth-check.js avec le VRAI lireDonnee / modifierDonnee d'api/_lib/ebay.js sur une fausse base
//  (vraie forme PostgREST : select=data, rev, POST, PATCH filtré sur data->>rev). Aucun appel réel.
//   G1 seul le propriétaire le voit : sans session 401, un client 403 AVANT toute lecture, le propriétaire 200 ; la carte
//      n'est montée que pour le propriétaire (EcranAdministration) ; /api/sante n'en dit rien ;
//   G2 il apparaît au seuil : 19 comptes eBay ⇒ rien ; 20 ⇒ la carte + UNE notification au propriétaire (pas deux) ;
//      quota global ≥ 50 % deux jours ⇒ rien, trois jours d'affilée ⇒ la carte ;
//   G3 il disparaît après « C'est fait » : plus de carte, plus jamais de notification, même au-dessus des seuils ;
//   G4 lecture ratée ⇒ rien écrit, rien envoyé.
//  Mutations : proprio · seuil · fait · unefois — chacune doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = {
  proprio: ['api/_lib/ebay-growth-check.js', "  if (String(utilisateur.id).toLowerCase() !== String(proprio).toLowerCase()) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };", ''],
  seuil: ['api/_lib/ebay-growth-check.js', 'comptes >= SEUIL_COMPTES', 'comptes > SEUIL_COMPTES'],
  fait: ['api/_lib/ebay-growth-check.js', "const afficher = !!(d && n0(d.declencheA) && !n0(d.faitA));", "const afficher = !!(d && n0(d.declencheA));"],
  unefois: ['api/_lib/ebay-growth-check.js', "    if (!n0(x.pousseA)) { suite.pousseA = maintenant; aPousser = suite; } else aPousser = null;", "    suite.pousseA = maintenant; aPousser = suite;"],
};
if (process.argv.includes('--prouve')) {
  let r = 0; const ms = Object.keys(MUTATIONS);
  for (const m of ms) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore', timeout: 120000 }); } catch (e) { c = e.status || 1; } console.log((c === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m); if (c === 1) r++; }
  console.log(`\n${r}/${ms.length} mutations rouges`); process.exit(r === ms.length ? 0 : 1);
}
if (MUT) {
  const M = MUTATIONS[MUT]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-gc-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  const p = path.join(tmp, M[0]); const s = fs.readFileSync(p, 'utf8');
  if (!s.includes(M[1])) { console.log('mutation introuvable : ' + M[1]); process.exit(2); }
  fs.writeFileSync(p, s.replace(M[1], M[2]));
  RACINE = tmp;
  process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
}
process.env.SUPABASE_URL = 'https://base.exemple.co';
process.env.SUPABASE_SERVICE_KEY = 'cle-de-service-du-banc';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const PROPRIO = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', CLIENT = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

const base = { lignes: new Map(), lectureKO: false, lectures: 0, ecritures: 0 };
const rep = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)); const m = String(init.method || 'GET').toUpperCase();
  if (u.hostname !== 'base.exemple.co' || u.pathname !== '/rest/v1/app_data') return rep({}, 404);
  const q = u.searchParams; const id = (q.get('id') || '').replace(/^eq\./, ''); const owner = (q.get('owner') || '').replace(/^eq\./, '');
  const cle = owner + '|' + id;
  if (m === 'GET') {
    base.lectures++;
    if (base.lectureKO) return rep({ message: 'panne' }, 503);
    const l = base.lignes.get(cle); const sel = q.get('select') || '';
    if (!l) return rep([]);
    if (sel === 'data') return rep([{ data: structuredClone(l) }]);
    if (sel === 'rev:data->>rev') return rep([{ rev: l.rev == null ? null : String(l.rev) }]);
    return rep([], 400);
  }
  base.ecritures++;
  if (m === 'POST') { for (const r of JSON.parse(init.body)) { const k = r.owner + '|' + r.id; if (base.lignes.has(k)) return rep({}, 409); base.lignes.set(k, structuredClone(r.data)); } return new Response(null, { status: 201 }); }
  if (m === 'PATCH') {
    const l = base.lignes.get(cle); const cond = q.get('data->>rev'); const rv = l ? (l.rev == null ? null : String(l.rev)) : undefined;
    if (!l || !((cond === 'is.null' && rv === null) || cond === 'eq.' + rv)) return rep([]);
    base.lignes.set(cle, structuredClone(JSON.parse(init.body).data)); return rep([{ id }]);
  }
  return rep({}, 405);
};
const remettre = () => { base.lignes.clear(); base.lectureKO = false; base.lectures = 0; base.ecritures = 0; };
const registre = (n) => Array.from({ length: n }, (_, i) => ({ owner: `${String(i).padStart(8, '0')}-1111-4111-8111-111111111111`, id: 'ebay_comptes', c: [{ principal: true }] }));

(async () => {
  const imp = (...p) => import('file://' + path.join(RACINE, ...p));
  const G = await imp('api', '_lib', 'ebay-growth-check.js');
  const Q = await imp('api', '_lib', 'ebay-quota.js');
  const L = await imp('api', '_lib', 'ebay.js');
  const deps = { lireDonnee: L.lireDonnee, modifierDonnee: L.modifierDonnee };
  const T0 = Date.UTC(2026, 11, 24, 12, 0);
  const pousses = [];
  const pousser = async (n) => { pousses.push(n); };
  const voir = (uid) => G.routeGrowthCheck({ utilisateur: uid ? { id: uid } : null, ...deps, proprietaire: async () => PROPRIO, maintenant: T0 });

  // G2 — le seuil des comptes
  remettre();
  dit(G.compterComptesEbay([{ owner: CLIENT, id: 'ebay_tokens' }, { owner: CLIENT, id: 'ebay_comptes', c: [{ principal: true }, { cle: '0123456789abcdef' }, { cle: 'fedcba9876543210', deconnecteLe: 5 }] }, { owner: PROPRIO, id: 'ebay_tokens' }, { owner: NEUTRE, id: 'ebay_tokens' }]) === 3,
    'G2 comptes reliés : registre actif (2) + jeton seul (1), déconnecté et neutre écartés');
  dit(G.compterComptesEbay(null) === null, 'G2 registre pas lu ⇒ pas su (jamais 0)');
  let r = await G.passageGrowthCheck({ ...deps, comptes: G.compterComptesEbay(registre(19)), proprietaire: PROPRIO, pousser, maintenant: T0 });
  dit(r.etat === 'sous-les-seuils' && !pousses.length && !(await voir(PROPRIO)).corps.afficher, 'G2 19 comptes eBay ⇒ ni carte ni notification', r);
  r = await G.passageGrowthCheck({ ...deps, comptes: G.compterComptesEbay(registre(20)), proprietaire: PROPRIO, pousser, maintenant: T0 });
  const v20 = await voir(PROPRIO);
  dit(r.etat === 'rappel' && v20.corps.afficher === true && v20.corps.raison === 'comptes' && v20.corps.comptes === 20 && /Application Growth Check/.test(v20.corps.chemin) && /developer\.ebay\.com/.test(v20.corps.chemin), 'G2 20 comptes ⇒ la carte, avec le chemin exact chez eBay', v20.corps);
  dit(pousses.length === 1 && /Growth Check/.test(pousses[0].title), 'G2 UNE notification au propriétaire', pousses.map((p) => p.title));
  await G.passageGrowthCheck({ ...deps, comptes: 25, proprietaire: PROPRIO, pousser, maintenant: T0 + 3600e3 });
  dit(pousses.length === 1, 'G2 l’heure d’après : pas de seconde notification', pousses.length);

  // G1 — seul le propriétaire
  base.lectures = 0;
  const vc = await voir(CLIENT), vs = await voir(null);
  dit(vc.code === 403 && vs.code === 401 && base.lectures === 0, 'G1 un client ⇒ 403, sans session ⇒ 401, AVANT toute lecture', { client: vc.code, sans: vs.code, lectures: base.lectures });
  const fc = await G.routeGrowthCheck({ utilisateur: { id: CLIENT }, methode: 'POST', corps: { fait: true }, ...deps, proprietaire: async () => PROPRIO, maintenant: T0 });
  dit(fc.code === 403 && (await voir(PROPRIO)).corps.afficher === true, 'G1 un client ne peut pas le fermer non plus');
  const src = (f) => fs.readFileSync(path.join(RACINE, ...f.split('/')), 'utf8');
  dit(/proprio === true \? <React\.Suspense fallback=\{null\}><RappelGrowthCheck/.test(src('src/admin/EcranAdministration.jsx')), 'G1 la carte n’est montée que pour le propriétaire (Administration)');
  dit(!/growth/i.test(src('api/_lib/ebay-quota.js').split('export async function quotaPublic')[1] || '') && !/growthCheck|routeGrowthCheck\(/.test((src('api/compte.js').split('async function sante(req, res)')[1] || '').split('export default')[0]), 'G1 /api/sante (public) n’en dit rien');
  dit(/quoi === 'growthcheck'[\s\S]{0,400}vendeurExige[\s\S]{0,400}routeGrowthCheck\(/.test(src('api/compte.js')), 'G1 la route exige une session puis la règle du propriétaire');

  // G3 — « C'est fait »
  const fp = await G.routeGrowthCheck({ utilisateur: { id: PROPRIO }, methode: 'POST', corps: { fait: true }, ...deps, proprietaire: async () => PROPRIO, maintenant: T0 });
  dit(fp.code === 200 && (await voir(PROPRIO)).corps.afficher === false, 'G3 « C’est fait » ⇒ la carte disparaît', fp.corps);
  const avant = pousses.length;
  r = await G.passageGrowthCheck({ ...deps, comptes: 80, proprietaire: PROPRIO, pousser, maintenant: T0 + 86400e3 });
  dit(r.etat === 'fait' && pousses.length === avant && (await voir(PROPRIO)).corps.afficher === false, 'G3 plus jamais : 80 comptes le lendemain ⇒ ni carte ni notification', r);

  // G2 — le seuil du quota global (50 %, trois jours d'affilée)
  remettre(); pousses.length = 0;
  const jour = (k) => Q.jourUtc(T0 - k * 86400e3);
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour(0)]: { trading: 2600 }, [jour(1)]: { trading: 2700 }, [jour(2)]: { trading: 1000 } }, rev: 1 });
  r = await G.passageGrowthCheck({ ...deps, comptes: 3, proprietaire: PROPRIO, pousser, maintenant: T0 });
  dit(r.etat === 'sous-les-seuils' && r.jours === 2 && !pousses.length, 'G2 deux jours au-dessus de 50 % ⇒ rien', r);
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour(0)]: { trading: 900 }, [jour(1)]: { trading: 2600 }, [jour(2)]: { trading: 2700 }, [jour(3)]: { trading: 3000 } }, rev: 2 });
  r = await G.passageGrowthCheck({ ...deps, comptes: 3, proprietaire: PROPRIO, pousser, maintenant: T0 });
  const vq = await voir(PROPRIO);
  dit(r.etat === 'rappel' && vq.corps.afficher === true && vq.corps.raison === 'quota' && vq.corps.jours === 3 && pousses.length === 1, 'G2 trois jours d’affilée au-dessus de 50 % (hier, avant-hier, le jour d’avant) ⇒ la carte et UNE notification', vq.corps);

  // G4 — lecture ratée
  remettre(); pousses.length = 0;
  base.lectureKO = true;
  r = await G.passageGrowthCheck({ ...deps, comptes: 40, proprietaire: PROPRIO, pousser, maintenant: T0 });
  dit(!r.fait && base.ecritures === 0 && !pousses.length, 'G4 lecture ratée ⇒ rien écrit, rien envoyé', r);
  dit((await voir(PROPRIO)).code === 503, 'G4 la carte dit « pas su » (503), jamais affichée au hasard');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ plantage : ' + (e && e.stack || e)); process.exit(1); });
