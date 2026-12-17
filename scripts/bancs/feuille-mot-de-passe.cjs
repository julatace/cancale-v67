// ════════════════════════════════════════════════════════════════════════════
// BANC : LA FEUILLE « CHANGER MON MOT DE PASSE » EST NETTE (17 déc.)
//        npm run build && BANC_PORT=9471 node scripts/bancs/feuille-mot-de-passe.cjs
// ════════════════════════════════════════════════════════════════════════════
// Captures de la feuille (code reçu par e-mail, #2148), trois défauts vus :
//  P1 la phrase d'aide (« 10 caractères minimum… ») était à moitié coupée sous le titre : le corps défile, la
//     phrase y était remontée de 6 px (`marginTop:-6`) puis rognée par le bord du corps. Elle doit être ENTIÈRE à
//     l'écran : dans la tête de la feuille (qui ne défile jamais) ou dans la partie visible de son conteneur
//     rogné — avant le code, avec le champ du code, et code tapé ;
//  P2 la croix (✕) collait au bord droit (2 px) et dépassait l'arrondi au téléphone — la marge de -8 px de la règle
//     générale des boutons « Fermer » hors de #root : son rond doit tenir DANS la feuille, aligné sur le bord du contenu
//     (le retrait du corps), à 2 px, et au même retrait que la croix d'une autre feuille (« Mon profil ») ;
//  P3 l'invite du champ du code (« Code reçu par e-mail ») prenait l'espacement large des chiffres : champ VIDE,
//     interlettrage normal (celui de l'invite) ; chiffres tapés, espacés ;
//  P5 (Julien n'aime pas les contours) les champs : un fond calme, AUCUNE bordure ; touchés, le fond se marque, aucun anneau ;
//     même drapeau « clavier » posé au toucher d'un champ (lot boutons-propres) ; en navigation au clavier
//     (`html[data-vrm-clavier="nav"]`), un anneau fin (≤ 2 px) sans ombre ;
//  P6 la phrase d'aide tient sur UNE ligne ;
//  P7 les vrais gestes (src/natif/saisie.js) : Tab jusqu'au champ ⇒ l'anneau fin ; un toucher ⇒ aucun anneau.
// Tout se lit sur la forme RENDUE (boîtes, styles calculés, attributs data-*), jamais sur un libellé.
// `SHOTS=<dossier>` : les captures (à REGARDER, §6.2). `LARGEURS=390,1512` restreint.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer, NAVIGATEUR } = require('./_navigateur.cjs');
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 600) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); try { await pg.screenshot({ path: path.join(SHOTS, `${nom}.png`) }); } catch (e) { console.log(`⚠️ capture ${nom} ratée : ${String(e.message || e).split('\n')[0].slice(0, 120)}`); } };
const FEUILLE = '[data-feuille-compte="pw"]';

// La feuille immobile (aucune animation en cours, même forme à 300 ms d'écart ; 6 s au plus).
const immobile = async (pg, sel) => {
  await pg.waitForSelector(sel, { timeout: 8000 }).catch(() => {});
  const forme = () => pg.evaluate((sel) => { const t = [...document.querySelectorAll(sel)]; const F = t[t.length - 1]; if (!F) return null; const b = F.getBoundingClientRect(); const court = F.getAnimations && F.getAnimations({ subtree: true }).some((a) => a.playState === 'running'); return `${Math.round(b.top)}|${Math.round(b.height)}|${getComputedStyle(F).transform}|${court}`; }, sel);
  const fin = Date.now() + 6000; let a = await forme();
  while (Date.now() < fin) { await pg.waitForTimeout(300); const b = await forme(); if (b && b === a && !b.endsWith('|true')) break; a = b; }
};

