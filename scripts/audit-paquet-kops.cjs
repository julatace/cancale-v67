#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT DE LA PETITE (« VRM Kops ») ET DU TOUR ENTRE LES DEUX   —   node scripts/audit-paquet-kops.cjs [--mutations]
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « fait une intermediaire » ; « juste comme ca si la petite marche pas grande on perd pas de temps ».
//   P  le paquet : la LISTE BLANCHE de fichiers exacte ; manifeste MV3 valide (nom, version de la source + « .1 »), droit
//      OBLIGATOIRE sur l'outil, AUCUN hôte Vinted / Leboncoin / eBay / Vestiaire, aucun droit facultatif, aucun script de
//      contenu fixe ; chaque fichier appelé (fenêtre, scripts enregistrés) est dans le paquet ; ce que l'on copie est
//      la source octet pour octet ; public/VRM-Kops.zip = ce paquet, en UN dossier `VRM-Kops/`.
//   V  aucune écriture Vinted : le fond de la petite ne nomme aucun site vendeur, aucune fonction d'écriture de la grande,
//      aucun `executeScript` ; il ne laisse AUCUN identifiant non déclaré (il se charge et tourne).
//   C  il se charge (le vrai fond fabriqué, exécuté) : scripts posés à l'installation sur l'outil seulement ; une capture
//      de l'outil est rangée dans la même ligne que la grande (`lecteur: 'petite'`) — et RIEN sans le droit sur l'outil.
//   T  le tour (grande et petite, même base) : les deux actives ⇒ UNE seule lit (la petite) ; on coupe la petite ⇒ la
//      grande reprend seule (secours dit) ; la petite revient ⇒ elle reprend la main ; on coupe la grande (la petite
//      revenue d'une déconnexion) ⇒ la petite reprend ; éteinte ⇒ le tour est rendu tout de suite ; la lecture en cours
//      reprend AU POINT NOTÉ chez l'autre ; aucun achat perdu ni doublé (la ligne relue avant d'écrire).
//   A  l'app : qui lit (la règle `lecteurKops`), l'écran le dit (grande, petite, secours, personne).
// `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE.
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { faireFond } = require('./_fond-vm.cjs');

const RACINE = path.join(__dirname, '..');
const OWNER = '00000000-0000-4000-8000-00000000b4c0';
const LIGNE = `harvest_${OWNER}_achats_tiers_t3`;
const SESSION = () => ({ vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'r', user_id: OWNER, email: 'vrm@banc.invalid', expires_at: Date.now() + 864e5 } });
const KOPS_TAB = { id: 41, url: 'https://kops.gg/purchases', status: 'complete' };
const SENDER = { id: 'x', tab: KOPS_TAB, frameId: 0, url: KOPS_TAB.url };
const achat = (n) => ({ cle: 'tx:9100000' + (300 + n), tx: '9100000' + (300 + n), items: ['8100000' + (300 + n)], devise: 'EUR', nb: 1, prixC: 1500 + Number(n) });
const capture = (n) => ({ from: 'vrm-tiers', action: 'achats', achats: [achat(n)], complements: [], comptes: [], ecartes: {}, inconnue: '' });
const pause = (ms = 15) => new Promise((r) => setTimeout(r, ms));

