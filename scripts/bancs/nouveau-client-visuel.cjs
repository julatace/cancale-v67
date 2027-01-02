// ════════════════════════════════════════════════════════════════════════════
//  BANC « CE QU'UN NOUVEAU CLIENT VOIT » (1er janv. 2027, v25) — les écrans d'AVANT et d'APRÈS l'inscription, dans l'ordre où il les voit :
//    public    : accueil · tarifs · connexion · inscription · le code reçu par e-mail ;
//    parcours  : chaque page de la mise en route (src/parcoursNouveau) ;
//    neuf      : aucun compte relié — Aujourd'hui, Annonces, Ventes, Achats, Messages, E-mails, Stock, Argent, Comptes, Connexions, Menu, eBay, Extension ;
//    relie     : un premier compte Vinted relié, rien lu · article : sa première annonce lue · vente : sa première vente.
//  Toutes les bases sont INVENTÉES. 390 tactile et 1512, clair et sombre, et les cinq langues (`LANGUES=fr,en,es,it,de` : le choix de la langue est
//  fermé dans l'app, `__vrmBancLangues` l'ouvre ici). À chaque écran, en haut puis plus bas, les mesures de finition-ecrans et de tour-visuel :
//    D rien ne déborde de côté · C aucun chevauchement · T cibles ≥ 44 px au doigt · K aucun texte rogné · B rien de collé au bord · X aucune erreur.
//    M (2 janv.) bandeau d'essai sur une ligne · eBay jamais « Inclus dans Elite » à tort · « Tes sites » · liens centrés · une explication · l'avis attend.
//  `SHOTS=dossier` (à REGARDER) · `MONDES` `LARGEURS` `THEMES` `LANGUES` `ECRANS=regex` `BANC_SHARD=1/3`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const fs = require('fs');
const P = require('./design-passe.cjs'), J = require('./_comme-julien.cjs'), N = require('./_base-neuf-comptes.cjs'), F = require('./finition-ecrans.cjs'), T = require('./tour-visuel.cjs');
const { cocherMajeur } = require('./_case-majeur.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre'), LANGUES = liste('LANGUES', 'fr'), MONDES = liste('MONDES', 'public,parcours,neuf,relie,article,vente');
const FILTRE = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null, OUT = process.env.SHOTS || '';
const [PART, SUR] = (process.env.BANC_SHARD || '1/1').split('/').map(Number);
const UNCPT = [['901000001', 'lea.friperie', 1, 0.2]], maintenant = () => new Date().toISOString();

function base(monde) {
  const b = N.base({ n: 1, comptes: UNCPT, brouillons: false, masquees: 0 });
  const d = b.main[0].data; for (const k of ['vinted_annonce_numeros', 'vinted_used_numeros']) if (monde !== 'article' && monde !== 'vente') delete d[k];
  for (const k of ['vrm_parcours', 'vrm_bilan_minute', 'vrm_onglets_barre', 'vinted_prenom']) delete d[k];
  const garde = { public: /^$/, parcours: /^$/, neuf: /^$/, relie: /_profile$|^ext_appareil_/, article: /_profile$|^ext_appareil_|_listings$|_enligne$/, vente: /_profile$|^ext_appareil_|_listings$|_enligne$|_orders_sold$|_txn_23000000000$|^email_bord_23000000000$/ }[monde];
  b.rows = b.rows.filter((r) => garde.test(r.id));
  for (const r of b.rows) if (/_orders_sold$/.test(r.id)) { r.data.payload.my_orders = r.data.payload.my_orders.slice(0, 1); r.data.nItems = 1; }
  if (!/relie|article|vente/.test(monde)) { b.accounts = []; delete d.vrm_plateformes_affichees; delete d.vrm_je_vends; }
  if (monde === 'parcours') { delete d.vrm_bienvenue_vue; delete d.vrm_visite_vue; }
  // un vrai client en essai, jamais le propriétaire (qui ne voit ni la mise en route ni les offres)
  b.abonnement = { ok: true, proprietaire: false, acces: true, statut: 'trialing', plan: 'pro', configure: true, finPeriode: new Date(Date.now() + 2 * 86400000).toISOString() };
  return b;
}
const ONGLETS = ['journee', 'annonces', 'ventes', 'achats', 'messages', 'emails', 'garage', 'argent', 'vintedaccounts', 'connexions', 'menu', 'espace_ebay', 'espace_vinted', 'extension', 'premierspas', 'settings'];
const PARCOURS = ['plateformes', 'extension', 'comptes', 'resultat', 'offre', 'etiquetage', 'historique', 'ecran', 'pret'];
const ECRANS = {
  public: [['accueil', '/'], ['tarifs', '/tarifs'], ['connexion', '/?connexion'], ['inscription', '/?inscription'], ['code', '/?inscription', async (o) => {
    await o.pg.fill('input[type="email"]', 'lea@exemple.test'); await o.pg.fill('#vrm-cx-password', 'Friperie2026!'); await o.pg.click('[data-auth-valider]'); await o.pg.waitForSelector('[data-code-email] [data-code-champ]', { timeout: 15000 }); await o.pg.waitForTimeout(700); }]],
  // « plateformes » s'ouvre sur le robot (AccueilSites) ; « sites » est la page du choix, derrière « Choisir mes sites ».
  parcours: [...PARCOURS, 'sites'].map((e0) => [e0 === 'sites' ? 'plateformes' : e0, e0]).map(([e, nom]) => [nom, '/?tab=journee', nom === 'sites' ? async (o) => { await o.pg.click('[data-pps-choisir]', { timeout: 20000 }); await o.pg.waitForTimeout(900); } : null, { vrm_parcours_nouveau: { etape: e, vues: PARCOURS.slice(0, PARCOURS.indexOf(e)), fini: false, at: maintenant() } }]),
  neuf: ONGLETS.map((t) => [t, '/?tab=' + t]), relie: ONGLETS.map((t) => [t, '/?tab=' + t]),
  article: ['journee', 'annonces', 'garage', 'espace_vinted', 'argent'].map((t) => [t, '/?tab=' + t]), vente: ['journee', 'ventes', 'annonces', 'argent', 'achats', 'espace_vinted'].map((t) => [t, '/?tab=' + t]),
};
const mots = () => { const vis = (e) => !!e && e.getClientRects().length > 0, q = (s) => [...document.querySelectorAll('.vrm-main ' + s)].filter(vis), b = q('[data-bandeau-abonnement]')[0], e = b && b.querySelector('.vrm-bandeau-abo-texte'), g = q('[data-pps-ajouter]')[0], eb = q('[data-pps-ajouter-site="ebay"]')[0];
  return { bandeau: b ? Math.round(b.getBoundingClientRect().height) : 0, court: b ? ((b.querySelector('[data-essai-court]') || {}).innerText || '') : '', entier: !!b && vis(e), ajouter: g ? g.innerText.split('\n')[0].trim() : '', ebay: eb ? eb.innerText.replace(/\s+/g, ' ') : '', rienLu: q('[data-rien-lu]').length, etatLecture: q('.vrm-etat-lecture').length, manque: q('[data-vq-manque]').length, semaine: q('[data-question-semaine="question"]').length > 0 }; };
