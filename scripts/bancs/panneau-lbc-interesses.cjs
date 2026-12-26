// ════════════════════════════════════════════════════════════════════════
//  BANC « LEBONCOIN · MESSAGE AUX INTÉRESSÉS » DU PANNEAU (19 déc., ext. 5.711, `lbcinteret`)
//
//  Julien (19 déc.) : sur Leboncoin, la personne qui s'intéresse ouvre une conversation (« X s'intéresse à votre
//  annonce » + sa phrase toute prête « votre annonce m'intéresse ») ; VRM doit proposer un message et l'envoyer comme
//  les favoris Vinted. Le VRAI vrm-badge.js + vrm-ui.js sur une FAUSSE page leboncoin.fr (faux `chrome` qui répond la
//  forme que rend `interessesLbcPanneau` ; la règle elle-même est EXÉCUTÉE sur le vrai background.js par
//  scripts/audit-lbc-interet.cjs). Tout est inventé (dépôt public). On juge :
//   L1. l'annonce la plus récente qui a quelqu'un à qui écrire est OUVERTE seule, ses personnes cochées ;
//   L2. la conversation ouverte par Leboncoin est dite « S'intéresse à ton annonce » ;
//   L3. le message proposé par VRM est déjà écrit (jamais un champ vide) ;
//   L4. « Relire mes messages » ⇒ `interessesLbc` avec `relire: true`, et le résultat est dit ;
//   L5. « Leur écrire » ⇒ récapitulatif (20 à 60 s) ; RIEN ne part avant « Oui » ; puis `ecrireInteressesLbc`
//       avec CES conversations, le texte, `confirme: true` ;
//   L6. un message parti mais pas vu à la relecture le dit (« parti, pas vu dans ta liste ») ;
//   G.  cibles ≥ 44 px, rien ne déborde, aucune erreur de page — 1512 clair et sombre ; 390 sombre.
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-lbc-interesses') : path.join(__dirname, 'captures', 'panneau-lbc-interesses');

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };

const MIN = 60000, H = 3600000, T0 = Date.now();
const iso = (ms) => new Date(T0 - ms).toISOString();
const A1 = '3200000001', A2 = '3200000002';
const ANN = [[A1, 'Chaise en rotin', 45], [A2, 'Vélo de ville 28 pouces', 160]]
  .map(([id, titre, prix]) => ({ id, titre, prix, statut: 'en_vente', url: 'https://www.leboncoin.fr/ad/' + id, photos: [], photo: '' }));
const ETAT = { ok: true, plateforme: 'leboncoin', capte: true, offre: { etat: 'libre' }, version: '5.711.0', code: '5.711.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr' }, site: { id: 'lbc-account:moi', nom: 'Sophie' },
  lbc: { compte: { ok: true, texte: 'Sophie' }, annonces: { ok: true, texte: '2 annonces' }, ventes: { ok: true, texte: '0 vente' } }, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false };
const LISTES = { ok: true, plateforme: 'leboncoin', compte: { id: 'moi', nom: 'Sophie' },
  annonces: { lu: T0 - H, aConfirmer: false, total: 2, liste: ANN, toutes: ANN, nTous: 2, statuts: { en_vente: 2, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 }, sansCompte: 0 },
  ventes: { lu: T0 - H, total: 0, liste: [] }, messages: { lu: T0 - H, liste: [] }, autres: null };
// La forme que rend `interessesLbcPanneau` (background.js) : A2 la plus récente, deux « s'intéresse » (boîte) + un fil.
const LISTE = [
  { conv: 'c-aaaa-0001', annonce: A2, compte: 'moi', canal: 'interet', messagesDeLui: 1, depuis: iso(40 * MIN), dernierAt: iso(40 * MIN), attendTaReponse: true },
  { conv: 'c-aaaa-0002', annonce: A2, compte: 'moi', canal: 'interet', messagesDeLui: 1, depuis: iso(2 * H), dernierAt: iso(2 * H), attendTaReponse: true },
  { conv: 'c-aaaa-0003', annonce: A2, compte: 'moi', messagesDeLui: 2, depuis: iso(30 * H), dernierAt: iso(5 * H), attendTaReponse: false, dejaEcrit: true, etatVrm: 'pasvue' },
  { conv: 'c-aaaa-0004', annonce: A1, compte: 'moi', canal: 'interet', messagesDeLui: 1, depuis: iso(50 * H), dernierAt: iso(50 * H), attendTaReponse: true },
];
const REPONSE = { ok: true, compte: 'moi', liste: LISTE, sansAnnonce: 0, boiteLue: true, appris: true, ecartS: [20, 60], parToucher: 10,
  annonces: [{ annonce: A2, titre: 'Vélo de ville 28 pouces', n: 3, aEcrire: 2, attendent: 2, dernierAt: iso(40 * MIN) }, { annonce: A1, titre: 'Chaise en rotin', n: 1, aEcrire: 1, attendent: 1, dernierAt: iso(50 * H) }] };

