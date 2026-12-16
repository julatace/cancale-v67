// Banc : L'ATELIER REPUBLIER EN UN ÉCRAN (12 déc., extension 5.621 — `repubclair`).
// Julien (12 déc., 09:00) : « je veux republier un article le bouton marche pas … on n'a même pas le rendu de la photo
// modifiée … rien ne marche ». Ce banc monte le VRAI vrm-badge.js + vrm-ui.js sur une page vinted.fr (le panneau vit dans
// la page), à la largeur réelle (1512 et 390 tactile), en SOMBRE (et 390 clair). Le faux `chrome` répond la FORME de
// `atelierVerifier` / `atelierLancer` du fond ; l'aperçu photo est calculé par les fonctions EXTRAITES du vrai
// background.js (`reglagesPhotoSurs`, `zoneRecadrage`, `reglagesNeutres`, `photoReglee`) dans le vrai Chromium — c.-à-d.
// ce que fait `atelierApercuPhoto` (le fond lui-même est jugé par scripts/audit-republier-clair.cjs). Données INVENTÉES.
//   R1. Le fond ne répond JAMAIS à la vérification : « Vérification… » FINIT en ≤ 60 s (horloge avancée) — « pas
//       vérifié », le bouton s'ouvre (« Republier N° 175 ») ; pendant, il est fermé AVEC sa raison.
//   R2. Vérifié : le bouton plein dit ce qui part ; son toucher envoie `atelierLancer` (confirmé, SES réglages) et l'écran
//       passe aux tâches (effet visible).
//   R3. Refus du fond (compte de l'onglet pas lu) : bouton fermé, la raison + le geste (« Ouvre l'onglet du compte … ») ;
//       « Revérifier » relance la vérification.
//   R4. « Retourner : horizontal » : l'APRÈS est une toile dont les pixels sont ceux que rend `photoReglee` (le miroir de
//       l'avant), jamais « mêmes photos » ; réglage neutre ⇒ « Photo d'origine ».
//   R5. CHAQUE bouton de l'écran (et chaque interrupteur, chaque « Réglages / Pourquoi ? ») produit un effet visible
//       (le choix DÉJÀ enfoncé d'un sélecteur — aria-pressed — est un état, pas un geste : il n'est pas compté).
//   R6. Un seul bouton plein ; « Remettre en ligne » secondaire quand l'atelier est ouvert ; l'ordre et la légende sous
//       « Pourquoi ? » ; plus de compteur « 1 republiée » ; un « Lancer » refusé dit sa raison.
// Captures dans BANC_CAPTURES/republier-clair.
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const EXT = path.join(__dirname, '..', '..', 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8'), UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const BG = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(EXT, 'logo-vrm-96.png'));
const SORTIE = path.join(process.env.BANC_CAPTURES || path.join(__dirname, 'captures'), 'republier-clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('OK  ' + m); } else { ko++; console.log('KO  ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
// Les fonctions de rendu photo du VRAI fond (la même source que l'envoi), extraites telles quelles.
function extraire(nom, debut) {
  const i = BG.indexOf(debut); if (i < 0) return '';
  if (/^const /.test(debut)) return BG.slice(i, BG.indexOf('\n', i) + 1);
  let k = BG.indexOf('{', i), n = 0;
  for (; k < BG.length; k++) { if (BG[k] === '{') n++; else if (BG[k] === '}') { n--; if (!n) break; } }
  return BG.slice(i, k + 1) + '\n';
}
// (16 déc.) + `couvrirRotation` : photoReglee l'appelle depuis la 5.664 (photo tournée sans coins blancs, #2110).
const RENDU = ['const RECREER_DEF', 'const RAPPORTS_RECADRAGE', 'const CADRE_PART', 'function reglagesPhotoSurs(', 'function reglagesNeutres(', 'function zoneRecadrage(', 'function couvrirRotation(', 'async function photoReglee('].map((d) => extraire(d, d)).join('');
const T0 = Date.now();
const PHOTO = 'https://images1.vinted.net/t/test/f800/175.webp';
const ANN = [{ id: '91750', titre: 'Baskets test cuir blanc 42', prix: 49, num: '175', statut: 'en_vente', photo: PHOTO, depuis: T0 - 12 * 864e5 }];
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'compte_test' }, annonces: { lu: T0, total: 1, liste: ANN, toutes: ANN, nTous: 1, statuts: { en_vente: 1 } }, ventes: { lu: T0, liste: [] }, messages: { lu: T0, liste: [] }, automatisations: null, notifications: { vu: T0, liste: [] }, offres: [], autres: null,
  repubAFinir: [{ id: '91999', num: '88', titre: 'Running test bleu 43', derniere: 'supprimee', cachee: true }, { id: '91750', num: '175', titre: 'Baskets test cuir blanc 42', derniere: 'brouillon', cachee: true }] };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.625.0', code: '5.625.0', vrm: { ok: true, connecte: true, email: 'test@exemple.fr' }, site: { id: '111', nom: 'compte_test', choix: 'oui' }, flux: { okAt: T0 } };

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  // L'image de test (inventée, dessinée ici) : une basket vue de profil, pointe À DROITE, sur un fond clair — un miroir
  // horizontal se voit au pixel (la pointe passe à gauche). Aucune photo réelle ne monte dans le dépôt (public).
  const p0 = await nav.newPage();
  const PNG = Buffer.from(await p0.evaluate(() => { const W = 480, c = document.createElement('canvas'); c.width = W; c.height = W; const x = c.getContext('2d');
    const fond = x.createLinearGradient(0, 0, 0, W); fond.addColorStop(0, '#ECEAE6'); fond.addColorStop(1, '#D9D5CF'); x.fillStyle = fond; x.fillRect(0, 0, W, W);
    x.fillStyle = 'rgba(0,0,0,.10)'; x.beginPath(); x.ellipse(250, 352, 190, 16, 0, 0, Math.PI * 2); x.fill();
    // semelle
    x.fillStyle = '#FAFAF7'; x.beginPath(); x.moveTo(60, 300); x.lineTo(410, 300); x.quadraticCurveTo(452, 304, 446, 330); x.quadraticCurveTo(440, 346, 400, 346); x.lineTo(80, 346); x.quadraticCurveTo(56, 344, 56, 322); x.closePath(); x.fill();
    x.strokeStyle = '#BDB8B0'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#3A3A3C'; x.fillRect(58, 336, 386, 8);
    // tige
    const tige = x.createLinearGradient(0, 150, 0, 300); tige.addColorStop(0, '#FFFFFF'); tige.addColorStop(1, '#E9E7E3'); x.fillStyle = tige;
    x.beginPath(); x.moveTo(70, 300); x.lineTo(78, 190); x.quadraticCurveTo(84, 150, 128, 146); x.lineTo(176, 150); x.quadraticCurveTo(196, 196, 236, 206); x.quadraticCurveTo(330, 222, 396, 258); x.quadraticCurveTo(432, 280, 420, 300); x.closePath(); x.fill(); x.strokeStyle = '#A9A49C'; x.lineWidth = 3; x.stroke();
    // talon et col (gris)
    x.fillStyle = '#8E9196'; x.beginPath(); x.moveTo(72, 296); x.lineTo(80, 196); x.quadraticCurveTo(86, 160, 120, 156); x.lineTo(124, 214); x.quadraticCurveTo(118, 262, 140, 298); x.closePath(); x.fill();
    // bande latérale noire (la virgule)
    x.fillStyle = '#16181D'; x.beginPath(); x.moveTo(150, 286); x.quadraticCurveTo(250, 270, 372, 214); x.quadraticCurveTo(300, 262, 196, 292); x.closePath(); x.fill();
    // lacets
    x.strokeStyle = '#C9C5BE'; x.lineWidth = 6; x.lineCap = 'round'; for (const [a, b] of [[196, 186], [218, 198], [240, 208], [262, 216]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + 22, b - 14); x.stroke(); }
    return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  await p0.close();
  const ouvrir = async (pg, mode, opts = {}) => {
    await pg.route('**/*', (r) => { const u = r.request().url(); if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }); if (/images1\.vinted\.net/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } }); return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff">Vinted</body></html>' }); });
    if (opts.horloge) await pg.clock.install();
    await pg.goto('https://www.vinted.fr/member/111');
    await pg.evaluate(({ e, js, ui, L, mode, rendu, lancer }) => {
      window.__envoyes = [];
      const copie = (x) => JSON.parse(JSON.stringify(x));
      // eslint-disable-next-line no-new-func
      const R = new Function('noterDiag', rendu + '\nreturn { reglagesPhotoSurs, reglagesNeutres, photoReglee };')(() => {});
      window.__rendu = R;
      const b64De = async (blob) => { const u8 = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000)); return btoa(s); };
      const orig = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
      window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => { window.__envoyes.push(copie(msg)); let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'atelierVerifier') {
            if (mode === 'muet') return;   // le fond ne répond JAMAIS (la panne du 12 déc.)
            if (mode === 'compte' && !window.__reverifie) { window.__reverifie = true; rep = { ok: false, code: 'compte', raison: 'Le compte de l’onglet n’est pas lu.' }; }
            else { const tous = msg.tous || msg.ids; rep = { ok: true, paires: Object.fromEntries(tous.map((id) => [id, { id, etat: 'ok', corrections: [], manque: [] }])), resume: { total: tous.length, verifiees: tous.length, ok: tous.length, corrige: 0, aCorriger: 0, absente: 0, pasVerifie: 0 }, lancer: { ok: true } }; }
          } else if (msg.action === 'atelierApercuPhoto') {
            // CE QUE FAIT LE FOND (`atelierApercuPhoto`) : la photo lue, passée par `photoReglee` avec `reglagesPhotoSurs`.
            (async () => { try { const r = await fetch(msg.url); const blob = await r.blob(); const reg = msg.photos === false ? R.reglagesPhotoSurs(null) : R.reglagesPhotoSurs(msg.photo); const out = await R.photoReglee(blob, reg); const b64 = await b64De(out); window.__apercus = (window.__apercus || []).concat([{ b64, photo: copie(msg.photo) }]); cb && cb({ ok: true, b64, type: out.type, neutre: R.reglagesNeutres(reg) }); } catch (x) { cb && cb({ ok: false, raison: String(x) }); } })();
            return;
          } else if (msg.action === 'atelierLancer') rep = lancer === 'refus' ? { ok: false, code: 'compte', raison: 'Le compte de l’onglet n’est pas lu : rien n’est parti.' } : { ok: true };
          setTimeout(() => cb && cb(rep), 0); } },
        storage: { local: { get: (k, cb) => { const o = {}; for (const c of [].concat(k || [])) if (window.__stock && window.__stock[c] !== undefined) o[c] = copie(window.__stock[c]); if (cb) setTimeout(() => cb(o), 0); return Promise.resolve(o); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener(fn) { (window.__ecoutes = window.__ecoutes || []).push(fn); } } } };
      // Le fond qui AVANCE (la forme de `vrmAtelierRepub` et de `vrmActionEnCours`) : posée par le banc, annoncée aux écouteurs.
      window.__stock = {};
      window.__poser = (cle, v, listesAtelier) => { window.__stock[cle] = v; if (listesAtelier !== undefined) L.atelier = listesAtelier; for (const f of window.__ecoutes || []) { try { f({ [cle]: { newValue: v } }, 'local'); } catch (_) {} } };
      const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u);
      const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
    }, { e: ETAT, js: BADGE, ui: UI, L: LISTES, mode, rendu: RENDU, lancer: opts.lancer || 'ok' });
    const attendre = (ms) => (opts.horloge ? pg.clock.runFor(ms) : pg.waitForTimeout(ms));
    await attendre(300);
    const R = (f, a) => pg.evaluate(f, a);
    await R(() => document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').click()); await attendre(400);
    await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-onglet-b="annonces"]'); if (b) b.click(); }); await attendre(300);
    await R(() => { for (const c of document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-ann-sel]')) { c.checked = true; c.dispatchEvent(new Event('change')); } }); await attendre(200);
    await R(() => { const r2 = document.getElementById('vrm-badge').shadowRoot; const s2 = r2.querySelector('[data-ann-action]'); if (s2) { s2.value = 'republier'; s2.dispatchEvent(new Event('change')); } else { const b2 = r2.querySelector('[data-ann-geste="republier"]'); if (b2) b2.click(); }   /* 12 déc. (panneau simple) : la barre de boutons a remplacé le menu */ }); await attendre(400);
    return { R, attendre };
  };
  // La CARTE seule (toute sa hauteur), pour la regarder : l'écran de l'atelier ou celui de la série.
  const carte = async (pg, nom) => { const vp = pg.viewportSize(); try { await pg.setViewportSize({ width: vp.width, height: 2600 }); await pg.waitForTimeout(120); const l = pg.locator('[data-geste="atelier"], [data-atelier-etat]').first(); if (await l.count()) await l.screenshot({ path: path.join(SORTIE, nom) }); } catch (_) {} finally { await pg.setViewportSize(vp); await pg.waitForTimeout(60); } };
  const lire = (R) => R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const q = (s) => r.querySelector(s); const sec = q('[data-geste="atelier"]'); const b = q('[data-atelier-lancer]');
    return { sec: !!sec, titre: sec && sec.querySelector('.rq9-sur, h3') ? sec.querySelector('.rq9-sur, h3').innerText.trim() : '', verif: (q('[data-rq8-verif]') || {}).innerText || '', verifK: q('[data-rq8-verif]') ? q('[data-rq8-verif]').getAttribute('data-rq8-verif') : '',
      lancer: b ? { dis: b.disabled, txt: b.innerText.trim(), plein: b.classList.contains('vu-plein') || b.classList.contains('rq9-plein') } : null, pourquoi: q('[data-lancer-pourquoi]') ? { k: q('[data-lancer-pourquoi]').getAttribute('data-lancer-pourquoi'), t: q('[data-lancer-pourquoi]').innerText } : null,
      pleins: sec ? sec.querySelectorAll('.vu-plein, .rq9-plein').length : 0, pleinsHors: Array.from(r.querySelectorAll('.vu-plein, .rq9-plein')).filter((x) => !sec || !sec.contains(x)).map((x) => x.innerText.trim()),
      remettre: q('[data-repub-reprendre]') ? { plein: /vu-plein|rq9-plein/.test(q('[data-repub-reprendre]').className), phrase: (q('[data-rq8-afinir]') || {}).innerText || '' } : null,
      visible: sec ? sec.innerText : '', ordreVisible: sec ? Array.from(sec.querySelectorAll('p')).filter((p) => p.offsetParent && /coffre → brouillon/.test(p.innerText)).length : 0,
      remettreVus: Array.from(r.querySelectorAll('[data-repub-tout], [data-repub-reprendre]')).filter((x) => { const b = x.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(x).visibility !== 'hidden'; }).length, carteAfinir: !!q('section.afin7'), mini: !!q('[data-afin7-mini]'), afinirLigne: !!q('[data-rq8-afinir="91750"] [data-repub-reprendre="91750"]'),
      raisonPied: q('[data-lancer-pourquoi]') ? (() => { const p = q('[data-lancer-pourquoi]'), b = q('[data-atelier-lancer]'); const rp = p.getBoundingClientRect(), rb = b.getBoundingClientRect(); return { dansPied: !!p.closest('.rq8-pied'), ligneEtat: !!p.closest('[data-rq8-verif]') || !!p.querySelector('[data-rq8-verif]') || p.matches('[data-rq8-verif]'), visible: rp.height > 0 && rp.width > 0, entiere: p.scrollWidth <= p.clientWidth + 1 && p.scrollHeight <= p.clientHeight + 1, memeLigne: rp.top < rb.bottom && rp.bottom > rb.top, decrit: b.getAttribute('aria-describedby') === p.id }; })() : null,
      point: q('.rq9-etat .rq9-point') ? { k: q('.rq9-etat .rq9-point').getAttribute('data-k'), c: getComputedStyle(q('.rq9-etat .rq9-point')).backgroundColor, v: getComputedStyle(q('.rq9-etat .rq9-point')).getPropertyValue('--n-vert') } : null, apercu: q('[data-aa-photo-apres]') ? q('[data-aa-photo-apres]').getAttribute('data-apercu') : '', etatKo: (q('[data-geste-etat="ko"]') || {}).innerText || '' }; });
  try {
    for (const [w, h, mobile, scheme] of [[1512, 900, false, 'dark'], [390, 844, true, 'dark'], [390, 844, true, 'light']]) {
      const tag = `${w}-${scheme}`;
      console.log('── ' + tag);
      const contexte = () => nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: w, height: h } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
      // ── R1 : le fond ne répond jamais.
      try { const ctx = await contexte(); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
        const { R, attendre } = await ouvrir(pg, 'muet', { horloge: true });
        const a = await lire(R);
        await pg.screenshot({ path: path.join(SORTIE, `r1-verif-cours-${tag}.png`) }); await carte(pg, `carte-r1-verif-cours-${tag}.png`);
        dit(a.sec && a.verifK === 'cours' && a.lancer && a.lancer.dis && a.pourquoi && a.pourquoi.k === 'verif' && a.pourquoi.t.length > 3, `R1 ${tag} pendant la vérification : bouton fermé AVEC sa raison`, a);
        await attendre(61000);
        const b = await lire(R);
        await pg.screenshot({ path: path.join(SORTIE, `r1-verif-finie-${tag}.png`) });
        dit(b.verifK === 'pas-su' && b.lancer && !b.lancer.dis && !b.pourquoi, `R1 ${tag} sans réponse du fond, la vérification FINIT en ≤ 60 s : « pas vérifié », le bouton s'ouvre`, b);
        dit(b.lancer && b.lancer.txt === 'Republier N° 175' && b.titre === 'Republier N° 175', `R1 ${tag} UN titre et UN bouton qui disent ce qui part : « Republier N° 175 »`, b);
        dit(!errs.length, `R1 ${tag} aucune erreur de page`, errs.join(' | '));
        await ctx.close(); } catch (x) { dit(false, `${tag} scénario arrêté (un banc ne meurt pas, il rapporte)`, String(x).slice(0, 300)); }
      // ── R2 + R4 + R6 : vérifié ; aperçu ; lancer.
      try { const ctx = await contexte(); const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
        const { R } = await ouvrir(pg, 'ok');
        const a = await lire(R);
        dit(a.verifK === 'ok' && a.lancer && !a.lancer.dis && a.lancer.plein, `R2 ${tag} vérifié : le bouton plein s'ouvre`, a);
        dit(a.point && a.point.k === 'ok' && (() => { const m = /rgb\((\d+), (\d+), (\d+)/.exec(a.point.c); return m && +m[2] > +m[1] + 30 && +m[2] > +m[3] + 15; })(), `R2 ${tag} « Prêt » porte le point VERT (la seule couleur de l'écran)`, a.point);
        dit(a.apercu === 'origine' && /Photo inchangée/.test(a.visible) && !/mêmes photos/.test(a.visible), `R4 ${tag} réglage neutre : UNE photo « Photo inchangée » (jamais « mêmes photos »)`, a);
        dit(a.pleins === 1 && a.pleinsHors.length === 0 && a.remettre && !a.remettre.plein && /republication pas finie/.test(a.remettre.phrase), `R6 ${tag} UN bouton plein ; « Remettre en ligne » secondaire et nommé (republication pas finie)`, a);
        dit(a.remettreVus === 1, `R6 ${tag} atelier ouvert : UN SEUL « Remettre en ligne » visible (celui de sa carte, plus la bande du haut)`, a.remettreVus);
        dit(!a.carteAfinir && !a.mini && a.afinirLigne, `R6 ${tag} l'article republié porte SA ligne « pas finie » ; ni carte ni bande au-dessus`, a);
        dit(a.ordreVisible === 0 && !/En vert : ce qui change/.test(a.visible) && !/republiée/.test(a.visible) && !/Vérification de chaque annonce/.test(a.visible), `R6 ${tag} l'ordre et la légende sous « Pourquoi ? », plus de compteur « 1 republiée »`, a.visible);
        await pg.screenshot({ path: path.join(SORTIE, `r2-pret-${tag}.png`) }); await carte(pg, `carte-r2-pret-${tag}.png`);
        // R4 : Retourner horizontal ⇒ l'après est le rendu de `photoReglee` (le miroir).
        await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const d = r.querySelector('[data-rq8-reglages]'); if (d) { d.open = true; d.dispatchEvent(new Event('toggle')); } });
        await pg.waitForTimeout(150);
        await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-flip="flipH"]'); if (b) b.click(); });
        await pg.waitForFunction(() => { const r = document.getElementById('vrm-badge').shadowRoot; const f = r.querySelector('[data-aa-photo-apres]'); return f && f.getAttribute('data-apercu') === 'pret'; }, null, { timeout: 15000 }).catch(() => {});
        const px = await R(async () => { const r = document.getElementById('vrm-badge').shadowRoot; const f = r.querySelector('[data-aa-photo-apres]'); const c = r.querySelector('canvas[data-rq8-apres]');
          if (!c || !c.width) return { etat: f && f.getAttribute('data-apercu'), toile: false };
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          const ap = window.__apercus && window.__apercus.slice(-1)[0];
          const bm = await createImageBitmap(new Blob([Uint8Array.from(atob(ap.b64), (x) => x.charCodeAt(0))], { type: 'image/jpeg' }));
          const c2 = new OffscreenCanvas(bm.width, bm.height); c2.getContext('2d').drawImage(bm, 0, 0); const d2 = c2.getContext('2d').getImageData(0, 0, bm.width, bm.height).data;
          let ecart = 0; for (let k = 0; k < d.length; k++) ecart = Math.max(ecart, Math.abs(d[k] - d2[k]));
          const av = r.querySelector('[data-aa-photo-avant] img'); const ca = document.createElement('canvas'); ca.width = c.width; ca.height = c.height; const bmA = await createImageBitmap(await (await fetch(av.src)).blob()); ca.getContext('2d').drawImage(bmA, 0, 0, c.width, c.height); const da = ca.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          // L'après est-il le MIROIR de l'avant ? (écart moyen après(x) ↔ avant(w-1-x), contre après(x) ↔ avant(x))
          let miroir = 0, meme = 0, n = 0; for (let y = 0; y < c.height; y += 7) for (let x = 0; x < c.width; x += 7) { const i = (y * c.width + x) * 4, j = (y * c.width + (c.width - 1 - x)) * 4; for (let k = 0; k < 3; k++) { miroir += Math.abs(d[i + k] - da[j + k]); meme += Math.abs(d[i + k] - da[i + k]); } n += 3; }
          return { etat: f.getAttribute('data-apercu'), toile: true, w: c.width, h: c.height, wE: bm.width, hE: bm.height, ecart, miroir: +(miroir / n).toFixed(2), meme: +(meme / n).toFixed(2), photo: ap.photo, txt: f.innerText, legendes: Array.from(r.querySelectorAll('.rq9-heros figcaption')).map((x) => x.innerText.trim()) }; });
        await pg.screenshot({ path: path.join(SORTIE, `r4-apercu-miroir-${tag}.png`) }); await carte(pg, `carte-r4-apercu-miroir-${tag}.png`);
        dit(px.toile && px.etat === 'pret' && px.photo && px.photo.flipH === true && px.w === px.wE && px.h === px.hE && px.ecart === 0, `R4 ${tag} l'APRÈS = les pixels exacts rendus par photoReglee (réglage envoyé : flipH)`, px);
        dit(px.toile && px.miroir < 6 && px.meme > 3 * px.miroir + 4, `R4 ${tag} l'APRÈS est le miroir de l'AVANT (la pointe change de côté), pas la même image`, px);
        dit(!/mêmes photos/.test(px.txt || '') && /Ce qui sera publié/.test(px.txt || '') && (px.legendes || []).join('|') === "Aujourd'hui|Ce qui sera publié", `R4 ${tag} avant → après légendés « Aujourd'hui » / « Ce qui sera publié », jamais « mêmes photos »`, px);
        // R2 : son toucher part, l'écran passe aux tâches.
        await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-lancer]'); if (b) b.click(); });
        await pg.waitForTimeout(300);
        await pg.screenshot({ path: path.join(SORTIE, `r2-apres-toucher-${tag}.png`) });
        const env = await R(() => window.__envoyes.filter((m) => m.action === 'atelierLancer'));
        const apres = await lire(R);
        dit(env.length === 1 && env[0].confirme === true && env[0].ids.join() === '91750' && env[0].photo.flipH === true && env[0].espacement.mode === 'aleatoire' && env[0].options.photos === true && !apres.sec, `R2 ${tag} « Republier N° 175 » : atelierLancer part (confirmé, SES réglages), l'écran se ferme`, { env, apres });
        // R7 : la série en cours puis finie — VUE dans le panneau (les Annonces se relisent seules).
        const t7 = Date.now();
        await R(({ t }) => { window.__poser('vrmActionEnCours', { v: 1, uid: '111', sorte: 'republier', actif: true, enCours: true, fait: 0, total: 1, maj: t, item: { id: '91750', titre: 'Baskets test cuir blanc 42', photo: '' }, modif: { id: '91750', sorte: 'republier', debut: t - 40000, preuves: { coffre: t - 30000, brouillon: t - 5000 } } });
          window.__poser('vrmAtelierRepub', { v: 1, etat: 'cours' }, { v: 1, etat: 'cours', uid: '111', ids: ['91750'], i: 0, paires: { 91750: { etape: 'cours' } } }); }, { t: t7 });
        await pg.waitForTimeout(800);
        const e7 = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const s = r.querySelector('[data-atelier-etat]'); return s ? { etat: s.getAttribute('data-atelier-etat'), taches: s.getAttribute('data-taches'), frise: Array.from(s.querySelectorAll('[data-etape]')).map((x) => x.getAttribute('data-etape') + ':' + x.getAttribute('data-etat')).join(','), arreter: !!s.querySelector('[data-atelier-arreter]'), carteAfinir: !!r.querySelector('section.afin7'), pleinsHors: Array.from(r.querySelectorAll('.vu-plein, .rq9-plein')).filter((x) => !s.contains(x)).length } : null; });
        await pg.screenshot({ path: path.join(SORTIE, `r7-serie-en-cours-${tag}.png`) }); await carte(pg, `carte-r7-serie-en-cours-${tag}.png`);
        dit(e7 && e7.etat === 'cours' && /coffre:faite,brouillon:faite/.test(e7.frise) && e7.arreter && !e7.carteAfinir && e7.pleinsHors === 0, `R7 ${tag} après « Republier » : la série EN COURS se voit (coffre ✓ · brouillon ✓ · suite), « Arrêter » à portée, aucune carte « Remettre en ligne » qui rivalise`, e7);
        await R(({ t }) => { window.__poser('vrmActionEnCours', { v: 1, uid: '111', sorte: 'republier', actif: false, enCours: false, fait: 1, total: 1, maj: t, item: { id: '91750' }, modif: { id: '91750', sorte: 'republier', debut: t - 60000, fin: t, preuves: { coffre: t - 50000, brouillon: t - 25000, supprimee: t - 20000, enligne: t } } });
          window.__poser('vrmAtelierRepub', { v: 1, etat: 'finie' }, { v: 1, etat: 'finie', uid: '111', ids: ['91750'], i: 1, paires: { 91750: { etape: 'fait', nouvelId: '91760', preuves: { coffre: t - 50000, brouillon: t - 25000, supprimee: t - 20000, enligne: t } } } }); }, { t: Date.now() });
        await pg.waitForTimeout(800);
        const f7 = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const s = r.querySelector('[data-atelier-etat]'); return s ? { etat: s.getAttribute('data-atelier-etat'), taches: s.getAttribute('data-taches'), voir: !!s.querySelector('[data-atelier-voir="91760"]'), txt: s.innerText.replace(/\s+/g, ' ') } : null; });
        await pg.screenshot({ path: path.join(SORTIE, `r7-serie-finie-${tag}.png`) }); await carte(pg, `carte-r7-serie-finie-${tag}.png`);
        dit(f7 && f7.etat === 'finie' && f7.taches === '1/1' && f7.voir, `R7 ${tag} la série FINIE se voit : 1/1, « Voir » la nouvelle annonce`, f7);
        dit(!errs.length, `R2 ${tag} aucune erreur de page`, errs.join(' | '));
        await ctx.close(); } catch (x) { dit(false, `${tag} scénario arrêté (un banc ne meurt pas, il rapporte)`, String(x).slice(0, 300)); }
      // ── R3 : refus du fond (compte), Revérifier.
      try { const ctx = await contexte(); const pg = await ctx.newPage();
        const { R } = await ouvrir(pg, 'compte');
        const a = await lire(R);
        await pg.screenshot({ path: path.join(SORTIE, `r3-compte-${tag}.png`) }); await carte(pg, `carte-r3-compte-${tag}.png`);
        dit(a.lancer && a.lancer.dis && a.pourquoi && a.pourquoi.k === 'refus' && /Ouvre l'onglet du compte compte_test/.test(a.pourquoi.t), `R3 ${tag} refus du fond : bouton fermé, la raison ET le geste`, a);
        dit(a.raisonPied && a.raisonPied.visible && a.raisonPied.entiere && a.raisonPied.decrit && (a.raisonPied.ligneEtat || a.raisonPied.dansPied), `R3 ${tag} la raison EST la ligne d'état (lue par le bouton, aria-describedby), entière, jamais coupée sous le bouton`, a.raisonPied);
        await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-reverifier]'); if (b) b.click(); });
        await pg.waitForTimeout(300);
        const b = await lire(R); const n = await R(() => window.__envoyes.filter((m) => m.action === 'atelierVerifier').length);
        dit(n === 2 && b.lancer && !b.lancer.dis, `R3 ${tag} « Revérifier » relance la vérification ; vérifié ⇒ ouvert`, { n, b });
        await ctx.close(); } catch (x) { dit(false, `${tag} scénario arrêté (un banc ne meurt pas, il rapporte)`, String(x).slice(0, 300)); }
      // ── R6 : « Lancer » refusé par le fond ⇒ la raison est dite.
      try { const ctx = await contexte(); const pg = await ctx.newPage();
        const { R } = await ouvrir(pg, 'ok', { lancer: 'refus' });
        await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-lancer]'); if (b) b.click(); });
        await pg.waitForTimeout(300);
        const a = await lire(R);
        dit(a.sec && /rien n’est parti/.test(a.etatKo), `R6 ${tag} un départ refusé par le fond : la raison est dite, rien ne reste muet`, a);
        await ctx.close(); } catch (x) { dit(false, `${tag} scénario arrêté (un banc ne meurt pas, il rapporte)`, String(x).slice(0, 300)); }
      // ── R5 : chaque bouton, chaque interrupteur, chaque repli de l'écran a un effet visible.
      try { const ctx = await contexte(); const pg = await ctx.newPage();
        const { R } = await ouvrir(pg, 'ok');
        await R(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-rq8-reglages]'); if (d) { d.open = true; d.dispatchEvent(new Event('toggle')); } });
        const cibles = await R(() => { const sec = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-geste="atelier"]'); if (!sec) return [];
          const l = Array.from(sec.querySelectorAll('button, summary, input[type="checkbox"]')).filter((x) => !x.disabled && x.getAttribute('aria-pressed') !== 'true');
          return l.map((x, i) => { x.setAttribute('data-banc-cible', String(i)); return { i, quoi: x.tagName.toLowerCase() + ' ' + (x.innerText || x.getAttribute('data-atelier-opt') || x.getAttribute('aria-label') || '').trim().slice(0, 30) }; }); });
        // Un bouton ÉTEINT sans raison dite (aria-describedby vers une phrase non vide) est un bouton mort.
        const muets = await R(() => { const sec = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-geste="atelier"]'); if (!sec) return ['(pas d’écran)']; return Array.from(sec.querySelectorAll('button')).filter((x) => x.disabled && !(x.getAttribute('aria-describedby') && (sec.querySelector('#' + x.getAttribute('aria-describedby')) || {}).innerText)).map((x) => 'éteint sans raison : ' + (x.innerText || x.getAttribute('aria-label') || '').trim()); });
        const morts = muets.slice();
        for (const c of cibles) {
          const pg2 = c.i === 0 ? pg : pg;
          const { R: R2 } = c.i === 0 ? { R } : await (async () => { await R(() => { const s2 = document.getElementById('vrm-badge').shadowRoot; const f = s2.querySelector('[data-geste-fermer]'); if (f) f.click(); }); await pg2.waitForTimeout(150); await R(() => { const r2 = document.getElementById('vrm-badge').shadowRoot; const s2 = r2.querySelector('[data-ann-action]'); if (s2) { s2.value = 'republier'; s2.dispatchEvent(new Event('change')); } else { const b2 = r2.querySelector('[data-ann-geste="republier"]'); if (b2) b2.click(); }   /* 12 déc. (panneau simple) : la barre de boutons a remplacé le menu */ }); await pg2.waitForTimeout(300); await R(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-rq8-reglages]'); if (d) { d.open = true; d.dispatchEvent(new Event('toggle')); } }); await R(() => { const sec = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-geste="atelier"]'); Array.from(sec.querySelectorAll('button, summary, input[type="checkbox"]')).filter((x) => !x.disabled && x.getAttribute('aria-pressed') !== 'true').forEach((x, i) => x.setAttribute('data-banc-cible', String(i))); }); return { R }; })();
          const avant = await R2(() => { const r = document.getElementById('vrm-badge').shadowRoot; const sec = r.querySelector('[data-geste="atelier"]'); return { h: sec ? sec.outerHTML.replace(/ data-banc-cible="\d+"/g, '') + Array.from(sec.querySelectorAll('details')).map((d) => d.open).join() : '', n: window.__envoyes.length }; });
          const ex = await R2((i) => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-banc-cible="${i}"]`); if (!x) return false; x.click(); return true; }, c.i);
          await pg.waitForTimeout(250);
          const apres = await R2(() => { const r = document.getElementById('vrm-badge').shadowRoot; const sec = r.querySelector('[data-geste="atelier"]'); return { h: sec ? sec.outerHTML.replace(/ data-banc-cible="\d+"/g, '') + Array.from(sec.querySelectorAll('details')).map((d) => d.open).join() : '', n: window.__envoyes.length }; });
          if (!ex || (avant.h === apres.h && avant.n === apres.n)) morts.push(c.quoi);
        }
        dit(cibles.length >= 8 && !morts.length, `R5 ${tag} chacun des ${cibles.length} boutons / interrupteurs / replis a un effet visible`, morts.length ? 'morts : ' + morts.join(' | ') : cibles.map((c) => c.quoi).join(' | '));
        await ctx.close(); } catch (x) { dit(false, `${tag} scénario arrêté (un banc ne meurt pas, il rapporte)`, String(x).slice(0, 300)); }
    }
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ banc republier-clair : ${ko} KO` : `\n✅ banc republier-clair : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
