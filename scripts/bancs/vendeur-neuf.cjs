// ════════════════════════════════════════════════════════════════════════
//  BANC « VENDEUR NEUF » (1er nov. 2026) — Sophie, revendeuse, découvre VRM.
//
//  Adapté du banc jetable de l'audit « un autre vendeur que Julien » (19
//  défauts) : une vendeuse INVENTÉE (sophie@exemple.fr), une base VIDE, aucune
//  extension, et la base qui dit qu'elle n'est PAS propriétaire de
//  l'installation. Aucune fixture, aucune donnée réelle, aucun réseau.
//  (16 déc., onboarding) Sophie est une VRAIE nouvelle : le banc range son propriétaire (`vrm_local_owner`, sinon l'app
//  vide le stockage à l'ouverture et la date de panne posée partait), ne pose plus « Bienvenue vue » (un compte neuf ne
//  l'a jamais : c'était l'ancien « Ma configuration » qui s'ouvrait), et touche « Plus tard » sur le parcours d'un
//  nouveau (src/parcoursNouveau/) : sans ce geste le parcours plein écran couvre chaque écran (6 rouges faux sur main).
//  Il juge des data-* et des nombres rendus (§6.4), et rapporte (ne meurt pas) :
//   1. Colis ne dit ni « 0 » ni « Vinted ne te demande aucun envoi » sans
//      compte relié : « Relie ton compte Vinted pour voir tes colis » + geste ;
//   2. Ventes a un filtre Vinted (le site principal) et dit « aucun compte
//      relié » au lieu de taire Vinted ;
//   3. Annonces · eBay ne renvoie plus vers une section « Compte » disparue :
//      un geste vers Paramètres → Comptes eBay ;
//   4. la pastille du haut ne dit pas « Lecture seule » avant toute
//      installation (« Extension à installer ») ;
//   5. aucune consigne d'administrateur (Supabase, Vercel, eBay Developer,
//      VAPID) ni le nom de Julien/Cancale à l'écran d'un autre vendeur ;
//      base injoignable ⇒ « VRM est indisponible depuis … Rien à faire de ton côté » ;
//   6. le réglage « Import des emails · date de début » (qui n'agit que pour
//      la boîte du propriétaire) n'est pas proposé ;
//   7. l'assistant IA (clé de Julien, §2.9) n'apparaît pas ;
//   8. aucune erreur JavaScript sur aucun écran.
//  Et l'autre sens : le PROPRIÉTAIRE garde ses consignes (eBay non configuré,
//  réglage d'import), sinon il ne pourrait plus rien réparer.
// ════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // jamais un chemin absolu (§6.7)
const PORT = Number(process.env.BANC_PORT) || 4977;
const SORTIE = process.env.BANC_SORTIE || path.join(require('os').tmpdir(), 'banc-vendeur-neuf');
const MIME = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json', '.woff2':'font/woff2' };
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'sophie@exemple.fr' } };

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };

const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0];
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});
const ecouter = () => new Promise((res, rej) => {
  srv.once('error', (e) => rej(e.code === 'EADDRINUSE' ? new Error(`le port ${PORT} est déjà pris — un autre banc tourne. Relance celui-ci seul.`) : e));
  srv.listen(PORT, () => res(srv));
});

