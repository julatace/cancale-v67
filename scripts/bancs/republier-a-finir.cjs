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
const ANN = TITRES.map((titre, i) => ({ id: String(7000000 + i), titre, prix: 75 + i * 5, photo: img('a' + i), num: String(120 + i) }));
const ATELIER = { v: 1, etat: 'arretee', uid: '111', ids: ['7000000', '7000001', '7000002', '7000003'], i: 1, espacement: { mode: 'fixe', min: 2, max: 2 }, prochain: T0,
  paires: { 7000000: { etape: 'fait', at: T0 - 20 * MIN, nouvelId: '7100000' }, 7000001: { etape: 'arret', at: T0 - 2 * MIN, code: 'tout-arrete', derniere: 'supprimee', cachee: true, raison: '« Tout arrêter » a été touché.' } } };
const A_FINIR = [{ id: '7000004', titre: TITRES[4], num: '124', derniere: 'brouillon', enVol: 'suppression', cachee: false, geste: 'reprendre', maj: T0 - 30 * MIN },
  { id: '7000009', titre: 'Converse Chuck 70 noires 44', num: '88', derniere: 'supprimee', enVol: '', cachee: true, geste: 'reprendre', maj: T0 - 90 * MIN }];
const listes = () => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: ANN, nTous: ANN.length, statuts: { en_vente: 5, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null,
  atelier: ATELIER, repubAFinir: [A_FINIR[1], A_FINIR[0]] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.464.0', code: '5.464.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
// L'action en cours (la paire 7000002 au brouillon) : ce que l'écran plein publie (`modif.preuves`).
const ACTION = { v: 1, maj: T0, actif: true, enCours: true, sorte: 'republier', uid: '111', item: { id: '7000002' }, modif: { id: '7000002', sorte: 'republier', preuves: { coffre: T0 - MIN } } };
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8sPfefwAHiQM0TP3mWgAAAABJRU5ErkJggg==', 'base64');

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, orion = false, enCours = false, sansAtelier = false }) {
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
  const L = listes(); if (sansAtelier) L.atelier = null; if (enCours) { L.atelier = JSON.parse(JSON.stringify(ATELIER)); L.atelier.etat = 'cours'; L.atelier.paires['7000002'] = { etape: 'cours', at: T0 }; }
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
        // 5.478 (Julien, 1er déc.) : UNE ligne compacte « N paires hors ligne · Remettre en ligne », UN bouton pour toutes ;
        //    le détail de chaque paire (étape, cachée, réponse pas lue) se déplie, sans couleur.
        // (16 déc.) La phrase dit « article » et « republication pas finie » depuis le 12 déc. (vrm-ui.js rs7_hors_1) : on juge
        //    le compte (1 hors ligne, 1 à finir), pas l'orthographe du milieu.
        const ligne7 = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const z = r.querySelector('[data-repub-afinir-liste]'); if (!z) return null;
          const b = z.querySelector('[data-repub-tout]'); return { phrase: (z.querySelector('[data-afin7-phrase]') || {}).textContent || '', bouton: b ? b.textContent.trim() : '', ordre: b ? b.getAttribute('data-repub-tout') : '', plein: z.querySelectorAll('button.vu-plein').length, ambre: z.querySelectorAll('[data-ton="ambre"]').length }; });
        dit(m.la && ligne7 && /^1 article hors ligne\b.*· 1 à finir$/.test(ligne7.phrase) && ligne7.bouton === 'Remettre en ligne' && ligne7.ordre === '7000009,7000004' && ligne7.plein === 1 && ligne7.ambre === 0, `${T} : B : une ligne « 1 article hors ligne · … · 1 à finir » (rs7_hors_1, libellé du 12 déc.), UN bouton plein « Remettre en ligne » (la cachée d'abord), aucun ambre`, JSON.stringify(ligne7));
        await t.pg.evaluate(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-afin7-detail]'); if (d) d.open = true; });
        const l1 = await ligne(t.pg, '[data-repub-afinir="7000009"]'), l2 = await ligne(t.pg, '[data-repub-afinir="7000004"]');
        dit(l1 && l1.cachee && /Arrêtée après : suppression/.test(l1.texte) && /Plus visible sur Vinted/.test(l1.texte) && l2 && /Arrêtée après : brouillon/.test(l2.texte) && /Réponse de Vinted pas lue/.test(l2.texte), `${T} : B : le détail (déplié) dit l'étape de chacune et « Réponse de Vinted pas lue »`, JSON.stringify([l1, l2]));
        dit(!m.petits.length && !m.debords.length, `${T} : B : cibles ≥ 44 px, aucun débordement`, JSON.stringify([m.petits, m.debords]));
        await defiler(t.pg, '[data-repub-afinir-liste]'); await cap(t.pg, `${T}-a-finir`);
        await clic(t.pg, '[data-repub-tout]');
        await t.pg.waitForTimeout(800);
        const e = (await envoyes(t.pg)).filter((x) => x.action === 'repubReprendre');
        const st = await mesure(t.pg, '[data-repub-afinir-etat]');
        dit(e.length === 2 && e[0].id === '7000009' && e[1].id === '7000004' && /en ligne ✓/.test(st.texte), `${T} : B : « Remettre en ligne » reprend chacune par SA reprise, l'une après l'autre (la cachée d'abord), puis « en ligne ✓ »`, JSON.stringify({ e, st: st.texte }));
        await defiler(t.pg, '[data-repub-afinir-etat]'); await cap(t.pg, `${T}-a-finir-repris`);
        dit(!t.erreurs.length, `${T} · B : aucune erreur de page`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\nCaptures : ${SORTIE}\n${ko ? '❌' : '✅'} banc republier-a-finir : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
