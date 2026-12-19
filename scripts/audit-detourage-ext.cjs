// ════════════════════════════════════════════════════════════════════════════
//  LE DÉTOURAGE CÔTÉ EXTENSION, SANS SERVICE TIERS NI CLÉ (5.690, 18 déc. — lot sans-cle-detourage)
//
//  Julien (18 déc.) : « si ça demande encore une clé, on l'enlève ». L'ancien chemin (le fond envoyait chaque photo
//  à /api/ai?mode=detourage, qui appelait un service payant avec la clé du vendeur) est RETIRÉ. Le détourage se fait
//  dans le Studio photo de VRM, DANS SON NAVIGATEUR ; l'extension reprend la version détourée QU'IL A CHOISIE et
//  n'envoie AUCUNE photo à personne. Ce qui est prouvé ici, en EXÉCUTANT le vrai `background.js` (§4.10) :
//    1. Leboncoin, eBay, Vestiaire : ZÉRO requête hors du CDN des photos (ni VRM, ni service de détourage) ;
//    2. une photo du CDN part telle quelle (jamais un faux « détourée ») ; sur Vestiaire elle porte la raison `studio` ;
//    3. une photo du studio part DÉTOURÉE seulement si une version JPEG existe ET qu'il l'a choisie (`detoureChoisi`) ;
//       un ancien détourage transparent (WebP/PNG) n'est jamais publié ; l'original sinon ;
//    4. chaque raison a sa phrase lisible (Vestiaire, Leboncoin).
//  §6.1 : `--prouve` réaffaiblit la règle (tout marqué détouré · le choix ignoré) et des contrôles doivent rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), vm = require('vm'), path = require('path'), nodeCrypto = require('crypto');
const racine = path.join(__dirname, '..');
let SRC = fs.readFileSync(path.join(racine, 'vinted-sync-extension', 'background.js'), 'utf8');
const PROUVE = process.argv.includes('--prouve');
if (PROUVE) {
  SRC = SRC.replace("liste[i] = Object.assign({}, p, { detoure: false, detourage: 'studio' });", "liste[i] = Object.assign({}, p, { detoure: true });")
           .replace("const det = p.detoureChoisi !== false && typeof p.detoure === 'string'", "const det = typeof p.detoure === 'string'");
}
const dual = (v) => function (...a) { const cb = a[a.length - 1]; if (typeof cb === 'function') { cb(v); return; } return Promise.resolve(v); };
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`✅ ${quoi}${det ? ' — ' + det : ''}`); } else { ko++; console.log(`❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`❌ ${quoi} — a levé : ${e && e.message}`); return null; } };

const CDN = (i) => `https://images1.vinted.net/t/aa_${i}/f800/170000${i}.webp?s=abc`;
const octets = (url) => Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('photo:' + url)]);
const origine = (url) => octets(url).toString('base64');
const jpeg = (mot) => 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from(mot)]).toString('base64');
const webp = (mot) => 'data:image/webp;base64,' + Buffer.from('RIFF....WEBP' + mot).toString('base64');
const b64De = (d) => d.split(',')[1];
// Une ligne studio INVENTÉE (§2.3 : aucune donnée réelle).
const STUDIO = [
  { id: 'a', img: jpeg('orig-a'), detoure: jpeg('det-a'), detoureChoisi: true },
  { id: 'b', img: jpeg('orig-b'), detoure: jpeg('det-b'), detoureChoisi: false },
  { id: 'c', img: jpeg('orig-c'), detoure: webp('ancien-transparent') },
  { id: 'd', img: jpeg('orig-d') },
  { id: 'e', img: jpeg('orig-e'), detoure: jpeg('det-e') },
];

function faireCtx() {
  const j = { hotes: [], appels: [] };
  const ctx = {
    console: { log() {}, warn() {}, error() {} },
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval,
    URL, TextDecoder, TextEncoder, AbortController,
    crypto: nodeCrypto.webcrypto,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    chrome: {
      runtime: { onInstalled: { addListener() {} }, onStartup: { addListener() {} }, onMessage: { addListener() {} }, getManifest: () => ({ version: '5.690.0' }), lastError: null, id: 'x' },
      alarms: { create() {}, onAlarm: { addListener() {} } },
      cookies: { get: dual(null), getAll: dual([]), onChanged: { addListener() {} } },
      downloads: { onCreated: { addListener() {} } },
      action: { setBadgeText() {}, setBadgeBackgroundColor() {}, setTitle() {} },
      tabs: { onUpdated: { addListener() {} }, query: dual([]), sendMessage: dual(undefined) },
      storage: { local: { get: dual({}), set: dual(undefined), remove: dual(undefined) } },
    },
    fetch: async (url) => {
      const u = String(url); let h = ''; try { h = new URL(u).hostname; } catch (_) {}
      j.hotes.push(h); j.appels.push(u);
      const rep = (body, status = 200, type = 'application/json') => ({ ok: status < 400, status,
        json: async () => JSON.parse(typeof body === 'string' ? body : JSON.stringify(body)),
        arrayBuffer: async () => { const b = Buffer.isBuffer(body) ? body : Buffer.from(String(body)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); },
        headers: { get: (k) => (/content-length/i.test(k) ? null : type) } });
      if (/vinted\.net/.test(h)) return rep(octets(u), 200, 'image/webp');
      // Tout autre hôte répondrait « détourée » : un appel ici serait le défaut que ce contrôle cherche.
      return rep({ ok: true, hit: false, b64: Buffer.from([0xff, 0xd8, 0xff, 0xdb, 1]).toString('base64'), type: 'image/jpeg', bytes: 5 });
    },
  };
  ctx.self = ctx; ctx.globalThis = ctx; ctx.window = undefined;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx, { filename: 'background.js' });
  ctx.authToken = async () => ({ access_token: 'jeton-du-vendeur', user_id: 'u-1' });
  ctx.noterDiag = async () => {};
  ctx.sbGet = async (q) => (/id=eq\.studio_photos_42(&|$)/.test(decodeURIComponent(q)) ? [{ photos: STUDIO }] : []);
  ctx.__j = j;
  return ctx;
}
const horsCdn = (j) => j.hotes.filter((h) => !/(^|\.)vinted\.net$/.test(h));

