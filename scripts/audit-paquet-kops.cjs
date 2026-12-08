#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT DE LA PETITE « VRM Kops » — LE COPIEUR (8 déc.)   —   node scripts/audit-paquet-kops.cjs [--mutations]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (8 déc.) : « elle doit juste capter tout le site pour qu'on voie ce qu'il faut prendre en compte » — un outil de
// DÉCOUVERTE : rien n'est lu ni interprété, tout est copié tel quel (réponses, messages, données du document, instantanés).
// (Remplace l'audit de la petite du 7 déc., qui lisait Kops avec une session VRM et un tour entre les deux extensions.)
//   P  le paquet : LISTE BLANCHE exacte de fichiers (vrm-kops-copieur/) ; manifeste MV3 : nom,
//      version au-dessus de 5.578.0.1, droits `storage` + `unlimitedStorage` SEULS, hôtes kops.gg SEULS, aucun droit
//      facultatif, scripts de contenu sur kops.gg seulement (cadres compris) ; public/VRM-Kops.zip = ce paquet, en UN
//      dossier `VRM-Kops/`.
//   R  rien ne part : aucun hôte VRM, Supabase, Vinted, Leboncoin, eBay, Vestiaire ; aucune requête À ELLE (le crochet
//      ne fait que passer la requête de la PAGE) ; aucune navigation, aucun clic, aucun onglet ouvert, aucun script injecté.
//   F  le fond s'exécute (VM) : un élément rangé UNE fois (adresse + corps), les compteurs (pages, réponses, messages
//      WebSocket, taille, nouveaux depuis la copie), la borne de taille qui garde le PLUS RÉCENT, la copie a son format ;
//      « Tout copier » / « Vider » refusés à une page (seule la fenêtre de l'extension les obtient).
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const crypto = require('crypto');

const RACINE = path.join(__dirname, '..');
const FICHIERS = ['manifest.json', 'page.js', 'relais.js', 'fond.js', 'fenetre.html', 'fenetre.js', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-128.png'];
const VERSION_ANCIENNE = '5.578.0.1';   // la petite du 7 déc. (session VRM, tour) : le copieur est forcément au-dessus
const KOPS = ['https://kops.gg/*', 'https://*.kops.gg/*'];

function lireZip(buf) {
  const out = {};
  let fin = buf.length - 22; while (fin >= 0 && buf.readUInt32LE(fin) !== 0x06054b50) fin--;
  if (fin < 0) return out;
  const n = buf.readUInt16LE(fin + 10); let p = buf.readUInt32LE(fin + 16);
  for (let i = 0; i < n; i++) {
    const meth = buf.readUInt16LE(p + 10), taille = buf.readUInt32LE(p + 20), ln = buf.readUInt16LE(p + 28), le = buf.readUInt16LE(p + 30), lc = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const nom = buf.slice(p + 46, p + 46 + ln).toString('utf8');
    const lnL = buf.readUInt16LE(off + 26), leL = buf.readUInt16LE(off + 28);
    const brut = buf.slice(off + 30 + lnL + leL, off + 30 + lnL + leL + taille);
    let contenu = null; try { contenu = meth === 0 ? brut : meth === 8 ? zlib.inflateRawSync(brut) : null; } catch (_) { contenu = null; }
    out[nom] = { contenu };
    p += 46 + ln + le + lc;
  }
  return out;
}
const versionPlus = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0; } return false; };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

