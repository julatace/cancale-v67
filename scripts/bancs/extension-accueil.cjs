// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'ACCUEIL EN UN COUP D'ŒIL ET LA PAGE DE CONNEXION (10 déc., ext. 5.594, `accueiletat`)
//
//  Julien, 10 déc. : « Dès qu'on l'allume, dès qu'on se connecte dessus, on voit s'il reste des choses à capter, si tout est
//  bien capté, qu'est-ce que l'extension a capté depuis la dernière fois […] On doit bien voir l'état de la connexion. »
//  La VRAIE fenêtre de l'icône (popup.html + vrm-accueil.js) et le VRAI grand panneau (vrm-badge.js), reliés au VRAI fond
//  (background.js en vm, `_pont-panneau.cjs`), base inventée. On juge les data-* et les nombres rendus :
//   A1  connecté : le lien (« Connecté à VRM », le compte, le dernier envoi), Vinted et son compte, « Depuis ta dernière
//       visite » compte ce que le JOURNAL a rangé après la visite d'avant (2 ventes, 3 messages), « Reste à capter » nomme
//       les achats Vinted jamais lus avec la page qui les fait venir ;
//   A2  tout lu depuis < 24 h ⇒ « Tout est à jour », daté ;
//   A3  la base ne répond pas ⇒ « Pas su », JAMAIS « Tout est à jour » (§5) ;
//   A4  VRM a refusé le dernier envoi et une lecture attend ici ⇒ dit, avec « rien n'est perdu » ;
//   A5  pas connecté : la page de connexion dit à quoi sert l'extension en une phrase, UN plein « Se connecter avec VRM »,
//       les trois sites, le formulaire e-mail replié ;
//   A6  la connexion arrive pendant que la fenêtre est ouverte ⇒ « C'est relié » ;
//   A7  « Se connecter » cliqué il y a 20 min et rien ⇒ l'échec dit sa raison et le geste ;
//   A8  l'animation : rien ne bouge au premier dessin ; une capture qui arrive ⇒ la tuile marquée nouvelle, le chiffre
//       compte jusqu'à sa valeur (3 images clés) ;
//   A9  le grand panneau (390 et 1512) montre le même Accueil, la carte « Réparer » dit sa cause.
//  `--prouve` : sur une copie mutée de l'extension (le « pas su » dit « à jour » ; « depuis » sans la visite), le banc doit
//  rougir. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : le code d'avant (sans `accueilEtat`) ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'extension-accueil');
const PROUVE = process.argv.includes('--prouve');

if (PROUVE) {
  // Chaque mutation affaiblit UNE règle ; le banc relancé sur la copie doit rougir.
  const SRC = path.join(__dirname, '..', '..', 'vinted-sync-extension');
  const MUT = [
    ['vrm-accueil.js', "if (r.some((x) => x.etat === null)) return", "if (false) return", '« pas su » dit « à jour »'],
    ['background.js', "if (e.t <= depuis || e.s === 'refus') continue;", "if (e.s === 'refus') continue;", '« depuis » sans la visite d’avant'],
    ['background.js', "return { site: 'vinted', famille: f, etat: !lu ? 'jamais' :", "return { site: 'vinted', famille: f, etat: !lu ? 'ok' :", 'jamais lue comptée « à jour »'],
    ['popup.js', "<p class=\"cx-p\" data-cx-sert>${esc(T('cx_sert'))}</p>", '', 'la phrase « à quoi sert l’extension » retirée'],
  ];
  let rouges = 0;
  for (const [f, a, b, nom] of MUT) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'accueil-mut-'));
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
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const H = 3600000, MIN = 60000;
const iso = (t) => new Date(t).toISOString();