const defiler = (pg, y) => pg.evaluate((y) => { const l = [...document.querySelectorAll('[role=dialog], [role=dialog] *, .vrm-main, .vrm-main *'), document.scrollingElement].filter((e) => e && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > innerHeight * 0.4 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY))); const e = l[0]; if (!e) return false; const a = e.scrollTop; e.scrollTop = y; return e.scrollTop !== a; }, y);

(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  let nav = await lancer(), v = 0, r = 0, k = 0;
  const dit = (ok, quoi, d) => { if (ok) { v++; return; } r++; console.log('❌', quoi, '—', (Array.isArray(d) ? d.slice(0, 6).join(' · ') : String(d)).slice(0, 900)); };
  for (const monde of MONDES) for (const lg of LANGUES) for (const W of LARGEURS) for (const t of THEMES) for (const [nom, url, geste, plus] of ECRANS[monde]) {
    if (FILTRE && !FILTRE.test(nom)) continue; if (k++ % SUR !== PART - 1) continue;
    const tag = `${monde}-${nom}-${W}-${t}${lg === 'fr' ? '' : '-' + lg}`; let o;
    try {
      if (!nav.isConnected()) nav = await lancer();
      const b = base(monde), pub = monde === 'public'; if (plus) Object.assign(b.main[0].data, plus);
      o = await P.ouvrir(nav, { W, sombre: t === 'sombre', b, url: '/manifest.webmanifest', sansSession: pub, vignette: J.vignette });
      await cocherMajeur(o.pg);
      await o.pg.addInitScript(([lg, parcours]) => { globalThis.__vrmBancLangues = true; try { const s = JSON.parse(localStorage.getItem('vrm_session') || 'null'); if (s && s.user) { s.user.created_at = new Date(Date.now() - 10 * 864e5).toISOString(); localStorage.setItem('vrm_session', JSON.stringify(s)); } localStorage.setItem('vrm_langue', lg); if (parcours) { localStorage.removeItem('vrm_bienvenue_vue'); localStorage.removeItem('vrm_visite_vue'); } } catch (_) {} }, [lg, monde === 'parcours']);
      if (pub) await o.pg.route('**/auth/v1/signup**', (x) => x.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id: P.UID, aud: 'authenticated', role: '', email: 'lea@exemple.test', confirmation_sent_at: maintenant(), identities: [{ id: P.UID }], user_metadata: {} }) }));
      await o.pg.goto(`http://localhost:${P.PORT}${url}`, { waitUntil: 'domcontentloaded' });
      if (pub) await o.pg.waitForTimeout(2200); else { await P.pret(o.pg).catch(() => {}); await o.pg.waitForTimeout(1500); }
      if (geste) await geste(o);
      if (monde === 'parcours') { await o.pg.locator('[data-parcours-nouveau], [data-pps-accueil]').waitFor({ timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(700); }
      if (monde === 'parcours') dit(await o.pg.locator(nom === 'plateformes' ? '[data-pps-accueil]' : '[data-parcours-nouveau]').count() === 1, `${tag} : la mise en route est ouverte`, await o.pg.evaluate(() => document.body.innerText.slice(0, 120)));
      // (2 janv., v25) Ce que l'écran DIT, et où : les six propositions de la passe « nouveau client ».
      if (!pub && monde !== 'parcours') { const m = await o.pg.evaluate(mots), vraie = !!m.court || !m.bandeau;
        if (o.tel && m.bandeau) { dit(vraie && m.bandeau <= 52 && !m.entier, `${tag} M1 le bandeau d'essai tient sur une ligne`, JSON.stringify(m));
          if (m.court) { await o.pg.locator('.vrm-main [data-essai-court]:visible').first().click(); const e = await o.pg.evaluate(mots); dit(e.entier && e.bandeau > 52, `${tag} M1 toucher la ligne rend la phrase entière`, JSON.stringify(e)); await o.pg.locator('.vrm-main [data-essai-court]:visible').first().click(); } }
        if (nom === 'vintedaccounts' && m.ajouter) { const neuf = monde === 'neuf'; dit(m.ebay && !/Elite/.test(m.ebay), `${tag} M2 eBay n'est jamais « Inclus dans Elite » pour une offre à un site au choix`, m.ebay); if (neuf && lg === 'fr') dit(m.ajouter === 'Tes sites', `${tag} M3 aucun site encore : jamais « D’autres sites »`, m.ajouter); }
        if (m.rienLu) dit(m.rienLu === 1 && !m.etatLecture && !m.manque, `${tag} M5 « pas encore lues » : une seule explication`, JSON.stringify(m));
        if (nom === 'journee') dit(m.semaine === /article|vente/.test(monde), `${tag} M6 « Une semaine avec VRM » attend une vente ou une annonce lue`, m.semaine); }
      if (nom === 'inscription') { const d = await o.pg.evaluate(() => { const f = document.querySelector('[data-auth-valider]').getBoundingClientRect(), c = f.left + f.width / 2; return ['[data-cx-jai-un-code]', '.vrm-cx-liens button'].map((q) => { const e = document.querySelector(q); if (!e) return null; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect(); return Math.round(b.left + b.width / 2 - c); }); }); dit(d.every((x) => x !== null && Math.abs(x) <= 2), `${tag} M4 « J’ai un code » et « J’ai déjà un compte » centrés comme le reste`, JSON.stringify(d)); }
      const vu = { D: new Set(), C: new Set(), T: new Set(), K: new Set(), X: new Set(), B: new Set() }, pas = pub && /accueil|tarifs/.test(nom) ? 12 : 3;
      for (let i = 0; i < pas; i++) {
        if (i) { if (!(await defiler(o.pg, pas === 3 && i === 2 ? 1e6 : i * 700))) break; await o.pg.waitForTimeout(pub ? 900 : 500); }
        const m = await o.pg.evaluate(F.mesurerPage, { tactile: o.tel, zone: pub ? ['#root'] : ['.vrm-main', '[role=dialog]', '.vrm-hdr', 'nav[data-n-onglets]', '[data-n-laterale]'], surveilles: [], vraieBoite: true });
        if (!i) dit(m.racines > 0, `${tag} : l'écran est rendu`, 'rien');
        if (m.debordePage) vu.D.add(m.debordePage); m.deborde.forEach((x) => vu.D.add(x)); m.chevauche.filter((x) => !/ ⟂ caption «/.test(x)).forEach((x) => vu.C.add(x)); /* un `caption` est lu par les lecteurs d’écran seuls (`.n-lu-seul`) */ if (o.tel) m.cibles.forEach((x) => vu.T.add(x));
        (await o.pg.evaluate(T.coupesNettes)).forEach((x) => vu.K.add(x)); (await o.pg.evaluate(T.colles)).forEach((x) => vu.B.add(x)); (await o.pg.evaluate(T.motsInterdits)).forEach((x) => vu.X.add(x));
        if (OUT && (pas > 3 || i < 2)) await o.pg.screenshot({ path: `${OUT}/${tag}${i ? '-' + i : ''}.png` });
      }
      o.erreurs.filter((e) => !/ResizeObserver|WebSocket/.test(e)).forEach((x) => vu.X.add(x));
      for (const [c, mot] of [['D', 'déborde'], ['C', 'se chevauche'], ['T', 'cible < 44'], ['K', 'texte rogné'], ['B', 'collé au bord'], ['X', 'erreur']]) if (c !== 'T' || o.tel) dit(!vu[c].size, `${tag} ${c} ${mot}`, [...vu[c]]);
    } catch (e) { dit(false, `${tag} a levé`, String(e && e.message).slice(0, 300)); }
    if (o) await o.ctx.close().catch(() => {});
  }
  await nav.close().catch(() => {}); P.srv.close(); console.log(`\n${v} ✅ · ${r} ❌`); process.exit(r ? 1 : 0);
})();