// Retrait de la croix : du bord droit du ROND visible au bord droit de la feuille (négatif = déborde).
const retraitCroix = (pg, sel) => pg.evaluate((sel) => {
  const t = [...document.querySelectorAll(sel)]; const F = t[t.length - 1]; if (!F) return null;
  const r = F.querySelector('.vrm-fs-croix-rond') || F.querySelector('[data-feuille-croix]'); if (!r) return null;
  const f = F.getBoundingClientRect(), b = r.getBoundingClientRect();
  // le bord droit du CONTENU : celui du corps, moins son retrait intérieur
  const corps = F.querySelector('.vrm-fs-corps, .n-feuille-corps');
  const contenu = corps ? corps.getBoundingClientRect().right - parseFloat(getComputedStyle(corps).paddingRight || '0') : null;
  const bt = r.closest('button'), tete = r.closest('.vrm-fs-tete, .n-feuille-tete, header');
  const cs = (e, k) => e ? k.map((x) => x + ':' + getComputedStyle(e)[x]).join(' ') : '';
  return { droite: Math.round((f.right - b.right) * 10) / 10, contenu: contenu == null ? null : Math.round((f.right - contenu) * 10) / 10, haut: Math.round((b.top - f.top) * 10) / 10, largeurEcran: document.documentElement.clientWidth, rondDroite: Math.round(b.right), feuilleDroite: Math.round(f.right),
    diag: [cs(tete, ['paddingRight', 'marginRight', 'width']), cs(bt, ['width', 'marginRight', 'position', 'right', 'transform']), cs(r, ['width', 'marginRight'])].join(' | ') };
}, sel);

// La phrase d'aide : entière dans chaque ancêtre qui rogne (overflow ≠ visible) jusqu'à la feuille, et dans l'écran.
const aide = (pg) => pg.evaluate((sel) => {
  const F = document.querySelector(sel); if (!F) return { absente: 'feuille' };
  const a = F.querySelector('[data-mdp-aide]'); if (!a) return { absente: 'aide' };
  const b = a.getBoundingClientRect();
  const coupes = [];
  for (let p = a.parentElement; p && p !== F.parentElement; p = p.parentElement) {
    const s = getComputedStyle(p);
    if (s.overflowY === 'visible' && s.overflowX === 'visible') continue;
    const c = p.getBoundingClientRect();
    if (b.top < c.top - 0.5 || b.bottom > c.bottom + 0.5) coupes.push(`${p.className || p.tagName} [${Math.round(c.top)}…${Math.round(c.bottom)}] ⊅ aide [${Math.round(b.top)}…${Math.round(b.bottom)}]`);
  }
  if (b.top < 0 || b.bottom > innerHeight) coupes.push(`écran ⊅ aide [${Math.round(b.top)}…${Math.round(b.bottom)}]`);
  // les lignes : les boîtes de texte de la phrase, regroupées par hauteur
  const rg = document.createRange(); rg.selectNodeContents(a);
  const lignes = new Set([...rg.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top))).size;
  return { coupes, hauteur: Math.round(b.height), lignes, dansTete: !!a.closest('.vrm-fs-tete') };
}, FEUILLE);

