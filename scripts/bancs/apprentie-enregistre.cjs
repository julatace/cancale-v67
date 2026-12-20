// ════════════════════════════════════════════════════════════════════════════
//  BANC « VRM APPRENTIE » (19 déc.) — node scripts/bancs/apprentie-enregistre.cjs [--mutation]
//
//  La VRAIE extension apprentie (vrm-apprentie-extension/) chargée dans Chromium ; deux FAUX formulaires de dépôt
//  (Leboncoin, Vestiaire : formes réalistes, aucune donnée réelle) servis sur leurs vrais noms ; le banc y PUBLIE
//  une annonce comme Julien (clics et frappes réels du navigateur) et juge ce que l'apprentie a retenu :
//   1. les gestes, dans l'ordre (titre, catégorie ×2, pointure, marque, état, description, photos, prix, champs
//      privés, case, mot de passe dans une fenêtre, Publier), avec leurs repères (name, label, rôle, data-testid) ;
//   2. les attentes (une fenêtre apparue avant le geste suivant, la page qui change) et l'écran de confirmation ;
//   3. les requêtes de la page en FORME (clés:types), le bruit (mesure d'audience) écarté ;
//   4. AUCUNE valeur privée ni de l'annonce nulle part (mot de passe, téléphone, code postal, ville, titre, marque,
//      description, prix, l'option choisie) — ni dans l'extension, ni dans la ligne VRM ;
//   5. le pont : la page vrm.center (le VRAI module src/gestesAppris/ecoute.js, sur une base simulée) écrit la ligne
//      `vrm_gestes_appris` et l'apprentie passe le geste à « Dans VRM » ;
//   6. les captures du panneau (repos, en cours, « C'est appris ✓ », liste), clair et sombre.
//  --mutation : rejoue tout sur des copies affaiblies (le mot de passe gardé ; plus aucun champ sensible reconnu ;
//  une valeur de requête gardée) ⇒ chaque copie doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const RACINE = path.resolve(__dirname, '../..');
const EXT = process.env.BANC_EXT ? path.resolve(process.env.BANC_EXT) : path.join(RACINE, 'vrm-apprentie-extension');   // BANC_EXT : jouer une autre version (preuve « rouge avant »)
const SORTIE = process.env.BANC_SORTIE || path.join(os.tmpdir(), 'banc-apprentie');
fs.mkdirSync(SORTIE, { recursive: true });
const CHROME = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : '/opt/pw-browsers/chromium');

// Les valeurs tapées par le banc : AUCUNE ne doit se retrouver dans ce qui est gardé.
const SECRETS = { titre: 'Baskets Zorglub Banc', description: 'Superbe paire zorglubesque portee deux fois', prix: '87', marque: 'Zorgmarque', cp: '75011 Parisbanc', tel: '0612345678', mdp: 'MotDePasseSecret!42', courriel: 'julien.banc@exemple.test' };
const INTERDITS = ['zorglub', 'zorgmarque', 'parisbanc', '75011', '0612345678', 'motdepasse', 'secret!42', 'julien.banc', 'exemple.test', 'tres bon etat', 'très bon état', '"87"', 'sneakers homme', 'chaussures femme'];

