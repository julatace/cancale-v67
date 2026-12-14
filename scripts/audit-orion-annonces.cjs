#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « L'EXTENSION SUR ORION LIT MAL LES ANNONCES, C'EST UNE CATASTROPHE. IL EN
//  MANQUE. » (Julien, 14 déc. 2026) — extension 5.648.0, `<dressing-pages>`.
//
//  MESURÉ avant de coder (lecture seule, comptes seulement) : le compte lu par
//  son iPhone (Orion, paquet `VRM-Orion-dossier.zip`) avait sa liste d'annonces
//  figée au 5 déc. (90 articles) ; la lecture publique du 14 en voyait 59 en
//  ligne, dont 17 absentes de VRM. La lecture d'Orion de 18:20 : `lus 0`, ni
//  profil ni dressing (le relais de la page muet), boîte et porte-monnaie rangés.
//  Sur le téléphone, la page charge le dressing par pages de 20 : chaque page
//  captée en passant était refusée (« plus pauvre », §4.2), aucune n'arrivait.
//
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) en ORION (paquet Orion :
//  `__vrmOrionCompat`, ni `scripting` ni `alarms`), données inventées :
//   1. 95 annonces sur 5 pages de 20 (17 neuves) captées en passant, dans le
//      désordre : la liste rangée devient les 95, TOUTES ; avant la dernière
//      page, la liste d'avant reste entière (une lecture partielle ne cache rien) ;
//   2. une page relue avec d'autres articles (la liste a bougé) : rien d'écrit ;
//   3. un article décalé (vu sur deux pages) : rien d'écrit ;
//   4. une adresse filtrée (`status=…`) : jamais assemblée ;
//   5. la lecture active par le relais : page qui répond ⇒ 95 rangées sur
//      plusieurs pages ; page gelée par iOS (onglet derrière) ou cachée ⇒ AUCUNE
//      requête ne part, et c'est compté (`lecture_relais_muet`) ;
//   6. une page partielle de SON dressing par le relais ⇒ relecture demandée
//      (gardes de `retourSurVinted`) ; sur Chrome (monde MAIN), rien de changé.
//  Usage : node scripts/audit-orion-annonces.cjs [--src background.js] [--mutation nom | --prouve]
//  `--src` : le fichier d'avant (§6.1). `--prouve` : chaque mutation doit passer au rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // la page assemblée ne serait plus rangée (le code d'avant)
  assemble: [[`  } else if (type === 'listings' && (dressingAssemble = await assemblerDressingPage(uid, parsed, brut, sourceUrl, domain))) {`, `  } else if (false) {`]],
  // une page relue autrement (liste qui a bougé) ne remettrait plus à zéro
  mouvant: [[`  if (e && e.pages && e.pages[page.n] && e.pages[page.n].ids.join(',') !== page.ids.join(',')) { e = null; raison = 'mouvant'; }`, ``]],
  // ni doublon ni total vérifiés
  total: [[`for (let i = 0; i < p.ids.length; i++) { if (vus.has(p.ids[i])) return { etat: null, complet: null, raison: 'doublon' }; vus.add(p.ids[i]); tous.push(p.items[i]); }`, `for (let i = 0; i < p.ids.length; i++) { vus.add(p.ids[i]); tous.push(p.items[i]); }`],
    [`  if (tous.length !== page.total) return { etat: null, complet: null, raison: 'total' };`, ``]],
  // une adresse filtrée serait assemblée
  filtre: [[`  for (const k of u.searchParams.keys()) if (!DRESSING_PARAMS_PERMIS.has(k)) return null;`, ``]],
  // le relais muet ne serait plus attendu
  relais: [[`    if (pret === false) return false;`, ``]],
  // la relecture ne serait plus demandée
  relecture: [[`      if (type === 'listings' && relaisDeLaPage() && Number.isInteger(tabId)) { noterDiag('lecture_dressing_relecture_demandee');`, `      if (false) {`]],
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
  const f = path.join(os.tmpdir(), `vrm-mut-orion-${nom}-${process.pid}.js`);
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
const VIEUX = new Date(Date.now() - 9 * 864e5).toISOString();
const article = (id) => ({ id, title: 'Article ' + id, price: { amount: '40.0', currency_code: 'EUR' }, brand_title: 'Marque', size_title: '42', user_id: PID,
  is_closed: false, is_hidden: false, is_draft: false, photos: [{ url: 'https://images1.vinted.net/t/x/f800/' + id }], photo: { url: 'https://images1.vinted.net/t/x/f800/' + id } });
const ANCIENS = Array.from({ length: 90 }, (_, i) => article(1000 + i));                 // rangés le 5 déc. (complets)
const NEUFS = Array.from({ length: 17 }, (_, i) => article(2000 + i));                    // mis en ligne depuis
const MAINTENANT = NEUFS.concat(ANCIENS.slice(0, 78));                                     // 95 chez Vinted aujourd'hui
const ORION = ['alarms', 'downloads', 'windows', 'runtime.onMessageExternal', 'action.openPopup', 'scripting'];
const urlPage = (n, per, extra = '') => `https://www.vinted.fr/api/v2/wardrobe/${PID}/items?page=${n}&per_page=${per}&order=relevance${extra}`;
const corpsPage = (liste, n, per) => JSON.stringify({ items: liste.slice((n - 1) * per, n * per), pagination: { current_page: n, per_page: per, total_pages: Math.ceil(liste.length / per), total_entries: liste.length }, code: 0 });

function monter({ orion = true, vinted } = {}) {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: VIEUX, payload: { user: { id: PID, login: 'compte_banc' } } },
    [`harvest_${UID}_listings`]: { type: 'listings', uid: UID, capturedAt: VIEUX, nItems: ANCIENS.length, payload: { items: ANCIENS, pagination: { current_page: 1, per_page: 96, total_pages: 1, total_entries: ANCIENS.length } } },
  };
  // Aucune tâche périodique due au démarrage (sans `alarms`, le fond rattrape tout au réveil) : on juge UNE lecture.
  const t = Date.now();
  const store = { vrmMinuteries: Object.fromEntries(['cancale-sync', 'cancale-active', 'vrm-session', 'vrm-photos', 'vrm-relais', 'vrm-lbc', 'vrm-offres', 'vrm-transp', 'vrm-versement', 'vrm-import', 'vrm-empreintes'].map((k) => [k, t])) };
  const f = faireFond({ src: SRC, lignes, store, retirer: orion ? ORION : [], globales: orion ? { __vrmOrionCompat: true } : null, vinted: vinted || (() => ({ status: 404, body: {} })) });
  // Le banc raccourcit les délais à 2 ms ; les échéances du relais (25 s, 20 s) et de sa sonde (3 s) gardent de quoi
  // laisser répondre la « page » (sinon elles tomberaient avant elle).
  f.ctx.setTimeout = (fn, ms) => setTimeout(fn, (ms || 0) >= 20000 ? 1500 : (ms || 0) >= 3000 ? 40 : Math.min(ms || 0, 2));
  return f;
}
const ligne = (f) => f.lignes[`harvest_${UID}_listings`] || {};
const ids = (f) => ((ligne(f).payload || {}).items || []).map((x) => String(x.id));
const memes = (a, b) => a.length === b.length && a.slice().sort().join() === b.slice().sort().join();