// L'état rendu, lu dans la fenêtre (document) ou dans la racine du panneau.
const LIRE = () => {
  const h = document.getElementById('vrm-badge'); const r = (h && h.shadowRoot) || document;
  const q = (s) => r.querySelector(s), qa = (s) => Array.from(r.querySelectorAll(s));
  const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  return {
    lien: (q('[data-ac-lien]') || { getAttribute: () => null }).getAttribute('data-ac-lien'),
    lienTexte: (q('[data-ac-lien]') || {}).textContent || '',
    sites: qa('[data-ac-site]').map((x) => [x.getAttribute('data-ac-site'), x.getAttribute('data-ac-compte'), x.getAttribute('data-ac-ouvert'), x.textContent.replace(/\s+/g, ' ').trim()]),
    ebay: !!q('[data-ac-ebay]'),
    depuis: (q('[data-ac-depuis]') || { getAttribute: () => null }).getAttribute('data-ac-depuis'),
    visite: (q('[data-ac-visite]') || {}).textContent || '',
    tuiles: qa('[data-ac-sorte]').map((x) => [x.getAttribute('data-ac-sorte'), Number(x.getAttribute('data-ac-n')), x.hasAttribute('data-ac-neuf'), (x.querySelector('[data-ac-chiffre]') || {}).textContent]),
    reste: (q('[data-ac-reste]') || { getAttribute: () => null }).getAttribute('data-ac-reste'),
    resteTexte: (q('[data-ac-reste]') || {}).textContent || '',
    manques: qa('[data-ac-manque]').map((x) => [x.getAttribute('data-ac-manque'), (x.querySelector('[data-ac-ouvrir]') || { getAttribute: () => '' }).getAttribute('data-ac-ouvrir')]),
    charge: !!q('[data-ac-charge]'),
    cx: (q('[data-cx]') || { getAttribute: () => null }).getAttribute('data-cx'),
    cxSert: (q('[data-cx-sert]') || {}).textContent || '',
    cxEtat: (q('[data-etat-phrase]') || {}).textContent || '',
    pleins: qa('.plein').filter(vis).map((x) => x.textContent.trim()),
    sitesCx: qa('.cx-site').length,
    autre: !!q('details.cx-autre') && !(q('details.cx-autre') || {}).open,
    reussi: !!q('[data-cx-reussi]'),
    reparer: (q('[data-reparer-carte]') || { getAttribute: () => null }).getAttribute('data-reparer-carte'),
    boutonsReparer: qa('[data-reparer]').filter(vis).map((x) => !!x.closest('[data-reparer-carte]')),
    reparerTexte: (q('[data-reparer-carte]') || {}).textContent || '',
  };
};
async function attendre(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(80); }
  return e;
}
const JOURNAL = (T0) => [
  ...[1, 2].map((i) => ({ p: 'vinted', c: P.UID, s: 'ventes', id: '9910' + i, t: T0 - 30 * MIN + i })),
  ...[1, 2, 3].map((i) => ({ p: 'vinted', c: P.UID, s: 'messages', id: '7710' + i + '@x', t: T0 - 20 * MIN + i })),
  { p: 'vinted', c: P.UID, s: 'ventes', id: '99000', t: T0 - 5 * H },   // AVANT la visite d'avant : jamais compté
];
const STORE = (T0, extra) => Object.assign({ vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - 864e5 } },
  vrmAccueilVu: { precedent: T0 - 26 * H, courant: T0 - 2 * H }, vrmCapteJournal: JOURNAL(T0), vrmFlux: { vinted: { okAt: T0 - 4 * MIN } } }, extra || {});
