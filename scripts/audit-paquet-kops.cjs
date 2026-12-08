#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT DE LA PETITE « VRM Kops » — LE COPIEUR (8 déc.)   —   node scripts/audit-paquet-kops.cjs [--mutations]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (8 déc.) : « juste pour pouvoir voir si ça arrivait à capter… pas besoin de faire les identifiants de connexion
// etc. C'est juste pour copier, un peu comme avec Vintex, tout copier et pouvoir l'insérer dans la grande après. »
// (Remplace l'audit de la petite du 7 déc., qui lisait Kops avec une session VRM et un tour entre les deux extensions.)
//   P  le paquet : LISTE BLANCHE exacte de fichiers (vrm-kops-copieur/ + lecture.js recopiée) ; manifeste MV3 : nom,
//      version au-dessus de 5.578.0.1, droits `storage` + `unlimitedStorage` SEULS, hôtes kops.gg SEULS, aucun droit
//      facultatif, scripts de contenu sur kops.gg seulement (cadres compris) ; public/VRM-Kops.zip = ce paquet, en UN
//      dossier `VRM-Kops/` ; la lecture des achats est la recopie de tiers-forme.js (scripts/recopie-lecture-kops.cjs).
//   R  rien ne part : aucun hôte VRM, Supabase, Vinted, Leboncoin, eBay, Vestiaire ; aucune requête À ELLE (le crochet
//      ne fait que passer la requête de la PAGE) ; aucune navigation, aucun clic, aucun onglet ouvert, aucun script injecté.
//   F  le fond s'exécute (VM) : une réponse rangée UNE fois (adresse + corps), les yeux comptent ce qui est vu (même non
//      copié), un achat Vinted reconnu par la lecture de VRM, la copie a son format ; « Tout copier » / « Vider » refusés
//      à une page (seule la fenêtre de l'extension les obtient).
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const crypto = require('crypto');