function equiper(F, onglets) {
  const x = { notifs: [], fermes: [] };
  F.ctx.chrome.notifications = { create: (id, o, cb) => { x.notifs.push(id); if (cb) cb(id); }, clear() {}, onClicked: { addListener() {} } };
  const al = {};
  F.ctx.chrome.alarms = { create: (n, o) => { al[n] = o; }, get: async (n) => (al[n] ? { name: n } : null), clear: async (n) => { delete al[n]; return true; }, onAlarm: { addListener() {} } };
  x.alarmes = al;
  const get0 = F.ctx.chrome.tabs.get;
  F.ctx.chrome.tabs.get = async (id) => { if (x.fermes.includes(id)) throw new Error('No tab with id: ' + id); return get0(id); };
  F.ctx.chrome.tabs.remove = async (id) => { x.fermes.push(id); };
  F.ctx.chrome.tabs.query = async (q) => (q && q.url ? onglets.filter((t) => /kops\.gg/.test(t.url) && !x.fermes.includes(t.id)) : onglets);
  const enr = [];
  F.ctx.chrome.scripting.registerContentScripts = async (l) => { enr.push(...JSON.parse(JSON.stringify(l))); };
  F.ctx.chrome.scripting.getRegisteredContentScripts = async () => enr;
  F.ctx.chrome.scripting.unregisterContentScripts = async () => { enr.length = 0; };
  x.enr = enr;
  return x;
}

const lireZip = (buf) => {
  const out = {}; let i = 0;
  while ((i = buf.indexOf('PK\x03\x04', i, 'latin1')) >= 0) {
    const meth = buf.readUInt16LE(i + 8), csize = buf.readUInt32LE(i + 18), nlen = buf.readUInt16LE(i + 26), elen = buf.readUInt16LE(i + 28);
    const nom = buf.slice(i + 30, i + 30 + nlen).toString('utf8'); const deb = i + 30 + nlen + elen; const brut = buf.slice(deb, deb + csize);
    let c = null; try { c = meth === 0 ? brut : zlib.inflateRawSync(brut); } catch (_) {}
    out[nom] = c; i = deb + csize;
  }
  return out;
};

