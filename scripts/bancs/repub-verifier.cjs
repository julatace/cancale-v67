// Banc : LE CONTRÔLE AVANT DE LANCER UNE REPUBLICATION (20 nov., extension 5.410 — `repubverif`).
// (20 nov., « toute action se fait dans l'extension ») L'atelier n'est plus dans l'app : il vit dans le PANNEAU de
// l'extension. Ce banc monte le VRAI vrm-badge.js + vrm-ui.js sur une page vinted.fr (faux `chrome` : il répond
// ce que dirait `atelierVerifier`, c.-à-d. la commande `verifierRepub` du fond ; le fond lui-même est jugé par
// scripts/audit-extension-porte-app.cjs et scripts/audit-repub-verifier.cjs). Données INVENTÉES.
//   V1. « Republier » ⇒ la vérification part seule : « Vérifiés : 3 · corrigés seuls : 1 · à corriger : 1 ».
//   V2. Sous chaque ligne : la correction dite (la taille), ce qui manque + « Choisir : la taille » / « Retirer de la file ».
//   V3. Lancer est FERMÉ tant qu'il reste une annonce à corriger (dit).
//   V4. « Choisir la taille » : SA réponse revérifiée pour CETTE paire seule ; Lancer s'ouvre.
//   V5. « Retirer de la file » : la paire sort, la file est revérifiée.
//   (31 déc., audit #4, panneau complet = avec `vrm-pilule.js`, chargé à l'ouverture) — l'atelier ne cache plus ce qui le bloque :
//   B1. « 2 articles à corriger : N° 43 — la taille · … » EN HAUT de l'atelier, dans l'écran, au-dessus des réglages.
//   B2. Le bouton s'OUVRE et dit « Republier 1 · 2 à corriger » ; son toucher lance SANS les bloqués (ids envoyés = les partants).
//   B3. « Corriger » ⇒ le menu de SA question prend la main (focus) ; le menu a un premier choix lisible (« Choisir… »).
//   B4. Une question sans valeurs de Vinted ⇒ AUCUN menu vide : la raison est dite.
//   B5. À 390 : la liste des articles passe AVANT les réglages (photo, titre…).
// 390 tactile et 1512, clair et sombre ; captures dans BANC_CAPTURES/repub-verifier.
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const EXT = path.join(__dirname, '..', '..', 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8'), UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), PILULE = fs.readFileSync(path.join(EXT, 'vrm-pilule.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(EXT, 'logo-vrm-96.png'));
const SORTIE = path.join(process.env.BANC_CAPTURES || path.join(__dirname, 'captures'), 'repub-verifier');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('OK  ' + m); } else { ko++; console.log('KO  ' + m + (d ? ' — ' + String(d).slice(0, 300) : '')); } };
const T0 = Date.now();
const ANN = ['9102', '9103', '9104'].map((id, i) => ({ id, titre: ['Baskets test cuir blanc 42', 'Running test bleu 43', 'Montantes test noires 41'][i], prix: 49, num: String(42 + i), statut: 'en_vente', photo: '' }));
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'compte_test' }, annonces: { lu: T0, total: 3, liste: ANN, toutes: ANN, nTous: 3, statuts: { en_vente: 3 } }, ventes: { lu: T0, liste: [] }, messages: { lu: T0, liste: [] }, automatisations: null, notifications: { vu: T0, liste: [] }, offres: [], autres: null };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.410.0', code: '5.410.0', vrm: { ok: true, connecte: true, email: 'test@exemple.fr' }, site: { id: '111', nom: 'compte_test', choix: 'oui' }, flux: { okAt: T0 } };
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [w, h, mobile, scheme, pil] of [[390, 844, true, 'light'], [390, 844, true, 'dark'], [1512, 900, false, 'light'], [1512, 900, false, 'dark'], [390, 844, true, 'dark', 1], [1512, 900, false, 'dark', 1]]) {
      const tag = `${w}-${scheme}${pil ? '-complet' : ''}`;
      console.log('── ' + tag);
      const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: w, height: h } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
      const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
      await pg.route('**/*', (r) => (/logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff">Vinted</body></html>' })));
      await pg.goto('https://www.vinted.fr/member/items');
      await pg.evaluate(({ e, js, ui, L, pil, pilule }) => {
        window.__envoyes = [];
        const copie = (x) => JSON.parse(JSON.stringify(x));
        const orig = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
        window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
          sendMessage: (msg, cb) => { window.__envoyes.push(copie(msg)); let rep = { ok: true };
            if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
            else if (msg.action === 'atelierVerifier') { const tous = msg.tous || msg.ids; const repondu = msg.reponses && msg.reponses['9103'];
              const paires = Object.fromEntries(tous.map((id) => [id, pil && id === '9104' ? { id, etat: 'a-corriger', corrections: [], manque: ['la catégorie'], question: { champ: 'catalog_id', nom: 'la catégorie', options: [], raison: 'Vinted ne rend pas sa liste pour cette annonce.' } } : id === '9103' && !repondu ? { id, etat: 'a-corriger', corrections: [], manque: ['la taille'], question: { champ: 'size_id', nom: 'la taille', options: [['56', '43'], ['57', '44']] } } : id === '9102' ? { id, etat: 'corrige', corrections: [{ champ: 'size_id', nom: 'Taille', raison: 'même libellé dans la grille du jour' }], manque: [] } : { id, etat: 'ok', corrections: [], manque: [] }]));
              const a = Object.values(paires).filter((x) => x.etat === 'a-corriger').length;
              rep = { ok: true, paires, resume: { total: tous.length, verifiees: tous.length, ok: tous.length - 1 - a, corrige: tous.includes('9102') ? 1 : 0, aCorriger: a, absente: 0, pasVerifie: 0 }, lancer: a ? { ok: false, raison: 'a-corriger', n: a } : { ok: true } }; }
            setTimeout(() => cb && cb(rep), 0); } },
          storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
        const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u);
        if (pil) { const p2 = document.createElement('script'); p2.textContent = pilule; document.documentElement.appendChild(p2); }
        const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
      }, { e: ETAT, js: BADGE, ui: UI, L: LISTES, pil: !!pil, pilule: PILULE });
      await pg.waitForTimeout(300);
      const R = (f, a) => pg.evaluate(f, a);
      // (16 déc.) Depuis le 12 déc. (c13b01f078, « Annonces en boutons ») le choix d'action n'est plus une liste [data-ann-action] :
      //    un bouton par geste, [data-ann-geste="republier"] (même chemin, gesteAnn6).
      await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; r.querySelector('.btn').click(); });
      await pg.waitForTimeout(400);
      await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = r.querySelector('[data-onglet-b="annonces"]'); if (b) b.click(); });
      await pg.waitForTimeout(300);
      await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; for (const c of r.querySelectorAll('[data-ann-sel]')) { c.checked = true; c.dispatchEvent(new Event('change')); } });
      await pg.waitForTimeout(200);
      await R(() => { document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ann-geste="republier"]').click(); });
      await pg.waitForTimeout(400);
      const v1 = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const q = (s) => r.querySelector(s); return { recap: (q('[data-atelier-recap]') || {}).innerText || '', recapEtat: q('[data-atelier-recap]') ? q('[data-atelier-recap]').getAttribute('data-atelier-recap') : null, recapPourquoi: q('[data-atelier-recap]') ? q('[data-atelier-recap]').getAttribute('data-lancer-pourquoi') : null, nVerif: window.__envoyes.filter((m) => m.action === 'atelierVerifier').length, lignes: Array.from(r.querySelectorAll('[data-atelier-paire]')).map((x) => x.getAttribute('data-atelier-paire') + ':' + x.getAttribute('data-verif') + ':' + x.innerText.replace(/\s+/g, ' ')), choisir: !!q('[data-atelier-question="9103"]'), retirer: !!q('[data-atelier-retirer="9103"]'), lancer: q('[data-atelier-lancer]') && q('[data-atelier-lancer]').disabled, ferme: (q('[data-atelier-ferme]') || {}).innerText || '' }; });
      await pg.screenshot({ path: path.join(SORTIE, `verif-${tag}.png`) });
      if (pil) {
        const b = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const q = (x) => r.querySelector(x); const bl = q('[data-pl-bloque]'), bt = q('[data-atelier-lancer]'), li = q('.rq9-liste'), op = q('.rqv');
          const R2 = (x) => (x ? x.getBoundingClientRect() : null);
          return { n: bl && bl.getAttribute('data-pl-bloque'), txt: bl ? bl.innerText : '', bl: R2(bl), li: R2(li), op: R2(op), vh: innerHeight, lancer: bt ? { dis: bt.disabled, txt: bt.innerText.trim() } : null,
            sel9104: !!q('[data-atelier-question="9104"]'), raison9104: (q('[data-atelier-paire="9104"]') || {}).innerText || '', opt0: q('[data-atelier-question="9103"] option') ? q('[data-atelier-question="9103"] option').textContent : null }; });
        dit(b.n === '2' && /2 articles à corriger/.test(b.txt) && /N° 43 — la taille/.test(b.txt) && b.bl && b.bl.top >= 0 && b.bl.bottom <= b.vh && (!b.op || b.bl.top < b.op.top), `B1 ${tag} « 2 articles à corriger : N° 43 — la taille … » en haut de l’atelier, dans l’écran, au-dessus des réglages`, JSON.stringify(b));
        dit(b.lancer && b.lancer.dis === false && b.lancer.txt === 'Republier 1 · 2 à corriger', `B2 ${tag} le bouton s’ouvre : « Republier 1 · 2 à corriger »`, JSON.stringify(b.lancer));
        dit(b.opt0 === 'Choisir…', `B3 ${tag} le menu de la question a un premier choix lisible (« Choisir… »)`, b.opt0);
        dit(!b.sel9104 && /Vinted ne rend pas sa liste/.test(b.raison9104), `B4 ${tag} question sans valeurs : aucun menu vide, la raison est dite`, JSON.stringify(b.raison9104.slice(0, 200)));
        if (w < 600) dit(b.li && b.op && b.li.top < b.op.top, `B5 ${tag} à 390 : la liste des articles avant les réglages`, JSON.stringify([b.li, b.op]));
        await R(() => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-pl-corriger]').click()); await pg.waitForTimeout(500);
        const foc = await R(() => { const a = document.getElementById('vrm-badge').shadowRoot.activeElement; return a ? a.getAttribute('data-atelier-question') : null; });
        dit(foc === '9103', `B3 ${tag} « Corriger » ⇒ le menu de SA question prend la main`, foc);
        await pg.screenshot({ path: path.join(SORTIE, `bloque-${tag}.png`) });
        await R(() => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-lancer]').click()); await pg.waitForTimeout(400);
        for (let k = 0; k < 2; k++) { const c = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; const x = r.querySelector('[data-atelier-confirme], [data-atelier-oui], [data-conf-oui]'); if (x) { x.click(); return true; } return false; }); if (!c) break; await pg.waitForTimeout(300); }
        const lan = await R(() => window.__envoyes.filter((m) => m.action === 'atelierLancer' || m.action === 'atelierProgrammer').map((m) => m.ids.join(',')));
        dit(lan.length === 1 && lan[0] === '9102', `B2 ${tag} son toucher lance SANS les bloqués (ids = 9102)`, JSON.stringify(lan));
        dit(!errs.length, `V6 ${tag} aucune erreur de page`, errs.join(' | '));
        await ctx.close(); continue;
      }
      // (16 déc.) Depuis la 5.6xx l'atelier n'a qu'UNE ligne d'état : quand une annonce reste à corriger, elle dit pourquoi
      //    Republier est fermé (« 1 annonce(s) à corriger », data-atelier-recap="bloque", data-lancer-pourquoi="corriger") ;
      //    le détail (corrigée seule / à corriger) est sous chaque article (V2). On juge les attributs et le nombre.
      dit(v1.nVerif === 1 && v1.recapEtat === 'bloque' && v1.recapPourquoi === 'corriger' && /\b1\b/.test(v1.recap), `V1 ${tag} la vérification part seule (une fois) : la ligne d’état dit « 1 à corriger », Republier fermé`, JSON.stringify({ n: v1.nVerif, e: v1.recapEtat, p: v1.recapPourquoi, t: v1.recap }));
      dit(v1.lignes.some((l) => /^9102:corrige:.*Taille : même libellé/.test(l)) && v1.lignes.some((l) => /^9103:a-corriger:.*Manque : la taille/.test(l)) && v1.choisir && v1.retirer, `V2 ${tag} sous chaque ligne : la correction dite, ce qui manque, « Choisir : la taille » / « Retirer de la file »`, v1.lignes.join(' | '));
      dit(v1.lancer === true && /\b1 à corriger/.test(v1.ferme) && !/\(s\)/.test(v1.ferme), `V3 ${tag} Lancer fermé tant qu'il reste une annonce à corriger (dit)`, v1.ferme);
      await R(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-question="9103"]'); c.value = '56'; c.dispatchEvent(new Event('change')); });
      await pg.waitForTimeout(300);
      const env = await R(() => window.__envoyes.filter((m) => m.action === 'atelierVerifier'));
      const l4 = await R(() => document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-lancer]').disabled);
      dit(env.length === 2 && env[1].ids.join(',') === '9103' && env[1].reponses['9103'].size_id === '56' && !env[1].reponses['9102'] && l4 === false, `V4 ${tag} SA taille revérifiée pour CETTE paire seule ; Lancer s'ouvre`, JSON.stringify(env[1]));
      await pg.screenshot({ path: path.join(SORTIE, `verif-ok-${tag}.png`) });
      // V5 : retirer une paire de la file.
      await R(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-question="9103"]'); });
      await R(() => { const s2 = document.getElementById('vrm-badge').shadowRoot; const f = s2.querySelector('[data-geste-fermer]'); if (f) f.click(); });
      await pg.waitForTimeout(200);
      await R(() => { document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ann-geste="republier"]').click(); });
      await pg.waitForTimeout(400);
      await R(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-retirer="9103"]'); b.click(); });
      await pg.waitForTimeout(400);
      const v5 = await R(() => ({ lignes: Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-atelier-paire]')).map((x) => x.getAttribute('data-atelier-paire')), env: window.__envoyes.filter((m) => m.action === 'atelierVerifier').slice(-1)[0] }));
      dit(v5.lignes.join(',') === '9102,9104' && v5.env.tous.join(',') === '9102,9104', `V5 ${tag} « Retirer de la file » : la paire sort, la file est revérifiée`, JSON.stringify(v5));
      dit(!errs.length, `V6 ${tag} aucune erreur de page`, errs.join(' | '));
      await ctx.close();
    }
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ banc repub-verifier : ${ko} KO` : `\n✅ banc repub-verifier : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
