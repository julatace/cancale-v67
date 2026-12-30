// ════════════════════════════════════════════════════════════════════════
//  BANC « SÉRIE REPUBLIER : NOMS ET ARRÊT SUR UNE PHOTO » (29 déc., <photo-repub-regle>) — le VRAI vrm-badge.js + vrm-ui.js
//  sur une fausse page vinted.fr ; le faux `chrome` rend la FORME de `carteListes.atelier`. Données INVENTÉES.
//  Photo de Julien (20:04) : « Tâches · 5/6 terminée(s) », quatre rangées nommées par un identifiant brut, et sur le 6ᵉ article
//  « n'a pas accepté la photo 12 (0) » + « Arrêtée avant de commencer » alors que la sauvegarde était faite. On juge :
//   S1 · aucune rangée n'écrit un identifiant d'annonce ; chacune est nommée par IDENTITÉ (l'annonce née, le nom rangé,
//        l'ancienne lue) ; rien de su ⇒ « Annonce republiée » (+ sa vignette si elle est rangée) ;
//   S2 · le 6ᵉ article : la phrase, l'étiquette et le bouton viennent du MÊME arrêt — « n'a pas répondu … photo 12 »,
//        « Arrêtée à l'envoi des photos », « Reprendre » ; jamais « avant de commencer », jamais « n'a pas accepté » ;
//   S3 · l'en-tête compte des ARTICLES (« Republication · 5/6 articles terminés »), pas des « tâches » (la pastille du bas
//        compte les gestes de la file) ;
//   cibles ≥ 44 px, aucun débordement, aucune erreur de page. Captures à REGARDER (390 Orion, 390 sombre, 1512).
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu.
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'republier-photo-serie') : path.join(require('os').tmpdir(), 'banc-republier-photo-serie');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 300) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };
const MIN = 60000, T0 = Date.now();
const img = (c) => `https://images1.vinted.net/banc/${c}.jpg`;
const ID = (k) => String(10925459603 + k * 7919);
const NOUV = (k) => String(11363188000 + k);
const PHOTO_SEULE = img('seule');
// L'ancienne annonce n'est plus lue (supprimée) ; ce que l'écran sait, par IDENTITÉ seulement :
//   0 : l'annonce NÉE (nouvelId) est dans le dressing · 1 : le nom rangé au lancement (noms) · 2 : rien du tout
//   3 : seulement la vignette rangée · 4 : l'ancienne encore lue · 5 : arrêtée sur la photo 12 (code `photo-sans-reponse`).
// 0 : l'annonce NÉE est lue SANS N° encore (le N° reporté n'est pas encore rangé) : le N° de l'ancienne (nom rangé) s'affiche tout de suite.
const ANN = [{ id: NOUV(0), titre: 'Nike Air Max 1 lemonade jaune 43', prix: 70, photo: img('n0'), num: '', statut: 'en_vente' },
  { id: ID(4), titre: 'Nike P-6000 noir 39', prix: 65, photo: img('a4'), num: '277', statut: 'en_vente' }];
const TITRE_SOSIE = 'Adidas Handball Spezial vert 38';   // un titre identique ailleurs : jamais pris pour une autre
const IDS = [0, 1, 2, 3, 4, 5].map(ID);
const MIN_ = 60000;
const ATELIER = { v: 1, etat: 'arretee', uid: '111', ids: IDS, i: 5, espacement: { mode: 'fixe', min: 2, max: 2 }, prochain: T0, finLe: T0,
  noms: { [ID(0)]: { titre: '', num: '281', photo: '' }, [ID(1)]: { titre: TITRE_SOSIE, num: '284', photo: img('n1') }, [ID(3)]: { titre: '', num: '', photo: PHOTO_SEULE }, [ID(5)]: { titre: 'Adidas Handball Spezial chunky Brown 35,5', num: '269', photo: img('n5') } },
  paires: Object.assign({}, ...[0, 1, 2, 3, 4].map((k) => ({ [ID(k)]: { etape: 'fait', at: T0 - (40 - k * 5) * MIN_, nouvelId: NOUV(k) } })),
    { [ID(5)]: { etape: 'arret', at: T0 - MIN_, code: 'photo-sans-reponse', derniere: 'coffre', preuves: { coffre: T0 - 2 * MIN_ },
      raison: "Vinted n'a pas répondu à l'envoi de la photo 12 (deux essais) — rien n'a été créé ni supprimé, ton annonce est intacte. Touche « Reprendre »." } }),
  arret: { id: ID(5), code: 'photo-sans-reponse' } };