async function juger(racine, { zip = true } = {}) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  const ext = path.join(racine, 'vinted-sync-extension');
  for (const k of Object.keys(require.cache)) if (k.startsWith(path.join(racine, 'scripts'))) delete require.cache[k];
  let K;
  try { K = require(path.join(racine, 'scripts', '_paquet-kops.cjs')); } catch (e) { return ['P · scripts/_paquet-kops.cjs absent ou cassé : ' + e.message]; }
  let pk;
  try { pk = K.fabriquerPetite(ext, path.join(racine, 'scripts', 'extension-kops', 'kops-fond.js')); } catch (e) { return ['P · la petite ne se fabrique pas : ' + e.message]; }
  const m0 = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.json'), 'utf8'));

  // ── P : le paquet ─────────────────────────────────────────────────────────
  const noms = Object.keys(pk).sort();
  const BLANCHE = ['background.js', 'icon-128.png', 'icon-16.png', 'icon-32.png', 'icon-48.png', 'logo-vrm-96.png', 'manifest.json', 'paquet-kops.js', 'popup.html', 'popup.js', 'tiers-forme.js', 'tiers-parcours.js', 'tiers-relais.js', 'vrm-ui.js'];
  ok(JSON.stringify(noms) === JSON.stringify(BLANCHE), 'P · les fichiers de la petite ne sont pas la liste blanche : ' + JSON.stringify(noms));
  let m = {}; try { m = JSON.parse(pk['manifest.json'].toString('utf8')); } catch (_) { ko.push('P · manifeste illisible'); }
  ok(m.manifest_version === 3 && typeof m.name === 'string' && /kops/i.test(m.name) && m.name !== m0.name, 'P · manifeste : MV3 et son propre nom : ' + JSON.stringify([m.manifest_version, m.name]));
  ok(/^\d+(\.\d+){0,3}$/.test(String(m.version)) && m.version === m0.version + '.1' && m.version !== m0.version, 'P · version : celle de la source + « .1 » (un contenu, un numéro) : ' + JSON.stringify([m.version, m0.version]));
  const hotes = m.host_permissions || [];
  ok(hotes.includes('https://kops.gg/*') && hotes.includes('https://*.kops.gg/*'), 'P · le droit sur l’outil n’est pas OBLIGATOIRE : ' + JSON.stringify(hotes));
  ok(!hotes.some((h) => /vinted|leboncoin|ebay|vestiaire|amazonaws|mondialrelay|chronopost/i.test(h)), 'P · un hôte de site vendeur dans la petite : ' + JSON.stringify(hotes));
  ok(!m.optional_host_permissions && !m.content_scripts && !m.externally_connectable && !m.web_accessible_resources, 'P · droit facultatif, script fixe, canal externe ou ressource exposée dans la petite');
  ok((m.permissions || []).every((p) => ['storage', 'alarms', 'scripting', 'tabs', 'notifications'].includes(p)), 'P · un droit de trop : ' + JSON.stringify(m.permissions));
  ok(m.background && m.background.service_worker === 'background.js' && m.action && m.action.default_popup === 'popup.html', 'P · fond ou fenêtre absents du manifeste');
  const html = pk['popup.html'] ? pk['popup.html'].toString('utf8') : '';
  const appeles = [...html.matchAll(/<script src="([^"]+)"/g)].map((x) => x[1]);
  ok(appeles[0] === 'paquet-kops.js' && appeles.every((f) => pk[f]) && !appeles.includes('parcours-popup.js'), 'P · la fenêtre appelle un fichier absent (ou le diagnostic Vinted) : ' + JSON.stringify(appeles));
  for (const f of ['tiers-forme.js', 'tiers-relais.js', 'tiers-parcours.js', 'vrm-ui.js', 'popup.js']) ok(pk[f] && pk[f].equals(fs.readFileSync(path.join(ext, f))), 'P · ' + f + ' n’est pas la source octet pour octet');
  if (zip) {
    const z = path.join(racine, 'public', 'VRM-Kops.zip');
    if (!fs.existsSync(z)) ko.push('P · public/VRM-Kops.zip absent');
    else {
      const Z = lireZip(fs.readFileSync(z));
      const dossiers = new Set(Object.keys(Z).map((n) => n.split('/')[0]));
      ok(dossiers.size === 1 && dossiers.has('VRM-Kops'), 'P · le zip ne se dézippe pas en UN dossier VRM-Kops : ' + JSON.stringify([...dossiers]));
      const dedans = Object.keys(Z).filter((n) => !n.endsWith('/')).map((n) => n.replace(/^VRM-Kops\//, '')).sort();
      ok(JSON.stringify(dedans) === JSON.stringify(noms) && dedans.every((n) => Z['VRM-Kops/' + n] && Z['VRM-Kops/' + n].equals(pk[n])), 'P · public/VRM-Kops.zip n’est pas le paquet fabriqué depuis la source (node scripts/zip-extension.cjs)');
    }
  }

  // ── V : aucune écriture Vinted ; tout identifiant déclaré ─────────────────
  const bg = pk['background.js'] ? pk['background.js'].toString('utf8') : '';
  const sansCommentaires = bg.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  ok(!/vinted\.(?:fr|com|it|de|net)|leboncoin\.fr|ebay\.(?:fr|com)|vestiairecollective|amazonaws/i.test(sansCommentaires), 'V · le fond de la petite nomme un site vendeur');
  ok(!/\b(?:requeteVinted|avecVinted|executeScript|supprimerVinted\w*|publierFiche\w*|envoyerFavori\w*|accepterOffre\w*)\b/.test(sansCommentaires), 'V · une fonction d’écriture de la grande dans la petite');
  ok(/globalThis\.VRM_KOPS_SEUL = true;/.test(bg.slice(0, 400)), 'V · le fond ne se sait pas « petite »');
  try {
    const acorn = require(require.resolve('acorn', { paths: [path.join(racine, 'scripts'), RACINE] }));
    const ast = acorn.parse(bg, { ecmaVersion: 'latest' });
    const decl = new Set(), refs = new Set();
    const pat = (p) => { if (!p) return; if (p.type === 'Identifier') decl.add(p.name); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => pat(q.value || q.argument)); else if (p.type === 'ArrayPattern') p.elements.forEach(pat); else if (p.type === 'AssignmentPattern') pat(p.left); else if (p.type === 'RestElement') pat(p.argument); };
    (function w(n, par, k) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'VariableDeclarator') pat(n.id);
      if (/Function/.test(n.type)) { if (n.id) decl.add(n.id.name); n.params.forEach(pat); }
      if (n.type === 'CatchClause') pat(n.param);
      if (n.type === 'ClassDeclaration' && n.id) decl.add(n.id.name);
      if (n.type === 'Identifier' && !(par && par.type === 'MemberExpression' && k === 'property' && !par.computed) && !(par && par.type === 'Property' && k === 'key' && !par.computed)) refs.add(n.name);
      for (const kk of Object.keys(n)) { const v = n[kk]; if (Array.isArray(v)) v.forEach((x) => w(x, n, kk)); else if (v && typeof v.type === 'string') w(v, n, kk); }
    })(ast);
    const G = new Set([...Object.getOwnPropertyNames(globalThis), 'chrome', 'self', 'crypto', 'fetch', 'AbortSignal', 'AbortController', 'Headers', 'Request', 'Response', 'URL', 'URLSearchParams', 'atob', 'btoa', 'navigator', 'undefined', 'arguments', 'Blob', 'FileReader', 'structuredClone', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask', 'console', 'performance', 'TextEncoder', 'TextDecoder', 'indexedDB', 'registration', 'clients', 'importScripts', 'location', 'caches']);
    const libres = [...refs].filter((r) => !decl.has(r) && !G.has(r));
    ok(!libres.length, 'V · le fond de la petite appelle ce qu’il n’a pas (ReferenceError à l’exécution) : ' + libres.slice(0, 12).join(', '));
  } catch (e) { ko.push('V · fond illisible : ' + e.message); }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-petite-'));
  const bgPetite = path.join(tmp, 'background.js');
  fs.writeFileSync(bgPetite, bg);
  try {
    const lignes = {};
    const accorde = (o) => hotes.includes(o);
    const petite = async (store = SESSION()) => {
      const onglets = [{ ...KOPS_TAB }];
      const F = faireFond({ src: bgPetite, permis: accorde, store, onglets, lignes });
      F.x = equiper(F, onglets);
      F.ctx.noterDiag = async () => {};
      return F;
    };
    const grande = async (store = SESSION()) => {
      const onglets = [{ ...KOPS_TAB }];
      const F = faireFond({ src: path.join(ext, 'background.js'), permis: () => true, permisAccorde: true, store, onglets, lignes });
      F.x = equiper(F, onglets);
      const r = await F.envoyer({ from: 'vrm-tiers-page', action: 'activer' }, { id: 'x', url: 'chrome-extension://x/tiers.html', tab: { id: 3, url: 'chrome-extension://x/tiers.html' } });
      F.allume = !!(r && r.ok);
      return F;
    };
    const bat = (F) => F.ctx.tiersBattement();
    const tour = () => (lignes.kops_lecteur && lignes.kops_lecteur.tenant) || {};
    const couper = () => { if (lignes.kops_lecteur && lignes.kops_lecteur.tenant) lignes.kops_lecteur.tenant.bat = Date.now() - 5 * 60 * 1000; };
    const oublierCache = (F) => { delete F.store.vrmTiersTour; };
    const achatsRanges = () => Object.keys(((lignes[LIGNE] || {}).achats) || {}).sort();

    // ── C : il se charge, il lit, il range ; rien sans le droit ──────────────
    const P1 = await petite();
    await P1.ctx.tiersAccorder();
    const ids = P1.x.enr.map((s) => s.id).sort();
    ok(JSON.stringify(ids) === JSON.stringify(['vrm-tiers-forme', 'vrm-tiers-parcours', 'vrm-tiers-relais']), 'C · la petite ne pose pas ses scripts à l’installation : ' + JSON.stringify(ids));
    ok(P1.x.enr.every((s) => (s.js || []).every((f) => pk[f]) && (s.matches || []).every((x) => /kops\.gg/.test(x))), 'C · un script posé hors de l’outil, ou absent du paquet : ' + JSON.stringify(P1.x.enr.map((s) => [s.js, s.matches])));
    ok(P1.x.alarmes['vrm-tiers-battement'] && P1.x.alarmes['vrm-tiers-relecture'], 'C · réveils de la petite pas armés : ' + JSON.stringify(Object.keys(P1.x.alarmes)));
    const b1 = await bat(P1);
    ok(b1 && b1.lis === true && tour().qui === 'petite', 'C · la petite seule ne prend pas le tour : ' + JSON.stringify([b1, tour()]));
    const r1 = await P1.envoyer(capture(1), SENDER);
    ok(r1 && r1.ok && lignes[LIGNE] && lignes[LIGNE].lecteur === 'petite' && achatsRanges().join() === 'tx:9100000301', 'C · la petite ne range pas ce qu’elle lit (ou pas dans la ligne de la grande) : ' + JSON.stringify([r1, lignes[LIGNE] && lignes[LIGNE].lecteur, achatsRanges()]));
    const lignesVides = {};
    const Fsans = faireFond({ src: bgPetite, permis: () => false, store: SESSION(), onglets: [{ ...KOPS_TAB }], lignes: lignesVides });
    equiper(Fsans, []);
    const rs = await Fsans.envoyer(capture(9), SENDER);
    ok(!(lignesVides[LIGNE]) && !(rs && rs.ecrit), 'C · sans le droit sur l’outil, une capture est rangée quand même');

    // ── T : le tour ─────────────────────────────────────────────────────────
    const G1 = await grande();
    ok(G1.allume, 'T · la grande ne s’allume pas');
    await bat(G1); await bat(P1); const g1 = await bat(G1);
    ok(tour().qui === 'petite' && g1.lis === false && g1.autre === 'petite', 'T1 · les deux actives : ce n’est pas la petite seule qui lit : ' + JSON.stringify([tour(), g1]));
    const rg = await G1.envoyer(capture(2), SENDER);
    ok(rg && rg.tais === true && !achatsRanges().includes('tx:9100000302'), 'T1 · les deux actives : la grande range AUSSI ce qu’elle voit : ' + JSON.stringify(rg));
    const ve = await G1.envoyer({ from: 'vrm-tiers-parcours', action: 'tiersParcours', quoi: 'visite' }, SENDER);
    ok(ve && ve.go === false && ve.tais === true, 'T1 · la grande lance sa lecture alors que la petite lit : ' + JSON.stringify(ve));
    // On coupe la petite (plus de battement depuis 5 min) : la grande reprend SEULE, le secours est dit.
    couper(); oublierCache(G1);
    const g2 = await bat(G1);
    ok(g2.lis === true && tour().qui === 'grande' && tour().secours === true && g2.secours === true, 'T2 · on coupe la petite : la grande ne reprend pas (ou sans dire le secours) : ' + JSON.stringify([g2, tour()]));
    const r2 = await G1.envoyer(capture(2), SENDER);
    ok(r2 && r2.ok && achatsRanges().join() === 'tx:9100000301,tx:9100000302' && lignes[LIGNE].lecteur === 'grande', 'T2 · la grande reprend mais ne range pas, ou perd ce que la petite avait rangé : ' + JSON.stringify(achatsRanges()));
    // La petite revient : elle reprend la main ; elle RELIT la ligne avant d'écrire (l'achat rangé par la grande reste).
    oublierCache(P1);
    const p3 = await bat(P1); oublierCache(G1); const g3 = await bat(G1);
    ok(p3.lis === true && g3.lis === false && tour().qui === 'petite', 'T3 · la petite revenue ne reprend pas la main : ' + JSON.stringify([p3, g3, tour()]));
    await P1.envoyer(capture(3), SENDER);
    // La grande croit encore lire (son dernier battement a moins de 90 s) : elle revérifie le tour avant d'écrire.
    G1.store.vrmTiersTour = { lis: true, at: Date.now(), qui: 'grande' };
    const r4 = await G1.envoyer(capture(4), SENDER);
    ok(!achatsRanges().includes('tx:9100000304') && r4 && r4.ecrit !== true, 'T3 · la grande écrit sur un vieux battement alors que la petite a repris : ' + JSON.stringify([r4, achatsRanges()]));
    ok(achatsRanges().join() === 'tx:9100000301,tx:9100000302,tx:9100000303', 'T3 · un achat perdu au changement de lecteur (la ligne pas relue) : ' + JSON.stringify(achatsRanges()));
    // Éteinte : le tour est rendu tout de suite (bat 0), la grande le prend au battement suivant.
    await P1.envoyer({ from: 'cancale-popup', action: 'tiers', quoi: 'mode', mode: 'eteint' }, { id: 'x', url: 'chrome-extension://x/popup.html' });
    ok(Number(tour().bat) === 0, 'T4 · la petite éteinte garde le tour (l’autre attendrait 4 min) : ' + JSON.stringify(tour()));
    oublierCache(G1); const g4 = await bat(G1);
    ok(g4.lis === true && tour().qui === 'grande', 'T4 · petite éteinte : la grande ne reprend pas : ' + JSON.stringify([g4, tour()]));
    // La grande lit (point noté : étape 1, onglet 3, page 2) ; on la coupe ; la petite (rallumée) reprend AU POINT.
    await P1.envoyer({ from: 'cancale-popup', action: 'tiers', quoi: 'mode', mode: 'auto' }, { id: 'x', url: 'chrome-extension://x/popup.html' });
    const P2 = await petite(); await P2.ctx.tiersAccorder();
    delete P2.store.vrmSession;   // la petite d'un autre Chrome, pas connectée à VRM
    G1.store.vrmTiersParcours = { etat: 'marche', tabId: 77, code: 't3', etapes: ['achats'], etape: 0, onglet: 3, page: 2, ligne: 5, lus: 4, debut: Date.now(), maj: Date.now(), fermer: true, auto: 'relecture' };
    oublierCache(G1); await bat(G1);
    ok(lignes.kops_lecteur.point && lignes.kops_lecteur.point.onglet === 3 && lignes.kops_lecteur.point.page === 2, 'T5 · la grande ne publie pas le point de sa lecture : ' + JSON.stringify(lignes.kops_lecteur.point));
    // Ni l'une ni l'autre ne vole un tour vivant tenu par une petite d'ailleurs pendant que celle-ci (P1) est éteinte ? (P1 rallumée bat aussi :)
    couper();
    P2.store.vrmSession = SESSION().vrmSession;
    const p5 = await bat(P2);
    const pc = P2.store.vrmTiersParcours || {};
    ok(p5.lis === true && tour().qui === 'petite' && tour().inst !== (G1.store.vrmTiersInst || ''), 'T5 · on coupe la grande : la petite ne reprend pas : ' + JSON.stringify([p5, tour()]));
    ok(pc.etat === 'marche' && pc.onglet === 3 && pc.page === 2 && pc.auto === 'secours' && (P2.j.ongletsOptions || []).some((o) => o.active === false && /kops\.gg\/purchases/.test(o.url || '')), 'T5 · la lecture ne reprend pas AU POINT NOTÉ chez celle qui prend le relais : ' + JSON.stringify(pc));
    // Une session morte, ou plus de session : on ne lit pas.
    couper();
    const P3 = await petite({ __sansSession: true });
    const p6 = await bat(P3);
    ok(p6.lis === false, 'T6 · une petite déconnectée de VRM se dit lectrice');
  } catch (e) { ko.push('T · exception : ' + (e && e.stack || e)); }
  finally { fs.rmSync(tmp, { recursive: true, force: true }); }

  // ── A : l'app dit qui lit ─────────────────────────────────────────────────
  try {
    const kc = await import(path.join(racine, 'src', 'kopsCapte.js') + '?t=' + Date.now());
    const t = Date.now();
    const a = (r) => kc.lecteurKops(r, t);
    ok(a(null) === null && a({}).qui === '' && a({}).lit === false, 'A · pas su ou aucune ligne : mal dit');
    ok(a({ qui: 'petite', bat: String(t - 60000) }).lit === true && a({ qui: 'petite', bat: String(t - 5 * 60000) }).lit === false, 'A · un tour sans battement depuis 4 min se dit encore « lit »');
    ok(a({ qui: 'grande', bat: String(t), secours: 'true' }).secours === true && a({ qui: 'petite', bat: String(t), secours: 'true' }).secours === false, 'A · le secours mal dit');
    const jsx = fs.readFileSync(path.join(racine, 'src', 'kops', 'KopsResume.jsx'), 'utf8');
    ok(/data-kops-lecteur/.test(jsx) && /kops\.lecteur\.secours/.test(jsx) && /kops\.lecteur\.personne/.test(jsx), 'A · l’écran ne dit pas qui lit ni le secours');
    const app = fs.readFileSync(path.join(racine, 'src', 'App.jsx'), 'utf8');
    ok(/id=eq\.kops_lecteur&select=qui:data->tenant->>qui/.test(app) && !/kops_lecteur&select=data[,&]/.test(app), 'A · l’app ne lit pas le tour (ou le lit en entier)');
  } catch (e) { ko.push('A · ' + e.message); }
  return ko;
}

