// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'IPHONE : LE TOUT PETIT PANNEAU ; L'ORDINATEUR : INCHANGÉ, ET LE ROBOT DIT LES BORDEREAUX (15 déc., 5.655.0)
//
//  Julien (15 déc.) : « je veux que tu enlèves le panneau sur l'extension pour les iPhone pas ordi avec les articles les
//  favoris je veux juste que un tout petit panneau s'affiche avec la dernière mise à jour et les dernières infos captées
//  prend en compte les bordereaux » ; « et le robot doit aussi dire que il capte les bordereaux sur ordi ».
//  Le VRAI panneau (vrm-ui.js, vrm-mots.js, vrm-accueil.js, vrm-capte.js, vrm-badge.js) relié au VRAI fond
//  (`_pont-panneau.cjs`), base inventée ; les écritures passent par les VRAIES fonctions du fond (`storeLabel` : un
//  bordereau PDF rangé ; `annoncerCapte`, appelé par le fond après une écriture acceptée). On juge des data-* et des nombres :
//   P1  iPhone 390 (paquet Orion) : le petit panneau est là, à côté du logo — `data-mini10-n` = annonces:10, ventes:5,
//       bordereaux:1, `data-mini10-at` = l'heure de la trace, l'heure écrite « 14:32 » ;
//   P2  iPhone : le grand panneau n'est JAMAIS monté (ni `.vx6`, ni carte visible, ni lecture des listes `carteListes`),
//       même après un toucher du logo ; le logo replie puis déplie le petit panneau ;
//   P3  iPhone : dans l'écran (gouttière 16 px, rien sous le robot), logo 44 px, deux lignes de 8 mots au plus, jamais
//       « paire », fond = le jeton --carte du panneau (aucune couleur nouvelle), aucun toucher pris à la page (pointer-events: none) ;
//   P4  iPhone, compte reconnu sans trace : « Lecture en cours » (5.684 : elle lit seule, jamais « Ouvre tes annonces » ni « — »), jamais 0 ;
//   P4b compte de l'onglet pas reconnu (aucune lecture possible) : « Ouvre tes annonces », et « Pourquoi ? » du robot le dit ;
//   P5  ordinateur 1512 : rien ne change — le logo ouvre le grand panneau (`.vx6`, data-grand), aucun petit panneau ;
//   P6  ordinateur, robot : un bordereau rangé pendant qu'il était ailleurs (plus de 2 min) est dit à la page suivante —
//       « Lu, dans VRM : 1 bordereau » (`data-bords-trace="1"`) ; la page d'après ne le redit pas ;
//   P7  aucune erreur de page.
//  `--prouve` : sur une copie mutée (le panneau d'avant sur l'iPhone ; le robot qui ne lit plus la trace), le banc rougit.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : le code d'avant ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'orion-mini-panneau');
const PROUVE = process.argv.includes('--prouve');

if (PROUVE) {
  const SRC = path.join(__dirname, '..', '..', 'vinted-sync-extension');
  const MUT = [
    ['vrm-badge.js', "return !CADRE && !LISTES && tel10() && !!e && !!e.vrm && e.vrm.connecte === true", 'return false && !CADRE && !LISTES && tel10() && !!e && !!e.vrm && e.vrm.connecte === true', 'le grand panneau d’avant sur l’iPhone'],
    ['vrm-capte.js', "    setTimeout(lireBords, 1300);\n", '', 'le robot ne lit plus la trace des bordereaux'],
    ['vrm-badge.js', "    if (hote.hasAttribute('data-mini10')) { mini10Replie = !mini10Replie;", "    if (false) { mini10Replie = !mini10Replie;", 'le logo ouvre la carte sur l’iPhone'],
  ];
  let rouges = 0;
  for (const [f, a, b, nom] of MUT) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mini-mut-'));
    fs.cpSync(SRC, d, { recursive: true });
    const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log(`  ❌ mutation introuvable : ${nom}`); rouges = -999; continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--sans-photos'], { env: Object.assign({}, process.env, { BANC_EXT: d }), encoding: 'utf8', timeout: 600000 });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le banc ne la voit pas)'}`);
    if (rouge) rouges++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${rouges === MUT.length ? '✅' : '❌'} --prouve : ${rouges}/${MUT.length} mutations rougissent`);
  process.exit(rouges === MUT.length ? 0 : 1);
}

const P = require('./_pont-panneau.cjs');
const PHOTOS = !process.argv.includes('--sans-photos');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); } };
const H = 3600000, MIN = 60000;
const PDF = Buffer.from('%PDF-1.4\n% bordereau inventé pour le banc\n' + 'x'.repeat(400)).toString('base64');