// Le fond, exécuté dans une VM avec un faux `chrome` (stockage en mémoire) ; le réseau y est un piège.
async function faireFondCopieur(dir, { max = null } = {}) {
  const store = {};
  const ecouteurs = [];
  const chrome = {
    runtime: { id: 'copieur', getURL: (p) => 'chrome-extension://copieur/' + (p || ''), getManifest: () => JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')), onMessage: { addListener: (f) => ecouteurs.push(f) } },
    storage: { local: {
      get: async (k) => { if (k == null) return JSON.parse(JSON.stringify(store)); const ks = Array.isArray(k) ? k : [k]; const o = {}; for (const x of ks) if (x in store) o[x] = JSON.parse(JSON.stringify(store[x])); return o; },
      set: async (o) => { for (const [k, v] of Object.entries(o)) store[k] = JSON.parse(JSON.stringify(v)); },
      remove: async (k) => { for (const x of (Array.isArray(k) ? k : [k])) delete store[x]; },
    } },
  };
  const reseau = [];
  const ctx = { chrome, console, crypto: crypto.webcrypto, TextEncoder, URL, setTimeout, clearTimeout,
    fetch: (...a) => { reseau.push(['fetch', String(a[0])]); return new Promise(() => {}); },
    XMLHttpRequest: function () { reseau.push(['xhr']); }, WebSocket: function (u) { reseau.push(['ws', u]); } };
  ctx.globalThis = ctx; ctx.self = ctx;
  ctx.importScripts = (...noms) => { for (const f of noms) vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), ctx, { filename: f }); };
  vm.createContext(ctx);
  let src = fs.readFileSync(path.join(dir, 'fond.js'), 'utf8');
  if (max != null) src = src.replace(/const MAX_TOTAL = [^;]+;/, 'const MAX_TOTAL = ' + max + ';');   // la borne, petite pour le banc
  vm.runInContext(src, ctx, { filename: 'fond.js' });
  const envoyer = (m, sender) => new Promise((res) => {
    let asynchrone = false;
    for (const f of ecouteurs) if (f(m, sender, res) === true) asynchrone = true;
    if (!asynchrone) res(undefined);
  });
  return { envoyer, store, reseau };
}

const PAGE = 'https://kops.gg/purchases?tab=in_delivery';
const ONGLET = { id: 'copieur', tab: { id: 7, url: PAGE }, url: PAGE, frameId: 0 };
const FENETRE = { id: 'copieur', url: 'chrome-extension://copieur/fenetre.html' };
// Identifiants inventés (dépôt public).
const ACHATS = JSON.stringify({ purchases: [{ transaction_id: '7300000091', item_id: '6300000091', title: 'Paire banc', price: { amount: '42.00', currency_code: 'EUR' }, status: 'in_delivery', account: { id: '5100000091', login: 'banc_audit' } }] });