const PHOTO = async (pg, nom) => { if (!PHOTOS) return; fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, nom + '.png'), fullPage: true }); };

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const theme of PHOTOS ? ['sombre', 'clair'] : ['sombre']) {
      // ── A1 : connecté, ce qui est arrivé, ce qui reste
      const T0 = Date.now();
      let m = await P.monde({ store: STORE(T0, { vrmApparence: theme }) });
      let t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme: theme === 'sombre' ? 'dark' : 'light' });
      let e = await attendre(t.pg, (x) => !!x.lien && !x.charge && x.reste != null);
      dit(e && e.lien === 'connecte' && /Connecté à VRM/.test(e.lienTexte) && /banc@vrm\.test/.test(e.lienTexte) && /dernier envoi à \d\d:\d\d/.test(e.lienTexte), `${theme} · A1 le lien : connecté, le compte, l'heure du dernier envoi accepté`, e && e.lienTexte);
      const vin = e && e.sites.find((s) => s[0] === 'vinted');
      dit(vin && vin[1] === 'oui' && /Connecté · shop_sophie/.test(vin[3]) && e.sites.length === 3 && e.ebay, `${theme} · A1 les sites : Vinted · shop_sophie, Leboncoin, Vestiaire, la ligne eBay`, e && JSON.stringify(e.sites));
      const tu = Object.fromEntries((e && e.tuiles || []).map((x) => [x[0], x[1]]));
      dit(e && e.depuis === '5' && tu.ventes === 2 && tu.messages === 3 && /Ta dernière visite/.test(e.visite) && !(e.tuiles || []).some((x) => x[2]), `${theme} · A1 depuis ta dernière visite : 2 ventes, 3 messages (l'entrée d'avant la visite écartée), rien d'animé au premier dessin`, e && JSON.stringify([e.depuis, e.tuiles, e.visite]));
      dit(e && e.reste === '1' && e.manques.length === 1 && e.manques[0][0] === 'vinted:achats' && e.manques[0][1] === 'https://www.vinted.fr/my_orders/purchased', `${theme} · A1 reste à capter : les achats Vinted, jamais lus, et la page qui les fait venir`, e && JSON.stringify([e.reste, e.manques]));
      await PHOTO(t.pg, `390-${theme}-fenetre-accueil`);
      // ── A8 : l'animation (une capture qui arrive pendant que la fenêtre est ouverte)
      const sl = m.f.ctx.chrome.storage.local;
      const j = (await sl.get('vrmCapteJournal')).vrmCapteJournal;
      await sl.set({ vrmCapteJournal: j.concat([3, 4, 5, 6].map((i) => ({ p: 'vinted', c: P.UID, s: 'ventes', id: '9920' + i, t: Date.now() }))) });
      e = await attendre(t.pg, (x) => (x.tuiles || []).some((y) => y[0] === 'ventes' && y[2]), 6000);
      dit(e && (e.tuiles || []).some((y) => y[0] === 'ventes' && y[1] === 6 && y[2]), `${theme} · A8 une capture arrive : la tuile Ventes marquée nouvelle, 2 → 6`, e && JSON.stringify(e.tuiles));
      if (PHOTOS && theme === 'sombre') { await PHOTO(t.pg, `anim-1`); await t.pg.waitForTimeout(160); await PHOTO(t.pg, `anim-2`); await t.pg.waitForTimeout(600); await PHOTO(t.pg, `anim-3`); }
      const fin = await attendre(t.pg, (x) => (x.tuiles || []).some((y) => y[0] === 'ventes' && y[3] === '6'), 3000);
      dit(fin && (fin.tuiles || []).some((y) => y[0] === 'ventes' && y[3] === '6'), `${theme} · A8 le chiffre finit sur sa valeur (6)`);
      await t.fermer();
      // ── A2 : tout lu depuis < 24 h
      m = await P.monde({ store: STORE(T0, { vrmApparence: theme }), lignes: { [`harvest_${P.UID}_orders_purchased`]: { type: 'orders_purchased', capturedAt: iso(T0 - 30 * MIN), payload: { my_orders: [] } } } });
      t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme: theme === 'sombre' ? 'dark' : 'light' });
      e = await attendre(t.pg, (x) => x.reste != null && !x.charge);
      dit(e && e.reste === 'a-jour' && /Tout est à jour/.test(e.resteTexte) && /vérifié à \d\d:\d\d/.test(e.resteTexte), `${theme} · A2 tout lu < 24 h : « Tout est à jour », daté`, e && e.resteTexte);
      await PHOTO(t.pg, `390-${theme}-fenetre-tout-a-jour`);
      await t.fermer();
      // ── A3 : la base ne répond pas ⇒ « pas su »
      m = await P.monde({ store: STORE(T0, { vrmApparence: theme }), lectureKO: (u) => /id=in\.\(harvest_/.test(u) },);
      t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme: theme === 'sombre' ? 'dark' : 'light' });
      e = await attendre(t.pg, (x) => x.reste != null && !x.charge);
      dit(e && e.reste === 'pas-su' && !/à jour/.test(e.resteTexte.replace('« à jour »', '')), `${theme} · A3 la base muette : « Pas su », jamais « à jour »`, e && JSON.stringify([e.reste, e.resteTexte]));
      await PHOTO(t.pg, `390-${theme}-fenetre-pas-su`);
      await t.fermer();
      // ── A4 : un refus récent, une lecture gardée ici
      m = await P.monde({ store: STORE(T0, { vrmApparence: theme, vrmFlux: { vinted: { okAt: T0 - 3 * H, koAt: T0 - 10 * MIN, koStatut: 503 } },
        vrmFileCaptures: [{ id: 'cbanc', owner: 'owner-banc', at: T0, exp: T0 + H, essais: 1, rows: [{ id: `harvest_${P.UID}_inbox`, data: { capturedAt: iso(T0 - 9 * MIN) } }] }] }) });
      t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 900, scheme: theme === 'sombre' ? 'dark' : 'light' });
      e = await attendre(t.pg, (x) => !!x.lien && !x.charge);
      dit(e && /VRM a refusé le dernier envoi à \d\d:\d\d : il repart tout seul\./.test(e.lienTexte) && /1 lecture\(s\) gardée\(s\) ici, envoyée\(s\) dès que VRM répond\. Rien n’est perdu\./.test(e.lienTexte), `${theme} · A4 refus et lecture gardée : dits, « rien n'est perdu »`, e && e.lienTexte);
      await PHOTO(t.pg, `390-${theme}-fenetre-refus`);
      await t.fermer();
      // ── A5, A6 : pas connecté, puis la connexion arrive
      m = await P.monde({ store: { __sansSession: true, vrmApparence: theme } });
      t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 760, scheme: theme === 'sombre' ? 'dark' : 'light' });
      e = await attendre(t.pg, (x) => !!x.cx);
      dit(e && e.cx === 'deconnecte' && e.cxSert === 'L’extension lit tes ventes, achats, messages et annonces sur Vinted, Leboncoin et Vestiaire, et les envoie à VRM.' && e.pleins.length === 1 && e.pleins[0] === 'Se connecter avec VRM' && e.sitesCx === 3 && e.autre,
        `${theme} · A5 la connexion : la phrase, UN plein « Se connecter avec VRM », les trois sites, l'e-mail replié`, e && JSON.stringify([e.cx, e.cxSert, e.pleins, e.sitesCx, e.autre]));
      await PHOTO(t.pg, `390-${theme}-connexion`);
      await m.f.ctx.chrome.storage.local.set({ vrmSession: { access_token: 'jeton.banc.defaut', refresh_token: 'r', user_id: 'owner-banc', email: 'banc@vrm.test', expires_at: Date.now() + 864e5 } });
      e = await attendre(t.pg, (x) => x.reussi, 8000);
      dit(e && e.reussi, `${theme} · A6 la connexion arrive : « C'est relié »`, e && JSON.stringify(e));
      await t.pg.waitForTimeout(400); await PHOTO(t.pg, `390-${theme}-connexion-reussie`);
      await t.fermer();
      // ── A7 : « Se connecter » cliqué il y a 20 min, rien n'est venu
      m = await P.monde({ store: { __sansSession: true, vrmApparence: theme, vrmLiaison: { demandeAt: T0 - 20 * MIN } } });
      t = await P.ouvrirFenetre(nav, m, { largeur: 390, hauteur: 760, scheme: theme === 'sombre' ? 'dark' : 'light' });
      e = await attendre(t.pg, (x) => !!x.cx);
      dit(e && e.cx === 'echec' && /n’a pas abouti/.test(e.cxEtat) && /Réessaie/.test(e.cxEtat) && e.pleins[0] === 'Se connecter avec VRM', `${theme} · A7 l'échec : la raison et le geste`, e && JSON.stringify([e.cx, e.cxEtat]));
      await PHOTO(t.pg, `390-${theme}-connexion-echec`);
      await t.fermer();
      // ── A9 : le grand panneau, 390 et 1512
      for (const cfg of [{ largeur: 390, hauteur: 844, mobile: true, orion: true }, { largeur: 1512, hauteur: 900 }]) {
        m = await P.monde({ store: STORE(T0, { vrmApparence: theme }) });
        t = await P.ouvrir(nav, m, Object.assign({ scheme: theme === 'sombre' ? 'dark' : 'light' }, cfg));
        await t.montrer();
        e = await attendre(t.pg, (x) => !!x.lien && x.reste != null && !x.charge);
        dit(e && e.lien === 'connecte' && e.depuis === '5' && e.reste === '1', `${theme} ${cfg.largeur} · A9 le panneau montre le même Accueil`, e && JSON.stringify([e.lien, e.depuis, e.reste]));
        dit(e && e.boutonsReparer.every(Boolean) && (!e.boutonsReparer.length || /Cette page était ouverte avant l’extension\. Réparer la recharge pour moi\./.test(e.reparerTexte)), `${theme} ${cfg.largeur} · A9 « Réparer » jamais sans sa cause (dans sa carte)`, e && JSON.stringify([e.boutonsReparer, e.reparerTexte]));
        if (PHOTOS) { await t.pg.waitForTimeout(300); fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.largeur}-${theme}-panneau-accueil.png`) }); }
        dit(t.erreurs.length === 0, `${theme} ${cfg.largeur} · aucune erreur de page`, t.erreurs.join(' | '));
        await t.fermer();
      }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} extension-accueil : ${ok} vert(s), ${ko} rouge(s)${PHOTOS ? ' — images : ' + SORTIE : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