// Rend un écran pour Sophie (ou le propriétaire) et renvoie le texte, les
// attributs utiles et les erreurs JS.
async function rendre(nav, { tab, proprietaire = false, baseKO = false, telephone = false, apres = null, largeur = 1512, natif = false }) {
  const ctx = await nav.newContext(telephone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: largeur, height: 950 } });
  const pg = await ctx.newPage();
  // (17 déc.) `natif` : le design de l'app tel qu'un vendeur le voit (les autres sections jugent le DOM d'échafaudage, _garde-reseau.cjs).
  if (natif) await pg.addInitScript(() => { try { sessionStorage.setItem('banc_defaut_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('vrm_base_ko_depuis', new Date(Date.now() - 3 * 3600e3).toISOString()); } catch (_) {} }, SESSION);
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: SESSION.user, factors: [] }) }));
  await pg.route('**/rest/v1/**', (r) => {
    const u = decodeURIComponent(r.request().url());
    if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ obligatoire: false, proprietaire, acces: true }) });
    if (baseKO) return r.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' });
    // (16 déc., onboarding) Une écriture répond comme PostgREST (`Prefer: return=representation`) : la ligne écrite. Le banc
    // répondait `[]` (« aucune ligne écrite ») : l'app y voyait une écriture refusée et la vendeuse lisait « Pas enregistré ·
    // 11 changements en attente » — un artefact du banc. BANC_ECRITURE_VIDE=1 rejoue l'ancien faux pour le prouver.
    if (r.request().method() !== 'GET') {
      if (process.env.BANC_ECRITURE_VIDE) return r.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      let corps = null; try { corps = JSON.parse(r.request().postData() || 'null'); } catch (_) {}
      const lignes = (Array.isArray(corps) ? corps : corps ? [corps] : []).map((l) => ({ owner: SESSION.user.id, ...l }));
      return r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: JSON.stringify(lignes) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' });
  });
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    const json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=confidentialite/.test(u)) return json({ ok: true, uid: SESSION.user.id });
    if (/mode=abonnement/.test(u)) return json({ ok: true, configure: false, obligatoire: false, proprietaire, acces: true, essaiDispo: false });
    if (/\/api\/ebay/.test(u) && r.request().method() === 'GET') return json({ ok: true, ready: false, canConsent: false });
    // (16 déc.) La vraie forme du serveur pour un vendeur qui n'a jamais relié eBay : une lecture (messages…) répond
    // 401 « not-connected » (api/_lib/ebay.js, `if (!refresh)`), pas une réponse vide.
    if (/\/api\/ebay/.test(u) && /"action":"messages"/.test(r.request().postData() || '')) return json({ ok: false, reason: 'not-connected', error: 'Aucun compte eBay relié.' }, 401);
    if (/\/api\/ebay/.test(u)) return json({ ok: true, ready: false, canConsent: false, connected: false });
    if (/\/api\/push\?etat=1/.test(u)) return json({ pret: false, devices: 0 });
    // §2.9 : la route ne dit « prête » qu'au propriétaire (api/ai.js).
    if (/\/api\/ai/.test(u)) return json({ ok: true, ready: proprietaire });
    return json({});
  });
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(5500);
  if (await pg.locator('[data-pn-plus-tard]').count()) { await pg.click('[data-pn-plus-tard]').catch(() => {}); await pg.waitForTimeout(1500); }
  if (apres) { try { await apres(pg); } catch (e) { erreurs.push('geste : ' + String(e).slice(0, 160)); } await pg.waitForTimeout(1500); }
  const lu = await pg.evaluate(() => ({
    texte: document.body.innerText,
    sansCompteColis: !!document.querySelector('[data-colis-sans-compte]'),
    relierColis: !!document.querySelector('[data-colis-relier]'),
    colonnes: !!document.querySelector('[data-colis-onglet]'),
    filtreVinted: !!document.querySelector('[data-filtre-site] [data-site="vinted"], .vrm-filtre-site [data-site="vinted"]'),
    etatVinted: (document.querySelector('[data-toutes-etat-site="vinted"]') || {}).getAttribute ? document.querySelector('[data-toutes-etat-site="vinted"]').getAttribute('data-etat') : null,
    versComptesEbay: !!document.querySelector('[data-vers-comptes-ebay]'),
    ttRelier: !!document.querySelector('[data-tt-vide="relier"] [data-tt-relier]'),
    ttFiltreVide: /Rien ne correspond/.test(document.body.innerText),
    ventesVide: (document.querySelector('[data-ux-vide-ecran="ventes"] [data-vide-geste]') || { getAttribute: () => null }).getAttribute('data-vide-geste'),
    envoiAttente: (document.querySelector('[data-file-envoi]') || { getAttribute: () => null }).getAttribute('data-file-envoi'),
    pasEnregistre: /Pas enregistré\b(?! :)/.test(document.body.innerText),
    filsPasLus: (document.querySelector('[data-fils-pas-lus]') || { getAttribute: () => null }).getAttribute('data-fils-pas-lus'),
    filsVide: !!document.querySelector('[data-fils-vide]'),
    pastille: ((document.querySelector('.vrm-etat-pastille') || {}).innerText || '').trim(),
    panneVendeur: !!document.querySelector('[data-panne-vendeur]'),
    ebayAdmin: (document.querySelector('[data-ebay-admin]') || { getAttribute: () => null }).getAttribute('data-ebay-admin'),
    rediger: [...document.querySelectorAll('button')].some((b) => /Rédiger/.test(b.innerText)),
  }));
  if (!fs.existsSync(SORTIE)) fs.mkdirSync(SORTIE, { recursive: true });
  await pg.screenshot({ path: path.join(SORTIE, `${tab}${proprietaire ? '-proprio' : ''}${baseKO ? '-panne' : ''}${telephone ? '-tel' : ''}.png`) });
  await ctx.close();
  return { ...lu, erreurs };
}
const ADMIN = /Restart project|supabase\.com|VAPID_PRIVATE_KEY|EBAY_RUNAME|docs\/ebay-api|AI_API_KEY|Environment Variables|cancale-v67/i;
const JULIEN = /Julien|Cancale|hopcancale|leax5723|vendeurx_k/i;

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — lance d’abord `npm run build`.'); process.exit(1); }
  await ecouter();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const ecrans = {};
    for (const tab of ['journee', 'annonces', 'ventes', 'messages', 'cat_bord', 'achats', 'garage', 'dashboard', 'compta', 'settings', 'communaute', 'vintedaccounts', 'ebay_annonces']) {
      ecrans[tab] = await rendre(nav, { tab });
      dit(!ecrans[tab].erreurs.length, `${tab} : aucune erreur JavaScript`, ecrans[tab].erreurs.slice(0, 2).join(' | '));
      dit(!ADMIN.test(ecrans[tab].texte), `${tab} : aucune consigne d'administrateur à l'écran d'une vendeuse`, (ecrans[tab].texte.match(ADMIN) || [''])[0]);
      dit(!JULIEN.test(ecrans[tab].texte), `${tab} : ni « Julien » ni « Cancale »`, (ecrans[tab].texte.match(JULIEN) || [''])[0]);
    }
    // (17 déc.) CE QUE VOIT VRAIMENT UN VENDEUR NEUF : le design de l'app (`natif`), au téléphone. Les sections ci-dessus jugent le
    // DOM d'échafaudage des bancs (_garde-reseau.cjs) — qu'aucun vendeur ne voit. Mesuré : Aujourd'hui n'y montrait qu'un bouton seul
    // (corrigé sur main le 17 déc., banc bugs-iphone-10dec B9 ; jugé ici aussi), et Annonces un « Relier un compte » plus petit, gris,
    // d'une autre forme que Ventes, Achats et Messages.
    console.log("— 10. Dans le design de l'app (téléphone 390, ordinateur 1512)");
    if (!fs.existsSync(SORTIE)) fs.mkdirSync(SORTIE, { recursive: true });
    const vide = async (pg) => pg.evaluate(() => {
      const v = document.querySelector('[data-v4-vide="sans-compte"]'); if (!v) return { vide: false };
      const vu = (sel) => { const e = v.querySelector(sel); return !!(e && e.getBoundingClientRect().height > 0 && getComputedStyle(e).display !== 'none' && e.textContent.trim()); };
      const avant = { titre: vu('.n-v4-vide-titre'), ligne: vu('.n-v4-vide-ligne') };
      // Une carte posée au-dessus (« Bien démarrer ») : le titre et la ligne se taisent (elle le dit déjà).
      // La carte rendue est « Bien démarrer » (`[data-ux-bien-demarrer]`, la règle de src/natif/v4.css) ; posée en tête de l'écran.
      const carte = document.createElement('div'); carte.textContent = 'carte'; carte.setAttribute('data-ux-bien-demarrer', '');
      const hote = v.closest('.n-v4-journee, .n-colonnes-tb');
      let apres = null;
      if (hote) { hote.insertBefore(carte, hote.firstChild); apres = { titre: vu('.n-v4-vide-titre'), ligne: vu('.n-v4-vide-ligne') }; carte.remove(); }
      return { vide: true, ...avant, apres, haut: !!hote };
    });
    const relier = async (pg) => pg.evaluate(() => [...document.querySelectorAll('.vrm-main button, main button, button')].filter((b) => /Relier un compte/.test(b.textContent) && b.getBoundingClientRect().height > 0)
      .map((b) => ({ plein: b.classList.contains('n-v4-plein'), h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width), ic: !!b.querySelector('svg') })));
    const hauteurs = {}, largeurs = {}, icones = {}, textes = {};
    let titreJ = '', rienATrier = null;
    for (const t of ['journee', 'annonces', 'ventes', 'achats', 'messages']) {
      let v = null, r = null;
      await rendre(nav, { tab: t, telephone: true, natif: true, apres: async (pg) => {
        await pg.waitForSelector('[data-v4-vide], .n-v4-plein', { timeout: 12000 }).catch(() => {}); await pg.waitForTimeout(800);
        await pg.screenshot({ path: path.join(SORTIE, `natif-390-${t}.png`) });
        if (t === 'journee') { v = await vide(pg); titreJ = await pg.evaluate(() => { const e = document.querySelector('[data-v4-vide="sans-compte"] .n-v4-vide-titre'); return e ? e.textContent.trim() : ''; }); }
        if (t === 'annonces') rienATrier = await pg.evaluate(() => ['[data-ad-v4-champ]', '[data-af-filtrer]', '[data-eg-segment]', '.n-eg-recherche input'].filter((q) => [...document.querySelectorAll(q)].some((e) => e.getBoundingClientRect().height > 0)));
        textes[t] = await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
        r = await relier(pg);
      } });
      if (t === 'journee') {
        dit(v && v.vide, "Aujourd'hui (390) : l'état vide « sans compte » est posé");
        dit(v && v.titre && v.ligne, "Aujourd'hui (390) : rien au-dessus ⇒ le titre et la ligne se lisent (pas un bouton seul)", JSON.stringify(v));
        dit(v && v.apres && !v.apres.titre && !v.apres.ligne, "Aujourd'hui (390) : une carte au-dessus ⇒ le titre et la ligne se taisent", JSON.stringify(v));
      }
      dit(Array.isArray(r) && r.length === 1 && r[0].plein, `${t} (390) : UN « Relier un compte », le plein blanc de l'état vide`, JSON.stringify(r));
      if (Array.isArray(r) && r[0]) { hauteurs[t] = r[0].h; largeurs[t] = r[0].w; icones[t] = r[0].ic; }
    }
    const hs = Object.values(hauteurs), ls = Object.values(largeurs), ics = Object.values(icones);
    dit(hs.length === 5 && hs.every((h) => h === hs[0] && h >= 44), "« Relier un compte » : la même hauteur sur les cinq écrans (≥ 44 px)", JSON.stringify(hauteurs));
    // (17 déc., revue du coordinateur) UN gabarit : même largeur, la même icône (ou aucune) partout.
    // (1er janv., « Aujourd'hui » sur iPhone garde sa mise en page) Les quatre écrans de liste ont UNE largeur ; Aujourd'hui garde la sienne.
    const lsListes = ['annonces', 'ventes', 'achats', 'messages'].map((t) => largeurs[t]);
    dit(ls.length === 5 && lsListes.every((w) => w === lsListes[0]) && largeurs.journee >= 280 && largeurs.journee <= lsListes[0], "« Relier un compte » : la même largeur sur les quatre écrans de liste, Aujourd'hui garde la sienne", JSON.stringify(largeurs));
    dit(ics.length === 5 && ics.every((x) => x === ics[0]), "« Relier un compte » : la même icône (ou aucune) sur les cinq écrans", JSON.stringify(icones));
    // Annonces sans compte : rien à chercher ni à trier — ni champ, ni Filtrer, ni pilules « En ligne 0 · Brouillons 0 · Toutes 0 ».
    dit(Array.isArray(rienATrier) && rienATrier.length === 0, "Annonces (390) : ni recherche, ni filtres, ni pilules sans compte", JSON.stringify(rienATrier));
    // Le MÊME titre sur les cinq écrans sans compte (celui d'Aujourd'hui), chacun avec SA ligne.
    const sansTitre = ['annonces', 'ventes', 'achats', 'messages'].filter((t) => !titreJ || !String(textes[t] || '').includes(titreJ));
    dit(titreJ && !sansTitre.length, "le même titre sans compte sur Aujourd'hui, Annonces, Ventes, Achats, Messages", titreJ ? 'absent de : ' + sansTitre.join(', ') : 'titre d’Aujourd’hui illisible');
    { let v = null;
      await rendre(nav, { tab: 'journee', largeur: 1512, natif: true, apres: async (pg) => {
        await pg.waitForSelector('[data-v4-vide]', { timeout: 12000 }).catch(() => {}); await pg.waitForTimeout(800);
        await pg.screenshot({ path: path.join(SORTIE, 'natif-1512-journee.png') }); v = await vide(pg);
      } });
      dit(v && v.vide && v.titre && v.ligne, "Aujourd'hui (1512) : rien au-dessus ⇒ le titre et la ligne se lisent", JSON.stringify(v));
      dit(v && v.haut && v.apres && !v.apres.titre && !v.apres.ligne, "Aujourd'hui (1512) : une carte dans la colonne du haut ⇒ le titre et la ligne se taisent", JSON.stringify(v));
    }
    console.log('— 0. Un compte neuf est enregistré');
    for (const t of ['journee', 'annonces', 'messages']) dit(!ecrans[t].envoiAttente && !ecrans[t].pasEnregistre, `${t} : ni « Pas enregistré » ni « N changements en attente » pour un compte neuf`, JSON.stringify({ attente: ecrans[t].envoiAttente, pasEnregistre: ecrans[t].pasEnregistre }));
    // (16 déc.) La notification « L'extension n'est pas dans ce navigateur » (l'île du haut) ne couvre ni le titre ni un bouton.
    for (const largeur of [1512, 1280, 1024]) {
      let mesure = null;
      await rendre(nav, { tab: 'annonces', largeur, apres: async (pg) => {
        await pg.waitForSelector('[data-robot-conseil]', { timeout: 12000 }).catch(() => {});
        mesure = await pg.evaluate(() => {
          const ile = document.querySelector('[data-robot-conseil]'); if (!ile) return { ile: false };
          const a = ile.getBoundingClientRect();
          const couverts = [...document.querySelectorAll('.vrm-main h1, .vrm-main button, .vrm-main input, .vrm-main [role=button]')].filter((e) => {
            if (ile.contains(e) || e.contains(ile)) return false;
            // Un titre se mesure à son TEXTE (un h1 bloc couvre toute la largeur, vide à droite).
            let b = e.getBoundingClientRect();
            if (e.tagName === 'H1') { const r = document.createRange(); r.selectNodeContents(e); b = r.getBoundingClientRect(); }
            if (!b.width || !b.height) return false;
            return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
          }).map((e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30));
          return { ile: true, couverts };
        });
        if (!fs.existsSync(SORTIE)) fs.mkdirSync(SORTIE, { recursive: true });
        await pg.screenshot({ path: path.join(SORTIE, `annonces-ile-${largeur}.png`) });
      } });
      // À 1024 px, la colonne fait ~780 px : une île centrée de ~370 px touche forcément un bouton posé à droite du titre
      // (« Comptes ») le temps de son passage — comme une notification d'iPhone. Le TITRE, lui, ne se couvre jamais.
      const touche = mesure && mesure.ile ? mesure.couverts.filter((t) => largeur >= 1280 || t === 'H1' || t === 'Annonces') : [];
      dit(mesure && (!mesure.ile || !touche.length), `${largeur} px : la notification du haut ne couvre ${largeur >= 1280 ? 'ni le titre ni un bouton' : 'pas le titre'}`, JSON.stringify(mesure));
    }
    const comptesTxt = ecrans.vintedaccounts.texte;
    dit(!/dans les totaux/.test(comptesTxt), 'Mes comptes, aucun compte : pas de « Vinted · dans les totaux »');
    console.log('— 1. Colis sans compte relié');
    const c = ecrans.cat_bord;
    dit(c.sansCompteColis && c.relierColis, 'Colis dit « Relie ton compte Vinted pour voir tes colis » avec le geste', JSON.stringify({ sansCompte: c.sansCompteColis, geste: c.relierColis }));
    dit(!c.colonnes, 'Colis ne montre pas quatre colonnes à « 0 » sur une lecture qui n’a pas eu lieu');
    dit(!/Vinted ne te demande aucun envoi|Aucun colis à envoyer/.test(c.texte), '« Aucun colis à envoyer » / « Vinted ne te demande aucun envoi » ne sont pas dits à qui n’a rien relié', (c.texte.match(/Aucun colis à envoyer|Vinted ne te demande aucun envoi/) || [''])[0]);
    console.log('— 2. Ventes');
    const v = ecrans.ventes;
    // (16 déc., onboarding) Décision du 10-12 déc. (Comptabilite.jsx, « UNE ligne courte et UN geste ») : sans aucun compte,
    // Ventes ne montre ni filtre de site ni « Vinted : aucun compte relié », mais « Aucune vente lue » + « Relier un compte ».
    dit(v.ventesVide === 'relier' && /Relier un compte/.test(v.texte), 'Ventes sans compte : « Aucune vente lue » et le geste « Relier un compte »', `data-vide-geste=${v.ventesVide}`);
    dit(!v.filtreVinted, 'Ventes sans compte : pas de filtre de site sur une liste vide');
    console.log('— 3. Annonces · eBay');
    const e = ecrans.ebay_annonces;
    dit(!/section « Compte »/.test(e.texte), 'Annonces · eBay ne renvoie plus vers une section « Compte » disparue');
    // (3 nov.) Le geste est un bouton « Relier eBay » (sans la phrase « Connecte ton compte… » — retirée à la demande de Julien, 3 nov.).
    // (16 déc., onboarding) Annonces · eBay est le tableau commun (TableauTravail) : sans aucun compte il disait
    // « Rien ne correspond à ta recherche ou à ton filtre » (les 4 statuts par défaut comptaient comme un filtre).
    const a = ecrans.annonces;
    dit((e.ttRelier || e.versComptesEbay) && /Relier/.test(e.texte), 'Annonces · eBay sans compte : un geste « Relier »', JSON.stringify({ tt: e.ttRelier, ebay: e.versComptesEbay }));
    dit(!e.ttFiltreVide && !a.ttFiltreVide, 'Annonces sans compte ne dit pas « Rien ne correspond à ta recherche ou à ton filtre »');
    dit(a.ttRelier, 'Annonces sans compte : « Aucune annonce ici » + « Relier un compte »');
    let ecranApres = null;
    const rAp = await rendre(nav, { tab: 'annonces', apres: async (pg) => { await pg.$eval('.vrm-main :is([data-tt-relier], [data-colis-relier], [data-vide-geste])', (b) => b.click());   /* la feuille « Ma configuration » du banc couvre l'écran : on juge la navigation */ await pg.waitForTimeout(2500); ecranApres = await pg.evaluate(() => document.body.innerText.slice(0, 600)); } });
    dit(ecranApres != null && /Mes comptes|Comptes|Relier ton compte|Ajoute ton premier|Vinted/i.test(ecranApres) && !/Aucune annonce ici|Rien à montrer ici/.test(ecranApres), '« Relier un compte » mène aux comptes', (ecranApres || rAp.erreurs.join(' | ')).slice(0, 200).replace(/\s+/g, ' '));
    console.log('— 3 bis. Messages sans aucun compte');
    // (16 déc., onboarding) eBay jamais relié n'est pas une lecture ratée : « Je n'ai pas pu lire eBay » était dit à tout nouveau.
    const m = ecrans.messages;
    dit(!/ebay/.test(m.filsPasLus || ''), 'Messages : eBay jamais relié n’est pas « pas pu lire »', `data-fils-pas-lus=${m.filsPasLus}`);
    dit(!m.filsVide, 'Messages : pas de « Aucune conversation lue » en double de la carte « Relie ton premier compte »');
    console.log('— 4. La pastille du haut');
    dit(!/Lecture seule/.test(ecrans.journee.pastille) && /Extension/.test(ecrans.journee.pastille), 'avant toute installation : « Extension à installer », pas « Lecture seule »', `« ${ecrans.journee.pastille} »`);
    console.log('— 5. Base injoignable');
    const p = await rendre(nav, { tab: 'journee', baseKO: true });
    // (16 déc.) Le texte d'une panne longue a changé le 7 déc. (revue n° 50) : sa durée réelle, « Rien à faire de ton côté ».
    // Le banc posait la date de panne mais l'app vidait le stockage au changement de propriétaire : il pose aussi vrm_local_owner.
    dit(p.panneVendeur && /VRM est indisponible depuis/.test(p.texte) && /Rien à faire de ton côté/.test(p.texte), 'base injoignable : « VRM est indisponible depuis 3 h. Rien à faire de ton côté »', p.texte.slice(0, 160).replace(/\s+/g, ' '));
    dit(!ADMIN.test(p.texte), 'aucune consigne Supabase (Restart project, supabase.com) à une vendeuse', (p.texte.match(ADMIN) || [''])[0]);
    const pp = await rendre(nav, { tab: 'journee', baseKO: true, proprietaire: true });
    dit(!pp.panneVendeur && /Restart project/.test(pp.texte), "l'autre sens : le propriétaire garde la consigne Supabase (lui seul peut redémarrer)", pp.texte.slice(0, 120).replace(/\s+/g, ' '));
    console.log('— 6. Paramètres');
    const s = ecrans.settings;
    dit(!/Import des e-?mails Vinted/.test(s.texte), 'le réglage « Import des emails Vinted » (inopérant pour elle) n’est pas proposé');
    // (17 déc.) Le réglage arrive avec une section chargée à la demande : sur une machine chargée, après les 5,5 s du rendu (2 rouges
    // sur 4 passages). Le banc l'ATTEND (15 s au plus) — la même règle, jugée sur l'écran fini.
    const sp = await rendre(nav, { tab: 'settings', proprietaire: true, apres: (pg) => pg.waitForFunction(() => /Import des e-?mails Vinted/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {}) });
    dit(/Import des e-?mails Vinted/.test(sp.texte), "l'autre sens : le propriétaire le garde");
    console.log('— 6 bis. eBay non configuré');
    const ep = await rendre(nav, { tab: 'plat_ebay', apres: null });
    const epp = await rendre(nav, { tab: 'plat_ebay', proprietaire: true });
    dit(ep.ebayAdmin !== 'proprietaire' && !/docs\/ebay-api|clés eBay dans Vercel/.test(ep.texte), 'eBay non configuré : la vendeuse lit « pas encore activé sur VRM », pas la marche à suivre Vercel', `data-ebay-admin=${ep.ebayAdmin}`);
    dit(epp.ebayAdmin !== 'vendeur', "l'autre sens : le propriétaire garde la marche à suivre", `data-ebay-admin=${epp.ebayAdmin}`);
    console.log('— 7. L’assistant IA');
    dit(!ecrans.annonces.rediger, 'aucun bouton « ✨ Rédiger » chez une vendeuse (la clé du serveur est celle de Julien, §2.9)');
    console.log('— téléphone');
    const t = await rendre(nav, { tab: 'cat_bord', telephone: true });
    dit(!t.erreurs.length && t.sansCompteColis, 'Colis au téléphone : le même geste, aucune erreur', t.erreurs.join(' | '));
  } catch (e) {
    dit(false, 'le banc a levé', String(e && e.stack || e).slice(0, 300));
  } finally {
    await nav.close(); srv.close();
  }
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
