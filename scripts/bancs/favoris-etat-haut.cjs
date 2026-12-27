// ════════════════════════════════════════════════════════════════════════
//  BANC « FAVORIS : LA RAISON ET LE GESTE EN HAUT » (11 déc. 2026, ext. 5.602.0)
//
//  Julien, 11 déc. 13:52 : « j'ai plus du tout les messages aux favoris ». Sa capture : le grand panneau, page Favoris,
//  « 176 favoris lus · du plus récent au plus ancien » puis 176 rangées SANS case ni bouton. Mesuré sur la vraie base :
//  ce compte n'a plus AUCUN article en vente (52 vendus, 1 brouillon) ⇒ l'aperçu du serveur est « rien », et la phrase
//  « Personne à qui écrire… » était rendue SOUS les 176 rangées — invisible. Même défaut pour « reglages » (le bouton
//  « Écrire mon message » sous la liste) et les autres blocages.
//  Le VRAI vrm-badge.js + vrm-ui.js sur une FAUSSE page vinted.fr (faux `chrome`), des favoris INVENTÉS. On juge, à 1512
//  et 390 (doigt), clair et sombre :
//   E1. « rien » / « bloque·reglages » / « bloque·favoris_absents » : un bloc `[data-fav-haut]` AVANT la liste lue, dans le
//       premier écran : une phrase, UN bouton (« Relire mes favoris », « Écrire mon message », « Lire tous mes favoris »)
//       visible sans défiler ; jamais une liste nue ;
//   E2. « rien » : les CHIFFRES qui l'expliquent (plus en vente · sans article · déjà écrits · attendent une preuve), en nombres
//       (data-n), tirés de l'aperçu (`retires`, `nonProuves`, `totalLus`, `tous`) — jamais 0 affiché ;
//   E3. « pret » : la liste à cocher reste telle quelle (aucun bloc d'en haut) ;
//   G.  bouton ≥ 44 px, rien ne déborde, aucune erreur de page.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la 5.598 (rouge attendu : geste sous la liste).
//  Captures : `BANC_CAPTURES=<dossier>` (sinon scripts/bancs/captures/favoris-etat-haut). Tout est inventé.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT ? path.resolve(process.env.BANC_EXT) : path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.existsSync(path.join(EXT, 'vrm-ui.js')) ? fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8') : '';
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES) : path.join(__dirname, 'captures', 'favoris-etat-haut');
const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGO4eechAAUoApeWrujeAAAAAElFTkSuQmCC', 'base64');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const T0 = Date.now(), MIN = 60000, J = 86400000;
const MODELES = ['Nike Air Max 90 blanches', 'Adidas Samba OG noires', 'New Balance 550 crème', 'Puma Suede bleues', 'Asics Gel-Kayano 14', 'Nike Dunk Low Panda'];
// 176 favoris LUS inventés (la forme de `lus` : id, titre, pseudo, date, photo, etat), du plus récent au plus ancien.
const LUS = Array.from({ length: 176 }, (_, k) => ({ id: 'n' + k, titre: `${MODELES[k % 6]} ${38 + (k % 8)}`, pseudo: 'acheteur_' + k, date: new Date(T0 - (k * 97 + 5) * MIN).toISOString(), photo: `https://images1.vinted.net/banc/l${k % 9}.jpg`, etat: k % 11 === 0 ? 'envoye' : '' }));
const FAVS = Array.from({ length: 8 }, (_, k) => ({ id: 'p' + k, itemId: String(500 + k), pseudo: 'acheteur_' + k, titre: `${MODELES[k % 6]} ${38 + k}`, prix: 40 + k, offre: 36 + k, date: new Date(T0 - k * 37 * MIN).toISOString(), photo: '', cochable: true, envoi: 'a_envoyer', texte: `Bonjour acheteur_${k}, une offre pour toi !` }));
const MESSAGE = { versions: 1, offre: { mode: 'pct', valeur: 5, arrondi: false }, intervalleMinutes: 1, intervalleMaxMinutes: 2, rythme: 'normal' };
// La forme MESURÉE du compte de Julien (11 déc.) : 176 favoris lus, 149 sur des articles vendus ou retirés, 27 sans article.
const ETATS = {
  rien: { etat: 'rien', total: 0, nonProuves: 0, ecartes: 27, lus: LUS, totalLus: 176, file: null, tous: [], totalTous: 27, retires: 149, max: 15, message: MESSAGE },
  reglages: { etat: 'bloque', raison: 'reglages', lus: LUS, totalLus: 176, file: null },
  favoris_absents: { etat: 'bloque', raison: 'favoris_absents', sansMessage: false, file: null },
  pret: { etat: 'pret', total: 8, nonProuves: 0, ecartes: 0, selection: FAVS.map((x) => x.id), liste: FAVS, tous: FAVS, totalTous: 8, retires: 0, max: 15, message: MESSAGE, reglages: { version: 1, message: 'Bonjour {pseudo}', pourcentage: 5, offreMode: 'pct' } },
};
const LISTES = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, offres: [], annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: 0, liste: [], toutes: [], nTous: 0, statuts: {} }, automatisations: null, notifications: { vu: T0, liste: [] }, ventes: { lu: T0, total: 0, liste: [] }, messages: { lu: T0, liste: [] }, autres: null };
const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.619.0', code: '5.619.0', vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true },
  site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 3, maxH: 50, j: 10, maxJ: 200, complet: true }, favoris: { apercu: { at: T0 - MIN, etat: 'rien', total: 0 }, file: null } },
  secu: { niveau: 'ok', texte: 'Tout va bien sur ce compte' }, toutArrete: false, flux: { okAt: T0 - 3 * MIN }, liens: [], capteCoupe: false };