const LIRE = () => {
  const h = document.getElementById('vrm-badge'); if (!h) return null;
  const r = h.shadowRoot;
  const q = (s) => r.querySelector(s);
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && getComputedStyle(el).display !== 'none';
  const m = q('[data-mini10]'), b = q('.btn'), carte = q('.carte');
  const rect = (el) => { if (!el || !vis(el)) return null; const x = el.getBoundingClientRect(); return { l: x.left, t: x.top, r: x.right, b: x.bottom, w: x.width, h: x.height }; };
  const lignes = m ? Array.from(m.children).map((x) => x.textContent.trim()) : [];
  return {
    hote10: h.hasAttribute('data-mini10'), mini: vis(m), n: m ? m.getAttribute('data-mini10-n') : null, at: m ? m.getAttribute('data-mini10-at') : null, etat: m ? m.getAttribute('data-mini10-etat') : null, lecture: m ? m.getAttribute('data-mini10-lecture') : null,
    lignes, fond: m && vis(m) ? getComputedStyle(m).backgroundColor : '', jeton: (() => { const t = document.createElement('i'); t.style.cssText = 'position:absolute;visibility:hidden;background:var(--carte)'; r.appendChild(t); const v = getComputedStyle(t).backgroundColor; t.remove(); return v; })(), clic: m ? getComputedStyle(m).pointerEvents : '',
    rMini: rect(m), rBtn: rect(b), vx6: !!q('.vx6'), carteVue: vis(carte) && carte.classList.contains('on'), grand: !!carte && carte.hasAttribute('data-grand'),
    vw: innerWidth, vh: innerHeight,
  };
};
const LIRE_ROBOT = () => {
  const h = document.querySelector('vrm-robot'); if (!h || !h.shadowRoot) return null;
  const c = h.shadowRoot.querySelector('[data-coin]'), d = h.shadowRoot.querySelector('[data-dit]');
  return { lu: c && c.getAttribute('data-lu'), trace: c && c.getAttribute('data-bords-trace'), dit: d ? d.textContent : '' };
};
async function attendre(pg, f, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(f).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(100); }
  return e;
}
const PHOTO = async (pg, nom) => { if (!PHOTOS) return; fs.mkdirSync(SORTIE, { recursive: true }); await pg.waitForTimeout(250); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); };
const STORE = (T0, theme) => ({ vrmApparence: theme, vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - 864e5 } },
  vrmAccueilVu: { precedent: T0 - 26 * H, courant: T0 - 2 * H }, vrmFlux: { vinted: { okAt: T0 - 4 * MIN } } });
