// ════════════════════════════════════════════════════════════════════════
//  BANC « REPUBLIER SUR LEBONCOIN » DANS LE PANNEAU (15 déc., ext. 5.662, `lbcgrille`) — Julien : « la republication
//  sur Leboncoin avec toutes les catégories […] tout doit être absolument parfait ».
//  Le VRAI vrm-badge.js + vrm-ui.js dans une page leboncoin.fr (faux `chrome` : il répond ce que dirait le fond ;
//  la règle elle-même est EXÉCUTÉE sur le vrai background.js par scripts/audit-lbc-grille.cjs). 390 px au doigt et
//  1512 px à la souris, clair et sombre ; captures dans `captures/repub-lbc-panneau`. On juge :
//   · le compteur du lot « 1 / 3 republiées » (data-lbc-repub-compteur) ;
//   · un lot coupé : « Reprendre » nomme ce qui reste, et SON toucher seul renvoie CES annonces (rien tout seul) ;
//   · un critère obligatoire pas sûr : la question de Leboncoin avec SES options (jamais une liste à nous),
//     « Répondre » n'envoie rien tant qu'un choix manque, puis envoie SA réponse pour CETTE annonce ;
//   · la confirmation « sans retour » montre l'ordre et l'espacement (court · moyen · long), le choix part avec la demande ;
//   · cibles ≥ 44 px, rien ne déborde, aucune erreur de page.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la 5.661 (rouge attendu). Tout est inventé (dépôt public).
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
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'repub-lbc-panneau') : path.join(__dirname, 'captures', 'repub-lbc-panneau');

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };

const MIN = 60000, H = 3600000, T0 = Date.now();
const A1 = '3100000001', A2 = '3100000002', A3 = '3100000003', A4 = '3100000004';
const ANN = [[A1, 'Table basse en chêne', 120], [A2, 'Baskets montantes blanches', 65], [A3, 'Console portable et deux jeux', 140], [A4, 'Lampe de bureau articulée', 35]]
  .map(([id, titre, prix]) => ({ id, titre, prix, statut: 'en_vente', url: 'https://www.leboncoin.fr/ad/' + id, photos: [], photo: '' }));
const ETAT = { ok: true, plateforme: 'leboncoin', capte: true, offre: { etat: 'libre' }, version: '5.665.0', code: '5.665.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr' }, site: { id: 'lbc-account:moi', nom: 'Sophie' },
  lbc: { compte: { ok: true, texte: 'Sophie' }, annonces: { ok: true, texte: '4 annonces' }, ventes: { ok: true, texte: '0 vente' } }, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false };
const LISTES = { ok: true, plateforme: 'leboncoin', compte: { id: 'moi', nom: 'Sophie' },
  annonces: { lu: T0 - H, aConfirmer: false, total: 4, liste: ANN, toutes: ANN, nTous: 4, statuts: { en_vente: 4, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 }, sansCompte: 0 },
  ventes: { lu: T0 - H, total: 0, liste: [] }, messages: { lu: T0 - H, liste: [] }, autres: null };
// L'état que rend le fond (`etatRepubLbc`, forme réelle) : un lot de 3 coupé après la 1re, la 2e attend SA réponse.
const REPUB = { ok: true, enCours: false,
  lot: { total: 3, faites: 1, arretees: 1, restantes: [A3], prochaineA: null, coupe: true, espacement: 'moyen', at: T0 - 20 * MIN },
  annonces: [
    { id: A1, titre: 'Table basse en chêne', etape: 'fait', at: T0 - 18 * MIN },
    { id: A2, titre: 'Baskets montantes blanches', etape: 'refuse', code: 'grille', raison: '', at: T0 - 15 * MIN,
      questions: [{ cle: 'shoe_type', libelle: 'Univers', obligatoire: true, choix: [{ id: 'homme', label: 'Homme' }, { id: 'femme', label: 'Femme' }, { id: 'enfant', label: 'Enfant' }] }] },
  ] };
