// ════════════════════════════════════════════════════════════════════════════
//  LE QUOTA eBAY DE TOUT VRM : COMPTÉ, VERSÉ, RALENTI, DIT (24 déc. 2026, lot ebay-quota)
//        node scripts/audit-ebay-quota.cjs [--mutation=nom] [--prouve]
//  EXÉCUTE le code serveur (§4.10) : le vrai `fetchAvecDelai` branché sur api/_lib/ebay-appels.js et api/_lib/ebay-quota.js,
//  et le VRAI `modifierDonnee` d'api/_lib/ebay.js (comparer-et-échanger) sur une fausse base qui sert la vraie forme
//  (`select=data`, `select=rev:data->>rev`, POST, PATCH filtré sur `data->>rev`, projection de /api/sante). Aucun appel réel.
//   Q1 chaque appel eBay qui PART est compté par jour et par API (Trading, REST) — vendeur connu ou non ; ni la base, ni le
//      jeton OAuth ; un appel refusé par le frein du vendeur n'est jamais parti : il ne compte pas ;
//   Q2 les réponses d'eBay : 5 pannes d'affilée ⇒ `panne` ; un 429 ⇒ « épuisé » ;
//   Q3 ⚠️ §5 LECTURE DU COMPTEUR RATÉE ⇒ RIEN N'EST ÉCRIT (aucun POST/PATCH), le panier est GARDÉ intact ;
//   Q4 écriture refusée ⇒ panier gardé, ligne inchangée ;
//   Q5 base revenue : la ligne est créée avec le panier, et le panier se vide ;
//   Q6 deux instances : les comptes s'ADDITIONNENT (rev comparée), 80 % ⇒ « proche » ⇒ une heure sur trois ;
//   Q7 98 % ou un 429 ⇒ « épuisé » ⇒ la veille automatique ne passe pas ; les gestes du vendeur ne sont pas freinés ici ;
//   Q8 compteur illisible ⇒ « inconnu » : ni frein inventé, ni écriture ;
//   Q9 le plafond RÉEL d'eBay (getRateLimits) prime sur la table documentée ;
//   Q10 /api/sante : un niveau et des pourcentages (aucun vendeur), `null` si la ligne n'est pas lue ;
//   Q11 l'app : « Tout va bien ? » (rangée eBay), la ligne de fraîcheur et le robot ne disent JAMAIS « à jour » au-dessus
//       d'un quota épuisé ou d'une panne d'eBay ; « pas su » reste « pas su ».
//  Mutations : lecture · compte · ralenti · cumul · tvb · fraicheur · robot — chacune doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = {
  lecture: ['api/_lib/ebay-quota.js', "  if (r !== true) return { ecrit: false, raison: r === null ? 'lecture' : 'ecriture'", "  if (r === false) return { ecrit: false, raison: r === null ? 'lecture' : 'ecriture'"],
  compte: ['api/_lib/ebay-appels.js', '  try { noterAppel(url); } catch (_) {}', ''],
  ralenti: ['api/_lib/ebay-quota.js', "  if (n.niveau === 'epuise') return { ok: false, raison: 'epuise', niveau: 'epuise' };", "  if (n.niveau === 'epuise') return { ok: true, niveau: 'epuise' };"],
  cumul: ['api/_lib/ebay-quota.js', '    for (const [api, n] of Object.entries(v || {})) j[api] = n0(j[api]) + n0(n);', '    for (const [api, n] of Object.entries(v || {})) j[api] = n0(n);'],
  tvb: ['src/toutVaBienSondes.js', "  if (quota.niveau === 'epuise') return", "  if (false) return"],
  fraicheur: ['src/fraicheur.js', "(ebay.niveau === 'epuise' || ebay.panne === true) && comptesActifs", "false && comptesActifs"],
  robot: ['src/ebay/conseils.js', "  if (!v || typeof v !== 'object' || !(v.niveau === 'epuise' || v.panne === true)) return null;", '  return null;'],
};
if (process.argv.includes('--prouve')) {
  let r = 0; const ms = Object.keys(MUTATIONS);
  for (const m of ms) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore', timeout: 120000 }); } catch (e) { c = e.status || 1; } console.log((c === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m + (c > 1 ? ` (code ${c})` : '')); if (c === 1) r++; }
  console.log(`\n${r}/${ms.length} mutations rouges`); process.exit(r === ms.length ? 0 : 1);
}
if (MUT) {
  const M = MUTATIONS[MUT]; if (!M) { console.log('mutation inconnue : ' + MUT); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-quota-'));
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

// ── LA FAUSSE BASE (la vraie forme de PostgREST) et le faux eBay ──────────────────────────────────────────────────
const base = { lignes: new Map(), lectureKO: false, ecritureKO: false, ecritures: 0, lectures: 0 };
const ebay = { statut: 200, jette: false, vus: [] };
const repJson = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'Content-Type': 'application/json' } });
globalThis.fetch = async (url, init = {}) => {
  const u = new URL(String(url)); const m = String(init.method || 'GET').toUpperCase();
  if (/ebay\.com$/.test(u.hostname)) {
    ebay.vus.push(u.pathname);
    if (ebay.jette) throw new TypeError('fetch failed');
    if (/oauth2\/token/.test(u.pathname)) return repJson({ access_token: 'jeton-app', expires_in: 7200 });
    return repJson({ ok: true }, ebay.statut);
  }
  if (u.hostname !== 'base.exemple.co' || u.pathname !== '/rest/v1/app_data') return repJson({}, 404);
  const q = u.searchParams; const id = (q.get('id') || '').replace(/^eq\./, ''); const owner = (q.get('owner') || '').replace(/^eq\./, '');
  const cle = owner + '|' + id;
  if (m === 'GET') {
    base.lectures++;
    if (base.lectureKO) return repJson({ message: 'panne' }, 503);
    const l = base.lignes.get(cle);
    const sel = q.get('select') || '';
    if (!l) return repJson([]);
    if (sel === 'data') return repJson([{ data: structuredClone(l) }]);
    if (sel === 'rev:data->>rev') return repJson([{ rev: l.rev == null ? null : String(l.rev) }]);
    if (/^jours:data->jours/.test(sel)) return repJson([{ jours: l.jours || null, etat: l.etat || null, limites: l.limites || null }]);
    return repJson([], 400);
  }
  base.ecritures++;
  if (base.ecritureKO) return repJson({ message: 'refus' }, 500);
  if (m === 'POST') {
    const rows = JSON.parse(init.body);
    for (const r of rows) { const k = r.owner + '|' + r.id; if (base.lignes.has(k)) return repJson({ code: '23505' }, 409); base.lignes.set(k, structuredClone(r.data)); }
    return new Response(null, { status: 201 });
  }
  if (m === 'PATCH') {
    const l = base.lignes.get(cle); const cond = q.get('data->>rev');
    const revLu = l ? (l.rev == null ? null : String(l.rev)) : undefined;
    if (!l || !((cond === 'is.null' && revLu === null) || cond === 'eq.' + revLu)) return repJson([]);
    base.lignes.set(cle, structuredClone(JSON.parse(init.body).data));
    return repJson([{ id }]);
  }
  return repJson({}, 405);
};
const ligneQuota = () => base.lignes.get(NEUTRE + '|ebay_tokens_quota_app');
const remettre = (Q) => { base.lignes.clear(); base.lectureKO = false; base.ecritureKO = false; base.ecritures = 0; base.lectures = 0; ebay.statut = 200; ebay.jette = false; ebay.vus.length = 0; Q.oublierPanier(); };