// Les écritures d'une visite : 10 annonces et 5 ventes (le fond les annonce après une écriture acceptée), un bordereau PDF
//   rangé par la VRAIE `storeLabel` (son adresse porte la vente 11100001).
async function ecrire(m) {
  const items = m.base.items.map((x) => ({ id: String(x.id), t: x.created_at_ts }));
  await m.f.ctx.annoncerCapte('vinted', P.UID, 'annonces', items);
  await m.f.ctx.annoncerCapte('vinted', P.UID, 'ventes', Array.from({ length: 5 }, (_, i) => ({ id: String(11100000 + i), t: Date.now() - (i + 1) * 5 * H })));
  // 17 déc. : plus de « seul candidat » — l'adresse porte la vente (n° de transaction), sinon le PDF n'est relié à AUCUNE vente.
  await m.f.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/shipments/1/label', PDF);
  m.sansIdentite = m.f.lignes[`harvest_${P.UID}_label_11100001`] ? 1 : 0;
  const range = await m.f.ctx.storeLabel('www.vinted.fr', 'https://www.vinted.fr/api/v2/transactions/11100001/shipment/label', PDF);
  await new Promise((r) => setTimeout(r, 200));
  return range;
}
const mots = (t) => String(t || '').split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const theme of PHOTOS ? ['sombre', 'clair'] : ['sombre']) {
      const scheme = theme === 'sombre' ? 'dark' : 'light';
      // ── L'iPhone, après une visite
      const T0 = Date.now();
      let m = await P.monde({ store: STORE(T0, theme) });
      const range = await ecrire(m);
      const tr = ((m.f.store.vrmDerniersLus || {}).c || {})['vinted:' + P.UID] || null;
      dit(range === true && !!m.f.lignes[`harvest_${P.UID}_label_11100001`], `${theme} · le bordereau est rangé par le vrai fond (11100001)`);
      dit(m.sansIdentite === 0, `${theme} · un PDF sans identité de vente n'est relié à aucune vente (17 déc.)`, String(m.sansIdentite));
      let t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 844, mobile: true, orion: true, telephone: true, scheme, robot: true, url: 'https://www.vinted.fr/member/111' });
      let e = await attendre(t.pg, LIRE, (x) => x.mini && x.etat === 'lu', 12000);
      const heure = tr ? new Date(tr.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '?';
      dit(e && e.hote10 && e.mini && e.n === 'annonces:10,ventes:5,bordereaux:1', `${theme} 390 · P1 le petit panneau : 10 annonces · 5 ventes · 1 bordereau`, e && JSON.stringify([e.n, e.etat]));
      dit(e && tr && e.at === String(tr.at) && e.lignes[0] === `Mis à jour à ${heure}`, `${theme} 390 · P1 « Mis à jour à ${heure} » = la dernière écriture acceptée`, e && JSON.stringify([e.at, tr && tr.at, e.lignes]));
      dit(e && e.lignes[1] === '10 annonces · 5 ventes · 1 bordereau', `${theme} 390 · P1 la ligne des nombres`, e && e.lignes[1]);
      dit(e && !e.vx6 && !e.carteVue && !e.grand, `${theme} 390 · P2 le grand panneau n'est pas monté`, e && JSON.stringify([e.vx6, e.carteVue, e.grand]));
      dit(e && e.rBtn && e.rBtn.w >= 44 && e.rBtn.h >= 44, `${theme} 390 · P3 le logo fait 44 px`, e && JSON.stringify(e.rBtn));
      dit(e && e.rMini && e.rMini.l >= 16 + 48 && e.rMini.r <= e.rBtn.l && e.rMini.b <= e.vh && e.rMini.t >= 0 && e.rMini.h >= 44 && e.rMini.w <= 260, `${theme} 390 · P3 dans l'écran, à gauche du logo, hors du coin du robot (≥ 64 px), 260 px au plus`, e && JSON.stringify([e.rMini, e.rBtn]));
      dit(e && e.lignes.length === 2 && e.lignes.every((l) => mots(l) <= 8) && !e.lignes.some((l) => /paire/i.test(l)), `${theme} 390 · P3 deux lignes de 8 mots au plus, jamais « paire »`, e && JSON.stringify(e.lignes));
      dit(e && e.fond && e.fond === e.jeton && e.clic === 'none', `${theme} 390 · P3 fond = le jeton --carte du panneau (aucune couleur nouvelle), aucun toucher pris à la page`, e && JSON.stringify([e.fond, e.jeton, e.clic]));
      await PHOTO(t.pg, `390-${theme}-iphone-mini`);
      // Toucher le logo : replier, puis déplier — jamais le grand panneau.
      await t.montrer();
      e = await attendre(t.pg, LIRE, (x) => !x.mini, 4000);
      dit(e && !e.mini && !e.vx6 && !e.carteVue, `${theme} 390 · P2 le logo replie le petit panneau (aucun grand panneau)`, e && JSON.stringify([e.mini, e.vx6, e.carteVue]));
      await PHOTO(t.pg, `390-${theme}-iphone-replie`);
      await t.montrer();
      e = await attendre(t.pg, LIRE, (x) => x.mini, 4000);
      dit(e && e.mini && !e.vx6 && !e.carteVue, `${theme} 390 · P2 le logo le déplie`, e && JSON.stringify([e.mini, e.vx6, e.carteVue]));
      dit(!t.messages.some((x) => x.msg && x.msg.action === 'carteListes'), `${theme} 390 · P2 aucune lecture des listes (Articles, Favoris…) n'est demandée`, t.messages.filter((x) => x.msg && x.msg.action === 'carteListes').length);
      dit(t.erreurs.length === 0, `${theme} 390 · P7 aucune erreur de page`, t.erreurs.join(' | '));
      await t.fermer();
      // ── L'iPhone, compte sans trace
      m = await P.monde({ store: STORE(T0, theme) });
      t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 844, mobile: true, orion: true, telephone: true, scheme });
      e = await attendre(t.pg, LIRE, (x) => x.mini && x.etat === 'lu', 12000);
      // 5.684 (Julien : « elle doit être capable de lire toute seule ») : compte reconnu, rien d'envoyé encore ⇒ elle LIT SEULE et le dit
      //   (« Lecture en cours »), jamais « Ouvre tes annonces » ; la lecture de la visite est lancée (`mini_lecture_seule`).
      dit(e && e.n === 'annonces:-,ventes:-,bordereaux:-' && e.at === '' && e.lecture === 'en_cours' && e.lignes[0] === 'Lecture en cours' && e.lignes.length === 1, `${theme} 390 · P4 compte reconnu sans trace : « Lecture en cours » (jamais « Ouvre tes annonces », jamais 0)`, e && JSON.stringify([e.n, e.lecture, e.lignes]));
      dit(!!e && !e.lignes.includes('Ouvre tes annonces'), `${theme} 390 · P4 aucun geste demandé quand la lecture est possible`, e && JSON.stringify(e.lignes));
      dit(t.erreurs.length === 0, `${theme} 390 · P7 aucune erreur de page (sans trace)`, t.erreurs.join(' | '));
      await PHOTO(t.pg, `390-${theme}-iphone-sans-trace`);
      await t.fermer();
      // ── 5.684 : le compte de l'onglet PAS reconnu ⇒ aucune lecture possible : là seulement « Ouvre tes annonces »
      m = await P.monde({ store: STORE(T0, theme) });
      m.f.ctx.compteOngletCapte = async () => ({ p: 'vinted', id: '' });
      t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 844, mobile: true, orion: true, telephone: true, scheme });
      e = await attendre(t.pg, LIRE, (x) => x.mini && x.etat === 'lu', 12000);
      dit(e && e.lecture === 'impossible' && e.lignes[0] === 'Ouvre tes annonces', `${theme} 390 · P4b compte pas reconnu : « Ouvre tes annonces » (le seul cas)`, e && JSON.stringify([e.lecture, e.lignes]));
      const rp = await m.f.ctx.robotEtat('https://www.vinted.fr/member/111', 7, 'fr').catch(() => null);
      const dd = rp && Array.isArray(rp.details) ? rp.details.map((d) => d.texte) : [];
      dit(dd.includes('Compte de l’onglet pas reconnu : ouvre tes annonces une fois'), `${theme} 390 · P4b « Pourquoi ? » dit pourquoi`, JSON.stringify(dd));
      await PHOTO(t.pg, `390-${theme}-iphone-compte-inconnu`);
      await t.fermer();
      // ── L'ordinateur : le grand panneau, comme avant
      m = await P.monde({ store: STORE(T0, theme) });
      await ecrire(m);
      t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, scheme });
      await t.montrer();
      e = await attendre(t.pg, LIRE, (x) => x.vx6, 9000);
      dit(e && e.vx6 && e.grand && !e.hote10 && !e.mini, `${theme} 1512 · P5 l'ordinateur ne change pas : le grand panneau, aucun petit panneau`, e && JSON.stringify([e.vx6, e.grand, e.hote10, e.mini]));
      await PHOTO(t.pg, `1512-${theme}-ordinateur`);
      dit(t.erreurs.length === 0, `${theme} 1512 · P7 aucune erreur de page`, t.erreurs.join(' | '));
      await t.fermer();
      // ── L'ordinateur, le robot : un bordereau rangé pendant qu'il était ailleurs
      m = await P.monde({ store: STORE(T0, theme) });
      await ecrire(m);
      { const g = m.f.store.vrmDerniersLus; const c = g && g.c && g.c['vinted:' + P.UID]; if (c) { for (const x of (c.b || [])) x.at -= 10 * MIN; c.at -= 10 * MIN; } }
      await m.f.ctx.chrome.storage.local.set({ vrmRobotLus: [], vrmCapteLots: {}, vrmRobotDits: [], vrmDerniersLus: m.f.store.vrmDerniersLus });   // le direct (2 min) est passé
      t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, scheme, robot: true, url: 'https://www.vinted.fr/my_orders/sold' });
      let r = await attendre(t.pg, LIRE_ROBOT, (x) => x.trace && /bordereau/.test(x.dit), 12000);
      dit(r && r.trace === '1' && /bordereaux:1/.test(r.lu || '') && /Lu, dans VRM : 1 bordereau/.test(r.dit), `${theme} 1512 · P6 le robot dit « Lu, dans VRM : 1 bordereau » à la page suivante`, r && JSON.stringify(r));
      await PHOTO(t.pg, `1512-${theme}-robot-bordereau`);
      dit(t.erreurs.length === 0, `${theme} 1512 · P7 aucune erreur de page (robot)`, t.erreurs.join(' | '));
      await t.fermer();
      t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, scheme, robot: true, url: 'https://www.vinted.fr/my_orders/sold' });
      await t.pg.waitForTimeout(4500);
      r = await t.pg.evaluate(LIRE_ROBOT).catch(() => null);
      dit(r && !r.trace && !/bordereau/.test(r.dit || ''), `${theme} 1512 · P6 la page d'après ne le redit pas`, r && JSON.stringify(r));
      await t.fermer();
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} orion-mini-panneau : ${ok} vert(s), ${ko} rouge(s)${PHOTOS ? ' — images : ' + SORTIE : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