// La confirmation est celle du VRAI fond (`confirmationRepubLbc`, lue dans background.js), pas une copie à nous.
const FOND = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
const mConf = FOND.match(/function confirmationRepubLbc\(lignes\) \{[\s\S]*?\n\}/);
const CONFIRMATION = mConf ? new Function(mConf[0] + '; return confirmationRepubLbc;')()([{ id: A2, titre: 'Baskets montantes blanches', numero: '' }])
  : { titre: '?', lignes: [], ok: '?' };

async function ouvrir(nav, { scheme, largeur, hauteur, mobile }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String((e && e.stack) || e).slice(0, 600)));
  await pg.route('**/*', (r) => (/logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;font-family:sans-serif"><main style="padding:20px;height:2000px">Le site</main></body></html>' })));
  await pg.goto('https://www.leboncoin.fr/mes-annonces');
  await pg.evaluate(({ e, js, ui, L, R, C }) => {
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
        else if (msg.action === 'lbcRepubEtat') rep = copie(R);
        // Le fond demande d'abord SA confirmation « sans retour » ; il n'accepte qu'avec `sansRetour: true`.
        else if (msg.action === 'republierLbcCarte') rep = msg.sansRetour === true ? { ok: true, accepte: true } : { ok: false, code: 'sans-retour', confirmation: copie(C) };
        else if (msg.action === 'interessesLbc') rep = { ok: true, compte: 'moi', appris: true, annonces: [] };
        setTimeout(() => cb && cb(rep), 0);
      } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, L: LISTES, R: REPUB, C: CONFIRMATION });
  await pg.waitForTimeout(250);
  return { ctx, pg, erreurs };
}
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(220); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
const envoyes = (pg) => pg.evaluate(() => window.__envoyes.filter((m) => m.action === 'republierLbcCarte'));
const lire = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s);
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const bloc = q('[data-lbc-repub]');
  const ctl = bloc ? Array.from(bloc.querySelectorAll('button, select')).filter(vis) : [];
  const carte = q('.carte');
  return {
    bloc: !!bloc,
    compteur: q('[data-lbc-repub-compteur]') ? q('[data-lbc-repub-compteur]').getAttribute('data-lbc-repub-compteur') : null,
    coupe: q('[data-lbc-repub-coupe]') ? q('[data-lbc-repub-coupe]').getAttribute('data-lbc-repub-coupe') : null,
    reprendre: q('[data-lbc-reprendre]') ? q('[data-lbc-reprendre]').getAttribute('data-lbc-reprendre') : null,
    questions: Array.from(r.querySelectorAll('[data-lbc-questions]')).map((x) => x.getAttribute('data-lbc-questions')),
    options: Array.from(r.querySelectorAll('[data-lbc-q] option')).map((o) => o.value).filter(Boolean),
    petits: ctl.filter((b) => b.offsetHeight < 44).map((b) => b.tagName + ':' + b.offsetHeight + ':' + (b.innerText || '').slice(0, 20)),
    debord: document.documentElement.scrollWidth > window.innerWidth || !!(carte && carte.scrollWidth > carte.clientWidth + 1),
    esp: q('[data-lbc-esp-choix]') ? q('[data-lbc-esp-choix]').getAttribute('data-lbc-esp-choix') : null,
    espBoutons: Array.from(r.querySelectorAll('[data-lbc-esp]')).filter(vis).map((b) => b.getAttribute('data-lbc-esp')),
    espPetits: Array.from(r.querySelectorAll('[data-lbc-esp], [data-ann-confirme-ok]')).filter(vis).filter((b) => b.offsetHeight < 44).length,
    confirme: q('[data-ann-confirme="republier_lbc"]') ? q('[data-ann-confirme="republier_lbc"]').innerText : '',
    // (15 déc., revue du coordinateur) la mise en page jugée en pixels : marge, pluriel, une ligne par geste, rien collé.
    geo: (() => {
      const R = (el) => (el ? el.getBoundingClientRect() : null);
      const b = R(bloc), titre = bloc ? R(bloc.querySelector('p b')) : null, cpt = R(q('[data-lbc-repub-compteur]'));
      const rep = R(q('[data-lbc-reprendre]')), txt = q('[data-lbc-repub-coupe] .note5');
      const ul = bloc ? R(bloc.querySelector('.rangs')) : null, li = bloc ? bloc.querySelector('.rangs > li') : null;
      const liTxt = li ? R(li.querySelector('span')) : null;
      return { cptAligne: !!(titre && cpt && Math.abs(titre.left - cpt.left) <= 1), coupeTxt: txt ? txt.innerText : '',
        repDedans: !!(b && rep && rep.right <= b.right - 8 && rep.left >= b.left + 8), liMarge: ul && liTxt ? Math.round(liTxt.left - ul.left) : -1 };
    })(),
    confGeo: (() => {
      const c = q('[data-ann-confirme="republier_lbc"]'); if (!c) return null;
      const ok = c.querySelector('[data-ann-confirme-ok]').getBoundingClientRect(), non = c.querySelector('[data-ann-confirme-non]').getBoundingClientRect();
      const court = c.querySelector('[data-lr-court]');
      return { memeLigne: Math.abs(ok.top - non.top) <= 1 && Math.abs(ok.height - non.height) <= 1, court: court ? court.innerText : '', pourquoi: !!c.querySelector('details[data-lr-pourquoi]'),
        resteVisible: /garde une copie/.test(Array.from(c.querySelectorAll(':scope > p')).map((p) => p.innerText).join(' ')) };
    })(),
  };
});
const voir = (pg, sel) => pg.evaluate((s) => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (el) el.scrollIntoView({ block: 'center' }); }, sel);

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) for (const scheme of ['light', 'dark']) {
      const T = `${largeur} ${scheme}`; console.log('\n' + T);
      await essaie(T, async () => {
        const t = await ouvrir(nav, { scheme, largeur, hauteur, mobile });
        await montrer(t.pg, mobile);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await t.pg.waitForTimeout(300);
        await t.pg.evaluate(() => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-lbc-repub]'); if (el) el.scrollIntoView({ block: 'start' }); });
        await t.pg.waitForTimeout(150);
        const basOk = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const el = r.querySelector('[data-lbc-repub] [data-lbc-repondre]'); const corps = r.querySelector('[data-defil="corps6"]'); if (!el || !corps) return false; el.scrollIntoView({ block: 'nearest' }); const e = el.getBoundingClientRect(), c = corps.getBoundingClientRect(); return e.bottom <= c.bottom - 8; });
        let a = await lire(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `atelier-${largeur}-${scheme}.png`) });
        dit(a.bloc && a.compteur === '1/3', `${T} : le compteur du lot « 1 / 3 »`, JSON.stringify({ b: a.bloc, c: a.compteur }));
        dit(a.coupe === '1' && a.reprendre === A3, `${T} : lot coupé ⇒ « Reprendre » nomme CE qui reste`, JSON.stringify({ c: a.coupe, r: a.reprendre }));
        dit(basOk, `${T} : le bas du bloc se lit au-dessus de la barre du bas`);
        dit(a.questions.join(',') === A2 && a.options.join(',') === 'homme,femme,enfant', `${T} : la question de Leboncoin, SES options seules`, JSON.stringify({ q: a.questions, o: a.options }));
        dit(!a.petits.length, `${T} : cibles ≥ 44 px dans le bloc`, JSON.stringify(a.petits));
        dit(!a.debord, `${T} : rien ne déborde`);
        dit(a.geo.cptAligne, `${T} : « 1 / 3 republiées » sur la marge du titre`, JSON.stringify(a.geo));
        dit(a.geo.coupeTxt === 'Coupé : 1 pas encore faite', `${T} : le singulier « 1 pas encore faite »`, a.geo.coupeTxt);
        dit(a.geo.repDedans, `${T} : « Reprendre » dans la carte, sur sa ligne`, JSON.stringify(a.geo));
        dit(a.geo.liMarge >= 10, `${T} : les lignes ont leur marge intérieure (≥ 10 px)`, String(a.geo.liMarge));
        const n0 = (await envoyes(t.pg)).length;
        dit(n0 === 0, `${T} : rien ne part à l'ouverture (aucune reprise toute seule)`, String(n0));
        // « Répondre » sans choix : rien ne part.
        await clic(t.pg, `[data-lbc-repondre="${A2}"]`);
        dit((await envoyes(t.pg)).length === 0, `${T} : « Répondre » sans choix n'envoie rien`);
        await t.pg.evaluate((id) => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-lbc-q="${id}|shoe_type"]`); s.value = 'femme'; s.dispatchEvent(new Event('change')); }, A2);
        await clic(t.pg, `[data-lbc-repondre="${A2}"]`);
        let env = await envoyes(t.pg);
        dit(env.length === 1 && env[0].ids.join(',') === A2 && env[0].reponses && env[0].reponses[A2] && env[0].reponses[A2].shoe_type === 'femme' && env[0].sansRetour !== true,
          `${T} : SA réponse part pour CETTE annonce, la confirmation « sans retour » d'abord`, JSON.stringify(env));
        await t.pg.waitForTimeout(200);
        await t.pg.evaluate(() => { const el = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-ann-confirme="republier_lbc"]'); if (el) el.scrollIntoView({ block: 'start' }); });
        await t.pg.waitForTimeout(150);
        a = await lire(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `confirmation-${largeur}-${scheme}.png`) });
        dit(a.espBoutons.join(',') === 'court,moyen,long' && a.esp === 'court', `${T} : la confirmation montre l'espacement (court par défaut)`, JSON.stringify({ b: a.espBoutons, e: a.esp }));
        dit(/Oui, republier/.test(a.confirme) && /sans retour/.test(a.confirme), `${T} : la confirmation du fond (« sans retour », « Oui, republier »)`, a.confirme.slice(0, 200));
        dit(a.confGeo && a.confGeo.court === 'Supprimée puis remise, même N°.' && a.confGeo.court.split(/\s+/).length <= 8 && a.confGeo.pourquoi && !a.confGeo.resteVisible, `${T} : une phrase de 8 mots au plus, le reste sous « Pourquoi ? »`, JSON.stringify(a.confGeo));
        dit(a.confGeo && a.confGeo.memeLigne, `${T} : « Oui » et « Annuler » alignés sur une ligne`, JSON.stringify(a.confGeo));
        dit(a.espPetits === 0, `${T} : espacement et « Oui » ≥ 44 px`, String(a.espPetits));
        await clic(t.pg, '[data-lbc-esp="long"]');
        a = await lire(t.pg);
        dit(a.esp === 'long', `${T} : SON choix « long » est posé`, a.esp);
        await clic(t.pg, '[data-ann-confirme-ok]');
        await t.pg.waitForTimeout(200);
        env = await envoyes(t.pg);
        const dernier = env[env.length - 1] || {};
        dit(env.length === 2 && dernier.sansRetour === true && dernier.espacement === 'long' && dernier.reponses && dernier.reponses[A2].shoe_type === 'femme',
          `${T} : « Oui » ⇒ la demande part avec l'espacement et SA réponse`, JSON.stringify(dernier));
        // « Reprendre » : SON toucher renvoie CES annonces (confirmation d'abord).
        await clic(t.pg, '[data-lbc-reprendre]');
        env = await envoyes(t.pg);
        const rep = env[env.length - 1] || {};
        dit(env.length === 3 && rep.ids && rep.ids.join(',') === A3 && rep.sansRetour !== true, `${T} : « Reprendre » ⇒ ce qui reste, confirmation d'abord`, JSON.stringify(rep));
        dit(!t.erreurs.length, `${T} : aucune erreur de page`, t.erreurs.join(' | '));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} repub-lbc-panneau : ${ok} verts, ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
