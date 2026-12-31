// ════════════════════════════════════════════════════════════════════════
//  BANC « AUDIT DU PANNEAU, 31 DÉC. » — les points #1 #2 #5 #6 #7 #8 du rapport d'audit (Julien : « tu peux faire 10 fois mieux »).
//  Le VRAI vrm-badge.js + les fichiers du panneau (harnais de grand-panneau.cjs) et le VRAI background.js (scripts/_fond-vm.cjs).
//  Tout est inventé (dépôt public). On juge des data-* et des nombres rendus, jamais un libellé seul.
//   V  « Vendu aujourd'hui » : UNE règle (`vendu9`) pour l'en-tête, la colonne et la pastille du téléphone —
//      ⚠️ 31 déc. (Julien : « dans l'extension où le compte Vinted est connecté, il n'y ait vraiment que les gens du compte Vinted connecté.
//      Pas les autres. ») <un-compte-regle> : TOUJOURS le vendu de CE compte, jamais le jour publié par l'app pour tous les comptes —
//      V1 l'app a publié 150 € (tous comptes) ⇒ le panneau dit quand même les 60 € de CE compte, jamais « Tous tes comptes » ;
//      V2 les ventes du jour de CE compte, toutes lisibles ⇒ 60 €, « Ce compte : … », pas « au moins » ;
//      V3 ventes lues, aucune aujourd'hui ⇒ 0 € (un vrai zéro) ; V3b ventes PAS lues ⇒ « — » + une raison en UNE ligne ; la colonne pareil.
//   M  Messages : « Personne n'attend » seulement quand c'est PROUVÉ ; des non-lus dont l'auteur n'est pas prouvé ⇒ « pas su » (« 2 non lus »),
//      le filtre « À répondre » écrit « — ».
//   A  Automatisations : chaque carte dit sa dernière action (journal du fond, `derniers`), jamais « pas compté par jour » ; le titre compte
//      « Retirer partout » ; le fond rend le dernier geste de chaque sorte (auto à part).
//   T  390 px : UNE ligne de tête (titre · compte · croix) ; la carte de l'Accueil ne sort pas du cadre.
//   N  Annonces : le titre compte la liste affichée ; Stock : « au moins » pour une valeur à l'achat partielle, plus de « N avec un N° ».
//   G  Ventes « Toutes » : chaque colonne de chaque groupe sous son en-tête (± 3 px).
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge attendu.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const B = __dirname, EXT = process.env.BANC_EXT || path.join(B, '..', '..', 'vinted-sync-extension');
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
const CAPT = path.join(process.env.TMPDIR || require('os').tmpdir(), 'banc-ext-audit-31dec');   // les captures (jamais dans le dépôt)
const GP = fs.readFileSync(path.join(B, 'grand-panneau.cjs'), 'utf8');
const UIS = ['vrm-ui.js', 'vrm-mots.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-pages.js', 'vrm-relier.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-tuto.js', 'vrm-mails-regles.js', 'vrm-mails.js', 'vrm-offres.js', 'vrm-accueil.js', 'vrm-pilule.js', 'vrm-fav-auto.js'];
const { ouvrir, LISTES } = new Function('require', 'BADGE', 'UI', 'LOGO', GP.slice(GP.indexOf('const MIN = 60000'), GP.indexOf('const lire = (pg)')) + '\nreturn { ouvrir, LISTES };')(
  require('module').createRequire(path.join(B, 'x.cjs')), require('./_badge-source.cjs')(EXT),   // les feuilles du panneau ouvert (vrm-badge-css.js) puis vrm-badge.js
  "try { Object.defineProperty(navigator, 'language', { get: () => 'fr-FR' }); Object.defineProperty(navigator, 'languages', { get: () => ['fr'] }); } catch (_) {}\n" + UIS.filter((f) => fs.existsSync(path.join(EXT, f))).map(lire).join('\n'), fs.readFileSync(path.join(EXT, 'logo-vrm-96.png')));

let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); } };
const copie = (x) => JSON.parse(JSON.stringify(x));
const H = 3600000, T0 = Date.now();

