#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « JE VEUX JUSTE QUE L'EXTENSION CAPTE TOUT, JE SAIS PAS POURQUOI TU AS
//  LIMITÉ » (Julien, 19 déc. 2026, sur Orion) — extension 5.710.0,
//  `<dressing-jusqu-au-bout>`.
//
//  MESURÉ avant de coder (lecture seule, comptes seulement) : sur Orion, la
//  moisson tournait (relais prêt, profil et messages rangés) mais le dressing du
//  compte restait figé deux jours : il n'était rangé qu'à la FIN de la longue
//  série par le relais. Et la relecture publique des autres comptes comptait
//  CHAQUE page sur le budget de 20 lectures/h (« Lecture sautée · annonces ·
//  assez lu cette heure », vu dans le journal du robot) ; 10 pages au plus.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), données inventées :
//   1. Orion : la série d'après le dressing ne revient jamais (onglet gelé, fond
//      tué) ⇒ le dressing est rangé quand même, complet, tout de suite ;
//   2. un dressing de 1 500 articles (16 pages de 96) ⇒ lu jusqu'à la DERNIÈRE
//      page, rangé complet, une requête Vinted à la fois ;
//   3. un 403 au milieu ⇒ tout s'arrête, rien n'est dit complet, la liste
//      rangée reste entière ;
//   4. la lecture publique : un dressing entier = UNE lecture du budget (les
//      pages suivantes ne sont plus comptées), jusqu'à la dernière page ; un
//      budget vide refuse la 1re page (rien ne part) ; un 403 ⇒ « frein » ;
//   5. tous les vendeurs (inventés) : 1 à 4 comptes, 0 à 2 150 annonces avec
//      brouillons, masquées, réservées, vendues ; Orion et Chrome ; vinted.fr
//      et vinted.it ; seul le compte de l'onglet lu, les autres jamais touchés ;
//   6. le compte change pendant la lecture ⇒ rien rangé, sous aucun des deux ;
//   7. une page vue en passant ne remplace jamais un dressing rangé (identité
//      d'une lecture COMPLÈTE, plus des nombres), et ne prévient pas l'app ;
//   8. pendant la lecture entière, les pages vues en passant ne s'écrivent pas ;
//   9. le retour sur Vinted relit sans le budget de lecture (3 min, gardes) ;
//  10. l'import (plus de 12 pages) et la lecture par le cookie (plus de 10).
//  Usage : node scripts/audit-dressing-jusqu-au-bout.cjs [--src background.js] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // le budget redemandé à chaque page (le code d'avant)
  budget: [[`    const refus = page === 1 && avantPage ? await avantPage() : null;`, `    const refus = avantPage ? await avantPage() : null;`]],
  // 10 pages au plus pour la lecture publique
  publiques: [[`const ENLIGNE_MAX_PAGES = 1000; `, `const ENLIGNE_MAX_PAGES = 10; `]],
  // 10 pages au plus pour la moisson
  pages: [[`          const MAX_PAGES = 1000;               // garde-fou seulement (au-delà : pas complète, rien ne fait foi)`, `          const MAX_PAGES = 10;`]],
  // le dressing n'est plus lu et rangé d'abord sur le relais
  dabord: [[`  if (relaisDeLaPage()) {\n    dressingTot = await dressingParLaPage(`, `  if (false) {\n    dressingTot = await dressingParLaPage(`]],
  // une page partielle remplace de nouveau un dressing rangé plus petit (on ne compare plus que des nombres)
  passive: [[`if (cle === 'items' && isFinite(total) && total > 0 && n < total && avant > 0) {`, `if (false) {`]],
  // les pages vues pendant la lecture entière s'écrivent et préviennent de nouveau
  pendant: [[`  } else if (type === 'listings' && serieDansLaPageEnCours(domain) && `, `  } else if (false && `]],
  // la relecture au retour sur Vinted reprend le budget de lecture
  relecture: [[`    const g = await gardeRelectureDressing(uid, domain);`, `    const g = await gardeLecture(uid, { domain }, 'enligne');`]],
  // l'import plafonné à 12 pages
  import12: [[`  for (let p = 1; p <= DRESSING_PAGES_GARDE_FOU; p++) {`, `  for (let p = 1; p <= 12; p++) {`]],
  // la lecture par le cookie plafonnée à 10 pages
  cookie10: [[`async function fetchAllWardrobe(getter, profileId, maxPages = 1000, suivi) {`, `async function fetchAllWardrobe(getter, profileId, maxPages = 10, suivi) {`]],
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
  const f = path.join(os.tmpdir(), `vrm-mut-bout-${nom}-${process.pid}.js`);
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
const PID = 5, UID = '111';
const VIEUX = new Date(Date.now() - 2 * 864e5).toISOString();
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, brand_title: 'Marque', size_title: '42', user_id: PID,
  is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }], photo: { url: 'https://images1.vinted.net/t/x/f800/' + id } });