async function ouvrir(nav, { scheme, largeur, hauteur, mobile }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String((e && e.stack) || e).slice(0, 600)));
  await pg.route('**/*', (r) => (/logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;font-family:sans-serif"><main style="padding:20px;height:2000px">Le site</main></body></html>' })));
  await pg.goto('https://www.leboncoin.fr/messages');
  await pg.evaluate(({ e, js, ui, L, R }) => {
    window.__envoyes = [];
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = { runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
      sendMessage: (msg, cb) => {
        window.__envoyes.push(copie(msg));
        let rep = { ok: true };
        if (msg.action === 'etat') rep = copie(e);
        else if (msg.action === 'carteListes') rep = copie(L);
        else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
        else if (msg.action === 'lbcRepubEtat') rep = { ok: true, enCours: false, lot: null, annonces: [] };
        else if (msg.action === 'interessesLbc') rep = Object.assign(copie(R), msg.relire === true ? { relu: { ok: true } } : {});
        else if (msg.action === 'ecrireInteressesLbc') rep = msg.confirme === true ? { ok: true, accepte: true, n: (msg.convs || []).length } : { ok: false };
        setTimeout(() => cb && cb(rep), 0);
      } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, L: LISTES, R: REPONSE });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(250); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
const lire = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s);
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const bloc = q('[data-lbc-interesses]');
  const ctl = bloc ? Array.from(bloc.querySelectorAll('button, textarea')).filter(vis) : [];
  const carte = q('.carte');
  return {
    bloc: bloc ? bloc.getAttribute('data-lbc-interesses') : null,
    texte: bloc ? bloc.innerText : '',
    ouverte: Array.from(r.querySelectorAll('[data-lbc-int-voir][aria-pressed="true"]')).map((b) => b.getAttribute('data-lbc-int-voir')),
    gens: Array.from(r.querySelectorAll('[data-lbc-int-gens] label.rg6')).map((l) => ({ t: l.innerText.replace(/\s+/g, ' '), c: (l.querySelector('input') || {}).checked, d: (l.querySelector('input') || {}).disabled })),
    msg: q('textarea[data-lbc-int-texte="0"]') ? q('textarea[data-lbc-int-texte="0"]').value : null,
    etat: q('[data-lbc-int-etat]') ? q('[data-lbc-int-etat]').innerText : '',
    conf: q('[data-lbc-int-confirme]') ? q('[data-lbc-int-confirme]').innerText : '',
    ecrire: q('[data-lbc-int-ecrire]') ? { t: q('[data-lbc-int-ecrire]').innerText, off: q('[data-lbc-int-ecrire]').disabled } : null,
    relire: !!q('[data-lbc-int-relire]'),
    petits: ctl.filter((b) => b.offsetHeight < 43.5).map((b) => b.tagName + ':' + b.offsetHeight + ':' + (b.innerText || '').slice(0, 20)),
    debord: document.documentElement.scrollWidth > window.innerWidth || !!(carte && carte.scrollWidth > carte.clientWidth + 1),
    envoyes: window.__envoyes.filter((m) => /interessesLbc|ecrireInteressesLbc/i.test(m.action)),
  };
});
const voir = (pg) => pg.evaluate(() => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-lbc-interesses]'); if (el) el.scrollIntoView({ block: 'start' }); });

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const scheme of ['light', 'dark']) {
      const T = `1512 ${scheme}`; console.log('\n' + T);
      await essaie(T, async () => {
        const t = await ouvrir(nav, { scheme, largeur: 1512, hauteur: 900, mobile: false });
        await montrer(t.pg, false);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await t.pg.waitForTimeout(400);
        await voir(t.pg); await t.pg.waitForTimeout(150);
        let a = await lire(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `1-ouvert-1512-${scheme}.png`) });
        dit(a.bloc === '2' && a.ouverte.join(',') === A2, `${T} : L1 · l'annonce la plus récente à qui écrire est ouverte seule`, JSON.stringify({ b: a.bloc, o: a.ouverte }));
        dit(a.gens.length === 3 && a.gens[0].c && a.gens[1].c && !a.gens[2].c && a.gens[2].d, `${T} : L1 · ses personnes à écrire sont cochées, la déjà écrite ne l'est pas`, JSON.stringify(a.gens));
        dit(/S.intéresse à ton annonce/i.test(a.gens[0] && a.gens[0].t), `${T} : L2 · la conversation ouverte par Leboncoin est dite « S'intéresse à ton annonce »`, a.gens[0] && a.gens[0].t);
        dit(/envoyé, pas encore relu|pas relu|pas vu/i.test(a.gens[2] && a.gens[2].t), `${T} : L6 · « parti, pas vu dans ta liste » est dit`, a.gens[2] && a.gens[2].t);
        dit(a.msg && a.msg.length > 20 && /disponible/.test(a.msg), `${T} : L3 · le message proposé est déjà écrit`, a.msg);
        dit(a.ecrire && !a.ecrire.off && /2/.test(a.ecrire.t), `${T} : L5 · « Leur écrire (2) » est actif`, JSON.stringify(a.ecrire));
        dit(!a.petits.length && !a.debord && !t.erreurs.length, `${T} : G · cibles ≥ 44 px, rien ne déborde, aucune erreur`, JSON.stringify({ p: a.petits, d: a.debord, e: t.erreurs }));
        // L4 — relire.
        await clic(t.pg, '[data-lbc-int-relire]'); await t.pg.waitForTimeout(300); a = await lire(t.pg);
        dit(a.envoyes.some((m) => m.action === 'interessesLbc' && m.relire === true) && /relu|lu/i.test(a.etat), `${T} : L4 · « Relire mes messages » ⇒ \`interessesLbc\` relire, le résultat est dit`, JSON.stringify({ e: a.envoyes.map((m) => m.action + (m.relire ? ':relire' : '')), t: a.etat }));
        // L5 — écrire : récapitulatif, rien avant « Oui ».
        await clic(t.pg, '[data-lbc-int-ecrire]'); await voir(t.pg); a = await lire(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `2-confirmer-1512-${scheme}.png`) });
        dit(/20 à 60 s/.test(a.conf) && !a.envoyes.some((m) => m.action === 'ecrireInteressesLbc'), `${T} : L5 · récapitulatif « 20 à 60 s au hasard » ; rien ne part avant « Oui »`, JSON.stringify({ c: a.conf, e: a.envoyes.map((m) => m.action) }));
        await clic(t.pg, '[data-lbc-int-oui]'); await t.pg.waitForTimeout(300); a = await lire(t.pg);
        const e = a.envoyes.find((m) => m.action === 'ecrireInteressesLbc') || {};
        dit(e.confirme === true && e.annonce === A2 && (e.convs || []).join(',') === 'c-aaaa-0001,c-aaaa-0002' && (e.textes || [])[0] === a.msg, `${T} : L5 · « Oui » ⇒ \`ecrireInteressesLbc\` avec CES conversations et le message proposé`, JSON.stringify(e));
        dit(!t.erreurs.length, `${T} : aucune erreur de page`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
    }
    // 390 sombre : la même section au doigt, rien ne déborde.
    await essaie('390 dark', async () => {
      console.log('\n390 dark');
      const t = await ouvrir(nav, { scheme: 'dark', largeur: 390, hauteur: 844, mobile: true });
      await montrer(t.pg, true);
      await clic(t.pg, '[data-onglet-b="annonces"]');
      await t.pg.waitForTimeout(400); await voir(t.pg); await t.pg.waitForTimeout(150);
      const a = await lire(t.pg);
      await t.pg.screenshot({ path: path.join(SORTIE, '3-telephone-390-dark.png') });
      dit(a.bloc === '2' && /Vélo de ville/.test(a.texte) && /Chaise en rotin/.test(a.texte), '390 dark : les deux annonces et leurs intéressés se lisent', a.texte.slice(0, 300));
      dit(!a.debord && !t.erreurs.length, '390 dark : rien ne déborde, aucune erreur', JSON.stringify({ d: a.debord, e: t.erreurs }));
      await t.ctx.close();
    });
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} panneau-lbc-interesses : ${ok} verts, ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