const RACINE = path.join(__dirname, '..');
const FICHIERS = ['manifest.json', 'page.js', 'relais.js', 'fond.js', 'fenetre.html', 'fenetre.js', 'lecture.js', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-128.png'];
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
async function faireFondCopieur(dir) {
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
  vm.runInContext(fs.readFileSync(path.join(dir, 'fond.js'), 'utf8'), ctx, { filename: 'fond.js' });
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
  // La lecture des achats = la recopie de tiers-forme.js (jamais retouchée à la main).
  let fab = null;
  try { const r = path.join(racine, 'scripts', 'recopie-lecture-kops.cjs'); delete require.cache[require.resolve(r)]; fab = require(r).fabriquer(fs.readFileSync(path.join(racine, 'vinted-sync-extension', 'tiers-forme.js'), 'utf8')); } catch (e) { ko.push('P · recopie de la lecture impossible : ' + e.message); }
  if (fab) {
    ok(fs.readFileSync(path.join(dir, 'lecture.js'), 'utf8') === fab.petite, 'P · vrm-kops-copieur/lecture.js n’est plus la recopie de tiers-forme.js — node scripts/recopie-lecture-kops.cjs');
    ok(fs.existsSync(path.join(racine, 'src', 'kopsLecture.js')) && fs.readFileSync(path.join(racine, 'src', 'kopsLecture.js'), 'utf8') === fab.app, 'P · src/kopsLecture.js n’est plus la recopie de tiers-forme.js — node scripts/recopie-lecture-kops.cjs');
  }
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
  const code = {}; for (const f of FICHIERS.filter((x) => /\.(js|html)$/.test(x) && x !== 'lecture.js')) code[f] = sansCommentaires(fs.readFileSync(path.join(dir, f), 'utf8'));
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
    const el = (url, body) => ({ kopsCopie: 1, page: PAGE, frame: 'haut', at: '2026-12-08T07:18:00.000Z', element: { kind: 'fetch', url, method: 'GET', status: 200, body } });
    await F.envoyer({ kopsCopie: 1, page: PAGE, frame: 'haut', at: '2026-12-08T07:17:59.000Z', pageVue: { url: PAGE, titre: 'Kops', iframes: [] } }, ONGLET);
    await F.envoyer(el('https://api.kops.gg/v1/purchases?tab=in_delivery', ACHATS), ONGLET);
    await F.envoyer(el('https://api.kops.gg/v1/purchases?tab=in_delivery', ACHATS), ONGLET);   // la même réponse : une fois
    await F.envoyer(el('https://kops.gg/api/me', '{"theme":"dark"}'), ONGLET);
    await F.envoyer({ kopsCopie: 1, page: PAGE, frame: 'haut', at: '2026-12-08T07:18:01.000Z', vue: { kind: 'fetch', url: 'https://kops.gg/_next/static/x.js', raison: 'pas-du-texte' } }, ONGLET);
    const e = F.store.k_etat || {};
    ok(e.n === 2, 'F · une réponse identique rangée deux fois (ou rien rangé) : n=' + e.n);
    ok(e.vues === 4 && e.nonCopiees && e.nonCopiees['pas-du-texte'] === 1, 'F · les yeux ne comptent pas ce qui est vu (même non copié) : ' + JSON.stringify([e.vues, e.nonCopiees]));
    ok(Array.isArray(e.achats) && e.achats.length === 1, 'F · l’achat Vinted (n° de transaction) n’est pas reconnu par la lecture de VRM : ' + JSON.stringify(e.achats));
    ok(e.derniereUrl === PAGE && Array.isArray(e.pages) && e.pages.length === 1, 'F · dernière adresse / pages vues');
    const refus = await F.envoyer({ kopsFenetre: 'copie' }, ONGLET);
    const refusVider = await F.envoyer({ kopsFenetre: 'vider' }, ONGLET);
    ok(refus == null && refusVider == null && F.store.k_etat && F.store.k_etat.n === 2, 'F · une PAGE obtient la copie ou la vide');
    const c = await F.envoyer({ kopsFenetre: 'copie' }, FENETRE);
    ok(c && c.format === 'vrm-kops-copie' && c.version === 1 && Array.isArray(c.elements) && c.elements.length === 2 && c.achatsReconnus === 1 && Array.isArray(c.pagesVues) && c.pagesVues.length === 1 && c.reponsesVues && c.reponsesVues.total === 4,
      'F · la copie n’a pas son format (format, elements, pagesVues, reponsesVues, achatsReconnus) : ' + JSON.stringify(c && { ...c, elements: (c.elements || []).length }));
    ok(c && Array.isArray(c.elements) && c.elements.every((x) => x.url && x.at && x.page === PAGE && typeof x.body === 'string'), 'F · un élément sans adresse, heure, page ou corps');
    // « Nouveau » (8 déc.) : par identité ; une page ne marque rien vu ; la fenêtre, oui ; une recapture garde « premier ».
    const ka = F.store.k_achats || {};
    ok(Object.keys(ka).join() === 'tx:7300000091' && ka['tx:7300000091'].premier === '2026-12-08T07:18:00.000Z', 'F · les achats de la fenêtre ne sont pas rangés par identité : ' + JSON.stringify(Object.keys(ka)));
    await F.envoyer({ kopsFenetre: 'vus', cles: ['tx:7300000091'] }, ONGLET);
    ok(!(F.store.k_vus || []).length, 'F · une PAGE marque des achats « vus »');
    await F.envoyer({ kopsFenetre: 'vus', cles: ['tx:7300000091', 'tx:inexistant'] }, FENETRE);
    ok(JSON.stringify(F.store.k_vus) === '["tx:7300000091"]', 'F · la fenêtre ne marque pas « vu » (ou marque une clé inconnue) : ' + JSON.stringify(F.store.k_vus));
    const v = await F.envoyer({ kopsFenetre: 'vider' }, FENETRE);
    ok(v && v.ok && !Object.keys(F.store).some((k) => k === 'k_etat' || k === 'k_index' || k.startsWith('e_')), 'F · « Vider » laisse des éléments');
    ok(!F.reseau.length, 'F · le fond fait une requête : ' + JSON.stringify(F.reseau));
  }
  // ── A · l'app (src/kopsCopie.js) : la copie ⇒ des achats, par la MÊME lecture ; rien d'inventé, l'inconnu noté.
  const kc = path.join(racine, 'src', 'kopsCopie.js');
  if (fs.existsSync(kc) && fs.existsSync(path.join(racine, 'src', 'importAchatsCsv.js'))) {
    let A = null; try { A = await import(require('url').pathToFileURL(kc).href + '?' + Date.now()); } catch (e) { ko.push('A · src/kopsCopie.js ne se charge pas : ' + e.message); }
    if (A) {
      const at = '2026-12-08T07:18:00.000Z';
      const copie = { format: 'vrm-kops-copie', version: 1, pagesVues: [{ url: PAGE }], elements: [
        { kind: 'fetch', url: 'https://api.kops.gg/v1/purchases?tab=in_delivery', page: PAGE, at, body: ACHATS },
        { kind: 'ws', url: 'wss://kops.gg/ws', page: PAGE, at: '2026-12-08T07:19:00.000Z', body: '42' + JSON.stringify(['purchase:update', { purchase: { transaction_id: '7300000092', item_id: '6300000092', title: 'Paire banc 2', price: { amount: '10.00', currency_code: 'EUR' } } }]) },
        { kind: 'fetch', url: 'https://api.kops.gg/v1/orders/x', page: PAGE, at, body: JSON.stringify({ orders: [{ ref: 'sans-identite', title: 'Paire banc', amount: 3 }] }) },
        { kind: 'fetch', url: 'https://kops.gg/api/me', page: PAGE, at, body: '{"theme":"dark"}' },
        { kind: 'document', url: PAGE + '#__NEXT_DATA__', page: PAGE, at, body: '<html>pas du json</html>' },
      ] };
      const r = A.achatsDeCopieKops(copie);
      const txs = r.recs.map((x) => x.tx).sort();
      ok(JSON.stringify(txs) === '["7300000091","7300000092"]' && r.recs.every((x) => x.via === 'kops' && x.etatLuLe), 'A · la copie ne donne pas exactement les 2 achats à identité (via Kops, heure de lecture) : ' + JSON.stringify(r.recs.map((x) => [x.tx, x.via, x.etatLuLe])));
      ok(r.formesInconnues.length === 1 && /orders/.test(r.formesInconnues[0]), 'A · la réponse d’achats sans identité n’est pas NOTÉE (ou une réponse sans achat l’est) : ' + JSON.stringify(r.formesInconnues));
      ok(A.lireCopieKops('{"format":"autre","elements":[]}') === null && A.lireCopieKops('pas du json') === null && A.lireCopieKops(JSON.stringify(copie)) != null, 'A · lireCopieKops accepte autre chose qu’une copie VRM Kops');
    }
  }
  return ko;
}

