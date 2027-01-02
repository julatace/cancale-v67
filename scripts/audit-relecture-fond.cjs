#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « IL FAUT QUE JE NAVIGUE SUR VINTED POUR QUE ÇA LISE, ALORS QUE CE N'EST PAS
//  NORMAL » (Julien, 20 déc. 2026) — extension 5.728.0, `<relecture-fond>`.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), données inventées :
//   1. un onglet vinted.fr ouvert, en arrière-plan, sans navigation : le réveil
//      `vrm-relais` relit le dressing du compte de l'onglet et le RANGE ;
//      l'heure suivante est rangée (10 à 15 min) ; avant elle, rien ne part ;
//      après elle, la relecture repart ;
//   2. le fond redémarré (même stockage, nouveau worker) reprend à l'heure
//      rangée : ni rafale, ni oubli ; les NOUVELLES annonces sont annoncées
//      (rangées + écouteurs), la 1re relecture est le point de départ (rien) ;
//   3. budget de lecture épuisé ⇒ rien ne part, « budget » dit ; une relecture
//      = une seule lecture du budget ;
//   4. un 429 sur le dressing ⇒ pause posée, « pause » + l'heure dite, plus rien
//      ne part ; une requête à la fois ;
//   5. pas d'onglet / onglet endormi ⇒ rien ne part, la raison est dite ;
//   6. deux domaines ouverts (deux comptes) ⇒ un seul relu par réveil ;
//   7. la présence porte l'état (heures et codes) pour l'app.
//  Usage : node scripts/audit-relecture-fond.cjs [--src background.js] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // le réveil ne lance plus la relecture
  reveil: [[`lance('relecturefond', () => relectureFondTick('alarme'));`, ``]],
  // l'heure suivante n'est plus respectée
  heure: [[`  if (Number(e0.prochain) > t && source !== 'forcer') return { saute: 'pas-encore' };\n  if (_moissonEnCours)`, `  if (_moissonEnCours)`]],
  // le budget de lecture n'est plus demandé
  budget: [[`  const L = await gardeLecture(uid, { domain: domaine }, 'dressing');\n  if (L) {`, `  const L = null;\n  if (L) {`]],
  // l'heure suivante vit en variable de module (perdue au redémarrage du fond)
  module: [[`  const etat = await lireRelectureFond(); if (!etat) return { saute: 'stockage' };\n  const e0 = etat.s[cle] || {};\n  const t = Date.now();`, `  const etat = { s: {} };\n  const e0 = etat.s[cle] || {};\n  const t = Date.now();`]],
  // la pause n'est plus regardée avant de lire
  pause: [[`  const g = await gardeRelectureDressing(uid, domaine);\n  if (g) {`, `  const g = null;\n  if (g) {`]],
  // les nouvelles annonces ne sont plus annoncées
  nouvelles: [[`  if (neufs && neufs.length) await annoncerNouvelles('vinted', uid, neufs, domaine, tab.id);`, ``]],
  // (2 janv.) « Tout arrêter » fige de nouveau ses annonces
  arret: [[` && classe !== 'dressing' && (await arretNetDepuis()) > 0`, ` && (await arretNetDepuis()) > 0`]],
  // (2 janv.) « relit en ce moment » dit alors que rien ne part
  promesse: [[`  if (g) return { code: String(g.code || 'refus') };\n  const recent`, `  if (g) return true;\n  const recent`]],
  // deux comptes relus au même réveil
  uncompte: [[`    if (r && r.lu) break;   // une relecture par réveil`, `    if (false) break;   // une relecture par réveil`]],
};