(async () => {
  if (PROUVE) console.log('⚠️  MODE --prouve : règle réaffaiblie, des contrôles doivent rougir.\n');
  const cinq = [1, 2, 3, 4, 5].map(CDN);

  // ══ 1 + 2. PHOTOS DU CDN : AUCUN ENVOI, AUCUN FAUX « DÉTOURÉE » ══
  await essaie('cdn', async () => {
    const ctxL = faireCtx(); const ph = await ctxL.photosEnOctets(cinq, 12);
    dit(horsCdn(ctxL.__j).length === 0 && ph.every((p, i) => p.b64 === origine(cinq[i]) && p.detoure === undefined), 'Leboncoin : photos d’origine, ZÉRO requête hors du CDN', horsCdn(ctxL.__j).join(','));
    const ctxE = faireCtx(); const phE = await ctxE.photosPourEbay(cinq, 12);
    dit(horsCdn(ctxE.__j).length === 0 && phE.every((p, i) => p.b64 === origine(cinq[i])), 'eBay : photos d’origine, ZÉRO requête hors du CDN', horsCdn(ctxE.__j).join(','));
    const ctxV = faireCtx(); const phV = await ctxV.photosPourVestiaire(cinq, 12);
    dit(horsCdn(ctxV.__j).length === 0, 'Vestiaire : ZÉRO requête hors du CDN (ni VRM, ni service de détourage)', horsCdn(ctxV.__j).join(','));
    dit(phV.length === 5 && phV.every((p, i) => p.b64 === origine(cinq[i]) && p.detoure === false && p.detourage === 'studio'),
      'Vestiaire : chaque photo du CDN part d’origine, « pas détourée », raison « studio » (jamais un faux « détourée »)', phV.map((p) => `${p.detoure}/${p.detourage}`).join(' '));
    const ctxS = faireCtx(); const phS = await ctxS.detourerPhotos(await ctxS.photosEnOctets(cinq, 12));
    dit(phS.every((p) => p.detoure === undefined), 'sans mode donné ⇒ la liste revient intacte');
  });

  // ══ 3. PHOTOS DU STUDIO : LA VERSION QU'IL A CHOISIE ══
  await essaie('studio', async () => {
    const ctx = faireCtx();
    const l = await ctx.photosStudioFiche('42');
    dit(Array.isArray(l) && l.length === 5, 'les 5 photos du studio sont lues', String(l && l.length));
    if (!Array.isArray(l) || l.length !== 5) return;
    dit(l[0] === STUDIO[0].detoure, 'détourée ET choisie ⇒ la détourée part');
    dit(l[1] === STUDIO[1].img, 'détourée mais « publier les originales » ⇒ l’ORIGINALE part (rien d’effacé)');
    dit(l[2] === STUDIO[2].img, 'ancien détourage transparent (WebP) ⇒ jamais publié tel quel : l’originale part');
    dit(l[3] === STUDIO[3].img, 'pas détourée ⇒ l’originale');
    dit(l[4] === STUDIO[4].detoure, 'détourée sans marque de choix (défaut) ⇒ la détourée');
    const urls = STUDIO.map((_, i) => `vrm-studio:42/${i}`);
    const ctxV = faireCtx(); const phV = await ctxV.photosPourVestiaire(urls, 12);
    dit(horsCdn(ctxV.__j).length === 0, 'Vestiaire, photos du studio : ZÉRO requête réseau (tout est relu dans SA ligne)', horsCdn(ctxV.__j).join(','));
    dit(phV.map((p) => p.detoure).join(',') === 'true,false,false,false,true', 'Vestiaire : « détourée » seulement pour les versions choisies', phV.map((p) => p.detoure).join(','));
    dit(phV[0].b64 === b64De(STUDIO[0].detoure) && phV[1].b64 === b64De(STUDIO[1].img) && phV[1].detourage === 'studio', 'les octets sont ceux de la version dite');
  });

  // ══ 4. CHAQUE RAISON SE DIT ══
  await essaie('raisons', async () => {
    const vcSrc = fs.readFileSync(path.join(racine, 'vinted-sync-extension', 'vc-depot.js'), 'utf8');
    const lbcSrc = fs.readFileSync(path.join(racine, 'vinted-sync-extension', 'lbc.js'), 'utf8');
    dit(/const RAISONS_DETOURAGE = \{[\s\S]*?\bstudio\s*:/.test(vcSrc), 'Vestiaire : la raison « studio » a sa phrase (Studio photo de VRM)');
    dit(/'studio'\s*:\s*'[^']*Studio photo/.test(lbcSrc), 'Leboncoin : la raison « studio » a sa phrase');
    const tout = [SRC, vcSrc, lbcSrc].join('\n').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    dit(!/mode=detourage|photoroom|remove\.bg|clipdrop/i.test(tout), 'l’extension n’appelle plus aucun détourage serveur ni service tiers');
  });

  console.log(`\n${ok} contrôle(s) vert(s), ${ko} rouge(s).`);
  process.exit(ko ? 1 : 0);
})();
