// ════════════════════════════════════════════════════════════════════════
//  BANC « LA SÉRIE REPUBLIER EN UNE CARTE » (29 déc., <serie-visuel>) — le VRAI vrm-badge.js + vrm-ui.js sur une fausse page
//  vinted.fr ; le faux `chrome` rend la FORME de `carteListes.atelier` (et `vrmActionEnCours`). Données INVENTÉES.
//  Julien, 29 déc. : « la série a l'air buguée », des identifiants bruts, un « Arrêter » tout seul, la pause « Vinted vérifie »
//  (« j'adore l'idée mais le design pue »), « terminée » faux, des messages qui se contredisent. Pour CHAQUE état — en cours,
//  pause vérif, entre deux, arrêtée, finie — à 390 (tactile) et 1512 :
//   V1 · une carte héros (`[data-sr18-carte]`) avec la photo, et UNE phrase d'issue (`[data-sr18-issue]`), jamais « terminée »
//        tant que la série n'est pas finie ;
//   V2 · aucun identifiant d'annonce à l'écran ;
//   V3 · en cours : la frise a 4 étapes, celle en cours est `aria-current`, les faites cochées ; « 3/6 » et 6 segments ;
//   V4 · entre deux : le compte à rebours « dans 4 min 12 » est là ET avance (relu après 1,2 s) ;
//   V5 · « Arrêter » est un lien qui DEMANDE ; rien ne part avant « Arrêter » de la confirmation ;
//   V6 · arrêtée : la raison, « Ton annonce est intacte », UN bouton (Reprendre, plein) ; les vignettes = des choix (aria-pressed) ;
//   V7 · finie : « 6 articles republiés », le total des prix, « Fermer » la retire (une fois, rangée) ;
//   V8 · « Faites » : « En ligne ✓ », « 60,00 € → 54,00 € », « Prix gardé : plancher » ;
//   V9 · cibles ≥ 44 px, aucun débordement, au plus UN bouton plein, aucune des couleurs interdites, aucune erreur de page ;
//   V10 · mouvement réduit : les animations de mouvement deviennent des fondus (aucune animation sur la barre ni la frise).
//  Captures à REGARDER : $BANC_CAPTURES/ext-repub-visuel/ (sinon le dossier temporaire).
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-repub-visuel') : path.join(require('os').tmpdir(), 'banc-ext-repub-visuel');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 300)}`); return null; } };
const MIN = 60000, T0 = Date.now();
const img = (c) => `https://images1.vinted.net/banc/${c}.svg`;
const ID = (k) => String(10925459603 + k * 7919);
const NOUV = (k) => String(11363188000 + k);
const ARTICLES = [['Nike Air Max 1 lemonade jaune 43', '281', 'f2c94c'], ['Adidas Handball Spezial vert 38', '284', '3aa57a'], ['New Balance 550 blanc gris 42', '286', 'c7ccd3'],
  ['Nike P-6000 noir argent 39', '277', '50565e'], ['Asics Gel-Kayano 14 crème 41', '290', 'e7d9b8'], ['Adidas Samba OG bordeaux 40', '269', '8c2f39']];