// L'état servi : la règle `vf` du fond jouée sur chaque vente (vente 0 = aujourd'hui, 60 €) ; le journal : une offre acceptée seule il y a 2 h.
function servi({ sansVenteDuJour = false, ventesPasLues = false } = {}) {
  const L = copie(LISTES);
  if (ventesPasLues) { L.ventes = null; L.automatisations.derniers = {}; return L; }
  L.ventes.liste.forEach((x) => { x.vf = x.vendue; x.vfEur = x.vendue ? x.prix : null; if (sansVenteDuJour) x.date -= 2 * 86400000; });
  L.automatisations.derniers = { offre_acceptee: { t: T0 - 2 * H, p: 48, ta: T0 - 2 * H, pa: 48 }, bordereau: { t: T0 - 35 * 60000 } };
  return L;
}
// L'offre Pro et les chiffres de l'app (comme audit du panneau) ; `auj` : le jour publié par l'app, ou rien.
function fauxFond(auj) {
  const a = window.chrome.runtime.sendMessage, T = Date.now();
  const offre = { etat: 'lu', plan: 'pro', comptes: null, quotas: null, droits: { plateformes: ['vinted'], kops: true, numerosVrm: true, stock: true, compta: true }, prix: { extension: '9,99 €', pro: '19,99 €' }, at: T };
  window.chrome.runtime.sendMessage = (m, cb) => a(m, cb ? (r) => {
    if (m.action === 'etat') r.offre = offre;
    if (m.action === 'accueilChiffres') r = { ok: true, ia: { reste: 20, total: 25 }, benefice: { n: 26, ca: 1684.5, avant: { n: 20, ca: 1500 }, nCout: 21, net: 612.4, at: T, auj: auj || null, hier: null, jours: [] } };
    if (m.action === 'offresCompte' && (!m.quoi || m.quoi === 'lire')) r = { ok: true, connecte: true, plan: 'pro', actif: true, peutGerer: true, statut: 'active', finPeriode: '2027-01-14', paiementOuvert: true, droits: offre.droits };
    cb(r);
  } : undefined);
}

async function panneau(nav, { largeur = 1440, L = servi(), auj = null } = {}) {
  const tel = largeur < 600;
  const t = await ouvrir(nav, { scheme: 'dark', largeur, hauteur: tel ? 844 : 900, mobile: tel, apparence: 'sombre', L });
  await t.pg.evaluate(fauxFond, auj);
  const b = await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return [x.left + x.width / 2, x.top + x.height / 2]; });
  if (tel) await t.pg.touchscreen.tap(...b); else await t.pg.mouse.click(...b);
  await t.pg.waitForTimeout(900);
  const R = (f, x) => t.pg.evaluate(f, x);
  const aller = async (k) => { await R((k) => { const r = document.getElementById('vrm-badge').shadowRoot; const e = r.querySelector(`.side6 [data-onglet-b="${k}"]`) || r.querySelector(`[data-onglet-b="${k}"]`); if (e) e.click(); }, k); await t.pg.waitForTimeout(600); };
  return { t, R, aller };
}

