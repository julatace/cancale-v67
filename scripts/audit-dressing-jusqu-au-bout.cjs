#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « JE VEUX JUSTE QUE L'EXTENSION CAPTE TOUT, JE SAIS PAS POURQUOI TU AS
//  LIMITÉ » (Julien, 19 déc. 2026, sur Orion) — extension 5.707.0,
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
//      budget vide refuse la 1re page (rien ne part) ; un 403 ⇒ « frein ».
//  Usage : node scripts/audit-dressing-jusqu-au-bout.cjs [--src background.js] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // le budget redemandé à chaque page (le code d'avant)
  budget: [[`    const refus = page === 1 && avantPage ? await avantPage() : null;`, `    const refus = avantPage ? await avantPage() : null;`]],
  // 10 pages au plus pour la lecture publique
  publiques: [[`const ENLIGNE_MAX_PAGES = 60; `, `const ENLIGNE_MAX_PAGES = 10; `]],
  // 10 pages au plus pour la moisson
  pages: [[`          const MAX_PAGES = 60;               // garde-fou (au-delà : pas complète, rien ne fait foi)`, `          const MAX_PAGES = 10;`]],
  // le dressing n'est plus lu et rangé d'abord sur le relais
  dabord: [[`  if (relaisDeLaPage()) {\n    dressingTot = await dressingParLaPage(`, `  if (false) {\n    dressingTot = await dressingParLaPage(`]],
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

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
