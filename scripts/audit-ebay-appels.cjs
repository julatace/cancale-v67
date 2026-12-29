// ════════════════════════════════════════════════════════════════════════════
//  LES APPELS eBAY COMPTÉS PAR VENDEUR, ET LA VEILLE QUI NE RELIT PLUS TOUT (22 déc. 2026, lot ebay-poli)
//        node scripts/audit-ebay-appels.cjs [--mutation=nom] [--prouve]
//  EXÉCUTE le vrai `fetchAvecDelai` branché sur api/_lib/ebay-appels.js (globalThis.fetch simulé, aucun appel réel) :
//   A1 un appel eBay d'un vendeur est compté ; un appel Supabase / le jeton OAuth ne le sont pas ;
//   A2 au-delà du plafond PAR PASSAGE, l'appel NE PART PAS (le faux eBay ne le voit jamais) : 429 rédigé par VRM ;
//   A3 un autre vendeur, au même moment, garde ses appels (cloisonnement) ;
//   A4 sans vendeur connu : rien n'est compté ni refusé (jamais deviné) ;
//   A5 plafond par heure : la fenêtre de l'instance refuse au-delà ;
//   I1-I5 la veille : lecture complète si pas d'état / état vieux / pas complet ; sinon seulement les commandes modifiées
//         (filtre `lastmodifieddate`), et l'état garde le total et « complet » de la dernière lecture complète.
//  Mutations : `garde` (fetchAvecDelai n'interroge plus le compteur), `cloison` (un compteur commun à tous),
//              `increment` (la veille relit toujours tout).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (process.argv.includes('--prouve')) {
  let r = 0; const ms = ['garde', 'cloison', 'increment'];
  for (const m of ms) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { c = e.status || 1; } console.log((c === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m); if (c === 1) r++; }
  console.log(`\n${r}/${ms.length} mutations rouges`); process.exit(r === ms.length ? 0 : 1);
}
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-appels-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'garde') remplace('api/_lib/fetch-delai.js', 'if (gardeAppels) {', 'if (false && gardeAppels) {');
  if (MUT === 'cloison') remplace('api/_lib/ebay-appels.js', "const owner = vendeurCourant();", "const owner = vendeurCourant() ? 'tous' : '';");
  if (MUT === 'increment') remplace('api/_lib/ebay-relecture.js', "  if (!etat || typeof etat !== 'object') return null;", "  return null;");
  RACINE = tmp;
  process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
}
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://exemple.supabase.co';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