function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom}`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-relecture-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    const rouge = code !== 0;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'passe au rouge' : 'reste VERTE (le contrôle ne la voit pas)'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ── Données inventées ───────────────────────────────────────────────────────
const UID = '111', PID = 5;
const VIEUX = new Date(Date.now() - 2 * 864e5).toISOString();
const article = (id, pid = PID) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, brand_title: 'Marque', size_title: '42', user_id: pid,
  is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }], photo: { url: 'https://images1.vinted.net/t/x/f800/' + id } });
const ANCIENS = Array.from({ length: 60 }, (_, i) => article(1000 + i));
const page = (liste, n, per) => ({ items: liste.slice((n - 1) * per, n * per), pagination: { current_page: n, per_page: per, total_pages: Math.max(1, Math.ceil(liste.length / per)), total_entries: liste.length }, code: 0 });
const PERIODES = ['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'];

// `liste()` : le dressing que Vinted rend MAINTENANT ; `refus(page)` : un statut à rendre pour cette page.
function vintedDe(etat) {
  return (e) => {
    const c = e.chemin;
    if (/\/users\/current/.test(c)) return { status: 200, body: { user: { id: etat.pid || PID, login: 'compte_banc' } } };
    const w = /\/wardrobe\/(\d+)\/items\?page=(\d+)/.exec(c);
    if (w) { const n = Number(w[2]); if (etat.refus && etat.refus(n)) return { status: etat.refus(n), body: {} }; return { status: 200, body: page(etat.liste, n, 40) }; }
    return { status: 404, body: {} };
  };
}
function monter({ etat, store = null, onglets = null, lignes = null, connecte = UID }) {
  const l = lignes || {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: VIEUX, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: 10, payload: { items: ANCIENS.slice(0, 10), pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: 10 } } },
  };
  const t = Date.now();
  const st = store || { vrmMinuteries: Object.fromEntries(PERIODES.map((k) => [k, t])) };
  const f = faireFond({ src: SRC, lignes: l, store: st, connecte, vinted: vintedDe(etat), onglets: onglets || [{ id: 7, url: 'https://www.vinted.fr/catalog', status: 'complete', active: false }] });
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 400 : (ms || 0) >= 3000 ? 20 : Math.min(ms || 0, 2));
  return f;
}
// Le réveil de 30 s (alarme `vrm-relais`) : TOUT ce qu'il lance, comme Chrome.
async function reveil(f, ms = 600) { f.ctx.surAlarme({ name: 'vrm-relais' }); await attendre(ms); }
const pagesDressing = (f) => f.j.vinted.filter((x) => /\/wardrobe\/\d+\/items/.test(x.chemin)).length;
const ligne = (f, uid = UID) => f.lignes[`harvest_${uid}_listings`] || {};
const idsRanges = (f, uid = UID) => (((ligne(f, uid).payload) || {}).items || []).map((x) => String(x.id));
const etatRel = (f) => (f.store.vrmRelectureFond || { s: {}, g: {} });

(async () => {
  console.log('\n1. Un onglet vinted.fr ouvert, en arrière-plan, sans navigation');
  let gardeStore = null;
  await essaie('onglet sans navigation', async () => {
    const etat = { liste: ANCIENS };
    const f = monter({ etat });
    await reveil(f);
    dit(pagesDressing(f) === 2, 'le réveil de 30 s relit le dressing (2 pages), sans aucune visite de page', `${pagesDressing(f)} pages demandées`);
    dit(idsRanges(f).length === 60 && Number(ligne(f).nItems) === 60 && ligne(f).capturedAt !== VIEUX, 'le dressing est RANGÉ : 60 annonces, daté de maintenant', `${idsRanges(f).length} rangées`);
    const e = etatRel(f).s['vinted:' + UID] || {};
    const reste = Number(e.prochain) - Date.now();
    dit(Number(e.lu) > Date.now() - 60000 && e.code === '', 'l’état dit « lu à l’instant », sans raison', JSON.stringify(e));
    dit(reste > 9 * 60000 && reste <= 15 * 60000, 'l’heure suivante est rangée, dans 10 à 15 min', `${Math.round(reste / 1000)} s`);
    dit(f.j.maxEnVol === 1, 'une requête Vinted à la fois', String(f.j.maxEnVol));
    const avant = pagesDressing(f);
    await reveil(f, 300);
    dit(pagesDressing(f) === avant, 'avant l’heure : un nouveau réveil ne relit rien', `${pagesDressing(f) - avant} pages de plus`);
    f.store.vrmRelectureFond.s['vinted:' + UID].prochain = Date.now() - 1000;
    etat.liste = ANCIENS.concat([article(5001), article(5002)]);
    await reveil(f);
    dit(pagesDressing(f) > avant && idsRanges(f).includes('5001'), 'l’heure passée : la relecture repart et range la nouvelle annonce', `${pagesDressing(f) - avant} pages`);
    gardeStore = f.store;
  });

  console.log('\n2. Le fond redémarré (même stockage) reprend à l’heure rangée ; les nouvelles annonces sont annoncées');
  await essaie('redémarrage', async () => {
    if (!gardeStore) throw new Error('scénario 1 absent');
    const etat = { liste: ANCIENS.concat([article(5001), article(5002), article(5003)]) };
    const store = JSON.parse(JSON.stringify(gardeStore));
    const f = monter({ etat, store });
    const recus = [];
    if (typeof f.ctx.ecouterAnnoncesNouvelles === 'function') f.ctx.ecouterAnnoncesNouvelles((e) => { recus.push(e); });
    await reveil(f, 300);
    dit(pagesDressing(f) === 0, 'redémarré avant l’heure rangée : rien ne part (pas de rafale au réveil)', `${pagesDressing(f)} pages`);
    f.store.vrmRelectureFond.s['vinted:' + UID].prochain = Date.now() - 1000;
    await reveil(f);
    dit(pagesDressing(f) === 2, 'l’heure passée : le fond neuf relit tout seul', `${pagesDressing(f)} pages`);
    const lots = ((f.store.vrmAnnoncesNouvelles || {}).l || []);
    const der = lots[lots.length - 1] || {};
    dit(Array.isArray(der.ids) && der.ids.join() === '5003' && der.p === 'vinted' && der.c === UID, 'la nouvelle annonce (5003) est rangée dans « annonces nouvelles », seule', JSON.stringify(lots));
    dit(recus.length === 1 && recus[0].ids.join() === '5003' && recus[0].tabId === 7, 'les écouteurs (filigrane) la reçoivent, avec l’onglet', JSON.stringify(recus));
    dit(f.j.evts.some((e) => e && e.quoi === 'annonces-nouvelles' && e.n === 1 && e.uid === UID), 'l’app est prévenue (événement « annonces-nouvelles », 1)', JSON.stringify(f.j.evts.filter((e) => e && /annonces/.test(e.quoi))));
  });
  await essaie('point de départ', async () => {
    const f = monter({ etat: { liste: ANCIENS } });
    await reveil(f);
    const lots = ((f.store.vrmAnnoncesNouvelles || {}).l || []);
    dit(pagesDressing(f) === 2 && lots.length === 0, 'la 1re relecture d’un compte est le point de départ : aucune annonce dite « nouvelle »', JSON.stringify(lots));
  });

  console.log('\n3. Le budget de lecture');
  await essaie('budget épuisé', async () => {
    const t = Date.now();
    const store = { vrmMinuteries: Object.fromEntries(PERIODES.map((k) => [k, t])), vrmLectures: { ['ess' + UID]: Array.from({ length: 40 }, (_, i) => t - i * 1000) } };   // (26 déc., 5.806) le dressing et les ventes ont LEUR compte (40/h)
    const f = monter({ etat: { liste: ANCIENS }, store });
    await reveil(f);
    const e = etatRel(f).s['vinted:' + UID] || {};
    dit(pagesDressing(f) === 0, 'budget de lecture épuisé : rien ne part chez Vinted', `${pagesDressing(f)} pages`);
    dit(e.code === 'budget', 'la raison est dite : « budget »', JSON.stringify(e));
    dit(((f.store.vrmLectures || {})['ess' + UID] || []).length === 40, 'le compteur ne dépasse pas le budget', String(((f.store.vrmLectures || {})[UID] || []).length));
  });
  await essaie('une lecture par relecture', async () => {
    const f = monter({ etat: { liste: Array.from({ length: 200 }, (_, i) => article(3000 + i)) } });
    await reveil(f, 900);
    const n = ((f.store.vrmLectures || {})['ess' + UID] || []).length;
    dit(pagesDressing(f) === 5 && n === 1, 'un dressing de 5 pages relu = UNE lecture du budget', `${pagesDressing(f)} pages, ${n} lecture(s)`);
  });

  console.log('\n4. Un 429 de Vinted');
  await essaie('429', async () => {
    const etat = { liste: Array.from({ length: 200 }, (_, i) => article(3000 + i)), refus: (n) => (n === 2 ? 429 : 0) };
    const f = monter({ etat });
    await reveil(f, 900);
    const p = f.store.vrmPauseVinted;
    const e = etatRel(f).s['vinted:' + UID] || {};
    const w = f.j.vinted.filter((x) => /wardrobe/.test(x.chemin)).map((x) => Number(/page=(\d+)/.exec(x.chemin)[1]));
    dit(Math.max(0, ...w) === 2, 'rien ne part après la page refusée', JSON.stringify(w));
    dit(p && Number(p.jusqua) > Date.now(), 'la pause de Vinted est posée', JSON.stringify(p));
    dit(e.code === 'pause' && Number(e.jusqua) > Date.now(), 'la raison est dite : « pause » jusqu’à une heure', JSON.stringify(e));
    dit(idsRanges(f).length === 10, 'la liste rangée reste entière (rien de partiel ne fait foi)', String(idsRanges(f).length));
    const avant = f.j.vinted.length;
    f.store.vrmRelectureFond.s['vinted:' + UID].prochain = Date.now() - 1000;
    await reveil(f, 300);
    dit(f.j.vinted.filter((x) => /wardrobe|users\/current/.test(x.chemin)).length === w.length + 1 && f.j.vinted.length >= avant, 'pendant la pause : plus rien ne part, même l’heure passée', `${f.j.vinted.length - avant} requêtes de plus`);
    { const e2 = etatRel(f).s['vinted:' + UID] || {}; dit(e2.code === 'pause' && Number(e2.jusqua) > Date.now() && Number(e2.prochain) >= Number(e2.jusqua), '  et la raison reste « pause », avec l’heure de reprise (la suivante pas avant)', JSON.stringify(e2)); }
  });

  console.log('\n5. Pas d’onglet, onglet endormi');
  await essaie('sans onglet', async () => {
    const f = monter({ etat: { liste: ANCIENS }, onglets: [] });
    await reveil(f, 300);
    dit(pagesDressing(f) === 0 && (etatRel(f).g.vinted || {}).code === 'onglet', 'aucun onglet vinted : rien ne part, « onglet » dit', JSON.stringify(etatRel(f).g));
  });
  await essaie('endormi', async () => {
    const f = monter({ etat: { liste: ANCIENS }, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'unloaded', discarded: true }] });
    await reveil(f, 300);
    dit(pagesDressing(f) === 0 && (etatRel(f).g.vinted || {}).code === 'endormi', 'onglet endormi par Chrome : rien ne part, « endormi » dit', JSON.stringify(etatRel(f).g));
  });

  console.log('\n6. Deux domaines, deux comptes : un seul relu par réveil');
  await essaie('deux domaines', async () => {
    const etat = { liste: ANCIENS };
    const f = monter({ etat, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 8, url: 'https://www.vinted.it/', status: 'complete' }] });
    const uidDe = (d) => (/vinted\.it/.test(String(d || '')) ? '222' : UID);
    f.ctx.activeUidForDomain = async (d) => uidDe(d);
    f.ctx.compteConnecte = async (d) => uidDe(d);
    await reveil(f);
    const doms = new Set(f.j.vinted.filter((x) => /wardrobe/.test(x.chemin)).map((x) => x.hote || ''));
    dit(pagesDressing(f) === 2, 'un réveil = une relecture (2 pages), jamais deux comptes à la suite', `${pagesDressing(f)} pages · ${[...doms].join(',')}`);
  });

  console.log('\n7. La présence porte l’état (heures et codes)');
  await essaie('présence', async () => {
    const f = monter({ etat: { liste: ANCIENS } });
    await reveil(f);
    const r = typeof f.ctx.relecturePourPresence === 'function' ? await f.ctx.relecturePourPresence() : null;
    const e = r && r.s && r.s['vinted:' + UID];
    dit(!!e && Number(e.lu) > 0 && e.code === '' && Number(e.prochain) > Date.now() && e.n === 60, 'relecture.s["vinted:111"] = { lu, prochain, code, n }', JSON.stringify(r));
    dit(!JSON.stringify(r || {}).includes('Article'), 'aucun titre dans la présence');
  });

  console.log('\n8. Vestiaire et Leboncoin : même horloge, mêmes gardes');
  await essaie('vestiaire', async () => {
    const f = monter({ etat: { liste: ANCIENS }, onglets: [] });
    let lus = 0;
    f.ctx.compteVcOuvert = async () => '4242';
    f.ctx.lireAnnoncesVcFav = async () => { lus++; return { ok: true, lus: 30, total: 30, complet: true }; };
    await f.ctx.relectureFondTick('alarme');
    const e = etatRel(f).s['vestiaire:4242'] || {};
    const reste = Number(e.prochain) - Date.now();
    dit(lus === 1 && Number(e.lu) > 0 && e.code === '' && e.n === 30, 'un onglet Vestiaire ouvert : « Mes articles » relu par sa page, lu daté', JSON.stringify(e));
    dit(reste > 19 * 60000 && reste <= 30 * 60000, 'l’heure suivante rangée dans 20 à 30 min', `${Math.round(reste / 1000)} s`);
    await f.ctx.relectureFondTick('alarme');
    dit(lus === 1, 'avant l’heure : rien de plus');
    f.store.vrmRelectureFond.s['vestiaire:4242'].prochain = Date.now() - 1;
    f.store.vrmPauseVc = { jusqua: Date.now() + 30 * 60000, statut: 429 };
    await f.ctx.relectureFondTick('alarme');
    const e2 = etatRel(f).s['vestiaire:4242'] || {};
    dit(lus === 1 && e2.code === 'pause' && Number(e2.jusqua) > Date.now(), 'pause de Vestiaire : rien ne part, « pause » jusqu’à une heure', JSON.stringify(e2));
  });
  await essaie('leboncoin', async () => {
    const f = monter({ etat: { liste: ANCIENS }, onglets: [] });
    let ouverts = 0;
    f.ctx.compteLbcOuvert = async () => 'aaaa-bbbb-cccc';
    f.ctx.relireLbcEnFond = async () => { ouverts++; return { fait: true, etat: 'complet', nombre: 12 }; };
    await f.ctx.relectureFondTick('alarme');
    const e = etatRel(f).s['leboncoin:aaaa-bbbb-cccc'] || {};
    dit(ouverts === 1 && Number(e.lu) > 0 && e.n === 12, 'un onglet Leboncoin ouvert : « Mes annonces » relue en arrière-plan', JSON.stringify(e));
    dit(((f.store.vrmLectures || {})['lbc:aaaa-bbbb-cccc'] || []).length === 1, 'une lecture du budget du compte Leboncoin');
    await f.ctx.relectureFondTick('alarme');
    dit(ouverts === 1, 'au plus une fois par heure', String(ouverts));
  });

  console.log('\n10. (2 janv.) « Mis à jour il y a 45 h » : rien ne fige ses annonces, et le panneau ne promet que ce qui part');
  await essaie('tout arrêter', async () => {
    const t = Date.now(), f = monter({ etat: { liste: ANCIENS }, store: { vrmMinuteries: Object.fromEntries(PERIODES.map((k) => [k, t])), vrmToutArrete: { on: true, at: t - 45 * 3600e3 } } });
    await reveil(f);
    dit(pagesDressing(f) === 2 && idsRanges(f).length === 60, '« Tout arrêter » posé il y a 45 h : le dressing est quand même relu et rangé', `${pagesDressing(f)} pages, ${idsRanges(f).length} rangées, ${JSON.stringify(etatRel(f).s)}`);
    dit((await f.ctx.arretNetDepuis()) > 0, '  et l’arrêt des gestes reste posé');
  });
  await essaie('panneau sur vinted.com', async () => {
    const f = monter({ etat: { liste: ANCIENS }, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 8, url: 'https://www.vinted.com/member/222', status: 'complete' }] });
    const uidDe = (d) => (/vinted\.com/.test(String(d || '')) ? '222' : UID); f.ctx.activeUidForDomain = async (d) => uidDe(d); f.ctx.compteConnecte = async (d) => uidDe(d); f.ctx.activeAccountId = async (d) => uidDe(d);
    const s8 = { tab: { id: 8, url: 'https://www.vinted.com/member/222' }, frameId: 0 }, r = await f.ctx.relireDepuisPanneau(s8, '222'); await attendre(600);
    dit(r === true && idsRanges(f, '222').length === 60 && ligne(f).capturedAt === VIEUX, 'panneau ouvert sur vinted.com : CE compte est relu (222), pas celui de vinted.fr', JSON.stringify({ r, com: idsRanges(f, '222').length, e: etatRel(f).s }));
    f.store.vrmRelectureFond.s['vinted:222'].essai = 0; f.store.vrmPauseVinted = { jusqua: Date.now() + 30 * 60000, statut: 429, depuis: Date.now() }; const n = pagesDressing(f), r2 = await f.ctx.relireDepuisPanneau(s8, '222'); await attendre(200);
    dit(r2 && r2.code === 'vinted-pause' && pagesDressing(f) === n, 'Vinted a demandé une pause : rien ne part, et le panneau reçoit la raison au lieu de « relit en ce moment »', JSON.stringify(r2));
  });

  console.log('\n9. L’app : la règle qui dit « relu » et « pourquoi pas » (src/etatExtension/relecture.js)');
  await essaie('règle app', async () => {
    const { relectureDuCompte } = await import(path.join(__dirname, '..', 'src', 'etatExtension', 'relecture.js'));
    const t = Date.now();
    const pres = (s, g, age = 30000) => ({ id: 'p', atMs: t - age, relecture: { v: 1, s, g: g || {} } });
    const c = { site: 'vinted', id: '111' };
    dit(relectureDuCompte([{ id: 'x', atMs: t }], c, t) === null, 'extension d’avant (aucune relecture dans la présence) : rien n’est dit');
    const r1 = relectureDuCompte([pres({ 'vinted:111': { lu: t - 180000, prochain: t + 600000, code: '' } })], c, t);
    dit(r1 && r1.lu === t - 180000 && r1.code === '' && r1.prochain === t + 600000, 'tout va bien : « relu il y a 3 min », la prochaine', JSON.stringify(r1));
    const r2 = relectureDuCompte([pres({ 'vinted:111': { lu: t - 3600000, code: 'pause', jusqua: t + 900000 } })], c, t);
    dit(r2 && r2.code === 'pause' && r2.jusqua === t + 900000, 'pause : la raison et l’heure de reprise', JSON.stringify(r2));
    const r3 = relectureDuCompte([pres({ 'vinted:111': { lu: t - 3600000, code: 'pause', jusqua: t - 1000 } })], c, t);
    dit(r3 && r3.code === '', 'une pause finie n’est plus dite', JSON.stringify(r3));
    const r4 = relectureDuCompte([pres({}, { vinted: { code: 'onglet', at: t } })], c, t);
    dit(r4 && r4.code === 'onglet', 'pas d’onglet : dit', JSON.stringify(r4));
    const r5 = relectureDuCompte([pres({ 'vinted:111': { lu: t - 7200000, code: '' } }, null, 3600000)], c, t);
    dit(r5 && r5.code === 'extension' && r5.lu === t - 7200000, 'aucun navigateur allumé : « extension pas connectée », la dernière heure gardée', JSON.stringify(r5));
    dit(relectureDuCompte(undefined, c, t) === null && relectureDuCompte(null, c, t) === null, 'présences pas lues : rien d’affirmé');
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