const NOMS = Object.assign({}, ...ARTICLES.map(([t, n], k) => ({ [ID(k)]: { titre: t, num: n, photo: img('a' + k) } })));
const IDS = ARTICLES.map((_, k) => ID(k));
const fait = (k, extra) => ({ [ID(k)]: Object.assign({ etape: 'fait', at: T0 - (40 - k * 6) * MIN, nouvelId: NOUV(k), preuves: { coffre: T0 - (44 - k * 6) * MIN, brouillon: T0 - (43 - k * 6) * MIN, supprimee: T0 - (42 - k * 6) * MIN, enligne: T0 - (40 - k * 6) * MIN } }, extra || {}) });
const PRIX = [{ prixDe: 60, prixA: 54 }, { plancher: true }, { prixDe: 75, prixA: 68 }, { prixDe: 65, prixA: 59 }, {}, { prixDe: 90, prixA: 81 }];
const base = () => ({ v: 1, uid: '111', ids: IDS.slice(), i: 0, espacement: { mode: 'hasard', min: 3, max: 9 }, lanceLe: T0 - 50 * MIN, noms: JSON.parse(JSON.stringify(NOMS)), paires: {} });
const ETATS = {
  'en-cours': () => { const a = base(); a.etat = 'cours'; a.prochain = T0; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1])); a.paires[ID(2)] = { etape: 'cours', at: T0 - MIN };
    return { a, act: { v: 1, uid: '111', sorte: 'republier', actif: true, enCours: true, fait: 2, total: 6, maj: T0, item: { id: ID(2) }, modif: { id: ID(2), sorte: 'republier', debut: T0 - 2 * MIN, preuves: { coffre: T0 - 2 * MIN, brouillon: T0 - MIN } }, repub: { photos: { fait: 3, total: 8 } } } }; },
  'pause-verif': () => { const a = base(); a.etat = 'cours'; a.prochain = T0 + 5 * MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]), fait(2, PRIX[2]));
    a.verif = { id: ID(2), nouvelId: NOUV(2), titre: ARTICLES[2][0], aToi: false, debut: T0 - 4 * MIN, prochaine: T0 + 6 * MIN }; return { a }; },
  'entre-deux': () => { const a = base(); a.etat = 'cours'; a.prochain = Date.now() + 4 * MIN + 12500; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]), fait(2, PRIX[2])); return { a }; },
  'arretee': () => { const a = base(); a.etat = 'arretee'; a.finLe = T0 - MIN; Object.assign(a.paires, fait(0, PRIX[0]), fait(1, PRIX[1]), fait(2, PRIX[2]), fait(3, PRIX[3]));
    a.paires[ID(4)] = { etape: 'arret', at: T0 - MIN, code: 'photo-sans-reponse', derniere: 'coffre', preuves: { coffre: T0 - 2 * MIN }, raison: "Vinted n'a pas répondu à l'envoi de la photo 12 (deux essais) — rien n'a été créé ni supprimé, ton annonce est intacte. Touche « Reprendre »." };
    a.arret = { id: ID(4), code: 'photo-sans-reponse' }; return { a }; },
  'finie': () => { const a = base(); a.etat = 'finie'; a.finLe = T0 - MIN; Object.assign(a.paires, ...ARTICLES.map((_, k) => fait(k, PRIX[k]))); return { a }; },
};
const ANN = ARTICLES.map(([t, n], k) => ({ id: NOUV(k), titre: t, prix: 50 + k, photo: img('a' + k), num: n, statut: 'en_vente' }));
const listes = (a) => ({ ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_sophie' }, offres: [],
  annonces: { lu: T0 - 2 * MIN, aConfirmer: false, total: ANN.length, liste: ANN, toutes: ANN, nTous: ANN.length, statuts: { en_vente: 6, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 } },
  automatisations: { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } }, notifications: { vu: T0, liste: [] }, ventes: { lu: T0 - 10 * MIN, total: 0, liste: [] }, messages: { lu: T0 - 5 * MIN, liste: [] }, autres: null,
  atelier: a, repubAFinir: [] });
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.464.0', code: '5.464.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_sophie', choix: 'oui', jauge: { h: 12, maxH: 50, j: 40, maxJ: 200, complet: true }, favoris: null }, secu: { niveau: 'ok', texte: '' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN } };
// une « photo » de basket inventée (SVG) : une couleur par article
const photoSvg = (c) => { const m = /a(\d)/.exec(c); const col = m ? ARTICLES[Number(m[1])][2] : 'cccccc';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f2"/><stop offset="1" stop-color="#dedfdc"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/><ellipse cx="100" cy="150" rx="72" ry="8" fill="#000" opacity=".12"/><path d="M30 140c0-14 6-22 18-26l38-10 22-30c6-6 14-6 18 0l8 20c4 10 14 16 26 20l12 4c8 3 10 10 10 22H30z" fill="#${col}"/><path d="M30 140h152v6H30z" fill="#fff" opacity=".9"/><path d="M92 92l10 6M100 84l10 6M108 76l10 6" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".85"/></svg>`; };

async function ouvrir(nav, nomEtat, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false, reduit = false }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur }, reducedMotion: reduit ? 'reduce' : 'no-preference' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/svg+xml', body: photoSvg(u) });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff"><main style="height:2000px">Annonce…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/member/111');
  const { a, act } = ETATS[nomEtat]();
  await pg.evaluate(({ e, js, ui, L, act }) => {
    window.__envoyes = []; window.__ecrit = {};
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, f) => { window.__envoyes.push(copie(msg)); let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          setTimeout(() => f && f(rep), 0); } },
      storage: { local: { get: (k, f) => { const o = Object.assign({ vrmActionEnCours: act || null }, window.__ecrit); if (f) setTimeout(() => f(o), 0); return Promise.resolve(o); }, set: (o, f) => { Object.assign(window.__ecrit, o); if (f) setTimeout(f, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, L: listes(a), act: act || null });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(500);
};
const clic = async (pg, sel) => { const ok2 = await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); return !!b; }, sel); await pg.waitForTimeout(300); return ok2; };
const lire = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, z = r.querySelector('[data-atelier-etat]');
  if (!z) return null;
  const vis = (el) => { if (!el || !el.getClientRects().length) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
  const petits = [];
  for (const el of z.querySelectorAll('button, a[href]')) { if (!vis(el)) continue; const b = el.getBoundingClientRect(); if (b.height < 43.5 || b.width < 43.5) petits.push(Math.round(b.width) + 'x' + Math.round(b.height) + ':' + el.innerText.slice(0, 20)); }
  const debords = [r.querySelector('.carte'), r.querySelector('.corps6'), z, ...z.querySelectorAll('.sr18-carte, .sr18-faites')].filter((x) => x && vis(x) && x.scrollWidth > x.clientWidth + 1).map((x) => x.className);
  const INTERDITS = ['rgb(46, 51, 57)', 'rgb(34, 38, 43)', 'rgb(56, 62, 69)'];
  const couleurs = new Set();
  for (const el of [z, ...z.querySelectorAll('*')]) { const c = getComputedStyle(el); for (const v of [c.color, c.backgroundColor, c.borderTopColor]) if (INTERDITS.includes(v)) couleurs.add(el.className + ':' + v); }
  const carte = z.querySelector('[data-sr18-carte]');
  const anim = (sel, pseudo) => { const el = z.querySelector(sel); return el ? getComputedStyle(el, pseudo || null).animationName : null; };
  const cpt = z.querySelector('[data-sr18-t]');
  return { k: z.getAttribute('data-sr18'), taches: z.getAttribute('data-taches'), texte: z.innerText, carte: carte ? carte.getAttribute('data-sr18-carte') : null,
    photo: !!(carte && carte.querySelector('img.sr18-img, img.sr18-mini')), issues: [...z.querySelectorAll('[data-sr18-issue]')].map((x) => x.innerText.trim()),
    frise: [...z.querySelectorAll('.sr18-frise li')].map((li) => li.getAttribute('data-etape') + ':' + li.getAttribute('data-etat') + (li.hasAttribute('aria-current') ? '*' : '')),
    segs: [...z.querySelectorAll('.sr18-seg i')].map((i) => i.getAttribute('data-k')), sur: (z.querySelector('.rq9-sur') || {}).textContent || '',
    compte: cpt ? cpt.textContent : null, pleins: z.querySelectorAll('.vu-plein').length, boutons: [...z.querySelectorAll('button:not([data-sr18-file])')].filter(vis).map((b) => b.innerText.trim()), choix: [...z.querySelectorAll('button[data-sr18-file]')].map((b) => b.getAttribute('aria-pressed')),
    faites: [...z.querySelectorAll('.sr18-f')].map((f) => f.innerText.replace(/\s+/g, ' ')), file: [...z.querySelectorAll('.sr18-fi')].map((f) => f.getAttribute('data-k') + ':' + f.innerText.trim()),
    petits, debords, couleurs: [...couleurs],
    anims: { seg: anim('.sr18-seg i[data-k="cours"]', '::after'), frise: anim('.sr18-frise li[data-etat="cours"]', '::after'), pouls: anim('.sr18-pouls, .sr18-coeur'), anneau: anim('.sr18-ring-c'), carte: anim('.sr18-carte') } };
});
const defilerA = (pg) => pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat]'); if (z) z.scrollIntoView({ block: 'start' }); });

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };
  const jeux = [['390', { largeur: 390, hauteur: 844, mobile: true }], ['1512', { largeur: 1512, hauteur: 900 }], ['390-sombre', { largeur: 390, hauteur: 844, mobile: true, scheme: 'dark', seuls: ['en-cours', 'pause-verif', 'finie'] }], ['1512-sombre', { largeur: 1512, hauteur: 900, scheme: 'dark', seuls: ['entre-deux', 'arretee'] }]];
  try {
    for (const [T, o] of jeux) {
      for (const nomEtat of Object.keys(ETATS)) {
        if (o.seuls && !o.seuls.includes(nomEtat)) continue;
        const X = `${T} · ${nomEtat}`;
        await essaie(X, async () => {
          const t = await ouvrir(nav, nomEtat, o);
          await montrer(t.pg, o.mobile);
          await clic(t.pg, '[data-onglet-b="annonces"]');
          await t.pg.waitForTimeout(500);
          const r = await lire(t.pg);
          if (!r) { dit(false, `${X} · la série est affichée`); await t.ctx.close(); return; }
          dit(!!r.carte && r.photo, `${X} · V1 une carte héros avec la photo`, JSON.stringify({ carte: r.carte, photo: r.photo }));
          dit(r.issues.length === 1 && (nomEtat === 'finie' || !/termin|finished|completed/i.test(r.issues[0])), `${X} · V1 une seule phrase d’issue, jamais « terminée » avant la fin`, JSON.stringify(r.issues));
          dit(!/\b\d{8,15}\b/.test(r.texte), `${X} · V2 aucun identifiant d’annonce à l’écran`, r.texte.slice(0, 300));
          if (nomEtat === 'en-cours') {
            dit(r.frise.join(',') === 'coffre:faite,brouillon:faite,supprimee:cours*,enligne:attente', `${X} · V3 frise : coffre ✓, brouillon ✓, supprimée en cours (aria-current), en ligne à venir`, r.frise.join(','));
            dit(/^2 sur 6$/.test(r.sur) && r.segs.join(',') === 'fait,fait,cours,attente,attente,attente', `${X} · V3 « 2 sur 6 » et 6 segments (2 faits, 1 en cours)`, r.sur + ' ' + r.segs.join(','));
            // 30 déc. (<serie-une-place>) : plus de ligne « Ensuite · … » — la suivante est SA vignette « En attente » (un article, une place).
            dit(/^attente:N° 277/.test(r.file[3] || ''), `${X} · V3 la suivante (N° 277) est sa vignette, en attente`, JSON.stringify(r.file));
            dit(/Envoi de la photo 4\/8/.test(r.texte), `${X} · V3 l’étape en cours dit la photo envoyée (4/8)`, r.texte.slice(0, 300));
            dit(r.file.length === 6 && r.file[2].startsWith('cours:') && r.file[0].startsWith('fait:') && r.file[5].startsWith('attente:') && r.file.every((f) => /N° \d+/.test(f)), `${X} · V3 la file : faite / en cours / à venir, chacune son N°`, JSON.stringify(r.file));
            if (!o.scheme) {
              const avant = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'atelierArreter').length);
              await clic(t.pg, '[data-atelier-arreter]');
              const q = await t.pg.evaluate(() => { const z = document.getElementById('vrm-badge').shadowRoot; const d = z.querySelector('[data-sr18-arret-q]'); return { q: d ? d.innerText : '', parti: window.__envoyes.filter((m) => m.action === 'atelierArreter').length }; });
              dit(avant === 0 && q.parti === 0 && /Arrêter la série \?/.test(q.q), `${X} · V5 « Arrêter » demande d’abord, rien n’est parti`, JSON.stringify(q));
              await cap(t.pg, `${T}-en-cours-arreter`);
              await clic(t.pg, '[data-sr18-arret-oui]');
              const p2 = await t.pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'atelierArreter').length);
              dit(p2 === 1, `${X} · V5 « Arrêter » de la confirmation envoie l’arrêt (une fois)`, String(p2));
            }
          }
          if (nomEtat === 'pause-verif') {
            // 30 déc. (<serie-une-place>) : la pause est dite une fois en haut ; l'article vérifié est SA vignette « Vinted vérifie », jamais « En ligne ✓ ».
            dit(/Vinted vérifie un article/.test(r.texte) && /Prochaine vérification vers/.test(r.texte) && /^verif:N° 286/.test(r.file[2] || ''), `${X} · pause : « Vinted vérifie … », la prochaine vérification, la vignette du N° 286 « Vinted vérifie »`, JSON.stringify({ f: r.file, t: r.texte.slice(0, 200) }));
          }
          if (nomEtat === 'entre-deux') {
            const c1 = r.compte; await t.pg.waitForTimeout(1300); const c2 = await t.pg.evaluate(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-sr18-t]'); return e ? e.textContent : null; });
            dit(/^Prochaine · dans 4 min 1\d$/.test(c1 || '') && /^prochaine:N° 277/.test(r.file[3] || '') && (r.texte.match(/N° 277/g) || []).length === 1 && c2 && c2 !== c1, `${X} · V4 la prochaine (N° 277, sa vignette « Prochain », nommée une fois), « Prochaine · dans 4 min 12 », et le compte avance`, JSON.stringify([c1, c2, r.file]));
          }
          if (nomEtat === 'arretee') {
            dit(/n'a pas répondu à l'envoi de la photo 12/.test(r.texte) && /Ton annonce est intacte/.test(r.texte) && /Arrêtée à l’envoi des photos/.test(r.texte), `${X} · V6 la raison, « Ton annonce est intacte », l’étape de l’arrêt`, r.texte.slice(0, 300));
            dit(r.boutons.length === 1 && r.boutons[0] === 'Reprendre' && r.pleins === 1, `${X} · V6 UN bouton : Reprendre (plein)`, JSON.stringify(r.boutons));
            // 30 déc. (2e jet) : les vignettes sont des CHOIX (aria-pressed : laquelle est dans la rangée héros), pas des gestes — une seule choisie.
            dit(r.choix.length === 6 && r.choix.filter((v) => v === 'true').length === 1 && r.choix.every((v) => v === 'true' || v === 'false'), `${X} · V6 les vignettes sont des choix (une seule dans la rangée héros), jamais un second geste`, JSON.stringify(r.choix));
          }
          if (nomEtat === 'finie') {
            dit(/6 articles republiés/.test(r.texte) && /Prix : −28,00 € au total/.test(r.texte), `${X} · V7 « 6 articles republiés » et « Prix : −28,00 € au total »`, r.texte.slice(0, 300));
          }
          if (nomEtat !== 'finie') {
            // 30 déc. (<serie-une-place>) : « Faites » n'existe plus ; les rangées sont dans le détail, qui s'ouvre et REMPLACE la file.
            await t.pg.evaluate(() => { const d = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-atelier-etat] details'); if (d) d.open = true; }); await t.pg.waitForTimeout(150);
            Object.assign(r, { faites: await t.pg.evaluate(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-atelier-etat] .sr18-f')].filter((f) => f.checkVisibility()).map((f) => f.innerText.replace(/\s+/g, ' '))) });
            dit(r.faites.length && /En ligne ✓/.test(r.faites[0]) && /60,00 € → 54,00 €/.test(r.faites[0]) && /Prix gardé : plancher/.test(r.faites[1]), `${X} · V8 « Faites » : En ligne ✓, « 60,00 € → 54,00 € », « Prix gardé : plancher »`, JSON.stringify(r.faites.slice(0, 2)));
          }
          dit(!r.petits.length && !r.debords.length && r.pleins <= 1 && !r.couleurs.length, `${X} · V9 cibles ≥ 44 px, aucun débordement, ≤ 1 plein, aucune couleur interdite`, JSON.stringify([r.petits, r.debords, r.pleins, r.couleurs]));
          if (nomEtat === 'en-cours' && !o.scheme) dit(r.anims.seg !== 'none' && r.anims.frise !== 'none' && r.anims.pouls !== 'none', `${X} · le mouvement est là (barre, frise, pouls)`, JSON.stringify(r.anims));
          await t.pg.waitForTimeout(450); await defilerA(t.pg); await t.pg.waitForTimeout(150); await cap(t.pg, `${T}-${nomEtat}`);
          if (nomEtat === 'finie' && !o.scheme) {
            await clic(t.pg, '[data-sr18-fermer]');
            const f = await t.pg.evaluate(() => ({ la: !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-sr18-carte="fin"]'), rang: window.__ecrit.vrmSerieFinVue || '' }));
            dit(!f.la && !!f.rang, `${X} · V7 « Fermer » retire le bilan et le range (montré une fois)`, JSON.stringify(f));
          }
          dit(!t.erreurs.length, `${X} · aucune erreur de page`, t.erreurs.join(' | '));
          await t.ctx.close();
        });
      }
    }
    for (const nomEtat of ['en-cours', 'pause-verif']) {
      const X = `390 · mouvement réduit · ${nomEtat}`;
      await essaie(X, async () => {
        const t = await ouvrir(nav, nomEtat, { largeur: 390, hauteur: 844, mobile: true, reduit: true });
        await montrer(t.pg, true); await clic(t.pg, '[data-onglet-b="annonces"]'); await t.pg.waitForTimeout(400);
        const r = await lire(t.pg);
        const a = r ? r.anims : {};
        dit(r && [a.seg, a.frise, a.pouls, a.anneau].every((v) => v == null || v === 'none') && (a.carte === 'none' || a.carte === 'sr18-fondu'), `${X} · V10 aucune animation de mouvement ; l’entrée est un fondu`, JSON.stringify(a));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\nCaptures : ${SORTIE}\n${ko ? '❌' : '✅'} banc ext-repub-visuel : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