(async () => {
  // ── A (fond) : le dernier geste de chaque sorte, auto à part ; rien d'autre (aucun texte) ; journal vide ⇒ {} ──
  console.log('A — le journal, côté fond (vrai background.js)');
  {
    const src = lire('background.js');
    dit(/derniers: await derniersJournal\(u\)/.test(src), 'A1 automatisationsCarte rend `derniers` (le journal de CE compte)');
    let r = null, vide = null;
    try {
      const { faireFond } = require('../_fond-vm.cjs');
      const F = faireFond({ src: path.join(EXT, 'background.js'), store: { vrmJournal: { 111: [{ t: 1000, s: 'offre_acceptee', p: 48, auto: true }, { t: 2000, s: 'offre_acceptee', p: 50 }, { t: 500, s: 'bordereau' }, { t: 3000, s: 'inconnue' }], 222: [{ t: 9, s: 'favori' }] } } });
      r = typeof F.ctx.derniersJournal === 'function' ? await F.ctx.derniersJournal('111') : null;
      vide = typeof F.ctx.derniersJournal === 'function' ? await F.ctx.derniersJournal('333') : null;
    } catch (e) { r = String(e.message || e); }
    dit(r && r.offre_acceptee && r.offre_acceptee.t === 2000 && r.offre_acceptee.p === 50 && r.offre_acceptee.ta === 1000 && r.offre_acceptee.pa === 48 && r.bordereau && r.bordereau.t === 500 && !r.inconnue && !r.favori, 'A2 le dernier geste par sorte (et le dernier fait seul), une sorte inconnue écartée, un autre compte jamais mêlé', r);
    dit(vide && typeof vide === 'object' && !Object.keys(vide).length, 'A3 journal vide ⇒ {} (« aucune en 30 jours »), pas null', vide);
  }

  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  try {
    // ── V2, M, A, N, G : 1440 sombre, état servi (une vente du jour sur CE compte, l'app n'a pas publié le jour) ──
    console.log('1440 sombre — vendu partiel, messages, automatisations, annonces, stock, ventes');
    {
      const { t, R, aller } = await panneau(nav);
      const h = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, s = r.querySelector('.vh9'); return s ? { v: s.getAttribute('data-mz-vendu'), partiel: s.hasAttribute('data-vh9-partiel'), ps: s.hasAttribute('data-vh9-ps'), txt: s.innerText } : null; });
      try { fs.mkdirSync(CAPT, { recursive: true }); await t.pg.screenshot({ path: path.join(CAPT, 'v2-accueil-ce-compte.png') }); } catch (_) {}
      dit(h && h.v === '60' && !h.partiel && !/au moins/.test(h.txt) && /Ce compte : shop_sophie/.test(h.txt) && !/Tous tes comptes/.test(h.txt), 'V2 Accueil : « 60 € » + « Ce compte : shop_sophie » (ses ventes du jour, toutes lisibles)', h);
      await aller('annonces');
      const c = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.side6 .vj6'); return e ? { v: e.getAttribute('data-vj'), p: e.hasAttribute('data-vj-partiel'), txt: e.innerText } : null; });
      dit(c && c.v === '60' && !c.p && /60/.test(c.txt), 'V2 la colonne dit le même nombre, pas partiel', c);
      const n = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, a = r.querySelector('[data-at9]'), l = r.querySelector('[data-ann-n]'); return { titre: a && a.getAttribute('data-at9'), liste: l && l.getAttribute('data-ann-n'), ligneVue: !!(l && l.closest('.n6') && !l.closest('.n6').hidden && l.closest('.n6').getClientRects().length), vus: r.querySelectorAll('.table6 [data-annonce], .grille5 [data-annonce]').length }; });
      dit(n.titre && n.titre === String(n.vus) && n.titre === n.liste && !n.ligneVue, `N1 Annonces : le titre compte la liste affichée (${n.titre} = ${n.vus} rangées), le nombre n’est pas écrit deux fois`, n);
      await aller('messages');
      const m = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, h = r.querySelector('[data-mt31]'), s = r.querySelector('[data-tc-g="repondre"] b'); return { mt: h && h.getAttribute('data-mt31'), ps: h && h.getAttribute('data-mt31-ps'), seg: s && s.textContent.trim(), segN: s && s.getAttribute('data-n'), nonlus: [...r.querySelectorAll('[data-conv]')].filter((x) => x.closest('.nonlu, [class*="nonlu"]')).length }; });
      dit(m.mt === '' && m.ps === '2' && m.seg === '—' && m.segN === '', 'M1 2 non-lus sans auteur prouvé ⇒ « pas su » (jamais « Personne n’attend »), « À répondre — »', m);
      await aller('automatisations');
      const a = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { n: (r.querySelector('[data-tu17-allumees]') || { getAttribute: () => null }).getAttribute('data-tu17-allumees'), toujours: !!r.querySelector('.ux-toujours[data-tu17="retirer"]'), cartes: [...r.querySelectorAll('.ux-vive')].map((x) => [x.getAttribute('data-tu17'), (x.querySelector('[data-tu17-der]') || { getAttribute: () => null }).getAttribute('data-tu17-der'), (x.querySelector('[data-tu17-auj]') || { getAttribute: () => null }).getAttribute('data-tu17-auj')]), texte: (r.querySelector('.ux-vives') || {}).innerText || '' }; });
      const cs = Object.fromEntries(a.cartes.map((x) => [x[0], x]));
      dit(a.n === String(a.cartes.length + (a.toujours ? 1 : 0)) && a.toujours, `A4 le titre compte chaque automatisation qui tourne, « Retirer partout » compris (${a.n})`, a);
      dit(cs.offres && Math.abs(Number(cs.offres[1]) - (T0 - 2 * H)) < 1000 && cs['av-bordereau'] && Math.abs(Number(cs['av-bordereau'][1]) - (T0 - 35 * 60000)) < 1000, 'A5 chaque carte dit SA dernière action, lue au journal (offres : il y a 2 h ; bordereau : il y a 35 min)', a.cartes);
      dit(cs.paliers && cs.paliers[1] === '0', 'A6 rien au journal en 30 jours ⇒ dit (« aucune »), jamais un chiffre inventé', cs.paliers);
      dit(!/pas compté par jour/.test(a.texte) && /il y a 2 h/.test(a.texte), 'A7 plus de « pas compté par jour »', a.texte.slice(0, 200));
      await aller('stock');
      const s = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot; return { num: !!r.querySelector('[data-ge-v="numerotes"]'), achat: ((r.querySelector('[data-ge-v="achat"] b') || {}).textContent || ''), connus: /prix d’achat connus? sur/.test((r.querySelector('[data-ge-v="achat"]') || {}).innerText || '') }; });
      dit(!s.num && /au moins/.test(s.achat) && !s.connus, 'N2 Stock : valeur à l’achat partielle « au moins », plus de « 5 avec un N° » ni « 1 prix d’achat connu sur 5 » (dits par les carrés)', s);
      await aller('ventes');
      const g = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, t = r.querySelector('.table6[data-groupes9]'); if (!t) return null;
        const h = [...t.querySelectorAll('.th6r .cels6 > *')].map((e) => Math.round(e.getBoundingClientRect().left)), gr = {};
        t.querySelectorAll('ul.rangs[data-gv9]').forEach((u) => { gr[u.getAttribute('data-gv9')] = [...u.querySelector('.tr6').querySelectorAll('.cels6 > *')].map((e) => Math.round(e.getBoundingClientRect().left)); });
        return { h, gr }; });
      const ecart = g ? Math.max(...Object.values(g.gr).map((l) => (l.length === g.h.length ? Math.max(...l.map((x, i) => Math.abs(x - g.h[i]))) : 999))) : 999;
      dit(g && Object.keys(g.gr).length >= 2 && ecart <= 3, `G1 Ventes « Toutes » : chaque colonne de chaque groupe sous son en-tête (écart max ${ecart} px)`, g);
      const v = await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('.vh9'); return s ? s.getAttribute('data-mz-vendu') : null; });
      dit(v === '60', 'V2 Ventes : la même tête (60)', v);
      await t.ctx.close();
    }
    // ── V3 : ventes lues, aucune aujourd'hui ⇒ 0 € (un vrai zéro, jamais « — ») ──
    console.log('1440 sombre — aucune vente aujourd’hui');
    {
      const { t, R } = await panneau(nav, { L: servi({ sansVenteDuJour: true }) });
      const h = await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('.vh9'); return s ? { v: s.getAttribute('data-mz-vendu'), ps: s.hasAttribute('data-vh9-ps'), txt: s.innerText } : null; });
      dit(h && h.v === '0' && !h.ps && /Ce compte/.test(h.txt), 'V3 ventes lues, aucune aujourd’hui ⇒ 0 €, ce compte', h);
      await t.ctx.close();
    }
    // ── V3b : les ventes de CE compte pas lues ⇒ « — » + la raison, sur une ligne ──
    console.log('1440 sombre — vendu pas su');
    {
      const { t, R, aller } = await panneau(nav, { L: servi({ ventesPasLues: true }) });
      const h = await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('.vh9'); return s ? { ps: s.hasAttribute('data-vh9-ps'), h: Math.round(s.getBoundingClientRect().height), raison: ((s.querySelector('[data-vj-raison]') || {}).textContent || '').trim(), txt: s.innerText } : null; });
      dit(h && h.ps && h.raison.length > 5 && h.h <= 94 && !/Tous tes comptes/.test(h.txt), `V3b pas lu ⇒ « — » et la raison, sur ${h && h.h} px (jamais un bloc vide, jamais le chiffre de tous les comptes)`, h);
      await aller('annonces');
      const c = await R(() => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector('.side6 .vj6'); return e ? { v: e.getAttribute('data-vj'), small: ((e.querySelector('small') || {}).textContent || '').trim(), b: (e.querySelector('b') || {}).textContent } : null; });
      dit(c && c.v === '' && c.b === '—' && c.small.length > 5, 'V3b la colonne : « — » et la même raison', c);
      await t.ctx.close();
    }
    // ── V1 : l'app a publié le jour (tous les comptes) ⇒ le panneau dit QUAND MÊME celui de CE compte ──
    console.log('1440 sombre — vendu publié par l’app (tous comptes), ignoré');
    {
      const { t, R } = await panneau(nav, { auj: { n: 3, ca: 150 } });
      const h = await R(() => { const s = document.getElementById('vrm-badge').shadowRoot.querySelector('.vh9'); return s ? { v: s.getAttribute('data-mz-vendu'), partiel: s.hasAttribute('data-vh9-partiel'), txt: s.innerText } : null; });
      try { await t.pg.screenshot({ path: path.join(CAPT, 'v1-app-tous-ignore.png') }); } catch (_) {}
      dit(h && h.v === '60' && !/Tous tes comptes/.test(h.txt) && !/150/.test(h.txt), 'V1 le jour publié par l’app (150 €, tous comptes) n’est PAS montré : 60 € de ce compte', h);
      await t.ctx.close();
    }
    // ── T : 390 au doigt ──
    console.log('390 sombre — la tête et l’Accueil');
    {
      const { t, R, aller } = await panneau(nav, { largeur: 390 });
      const fc = await R(() => [...document.getElementById('vrm-badge').shadowRoot.querySelectorAll('.mz-fc')].map((e) => Math.round(e.getBoundingClientRect().right)));
      dit(fc.length && Math.max(...fc) <= 390, `T1 les cartes de l’Accueil restent dans l’écran (bord droit max ${Math.max(...fc)} px)`, fc);
      for (const k of ['ventes', 'automatisations']) {
        await aller(k);
        const r = await R(() => { const r = document.getElementById('vrm-badge').shadowRoot, q = (s) => r.querySelector('.tete6 > ' + s), y = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null), hh = (e) => (e ? Math.round(e.getBoundingClientRect().height) : 0);
          const cibles = [...r.querySelectorAll('.tete6 > button, .tete6 > .pg12, .tete6 > span > button')].filter((e) => e.getClientRects().length).map(hh);
          return { titre: y(q('h1')), compte: y(q('.pc9')), croix: y(q('.fermer')), tete: hh(r.querySelector('.tete6')), cibles: Math.min(...cibles), page: (r.querySelector('[data-vx]') || { getAttribute: () => '' }).getAttribute('data-page') }; });
        dit(r.page === k && Math.abs(r.croix - r.compte) <= 4 && r.titre - r.compte < 30 && r.tete <= 124 && r.cibles >= 32, `T2 ${k} : titre, compte et croix sur UNE ligne (tête ${r.tete} px), cibles gardées`, r);
      }
      await t.ctx.close();
    }
  } finally { await nav.close(); }
  console.log(`\naudit du panneau, 31 déc. : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