const MUTATIONS = [
  ['paquet : l’outil retiré du droit', 'scripts/_paquet-kops.cjs', "const HOTES_PETITE = ['https://kops.gg/*', 'https://*.kops.gg/*'];", 'const HOTES_PETITE = [];'],
  ['paquet : un script Vinted copié', 'scripts/_paquet-kops.cjs', "const COPIES = ['tiers-forme.js',", "const COPIES = ['content.js', 'tiers-forme.js',"],
  ['paquet : hôtes Vinted gardés', 'scripts/_paquet-kops.cjs', "host_permissions: [...HOTES_PETITE, ...(m.host_permissions || []).filter((h) => /supabase\\.co\\/\\*$/.test(h))],", 'host_permissions: [...HOTES_PETITE, ...(m.host_permissions || [])],'],
  ['paquet : version de la grande', 'scripts/_paquet-kops.cjs', "const versionPetite = (v) => String(v) + '.1';", 'const versionPetite = (v) => String(v);'],
  ['paquet : un remplaçant oublié', 'scripts/extension-kops/kops-fond.js', 'async function compteVintedIci() { return null; }\n', ''],
  ['tour : pas de priorité à la petite', 'vinted-sync-extension/background.js', "  if (!frais || (moi.qui === 'petite' && h.qui === 'grande')) {", '  if (!frais) {'],
  ['tour : n’expire jamais', 'vinted-sync-extension/background.js', 'const TIERS_TOUR_MS = 4 * 60 * 1000;', 'const TIERS_TOUR_MS = 4 * 60 * 1000 * 1e6;'],
  // (5.578, vtools-mails-recus) un tour PAR OUTIL : les gardes prennent l'outil (`code`) — ancres suivies, mêmes mutations.
  ['tour : la ligne pas relue au changement', 'vinted-sync-extension/background.js', 'for (const k of Object.keys(tout)) if (k === code && tout[k] && typeof tout[k] === \'object\') tout[k].base = false;', ''],
  ['tour : la capture sans le tour (les deux gardes)', 'vinted-sync-extension/background.js', [["  if (!(await tiersJeLis(outil.code))) return { ok: true, tais: true, code: 'autre-lit' };", ''], ["  if (!(tourIci && tourIci.lis)) { o.base = false;", "  if (false) { o.base = false;"]]],
  ['tour : éteinte garde le tour', 'vinted-sync-extension/background.js', '    if (moiTiens && frais) return { ecrire: true, lis: false, data: { ...base, tenant: { ...h, bat: 0, rendu: t }, point: tiersPointDe(null) } };', ''],
  ['tour : le point pas repris', 'vinted-sync-extension/background.js', "      try { await tiersLancer({ point: { ...dec.point, code }, actif: false, fermer: true, auto: 'secours' }); } catch (_) {}", ''],
  ['tour : le secours pas dit', 'vinted-sync-extension/background.js', "  const secours = moi.qui === 'grande' && petiteVue > t - TIERS_PETITE_VUE_MS;", '  const secours = false;'],
  ['tour : la visite sans le tour', 'vinted-sync-extension/background.js', "    if (!(await tiersJeLis(codeVisite))) return { ok: true, go: false, code: 'autre-lit', tais: true };", ''],
  ['tour : écrit sans revérifier le tour', 'vinted-sync-extension/background.js', "  if (!(tourIci && tourIci.lis)) { o.base = false;", "  if (false) { o.base = false;"],
  ['app : tour éternel', 'src/kopsCapte.js', '  const lit = !!qui && bat > maintenant - TOUR_KOPS_MS && bat <= maintenant + 60000;', '  const lit = !!qui;'],
];