(async () => {
  const vus = [];
  globalThis.fetch = async (url) => { vus.push(String(url)); return new Response(JSON.stringify({ orders: [], total: 0 }), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
  const F = await import(path.join(RACINE, 'api', '_lib', 'fetch-delai.js'));
  const A = await import(path.join(RACINE, 'api', '_lib', 'ebay-appels.js'));
  const E = 'https://api.ebay.com/sell/inventory/v1/offer?sku=VRM-1';
  const P = 4;   // plafond de passage réduit pour le banc

  // A1
  A.oublierAppels(); vus.length = 0;
  await A.avecAppelsEbay('vendeur-a', async () => {
    await F.fetchAvecDelai(E); await F.fetchAvecDelai('https://exemple.supabase.co/rest/v1/app_data?id=eq.x'); await F.fetchAvecDelai('https://api.ebay.com/identity/v1/oauth2/token', { method: 'POST' });
    const b = A.bilanAppels();
    dit(b && b.appels === 1, 'A1 seul l’appel de vente eBay compte (ni la base, ni le jeton OAuth)', JSON.stringify(b));
  }, { parPassage: P });

  // A2 + A3
  A.oublierAppels(); vus.length = 0;
  const statuts = [];
  await A.avecAppelsEbay('vendeur-a', async () => { for (let i = 0; i < P + 3; i++) statuts.push((await F.fetchAvecDelai(E)).status); }, { parPassage: P });
  const partisA = vus.filter((u) => u.includes('api.ebay.com')).length;
  dit(partisA === P && statuts.slice(P).every((s) => s === 429), 'A2 au-delà du plafond du passage : rien ne part chez eBay, 429 rédigé par VRM', `partis=${partisA} statuts=${statuts.join(',')}`);
  const corps = await (await A.avecAppelsEbay('vendeur-a', async () => { for (let i = 0; i < P; i++) await F.fetchAvecDelai(E); return F.fetchAvecDelai(E); }, { parPassage: P })).json();
  dit(/rate limit/i.test(corps.errors[0].message) && corps.vrm && corps.vrm.plafond === 'passage', 'A2 le refus se lit comme un quota (« rate limit »), raison nommée', corps.vrm && corps.vrm.plafond);
  vus.length = 0;
  const sB = await A.avecAppelsEbay('vendeur-b', async () => (await F.fetchAvecDelai(E)).status, { parPassage: P });
  dit(sB === 200 && vus.length === 1, 'A3 un autre vendeur garde ses appels', String(sB));

  // A4
  A.oublierAppels(); vus.length = 0;
  const s4 = []; for (let i = 0; i < 10; i++) s4.push((await F.fetchAvecDelai(E)).status);
  dit(s4.every((s) => s === 200), 'A4 sans vendeur connu : rien compté, rien refusé (jamais deviné)', '');

  // A5 (la règle pure, horloge donnée)
  A.oublierAppels();
  const pl = { parPassage: 1e9, parHeure: 5, parJour: 100 };
  const res = await A.avecAppelsEbay('vendeur-c', async () => { const r = []; for (let i = 0; i < 7; i++) r.push(A.prendreAppelEbay(E, { maintenant: 1e12 + i, plafonds: pl }).ok); r.push(A.prendreAppelEbay(E, { maintenant: 1e12 + 3600001, plafonds: pl }).ok); return r; }, { parPassage: 1e9 });
  dit(res.slice(0, 5).every(Boolean) && !res[5] && !res[6] && res[7], 'A5 plafond par heure : 5 passent, la suite attend l’heure suivante', JSON.stringify(res));

  // I : la veille incrémentale
  const R = await import(path.join(RACINE, 'api', '_lib', 'ebay-relecture.js'));
  const now = Date.parse('2026-12-22T12:00:00Z');
  dit(R.depuisIncrement(null, now) === null && R.depuisIncrement(undefined, now) === null, 'I1 état pas lu ⇒ lecture complète', '');
  dit(R.depuisIncrement({ okA: now - 3600e3, pleineA: now - 13 * 3600e3, complet: true }, now) === null, 'I2 lecture complète vieille de plus de 12 h ⇒ lecture complète', '');
  dit(R.depuisIncrement({ okA: now - 3600e3, pleineA: now - 2 * 3600e3, complet: false }, now) === null, 'I3 dernière lecture pas complète ⇒ lecture complète', '');
  const dep = R.depuisIncrement({ okA: now - 3600e3, pleineA: now - 2 * 3600e3, complet: true }, now);
  dit(dep === new Date(now - 3600e3 - 30 * 60e3).toISOString(), 'I4 sinon : depuis la dernière lecture réussie moins 30 min', dep);
  const vusPages = [];
  await R.lirePagesCommandes('jeton', { depuis: dep || '2026-12-22T10:30:00.000Z', json: async (u) => { vusPages.push(u); return { ok: true, status: 200, data: { orders: [{ orderId: '12-1' }], total: 1 } }; } });
  dit(vusPages.length === 1 && /filter=lastmodifieddate%3A%5B/.test(vusPages[0]), 'I5 l’adresse porte le filtre documenté `lastmodifieddate:[…..]`', vusPages[0]);
  // (29 déc., revue eBay) plus de pages que PAGES_MAX : `tronque` le dit (le rattrapage des commandes récentes s'en sert) ;
  // une lecture qui finit ne l'est pas.
  const pageDe = (u, total) => { const o = Number((/offset=(\d+)/.exec(u) || [])[1] || 0); return { ok: true, status: 200, data: { orders: Array.from({ length: Math.min(200, total - o) }, (_, i) => ({ orderId: '12-' + (o + i) })), total, offset: o, limit: 200, ...(o + 200 < total ? { next: 'https://api.ebay.com/sell/fulfillment/v1/order?limit=200&offset=' + (o + 200) } : {}) } }; };
  const tr1 = await R.lirePagesCommandes('jeton', { pagesMax: 2, json: async (u) => pageDe(u, 1200) });
  const tr2 = await R.lirePagesCommandes('jeton', { pagesMax: 5, json: async (u) => pageDe(u, 300) });
  dit(tr1.ok && tr1.pages.length === 2 && tr1.tronque === true && tr2.ok && tr2.tronque === false, 'I6 1 200 commandes, 2 pages au plus ⇒ `tronque` ; 300 commandes lues jusqu’au bout ⇒ pas tronqué', JSON.stringify({ a: [tr1.pages.length, tr1.tronque], b: [tr2.pages.length, tr2.tronque] }));
  const RS = fs.readFileSync(path.join(RACINE, 'api', '_lib', 'ebay-relecture.js'), 'utf8');
  dit(/if \(r === true && !depuis && lu\.tronque\) \{[\s\S]{0,200}lirePagesCommandes\(jeton, \{ depuis: d2, pagesMax: 1 \}\)[\s\S]{0,600}total: d\.total \?\? null, complet: d\.complet === true/.test(RS), 'I7 lecture complète tronquée ⇒ une page des commandes RÉCENTES ajoutée, total et « complet » gardés', '');
  const e1 = R.etatConnexionApres({ okA: now - 3600e3, pleineA: now - 2 * 3600e3, complet: true, total: 240, lues: 240 }, { ok: true, increment: true, lues: 3, total: 3, complet: true }, now);
  dit(e1.total === 240 && e1.complet === true && e1.pleineA === now - 2 * 3600e3 && e1.incrementLues === 3, 'I5 l’état garde le total et « complet » de la lecture complète (jamais 3 « complètes »)', JSON.stringify(e1));
  const e2 = R.etatConnexionApres({}, { ok: true, lues: 240, total: 240, complet: true }, now);
  dit(e2.pleineA === now, 'I5 une lecture complète réussie pose `pleineA`', String(e2.pleineA));

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
