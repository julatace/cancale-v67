// ════════════════════════════════════════════════════════════════════════
//  BANC « REPUBLIER SANS RISQUE » (29 nov., ext. 5.464.0, `repubsansrisque`) — le VRAI vrm-badge.js + vrm-ui.js sur une
//  fausse page vinted.fr ; le faux `chrome` répond avec les FORMES de background.js (`carteListes` : `atelier`,
//  `repubAFinir`). Données INVENTÉES. 390 × 844 au doigt (Orion), 390 sombre, 1512. On juge :
//   A. l'atelier : chaque paire dit son état en clair — « En ligne ✓ », « En cours : brouillon », « Arrêtée après :
//      suppression » + « Plus visible sur Vinted : reprends-la », « À faire » ; « Reprendre » sur la paire arrêtée,
//      le SEUL bouton plein de la liste ; un toucher envoie `atelierReprendre`, un second pendant ne repart pas ;
//   B. « Republications à finir · 2 » (hors atelier) : chacune son étape et SON « Reprendre » (`repubReprendre`), la
//      cachée d'abord ; le retour « Reprise : en ligne ✓ » dit ;
//   cibles ≥ 44 px, aucun débordement, aucune erreur de page. Captures (BANC_CAPTURES) à REGARDER.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (rien de tout ça n'existe).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'republier-a-finir') : path.join(require('os').tmpdir(), 'banc-republier-a-finir');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 300) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };
const MIN = 60000, T0 = Date.now();
const img = (c) => `https://images1.vinted.net/banc/${c}.jpg`;
const TITRES = ['Nike Air Max 90 blanches taille 42', 'Adidas Samba OG noires 40', 'New Balance 550 crème 41', 'Asics Gel-Kayano 14 argent 43', 'Puma Suede bleu 39'];
const ANN = TITRES.map((titre, i) => ({ id: String(7000000 + i), titre, prix: 75 + i * 5, photo: img('a' + i), num: String(120 + i), statut: 'en_vente' }));
const ATELIER = { v: 1, etat: 'arretee', uid: '111', ids: ['7000000', '7000001', '7000002', '7000003'], i: 1, espacement: { mode: 'fixe', min: 2, max: 2 }, prochain: T0,
  paires: { 7000000: { etape: 'fait', at: T0 - 20 * MIN, nouvelId: '7100000' }, 7000001: { etape: 'arret', at: T0 - 2 * MIN, code: 'tout-arrete', derniere: 'supprimee', cachee: true, raison: '« Tout arrêter » a été touché.' } } };
const A_FINIR = [{ id: '7000004', titre: TITRES[4], num: '124', derniere: 'brouillon', enVol: 'suppression', cachee: false, geste: 'reprendre', maj: T0 - 30 * MIN },
  { id: '7000009', titre: 'Converse Chuck 70 noires 44', num: '88', derniere: 'supprimee', enVol: '', cachee: true, geste: 'reprendre', maj: T0 - 90 * MIN, photo: img('c9') },
  // 21 déc. : « prouvée » à lire, mais l'article est lu EN VENTE dans le dressing ⇒ rien à montrer.
  { id: '7000003', titre: TITRES[3], num: '123', derniere: 'supprimee', enVol: '', cachee: true, geste: 'reprendre', maj: T0 - 60 * MIN }];
