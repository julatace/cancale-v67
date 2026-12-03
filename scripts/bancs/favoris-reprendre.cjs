// ════════════════════════════════════════════════════════════════════════════
//  BANC « REPRENDRE L'ENVOI » — LA FENÊTRE DES MESSAGES AUX FAVORIS QUAND « TOUT ARRÊTER » EST POSÉ (3 déc., ext. 5.517)
//
//  Julien (capture, 5.501.0, Favoris) : « 0 sur 2 envoyés », l'article « En attente », la ligne « « Tout arrêter » est posé :
//  touche « Reprendre » » — et AUCUN bouton « Reprendre » dans la fenêtre (seulement « Mettre en pause » et « Tout arrêter »),
//  la page Vinted bloquée derrière. Il était coincé. Le VRAI vrm-ui.js + vrm-action.js (+ vrm-badge.js pour le panneau) sur
//  une page inventée, faux `chrome`, aucune donnée réelle. On juge (data-* et messages envoyés, jamais un libellé seul) :
//   R1. la fenêtre, drapeau posé : UN bouton plein « Reprendre … » ; ni « Tout arrêter » ni « Mettre en pause » ;
//   R2. le toucher envoie au fond `{ from:'vrm-badge', action:'toutArreter', on:false }` (la porte de `data-fav6-reprendre`),
//       puis la fenêtre redevient celle d'un envoi (le bouton de reprise disparaît) ;
//   R3. la ligne d'état : UNE phrase courte (≤ 4 mots), aucune consigne « touche … » sans le bouton ;
//   R4. la vignette : l'article réel (photo et titre de la rangée en cours) quand le fond n'a pas posé `item` ; rien de connu ⇒
//       ni vignette grise vide ni « Article » ;
//   P1. le panneau (Accueil), file retenue par « Tout arrêter » : « Reprendre l'envoi » à côté de la phrase, le toucher envoie
//       `on:false` ; plus de « Tout arrêter » en plein ;
//   G.  cibles ≥ 44 px, aucune erreur de page.
//  Captures : BANC_CAPTURES (sinon scripts/bancs/captures/favoris-reprendre). `BANC_RACINE=<arbre d'avant>` : rouge attendu.
// ════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const ICI = path.join(__dirname, '..', '..');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : ICI;
const EXT = path.join(RACINE, 'vinted-sync-extension');
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
const UI = lire('vrm-ui.js'), MOTS = lire('vrm-mots.js'), BADGE = lire('vrm-badge.js'), ACTION = lire('vrm-action.js');
const VERSION = JSON.parse(lire('manifest.json')).version;
const SORTIE = process.env.BANC_CAPTURES ? path.resolve(process.env.BANC_CAPTURES) : path.join(__dirname, 'captures', 'favoris-reprendre');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const T0 = Date.now(), MIN = 60000;
const PHOTO = 'https://images1.vinted.net/t/banc/photo.webp';
const IMG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#9a9a9a"/><rect x="14" y="30" width="52" height="22" rx="8" fill="#3a3a3a"/></svg>');
const PAGE = (nuit) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
  body{margin:0;font:15px/1.4 system-ui,sans-serif;background:${nuit ? '#121416' : '#fff'};color:${nuit ? '#e8e8e8' : '#171717'}}
  header{display:flex;align-items:center;height:64px;padding:0 24px;border-bottom:1px solid #8883}header b{font-size:26px;color:#007782;font-style:italic}
  main{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:18px;padding:24px}.it i{display:block;aspect-ratio:3/4;border-radius:6px;background:linear-gradient(160deg,#d9d4cc,#b7aea2)}
</style></head><body><header><b>Vinted</b></header><main>${Array.from({ length: 10 }, (_, i) => `<div class="it"><i></i><p>Article inventé ${i + 1}</p></div>`).join('')}</main></body></html>`;

async function page(nav, { nuit = true, largeur = 1512, hauteur = 900, mobile = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: nuit ? 'dark' : 'light', viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => (/vinted\.net|logo-vrm|\.svg|\.webp|\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/svg+xml', body: IMG }) : r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(nuit) })));
  await pg.goto('https://www.vinted.fr/?vrm=panneau&page=automatisations');
  return { ctx, pg, erreurs };
}
// Le faux `chrome` (mêmes formes que le vrai). `toutArreter` on:false ⇒ comme le fond : le drapeau levé, la file repart
// (l'attente `tout_arrete` disparaît de l'état de l'action, l'état du panneau suit).
async function monter(pg, { etat = null, action = null, fichiers }) {
  await pg.evaluate(({ e, act }) => {
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const ecoutes = []; let stock = { vrmActionEnCours: act || undefined };
    window.__envoyes = []; window.__etatAction = act; window.__etat = e;
    window.chrome = {
      runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e ? e.version : '5.406.0' }),
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'toutArreter') {
            if (msg.on === false) {
              if (window.__etatAction && window.__etatAction.attente === 'tout_arrete') window.__etatAction = Object.assign({}, window.__etatAction, { attente: '', prochain: Date.now() + 40000 });
              if (window.__etat && window.__etat.site && window.__etat.site.favoris && window.__etat.site.favoris.file) window.__etat.site.favoris.file.attente = null;
            }
            rep = { ok: true, on: msg.on === true, at: Date.now() };
          } else if (msg.action === 'etat' && msg.from === 'vrm-action') rep = { ok: true, action: window.__etatAction || null };
          else if (msg.action === 'etat') rep = window.__etat ? copie(window.__etat) : null;
          else if (msg.action === 'carteListes') rep = { ok: true, compte: { nom: 'compte_banc' }, annonces: { liste: [], total: 0 }, ventes: { liste: [], total: 0 }, autres: [] };
          else if (msg.action === 'numeros') rep = { ok: true, items: {} };
          setTimeout(() => cb && cb(rep), 0);
        } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb(copie(stock)), 0); return Promise.resolve(copie(stock)); }, set: (o, cb) => { stock = Object.assign(stock, o); if (cb) setTimeout(cb, 0); return Promise.resolve(); } },
        onChanged: { addListener: (f) => ecoutes.push(f) } },
    };
  }, { e: etat, act: action });
  for (const f of fichiers) {
    const src = { ui: UI, mots: MOTS, badge: BADGE, action: ACTION }[f];
    await pg.evaluate((js) => { const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); }, src);
  }
  await pg.waitForTimeout(400);
}
const OUVRIR_OMBRES = () => { const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { const r = o.call(this, Object.assign({}, x, { mode: 'open' })); this.__ombre = r; return r; }; };

const NIKE = 'Nike Air Max 90 noires 42', ADI = 'Adidas Samba blanches 41';
const baseA = (o) => Object.assign({ v: 1, actif: true, sorte: 'favoris', uid: '424242', debut: T0 - 4 * MIN, fait: 0, total: 2, pas: 0, enCours: false, prochain: null, quoi: '', attente: 'tout_arrete',
  verification: false, robot: false, item: {}, suivants: [], maj: Date.now() }, o);
const ETATS = {
  // Ce que montrait sa capture : la file retenue, `item` pas posé par le fond, deux rangées « En attente ».
  arreteLignes: () => baseA({ lignes: [{ id: '7001', photo: PHOTO, titre: NIKE, etat: 'attente' }, { id: '7002', photo: PHOTO, titre: ADI, etat: 'attente' }] }),
  // Rien de connu de l'article (ni photo ni titre) : ni vignette vide ni « Article ».
  arreteInconnu: () => baseA({ lignes: [{ id: '7001', etat: 'attente' }, { id: '7002', etat: 'attente' }] }),
};
const MESURE = () => {
  const h = document.getElementById('vrm-action'); const r = h && h.shadowRoot; if (!r) return null;
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const bt = Array.from(r.querySelectorAll('button')).filter(vis);
  const cours = r.querySelector('.fav-cours');
  const etape = r.querySelector('[data-fav-etape]');
  return {
    boutons: bt.map((b) => ({ t: b.textContent.trim(), plein: b.classList.contains('vu-plein'), arreter: b.hasAttribute('data-arreter'), pause: b.hasAttribute('data-pause-apres'), reprendreTout: b.hasAttribute('data-fav-tout-reprendre') })),
    etape: etape ? etape.textContent.replace(/\s+/g, ' ').trim() : null,
    cours: cours ? { ph: !!cours.querySelector('.ph'), img: (cours.querySelector('img') || {}).src || '', texte: cours.textContent.replace(/\s+/g, ' ').trim() } : null,
    cibles: bt.map((b) => { const x = b.getBoundingClientRect(); return { t: b.textContent.trim().slice(0, 30), h: Math.round(x.height) }; }).filter((x) => x.h < 44),
  };
};

(async () => {
  fs.mkdirSync(SORTIE, { recursive: true });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  try {
    for (const [largeur, hauteur, mobile, nuit] of [[1512, 900, false, true], [1512, 900, false, false], [390, 844, true, true]]) {
      const tag = `${largeur}-${nuit ? 'sombre' : 'clair'}`;
      // ── La fenêtre ──
      for (const nom of Object.keys(ETATS)) {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        await monter(pg, { action: ETATS[nom](), fichiers: ['ui', 'action'] });
        await pg.waitForTimeout(500);
        await cap(pg, `fenetre-${nom}-${tag}`);
        const m = await pg.evaluate(MESURE);
        console.log(`\nFenêtre · ${nom} · ${tag}`);
        if (!m) { dit(false, 'la fenêtre est dessinée'); await ctx.close(); continue; }
        const pleins = m.boutons.filter((b) => b.plein), rep = m.boutons.filter((b) => /Reprendre/.test(b.t));
        dit(rep.length === 1 && pleins.length === 1 && /Reprendre/.test(pleins[0].t), 'R1 · UN bouton plein « Reprendre … » dans la fenêtre', JSON.stringify(m.boutons));
        dit(!m.boutons.some((b) => b.arreter || /Tout arrêter/.test(b.t)) && !m.boutons.some((b) => b.pause || /pause/i.test(b.t)), 'R1 · ni « Tout arrêter » ni « Mettre en pause » pendant l’arrêt', JSON.stringify(m.boutons.map((b) => b.t)));
        const mots = (m.etape || '').split(/\s+/).filter(Boolean).length;
        dit(!!m.etape && mots <= 4 && !/touche/i.test(m.etape), `R3 · la ligne d’état : « ${m.etape} » (≤ 4 mots, aucune consigne sans bouton)`);
        if (nom === 'arreteLignes') dit(!!m.cours && !m.cours.ph && /vinted\.net/.test(m.cours.img) && m.cours.texte.includes(NIKE), 'R4 · la vignette montre l’article réel (photo et titre de la rangée)', JSON.stringify(m.cours));
        if (nom === 'arreteInconnu') dit(!!m.cours && !m.cours.ph && !m.cours.img && !/(^|\s)Article(\s|$)/.test(m.cours.texte), 'R4 · rien de connu ⇒ ni vignette grise vide ni « Article »', JSON.stringify(m.cours));
        dit(!m.cibles.length, 'G · cibles ≥ 44 px', JSON.stringify(m.cibles));
        // R2 : SON toucher.
        if (rep.length) {
          await pg.evaluate(() => { const r = document.getElementById('vrm-action').shadowRoot; const b = Array.from(r.querySelectorAll('button')).find((x) => /Reprendre/.test(x.textContent)); b.click(); });
          await pg.waitForTimeout(1800);
          const env = await pg.evaluate(() => window.__envoyes.filter((x) => x.action === 'toutArreter'));
          dit(env.length === 1 && env[0].from === 'vrm-badge' && env[0].on === false, 'R2 · le toucher envoie { from:vrm-badge, action:toutArreter, on:false } une fois', JSON.stringify(env));
          const apres = await pg.evaluate(MESURE);
          await cap(pg, `fenetre-${nom}-apres-${tag}`);
          dit(!!apres && !apres.boutons.some((b) => /Reprendre/.test(b.t)) && apres.etape && !/arrêt/i.test(apres.etape), 'R2 · ensuite la fenêtre redevient celle de l’envoi (la file repart)', JSON.stringify(apres && { b: apres.boutons.map((b) => b.t), e: apres.etape }));
        } else dit(false, 'R2 · aucun bouton « Reprendre » à toucher');
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
      // ── Le panneau : la file retenue par « Tout arrêter » ──
      {
        const { ctx, pg, erreurs } = await page(nav, { nuit, largeur, hauteur, mobile });
        await pg.evaluate(OUVRIR_OMBRES);
        const e = { ok: true, plateforme: 'vinted', capte: true, version: VERSION, code: VERSION, vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true },
          site: { id: '424242', nom: 'compte_banc', choix: 'oui', jauge: { h: 0, maxH: 50, j: 0, maxJ: 182, complet: true },
            favoris: { file: { uid: '424242', actif: true, total: 2, file: { total: 2, envoyes: 0, attente: 2 }, prochain: null, quoi: '', attente: 'tout_arrete' } } },
          flux: { okAt: T0 - MIN }, liens: [], capteCoupe: false, secu: { niveau: 'ok', texte: 'Calme', arrete: false }, toutArrete: true,
          capture: { k: 'ok', n: 0, phrase: 'Bordereaux : tous récupérés', geste: '' }, maj: null };
        await monter(pg, { etat: e, fichiers: ['ui', 'mots', 'badge'] });
        const b = await pg.evaluate(() => { const h = document.getElementById('vrm-badge'); const x = h.shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
        if (mobile) await pg.touchscreen.tap(b.x, b.y); else await pg.mouse.click(b.x, b.y);
        await pg.waitForTimeout(600);
        const p = await pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const s = r.querySelector('[data-fav="encours"]'); if (!s) return null; s.scrollIntoView({ block: 'center' });
          return { t: s.textContent.replace(/\s+/g, ' ').trim(), boutons: Array.from(s.querySelectorAll('button')).map((x) => ({ t: x.textContent.trim(), plein: x.classList.contains('vu-plein') })) }; });
        await cap(pg, `panneau-${tag}`);
        console.log(`\nPanneau · file retenue · ${tag}`);
        const rp = p ? p.boutons.filter((x) => /Reprendre/.test(x.t)) : [];
        dit(rp.length === 1 && rp[0].plein && !p.boutons.some((x) => x.plein && /Tout arrêter/.test(x.t)), 'P1 · « Reprendre l’envoi » à côté de la phrase, plus de « Tout arrêter » en plein', JSON.stringify(p));
        if (rp.length) {
          await pg.evaluate(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-fav="encours"]'); Array.from(s.querySelectorAll('button')).find((x) => /Reprendre/.test(x.textContent)).click(); });
          await pg.waitForTimeout(900);
          const env = await pg.evaluate(() => window.__envoyes.filter((x) => x.action === 'toutArreter'));
          dit(env.length === 1 && env[0].on === false, 'P1 · le toucher envoie toutArreter on:false', JSON.stringify(env));
        }
        dit(!erreurs.length, 'G · aucune erreur de page', erreurs.join(' | '));
        await ctx.close();
      }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s) · captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