// ── LE FAUX LEBONCOIN : « Déposer une annonce », trois écrans d'une page, une fenêtre « Confirme ton identité ». ──
const PAGE_LBC = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Déposer une annonce</title>
<style>body{font:15px system-ui;margin:24px}label{display:block;margin-top:12px}[role=listbox]{border:1px solid #ccc;padding:4px;list-style:none}[role=option]{padding:6px}button{margin-top:12px;padding:8px 12px}dialog{padding:16px}</style></head><body>
<h1>Déposer une annonce</h1>
<form id="f" onsubmit="return false">
<section id="e1" data-qa="etape-1">
  <label for="subject">Titre de l'annonce</label><input id="subject" name="subject" maxlength="70" placeholder="Ex : vélo">
  <div><button type="button" class="sc-x9y8z7 categorie-btn" aria-haspopup="listbox" data-testid="category-picker" id="catbtn">Choisissez une catégorie</button></div>
  <div id="cats"></div>
  <button type="button" data-testid="step-next" onclick="suivant(2)">Continuer</button>
</section>
<section id="e2" data-qa="etape-2" hidden>
  <label for="shoe_size">Pointure</label><select id="shoe_size" name="shoe_size"><option value="">—</option><option>41</option><option>42</option><option>43</option></select>
  <label for="brand">Marque</label><input id="brand" name="brand" role="combobox" aria-autocomplete="list" autocomplete="off" aria-controls="sug">
  <ul id="sug" role="listbox" aria-label="Marques" hidden></ul>
  <fieldset><legend>État</legend>
    <label><input type="radio" name="condition" value="1"> Neuf</label>
    <label><input type="radio" name="condition" value="2"> Très bon état</label>
    <label><input type="radio" name="condition" value="3"> Bon état</label>
  </fieldset>
  <label for="body">Description</label><textarea id="body" name="body" maxlength="4000" minlength="15"></textarea>
  <label for="photos">Photos</label><input id="photos" type="file" name="photos" multiple accept="image/*">
  <button type="button" data-testid="step-next" onclick="suivant(3)">Continuer</button>
</section>
<section id="e3" data-qa="etape-3" hidden>
  <label for="price">Prix</label><input id="price" name="price" inputmode="numeric">
  <label for="location">Code postal ou ville</label><input id="location" name="location" autocomplete="postal-code">
  <label for="phone">Téléphone</label><input id="phone" name="phone" type="tel">
  <label><input type="checkbox" name="phone_hidden" id="phone_hidden"> Masquer mon numéro</label>
  <button type="button" id="deposer" data-testid="submit-ad">Déposer mon annonce</button>
</section>
</form>
<dialog id="ident" aria-label="Confirme ton identité"><form method="dialog" onsubmit="return false"><label for="pwd">Mot de passe</label><input id="pwd" type="password" name="password" autocomplete="current-password"><button type="button" id="okident" data-testid="confirm-identity">Valider</button></form></dialog>
<script>
const CATS={'Mode':['Chaussures femme','Sneakers homme'],'Maison':['Déco']};
const $=s=>document.querySelector(s);
function suivant(n){ for(const i of [1,2,3]) document.getElementById('e'+i).hidden = i!==n; fetch('/collect?ev=step'+n,{method:'POST',body:'x=1'}); }
function liste(items,surChoix){ const ul=document.createElement('ul'); ul.setAttribute('role','listbox'); ul.setAttribute('aria-label','Catégories'); for(const t of items){ const li=document.createElement('li'); li.setAttribute('role','option'); li.textContent=t; li.onclick=()=>surChoix(t); ul.appendChild(li);} $('#cats').replaceChildren(ul); }
$('#catbtn').onclick=()=>liste(Object.keys(CATS),(c)=>liste(CATS[c],(s)=>{ $('#cats').replaceChildren(); $('#catbtn').textContent=c+' › '+s; window.__cat=s; }));
$('#brand').oninput=(e)=>{ const v=e.target.value; const ul=$('#sug'); ul.replaceChildren(); if(v.length<2){ul.hidden=true;return;} for(const t of [v+' Paris', v]){ const li=document.createElement('li'); li.setAttribute('role','option'); li.textContent=t; li.onclick=()=>{ e.target.value=t; ul.hidden=true; }; ul.appendChild(li);} ul.hidden=false; };
$('#photos').onchange=async(e)=>{ for(const f of e.target.files){ const fd=new FormData(); fd.append('file',f); await fetch('https://api.leboncoin.fr/api/pintad/v1/public/upload/image',{method:'POST',body:fd}); } };
$('#deposer').onclick=()=>{ $('#ident').show(); };
$('#okident').onclick=async()=>{
  $('#ident').close();
  const corps={ subject:$('#subject').value, body:$('#body').value, category_id:'2', price:[Number($('#price').value)], attributes:{ shoe_size:$('#shoe_size').value, brand:$('#brand').value, condition:document.querySelector('[name=condition]:checked').value }, location:{ zipcode:$('#location').value }, phone:$('#phone').value, phone_hidden:$('#phone_hidden').checked, images:[{name:'photo.jpg'}] };
  const r=await fetch('https://api.leboncoin.fr/api/adsubmit/v1/classifieds',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer jeton-du-banc-secret'},body:JSON.stringify(corps)});
  const j=await r.json();
  history.pushState({},'','/deposer-une-annonce/confirmation/'+j.ad_id);
  document.body.innerHTML='<h1>Votre annonce a bien été déposée</h1><p role="status">Elle sera visible après vérification.</p>';
};
</script></body></html>`;

// ── LE FAUX VESTIAIRE : « Vendre » (smart-listing), étapes à data-testid, marque par suggestions, taille en grille. ──
const PAGE_VC = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Vendre</title>
<style>body{font:15px system-ui;margin:24px}label{display:block;margin-top:12px}button{margin:6px 4px 0 0;padding:8px 12px}</style></head><body>
<h1>Vendre un article</h1>
<div data-testid="sl-step-category">
  <h2>Catégorie</h2>
  <ul data-testid="category-tree" aria-label="Catégorie"><li><button type="button" class="tree-item">Femme</button></li><li><button type="button" class="tree-item">Homme</button></li></ul>
</div>
<div data-testid="sl-step-details" hidden>
  <label for="designer">Créateur</label><input id="designer" data-testid="designer-input" role="combobox" aria-controls="dsug">
  <div id="dsug" role="listbox" aria-label="Créateurs"></div>
  <div role="radiogroup" aria-label="Taille" data-testid="size-grid"><button type="button" role="radio">40</button><button type="button" role="radio">41</button><button type="button" role="radio">42</button></div>
  <label for="cond">Condition</label><select id="cond" data-testid="condition-select"><option value="">—</option><option>Jamais porté</option><option>Très bon état</option></select>
  <label for="desc">Description</label><div id="desc" contenteditable="true" data-testid="description-editor" aria-label="Description" style="border:1px solid #ccc;min-height:40px"></div>
  <label for="pics">Photos</label><input id="pics" data-testid="photo-upload" type="file" multiple accept="image/*">
  <label for="vcprice">Prix de vente</label><input id="vcprice" data-testid="price-input" inputmode="decimal">
  <label for="iban">IBAN</label><input id="iban" data-testid="iban-input" name="iban">
  <button type="button" data-testid="sl-submit">Mettre en vente</button>
</div>
<script>
const $=s=>document.querySelector(s);
const SOUS={Femme:['Chaussures femme'],Homme:['Sneakers homme','Bottes']};
function brancher(){ for(const b of document.querySelectorAll('.tree-item')) b.onclick=()=>{ const s=SOUS[b.textContent]; if(s){ const ul=$('[data-testid=category-tree]'); ul.innerHTML=s.map(x=>'<li><button type="button" class="tree-item">'+x+'</button></li>').join(''); brancher(); } else { $('[data-testid=sl-step-category]').hidden=true; $('[data-testid=sl-step-details]').hidden=false; fetch('https://apiv2.vestiairecollective.com/listing/drafts/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({category:b.textContent})}); } }; }
brancher();
$('#designer').oninput=(e)=>{ const v=e.target.value; const d=$('#dsug'); d.innerHTML=''; if(v.length<2)return; const o=document.createElement('div'); o.setAttribute('role','option'); o.textContent=v; o.onclick=()=>{ d.innerHTML=''; }; d.appendChild(o); };
for(const r of document.querySelectorAll('[role=radio]')) r.onclick=()=>r.setAttribute('aria-checked','true');
$('[data-testid=sl-submit]').onclick=async()=>{
  const r=await fetch('https://apiv2.vestiairecollective.com/listing/drafts/918273/submit',{method:'PUT',headers:{'content-type':'application/json','x-auth-token':'jeton-vc-secret'},body:JSON.stringify({ designer:$('#designer').value, description:$('#desc').innerText, price:{ amount:Number($('#vcprice').value), currency:'EUR' }, iban:$('#iban').value, size:'42' })});
  await r.json();
  history.pushState({},'','/smart-listing/success/');
  document.body.innerHTML='<h1>Merci, votre article est en cours de vérification</h1>';
};
</script></body></html>`;

// ── LA FAUSSE PAGE VRM : le VRAI src/gestesAppris/ecoute.js (empaqueté), sur une base simulée dans la page. ──
function pageVrm() {
  const esbuild = require('esbuild');
  const entree = path.join(os.tmpdir(), 'banc-apprentie-entree.mjs');
  fs.writeFileSync(entree, `import { ecouterGestesAppris } from ${JSON.stringify(path.join(RACINE, 'src/gestesAppris/ecoute.js'))};
window.__base = {};
const fetcher = async (url, o = {}) => {
  const u = new URL(url); const id = (u.searchParams.get('id') || '').replace(/^eq\\./, '');
  if (!o.method || o.method === 'GET') return new Response(JSON.stringify(window.__base[id] ? [{ id, data: window.__base[id] }] : []), { status: 200 });
  if (o.method === 'POST') { for (const row of JSON.parse(o.body)) window.__base[row.id] = row.data; return new Response(null, { status: 201 }); }
  if (o.method === 'PATCH') { window.__base[id] = JSON.parse(o.body).data; return new Response(JSON.stringify([{ id }]), { status: 200 }); }
  return new Response(null, { status: 400 });
};
ecouterGestesAppris(() => ({ url: 'https://base.banc', entetes: () => ({}), avecOwner: (r) => ({ ...r, owner: 'vendeur-banc' }), owner: 'vendeur-banc', cloisonne: true, fetcher }));
window.__pret = true;`);
  const r = esbuild.buildSync({ entryPoints: [entree], bundle: true, write: false, format: 'iife', platform: 'browser' });
  return `<!doctype html><html><head><meta charset="utf-8"><title>VRM</title></head><body><h1>VRM</h1><script>${r.outputFiles[0].text}</script></body></html>`;
}

const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');

// Les textes ORANGE visibles du panneau (teinte 15–50°, saturée) : aucun, c'est une règle de Julien.
async function orange(page) {
  return page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('body *')) {
      if (!el.getClientRects().length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
      const m = /rgba?\((\d+), (\d+), (\d+)/.exec(getComputedStyle(el).color); if (!m) continue;
      const [r, g, b] = [m[1], m[2], m[3]].map((x) => Number(x) / 255);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      if (d < 0.25 || mx !== r) continue;
      const h = (60 * ((g - b) / d) + 360) % 360;
      if (h >= 15 && h <= 50) out.push(el.textContent.trim().slice(0, 30));
    }
    return out;
  });
}
// Des photos posées comme le fait le sélecteur de fichiers (événements de confiance) : par le protocole du navigateur.
async function photos(page, sel, n) {
  const fichiers = [];
  for (let i = 0; i < n; i++) { const f = path.join(SORTIE, 'photo-' + i + '.jpg'); fs.writeFileSync(f, JPEG); fichiers.push(f); }
  const s = await page.context().newCDPSession(page);
  const { root } = await s.send('DOM.getDocument');
  const { nodeId } = await s.send('DOM.querySelector', { nodeId: root.nodeId, selector: sel });
  await s.send('DOM.setFileInputFiles', { nodeId, files: fichiers });
  await s.detach();
}
async function jouer(ext, { captures = false, libelle = '' } = {}) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-apprentie-'));
  const c = await chromium.launchPersistentContext(dossier, { executablePath: CHROME, headless: true, ignoreDefaultArgs: ['--disable-extensions'], viewport: { width: 1100, height: 800 }, args: ['--no-proxy-server', '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--enable-unsafe-extension-debugging', '--no-sandbox', '--use-angle=swiftshader', '--disable-extensions-except=' + ext, '--load-extension=' + ext] });
  const res = { ko: [], ok: [] };
  const dit = (v, quoi, detail) => { (v ? res.ok : res.ko).push(quoi + (v || !detail ? '' : ' — ' + detail)); };
  try {
    const cdp = await c.browser().newBrowserCDPSession();
    const charge = await cdp.send('Extensions.loadUnpacked', { path: ext });
    const id = charge.id;
    let w = null;
    for (const t0 = Date.now(); !w && Date.now() - t0 < 20000;) {
      for (const s of c.serviceWorkers().filter((x) => x.url().startsWith('chrome-extension://' + id + '/')).reverse()) {
        const vivant = await Promise.race([s.evaluate(() => !!self.VrmApprentieRegle).catch(() => false), new Promise((ok) => setTimeout(() => ok(false), 1500))]);
        if (vivant) { w = s; break; }
      }
      if (!w) await new Promise((ok) => setTimeout(ok, 300));
    }
    if (!w) throw Error('aucun service worker vivant pour l’apprentie');
    // Un service worker MV3 peut être arrêté puis relancé par Chrome : on reprend toujours le VIVANT (relancé au besoin
    // par une page de l'extension), jamais une poignée morte.
    const w0 = w;
    w = { evaluate: async (fn, arg) => {
      for (let i = 0; i < 20; i++) {
        const l = c.serviceWorkers().filter((x) => x.url().startsWith('chrome-extension://' + id + '/')).reverse();
        for (const s of l.length ? l : [w0]) { try { return await s.evaluate(fn, arg); } catch (_) {} }
        const r = await c.newPage(); await r.goto('chrome-extension://' + id + '/popup.html').catch(() => {}); await r.waitForTimeout(300); await r.close();
      }
      throw Error('service worker injoignable');
    } };
    const bruit = [];
    await c.route('https://www.leboncoin.fr/**', (r) => { const u = r.request().url(); if (/\/collect/.test(u)) { bruit.push(u); return r.fulfill({ status: 204, body: '' }); } return r.fulfill({ contentType: 'text/html', body: PAGE_LBC }); });
    await c.route('https://api.leboncoin.fr/**', (r) => { const h = { 'access-control-allow-origin': 'https://www.leboncoin.fr', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'POST, PUT, GET, OPTIONS' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); const u = r.request().url(); return r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify(/upload/.test(u) ? { filename: 'f1.jpg', url: 'https://img.leboncoin.fr/x.jpg' } : { ad_id: 2468013579, action_id: 7, status: 'pending' }) }); });
    await c.route('https://fr.vestiairecollective.com/**', (r) => r.fulfill({ contentType: 'text/html', body: PAGE_VC }));
    await c.route('https://apiv2.vestiairecollective.com/**', (r) => { const h = { 'access-control-allow-origin': 'https://fr.vestiairecollective.com', 'access-control-allow-headers': 'content-type, x-auth-token', 'access-control-allow-methods': 'POST, PUT, GET, OPTIONS' }; if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); return r.fulfill({ status: 200, headers: h, contentType: 'application/json', body: JSON.stringify({ data: { id: 918273, status: 'in_review', price: { amount: 87, currency: 'EUR' } } }) }); });
    const VRM = pageVrm();
    await c.route('https://vrm.center/**', (r) => r.fulfill({ contentType: 'text/html', body: VRM }));

    let popup = await c.newPage();
    await popup.setViewportSize({ width: 360, height: 600 });
    // Le panneau se ferme quand l'apprentissage commence (comme le vrai) : le banc le rouvre.
    const rouvrir = async () => { if (popup.isClosed()) { popup = await c.newPage(); await popup.setViewportSize({ width: 360, height: 600 }); } await popup.goto(urlPopup); await popup.waitForTimeout(400); };
    const urlPopup = 'chrome-extension://' + id + '/popup.html';
    const capture = async (nom) => { if (!captures) return; await popup.bringToFront(); for (const theme of ['clair', 'sombre']) { await popup.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme); await popup.waitForTimeout(500); await popup.screenshot({ path: path.join(SORTIE, `apprentie-${nom}-${theme}.png`), fullPage: true }); } await popup.evaluate(() => document.documentElement.removeAttribute('data-theme')); };
    await popup.goto(urlPopup); await popup.waitForTimeout(300);
    await capture('1-repos-vide');

    // ── LEBONCOIN ──
    const avant = new Set(c.pages());
    await popup.click('[data-site="leboncoin"]').catch(() => {});
    let p = null;
    for (const t0 = Date.now(); !p && Date.now() - t0 < 8000;) { p = c.pages().find((x) => !avant.has(x) && /leboncoin/.test(x.url())); if (!p) await new Promise((ok) => setTimeout(ok, 100)); }
    if (!p) { console.log('pages', c.pages().map((x) => x.url()), await w.evaluate(async () => chrome.storage.local.get(null)).catch((e) => String(e))); throw Error('l’onglet Leboncoin ne s’est pas ouvert'); }
    // L'onglet ouvert par l'extension naît avant que le banc ne l'intercepte (rien ne sort : aucun nom ne se résout) ;
    // le banc le recharge, servi cette fois par le faux formulaire — le MÊME onglet, que l'apprentie écoute.
    await p.goto('https://www.leboncoin.fr/deposer-une-annonce'); await p.waitForTimeout(800);
    if (process.env.BANC_TRACE) { p.on('console', (m) => console.log('console', m.text())); p.on('pageerror', (e) => console.log('pageerror', e.message)); await p.reload(); await p.waitForTimeout(1000); console.log('attr', await p.evaluate(() => document.documentElement.outerHTML.slice(0, 200))); console.log('etat', await w.evaluate(async () => chrome.storage.local.get(null)), 'tabs', await w.evaluate(async () => (await chrome.tabs.query({})).map((t) => [t.id, t.url])), 'main', await p.evaluate(() => [!!window.VrmApprentieRegle, !!window.__vrmApprentieReseau])); }
    const pastille = await p.evaluate(() => !!document.querySelector('[data-vrm-apprentie-hote]') && document.documentElement.getAttribute('data-vrm-apprentie'));
    dit(pastille === '1', 'Leboncoin : « Enregistrement en cours » est posé sur la page');
    // Un événement FABRIQUÉ par la page ne compte pas.
    await p.evaluate(() => document.querySelector('#catbtn').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await p.evaluate(() => document.querySelector('#cats').replaceChildren());
    await p.waitForTimeout(200);
    await p.click('#subject'); await p.keyboard.type(SECRETS.titre, { delay: 5 }); await p.click('h1');
    await p.click('#catbtn'); await p.waitForTimeout(250); await p.click('[role=option]:has-text("Mode")'); await p.waitForTimeout(250); await p.click('[role=option]:has-text("Sneakers homme")');
    await p.click('#e1 [data-testid=step-next]'); await p.waitForTimeout(400);
    await p.focus('#shoe_size'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.click('h1');
    await p.click('#brand'); await p.keyboard.type(SECRETS.marque, { delay: 5 }); await p.waitForTimeout(200); await p.click('#sug [role=option] >> nth=1');
    await p.click('label:has-text("Très bon état")');
    await p.click('#body'); await p.keyboard.type(SECRETS.description, { delay: 2 }); await p.click('h1');
    await photos(p, '#photos', 2);
    await p.waitForTimeout(500);
    await p.click('#e2 [data-testid=step-next]'); await p.waitForTimeout(400);
    await p.click('#price'); await p.keyboard.type(SECRETS.prix); await p.click('h1');
    await p.click('#location'); await p.keyboard.type(SECRETS.cp); await p.click('h1');
    await p.click('#phone'); await p.keyboard.type(SECRETS.tel); await p.click('h1');
    await p.click('label:has-text("Masquer mon numéro")');
    if (captures) await p.screenshot({ path: path.join(SORTIE, 'apprentie-0-page-pastille.png') });
    await p.click('#deposer'); await p.waitForTimeout(400);
    await p.click('#pwd'); await p.keyboard.type(SECRETS.mdp); await p.click('#ident label');
    await p.click('#okident'); await p.waitForTimeout(2600);
    await rouvrir();
    await capture('2-en-cours');
    const nEnCours = await popup.evaluate(() => document.getElementById('enc-n').textContent);
    dit(Number(nEnCours) >= 14, 'le panneau compte les gestes en direct', 'compté : ' + nEnCours);
    await popup.click('#arreter'); await popup.waitForTimeout(600);
    await capture('3-appris');
    // Aucun onglet vrm.center : UN bouton « Ranger dans VRM » (nuage, pas la flèche de téléchargement), aucune phrase
    // « pas encore », aucun texte orange (règle de Julien).
    const finSans = await popup.evaluate(() => {
      const vis = (el) => !!el && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      const btns = [...document.querySelectorAll('#fin button')].filter(vis);
      const ranger = btns.filter((b) => /Ranger dans VRM/.test(b.textContent));
      return { n: ranger.length, nuage: ranger.length === 1 && !!ranger[0].querySelector('svg[data-icone="nuage"]'), pasEncore: /pas encore/i.test(document.getElementById('fin').innerText), dansVrm: vis(document.getElementById('fin-vrm')) };
    });
    dit(finSans.n === 1 && finSans.nuage, 'sans onglet VRM : un seul bouton « Ranger dans VRM », icône nuage', JSON.stringify(finSans));
    dit(!finSans.pasEncore && !finSans.dansVrm, 'sans onglet VRM : aucune phrase « pas encore », « Dans VRM » pas encore dit', JSON.stringify(finSans));
    dit((await orange(popup)).length === 0, 'aucun texte orange sur « C’est appris »', JSON.stringify(await orange(popup)));
    const lbcLocal = await w.evaluate(async () => (await chrome.storage.local.get('apprentieGestes')).apprentieGestes);
    const fl = lbcLocal && lbcLocal[0] && lbcLocal[0].fiche;
    res.lbc = fl;
    juger(fl, 'leboncoin', dit, bruit);
    if (process.env.BANC_TRACE) console.log(JSON.stringify(await w.evaluate(async () => chrome.storage.local.get(null)), null, 1).slice(0, 6000), res);
    await popup.click('#termine'); await popup.waitForTimeout(300);
    await capture('4-liste-a-ranger');
    dit((await orange(popup)).length === 0, 'aucun texte orange dans la liste (« À ranger » en gris neutre)', JSON.stringify(await orange(popup)));

    // ── Un onglet vrm.center s'ouvre (le VRAI module de l'app, base simulée) : le geste en attente s'y range seul. ──
    const vrm = await c.newPage();
    await vrm.goto('https://vrm.center/');

    // ── VESTIAIRE ──
    const avant2 = new Set(c.pages());
    await popup.click('[data-site="vestiaire"]').catch(() => {});
    let v = null;
    for (const t0 = Date.now(); !v && Date.now() - t0 < 8000;) { v = c.pages().find((x) => !avant2.has(x) && /vestiaire/.test(x.url())); if (!v) await new Promise((ok) => setTimeout(ok, 100)); }
    if (!v) throw Error('l’onglet Vestiaire ne s’est pas ouvert');
    await v.goto('https://fr.vestiairecollective.com/smart-listing/'); await v.waitForTimeout(800);
    await v.click('.tree-item:has-text("Homme")'); await v.waitForTimeout(200); await v.click('.tree-item:has-text("Sneakers homme")'); await v.waitForTimeout(400);
    await v.click('#designer'); await v.keyboard.type(SECRETS.marque, { delay: 5 }); await v.waitForTimeout(200); await v.click('#dsug [role=option]');
    await v.click('[data-testid=size-grid] >> text=42');
    await v.focus('#cond'); await v.keyboard.press('ArrowDown'); await v.keyboard.press('ArrowDown'); await v.click('h1');
    await v.click('#desc'); await v.keyboard.type(SECRETS.description, { delay: 2 }); await v.click('h1');
    await photos(v, '#pics', 1);
    await v.click('#vcprice'); await v.keyboard.type(SECRETS.prix); await v.click('h1');
    await v.click('#iban'); await v.keyboard.type('FR7630006000011234567890189'); await v.click('h1');
    await v.click('[data-testid=sl-submit]'); await v.waitForTimeout(2600);
    await rouvrir();
    await popup.click('#arreter');
    // Onglet vrm.center ouvert : rangé SANS AUCUN bouton, et l'écran le dit (« Dans VRM ✓ ») une fois relu.
    let dansVrm = false;
    for (const t0 = Date.now(); !dansVrm && Date.now() - t0 < 8000;) { dansVrm = await popup.evaluate(() => { const el = document.getElementById('fin-vrm'); return !!el && !el.hidden && el.getClientRects().length > 0 && /Dans VRM ✓/.test(el.textContent) && document.getElementById('fin-ouvrir').hidden; }).catch(() => false); if (!dansVrm) await popup.waitForTimeout(250); }
    dit(dansVrm, 'avec un onglet vrm.center ouvert : rangé tout seul, « Dans VRM ✓ » sans aucun toucher');
    await capture('3b-appris-dans-vrm');
    const vcLocal = await w.evaluate(async () => (await chrome.storage.local.get('apprentieGestes')).apprentieGestes);
    const fv = vcLocal && vcLocal[0] && vcLocal[0].fiche;
    res.vc = fv;
    juger(fv, 'vestiaire', dit, []);
    INTERDITS.push('fr7630006000011234567890189', '918273');
    await popup.click('#termine'); await popup.waitForTimeout(300);

    // ── LE PONT : vrm.center (le vrai module de l'app) a écrit la ligne, l'apprentie est passée à « Dans VRM ». ──
    let base = null;
    for (const t0 = Date.now(); Date.now() - t0 < 12000;) { base = await vrm.evaluate(() => window.__base && window.__base.vrm_gestes_appris).catch(() => null); if (base && base.sites && base.sites.leboncoin && base.sites.vestiaire) break; await vrm.waitForTimeout(300); }
    dit(!!(base && base.sites && base.sites.leboncoin && base.sites.leboncoin.id === fl.id), 'la ligne VRM `vrm_gestes_appris` porte le geste Leboncoin (écrit par l’app)');
    dit(!!(base && base.sites && base.sites.vestiaire && base.sites.vestiaire.id === fv.id), 'la ligne VRM porte le geste Vestiaire');
    dit(!!(base && base.rev >= 1), 'écrite en comparer-et-échanger (`rev`)');
    await popup.waitForTimeout(800);
    const ranges = await w.evaluate(async () => ((await chrome.storage.local.get('apprentieGestes')).apprentieGestes || []).map((x) => x.envoye));
    dit(ranges.length === 2 && ranges.every(Boolean), 'l’apprentie sait que les deux gestes sont dans VRM', JSON.stringify(ranges));
    await rouvrir();
    await capture('5-liste-dans-vrm');
    // ── AUCUNE valeur privée ni de l'annonce, nulle part. ──
    const toutLocal = JSON.stringify(await w.evaluate(async () => chrome.storage.local.get(null))).toLowerCase();
    const toutBase = JSON.stringify(base || {}).toLowerCase();
    const fuites = INTERDITS.filter((s) => toutLocal.includes(s.toLowerCase()) || toutBase.includes(s.toLowerCase()));
    dit(fuites.length === 0, 'aucune valeur privée ni de l’annonce n’est gardée (extension et ligne VRM)', fuites.join(', '));
    dit(!/jeton-du-banc-secret|jeton-vc-secret|bearer|authorization|x-auth-token/.test(toutLocal + toutBase), 'aucun en-tête ni jeton gardé');
    fs.writeFileSync(path.join(SORTIE, 'geste-leboncoin' + libelle + '.json'), JSON.stringify(fl, null, 2));
    fs.writeFileSync(path.join(SORTIE, 'geste-vestiaire' + libelle + '.json'), JSON.stringify(fv, null, 2));
  } finally { await c.close(); fs.rmSync(dossier, { recursive: true, force: true }); }
  return res;
}