const listes = () => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: ANN, nTous: ANN.length, statuts: { en_vente: 5, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null,
  atelier: ATELIER, repubAFinir: [A_FINIR[1], A_FINIR[0], A_FINIR[2]] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.464.0', code: '5.464.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
// L'action en cours (la paire 7000002 au brouillon) : ce que l'écran plein publie (`modif.preuves`).
const ACTION = { v: 1, maj: T0, actif: true, enCours: true, sorte: 'republier', uid: '111', item: { id: '7000002' }, modif: { id: '7000002', sorte: 'republier', preuves: { coffre: T0 - MIN } } };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8sPfefwAHiQM0TP3mWgAAAABJRU5ErkJggg==', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, orion = false, enCours = false, sansAtelier = false, aFinir = undefined }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, orion ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 Orion/1.0' } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Annonce…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/items/7000000-nike-air-max-90');
  const L = listes(); if (sansAtelier) L.atelier = null; if (aFinir !== undefined) L.repubAFinir = aFinir; if (enCours) { L.atelier = JSON.parse(JSON.stringify(ATELIER)); L.atelier.etat = 'cours'; L.atelier.paires['7000002'] = { etape: 'cours', at: T0 }; }
  await pg.evaluate(({ e, js, ui, L, act }) => {
    window.__envoyes = [];
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, f) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'repubReprendre') rep = { ok: true, etape: 'fait', nouvelId: '7200000' };
          // la reprise de l'atelier prend du temps : la réponse est TENUE (un second toucher pendant ne doit rien envoyer)
          if (msg.action === 'atelierReprendre') { window.__tenue = () => f && f({ ok: true }); return; }
          setTimeout(() => f && f(rep), 0);
        } },
      storage: { local: { get: (k, f) => { const o = { vrmActionEnCours: act }; if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, L, act: ACTION });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(500);
};
const clic = async (pg, sel) => { const ok2 = await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel); await pg.waitForTimeout(300); return ok2; };
const defiler = async (pg, sel) => { await pg.evaluate((s) => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (el) el.scrollIntoView({ block: 'center' }); }, sel); await pg.waitForTimeout(250); };
const mesure = (pg, sel) => pg.evaluate((sel) => {
  const r = document.getElementById('vrm-badge').shadowRoot;
  const zone = r.querySelector(sel);
  const vis = (el) => { if (!el || !el.getClientRects().length) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const petits = [];
  if (zone) for (const el of zone.querySelectorAll('button, a[href]')) { if (!vis(el)) continue; const b = el.getBoundingClientRect(); if (b.height < 43.5 || b.width < 43.5) petits.push(Math.round(b.width) + 'x' + Math.round(b.height) + ':' + el.innerText.slice(0, 20)); }
  const debords = [r.querySelector('.carte'), r.querySelector('.corps6'), zone].filter((x) => x && vis(x) && x.scrollWidth > x.clientWidth + 1).map((x) => x.className);
  return { la: !!zone && vis(zone), texte: zone ? zone.innerText : '', petits, debords };
}, sel);
const ligne = (pg, sel) => pg.evaluate((s) => { const r = document.getElementById('vrm-badge').shadowRoot; const l = r.querySelector(s); if (!l) return null; return { texte: l.innerText.replace(/\s+/g, ' '), plein: [...l.querySelectorAll('button.vu-plein')].length, boutons: [...l.querySelectorAll('button')].map((b) => b.innerText.trim()), cachee: l.hasAttribute('data-cachee'), derniere: l.getAttribute('data-derniere') }; }, sel);
const envoyes = (pg) => pg.evaluate(() => window.__envoyes.map((m) => ({ action: m.action, id: m.id })));

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  const jeux = [['390-orion', { largeur: 390, hauteur: 844, mobile: true, orion: true }], ['390-sombre', { largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }], ['1512', { largeur: 1512, hauteur: 900 }]];
  try {
    for (const [T, o] of jeux) {
      console.log(`\n${T}`);
      await essaie(T + ' A', async () => {
        const t = await ouvrir(nav, { ...o, enCours: true });
        await montrer(t.pg, o.mobile);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await t.pg.waitForTimeout(400);
        await t.pg.evaluate(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat] details'); if (d) d.open = true; });   // 30 déc. (<serie-une-place>) : les rangées vivent dans le détail
        const f = await ligne(t.pg, '[data-atelier-etape="7000000:fait"]');
        const a = await ligne(t.pg, '[data-atelier-etape="7000001:arret"]');
        const c = await ligne(t.pg, '[data-atelier-etape="7000002:cours"]');
        const w = await ligne(t.pg, '[data-atelier-etape="7000003:attente"]');
        dit(f && /En ligne ✓/.test(f.texte), `${T} · A : la paire faite dit « En ligne ✓ »`, JSON.stringify(f));
        dit(c && /En cours : brouillon/.test(c.texte), `${T} · A : la paire en cours dit « En cours : brouillon » (la première étape pas prouvée)`, JSON.stringify(c));
        dit(a && /Arrêtée après : suppression/.test(a.texte) && /Plus visible sur Vinted : reprends-la/.test(a.texte) && a.cachee && a.plein === 1 && a.boutons.includes('Reprendre'), `${T} · A : la paire arrêtée dit « Arrêtée après : suppression », « Plus visible sur Vinted », et « Reprendre » plein`, JSON.stringify(a));
        dit(w && /À faire/.test(w.texte), `${T} · A : la paire pas commencée dit « À faire »`, JSON.stringify(w));
        const pleins = await t.pg.evaluate(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-atelier-etat] button.vu-plein, [data-repub-afinir-liste] button.vu-plein')].map((b) => { const l = b.closest('[data-atelier-etape],[data-repub-afinir]'); return l ? (l.getAttribute('data-atelier-etape') || 'afinir') : '?'; }));
        dit(pleins.length === 1 && pleins[0] === '7000001:arret', `${T} · A : UN seul bouton plein à l’écran (la paire arrêtée de l’atelier ; « À finir » en simple)`, JSON.stringify(pleins));
        const m = await mesure(t.pg, '[data-atelier-etat]');
        dit(!m.petits.length && !m.debords.length, `${T} · A : cibles ≥ 44 px, aucun débordement`, JSON.stringify([m.petits, m.debords]));
        await defiler(t.pg, '[data-atelier-etape="7000001:arret"]'); await cap(t.pg, `${T}-atelier-etats`);
        await clic(t.pg, '[data-atelier-reprendre="7000001"]');
        await clic(t.pg, '[data-atelier-reprendre="7000001"]');
        const e = (await envoyes(t.pg)).filter((x) => x.action === 'atelierReprendre');
        dit(e.length === 1 && e[0].id === '7000001', `${T} · A : « Reprendre » envoie SA reprise une fois (le second toucher pendant ne repart pas)`, JSON.stringify(e));
        dit(!t.erreurs.length, `${T} · A : aucune erreur de page`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
      await essaie(T + ' B', async () => {
        const t = await ouvrir(nav, { ...o, sansAtelier: true });
        await montrer(t.pg, o.mobile);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await t.pg.waitForTimeout(400);
        const m = await mesure(t.pg, '[data-repub-afinir-liste]');
        // 21 déc. (Julien : « on voit même pas l'annonce que c'est… on peut même pas marquer non… propose pas ça, sauf si c'est
        //    vraiment vrai ») <repub-afinir-preuve> : UNE carte pour la seule republication PROUVÉE pas finie (7000009) ; ni la
        //    paire dont l'ancienne est encore en ligne (7000004), ni celle lue EN VENTE (7000003). L'article nommé : photo, titre,
        //    compte ; « Reprendre » et « Non, laisser ».
        const c = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const z = r.querySelector('[data-repub-afinir-liste]'); if (!z) return null;
          return { n: z.getAttribute('data-repub-afinir-liste'), ids: [...z.querySelectorAll('[data-repub-afinir]')].map((x) => x.getAttribute('data-repub-afinir')), titre: (z.querySelector('[data-afin7-phrase]') || {}).textContent || '',
            article: (z.querySelector('[data-rs8-titre-article]') || {}).textContent || '', compte: (z.querySelector('[data-rs8-compte]') || {}).textContent || '', photo: !!z.querySelector('.rs8-ph img'),
            boutons: [...z.querySelectorAll('button')].map((b) => b.textContent.trim()), plein: z.querySelectorAll('button.vu-plein').length, pleinEcran: [...r.querySelectorAll('button.vu-plein')].filter((b) => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden').length, details: z.querySelectorAll('details').length }; });
        dit(m.la && c && c.ids.join(',') === '7000009' && /^Cet article n’est plus en ligne$/.test(c.titre) && /Converse Chuck 70 noires 44/.test(c.article) && c.compte === 'shop_sophie' && c.photo && c.boutons.join('|') === 'Reprendre|Non, laisser' && c.pleinEcran === 1 && c.details === 0,
          `${T} : B : seule la republication PROUVÉE est montrée, l'article nommé (photo, titre, compte), « Reprendre » + « Non, laisser »`, JSON.stringify(c));
        dit(!m.petits.length && !m.debords.length, `${T} : B : cibles ≥ 44 px, aucun débordement`, JSON.stringify([m.petits, m.debords]));
        // 22 déc. : la carte de l'action en cours nomme l'article (l'état de l'action ne porte que SON identifiant) : N° + titre
        //    des listes lues, par identité — jamais « — ».
        const cours = await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-modif6-cours]'); return z ? { id: z.getAttribute('data-modif6-cours'), texte: z.innerText.replace(/\s+/g, ' ').trim(), img: !!z.querySelector('img') } : null; });
        dit(cours && cours.id === '7000002' && /122/.test(cours.texte) && cours.texte.includes(TITRES[2]) && cours.img, `${T} : B : l'article en cours nommé (N° 122, « ${TITRES[2]} », sa photo), jamais « — »`, JSON.stringify(cours));
        await defiler(t.pg, '[data-repub-afinir-liste]'); await cap(t.pg, `${T}-a-finir`);
        await clic(t.pg, '[data-repub-reprendre="7000009"]');
        await t.pg.waitForTimeout(500);
        const e = (await envoyes(t.pg)).filter((x) => x.action === 'repubReprendre');
        const st = await mesure(t.pg, '[data-repub-afinir-etat]');
        dit(e.length === 1 && e[0].id === '7000009' && st.la, `${T} : B : « Reprendre » reprend CET article, le retour est dit`, JSON.stringify({ e, st: st.texte }));
        await clic(t.pg, '[data-repub-laisser="7000009"]');
        await t.pg.waitForTimeout(400);
        const e2 = (await envoyes(t.pg)).filter((x) => x.action === 'repubLaisser');
        const reste = await t.pg.evaluate(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-repub-afinir="7000009"]'));
        const conf = await t.pg.evaluate(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[role="alertdialog"], .confirm6, [data-confirmer]'));
        dit(e2.length === 1 && e2[0].id === '7000009' && !reste && !conf, `${T} : B : « Non, laisser » écarte CET article pour de bon, sans confirmation`, JSON.stringify({ e2, reste, conf }));
        dit(!t.erreurs.length, `${T} · B : aucune erreur de page`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
      await essaie(T + ' C', async () => {
        for (const [nom, af] of [['pas su', null], ['rien de prouvé', [A_FINIR[0], A_FINIR[2]]]]) {
          const t = await ouvrir(nav, { ...o, sansAtelier: true, aFinir: af });
          await montrer(t.pg, o.mobile);
          await clic(t.pg, '[data-onglet-b="annonces"]');
          await t.pg.waitForTimeout(400);
          const la = await t.pg.evaluate(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-repub-afinir-liste], [data-repub-afinir]'));
          dit(!la && !t.erreurs.length, `${T} : C : ${nom} ⇒ aucune carte « pas finie »`, String(la));
          await t.ctx.close();
        }
      });
    }
  } finally { await nav.close(); }
  console.log(`\nCaptures : ${SORTIE}\n${ko ? '❌' : '✅'} banc republier-a-finir : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