(async () => {
  const imp = (...p) => import('file://' + path.join(RACINE, ...p));
  const F = await imp('api', '_lib', 'fetch-delai.js');
  const A = await imp('api', '_lib', 'ebay-appels.js');
  const Q = await imp('api', '_lib', 'ebay-quota.js');
  const L = await imp('api', '_lib', 'ebay.js');
  const modifierDonnee = L.modifierDonnee || (L.default && L.default.modifierDonnee);
  dit(typeof modifierDonnee === 'function', 'le VRAI modifierDonnee d’api/_lib/ebay.js est exécuté');
  const jour = Q.jourUtc(Date.now());
  const TR = 'https://api.ebay.com/ws/api.dll', INV = 'https://api.ebay.com/sell/inventory/v1/offer?sku=VRM-1', FUL = 'https://api.ebay.com/sell/fulfillment/v1/order?limit=200';

  // Q1 — compté par jour et par API
  remettre(Q); A.oublierAppels();
  await A.avecAppelsEbay('11111111-1111-1111-1111-111111111111', async () => {
    await F.fetchAvecDelai(TR, { method: 'POST' }); await F.fetchAvecDelai(INV); await F.fetchAvecDelai(INV);
    await F.fetchAvecDelai('https://api.ebay.com/identity/v1/oauth2/token', { method: 'POST' });
    await F.fetchAvecDelai('https://base.exemple.co/rest/v1/app_data?id=eq.x&select=data');
  });
  await A.avecAppelsEbay(null, async () => { await F.fetchAvecDelai('https://api.ebay.com/buy/browse/v1/item_summary/search?q=x'); });
  let P = Q.lirePanier();
  dit(JSON.stringify(P.jours[jour]) === JSON.stringify({ trading: 1, 'sell.inventory': 2, 'buy.browse': 1 }), 'Q1 Trading, Inventory, Browse comptés par jour et par API (vendeur connu ou non) ; ni la base ni le jeton OAuth', P.jours[jour]);
  await A.avecAppelsEbay('22222222-2222-2222-2222-222222222222', async () => { await F.fetchAvecDelai(INV); const r = await F.fetchAvecDelai(INV); dit(r.status === 429 && r.headers.get('X-VRM-Plafond') === 'passage', 'Q1 le frein du vendeur refuse le 2e appel (rien ne part)', r.status); }, { parPassage: 1 });
  P = Q.lirePanier();
  dit(P.jours[jour]['sell.inventory'] === 3, 'Q1 l’appel refusé par le frein n’est pas compté (il n’est jamais parti)', P.jours[jour]);

  // Q2 — l'état des API
  remettre(Q);
  ebay.statut = 503; for (let i = 0; i < 5; i++) await F.fetchAvecDelai(FUL);
  ebay.jette = true; try { await F.fetchAvecDelai(FUL); } catch (_) {} ebay.jette = false;
  P = Q.lirePanier();
  dit(P.etat['sell.fulfillment'] && P.etat['sell.fulfillment'].suite === 6, 'Q2 5 réponses 503 et une coupure : 6 pannes d’affilée notées', P.etat);
  let n = Q.niveauQuota(Q.fusionner(null, P), Date.now());
  dit(n.panne === true, 'Q2 ⇒ `panne` (eBay ne répond plus)', n.panne);
  ebay.statut = 200; await F.fetchAvecDelai(FUL);
  dit(Q.niveauQuota(Q.fusionner(null, Q.lirePanier()), Date.now()).panne === false, 'Q2 une réponse d’eBay efface la panne');
  ebay.statut = 429; await F.fetchAvecDelai(TR, { method: 'POST' }); ebay.statut = 200;
  dit(Q.niveauQuota(Q.fusionner(null, Q.lirePanier()), Date.now()).niveau === 'epuise', 'Q2 un 429 d’eBay ⇒ « épuisé »');

  // Q3 — LECTURE RATÉE ⇒ RIEN D'ÉCRIT, PANIER GARDÉ
  remettre(Q);
  for (let i = 0; i < 7; i++) await F.fetchAvecDelai(TR, { method: 'POST' });
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour]: { trading: 100 } }, rev: 5 });
  const avant = JSON.stringify(Q.lirePanier()), ligneAvant = JSON.stringify(ligneQuota());
  base.lectureKO = true;
  const v3 = await Q.verserCompteur({ modifierDonnee });
  dit(v3.ecrit === false && v3.raison === 'lecture', 'Q3 lecture du compteur ratée ⇒ le versement le dit (« lecture »)', v3);
  dit(base.ecritures === 0, 'Q3 ⚠️ aucune écriture envoyée à la base (ni POST ni PATCH)', base.ecritures);
  dit(JSON.stringify(Q.lirePanier()) === avant, 'Q3 le panier est GARDÉ intact pour le versement suivant', Q.lirePanier().jours);
  dit(JSON.stringify(ligneQuota()) === ligneAvant, 'Q3 la ligne en base n’a pas bougé');
  dit(v3.niveau && v3.niveau.niveau === 'inconnu', 'Q3 le niveau reste « inconnu » (pas su ne vaut pas ok)', v3.niveau && v3.niveau.niveau);

  // Q4 — écriture refusée
  base.lectureKO = false; base.ecritureKO = true;
  const v4 = await Q.verserCompteur({ modifierDonnee });
  dit(v4.ecrit === false && v4.raison === 'ecriture' && JSON.stringify(Q.lirePanier()) === avant && JSON.stringify(ligneQuota()) === ligneAvant, 'Q4 écriture refusée ⇒ panier gardé, ligne inchangée', v4);

  // Q5 + Q6 — base revenue : cumul (comparer-et-échanger)
  base.ecritureKO = false;
  const v5 = await Q.verserCompteur({ modifierDonnee });
  const l5 = ligneQuota();
  dit(v5.ecrit === true && l5.jours[jour].trading === 107 && l5.rev === 6, 'Q6 les comptes s’ADDITIONNENT à ceux d’une autre instance (100 + 7), rev 5 ⇒ 6', { trading: l5.jours[jour].trading, rev: l5.rev });
  dit(!Object.keys(Q.lirePanier().jours).length, 'Q5 versé ⇒ le panier se vide', Q.lirePanier().jours);
  remettre(Q);
  await F.fetchAvecDelai(INV);
  const v5b = await Q.verserCompteur({ modifierDonnee });
  dit(v5b.ecrit === true && ligneQuota() && ligneQuota().jours[jour]['sell.inventory'] === 1 && ligneQuota().rev === 1, 'Q5 ligne absente ⇒ créée avec le panier (rev 1)', ligneQuota());
  remettre(Q);
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour]: { trading: 3995 } }, rev: 2 });
  for (let i = 0; i < 10; i++) await F.fetchAvecDelai(TR, { method: 'POST' });
  const v6 = await Q.verserCompteur({ modifierDonnee });
  dit(v6.niveau.niveau === 'proche' && v6.niveau.pire.api === 'trading' && v6.niveau.pire.pct === 80, 'Q6 4 005 / 5 000 appels Trading ⇒ « proche » (80 %, serré)', v6.niveau.pire);
  const h = (hh, mm) => Date.UTC(2026, 11, 24, hh, mm);
  dit(Q.relectureAutoPermise(v6.niveau, h(1, 20)).ok === false && Q.relectureAutoPermise(v6.niveau, h(3, 5)).ok === true && Q.relectureAutoPermise(v6.niveau, h(3, 20)).ok === false,
    'Q6 « proche » ⇒ la relecture automatique passe une heure sur trois (03 h 05 oui ; 01 h 20 et 03 h 20 non)');

  remettre(Q);
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour]: { trading: 3600 } }, rev: 2 });
  const n70 = (await Q.verserCompteur({ modifierDonnee, force: true })).niveau;
  dit(n70.niveau === 'proche' && Q.relectureAutoPermise(n70, h(1, 20), { rapide: true }).ok === false && Q.relectureAutoPermise(n70, h(1, 20)).ok === true,
    'Q6 dès 70 % (3 600 / 5 000) : la relecture à 15 min s’arrête, la veille de chaque heure passe encore', n70.pire);
  const p70 = await Q.passageAutoPermis({ modifierDonnee, rapide: true });
  dit(p70.ok === false && p70.raison === 'proche', 'Q6 la veille rapprochée demande avec `rapide` et attend', p70);
  dit(/passageAutoPermis\(\{ modifierDonnee: modifierDonneeEbay, rapide \}\)/.test(fs.readFileSync(path.join(RACINE, 'api', 'ship-reminders.js'), 'utf8')), 'Q6 la veille dit au compteur si elle est rapprochée');

  // Q7 — épuisé
  remettre(Q);
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour]: { trading: 4950 } }, rev: 9 });
  const p7 = await Q.passageAutoPermis({ modifierDonnee });
  dit(p7.ok === false && p7.raison === 'epuise' && p7.pct === 99, 'Q7 4 950 / 5 000 ⇒ « épuisé » : la veille automatique ne passe pas', p7);
  dit(Q.relectureAutoPermise(Q.niveauQuota({ jours: { [jour]: { trading: 10 } } }, Date.now())).ok === true, 'Q7 sous le seuil, la relecture passe');
  // Les gestes du vendeur (route api/ebay.js) ne passent pas par `passageAutoPermis` : la garde ne refuse rien au-delà du frein.
  await A.avecAppelsEbay('33333333-3333-3333-3333-333333333333', async () => { const r = await F.fetchAvecDelai(INV, { method: 'PUT' }); dit(r.status === 200, 'Q7 un geste du vendeur part même quota « épuisé » (eBay seul peut le refuser)', r.status); });
  const srcRoute = fs.readFileSync(path.join(RACINE, 'api', 'ship-reminders.js'), 'utf8');
  dit(/async function passageVeilleEbay[\s\S]{0,900}passageAutoPermis\(/.test(srcRoute) && /moment === 'alertes'[\s\S]{0,900}passageAutoPermis\(/.test(srcRoute), 'Q7 la veille eBay et les alertes d’achat demandent la permission avant de relire');

  // Q8 — compteur illisible
  remettre(Q); base.lectureKO = true;
  await F.fetchAvecDelai(TR, { method: 'POST' });
  const p8 = await Q.passageAutoPermis({ modifierDonnee });
  dit(p8.ok === true && p8.niveau === 'inconnu' && base.ecritures === 0 && Q.lirePanier().jours[jour].trading === 1, 'Q8 compteur illisible ⇒ « inconnu », aucun frein inventé, rien écrit, panier gardé', p8);

  // Q9 — le plafond réel d'eBay
  remettre(Q);
  const rep = { rateLimits: [{ apiContext: 'TradingAPI', apiName: 'TradingAPI', resources: [{ name: 'GetItem', rates: [{ count: 6000, limit: 10000, remaining: 4000, timeWindow: 86400, reset: '2026-12-25T08:00:00.000Z' }] }] },
    { apiContext: 'sell', apiName: 'Inventory', resources: [{ name: 'sell.inventory', rates: [{ count: 5, limit: 2000000, remaining: 1999995, timeWindow: 86400 }, { count: 2, limit: 10, remaining: 8, timeWindow: 1 }] }] }] };
  const lim = Q.limitesDeReponse(rep);
  dit(lim.trading && lim.trading.limite === 10000 && lim.trading.restant === 4000 && lim['sell.inventory'] && lim['sell.inventory'].limite === 2000000, 'Q9 getRateLimits lu (Trading, Inventory) ; une fenêtre d’une seconde est écartée', lim);
  const fl = await Q.rafraichirLimitesEbay({ jetonApplication: async () => 'jeton', fetcher: async (u) => repJson(/tradingapi/.test(u) ? rep : { rateLimits: [] }), force: true });
  dit(fl.lu === true, 'Q9 le plafond réel est rangé dans le panier', fl);
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour]: { trading: 4500 } }, rev: 1 });
  const v9 = await Q.verserCompteur({ modifierDonnee });
  dit(v9.niveau.pire && v9.niveau.pire.source === 'ebay' && v9.niveau.pire.limite === 10000 && v9.niveau.niveau === 'ok' && ligneQuota().limites && ligneQuota().limites.apis.trading,
    'Q9 le plafond d’eBay (10 000) prime sur la table documentée (5 000) : 60 % ⇒ « ok » (et non 90 % ⇒ « proche »)', v9.niveau.pire);

  // Q10 — /api/sante
  Q.oublierQuotaPublic(); base.lectureKO = false;
  base.lignes.set(NEUTRE + '|ebay_tokens_quota_app', { v: 1, jours: { [jour]: { trading: 4950, 'sell.inventory': 30 } }, rev: 1 });
  const pub = await Q.quotaPublic({ url: 'https://base.exemple.co', cle: 'k', fetcher: (...a) => globalThis.fetch(...a) });
  dit(pub && pub.niveau === 'epuise' && pub.pct === 99 && pub.api === 'trading' && JSON.stringify(Object.keys(pub).sort()) === JSON.stringify(['api', 'apis', 'niveau', 'panne', 'pct', 'ralenti']),
    'Q10 /api/sante : niveau, pourcentages, aucun nombre d’appels ni vendeur', pub);
  Q.oublierQuotaPublic(); base.lectureKO = true;
  dit(await Q.quotaPublic({ url: 'https://base.exemple.co', cle: 'k', fetcher: (...a) => globalThis.fetch(...a) }) === null, 'Q10 ligne pas lue ⇒ null (pas su), jamais « ok »');
  base.lectureKO = false;
  const srcCompte = fs.readFileSync(path.join(RACINE, 'api', 'compte.js'), 'utf8');
  dit(/quotaPublic\(/.test(srcCompte) && /\n\s+ebay,\n\s+config,/.test(srcCompte), 'Q10 /api/sante porte `ebay` (api/compte.js)');

  // Q11 — l'app : « Tout va bien ? », la ligne de fraîcheur, le robot
  const S = await imp('src', 'toutVaBienSondes.js');
  const lignesEbay = [{ plateforme: 'ebay', id: 'e1', nom: 'boutique' }];
  const s = (q, o = {}) => S.sondeEbayServeur(q, { direct: { actif: true, recu: Date.now() - 60000 }, lignes: lignesEbay, quand: () => 'il y a 1 min', ...o });
  dit(s({ niveau: 'epuise', pct: 99, api: 'trading', panne: false }).etat === 'geste', 'Q11 « Tout va bien ? » : quota épuisé ⇒ une rangée à voir (jamais « ok »)');
  dit(s({ niveau: 'ok', pct: 10, api: 'trading', panne: true }).etat === 'geste', 'Q11 eBay en panne ⇒ une rangée à voir');
  dit(s(null).etat === 'passu' && s(null).valeur === '—', 'Q11 quota pas lu ⇒ « — » (pas su), jamais « ok »');
  dit(s({ niveau: 'ok', pct: 12, api: 'trading' }).etat === 'ok' && s({ niveau: 'ok', pct: 12, api: 'trading' }).sous.k === 'tvb.s.ebay.ok.direct', 'Q11 quota ok et en direct allumé ⇒ « ok », l’état en direct dit');
  dit(S.sondeEbayServeur({ niveau: 'epuise' }, { lignes: [{ plateforme: 'vinted', id: '1' }] }) === null, 'Q11 sans compte eBay : pas de rangée');
  const toutes = S.sondesToutVaBien({ nav: undefined, lignes: lignesEbay, sante: { ok: true, etat: { base: 'ok' }, ebay: { niveau: 'epuise', pct: 99, api: 'trading' } }, ebayDirect: { actif: false }, quand: String, maintenant: Date.now() });
  dit(S.bilanSondes(toutes.filter((x) => x.cle === 'ebay-serveur')).gestes === 1, 'Q11 la page compte le quota épuisé parmi « à régler » (le résumé ne dit pas « Tout est à jour »)');
  const srcTvb = fs.readFileSync(path.join(RACINE, 'src', 'ToutVaBien.jsx'), 'utf8');
  dit(/\['emails', 'capture', 'favoris', 'serveur', 'ebay-serveur'\]/.test(srcTvb), 'Q11 ToutVaBien.jsx juge le résumé avec la rangée eBay');
  const Fr = await imp('src', 'fraicheur.js');
  const cap = { comptesPrets: true, lignes: [{ plateforme: 'ebay', id: 'e1', nom: 'boutique', etat: 'ouvert' }], pannes: [], appareils: [], passu: [], achats: {} };
  const fr = (ebayQ) => Fr.fraicheurUnique({ capture: cap, transp: [], emails: { etat: 'lu', muets: [] }, ebay: ebayQ, maintenant: Date.now() });
  dit(fr(undefined).etat === 'a-jour', 'Q11 fraîcheur : sans quota publié, la règle d’avant (non-régression)', fr(undefined).etat);
  dit(fr({ at: Date.now(), niveau: 'epuise', panne: false }).etat === 'retard' && fr({ at: Date.now(), niveau: 'ok', panne: true }).etat === 'retard', 'Q11 fraîcheur : quota épuisé ou panne eBay ⇒ jamais « Tout est à jour »', fr({ at: Date.now(), niveau: 'epuise' }).etat);
  const C = await imp('src', 'ebay', 'conseils.js');
  const Mo = await imp('src', 'conseils', 'moteur.js');
  const robot = (q, ecran = 'journee') => Mo.conseiller({ donnees: C.donneesEbay({ chiffres: q === undefined ? {} : { 'ebay.quota': q } }, Date.now()), regles: C.REGLES_EBAY.filter((r) => r.id === 'ebay-quota'), ecran, maintenant: Date.now() });
  dit(robot({ at: Date.now(), niveau: 'epuise', pct: 99 }).etat === 'conseils' && robot({ at: Date.now(), niveau: 'epuise' }).liste[0].id === 'ebay-quota', 'Q11 robot : quota épuisé ⇒ un conseil, jamais « à jour »');
  dit(robot({ at: Date.now(), niveau: 'ok', panne: true }, 'ebay').etat === 'conseils', 'Q11 robot : eBay en panne ⇒ un conseil, aussi sur l’onglet eBay');
  dit(robot({ at: Date.now(), niveau: 'ok' }).etat === 'ajour' && robot(undefined, 'ebay').etat === 'ajour', 'Q11 robot : quota ok, ou pas encore lu (facultatif) ⇒ rien ne reste « en cours »');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ plantage du banc : ' + (e && e.stack || e)); process.exit(1); });
