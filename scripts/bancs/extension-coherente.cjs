// ════════════════════════════════════════════════════════════════════════
//  BANC « EXTENSION COHÉRENTE » (17 déc., ext. 5.691, `etatunique` + `filtrestatut`)
//  Julien : « sur Vinted ça me dit de me connecter, après ça me dit de relier l'extension à Orion alors que je suis sur
//  ordinateur […] il n'y a rien qui est cohérent » ; « je ne veux pas que d'office tout soit validé […] je veux valider
//  "en vente" et là ça m'affiche les ventes, mais pas devoir tout décocher ».
//  1. CONNEXION : l'état du panneau vient du VRAI background.js (vm, scripts/_fond-vm.cjs) dans quatre états — relié à
//     l'ordinateur (Chrome expose aussi `browser`), relié sur Orion, pas relié, pas su — et est servi au VRAI vrm-badge.js +
//     vrm-ui.js sur une page vinted.fr de bureau (1512). On juge : « Nouvelle version » sur l'ordinateur télécharge le zip
//     Chrome et ne dit jamais « Orion » ; pas relié ⇒ la connexion ; pas su ⇒ jamais « connecte-toi ».
//  2. FILTRES DE STATUT : Annonces (Vinted, Leboncoin, Vestiaire) et Commandes (Vinted) — par défaut aucune case cochée et
//     tout montré ; « En vente » ⇒ seulement elles ; un 2ᵉ s'ajoute ; retoucher retire ; « Tout » remet à zéro ; le choix
//     est rangé par site (chrome.storage) et revient à la réouverture.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : le code d'avant (rouge attendu). Captures : `BANC_CAPTURES` ou
//  `captures/extension-coherente`. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { faireFond } = require('../_fond-vm.cjs');