function juger(f, site, dit, bruit) {
  const S = site === 'leboncoin' ? 'Leboncoin' : 'Vestiaire';
  if (!f) { dit(false, S + ' : un geste appris est gardé'); return; }
  dit(f.format === 'vrm-geste-appris' && f.v === 1 && f.site === site && f.geste === 'publier', S + ' : la fiche a le format attendu');
  const g = f.etapes.filter((e) => e.action !== 'page');
  const seq = g.map((e) => e.action + ':' + e.genre);
  const ordre = (attendu) => { let i = 0; for (const x of seq) if (x === attendu[i]) i++; return i === attendu.length; };
  if (site === 'leboncoin') {
    const attendu = ['saisir:titre', 'cliquer:categorie', 'choisir:categorie', 'choisir:categorie', 'cliquer:bouton', 'choisir:taille', 'saisir:marque', 'choisir:marque', 'choisir:etat', 'saisir:description', 'televerser:photos', 'cliquer:bouton', 'saisir:prix', 'saisir:sensible', 'saisir:sensible', 'cocher:case', 'envoyer:bouton', 'saisir:sensible', 'cliquer:bouton'];
    dit(ordre(attendu), S + ' : les gestes sont dans l’ordre (titre → catégorie → … → Publier → identité)', seq.join(' '));
    dit(seq[0] === 'saisir:titre', S + ' : le clic FABRIQUÉ par la page n’a pas été noté (le premier geste est le titre)', seq.slice(0, 3).join(' '));
    const titre = g.find((e) => e.genre === 'titre');
    dit(titre && titre.cible.sig && titre.cible.sig.name === 'subject' && titre.cible.reperes.some((r) => r.par === 'label' && /titre de l'annonce/.test(r.v)), S + ' : le titre a ses repères (name, étiquette)', JSON.stringify(titre && titre.cible));
    dit(titre && titre.saisie && titre.saisie.modele === '{titre}' && titre.saisie.longueur === SECRETS.titre.length && titre.saisie.max === 70, S + ' : le titre est un modèle, avec sa longueur et sa limite', JSON.stringify(titre && titre.saisie));
    const cat = g.find((e) => e.action === 'cliquer' && e.genre === 'categorie');
    dit(cat && cat.cible.sig && cat.cible.sig.testid === 'category-picker', S + ' : le bouton de catégorie est retrouvé par son data-testid');
    const choixCat = g.filter((e) => e.action === 'choisir' && e.genre === 'categorie');
    dit(choixCat.length === 2 && choixCat.every((e) => e.option && e.option.modele === '{categorie}' && !e.option.texte), S + ' : les deux niveaux de catégorie sont des modèles, sans le texte choisi');
    dit(choixCat[0] && (choixCat[0].attente.apparu || []).some((a) => a.role === 'listbox'), S + ' : l’attente note la liste apparue avant le choix', JSON.stringify(choixCat[0] && choixCat[0].attente));
    const css = g.find((e) => e.genre === 'categorie' && e.action === 'cliquer');
    dit(css && css.cible.reperes.some((r) => r.par === 'css' || r.par === 'testid') && !JSON.stringify(css.cible).includes('sc-x9y8z7'), S + ' : le chemin CSS de secours n’utilise aucune classe fabriquée');
    const ph = g.find((e) => e.action === 'televerser');
    dit(ph && ph.fichiers && ph.fichiers.nombre === 2 && ph.fichiers.types.includes('image/jpeg'), S + ' : les photos : leur nombre et leur type, rien d’autre');
    const sens = g.filter((e) => e.genre === 'sensible');
    dit(sens.length === 3 && sens.every((e) => e.sensible === true && !e.saisie), S + ' : code postal, téléphone et mot de passe sont des « champs sensibles » sans valeur ni longueur', JSON.stringify(sens.map((e) => e.saisie || null)));
    const mdp = sens.find((e) => e.cible.sig && e.cible.sig.type === 'password');
    dit(mdp && mdp.cible.sig.dialogue === true, S + ' : le mot de passe est noté DANS la fenêtre (dialogue)');
    const env = g.find((e) => e.action === 'envoyer');
    dit(env && env.cible.sig && env.cible.sig.testid === 'submit-ad', S + ' : « Déposer mon annonce » est le geste Publier');
    const sz = g.find((e) => e.genre === 'taille');
    dit(sz && sz.cible.sig && sz.cible.sig.name === 'shoe_size' && sz.option && sz.option.nb === 4 && !sz.option.texte, S + ' : la pointure : la liste, son nombre d’options, sans la valeur');
    dit(f.fin && f.fin.envoyer === env.n && f.fin.confirmation.vue === true && /annonce a bien ete deposee/.test(f.fin.confirmation.titre) && /confirmation/.test(f.fin.confirmation.page), S + ' : l’écran de confirmation est noté (page, titre)', JSON.stringify(f.fin));
    dit(!/2468013579/.test(f.fin.confirmation.page), S + ' : l’identifiant de la nouvelle annonce n’est pas gardé');
    const dep = f.requetes.find((q) => q.m === 'POST' && q.p === '/api/adsubmit/v1/classifieds');
    dit(dep && ['subject:string', 'price[]:number', 'attributes.brand:string', 'location.zipcode:string', 'images[].name:string'].every((k) => dep.corps.includes(k)) && dep.reponse.includes('ad_id:number') && dep.st === 200, S + ' : la requête de dépôt est gardée en FORME (clés:types, réponse)', JSON.stringify(dep));
    const up = f.requetes.find((q) => /upload\/image/.test(q.p));
    dit(up && up.corps.includes('file:fichier'), S + ' : l’envoi de photo est gardé (file:fichier)');
    dit(bruit.length > 0 && !f.requetes.some((q) => /collect/.test(q.p)), S + ' : la mesure d’audience est écartée', 'bruit vu ' + bruit.length);
    dit(dep && dep.apres >= env.n, S + ' : la requête de dépôt est rattachée au geste qui l’a précédée', JSON.stringify({ apres: dep && dep.apres, envoyer: env && env.n }));
  } else {
    const attendu = ['choisir:categorie', 'choisir:categorie', 'saisir:marque', 'choisir:marque', 'choisir:taille', 'choisir:etat', 'saisir:description', 'televerser:photos', 'saisir:prix', 'saisir:sensible', 'envoyer:bouton'];
    dit(ordre(attendu), S + ' : les gestes sont dans l’ordre (catégorie → créateur → taille → état → description → photos → prix → IBAN → Mettre en vente)', seq.join(' '));
    const tree = g.filter((e) => e.genre === 'categorie');
    dit(tree.length === 2 && tree.every((e) => e.option && !e.option.texte && !JSON.stringify(e.cible).includes('homme')), S + ' : l’arbre des catégories : deux choix, sans le texte');
    const desc = g.find((e) => e.genre === 'description');
    dit(desc && desc.saisie && desc.saisie.nature === 'contenteditable' && desc.cible.sig.testid === 'description-editor', S + ' : la description (zone éditable) est retrouvée par son data-testid');
    const prix = g.find((e) => e.genre === 'prix');
    dit(prix && prix.cible.sig.testid === 'price-input' && prix.saisie.modele === '{prix}', S + ' : le prix : repère et modèle');
    const iban = g.find((e) => e.genre === 'sensible');
    dit(iban && !iban.saisie, S + ' : l’IBAN est un champ sensible sans rien');
    const taille = g.find((e) => e.genre === 'taille');
    dit(taille && taille.cible.sig && !taille.cible.sig.texte && taille.option && taille.option.nb === 3, S + ' : la taille (grille) : un choix parmi 3, sans la valeur', JSON.stringify(taille));
    const sub = f.requetes.find((q) => q.m === 'PUT' && q.p === '/listing/drafts/{id}/submit');
    dit(sub && ['designer:string', 'price.amount:number', 'price.currency:string', 'iban:string'].every((k) => sub.corps.includes(k)) && sub.reponse.includes('data.status:string'), S + ' : la requête de mise en vente est gardée en FORME', JSON.stringify(sub));
    dit(f.fin && f.fin.confirmation.vue && /en cours de verification/.test(f.fin.confirmation.titre), S + ' : l’écran de confirmation est noté', JSON.stringify(f.fin));
  }
}

// Une copie affaiblie de l'extension : `remplacements` = [[fichier, avant, après], …].
function copieMutee(remplacements) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'apprentie-mutee-'));
  fs.cpSync(EXT, d, { recursive: true });
  for (const [f, a, b] of remplacements) {
    // regle-page.js est regle.js octet pour octet (la même règle dans le monde de la page) : muté avec elle.
    for (const g of f === 'regle.js' ? ['regle.js', 'regle-page.js'] : [f]) {
      const p = path.join(d, g); const s = fs.readFileSync(p, 'utf8');
      if (!s.includes(a)) throw Error('mutation introuvable dans ' + g + ' : ' + a.slice(0, 60));
      fs.writeFileSync(p, s.replace(a, b));
    }
  }
  return d;
}