async function ouvrir(nav, { scheme, largeur, hauteur, mobile, AP }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => {
    const u = r.request().url();
    if (/logo-vrm-96\.png/.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: LOGO });
    if (/\/inter-vrm\.woff2$/.test(u)) return fs.existsSync(path.join(EXT, 'inter-vrm.woff2')) ? r.fulfill({ status: 200, contentType: 'font/woff2', body: fs.readFileSync(path.join(EXT, 'inter-vrm.woff2')) }) : r.fulfill({ status: 404, body: '' });
    if (/vinted\.net\/banc\//.test(u)) return r.fulfill({ status: 200, contentType: 'image/png', body: PIXEL });
    return r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#fff;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page Vinted</header><main style="padding:20px;height:2000px">Messages…</main></body></html>' });
  });
  await pg.goto('https://www.vinted.fr/inbox/1');
  await pg.evaluate(({ e, js, ui, ap, L }) => {
    window.__envoyes = []; window.open = () => null;
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version }), lastError: null,
        sendMessage: (msg, cb) => {
          window.__envoyes.push(copie(msg));
          let rep = { ok: true };
          if (msg.action === 'etat') rep = copie(e);
          else if (msg.action === 'carteListes') rep = copie(L);
          else if (msg.action === 'capteLot') rep = { ok: true, lot: null };
          else if (msg.action === 'favorisCarte' && msg.quoi === 'apercu') rep = { ok: true, uid: '111', apercu: copie(ap) };
          else if (msg.action === 'favorisCarte') rep = { ok: false, raison: 'banc' };
          setTimeout(() => cb && cb(rep), 0);
        } },
      storage: { local: { get: (k, cb) => { if (cb) setTimeout(() => cb({}), 0); return Promise.resolve({}); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    if (ui) { const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u); }
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: ETAT, js: BADGE, ui: UI, ap: AP, L: LISTES });
  await pg.waitForTimeout(300);
  await pg.evaluate(async () => { for (let i = 0; i < 30; i++) { if ([...document.fonts].some((f) => /Inter VRM/.test(f.family) && f.status === 'loaded')) return; await new Promise((r) => setTimeout(r, 100)); } });
  return { ctx, pg, erreurs };
}
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(260); };
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(450);
};
const lire = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector(s);
  const vis = (el) => !!(el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none');
  const haut = q('[data-fav-haut]'), liste = q('[data-fav-lus]'), sec = q('section.fav');
  const geste = haut ? [...haut.querySelectorAll('[data-fav-geste] button')].filter(vis) : [];
  const g0 = geste[0] ? geste[0].getBoundingClientRect() : null;
  // Le « geste » de l'ancienne forme (sous la liste) : le bouton d'écriture / la phrase « personne à qui écrire ».
  const ancien = q('[data-fav-rien]') || q('[data-fav-ecrire-bloc]');
  const posAvant = (a, b) => !!(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
  const vu = (el) => { if (!el) return false; const x = el.getBoundingClientRect(); return x.bottom > 0 && x.top < innerHeight && x.height > 0; };
  const debord = [...r.querySelectorAll('[data-fav-haut], [data-fav-haut] *')].some((el) => el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflowX === 'visible' && el.getBoundingClientRect().right > innerWidth + 1);
  return {
    page: (q('[data-vx]') || { getAttribute: () => null }).getAttribute('data-page'), fav: sec ? sec.getAttribute('data-fav') : null,
    haut: haut ? haut.getAttribute('data-fav-haut') : null, phrase: haut ? ((haut.querySelector('.fav-haut-t') || {}).textContent || '') : '',
    gestes: geste.map((b) => b.textContent.trim()), gesteVu: !!(g0 && g0.top >= 0 && g0.bottom <= innerHeight), gesteH: g0 ? Math.round(g0.height) : 0,
    hautAvantListe: liste ? posAvant(haut, liste) : !!haut, ancienApresListe: !!(ancien && liste && posAvant(liste, ancien)), ancienVu: vu(ancien),
    chiffres: haut ? Object.fromEntries([...haut.querySelectorAll('[data-fav-chiffre]')].map((li) => [li.getAttribute('data-fav-chiffre'), Number(li.getAttribute('data-n'))])) : {},
    chiffresTexte: haut ? [...haut.querySelectorAll('[data-fav-chiffre]')].map((li) => li.textContent.trim()) : [],
    rangs: liste ? liste.querySelectorAll('li').length : 0, cases: r.querySelectorAll('input[data-fav-coche]').length, debord,
  };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const TAILLES = [{ T: '1512 clair', largeur: 1512, hauteur: 900, scheme: 'light' }, { T: '1512 sombre', largeur: 1512, hauteur: 900, scheme: 'dark' }, { T: '390 clair', largeur: 390, hauteur: 844, mobile: true, scheme: 'light' }, { T: '390 sombre', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }];
  const ATTENDU = { rien: /Relire mes favoris/, reglages: /Écrire mon message/, favoris_absents: /Lire tous mes favoris/ };
  for (const o of TAILLES) for (const [k, AP] of Object.entries(ETATS)) {
    const T = `${o.T} · ${k}`;
    const t = await ouvrir(nav, Object.assign({}, o, { AP }));
    try {
      await montrer(t.pg, o.mobile);
      await clic(t.pg, '.side6 [data-onglet-b="messages"]'); await clic(t.pg, '.om17 [data-onglet-b="favoris"]');
      await t.pg.waitForTimeout(450);
      const a = await lire(t.pg);
      if (k === 'pret') {
        dit(!a.haut && a.cases > 0, `${T} : E3 — la liste à cocher reste telle quelle (aucun bloc d’en haut)`, JSON.stringify({ h: a.haut, c: a.cases }));
      } else {
        dit(a.haut === (k === 'rien' ? 'rien' : k) && a.hautAvantListe, `${T} : E1 — la raison est EN HAUT, avant la liste lue`, JSON.stringify({ haut: a.haut, avant: a.hautAvantListe, fav: a.fav, page: a.page }));
        dit(a.gestes.length === 1 && ATTENDU[k].test(a.gestes[0]) && a.gesteVu, `${T} : E1 — UN bouton (« ${ATTENDU[k].source} ») visible dans le premier écran`, JSON.stringify({ g: a.gestes, vu: a.gesteVu }));
        dit(a.phrase && a.phrase.split(/\s+/).length <= 8, `${T} : E1 — une phrase de 8 mots au plus`, a.phrase);
        dit(!a.ancienApresListe, `${T} : E1 — plus rien d’utile rendu SOUS la liste`, JSON.stringify({ apres: a.ancienApresListe }));
        dit(a.gesteH >= 44, `${T} : G — le bouton fait 44 px au moins`, a.gesteH);
        if (k === 'rien') dit(a.chiffres.vente === 149 && a.chiffres.sans === 27 && !('preuve' in a.chiffres) && !('deja' in a.chiffres) && a.chiffresTexte.every((x) => !/^0\b/.test(x)),
          `${T} : E2 — les chiffres qui l’expliquent (149 plus en vente · 27 sans article), aucun « 0 »`, JSON.stringify(a.chiffres));
      }
      dit(!a.debord && !t.erreurs.length, `${T} : G — rien ne déborde, aucune erreur de page`, JSON.stringify({ d: a.debord, e: t.erreurs }));
      await t.pg.screenshot({ path: path.join(SORTIE, `${o.T.replace(' ', '-')}-${k}.png`) });
    } catch (e) { ko++; console.log(`  ❌ ${T} — a levé : ${String(e && e.message).slice(0, 220)}`); }
    await t.ctx.close();
  }
  await nav.close();
  console.log(ko ? `\n❌ favoris-etat-haut : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ favoris-etat-haut : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