(async () => {
  const ko = await juger(RACINE);
  if (ko.length) { console.log('✗ audit-paquet-kops'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-paquet-kops : la petite « VRM Kops » = liste blanche, manifeste valide (droit obligatoire sur l’outil, aucun site vendeur), fabriquée depuis la source, se charge et range ; une seule lit (la petite d’abord), l’autre reprend seule après 4 min sans battement ou tout de suite si elle s’éteint, au point noté, sans perdre un achat ; l’app dit qui lit et le secours');
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0, faites = 0;
  for (const [nom, f, a, b] of MUTATIONS) {
    if (process.env.MUTATION && !nom.includes(process.env.MUTATION)) continue;
    faites++;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-pmut-'));
    try {
      for (const d of ['vinted-sync-extension', 'src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
      fs.mkdirSync(path.join(tmp, 'scripts'));
      fs.cpSync(path.join(RACINE, 'scripts', '_paquet-kops.cjs'), path.join(tmp, 'scripts', '_paquet-kops.cjs'));
      fs.cpSync(path.join(RACINE, 'scripts', 'extension-kops'), path.join(tmp, 'scripts', 'extension-kops'), { recursive: true });
      fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules'));
      fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
      const cible = path.join(tmp, f);
      let s = fs.readFileSync(cible, 'utf8');
      const paires = Array.isArray(a) ? a : [[a, b]];
      if (paires.some(([x]) => !s.includes(x))) { console.log('  ? mutation « ' + nom + ' » : ancre introuvable'); continue; }
      for (const [x, y] of paires) s = s.replace(x, y);
      fs.writeFileSync(cible, s);
      let k; try { k = await juger(tmp, { zip: false }); } catch (e) { k = ['exception : ' + e.message]; }
      if (k.length) { rouges++; console.log('  ✓ mutation « ' + nom + ' » ⇒ rouge (' + k[0].slice(0, 110) + ')'); }
      else console.log('  ✗ mutation « ' + nom + ' » ⇒ VERT (l’audit ne la voit pas)');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rouges === faites ? `✓ ${rouges}/${faites} mutations rouges` : `✗ ${rouges}/${faites} mutations rouges`);
  if (rouges !== faites) process.exit(1);
})().catch((e) => { console.log('✗ audit-paquet-kops : ' + (e && e.stack || e)); process.exit(1); });