(async () => {
  if (process.argv.includes('--mutation')) {
    const MUT = {
      'le mot de passe gardé': [['apprentie.js', "if (desc.sensible) { noter('saisir', el, { desc }); return; }", "if (desc.sensible) { noter('saisir', el, { desc: Object.assign(desc, { sensible: false, genre: 'texte' }), e: { saisie: { modele: '{texte}', longueur: v.length, valeur: v } } }); return; }"], ['regle.js', 'o.saisie = s;', 'o.saisie = s; if (typeof e.saisie.valeur === "string") s.valeur = e.saisie.valeur;']],
      'plus aucun champ sensible reconnu': [['regle.js', "R.estSensible = function (d) {", "R.estSensible = function (d) { return false;"]],
      'une valeur de requête gardée': [['regle.js', "const ligne = (l) => (Array.isArray(l) ? l : []).filter((c) => typeof c === 'string' && /^[\\w$.{}()[\\]-]{1,90}:[a-z]{3,10}$/.test(c) && !/\\d{3,}/.test(c)).slice(0, 60);", "const ligne = (l) => (Array.isArray(l) ? l : []).filter((c) => typeof c === 'string').slice(0, 60);"], ['regle.js', "else out.push((pre || '(racine)').slice(0, 80) + ':' + typeDe(x));", "else out.push((pre || '(racine)').slice(0, 80) + ':' + typeDe(x) + '=' + String(x));"]],
      'les clics fabriqués comptés': [['apprentie.js', 'function surClic(ev) {\n    if (!actif || !ev.isTrusted) return;', 'function surClic(ev) {\n    if (!actif) return;']],
    };
    // Chaque mutation doit faire tomber LE contrôle qui la garde (pas un autre par hasard).
    const ATTENDU = { 'le mot de passe gardé': /aucune valeur privée/, 'plus aucun champ sensible reconnu': /champs sensibles|champ sensible/, 'une valeur de requête gardée': /aucune valeur privée|aucun en-tête/, 'les clics fabriqués comptés': /FABRIQUÉ/ };
    let rouges = 0;
    for (const [nom, rem] of Object.entries(MUT)) {
      const d = copieMutee(rem);
      let r; try { r = await jouer(d, { libelle: '-mutee' }); } catch (e) { r = { ko: ['erreur ' + e.message], ok: [] }; }
      fs.rmSync(d, { recursive: true, force: true });
      const vise = r.ko.find((x) => ATTENDU[nom].test(x));
      const rouge = !!vise;
      console.log((rouge ? '✓' : '✗'), 'mutation « ' + nom + ' » :', rouge ? 'ROUGE (' + vise.slice(0, 160) + ')' : 'le contrôle visé est resté VERT — ' + (r.ko[0] || 'tout vert'));
      if (rouge) rouges++;
    }
    const n = Object.keys(MUT).length;
    console.log(rouges === n ? `\nLes ${n} mutations sont rouges.` : `\n${n - rouges} mutation(s) passée(s) inaperçue(s).`);
    process.exit(rouges === n ? 0 : 1);
  }
  const r = await jouer(EXT, { captures: true });
  for (const x of r.ok) console.log('✓', x);
  for (const x of r.ko) console.log('✗', x);
  console.log(r.ko.length ? `\n${r.ko.length} contrôle(s) rouge(s).` : `\n${r.ok.length} contrôles verts. Captures et gestes : ${SORTIE}`);
  process.exit(r.ko.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