const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'extension-coherente') : path.join(__dirname, 'captures', 'extension-coherente');
const SUFFIXE = process.env.BANC_SUFFIXE || '';

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 300) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${String(e && e.message).slice(0, 220)}`); return null; } };
const avec = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);

const MIN = 60000, H = 3600000, J = 86400000, T0 = Date.now();
const MODELES = ['Nike Air Max 90 blanches', 'Adidas Samba OG noires', 'New Balance 550 crème', 'Puma Suede bleues', 'Asics Gel-Kayano 14 argent', 'Nike Dunk Low Panda'];
const STATUTS = ['en_vente', 'en_vente', 'brouillon', 'masque', 'en_vente', 'reserve', 'vendu', 'en_vente', 'en_vente', 'brouillon'];
const TOUTES = STATUTS.map((statut, i) => ({ id: String(7000 + i), titre: `${MODELES[i % 6]} ${39 + (i % 6)}`, prix: 55 + i * 5, photo: '', photos: [], num: String(120 + i), depuis: T0 - i * 3 * J, vues: 30 + i, favoris: i % 4, statut }));
const VEN = [['a_expedier'], ['a_expedier'], ['en_route'], ['finalisee'], ['annulee']].map(([etat], i) => ({ tx: String(91000000000 + i), conv: String(80000 + i), titre: `${MODELES[i]} 42`, prix: 60 + i * 10, photo: '', date: T0 - i * 30 * H, etat, vendue: etat !== 'annulee', num: String(200 + i) }));
const comptes = (l) => l.reduce((m, x) => { m[x.statut] = (m[x.statut] || 0) + 1; return m; }, { en_vente: 0, brouillon: 0, masque: 0, reserve: 0, vendu: 0, a_confirmer: 0 });
const listesDe = (plateforme, toutes) => ({ ok: true, plateforme, compte: { id: '111', nom: 'shop_sophie' }, annonces: { lu: T0 - 20 * MIN, aConfirmer: false, total: toutes.length, liste: toutes, toutes, nTous: toutes.length, statuts: comptes(toutes) }, ventes: { lu: T0 - 10 * MIN, total: VEN.length, liste: VEN }, messages: { lu: T0 - 5 * MIN, liste: [] }, automatisations: null, notifications: { vu: T0, liste: [] }, autres: null });
const SITES = {
  vinted: { url: 'https://www.vinted.fr/catalog', toutes: TOUTES },
  leboncoin: { url: 'https://www.leboncoin.fr/mes-annonces', toutes: TOUTES.slice(0, 6).map((x) => Object.assign({}, x, { id: 'l' + x.id })) },
  vestiaire: { url: 'https://www.vestiairecollective.com/', toutes: TOUTES.slice(0, 5).map((x) => Object.assign({}, x, { id: 'v' + x.id })) },
};

// ── L'état du panneau, lu sur le VRAI fond (vm) ──────────────────────────────
const ETATS = {
  'relie-ordinateur': { globales: { browser: { runtime: { id: 'x' } } }, store: {} },
  'relie-orion': { globales: { __vrmOrionCompat: true, browser: { runtime: { id: 'x' } } }, store: {} },
  'pas-relie': { globales: { browser: { runtime: { id: 'x' } } }, store: { __sansSession: true } },
  'pas-su': { globales: { browser: { runtime: { id: 'x' } } }, store: { vrmSession: { access_token: 'jeton.perime', refresh_token: 'r-vivant', user_id: 'owner-banc', email: 'banc@vrm.test', expires_at: Date.now() - 60000 } }, muet: true },
};
async function etatDuFond(cas) {
  const f = faireFond({ src: path.join(EXT, 'background.js'), store: Object.assign({}, cas.store), globales: cas.globales, onglets: [{ id: 7, url: 'https://www.vinted.fr/catalog', status: 'complete', windowId: 1 }] });
  if (cas.muet) { const f0 = f.ctx.fetch; f.ctx.fetch = (u, o) => (/\/auth\/v1\/token/.test(String(u)) ? new Promise(() => {}) : f0(u, o)); }
  const e = await avec(f.envoyer({ from: 'vrm-badge', action: 'etat' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog', windowId: 1 }, url: 'https://www.vinted.fr/catalog' }), 9000);
  if (!e) return null;
  // Une version plus récente est servie (le fond la lit sur vrm.center) : le bandeau « Nouvelle version » s'affiche ; le
  //   LIEN, le paquet et le moteur restent ceux que le vrai fond a décidés.
  e.maj = Object.assign({}, e.maj || {}, { nouvelle: true, servie: '9.0.0', origine: 'main', depassees: [] });
  // Le compte de l'onglet déjà choisi (« Oui, capter ce compte ») : la question du compte ne couvre pas le panneau.
  if (e.site && e.site.id) e.site = Object.assign({}, e.site, { choix: 'oui' });
  return JSON.parse(JSON.stringify(e));
}

async function ouvrir(nav, { url, etat, listes, stockage, largeur = 1512, hauteur = 900, scheme = 'light' }) {
  const ctx = await nav.newContext({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } });
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String((e && e.stack) || e).slice(0, 400)));
  await pg.route('**/*', (r) => (/logo-vrm-96\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: LOGO }) : r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;font-family:sans-serif"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Une page du site</header><main style="padding:20px;height:2000px">…</main></body></html>' })));
  await pg.goto(url);
  await pg.evaluate(({ e, js, ui, L, S }) => {
    window.__envoyes = []; window.__ranges = []; window.__stock = S || {};
    const copie = (x) => JSON.parse(JSON.stringify(x));
    const orig = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (o) { return orig.call(this, Object.assign({}, o, { mode: 'open' })); };
    const lireStock = (k) => { const out = {}; const ks = k == null ? Object.keys(window.__stock) : Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k); for (const x of ks) if (x in window.__stock) out[x] = copie(window.__stock[x]); return out; };
    window.chrome = {
      runtime: { id: 'ext', getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: e.version || '5.695.0' }), lastError: null,
        sendMessage: (msg, cb) => { window.__envoyes.push(copie(msg)); let rep = { ok: true }; if (msg.action === 'etat') rep = copie(e); else if (msg.action === 'carteListes') rep = copie(L); else if (msg.action === 'capteLot') rep = { ok: true, lot: null }; else if (msg.action === 'aimesVcCarte') rep = { ok: true, compte: 'moi', appris: false, articles: [], sansArticle: true }; setTimeout(() => cb && cb(rep), 0); } },
      storage: { local: { get: (k, cb) => { const r = lireStock(k); if (cb) setTimeout(() => cb(r), 0); return Promise.resolve(r); }, set: (o, cb) => { window.__ranges.push(copie(o)); Object.assign(window.__stock, copie(o)); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } },
    };
    const u = document.createElement('script'); u.textContent = ui; document.documentElement.appendChild(u);
    const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s);
  }, { e: etat, js: BADGE, ui: UI, L: listes, S: stockage });
  await pg.waitForTimeout(300);
  return { ctx, pg, erreurs };
}
const montrer = async (pg) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y);
  await pg.waitForTimeout(450);
};
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(220); };
const cocher = async (pg, sel) => { const fait = await pg.evaluate((s) => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (!c) return false; c.checked = !c.checked; c.dispatchEvent(new Event('change')); return true; }, sel); await pg.waitForTimeout(220); return fait; };
const lireFiltre = (pg, liste) => pg.evaluate((liste) => {
  const r = document.getElementById('vrm-badge').shadowRoot;
  const attr = liste === 'annonces' ? 'data-ann-statut' : 'data-ven-statut';
  const menu = r.querySelector(liste === 'annonces' ? '[data-ann-statut-menu]' : '[data-ven-statut-menu]');
  const tout = r.querySelector(`[data-fs-tout="${liste}"]`);
  return {
    coches: Array.from(r.querySelectorAll(`[${attr}]`)).filter((c) => c.checked).map((c) => c.getAttribute(attr)),
    statuts: Array.from(r.querySelectorAll(`[${attr}]`)).map((c) => c.getAttribute(attr)),
    tout: tout ? tout.checked : null,
    resume: menu ? menu.querySelector('summary').innerText.replace(/\s+/g, ' ').trim() : '',
    lignes: liste === 'annonces' ? Array.from(r.querySelectorAll('.table6 [data-annonce]')).map((x) => x.getAttribute('data-annonce')) : Array.from(r.querySelectorAll('[data-vente]')).map((x) => x.getAttribute('data-vente')),
    ranges: window.__ranges.filter((o) => o.vrmFiltresStatut).map((o) => o.vrmFiltresStatut),
    // L'écart AFFICHÉ entre le « · » et le statut choisi (px) : une espace avalée par la mise en page vaut 0.
    ecartPoint: (() => { try { const sm = menu && menu.querySelector('summary'); const sp = sm && sm.querySelector('[data-fs-resume]'); if (!sp) return null;
      for (const nd of sm.childNodes) { if (nd.nodeType !== 3) continue; const i = nd.data.lastIndexOf('·'); if (i < 0) continue; const rg = document.createRange(); rg.setStart(nd, i); rg.setEnd(nd, i + 1);
        return Math.round(sp.getBoundingClientRect().left - rg.getBoundingClientRect().right); } } catch (_) {} return null; })(),
    compte: (() => { const n = r.querySelector('[data-ann-n]'); return n ? n.innerText.trim() : ''; })(),
  };
}, liste);
const texteCarte = (pg) => pg.evaluate(() => { const c = document.getElementById('vrm-badge').shadowRoot.querySelector('.carte'); return c ? c.innerText : ''; });
const majLue = (pg) => pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const a = r.querySelector('[data-maj-telecharger]'); const d = r.querySelector('[data-maj-comment]'); if (d) d.open = true; return { lien: a ? a.getAttribute('href') : null, etapes: Array.from(r.querySelectorAll('[data-maj-etapes] li')).map((l) => l.innerText) }; });

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  const cap = (pg, n) => pg.screenshot({ path: path.join(SORTIE, n + SUFFIXE + '.png') });
  try {
    // ── 1. CONNEXION, quatre états, ordinateur 1512 ─────────────────────────
    for (const [nom, cas] of Object.entries(ETATS)) {
      console.log('\nconnexion · ' + nom);
      await essaie(nom, async () => {
        const etat = await etatDuFond(cas);
        dit(!!etat && etat.ok, `${nom} : le vrai fond rend l'état du panneau`);
        if (!etat) return;
        const t = await ouvrir(nav, { url: SITES.vinted.url, etat, listes: listesDe('vinted', TOUTES) });
        await montrer(t.pg);
        await clic(t.pg, '[data-onglet-b="accueil"]');
        const m = await majLue(t.pg);
        await t.pg.waitForTimeout(150);
        const txt = await texteCarte(t.pg);
        await cap(t.pg, `connexion-${nom}-1512`);
        const orionAttendu = nom === 'relie-orion';
        if (m.lien) dit(orionAttendu ? /VRM-Orion-dossier\.zip$/.test(m.lien) : m.lien === 'https://vrm.center/VRM-extension.zip', `${nom} : « Mettre à jour » télécharge ${orionAttendu ? 'le dossier Orion' : 'le zip Chrome'}`, m.lien);
        else dit(nom === 'pas-relie' || nom === 'pas-su', `${nom} : le bandeau « Nouvelle version » est là`, txt.slice(0, 200));
        if (!orionAttendu) dit(!/Orion/i.test(txt + ' ' + m.etapes.join(' ')), `${nom} : le panneau ne parle jamais d'Orion sur l'ordinateur`, (txt.match(/.{0,40}Orion.{0,40}/i) || [''])[0] + ' | ' + m.etapes.join(' / '));
        if (nom === 'pas-su') dit(!/connecte-toi|Pas connecté|Session expirée/i.test(txt), `${nom} : « pas su » ne dit jamais « connecte-toi »`, (txt.match(/.{0,40}(connecte|expir).{0,40}/i) || [''])[0]);
        if (nom === 'pas-relie') dit(/connect/i.test(txt), `${nom} : pas relié ⇒ la connexion est proposée`, txt.slice(0, 160));
        if (nom.startsWith('relie')) dit(!/connecte-toi|Pas connecté/i.test(txt), `${nom} : relié ⇒ jamais « connecte-toi »`, (txt.match(/.{0,40}connecte.{0,40}/i) || [''])[0]);
        dit(t.erreurs.length === 0, `${nom} : aucune erreur de page`, JSON.stringify(t.erreurs));
        await t.ctx.close();
      });
    }
    // ── 2. FILTRES DE STATUT ────────────────────────────────────────────────
    const ETAT_PANNEAU = await etatDuFond(ETATS['relie-ordinateur']);
    for (const site of ['vinted', 'leboncoin', 'vestiaire']) {
      console.log('\nfiltres · ' + site);
      await essaie(site, async () => {
        const S = SITES[site];
        const e = Object.assign({}, ETAT_PANNEAU, { plateforme: site });
        const L = listesDe(site, S.toutes);
        const enVente = S.toutes.filter((x) => x.statut === 'en_vente').map((x) => x.id);
        const brouillons = S.toutes.filter((x) => x.statut === 'brouillon').map((x) => x.id);
        let t = await ouvrir(nav, { url: S.url, etat: e, listes: L });
        await montrer(t.pg);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await clic(t.pg, '[data-ann-statut-menu] > summary');
        let f = await lireFiltre(t.pg, 'annonces');
        await cap(t.pg, `filtres-${site}-1-defaut`);
        dit(f.coches.length === 0 && f.statuts.length >= 4 && f.lignes.length === S.toutes.length, `${site} : par défaut AUCUNE case cochée, toutes les annonces montrées (${S.toutes.length})`, JSON.stringify(f));
        dit(f.tout === true && /Tout/.test(f.resume), `${site} : « Tout » est la case cochée, « Statut · Tout »`, JSON.stringify({ tout: f.tout, r: f.resume }));
        await cocher(t.pg, '[data-ann-statut="en_vente"]');
        f = await lireFiltre(t.pg, 'annonces');
        await cap(t.pg, `filtres-${site}-2-en-vente`);
        dit(f.coches.join() === 'en_vente' && f.lignes.length === enVente.length && f.lignes.every((id) => enVente.includes(id)) && f.tout === false, `${site} : « En vente » touché ⇒ seulement les ${enVente.length} en vente`, JSON.stringify(f));
        // (17 déc., revue) « Statut · En vente » : une espace de chaque côté du point, telle que l'écran la MONTRE (innerText brut).
        dit(f.ecartPoint != null && f.ecartPoint >= 2, `${site} : le menu dit « Statut · En vente » (une espace VISIBLE après le point)`, JSON.stringify({ ecart: f.ecartPoint }));
        if (f.compte) dit(!/\(s\)|\/i\b/.test(f.compte) && new RegExp('^' + enVente.length + ' ').test(f.compte), `${site} : « ${enVente.length} articles », un vrai pluriel (jamais « article(s) »)`, JSON.stringify(f.compte));
        if (brouillons.length) {
          await cocher(t.pg, '[data-ann-statut="brouillon"]');
          f = await lireFiltre(t.pg, 'annonces');
          dit(f.coches.sort().join() === 'brouillon,en_vente' && f.lignes.length === enVente.length + brouillons.length, `${site} : « Brouillon » s'ajoute (${enVente.length + brouillons.length})`, JSON.stringify(f));
          await cocher(t.pg, '[data-ann-statut="en_vente"]');
          f = await lireFiltre(t.pg, 'annonces');
          dit(f.coches.join() === 'brouillon' && f.lignes.length === brouillons.length, `${site} : retoucher « En vente » la retire`, JSON.stringify(f));
        }
        const rangeSite = (f.ranges[f.ranges.length - 1] || {})['annonces:' + site];
        dit(Array.isArray(rangeSite) && rangeSite.length >= 1, `${site} : le choix est rangé pour CE site (« annonces:${site} »)`, JSON.stringify(f.ranges.slice(-1)));
        const stock = await t.pg.evaluate(() => JSON.parse(JSON.stringify(window.__stock)));
        await t.ctx.close();
        // Réouverture : le choix revient ; « Tout » remet à zéro.
        t = await ouvrir(nav, { url: S.url, etat: e, listes: L, stockage: stock });
        await montrer(t.pg);
        await clic(t.pg, '[data-onglet-b="annonces"]');
        await t.pg.waitForTimeout(200);
        f = await lireFiltre(t.pg, 'annonces');
        dit(Array.isArray(rangeSite) && f.coches.join() === rangeSite.join() && f.lignes.length === S.toutes.filter((x) => rangeSite.includes(x.statut)).length, `${site} : rouvert, le choix revient (${(rangeSite || []).join(',')})`, JSON.stringify(f));
        await clic(t.pg, '[data-ann-statut-menu] > summary');
        await cocher(t.pg, `[data-fs-tout="annonces"]`);
        f = await lireFiltre(t.pg, 'annonces');
        await cap(t.pg, `filtres-${site}-3-tout`);
        dit(f.coches.length === 0 && f.tout === true && f.lignes.length === S.toutes.length, `${site} : « Tout » remet à zéro (aucune case, tout montré)`, JSON.stringify(f));
        if (site === 'vinted') {
          await clic(t.pg, '[data-onglet-b="ventes"]');
          await clic(t.pg, '[data-ven-statut-menu] > summary');
          let v = await lireFiltre(t.pg, 'ventes');
          dit(v.coches.length === 0 && v.tout === true && v.lignes.length === VEN.length, `${site} · Commandes : par défaut aucune case, les ${VEN.length} montrées`, JSON.stringify(v));
          await cocher(t.pg, '[data-ven-statut="a_expedier"]');
          v = await lireFiltre(t.pg, 'ventes');
          await cap(t.pg, `filtres-${site}-4-commandes-a-expedier`);
          dit(v.coches.join() === 'a_expedier' && v.lignes.length === 2, `${site} · Commandes : « À expédier » ⇒ seulement les 2`, JSON.stringify(v));
        }
        dit(t.erreurs.length === 0, `${site} : aucune erreur de page`, JSON.stringify(t.erreurs));
        await t.ctx.close();
      });
    }
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ extension-coherente : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ extension-coherente : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