const ANCIENS = Array.from({ length: 90 }, (_, i) => article(1000 + i));
const NEUFS = Array.from({ length: 12 }, (_, i) => article(2000 + i));
const PETIT = NEUFS.concat(ANCIENS.slice(0, 80));                       // 92 chez Vinted : 2 pages de 48
const GROS = Array.from({ length: 1500 }, (_, i) => article(10000 + i)); // 16 pages de 96
const ORION = ['alarms', 'downloads', 'windows', 'runtime.onMessageExternal', 'action.openPopup', 'scripting'];
const page = (liste, n, per) => ({ items: liste.slice((n - 1) * per, n * per), pagination: { current_page: n, per_page: per, total_pages: Math.max(1, Math.ceil(liste.length / per)), total_entries: liste.length }, code: 0 });

function monter({ orion = true, vinted } = {}) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: VIEUX, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: ANCIENS.length, payload: { items: ANCIENS, pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: ANCIENS.length } } },
  };
  const t = Date.now();
  const store = { vrmMinuteries: Object.fromEntries(['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'].map((k) => [k, t])) };
  const f = faireFond({ src: SRC, lignes, store, retirer: orion ? ORION : [], globales: orion ? { __vrmOrionCompat: true } : null, vinted: vinted || (() => ({ status: 404, body: {} })) });
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 1500 : (ms || 0) >= 3000 ? 40 : Math.min(ms || 0, 2));
  return f;
}
const ligne = (f) => f.lignes[`harvest_${UID}_listings`] || {};
const ids = (f) => ((ligne(f).payload || {}).items || []).map((x) => String(x.id));
const memes = (a, b) => a.length === b.length && a.slice().sort().join() === b.slice().sort().join();
const vintedDe = (liste, per, o = {}) => (e) => {
  const c = e.chemin;
  if (/\/users\/current/.test(c)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
  const w = /\/wardrobe\/\d+\/items\?page=(\d+)/.exec(c);
  if (w) { if (o.refus && Number(w[1]) === o.refus) return { status: 403, body: {} }; return { status: 200, body: page(liste, Number(w[1]), per) }; }
  if (/my_orders/.test(c)) return { status: 404, body: {} };
  return { status: 200, body: {} };
};
// Le relais de la page (Orion) : `gele(p)` ⇒ cette requête ne revient JAMAIS (onglet gelé par iOS, fond tué).
const relais = (f, gele) => {
  const demandes = [];
  f.ctx.chrome.tabs.sendMessage = (id, m, cb) => {
    if (m && m.vrm === 'canalEtat') { if (cb) cb({ canal: true, douteux: false, visible: true }); return; }
    if (m && m.vrm === 'fetchPage') {
      demandes.push(m.p);
      if (gele && gele(m.p)) return;
      f.ctx.location = new URL('https://www.vinted.fr/');
      Promise.resolve(f.ctx.fetch(m.p, { credentials: 'include', headers: m.h || {} })).then(async (r) => { let json = null; try { json = await r.json(); } catch (_) {} if (cb) cb({ id: m.id, tab: m.tab, status: r.status, ok: r.ok, json, origine: 'https://www.vinted.fr' }); });
      return;
    }
    if (typeof cb === 'function') cb();
  };
  return demandes;
};

(async () => {
  console.log('\n1. Orion : la suite de la série ne revient jamais (onglet gelé, fond tué)');
  await essaie('orion gelé après le dressing', async () => {
    const f = monter({ vinted: vintedDe(PETIT, 48) });
    // Le relais ne renvoie plus rien après le dressing ; les minuteries longues ne tombent jamais (le fond est mort).
    const d = relais(f, (p) => !/users\/current|wardrobe/.test(p));
    f.ctx.setTimeout = (fn, ms) => ((ms || 0) >= 3000 && (ms || 0) < 20000 ? setTimeout(fn, 40) : (ms || 0) >= 20000 ? 0 : setTimeout(fn, Math.min(ms || 0, 2)));
    Promise.resolve(f.ctx.pageActiveFetch()).catch(() => {});
    await attendre(1500);
    dit(d.filter((p) => /wardrobe/.test(p)).length === 2, 'les 2 pages du dressing sont lues par le relais', JSON.stringify(d.filter((p) => /wardrobe/.test(p))));
    dit(memes(ids(f), PETIT.map((x) => String(x.id))), 'le dressing est RANGÉ sans attendre la fin de la série : les 92 annonces, dont les 12 neuves', `${ids(f).length} rangées`);
    dit(Number(ligne(f).nItems) === 92 && ligne(f).capturedAt !== VIEUX, 'compteur = total annoncé (92), daté de maintenant', JSON.stringify({ n: ligne(f).nItems }));
  });

  console.log('\n2. Un dressing de 1 500 articles : jusqu’à la dernière page');
  for (const orion of [false, true]) {
    await essaie('gros ' + orion, async () => {
      const f = monter({ orion, vinted: vintedDe(GROS, 96) });
      if (orion) relais(f, null);
      await f.ctx.pageActiveFetch();
      await attendre(20);
      const nav = orion ? 'Orion' : 'Chrome';
      const w = f.j.vinted.filter((x) => /wardrobe/.test(x.chemin)).length;
      dit(w === 16, `${nav} : les 16 pages sont demandées, une fois chacune`, String(w));
      dit(memes(ids(f), GROS.map((x) => String(x.id))) && Number(ligne(f).nItems) === 1500, `${nav} : les 1 500 annonces sont rangées`, `${ids(f).length}`);
      dit(f.j.maxEnVol === 1, `${nav} : une requête Vinted à la fois`, `max en vol ${f.j.maxEnVol}`);
    });
  }

  console.log('\n3. Un 403 au milieu du dressing');
  for (const orion of [false, true]) {
    await essaie('403 ' + orion, async () => {
      const f = monter({ orion, vinted: vintedDe(GROS, 96, { refus: 3 }) });
      if (orion) relais(f, null);
      await f.ctx.pageActiveFetch();
      await attendre(20);
      const nav = orion ? 'Orion' : 'Chrome';
      const w = f.j.vinted.filter((x) => /wardrobe/.test(x.chemin)).map((x) => Number(/page=(\d+)/.exec(x.chemin)[1]));
      dit(Math.max(...w) === 3, `${nav} : rien ne part après la page refusée`, JSON.stringify(w));
      dit(Number(ligne(f).nItems) !== 1500, `${nav} : rien n’est dit complet (une lecture partielle n’est jamais montrée complète)`, String(ligne(f).nItems));
    });
  }

  console.log('\n4. La lecture publique d’un autre compte : un dressing entier = UNE lecture');
  await essaie('public', async () => {
    const f = monter({ orion: false });
    const lire = async (c) => { const n = Number(/page=(\d+)/.exec(c)[1]); return { status: 200, ok: true, json: page(GROS, n, 96) }; };
    let demandes = 0;
    const lu = await f.ctx.lireDressingPublic(lire, PID, async () => { demandes++; return null; });
    dit(lu.complet === true && lu.items.length === 1500, 'les 16 pages lues : complet, 1 500 articles', JSON.stringify({ c: lu.complet, r: lu.raison, n: lu.items && lu.items.length }));
    dit(demandes === 1, 'le budget de lecture n’est demandé qu’UNE fois pour tout le dressing', `${demandes} demandes`);
    let n2 = 0;
    const lu2 = await f.ctx.lireDressingPublic(lire, PID, async () => (++n2 > 5 ? { code: 'trop-de-lectures' } : null));
    dit(lu2.complet === true, 'un budget qui s’épuise en route ne coupe plus le dressing au milieu', JSON.stringify({ c: lu2.complet, r: lu2.raison }));
    let parti = 0;
    const lu3 = await f.ctx.lireDressingPublic(async (c) => { parti++; return lire(c); }, PID, async () => ({ code: 'trop-de-lectures' }));
    dit(lu3.complet === false && parti === 0, 'budget vide avant la 1re page : rien ne part, rien de complet', JSON.stringify({ c: lu3.complet, parti }));
    const lu4 = await f.ctx.lireDressingPublic(async (c) => (/page=4/.test(c) ? { status: 403, ok: false, json: null } : lire(c)), PID, async () => null);
    dit(lu4.complet === false && lu4.raison === 'frein', 'un 403 en route ⇒ « frein », rien de complet', JSON.stringify({ c: lu4.complet, r: lu4.raison }));
  });

  // 5. « Tout ce qui est fait pour moi doit aussi être fait pour les utilisateurs » (Julien, 19 déc.) : rien de propre à SES
  //    comptes. Des vendeurs inventés, 1 à 4 comptes, 0 à 2 150 annonces (brouillons, masquées, réservées, vendues), Orion et
  //    Chrome, vinted.fr et un autre domaine ; seul le compte de l'onglet est lu, jamais un autre, jamais mélangé.
  console.log('\n5. Tous les vendeurs : 1 à 4 comptes, 0 à 2 150 annonces, Orion et Chrome, plusieurs domaines');
  const varie = (base, n, pid) => Array.from({ length: n }, (_, i) => Object.assign(article(base + i), { user_id: pid,
    is_draft: i % 11 === 3, is_hidden: i % 13 === 5, is_reserved: i % 17 === 7, is_closed: i % 7 === 2, item_closing_action: i % 7 === 2 ? 'sold' : null }));
  const VENDEURS = [
    { nom: 'vendeur A', comptes: ['301'], n: [0], dom: 'www.vinted.fr' },
    { nom: 'vendeur B', comptes: ['401', '402', '403'], n: [1, 96, 97], dom: 'www.vinted.fr' },
    { nom: 'vendeur C', comptes: ['501', '502', '503', '504'], n: [2150, 5, 0, 300], dom: 'www.vinted.it' },
  ];
  for (const v of VENDEURS) for (const orion of [true, false]) for (let k = 0; k < v.comptes.length; k++) {
    const uid = v.comptes[k], pid = 7000 + Number(uid), n = v.n[k], nav = orion ? 'Orion' : 'Chrome';
    await essaie(`${v.nom} ${uid} ${nav}`, async () => {
      const liste = varie(Number(uid) * 10000, n, pid);
      const lignes = {};
      for (const u of v.comptes) {
        lignes[`harvest_${u}_profile`] = { type: 'profile', capturedAt: VIEUX, payload: { user: { id: 7000 + Number(u), login: 'banc_' + u } } };
        lignes[`harvest_${u}_listings`] = { type: 'listings', uid: u, capturedAt: VIEUX, nItems: 1, payload: { items: [article(Number(u))], pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: 1 } } };
      }
      const autres0 = JSON.stringify(v.comptes.filter((u) => u !== uid).map((u) => lignes[`harvest_${u}_listings`]));
      const t = Date.now();
      const store = { vrmMinuteries: Object.fromEntries(['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'].map((x) => [x, t])) };
      const vinted = (e) => {
        const c = e.chemin;
        if (/\/users\/current/.test(c)) return { status: 200, body: { user: { id: pid, login: 'banc_' + uid } } };
        const w = /\/wardrobe\/(\d+)\/items\?page=(\d+)/.exec(c);
        if (w) return Number(w[1]) === pid ? { status: 200, body: page(liste, Number(w[2]), 96) } : { status: 404, body: {} };
        if (/my_orders/.test(c)) return { status: 404, body: {} };
        return { status: 200, body: {} };
      };
      const f = faireFond({ src: SRC, lignes, store, connecte: uid, onglets: [{ id: 7, url: `https://${v.dom}/`, status: 'complete' }],
        comptes: v.comptes.map((u) => ({ vinted_user_id: u, login: 'banc_' + u, domain: v.dom, access_token: 'jeton' })),
        retirer: orion ? ORION : [], globales: orion ? { __vrmOrionCompat: true } : null, vinted });
      f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 1500 : (ms || 0) >= 3000 ? 40 : Math.min(ms || 0, 2));
      if (orion) relais(f, null);
      await f.ctx.pageActiveFetch();
      await attendre(20);
      const l = f.lignes[`harvest_${uid}_listings`] || {};
      const lus = ((l.payload || {}).items || []);
      const pagesW = f.j.vinted.filter((x) => /wardrobe/.test(x.chemin));
      dit(memes(lus.map((x) => String(x.id)), liste.map((x) => String(x.id))) && Number(l.nItems) === n && l.capturedAt !== VIEUX,
        `${v.nom} · compte ${k + 1}/${v.comptes.length} · ${n} annonces · ${nav} · ${v.dom} : toutes rangées, complètes`, `${lus.length}/${n}`);
      const etat = (x) => `${!!x.is_draft}${!!x.is_hidden}${!!x.is_reserved}${!!x.is_closed}`;
      const parId = new Map(liste.map((x) => [String(x.id), etat(x)]));
      dit(lus.every((x) => parId.get(String(x.id)) === etat(x)), `  brouillons, masquées, réservées, vendues gardent leur état`);
      dit(pagesW.length === Math.max(1, Math.ceil(n / 96)) && pagesW.every((x) => new RegExp('/wardrobe/' + pid + '/').test(x.chemin)), `  seul le dressing du compte de l'onglet est lu, une fois par page (${pagesW.length})`, JSON.stringify(pagesW.map((x) => x.chemin).slice(0, 3)));
      dit(JSON.stringify(v.comptes.filter((u) => u !== uid).map((u) => f.lignes[`harvest_${u}_listings`])) === autres0, `  les autres comptes du vendeur ne sont pas touchés`);
      dit(f.j.maxEnVol === 1, `  une requête Vinted à la fois`, String(f.j.maxEnVol));
    });
  }

  console.log('\n6. Le compte change pendant la lecture : rien n’est rangé, sous aucun des deux');
  for (const orion of [true, false]) {
    await essaie('bascule ' + orion, async () => {
      const f = monter({ orion, vinted: vintedDe(GROS, 96) });
      if (orion) relais(f, null);
      let appels = 0;
      f.ctx.activeUidForDomain = async () => (++appels > 1 ? '222' : UID);
      f.ctx.activeAccountId = async () => (appels > 1 ? '222' : UID);
      const r = await f.ctx.pageActiveFetch();
      await attendre(20);
      const nav = orion ? 'Orion' : 'Chrome';
      dit(r === 'abandon' && memes(ids(f), ANCIENS.map((x) => String(x.id))) && !f.lignes.harvest_222_listings, `${nav} : abandon, la liste d’avant reste, rien sous l’autre compte`, JSON.stringify({ r, n: ids(f).length, autre: !!f.lignes.harvest_222_listings }));
    });
  }

  console.log('\n7. Une page vue en passant (défilement, capture passive) ne remplace jamais un dressing rangé');
  await essaie('passive', async () => {
    const f = monter({ orion: false });
    // Une lecture d'avant, rangée mais pas complète (50 sur 300) : compter seulement laissait la page 7 (96) l'écraser.
    const AVANT50 = ANCIENS.slice(0, 50);
    f.lignes[`harvest_${UID}_listings`] = { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: 50, payload: { items: AVANT50, pagination: { current_page: 1, per_page: 96, total_pages: 4, total_entries: 300 } } };
    const AUTRES = Array.from({ length: 300 }, (_, i) => article(30000 + i));
    const avantNotifs = [];
    const vraiNotif = f.ctx.notifierApp; f.ctx.notifierApp = async (e) => { avantNotifs.push(e); return vraiNotif(e); };
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), JSON.stringify(page(AUTRES, 3, 96)), `https://www.vinted.fr/api/v2/wardrobe/${PID}/items?page=3&per_page=96`, 7, 'GET', 200);
    dit(memes(ids(f), AVANT50.map((x) => String(x.id))), 'la page 3 seule (96 sur 300) ne remplace pas les 50 annonces rangées', `${ids(f).length} rangées`);
    dit(!avantNotifs.some((e) => e && e.quoi === 'annonces'), 'et l’app n’est pas prévenue (« maj annonces ») pour rien');
    // Une page qui EST le dressing entier (5 sur 5) fait foi, elle.
    const CINQ = AUTRES.slice(0, 5);
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), JSON.stringify(page(CINQ, 1, 96)), `https://www.vinted.fr/api/v2/wardrobe/${PID}/items?page=1&per_page=96`, 7, 'GET', 200);
    dit(memes(ids(f), CINQ.map((x) => String(x.id))), 'un dressing entier sur une page (5 sur 5) est rangé', `${ids(f).length} rangées`);
  });

  console.log('\n8. Pendant la lecture entière (Orion) : les pages vues en passant ne s’écrivent pas, ne préviennent pas');
  await essaie('pendant', async () => {
    const f = monter({ vinted: vintedDe(GROS, 96) });
    const notifs = [];
    const vraiNotif = f.ctx.notifierApp; f.ctx.notifierApp = async (e) => { notifs.push(e); return vraiNotif(e); };
    const avantEcritures = [];
    // Le relais rend chaque page ; la page la voit aussi passer (capture passive, comme `inject.js`) et l'envoie au fond.
    f.ctx.chrome.tabs.sendMessage = (id, m, cb) => {
      if (m && m.vrm === 'canalEtat') { if (cb) cb({ canal: true, douteux: false, visible: true }); return; }
      if (m && m.vrm === 'fetchPage') {
        f.ctx.location = new URL('https://www.vinted.fr/');
        Promise.resolve(f.ctx.fetch(m.p, { credentials: 'include', headers: m.h || {} })).then(async (r) => {
          let json = null; try { json = await r.json(); } catch (_) {}
          if (/wardrobe/.test(m.p) && json) { avantEcritures.push(ids(f).length); await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), JSON.stringify(json), 'https://www.vinted.fr' + m.p, 7, 'GET', 200); }
          if (cb) cb({ id: m.id, tab: m.tab, status: r.status, ok: r.ok, json, origine: 'https://www.vinted.fr' });
        });
        return;
      }
      if (typeof cb === 'function') cb();
    };
    await f.ctx.pageActiveFetch();
    await attendre(20);
    const pendant = f.j.diags.filter((d) => /ignore_dressing_pendant_lecture/.test(JSON.stringify(d))).length + Number((f.store.vrmDiag || {}).ignore_dressing_pendant_lecture || 0);
    dit(memes(ids(f), GROS.map((x) => String(x.id))), 'à la fin, les 1 500 annonces rangées (la lecture entière)', `${ids(f).length}`);
    dit(avantEcritures.every((n) => n === ANCIENS.length), 'pendant la lecture, la liste rangée ne bouge pas (aucune page seule ne s’y écrit)', JSON.stringify(avantEcritures.slice(0, 6)));
    dit(notifs.filter((e) => e && e.quoi === 'annonces').length <= 1, 'l’app est prévenue une fois au plus, pas page après page', String(notifs.filter((e) => e && e.quoi === 'annonces').length));
  });

  console.log('\n9. La relecture au retour sur Vinted ne prend plus le budget de lecture');
  await essaie('relecture', async () => {
    const f = monter({ orion: false, vinted: vintedDe(PETIT, 48) });
    let refus = null;
    for (let i = 0; i < 40 && !refus; i++) refus = await f.ctx.gardeLecture(UID, { domain: 'www.vinted.fr' }, 'enligne');
    dit(!!refus, 'le budget de lecture de l’heure est épuisé', JSON.stringify(refus && refus.code));
    const r = await f.ctx.retourSurVinted({ tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 });
    await attendre(20);
    dit(!!r && r.fait === true, 'le retour sur Vinted relit quand même le dressing', JSON.stringify(r));
    dit(memes(ids(f), PETIT.map((x) => String(x.id))), 'les 92 annonces sont rangées', `${ids(f).length}`);
    const r2 = await f.ctx.retourSurVinted({ tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 });
    dit(!!r2 && r2.fait === false, 'bornée : pas une 2e relecture dans les 3 min', JSON.stringify(r2));
    // Les arrêts restent : une pause Vinted (403/429) et un autre compte dans l'onglet ⇒ rien.
    const f2 = monter({ orion: false, vinted: vintedDe(PETIT, 48) });
    f2.ctx.activeUidForDomain = async () => UID; f2.ctx.compteConnecte = async () => '999';
    const r3 = await f2.ctx.retourSurVinted({ tab: { id: 7, url: 'https://www.vinted.fr/' }, frameId: 0 });
    dit(!!r3 && r3.fait === false && f2.j.vinted.length === 0, 'un autre compte dans l’onglet ⇒ rien ne part', JSON.stringify({ r3, n: f2.j.vinted.length }));
  });

  console.log('\n10. L’import et la lecture par le cookie : au-delà de 12 et de 10 pages');
  await essaie('import', async () => {
    const GRAND = Array.from({ length: 1450 }, (_, i) => article(40000 + i));   // 15 pages de 100
    const f = monter({ orion: false, vinted: vintedDe(GRAND, 100) });
    f.ctx.profilIdRange = async () => String(PID);
    f.ctx.pauseImport = async () => {};
    const st = { annonces: {} };
    const n = await f.ctx.importerAnnonces(UID, { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' }, st);
    dit(n === 15 && st.annonces.fini === true && !st.annonces.partiel, 'import : les 15 pages lues, fini, pas « partiel »', JSON.stringify({ n, an: st.annonces, souci: st.souci, pause: st.pause }));
    dit(memes(ids(f), GRAND.map((x) => String(x.id))), 'import : les 1 450 annonces rangées', `${ids(f).length}`);
    const ff = monter({ orion: false });
    ff.ctx.wait = async () => {};
    const suivi = {};
    const out = await ff.ctx.fetchAllWardrobe(async (c) => { const p = Number(/page=(\d+)/.exec(c)[1]); return { ok: true, status: 200, json: page(GRAND, p, 100) }; }, PID, undefined, suivi);
    dit(suivi.complet === true && out && out.items.length === 1450, 'lecture par le cookie : les 15 pages, complète', JSON.stringify({ c: suivi.complet, n: out && out.items.length }));
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