const MUTATIONS = [
  ['un hôte Vinted', 'vrm-kops-copieur/manifest.json', '"host_permissions": ["https://kops.gg/*", "https://*.kops.gg/*"]', '"host_permissions": ["https://kops.gg/*", "https://*.kops.gg/*", "https://www.vinted.fr/*"]'],
  ['un droit d’onglets', 'vrm-kops-copieur/manifest.json', '"permissions": ["storage", "unlimitedStorage"]', '"permissions": ["storage", "unlimitedStorage", "tabs"]'],
  ['les cadres oubliés', 'vrm-kops-copieur/manifest.json', '"js": ["page.js"], "world": "MAIN", "run_at": "document_start", "all_frames": true', '"js": ["page.js"], "world": "MAIN", "run_at": "document_start", "all_frames": false'],
  ['la même réponse deux fois', 'vrm-kops-copieur/fond.js', '    if (!index.includes(h)) {', '    if (true) {'],
  ['la copie donnée à une page', 'vrm-kops-copieur/fond.js', '  if (!deLExtension) return false;', ''],
  ['nouveau par titre', 'vrm-kops-copieur/fond.js', "          const avant = achats[a.cle];\n          achats[a.cle] = {", "          const avant = achats[a.titre];\n          achats[a.titre || a.cle] = {"],
  ['les vues non copiées oubliées', 'vrm-kops-copieur/fond.js', "  if (m.vue) plus(etat.nonCopiees, String(m.vue.raison || '?'));", ''],
  ['le fond appelle VRM', 'vrm-kops-copieur/fond.js', 'async function vider() {', "async function vider() { try { fetch('https://vrm.center/api/sante'); } catch (_) {}"],
  ['la fenêtre ouvre Kops', 'vrm-kops-copieur/fenetre.js', 'rafraichir();\nsetInterval', "try { chrome.tabs.create({ url: 'https://kops.gg/purchases' }); } catch (_) {}\nrafraichir();\nsetInterval"],
  ['app : l’inconnu pas noté', 'src/kopsCopie.js', "inconnues.size < 50) inconnues.add(chemin);", "inconnues.size < 0) inconnues.add(chemin);"],
  ['app : une réponse sans identité devient un achat', 'src/kopsCopie.js', "const lus = (r.recs || []).map((x) => recCapte({ ...x, etatLuLe: e.at }, 'kops')).filter(Boolean);", "const lus = [...(r.recs || []).map((x) => recCapte({ ...x, etatLuLe: e.at }, 'kops')).filter(Boolean), ...(Array.isArray(d.orders) ? d.orders.map((o) => ({ cle: 'ref:' + o.ref, tx: o.ref, via: 'kops', etatLuLe: e.at })) : [])];"],
  ['la lecture des achats retouchée à la main', 'vrm-kops-copieur/lecture.js', 'function', 'function /* retouche */'],
];

(async () => {
  const ko = await juger(RACINE);
  if (ko.length) { console.log('✗ audit-paquet-kops'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-paquet-kops : la petite « VRM Kops » est un copieur — liste blanche, kops.gg seul, aucune connexion, aucune requête, aucun clic ni onglet ; une réponse rangée une fois, les yeux comptent ce qui est vu, la copie a son format, une page ne l’obtient pas ; lecture = recopie de tiers-forme.js ; le zip = le dossier');
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0, faites = 0;
  for (const [nom, f, a, b] of MUTATIONS) {
    if (process.env.MUTATION && !nom.includes(process.env.MUTATION)) continue;
    faites++;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-copieur-mut-'));
    try {
      fs.cpSync(path.join(RACINE, 'vrm-kops-copieur'), path.join(tmp, 'vrm-kops-copieur'), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'vinted-sync-extension')); fs.copyFileSync(path.join(RACINE, 'vinted-sync-extension', 'tiers-forme.js'), path.join(tmp, 'vinted-sync-extension', 'tiers-forme.js'));
      fs.mkdirSync(path.join(tmp, 'scripts')); fs.copyFileSync(path.join(RACINE, 'scripts', 'recopie-lecture-kops.cjs'), path.join(tmp, 'scripts', 'recopie-lecture-kops.cjs'));
      fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
      fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
      fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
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
