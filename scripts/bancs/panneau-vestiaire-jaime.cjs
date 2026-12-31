// ════════════════════════════════════════════════════════════════════════
//  BANC « VESTIAIRE · J'AIME » DU PANNEAU (28 nov., ext. 5.459)
//
//  Julien (28 nov.) : « fais pareil que pour Vinted ». Le VRAI vrm-badge.js + vrm-ui.js + vc-favoris-panneau.js sur une
//  FAUSSE page fr.vestiairecollective.com (faux `chrome`), des personnes INVENTÉES. On juge :
//   J1. l'onglet Favoris sur Vestiaire est le tableau « J'aime » (les pièces du tableau Favoris Vinted : .table6/.tr6/
//       .case5/.art6/.cels6/.et6) : photo, article, prix, acheteur, aimé le, état ;
//   J2. une case seulement sur « À contacter » ; exclu, déjà contacté, plus en vente : l'état dit, pas de case ;
//   J3. segments Tous · Pas encore contactés · Envoyés · Écartés avec leurs nombres ;
//   J4. « tout cocher » ⇒ barre basse « Envoyer à N personnes » ⇒ récapitulatif ⇒ « Confirmer l'envoi » ; RIEN ne part
//       avant (aucun `vcFavEnvoyer`), puis `vcFavEnvoyer` avec ces personnes et `confirme: true` ;
//   J5. pendant l'envoi : « Envoi en cours : 1 envoyés… », « Tout arrêter », la rangée en cours ; « Tout arrêter » ⇒ `vcFavArreter` ;
//   J6. « Réglages » : versions, offre en %, rythme ; « Enregistrer » ⇒ `vcFavReglages` ;
//   J7. (5.711) le message proposé à l'écran + aperçu rempli ; « J'aime sans article » + « Relire mes articles » ;
//       message modifié ⇒ aperçu, confirmation et `vcFavReglages` AVANT `vcFavEnvoyer` ;
//   G.  cibles ≥ 44 px, rien ne déborde, aucune erreur de page — 1512 et 390 (doigt), clair et sombre ; captures.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu (pas de tableau J'aime). Tout est inventé.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const lire = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
const BADGE = require('./_badge-source.cjs')(EXT, lire('vrm-badge.js')), UI = lire('vrm-ui.js'), VCF = lire('vc-favoris-panneau.js');
const LOGO = fs.readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-vestiaire-jaime') : path.join(__dirname, 'captures', 'panneau-vestiaire-jaime');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };
const T0 = Date.now(), H = 3600000;
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');
const MODELES = ['Sac Le Pliage cuir noir', 'Mocassins Gucci Jordaan 40', 'Veste en jean Levi’s M', 'Baskets Veja V-10 blanches 39', 'Ceinture Hermès H réversible', 'Foulard soie imprimé'];
const ETATS = ['nouveau', 'nouveau', 'nouveau', 'envoye', 'deja', 'exclu', 'pas-en-vente', 'nouveau'];
const RANGEES = ETATS.map((etat, i) => ({ cle: `${30000000 + i}-${66660000 + (i % 6)}`, produit: String(66660000 + (i % 6)), acheteur: String(30000000 + i), pseudo: 'amateur_' + i, at: T0 - (i * 5 + 1) * H,
  titre: MODELES[i % 6], photo: `https://images.vestiairecollective.com/produit/${66660000 + (i % 6)}-1_2.jpg`, prix: 120 + i * 15, etat, raison: etat === 'exclu' ? '' : '', cochable: etat === 'nouveau', offreCents: null, le: null }));
const REGLAGES = { versions: ['Bonjour {pseudo}, merci d’avoir aimé {article} ! Il est toujours disponible.', 'Hello {pseudo} ! {article} t’attend, je reste dispo.'], offrePct: 10, rythme: 'normal' };
const LISTE = { ok: true, compte: '11112222', rangees: RANGEES, total: RANGEES.length, sansArticle: 2, exclusPasSu: false, reglages: REGLAGES, envoi: null, enCours: false };
const ETAT = { ok: true, plateforme: 'vestiaire', capte: true, version: '5.459.0', code: '5.459.0', vrm: { ok: true, connecte: true, email: 'sophie@exemple.fr', cloisonne: true },
  site: { id: '11112222', nom: 'boutique_sophie', choix: 'oui', jauge: { h: 3, maxH: 50, j: 9, maxJ: 200, complet: true } }, secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false, flux: { okAt: T0 - 60000 }, liens: [], capteCoupe: false };