async function juger(racine, { zip = true } = {}) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const dir = path.join(racine, 'vrm-kops-copieur');
  if (!fs.existsSync(dir)) return ['vrm-kops-copieur/ absent'];
  // ── P · le paquet
  const presents = fs.readdirSync(dir).sort();
  ok(JSON.stringify(presents) === JSON.stringify([...FICHIERS].sort()), 'P · fichiers hors liste blanche ou manquants : ' + JSON.stringify(presents));
  let m = {}; try { m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')); } catch (e) { ko.push('P · manifeste illisible'); }
  ok(m.manifest_version === 3 && m.name === 'VRM Kops', 'P · manifeste : MV3 « VRM Kops » attendu');
  ok(/^\d+\.\d+\.\d+\.\d+$/.test(String(m.version)) && versionPlus(m.version, VERSION_ANCIENNE), 'P · version ' + m.version + ' pas au-dessus de ' + VERSION_ANCIENNE);
  ok(JSON.stringify([...(m.permissions || [])].sort()) === JSON.stringify(['storage', 'unlimitedStorage']), 'P · droits : storage + unlimitedStorage seuls, vu ' + JSON.stringify(m.permissions));
  ok(JSON.stringify(m.host_permissions || []) === JSON.stringify(KOPS), 'P · hôtes : kops.gg seul, vu ' + JSON.stringify(m.host_permissions));
  ok(!m.optional_permissions && !m.optional_host_permissions && !m.externally_connectable && !m.web_accessible_resources, 'P · droit facultatif, connexion externe ou ressource exposée');
  const cs = Array.isArray(m.content_scripts) ? m.content_scripts : [];
  ok(cs.length === 2 && cs.every((c) => JSON.stringify(c.matches) === JSON.stringify(KOPS) && c.all_frames === true && c.match_origin_as_fallback === true && c.run_at === 'document_start'), 'P · scripts de contenu : kops.gg seul, tous les cadres, dès le début');
  ok(cs.some((c) => c.world === 'MAIN' && JSON.stringify(c.js) === '["page.js"]') && cs.some((c) => !c.world && JSON.stringify(c.js) === '["relais.js"]'), 'P · page.js (monde de la page) + relais.js attendus');
  ok(m.background && m.background.service_worker === 'fond.js' && m.action && m.action.default_popup === 'fenetre.html', 'P · fond.js / fenetre.html');
  if (zip) {
    const ZK = path.join(racine, 'public', 'VRM-Kops.zip');
    ok(fs.existsSync(ZK), 'P · public/VRM-Kops.zip absent — node scripts/zip-extension.cjs');
    if (fs.existsSync(ZK)) {
      const z = lireZip(fs.readFileSync(ZK));
      const noms = Object.keys(z).filter((n) => !n.endsWith('/'));
      ok(noms.length && noms.every((n) => n.startsWith('VRM-Kops/') && n.split('/').length === 2), 'P · le zip ne se dézippe pas en UN dossier VRM-Kops/');
      const pareil = noms.length === FICHIERS.length && noms.every((n) => { const f = n.slice('VRM-Kops/'.length); return FICHIERS.includes(f) && z[n].contenu && Buffer.compare(z[n].contenu, fs.readFileSync(path.join(dir, f))) === 0; });
      ok(pareil, 'P · public/VRM-Kops.zip n’est pas vrm-kops-copieur/ — node scripts/zip-extension.cjs');
    }
  }
  // ── R · rien ne part, rien ne bouge
  const code = {}; for (const f of FICHIERS.filter((x) => /\.(js|html)$/.test(x))) code[f] = sansCommentaires(fs.readFileSync(path.join(dir, f), 'utf8'));
  const tout = Object.values(code).join('\n') + '\n' + JSON.stringify(m);
  for (const h of ['supabase', 'vrm.center', 'vinted', 'leboncoin', 'ebay', 'vestiaire', 'anthropic']) ok(!new RegExp(h, 'i').test(tout), 'R · la petite nomme « ' + h + ' »');
  ok(!/https?:\/\/(?!(?:\*\.)?kops\.gg\/)[a-z0-9*]/i.test(tout), 'R · une adresse hors kops.gg dans la petite');
  for (const f of ['fond.js', 'relais.js', 'fenetre.js']) ok(!/\bfetch\s*\(|XMLHttpRequest|new\s+WebSocket|EventSource|sendBeacon/.test(code[f]), 'R · ' + f + ' fait une requête');
  // page.js : le crochet passe la requête de la PAGE (les originaux), jamais une à lui.
  ok(!/\bfetch\s*\(\s*['"`]|\.open\s*\(\s*['"`][A-Z]+['"`]\s*,|new\s+\w*WebSocket\s*\(\s*['"`]|new\s+\w*EventSource\s*\(\s*['"`]|sendBeacon/.test(code['page.js']), 'R · page.js lance une requête à elle');
  // (le seul clic permis : le lien de téléchargement de « Tout copier », dans la fenêtre de l'extension)
  ok(!/\.click\s*\(|dispatchEvent\s*\(|location\.(?:href\s*=|assign|replace|reload)|window\.open\s*\(|chrome\.tabs\.(?:create|update|reload)|executeScript|chrome\.scripting|\.submit\s*\(/.test(Object.values(code).join('\n').replace(/a\.download = `VRM-Kops-copie-\$\{aujourdhui\(\)\}\.json`;\s*document\.body\.appendChild\(a\); a\.click\(\); a\.remove\(\);/, '')), 'R · la petite clique, navigue, ouvre un onglet ou injecte un script');
  ok(/\[retiré\]/.test(code['page.js'] || '') && /eyJ/.test(code['page.js'] || '') && /bearer/i.test(code['page.js'] || ''), 'R · page.js ne retire pas les jetons (JWT, Bearer) des corps copiés');
  // ── F · le fond, exécuté
  let F = null; try { F = await faireFondCopieur(dir); } catch (e) { ko.push('F · le fond ne se charge pas : ' + (e && e.message)); }
  if (F) {
    const el = (kind, url, body) => ({ kopsCopie: 1, page: PAGE, frame: 'haut', at: '2026-12-08T07:18:00.000Z', element: { kind, url, method: 'GET', status: 200, body } });
    const resume = () => F.envoyer({ kopsFenetre: 'resume' }, FENETRE);
    await F.envoyer({ kopsCopie: 1, page: PAGE, frame: 'haut', at: '2026-12-08T07:17:59.000Z', pageVue: { url: PAGE, titre: 'Kops', iframes: [] } }, ONGLET);
    await F.envoyer(el('fetch', 'https://api.kops.gg/v1/purchases?tab=in_delivery', ACHATS), ONGLET);
    await F.envoyer(el('fetch', 'https://api.kops.gg/v1/purchases?tab=in_delivery', ACHATS), ONGLET);   // la même réponse : une fois
    await F.envoyer(el('ws', 'wss://kops.gg/ws', '42["x",{"a":1}]'), ONGLET);
    await F.envoyer(el('instantane', PAGE + '#instantane', JSON.stringify({ titre: 'Kops', texte: 'Achats', html: '<main>Achats</main>' })), ONGLET);
    await F.envoyer({ kopsCopie: 1, page: PAGE, frame: 'haut', at: '2026-12-08T07:18:01.000Z', vue: { kind: 'fetch', url: 'https://kops.gg/_next/static/x.js', raison: 'pas-du-texte' } }, ONGLET);
    const r = await resume();
    ok(r && r.n === 3 && r.reponses === 1 && r.ws === 1 && r.instantanes === 1 && r.pages === 1 && r.total > 0 && r.depuisCopie === 3 && r.derniereUrl === PAGE && r.vues === 5,
      'F · les compteurs (une réponse identique UNE fois ; pages, réponses, WebSocket, taille, nouveaux depuis la copie, vues) : ' + JSON.stringify(r));
    ok(F.store.k_etat && F.store.k_etat.nonCopiees && F.store.k_etat.nonCopiees['pas-du-texte'] === 1, 'F · ce qui est vu sans être copié n’est pas compté');
    const refus = await F.envoyer({ kopsFenetre: 'copie' }, ONGLET);
    const refusVider = await F.envoyer({ kopsFenetre: 'vider' }, ONGLET);
    const refusResume = await F.envoyer({ kopsFenetre: 'resume' }, ONGLET);
    ok(refus == null && refusVider == null && refusResume == null && (await resume()).n === 3, 'F · une PAGE obtient la copie, le résumé ou la vide');
    const c = await F.envoyer({ kopsFenetre: 'copie' }, FENETRE);
    ok(c && c.format === 'vrm-kops-copie' && c.version === 2 && Array.isArray(c.elements) && c.elements.length === 3 && c.compteurs && c.compteurs.reponses === 1 && c.compteurs.messagesWebSocket === 1 && c.compteurs.pages === 1 && c.compteurs.octets > 0 && Array.isArray(c.pagesVues) && c.reponsesVues && c.reponsesVues.total === 5,
      'F · la copie n’a pas son format (format, version, compteurs, elements, pagesVues, reponsesVues) : ' + JSON.stringify(c && { ...c, elements: (c.elements || []).length }));
    ok(c && Array.isArray(c.elements) && c.elements.every((x) => x.url && x.at && x.page === PAGE && typeof x.body === 'string'), 'F · un élément sans adresse, heure, page ou corps');
    ok((await resume()).depuisCopie === 0, 'F · « nouveaux depuis la dernière copie » ne repart pas de zéro après « Tout copier »');
    await F.envoyer(el('fetch', 'https://kops.gg/api/neuf', '{"n":1}'), ONGLET);
    ok((await resume()).depuisCopie === 1, 'F · un élément neuf après la copie n’est pas compté « nouveau »');
    const v = await F.envoyer({ kopsFenetre: 'vider' }, FENETRE);
    ok(v && v.ok && !Object.keys(F.store).some((k) => k === 'k_etat' || k === 'k_index' || k.startsWith('e_')), 'F · « Vider » laisse des éléments');
    ok(!F.reseau.length, 'F · le fond fait une requête : ' + JSON.stringify(F.reseau));
  }
  // La borne de taille : les plus ANCIENS partent, le plus récent reste.
  let G = null; try { G = await faireFondCopieur(dir, { max: 1500 }); } catch (e) { ko.push('F · le fond (borne) ne se charge pas : ' + (e && e.message)); }
  if (G) {
    for (let i = 1; i <= 6; i++) await G.envoyer({ kopsCopie: 1, page: PAGE, frame: 'haut', at: `2026-12-08T07:2${i}:00.000Z`, element: { kind: 'fetch', url: 'https://kops.gg/api/n' + i, method: 'GET', status: 200, body: JSON.stringify({ i, x: 'y'.repeat(300) }) } }, ONGLET);
    const r = await G.envoyer({ kopsFenetre: 'resume' }, FENETRE);
    const c = await G.envoyer({ kopsFenetre: 'copie' }, FENETRE);
    const urls = c && Array.isArray(c.elements) ? c.elements.map((e) => e.url) : [];
    ok(r && r.total <= 1500 && r.n >= 1 && r.n < 6 && urls[urls.length - 1] === 'https://kops.gg/api/n6' && !urls.includes('https://kops.gg/api/n1') && Object.keys(G.store).filter((k) => k.startsWith('e_')).length === r.n && c.compteurs.retiresParLaBorne === 6 - r.n,
      'F · la borne de taille ne garde pas le PLUS RÉCENT (ou laisse des éléments retirés en stockage) : ' + JSON.stringify({ r, urls }));
  }
  return ko;
}

const MUTATIONS = [
  ['un hôte Vinted', 'vrm-kops-copieur/manifest.json', '"host_permissions": ["https://kops.gg/*", "https://*.kops.gg/*"]', '"host_permissions": ["https://kops.gg/*", "https://*.kops.gg/*", "https://www.vinted.fr/*"]'],
  ['un droit d’onglets', 'vrm-kops-copieur/manifest.json', '"permissions": ["storage", "unlimitedStorage"]', '"permissions": ["storage", "unlimitedStorage", "tabs"]'],
  ['les cadres oubliés', 'vrm-kops-copieur/manifest.json', '"js": ["page.js"], "world": "MAIN", "run_at": "document_start", "all_frames": true', '"js": ["page.js"], "world": "MAIN", "run_at": "document_start", "all_frames": false'],
  ['la même réponse deux fois', 'vrm-kops-copieur/fond.js', '    if (!index.some((x) => x[0] === h)) {', '    if (true) {'],
  ['la copie donnée à une page', 'vrm-kops-copieur/fond.js', '  if (!deLExtension) return false;', ''],
  ['la borne garde le plus ancien', 'vrm-kops-copieur/fond.js', "const [h0, t0] = index.shift();", "const [h0, t0] = index.pop();"],
  ['« nouveaux depuis la copie » jamais remis à zéro', 'vrm-kops-copieur/fond.js', "  etat.depuisCopie = 0; etat.copieLe = sortie.copieLe;", "  etat.copieLe = sortie.copieLe;"],
  ['les vues non copiées oubliées', 'vrm-kops-copieur/fond.js', "  if (m.vue) plus(etat.nonCopiees, String(m.vue.raison || '?'));", ''],
  ['le fond appelle VRM', 'vrm-kops-copieur/fond.js', 'async function vider() {', "async function vider() { try { fetch('https://vrm.center/api/sante'); } catch (_) {}"],
  ['la fenêtre ouvre Kops', 'vrm-kops-copieur/fenetre.js', 'rafraichir();\nsetInterval', "try { chrome.tabs.create({ url: 'https://kops.gg/purchases' }); } catch (_) {}\nrafraichir();\nsetInterval"],
];

(async () => {
  const ko = await juger(RACINE);
  if (ko.length) { console.log('✗ audit-paquet-kops'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-paquet-kops : la petite « VRM Kops » est un copieur — liste blanche, kops.gg seul, aucune connexion, aucune requête, aucun clic ni onglet ; un élément rangé une fois, la copie a son format, une page ne l’obtient pas ; compteurs (pages, réponses, WebSocket, taille, nouveaux depuis la copie), borne de taille qui garde le plus récent ; le zip = le dossier');
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0, faites = 0;
  for (const [nom, f, a, b] of MUTATIONS) {
    if (process.env.MUTATION && !nom.includes(process.env.MUTATION)) continue;
    faites++;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-copieur-mut-'));
    try {
      fs.cpSync(path.join(RACINE, 'vrm-kops-copieur'), path.join(tmp, 'vrm-kops-copieur'), { recursive: true });
      const cible = path.join(tmp, f);
      const s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(a)) { console.log('  ? mutation « ' + nom + ' » : ancre introuvable'); continue; }
      fs.writeFileSync(cible, s.replace(a, b));
      let k; try { k = await juger(tmp, { zip: false }); } catch (e) { k = ['exception : ' + e.message]; }
      if (k.length) { rouges++; console.log('  ✓ mutation « ' + nom + ' » ⇒ rouge (' + k[0].slice(0, 110) + ')'); }
      else console.log('  ✗ mutation « ' + nom + ' » ⇒ VERT (l’audit ne la voit pas)');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rouges === faites ? `✓ ${rouges}/${faites} mutations rouges` : `✗ ${rouges}/${faites} mutations rouges`);
  if (rouges !== faites) process.exit(1);
})().catch((e) => { console.log('✗ audit-paquet-kops : ' + (e && e.stack || e)); process.exit(1); });