// Le champ du code : l'interlettrage calculé, vide puis tapé.
const champCode = (pg) => pg.evaluate((sel) => {
  const i = document.querySelector(`${sel} [data-mdp-code] input`); if (!i) return null;
  let ph = null; try { ph = getComputedStyle(i, '::placeholder').letterSpacing; } catch (_) {}
  return { vide: i.value === '', espacement: getComputedStyle(i).letterSpacing, invite: ph };
}, FEUILLE);
const normal = (v) => v === 'normal' || v === '0px';
// P5 un champ de la feuille : sa bordure, son fond, son anneau (styles calculés).
const champ = (pg, quel) => pg.evaluate(([sel, quel]) => {
  const i = document.querySelector(`${sel} ${quel}`); if (!i) return null;
  const s = getComputedStyle(i);
  const bords = ['Top', 'Right', 'Bottom', 'Left'].map((c) => (s[`border${c}Style`] === 'none' ? 0 : parseFloat(s[`border${c}Width`]) || 0));
  const alpha = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/) || String(c).match(/color\(srgb ([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; };
  return { focus: document.activeElement === i, bordure: Math.max(...bords), fond: s.backgroundColor, fondAlpha: alpha(s.backgroundColor),
    anneau: s.outlineStyle === 'none' ? 0 : parseFloat(s.outlineWidth) || 0, ombre: s.boxShadow, clavier: document.documentElement.hasAttribute('data-vrm-clavier') };
}, [FEUILLE, quel]);
const sansAnneau = (c) => !!c && c.anneau === 0 && (c.ombre === 'none' || !c.ombre);

// ── P4 : la tête ne mange pas le début du contenu, sur plusieurs feuilles (SheetShell et la Feuille native) ──────
// À l'ouverture, la première rangée VISIBLE du corps (un texte, un champ, un bouton, une image) commence sous le bas
// de la tête de la feuille (titre, croix, poignée) — jamais remontée dessous par une marge négative. Garde honnête :
// vert là où main est juste, rouge sur « Changer mon mot de passe » d'avant (marginTop -6). Le lot à envoyer (62009,
// la capture « N° 10 » du banc lot-annule) s'ouvre en haut : son « Prix d'achat » coupé venait du scrollIntoView du banc.
const VOULUES = String(process.env.FEUILLES || 'motdepasse,vente,lot,actions,comptes,filtres').split(',').map((x) => x.trim()).filter(Boolean);
const fermerTout = async (pg) => { for (let i = 0; i < 4; i++) { if (!(await pg.$('[data-feuille], .n-feuille'))) return; await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); } };
const visibleClic = async (pg, sels) => { for (const s of sels) { const l = pg.locator(s).filter({ visible: true }).first(); if (await l.count()) { await l.tap({ timeout: 5000 }).catch(() => l.click({ timeout: 5000 })); await pg.waitForTimeout(700); return true; } } return false; };
const FEUILLES_P4 = [
  { id: 'motdepasse', nom: 'Changer mon mot de passe', tab: 'settings', sel: FEUILLE, ouvrir: async (pg) => {
    for (let i = 0; i < 4 && !(await pg.$('[data-reglage-id="motdepasse"]')); i++) { const c = pg.getByText(i % 2 === 0 ? 'Mon compte' : 'Connexion et sécurité', { exact: true }).last(); if (await c.count()) { await c.click().catch(() => {}); await pg.waitForTimeout(1200); } }
    const r = await pg.$('[data-reglage-id="motdepasse"]'); if (!r) return false; await r.click(); await pg.waitForSelector(FEUILLE, { timeout: 6000 }).catch(() => {}); return !!(await pg.$(FEUILLE)); } },
  { id: 'vente', nom: 'Ventes ⋯', tab: 'ventes', sel: '[data-vn-v4-plus-feuille]', ouvrir: async (pg) => {
    await pg.waitForSelector('[data-vn-rang]', { timeout: 15000 }).catch(() => {});
    if (!(await visibleClic(pg, ['[data-vn-rang]']))) return false;
    await pg.waitForSelector('[data-vn-v4-plus-fiche]', { timeout: 10000 }).catch(() => {});
    if (!(await visibleClic(pg, ['[data-vn-v4-plus-fiche]']))) return false;
    await pg.waitForSelector('[data-vn-v4-plus-feuille]', { timeout: 8000 }).catch(() => {}); return !!(await pg.$('[data-vn-v4-plus-feuille]')); } },
  { id: 'lot', nom: 'Ventes ⋯ du lot à envoyer (Prix d’achat vide)', tab: 'ventes', sel: '[data-vn-v4-plus-feuille]', ouvrir: async (pg) => {
    await pg.waitForSelector('[data-vn-rang="v:62009"]', { timeout: 15000 }).catch(() => {});
    if (!(await visibleClic(pg, ['[data-vn-rang="v:62009"]']))) return false;
    await pg.waitForSelector('[data-vn-v4-plus-fiche]', { timeout: 10000 }).catch(() => {});
    if (!(await visibleClic(pg, ['[data-vn-v4-plus-fiche]']))) return false;
    await pg.waitForSelector('[data-vn-v4-plus-feuille]', { timeout: 8000 }).catch(() => {}); return !!(await pg.$('[data-vn-v4-plus-feuille]')); } },
  { id: 'actions', nom: 'Annonces ⋯ (un article)', tab: 'annonces', sel: '[data-ad-feuille-gestes]', ouvrir: async (pg) => {
    await pg.waitForTimeout(1500);
    // Les touches « ⋯ » sont cachées sous la rangée (révélées au glissé) : l'appui long / clic droit de la rangée ouvre la même feuille.
    await pg.waitForSelector('[data-ad-rangee] .n-ar-corps', { timeout: 20000 }).catch(() => {});   // la liste finit de charger
    const r = pg.locator('[data-ad-rangee] .n-ar-corps').first(); if (!(await r.count())) return false;
    await r.click({ button: 'right' });
    await pg.waitForSelector('[data-ad-feuille-gestes]', { timeout: 6000 }).catch(() => {}); return !!(await pg.$('[data-ad-feuille-gestes]')); } },
  { id: 'comptes', nom: 'Comptes', tab: 'annonces', sel: '[data-fsc-feuille="comptes"]', ouvrir: async (pg) => {
    await pg.waitForTimeout(1500);
    if (!(await visibleClic(pg, ['[data-fsc-ouvrir="comptes"]', '[data-ad-v4-r="compte"]']))) return false;
    await pg.waitForSelector('[data-fsc-feuille="comptes"]', { timeout: 6000 }).catch(() => {}); return !!(await pg.$('[data-fsc-feuille="comptes"]')); } },
  { id: 'filtres', nom: 'Filtres', tab: 'annonces', sel: '[data-ad-menu-filtre], [data-n-feuille-couche] .n-feuille', ouvrir: async (pg) => {
    await pg.waitForTimeout(1500);
    if (!(await visibleClic(pg, ['[data-ad-v4-rond-filtres]', '[data-ad-filtre-v3]']))) return false;
    await pg.waitForSelector('[data-ad-menu-filtre], [data-n-feuille-couche][data-n-etat="ouverte"] .n-feuille', { timeout: 6000 }).catch(() => {}); return !!(await pg.$('[data-ad-menu-filtre], [data-n-feuille-couche] .n-feuille')); } },
];
// Le jeu : celui du nouveau vendeur, plus des ventes numérotées (dont le N° 10), inventées, de la vraie forme.
const jeuP4 = () => {
  const L = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  const iso = (j) => new Date(Date.now() - j * 86400000).toISOString();
  const v = (tx, titre, eur, statut, tus, j) => ({ transaction_id: tx, conversation_id: tx + 9000, title: titre, price: { amount: String(eur), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: iso(j), photo: null });
  const ventes = [v(64100, 'Nike Air Max 90 Essential blanche taille 42', 120, 'Bordereau envoyé au vendeur', 'needs_action', 0.3), v(64101, 'Adidas Samba OG noire T39', 95, "Commande expédiée et en cours d'acheminement ! ", 'waiting', 1)];
  // (17 déc.) + le LOT du banc lot-annule (« 3 Lot 3 articles », transaction 62009, à envoyer, son bordereau reçu par e-mail,
  // « Prix d'achat » vide : le champ « Payé € ») — la feuille « N° 10 » de sa capture.
  ventes.push({ transaction_id: 62009, title: '3 Lot 3 articles', price: { amount: '150', currency_code: 'EUR' }, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: iso(0.03), photo: null });
  L.push({ id: 'email_bord_62009', data: { transaction: '62009', filename: 'bordereau-62009.pdf', pdfB64: 'JVBERi0x', modele: '3 Lot 3 articles', account: 'vendeuse_a', receivedAt: iso(0.025), dateLimite: new Date(Date.now() + 2 * 86400000).toLocaleDateString('fr-FR') } });
  const r = L.find((x) => x.id === 'harvest_111_orders_sold'); if (r) r.data.payload.my_orders = ventes;
  for (const s of ventes) L.push({ id: `harvest_111_txn_${s.transaction_id}`, data: { capturedAt: iso(0.01), payload: { transaction: { id: s.transaction_id, item_id: s.transaction_id + 500000, status: 230, status_title: 'Payée', status_updated_at: iso(0.5), shipment: { id: s.transaction_id + 1, status: 1, status_title: '', status_updated_at: iso(0.5) } } } } });
  return { lignes: L, comptes: NV.JEU_COMPTES, ecritures: 0 };
};
// La feuille du dessus : sa tête, son corps, la première rangée visible du corps.
const teteContenu = (pg, sel) => pg.evaluate((sel) => {
  const t = [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length); const R0 = t[t.length - 1]; if (!R0) return null;
  const R = R0.closest('.n-feuille, .vrm-fs') || R0;
  const tete = R.querySelector(':scope > .n-feuille-tete, :scope > .vrm-fs-tete') || R.querySelector(':scope > .vrm-fs-poignee-zone');
  const corps = R.querySelector(':scope > .n-feuille-corps, :scope > .vrm-fs-corps'); if (!tete || !corps) return { tete: !!tete, corps: !!corps };
  const vu = (e) => { const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  let premier = null;
  for (const e of corps.querySelectorAll('*')) {
    const b = e.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || !vu(e)) continue;
    const texte = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (texte || /^(INPUT|BUTTON|IMG|SELECT|TEXTAREA|svg)$/i.test(e.tagName)) { premier = { haut: Math.round(b.top * 10) / 10, bas: Math.round(b.bottom), quoi: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 40), marge: getComputedStyle(e).marginTop }; break; }
  }
  const tb = tete.getBoundingClientRect(), cb = corps.getBoundingClientRect();
  return { teteBas: Math.round(tb.bottom * 10) / 10, corpsHaut: Math.round(cb.top), corpsDefile: Math.round(corps.scrollTop), feuilleDefile: Math.round(R.scrollTop), tetePos: getComputedStyle(tete).position, premier };
}, sel);
const crochets = (pg) => pg.evaluate(() => [...document.querySelectorAll('button, [role="button"], a')].filter((b) => b.getClientRects().length).map((b) => [...b.attributes].filter((a) => a.name.startsWith('data-')).map((a) => a.name + (a.value ? '=' + a.value.slice(0, 20) : '')).join(' ')).filter(Boolean).slice(0, 40).join(' ; '));

(async () => {
  await new Promise((r) => NV.srv.listen(NV.PORT, r));
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const T = `${NAVIGATEUR} ${W} sombre`;
      const o = await NV.ouvrir(nav, { W, sombre: true, base: { lignes: NV.JEU_LIGNES, comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'settings' });
      const pg = o.pg;
      try {
        await pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const n0 = o.journal.erreurs.length;
        // 1. La référence : la croix d'une autre feuille de l'app (« Mon profil », SheetShell).
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:profil-ouvrir', { detail: {} })));
        await immobile(pg, '[data-feuille]');
        const ref = await retraitCroix(pg, '[data-feuille]');
        // la croix d'une feuille : DANS la feuille, son rond aligné sur le bord du contenu (le retrait du corps), à 2 px
        const aligne = (c) => !!c && c.rondDroite <= c.feuilleDroite && c.rondDroite <= c.largeurEcran && c.contenu != null && Math.abs(c.droite - c.contenu) <= 2;
        dit(aligne(ref), `P2 ${T} « Mon profil » : le rond de la croix est au retrait du contenu`, JSON.stringify(ref));
        for (let i = 0; i < 4 && (await pg.$('[data-feuille]')); i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(350); }
        // 2. La feuille du mot de passe, par le chemin du vendeur : la rangée `motdepasse` (dans sa catégorie au téléphone).
        for (let i = 0; i < 4 && !(await pg.$('[data-reglage-id="motdepasse"]')); i++) {
          // la catégorie qui contient la rangée : « Mon compte » puis « Connexion et sécurité » — un libellé sert ici à
          // AVANCER comme le doigt du vendeur, jamais à juger
          const pas = i % 2 === 0 ? 'Mon compte' : 'Connexion et sécurité';
          const c = pg.getByText(pas, { exact: true }).last();
          if (await c.count()) { await c.click().catch(() => {}); await pg.waitForTimeout(1200); }
        }
        const rangee = await pg.$('[data-reglage-id="motdepasse"]');
        dit(!!rangee, `${T} la rangée « mot de passe » (data-reglage-id=motdepasse) est atteinte`);
        if (!rangee) { await capture(pg, `introuvable-${W}`); continue; }
        await rangee.click();
        await immobile(pg, FEUILLE);
        await pg.fill(`${FEUILLE} input[type="password"]`, 'NouveauSecret2026');
        await pg.waitForTimeout(250);
        // P2 la croix
        const cr = await retraitCroix(pg, FEUILLE);
        dit(aligne(cr), `P2 ${T} la croix tient dans la feuille, son rond au retrait du contenu`, JSON.stringify(cr));
        dit(!!cr && !!ref && Math.abs(cr.droite - ref.droite) <= 2, `P2 ${T} la croix est au même retrait que celle de « Mon profil » (à 2 px)`, JSON.stringify({ ici: cr, profil: ref }));
        // P1 l'aide, avant le code
        let a = await aide(pg);
        dit(!a.absente && !a.coupes.length, `P1 ${T} la phrase d'aide est entière (avant le code)`, JSON.stringify(a));
        dit(!a.absente && a.lignes === 1, `P6 ${T} la phrase d'aide tient sur une ligne`, JSON.stringify(a));
        await capture(pg, `1-avant-code-${W}`);
        // Le code demandé (la route de réauthentification du banc répond 200).
        const boutons = await pg.$$(`${FEUILLE} .vrm-fs-corps button`);   // le dernier : « Recevoir le code »
        if (boutons.length) await boutons[boutons.length - 1].click(); await pg.waitForSelector(`${FEUILLE} [data-mdp-code] input`, { timeout: 5000 }).catch(() => {});
        await pg.waitForTimeout(500);
        a = await aide(pg);
        dit(!a.absente && !a.coupes.length, `P1 ${T} la phrase d'aide est entière (champ du code ouvert)`, JSON.stringify(a));
        // P5 les champs : un fond calme, aucune bordure ; au focus (doigt / souris), le fond se marque, AUCUN anneau
        // le doigt : un vrai toucher (src/natif/saisie.js, s'il est là, pose le drapeau « champ » ; jamais « nav »)
        { const l = pg.locator(`${FEUILLE} [data-mdp-code] input`); if (W <= 500) await l.tap().catch(() => l.click()); else await l.click().catch(() => {}); }
        await pg.waitForTimeout(300);
        const pwC = await champ(pg, 'input[type="password"]'), codeC = await champ(pg, '[data-mdp-code] input');
        for (const [nom, c] of [['mot de passe', pwC], ['code', codeC]]) dit(!!c && c.bordure === 0 && c.fondAlpha != null && c.fondAlpha > 0, `P5 ${T} champ « ${nom} » : un fond, aucune bordure`, JSON.stringify(c));
        dit(!!codeC && codeC.focus && sansAnneau(codeC), `P5 ${T} champ touché : aucun anneau`, JSON.stringify(codeC));
        dit(!!codeC && !!pwC && codeC.focus && !pwC.focus && codeC.fond !== pwC.fond, `P5 ${T} champ touché : son fond se marque`, JSON.stringify({ focus: codeC, autre: pwC }));
        await capture(pg, `5-champ-touche-${W}`);
        // champ touché quand le lot boutons-propres a posé son drapeau (sans valeur, ou « champ ») : toujours AUCUN anneau
        for (const v of ['', 'champ']) {
          await pg.evaluate((v) => document.documentElement.setAttribute('data-vrm-clavier', v), v);
          await pg.waitForTimeout(150);
          const c = await champ(pg, '[data-mdp-code] input');
          dit(!!c && c.focus && sansAnneau(c), `P5 ${T} champ touché, drapeau « ${v || 'vide'} » : aucun anneau`, JSON.stringify(c));
        }
        // en NAVIGATION au clavier (data-vrm-clavier="nav") : un anneau FIN, sans ombre large
        await pg.evaluate(() => document.documentElement.setAttribute('data-vrm-clavier', 'nav'));
        await pg.waitForTimeout(150);
        const kb = await champ(pg, '[data-mdp-code] input');
        dit(!!kb && kb.focus && kb.anneau > 0 && kb.anneau <= 2 && (kb.ombre === 'none' || !kb.ombre), `P5 ${T} au clavier : un anneau fin (≤ 2 px), sans ombre`, JSON.stringify(kb));
        await capture(pg, `5-champ-clavier-${W}`);
        await pg.evaluate(() => document.documentElement.removeAttribute('data-vrm-clavier'));
        // P7 les VRAIS gestes (src/natif/saisie.js pose le drapeau) : Tab jusqu'au champ ⇒ l'anneau fin ; un toucher ⇒ aucun
        await pg.focus(`${FEUILLE} input[type="password"]`).catch(() => {});
        await pg.keyboard.press('Tab'); await pg.waitForTimeout(150);
        for (let i = 0; i < 4 && !(await pg.evaluate((s) => document.activeElement === document.querySelector(`${s} [data-mdp-code] input`), FEUILLE)); i++) { await pg.keyboard.press('Tab'); await pg.waitForTimeout(120); }
        const tab = await champ(pg, '[data-mdp-code] input');
        const drapeauTab = await pg.evaluate(() => document.documentElement.getAttribute('data-vrm-clavier'));
        dit(!!tab && tab.focus && tab.anneau > 0 && tab.anneau <= 2 && (tab.ombre === 'none' || !tab.ombre), `P7 ${T} Tab jusqu'au champ : l'anneau fin`, JSON.stringify({ ...tab, drapeau: drapeauTab }));
        await capture(pg, `7-tab-${W}`);
        const cible = pg.locator(`${FEUILLE} [data-mdp-code] input`);
        if (W <= 500) await cible.tap().catch(() => cible.click()); else await cible.click();
        await pg.waitForTimeout(200);
        const tap = await champ(pg, '[data-mdp-code] input');
        const drapeauTap = await pg.evaluate(() => document.documentElement.getAttribute('data-vrm-clavier'));
        dit(!!tap && tap.focus && sansAnneau(tap), `P7 ${T} un toucher sur le champ : aucun anneau`, JSON.stringify({ ...tap, drapeau: drapeauTap }));
        // un autre champ touché (sans passer par le clavier) : toujours aucun anneau
        const pwL = pg.locator(`${FEUILLE} input[type="password"]`);
        if (W <= 500) await pwL.tap().catch(() => pwL.click()); else await pwL.click();
        await pg.waitForTimeout(200);
        const tap2 = await champ(pg, 'input[type="password"]');
        dit(!!tap2 && tap2.focus && sansAnneau(tap2), `P7 ${T} un autre champ touché : aucun anneau`, JSON.stringify(tap2));
        await capture(pg, `7-toucher-${W}`);
        await pg.focus(`${FEUILLE} [data-mdp-code] input`).catch(() => {});
        // P3 l'invite du code
        const v = await champCode(pg);
        dit(!!v && v.vide && normal(v.espacement) && (v.invite == null || normal(v.invite)), `P3 ${T} champ du code vide : l'invite garde l'interlettrage normal`, JSON.stringify(v));
        await capture(pg, `2-code-${W}`);
        await pg.fill(`${FEUILLE} [data-mdp-code] input`, '123456');
        await pg.waitForTimeout(250);
        const t = await champCode(pg);
        dit(!!t && !t.vide && !normal(t.espacement), `P3 ${T} chiffres tapés : ils restent espacés`, JSON.stringify(t));
        a = await aide(pg);
        dit(!a.absente && !a.coupes.length, `P1 ${T} la phrase d'aide est entière (code tapé)`, JSON.stringify(a));
        const cr2 = await retraitCroix(pg, FEUILLE);
        dit(aligne(cr2), `P2 ${T} la croix reste à sa place, code ouvert`, JSON.stringify(cr2));
        await capture(pg, `3-code-tape-${W}`);
        const errs = o.journal.erreurs.slice(n0);
        dit(!errs.length, `${T} aucune erreur d'app`, errs.join(' | '));
      } finally { await o.ctx.close(); }
    }
    // ── P4 (390 sombre) : chaque feuille s'OUVRE avec son contenu sous sa tête ─────────────────────────────────────
    if (LARGEURS.includes(390) && VOULUES.length) {
      const T = `${NAVIGATEUR} 390 sombre`;
      const o = await NV.ouvrir(nav, { W: 390, sombre: true, base: jeuP4(), tab: 'ventes' });
      const pg = o.pg;
      try {
        await pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const n0 = o.journal.erreurs.length;
        for (const f of FEUILLES_P4.filter((x) => VOULUES.includes(x.id))) {
          await fermerTout(pg);
          if (f.tab) { await pg.goto(`http://localhost:${NV.PORT}/?tab=${f.tab}`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('.vrm-main', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(2500); }
          let ouverte = false;
          try { ouverte = await f.ouvrir(pg); } catch (e) { console.log(`ℹ️ ${f.nom} : ${String(e.message || e).split('\n')[0].slice(0, 160)}`); }
          if (ouverte) { await immobile(pg, f.sel); await pg.waitForTimeout(900); }
          const m = ouverte ? await teteContenu(pg, f.sel) : null;
          if (!m) console.log(`ℹ️ ${f.nom} pas ouverte ; crochets visibles : ${await crochets(pg)}`);
          dit(!!m && m.premier && m.premier.haut >= m.teteBas - 0.5, `P4 ${T} « ${f.nom} » : la première rangée commence sous la tête`, JSON.stringify(m));
          await capture(pg, `p4-${f.id}-390`);
        }
        const errs = o.journal.erreurs.slice(n0);
        dit(!errs.length, `P4 ${T} aucune erreur d'app`, errs.join(' | '));
      } finally { await o.ctx.close(); }
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} banc feuille-mot-de-passe (${NAVIGATEUR}) : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