const LISTES = { ok: true, plateforme: 'vestiaire', compte: { id: '11112222', nom: 'boutique_sophie' }, annonces: { lu: T0 - 600000, aConfirmer: false, total: 0, liste: [], toutes: [], nTous: 0, statuts: {} }, ventes: { lu: null, total: 0, liste: [] }, messages: null, automatisations: null };

async function ouvrir(nav, { scheme = 'light', largeur = 1512, hauteur = 900, mobile = false } = {}) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/\/inter-vrm\.woff2$/.test(u)) return fs.existsSync(path.join(EXT, 'inter-vrm.woff2')) ? r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(EXT, 'inter-vrm.woff2')) }) : r.fulfill({ status: 404, body: '' });
    if (/images\.vestiairecollective\.com/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vestiaire Collective</header><main style="padding:20px;height:2000px">Mes articles…</main></body></html>' });
  });
  await pg.goto('https://fr.vestiairecollective.com/chat/');
  await pg.evaluate(({ e, js, ui, vcf, L, LV }) => {
    window.__envoyes = [];
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.__liste = copie(LV);
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'vcFavListe') rep = copie(window.__liste);
          else if (msg.action === 'vcFavAnnonces') rep = { ok: true, lus: 12, total: 12 };
          else if (msg.action === 'vcFavLire') rep = { ok: true, lus: 8, cartes: 60, complet: true };
          else if (msg.action === 'vcFavReglages') { window.__liste.reglages = copie(msg.reglages); rep = { ok: true, reglages: copie(msg.reglages) }; }
          else if (msg.action === 'vcFavEnvoyer') { rep = msg.confirme === true ? { ok: true, n: msg.cles.length } : { ok: false }; if (rep.ok) window.__liste.envoi = { n: msg.cles.length, faits: 1, sautes: 0, fin: '', raison: '', prochain: Date.now() + 52000, reste: msg.cles.length - 1, enCours: '', lignes: { [msg.cles[0]]: { etat: 'envoye', raison: 'Message envoyé.' } } }; }
          else if (msg.action === 'vcFavEtat') rep = { ok: true, envoi: copie(window.__liste.envoi) };
          else if (msg.action === 'vcFavArreter') { if (window.__liste.envoi) Object.assign(window.__liste.envoi, { fin: 'arret', raison: 'Arrêté par toi : la suite n’est pas partie.', reste: 0 }); }
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    for (const code of [ui, vcf, js]) { if (!code) continue; const s = document.createElement('script'); s.textContent = code; document.documentElement.appendChild(s); }
  }, { e: ETAT, js: BADGE, ui: UI, vcf: VCF, L: LISTES, LV: LISTE });
  await pg.waitForTimeout(300);
  await pg.evaluate(async () => { for (let i = 0; i < 50; i++) { if ([...document.fonts].some((f) => /^"?Inter VRM"?$/.test(f.family) && f.status === 'loaded')) return; await new Promise((r) => setTimeout(r, 100)); } });
  return { ctx, pg, erreurs };
}
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(250); };
const cocher = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) { b.checked = !b.checked; b.dispatchEvent(new Event('change', { bubbles: true })); } }, sel); await pg.waitForTimeout(250); };
const lireJ = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s);
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const rangs = Array.from(r.querySelectorAll('[data-vf-table] .rangs > li[data-vf-cle]'));
  const carte = q('.carte'), zone = q('.vf6');
  const ctl = zone ? Array.from(r.querySelectorAll('.vf6 button, .vf6 label.case5, .vf6 textarea, .vf6 input[type="number"]')).filter(vis) : [];
  return {
    page: q('[data-vx]') && q('[data-vx]').getAttribute('data-page'), tableau: !!q('[data-vf-table]'),
    entetes: Array.from(r.querySelectorAll('[data-vf-table] .th6r .th6')).filter(vis).map((b) => b.textContent.trim()),
    cles: rangs.map((li) => li.getAttribute('data-vf-cle')), etats: rangs.map((li) => li.getAttribute('data-vf-etat') + '|' + ((li.querySelector('.et6') || {}).textContent || '')),
    cases: rangs.map((li) => !!li.querySelector('input[data-vf-coche]')), coches: rangs.filter((li) => li.hasAttribute('data-coche')).map((li) => li.getAttribute('data-vf-cle')),
    vignettes: r.querySelectorAll('[data-vf-table] img.vig').length,
    segs: Array.from(r.querySelectorAll('[data-vf-filtre]')).map((b) => b.getAttribute('data-vf-filtre') + ':' + b.querySelector('b').textContent),
    bas: q('[data-vf-bas]') ? { n: q('[data-vf-coches]').getAttribute('data-vf-coches'), bouton: q('[data-vf-envoyer]').textContent } : null,
    conf: q('[data-vf-confirmer]') ? q('[data-vf-confirmer]').innerText : '',
    envoi: q('[data-vf-envoi]') ? { k: q('[data-vf-envoi]').getAttribute('data-vf-envoi'), texte: q('[data-vf-envoi]').innerText, arreter: !!q('[data-vf-arreter]') } : null,
    reglages: q('[data-vf-reglages]') ? { versions: r.querySelectorAll('[data-vf-texte]').length, pct: (q('[data-vf-pct]') || {}).value } : null,
    petits: ctl.filter((b) => b.getBoundingClientRect().height < 43.5).map((b) => (b.className || b.tagName) + ':' + Math.round(b.getBoundingClientRect().height) + ':' + (b.innerText || b.getAttribute('aria-label') || '').slice(0, 24)),
    debord: document.documentElement.scrollWidth > window.innerWidth || (carte && carte.scrollWidth > carte.clientWidth + 1) || !!(zone && zone.scrollWidth > zone.clientWidth + 1),
    msg: q('textarea[data-vf-msg]') && vis(q('textarea[data-vf-msg]')) ? q('textarea[data-vf-msg]').value : null,
    apercu: q('[data-vf-apercu]') ? q('[data-vf-apercu]').innerText : '',
    sansArt: q('[data-vf-sans-article]') ? { n: q('[data-vf-sans-article]').getAttribute('data-vf-sans-article'), bouton: !!q('[data-vf-sans-article] [data-vf-annonces]') } : null,
    confMsg: q('[data-vf-conf-message]') ? q('[data-vf-conf-message]').innerText : '',
    regEnvoyes: window.__envoyes.filter((m) => m.action === 'vcFavReglages').map((m) => m.reglages && m.reglages.versions && m.reglages.versions[0]),
    envoyes: window.__envoyes.filter((m) => /^vcFav/.test(m.action)).map((m) => m.action + (m.confirme ? ':confirme' : '') + (m.cles ? ':' + m.cles.length : '')),
  };
});
const cap = async (pg, nom) => { try { await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); } catch (_) {} };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const TAILLES = [{ T: '1512 light', largeur: 1512, scheme: 'light' }, { T: '1512 dark', largeur: 1512, scheme: 'dark' }, { T: '390 light', largeur: 390, hauteur: 844, mobile: true, scheme: 'light' }, { T: '390 dark', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }];
  const NOUVEAUX = RANGEES.filter((x) => x.etat === 'nouveau').map((x) => x.cle);
  for (const o of TAILLES) {
    const T = o.T, N = (s) => T.replace(' ', '-') + '-' + s;
    console.log('\n' + T);
    const t = await ouvrir(nav, o);
    await essaie(T, async () => {
      await montrer(t.pg, o.mobile);
      await clic(t.pg, '[data-onglet-b="favoris"]');
      await t.pg.waitForTimeout(500);
      let a = await lireJ(t.pg);
      dit(a.tableau && a.cles.length === RANGEES.length && a.vignettes === RANGEES.length, `${T} : J1 · Favoris sur Vestiaire = le tableau « J’aime », ${RANGEES.length} rangées, chacune sa photo`, JSON.stringify({ p: a.page, t: a.tableau, n: a.cles.length, v: a.vignettes }));
      if (!o.mobile) dit(a.entetes.join('|') === 'Article|Prix|Acheteur|Aimé le|État', `${T} : J1 · colonnes Article · Prix · Acheteur · Aimé le · État`, a.entetes.join('|'));
      dit(a.cases.every((c, i) => c === (RANGEES[i].etat === 'nouveau')) && /Exclu/.test(a.etats[5]) && /Déjà contacté/.test(a.etats[4]) && /Plus en vente/.test(a.etats[6]) && /Message envoyé/.test(a.etats[3]) && /À contacter/.test(a.etats[0]), `${T} : J2 · une case seulement sur « À contacter » ; exclu, déjà contacté, plus en vente, envoyé : dits`, JSON.stringify(a.etats));
      dit(a.segs.join(' ') === `tous:${RANGEES.length} nouveaux:${NOUVEAUX.length} envoyes:1 ignores:3`, `${T} : J3 · segments avec leurs nombres`, a.segs.join(' '));
      dit(!a.debord && !a.petits.length && !t.erreurs.length, `${T} : G · rien ne déborde, cibles ≥ 44 px, aucune erreur de page`, JSON.stringify({ d: a.debord, p: a.petits.slice(0, 6), e: t.erreurs }));
      await cap(t.pg, N('1-liste'));
      // J7 (5.711) — le message proposé est À L'ÉCRAN sans ouvrir « Réglages », avec l'aperçu exact ; les J'aime sans article
      //    disent leur nombre et « Relire mes articles » ; un message modifié part tel quel (enregistré AVANT l'envoi).
      dit(a.msg === REGLAGES.versions[0] && /amateur_0/.test(a.apercu) && a.apercu.includes(MODELES[0]) && !/\{/.test(a.apercu), `${T} : J7 · le message proposé est visible (texte éditable) avec l’aperçu rempli pour la première personne`, JSON.stringify({ m: a.msg, ap: a.apercu }));
      dit(a.sansArt && a.sansArt.n === '2' && a.sansArt.bouton, `${T} : J7 · « 2 J’aime sans article » + « Relire mes articles »`, JSON.stringify(a.sansArt));
      await clic(t.pg, '[data-vf-annonces]'); await t.pg.waitForTimeout(400); a = await lireJ(t.pg);
      dit(a.envoyes.includes('vcFavAnnonces') && !a.envoyes.some((x) => /^vcFavEnvoyer/.test(x)), `${T} : J7 · « Relire mes articles » ⇒ \`vcFavAnnonces\`, rien d’envoyé`, JSON.stringify(a.envoyes));
      const NEUF = 'Coucou {pseudo}, {article} est encore là si tu veux.';
      await t.pg.evaluate((v) => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('textarea[data-vf-msg]'); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }, NEUF);
      await t.pg.waitForTimeout(250); a = await lireJ(t.pg);
      dit(/^Coucou/.test(a.apercu.replace(/^[^:]*:\s*/, '')) && a.apercu.includes(MODELES[0]), `${T} : J7 · modifier le message met l’aperçu à jour`, a.apercu);
      await cap(t.pg, N('1b-message'));
      // J4 — tout cocher, barre, récapitulatif, rien avant « Confirmer ».
      await cocher(t.pg, 'input[data-vf-tout="tous"]'); a = await lireJ(t.pg);
      dit(a.coches.length === NOUVEAUX.length && a.coches.every((c) => NOUVEAUX.includes(c)) && a.bas && a.bas.bouton === `Envoyer à ${NOUVEAUX.length} personnes`, `${T} : J4 · « tout cocher » coche les ${NOUVEAUX.length} à contacter ⇒ « Envoyer à ${NOUVEAUX.length} personnes »`, JSON.stringify({ c: a.coches, b: a.bas }));
      await cap(t.pg, N('2-selection'));
      await clic(t.pg, '[data-vf-envoyer]'); a = await lireJ(t.pg);
      dit(/Écrire à 4 personnes/.test(a.conf) && /2 versions/.test(a.conf) && /−10 %/.test(a.conf) && !a.envoyes.some((x) => /^vcFavEnvoyer/.test(x)), `${T} : J4 · récapitulatif (versions, offre, rythme) ; rien n’est parti avant « Confirmer l’envoi »`, JSON.stringify({ conf: a.conf, e: a.envoyes }));
      dit(!a.petits.length, `${T} : G · récapitulatif : cibles ≥ 44 px`, JSON.stringify(a.petits));
      dit(/Coucou/.test(a.confMsg) && /amateur_/.test(a.confMsg) && !/\{/.test(a.confMsg), `${T} : J7 · la confirmation montre le message exact qui partira`, a.confMsg);
      await cap(t.pg, N('3-confirmer'));
      await clic(t.pg, '[data-vf-confirmer-oui]'); await t.pg.waitForTimeout(400); a = await lireJ(t.pg);
      dit(a.envoyes.includes(`vcFavEnvoyer:confirme:${NOUVEAUX.length}`), `${T} : J4 · « Confirmer l’envoi » ⇒ \`vcFavEnvoyer\` avec ces ${NOUVEAUX.length} personnes, confirme`, JSON.stringify(a.envoyes));
      { const iR = a.envoyes.indexOf('vcFavReglages'), iE = a.envoyes.findIndex((x) => /^vcFavEnvoyer/.test(x));
        dit(iR >= 0 && iR < iE && a.regEnvoyes[0] === NEUF, `${T} : J7 · le message modifié est enregistré (\`vcFavReglages\`) AVANT \`vcFavEnvoyer\``, JSON.stringify({ e: a.envoyes, r: a.regEnvoyes })); }
      // J5 — pendant l'envoi.
      dit(a.envoi && a.envoi.k === 'actif' && /Envoi en cours : 1 envoyés/.test(a.envoi.texte) && a.envoi.arreter && !a.cases.some(Boolean) && /Message envoyé/.test(a.etats[0]), `${T} : J5 · « Envoi en cours », « Tout arrêter », la rangée envoyée le dit, aucune case pendant l’envoi`, JSON.stringify({ e: a.envoi, et: a.etats[0], c: a.cases }));
      await cap(t.pg, N('4-envoi'));
      await clic(t.pg, '[data-vf-arreter]'); await t.pg.waitForTimeout(500); a = await lireJ(t.pg);
      dit(a.envoyes.includes('vcFavArreter') && a.envoi && a.envoi.k === 'arret' && /arrêté/i.test(a.envoi.texte), `${T} : J5 · « Tout arrêter » ⇒ \`vcFavArreter\`, l’arrêt est dit`, JSON.stringify(a.envoi));
      // J6 — réglages.
      await clic(t.pg, '[data-vf-ouvrir-reglages]'); a = await lireJ(t.pg);
      dit(a.reglages && a.reglages.versions === 2 && a.reglages.pct === '10' && !a.petits.length, `${T} : J6 · réglages : 2 versions, offre 10 %, rythme ; cibles ≥ 44 px`, JSON.stringify({ r: a.reglages, p: a.petits }));
      await cap(t.pg, N('5-reglages'));
      await clic(t.pg, '[data-vf-enregistrer]'); a = await lireJ(t.pg);
      dit(a.envoyes.includes('vcFavReglages'), `${T} : J6 · « Enregistrer » ⇒ \`vcFavReglages\``, JSON.stringify(a.envoyes));
    });
    await t.ctx.close();
  }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} panneau-vestiaire-jaime : ${ok} vert(s), ${ko} rouge(s) — captures dans ${path.relative(process.cwd(), SORTIE)}`);
  process.exit(ko ? 1 : 0);
})();