(async () => {
  console.log('\n1. Le dressing du téléphone, 5 pages de 20, capté en passant (Orion)');
  await essaie('assemblage', async () => {
    const f = monter();
    const ordre = [3, 1, 2, 5, 4];
    for (const [i, n] of ordre.entries()) {
      await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(MAINTENANT, n, 20), urlPage(n, 20), 7);
      if (i === ordre.length - 2) {
        dit(memes(ids(f), ANCIENS.map((x) => String(x.id))) && ligne(f).capturedAt === VIEUX, 'avant la dernière page : la liste d’avant reste ENTIÈRE (une lecture partielle ne cache rien)', `${ids(f).length} · ${ligne(f).capturedAt}`);
      }
    }
    const l = ligne(f);
    dit(memes(ids(f), MAINTENANT.map((x) => String(x.id))), 'les 5 pages là : VRM a les 95 annonces, ni plus ni moins', `${ids(f).length} rangées`);
    dit(NEUFS.every((x) => ids(f).includes(String(x.id))), 'les 17 annonces neuves sont dans VRM');
    dit(Number(l.nItems) === 95 && l.payload && l.payload.pagination && Number(l.payload.pagination.total_entries) === 95, 'compteur `nItems` = total annoncé par Vinted (95)', JSON.stringify({ n: l.nItems, pg: l.payload && l.payload.pagination }));
    dit(l.capturedAt !== VIEUX, 'la lecture est datée de maintenant (lecture complète)');
    dit(f.j.diags.includes('lecture_dressing_pages_range'), 'c’est compté (`lecture_dressing_pages_range`)');
  });

  console.log('\n2. La liste a bougé entre deux pages (une page relue autrement)');
  await essaie('mouvant', async () => {
    const f = monter();
    const autre = MAINTENANT.slice(0, 40).concat(Array.from({ length: 20 }, (_, i) => article(3000 + i))).concat(MAINTENANT.slice(60));   // page 3 relue : 20 autres articles
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(MAINTENANT, 1, 20), urlPage(1, 20), 7);
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(MAINTENANT, 2, 20), urlPage(2, 20), 7);
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(MAINTENANT, 3, 20), urlPage(3, 20), 7);
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(autre, 3, 20), urlPage(3, 20), 7);
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(autre, 4, 20), urlPage(4, 20), 7);
    await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(autre, 5, 20), urlPage(5, 20), 7);
    dit(memes(ids(f), ANCIENS.map((x) => String(x.id))), 'rien d’écrit : la liste d’avant reste (pages 1-2 d’une autre lecture que 3-5)', `${ids(f).length}`);
  });

  console.log('\n3. Un article décalé, vu sur deux pages');
  await essaie('doublon', async () => {
    const f = monter();
    const decale = MAINTENANT.slice(0, 40).concat([MAINTENANT[39]]).concat(MAINTENANT.slice(41));   // l'article 41 manque, le 40 revient
    for (const n of [1, 2]) await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(MAINTENANT, n, 20), urlPage(n, 20), 7);
    for (const n of [3, 4, 5]) await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(decale, n, 20), urlPage(n, 20), 7);
    dit(memes(ids(f), ANCIENS.map((x) => String(x.id))), 'rien d’écrit (un doublon = une lecture déchirée)', `${ids(f).length}`);
  });

  console.log('\n4. Une liste filtrée (`status=…`)');
  await essaie('filtre', async () => {
    const f = monter();
    for (const n of [1, 2, 3, 4, 5]) await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(MAINTENANT, n, 20), urlPage(n, 20, '&status=active'), 7);
    dit(memes(ids(f), ANCIENS.map((x) => String(x.id))), 'jamais assemblée : le total d’une liste filtrée n’est pas celui du dressing', `${ids(f).length}`);
  });

  console.log('\n5. La lecture active par le relais de la page (Orion)');
  const vintedRelais = (e) => {
    const c = e.chemin;
    if (/\/users\/current/.test(c)) return { status: 200, body: { user: { id: PID, login: 'compte_banc' } } };
    const w = /\/wardrobe\/\d+\/items\?page=(\d+)/.exec(c);
    if (w) { const per = 48; return { status: 200, body: JSON.parse(corpsPage(MAINTENANT, Number(w[1]), per)) }; }   // Vinted plafonne la taille
    if (/my_orders/.test(c)) return { status: 404, body: {} };
    if (/\/inbox/.test(c)) return { status: 200, body: { conversations: [], pagination: { current_page: 1 } } };
    return { status: 200, body: {} };
  };
  const relais = (f, etat) => {
    const demandes = [];
    f.ctx.chrome.tabs.sendMessage = (id, m, cb) => {
      if (m && m.vrm === 'canalEtat') { if (etat.gele) return; if (cb) cb({ canal: true, douteux: false, visible: !etat.cache }); return; }
      if (m && m.vrm === 'fetchPage') {
        demandes.push(m.p);
        if (etat.gele) return;
        f.ctx.location = new URL('https://www.vinted.fr/');
        Promise.resolve(f.ctx.fetch(m.p, { credentials: 'include', headers: m.h || {} })).then(async (r) => { let json = null; try { json = await r.json(); } catch (_) {} if (cb) cb({ id: m.id, tab: m.tab, status: r.status, ok: r.ok, json, origine: 'https://www.vinted.fr' }); });
        return;
      }
      if (typeof cb === 'function') cb();
    };
    return demandes;
  };
  await essaie('relais vivant', async () => {
    const f = monter({ vinted: vintedRelais });
    const d = relais(f, {});
    await f.ctx.pageActiveFetch();
    dit(d.filter((p) => /wardrobe/.test(p)).length === 2, 'la page répond : les 2 pages du dressing sont lues par le relais', JSON.stringify(d.filter((p) => /wardrobe/.test(p))));
    dit(memes(ids(f), MAINTENANT.map((x) => String(x.id))), 'et les 95 annonces sont rangées', `${ids(f).length}`);
  });
  for (const [nom, etat] of [['gelée par iOS (aucune réponse)', { gele: true }], ['cachée (onglet derrière)', { cache: true }]]) {
    await essaie('relais ' + nom, async () => {
      const f = monter({ vinted: vintedRelais });
      const d = relais(f, etat);
      await attendre(20); f.j.vinted.length = 0;
      const r = await f.ctx.pageActiveFetch();
      dit(d.length === 0 && f.j.vinted.length === 0, `page ${nom} : AUCUNE requête ne part chez Vinted`, JSON.stringify({ relais: d, vinted: f.j.vinted.length }));
      dit(r === false && f.j.diags.includes('lecture_relais_muet'), 'et c’est compté (`lecture_relais_muet`), rien n’est dit « lu »', JSON.stringify({ r, d: f.j.diags.filter((x) => /relais/.test(x)) }));
      dit(memes(ids(f), ANCIENS.map((x) => String(x.id))), 'la liste d’avant reste entière');
    });
  }

  console.log('\n6. Une page partielle de SON dressing par le relais ⇒ relecture demandée');
  for (const orion of [true, false]) {
    await essaie('relecture ' + orion, async () => {
      const f = monter({ orion });
      const appels = [];
      f.ctx.retourSurVinted = async (s) => { appels.push(s && s.tab); return { ok: true }; };
      await f.ctx.storeHarvest('www.vinted.fr', 'listings', String(PID), corpsPage(MAINTENANT, 1, 20), urlPage(1, 20), 7);
      await attendre(5);
      if (orion) dit(appels.length === 1 && appels[0] && appels[0].id === 7 && /^https:\/\/www\.vinted\.fr\//.test(appels[0].url), 'Orion : relecture demandée pour CET onglet (gardes de `retourSurVinted`)', JSON.stringify(appels));
      else dit(appels.length === 0, 'Chrome (monde MAIN) : rien de changé, aucune relecture de plus', JSON.stringify(appels));
    });
  }

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