const A_FINIR = [];
const listes = () => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: ANN, nTous: ANN.length, statuts: { en_vente: 5, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null,
  atelier: ATELIER, repubAFinir: [] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.464.0', code: '5.464.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
// L'action en cours (la paire 7000002 au brouillon) : ce que l'écran plein publie (`modif.preuves`).
const ACTION = null;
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
  await pg.goto('https://www.vinted.fr/inbox');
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
      await essaie(T, async () => {
        const t = await ouvrir(nav, o);
        await montrer(t.pg, o.mobile);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await t.pg.waitForTimeout(400);
        await t.pg.evaluate(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat] details'); if (d) d.open = true; });   // 30 déc. (<serie-une-place>) : les rangées vivent dans le détail
        const r = await t.pg.evaluate((ids) => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat]'); if (!z) return null;
          const rangs = ids.map((id) => { const l = z.querySelector(`[data-atelier-etape^="${id}:"]`); return l ? { id, texte: l.innerText.replace(/\s+/g, ' ').trim(), b: (l.querySelector('b') || {}).textContent || '', img: !!l.querySelector('img[data-rs-vignette]'), boutons: [...l.querySelectorAll('button')].map((x) => x.textContent.trim()) } : { id, absente: true }; });
          return { tete: (z.querySelector('.rq9-sur') || {}).textContent || '', taches: z.getAttribute('data-taches'), rangs, tout: z.innerText }; }, IDS);
        if (!r) { dit(false, `${T} · la série est affichée`); await t.ctx.close(); return; }
        const nus = r.rangs.filter((x) => x.absente || /\b\d{8,15}\b/.test(x.texte));
        dit(!nus.length && !/\b\d{8,15}\b/.test(r.tout), `${T} · S1 aucune rangée n’écrit un identifiant d’annonce`, JSON.stringify(nus));
        const [a, b, c, d, e, f] = r.rangs;
        dit(/281/.test(a.texte) && a.b.includes('Nike Air Max 1 lemonade'), `${T} · S1 l’annonce NÉE (nouvelId), lue sans N° encore, montre tout de suite le N° de l’ancienne (281)`, JSON.stringify(a));
        dit(r.rangs.slice(0, 5).every((x) => /En ligne ✓/.test(x.texte) && !/refus|pas accepté|n'a pas répondu/i.test(x.texte)), `${T} · S1 une republication réussie dit « En ligne ✓ », jamais un refus`, JSON.stringify(r.rangs.slice(0, 5).map((x) => x.texte)));
        dit(/284/.test(b.texte) && b.b.includes(TITRE_SOSIE), `${T} · S1 le nom rangé au lancement nomme la rangée (N°284)`, JSON.stringify(b));
        dit(c.b.trim() === 'Annonce republiée' && !c.img, `${T} · S1 rien de su ⇒ « Annonce republiée »`, JSON.stringify(c));
        dit(d.b.trim() === 'Annonce republiée' && d.img, `${T} · S1 seulement la vignette ⇒ « Annonce republiée » + la vignette`, JSON.stringify(d));
        dit(/277/.test(e.texte) && e.b.includes('Nike P-6000'), `${T} · S1 l’ancienne encore lue nomme la rangée (N°277)`, JSON.stringify(e));
        dit(/269/.test(f.texte) && /n'a pas répondu à l'envoi de la photo 12/.test(f.texte) && /Arrêtée à l’envoi des photos/.test(f.texte) && f.boutons.includes('Reprendre'), `${T} · S2 le 6ᵉ article : « n’a pas répondu … photo 12 », « Arrêtée à l’envoi des photos », « Reprendre »`, JSON.stringify(f));
        dit(!/avant de commencer/i.test(r.tout) && !/pas accepté/i.test(r.tout), `${T} · S2 jamais « avant de commencer » ni « n’a pas accepté » (la sauvegarde est faite)`, r.tout.slice(0, 400));
        dit(r.taches === '5/6' && /^Republication · 5\/6 articles terminés$/.test(r.tete.trim()), `${T} · S3 l’en-tête compte des articles : « Republication · 5/6 articles terminés »`, r.tete);
        const m = await mesure(t.pg, '[data-atelier-etat]');
        dit(!m.petits.length && !m.debords.length, `${T} · cibles ≥ 44 px, aucun débordement`, JSON.stringify([m.petits, m.debords]));
        await defiler(t.pg, `[data-atelier-etape^="${IDS[5]}:"]`); await cap(t.pg, `${T}-serie`);
        dit(!t.erreurs.length, `${T} · aucune erreur de page`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\nCaptures : ${SORTIE}\n${ko ? '❌' : '✅'} banc republier-photo-serie : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
