// ════════════════════════════════════════════════════════════════════════════
//  BANC « PREMIER CONTACT » (12 déc. 2026, lot premier-contact).
//  Julien : « si on arrive sur le site, on puisse se comprendre sans avoir besoin de m'appeler ».
//  Un compte NEUF, sur une base INVENTÉE (_ux-harnais : rien ne sort, aucune donnée réelle), 390 tactile et 1512, sombre :
//   X  l'extension, page « Installe l'extension » de Bien démarrer :
//      X1 (Chrome d'ordinateur, le zip) — ⚠️ 23 déc. : le pas-à-pas en images est REVENU tant que la fiche n'est pas posée
//         (voir X1 dans le code) ; ce qui suit est la décision d'avant — 12 déc., Julien : « ne fais pas ces tutos pour installer l'extension, je vais
//         bientôt la mettre dans Google Chrome » : AUCUN pas à pas (ni image, ni pas numéroté, ni « dézippe / mode
//         développeur / charger »), UN SEUL bouton « Ajouter l'extension » (src/extensionLien.js : la boutique si
//         EXTENSION_STORE_URL est posée, sinon le zip téléchargé), 44 px ;
//      X2 (iPhone Safari) les pas montrés ⇒ aucune phrase contraire au-dessus (« Laisse VRM ouvert sur l'ordinateur » avec
//         « Installe Orion » dessous : deux ordres qui se contredisent).
//   V  les écrans principaux VIDES (Aujourd'hui, Ventes, Achats, Messages, Argent) d'un compte sans aucun site relié :
//      V1 du texte (jamais un écran blanc ni un squelette sans fin) ;
//      V2 exactement UN geste principal (le plein) ;
//      V3 il mène quelque part de réel (l'écran change : Mes comptes) ;
//      V4 aucun mot de la liste du jargon (hors la carte « Bien démarrer », qui NOMME ses étapes) ;
//      V5 Aujourd'hui ne dit pas « Tout va bien » quand rien n'est relié.
//   C  la liste « Bien démarrer » : là pour un compte neuf (4 étapes depuis le 30 déc. : + la boîte e-mail), partie d'elle-même une fois tout prouvé (jamais un reproche).
//  `SHOTS=<dossier>` ; `LARGEURS=390,1512` ; `PARTIES=X,V,C` ; `BANC_DIST=<dist>` pour juger un autre arbre.
//  Rouge sur origin/main 073bcac172 (docs/passation/2026-12-12-premier-contact.md).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5590 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const PARTIES = liste('PARTIES', 'X,V,C');
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
const UA_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
let DEJA = { ids: [] };
const MAIN = (extra) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_nouveau_feuille: DEJA, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA.ids.map((id) => [id, iso(1)])) }, ...extra });
const SITES = { vrm_plateformes_affichees: { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: iso(0) } };
const FINI = { vrm_parcours_nouveau: { etape: 'pret', vues: ['plateformes', 'extension', 'comptes', 'etiquetage', 'historique', 'pret'], fini: true, finiLe: iso(0), plusTard: null, at: iso(0) } };

// Le jargon qu'un nouveau ne connaît pas (mots de l'outil, jamais les siens). La carte « Bien démarrer » nomme ses étapes : hors liste.
const JARGON = /\bN°|\bcaptur\w*|\bcapt[ée]e?s?\b|\bonglet\w*|\bgarde\b|\bmoisson\w*|\bharvest|\bdressing|\bpayload|\bjeton|vinted\.fr|\bsynchro\w*|\bTout va bien\b/i;

// Le corps de l'écran : texte visible, pleins visibles (hors barre d'onglets, barre du haut et carte « Bien démarrer »).
const SONDE = (pg) => pg.evaluate(() => {
  const zone = document.querySelector('.vrm-main') || document.body;
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight && !e.closest('[inert], [aria-hidden="true"]'); };
  const hors = (el) => !!el.closest('nav, [role="tablist"], [role="navigation"], [data-ux-bien-demarrer], .n-barre, .vrm-ile');
  const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
  let t = '';
  for (let x = w.nextNode(); x; x = w.nextNode()) { const el = x.parentElement; if (!el || hors(el) || !vis(el)) continue; t += ' ' + x.textContent; }
  const pleins = [...zone.querySelectorAll('.n-v4-plein, [data-n-variante="plein"], .sb-btn-plein')].filter((e) => vis(e) && !hors(e) && !e.closest('.n-v4-plein:not(:scope)'));
  // (12 déc., revue) Un filet qui traverse l'écran sous un état vide (une liste vide qui dessine ses bordures), le même message
  // dit deux fois (« Aucun compte relié » au-dessus de « Bien démarrer »), « Mis à jour à l'instant » sans rien de relié, et un
  // scanner qui ne trouverait rien.
  const lz = zone.getBoundingClientRect().width;
  const filets = [...zone.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return vis(e) && !hors(e) && r.width >= lz * 0.85 && r.height <= 3 && !e.children.length; }).map((e) => (e.className || e.tagName) + '@' + Math.round(e.getBoundingClientRect().top));
  const visTout = (sel) => [...document.querySelectorAll(sel)].some((e) => vis(e) && (e.textContent || '').trim() !== '' || (vis(e) && e.tagName === 'BUTTON'));
  const redits = { aucunRelie: visTout('[data-alertes-aucun]'), misAJour: [...document.querySelectorAll('[data-tete-lu]')].some((e) => e !== document.documentElement && vis(e) && !e.hasAttribute('data-tete-lu-place')), scanner: visTout('[data-n-tete-scanner]'),
    titreEnDouble: [...document.querySelectorAll('[data-ux-bien-demarrer]')].some(vis) && /Relie ton premier compte/.test(t) };
  return { texte: t.replace(/\s+/g, ' ').trim(), filets, redits, pleins: pleins.map((p) => p.textContent.trim()), squelettes: zone.querySelectorAll('.n-squelette, .vrm-skel, [data-squelette]').length,
    ecran: (document.querySelector('[data-v2-ecran]') || {}).getAttribute ? document.querySelector('[data-v2-ecran]').getAttribute('data-v2-ecran') : '', etat: JSON.stringify(history.state && history.state.vrmTab || ''), url: location.search };
});

// Un vendeur NEUF, abonné (essai) et pas le propriétaire : le parcours lit `proprietaire` dans la réponse de l'abonnement
// (lireProprietaire ⇒ /api/compte?mode=abonnement) — même forme que nouveau-vendeur-parcours.cjs.
const API_NOUVEAU = (u) => (/mode=abonnement/.test(u) ? { body: { ok: true, proprietaire: false, acces: true, lecture: true, etat: 'essai', jours: 3, actif: true, plan: 'pro', statut: 'trialing', finEssai: new Date(Date.now() + 3 * 864e5).toISOString() } }
  : /mode=proprietaire/.test(u) ? { body: { ok: true, proprietaire: false } } : null);

// ── X. L'EXTENSION : UN BOUTON, AUCUN TUTO ─────────────────────────────────────────────────
const R_PAS = /chrome:\/\/extensions/;   // (23 déc.) un mot du pas-à-pas du zip
async function partieX(nav, W) {
  const tel = W < 600;
  const T = `[X ${W}]`;
  const base = { lignes: [MAIN({ ...SITES, vrm_plateformes_affichees: { sites: ['vinted'], at: iso(0) }, vrm_parcours_nouveau: { etape: 'extension', vues: ['plateformes'], fini: false, plusTard: null, at: iso(0) } })], comptes: [], panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: true, base, tab: 'journee', creeLe: new Date().toISOString(), ua: tel ? UA_IPHONE : UA_CHROME, api: API_NOUVEAU });
  const ouvert = await o.pg.waitForSelector('[data-parcours-nouveau][data-pn-etape="extension"]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(ouvert, `${T} Bien démarrer s'ouvre sur « Installe l'extension »`);
  if (!ouvert) { await capture(o.pg, `x-${W}-RATE`); await o.ctx.close(); return; }
  await o.pg.waitForTimeout(800);
  const m = await o.pg.evaluate(() => {
    const R = document.querySelector('[data-parcours-nouveau]');
    const g = R.querySelector('[data-dm-mode]');
    const statut = R.querySelector('[data-dm-ext-ligne]');
    const boutons = [...document.querySelectorAll('[data-ajouter-extension]')].filter((b) => b.getClientRects().length).map((b) => { const r = b.getBoundingClientRect(); return { tag: b.tagName, href: b.getAttribute('href') || '', download: b.hasAttribute('download'), texte: (b.innerText || '').trim(), h: Math.round(r.height), quoi: b.getAttribute('data-ajouter-extension') }; });
    return { mode: g ? g.getAttribute('data-dm-mode') : '', images: R.querySelectorAll('[data-pc-image], [data-dm-img], img, figure').length, pasNumerotes: R.querySelectorAll('[data-dm-pas]').length, boutons, statut: statut ? statut.innerText : '', texte: R.innerText };
  });
  if (!tel) {
    dit(m.mode === 'zip', `${T} X1 Chrome d'ordinateur, aucune fiche de boutique posée : le zip`, m.mode);
    // (23 déc., ext-accueil — Julien : « vu que je vais mettre sur le Chrome Store, prépare le tuto quand même ») remplace la
    // décision du 12 déc. : tant que la fiche de la boutique n'est PAS posée, le zip est servi AVEC son pas-à-pas en images
    // (quatre pas, une image chacun) ; posée ⇒ aucun pas (audit-premier-lancement §D).
    // (24 déc., parcours-inconnu) Ses pas nomment des choix techniques : REPLIÉS derrière « Comment l’installer ? », ouverts sur ce geste.
    dit(m.pasNumerotes === 1 && !R_PAS.test(m.texte), `${T} X1 fiche de la boutique pas posée : le pas-à-pas du zip est là, replié (aucun choix technique d’abord)`, { pas: m.pasNumerotes });
    await o.pg.click('[data-dm-pas-ouvrir]').catch(() => {});
    await o.pg.waitForSelector('[data-dm-pas-image]', { timeout: 5000 }).catch(() => {});
    const ouvertPas = await o.pg.evaluate(() => { const R = document.querySelector('[data-parcours-nouveau]'); return { images: R.querySelectorAll('[data-dm-pas-image]').length, texte: R.innerText }; });
    dit(ouvertPas.images === 4 && R_PAS.test(ouvertPas.texte), `${T} X1 « Comment l’installer ? » ouvre le pas-à-pas du zip, en images`, { images: ouvertPas.images });
    dit(!/VRM-extension\b/.test(m.texte), `${T} X1 aucun nom de fichier technique à l’écran`);
    const b = m.boutons;
    dit(b.length === 1, `${T} X1 UN SEUL bouton « Ajouter l'extension »`, b);
    dit(b.length === 1 && b[0].tag === 'A' && b[0].texte === 'Ajouter l’extension' && b[0].quoi === 'paquet' && /^\/VRM-extension\.zip$/.test(b[0].href) && b[0].download, `${T} X1 il télécharge le zip (aucune adresse de boutique inventée)`, b);
    dit(b.length === 1 && b[0].h >= 44, `${T} X1 44 px au doigt`, b);
  } else {
    dit(!/ordinateur/i.test(m.statut) || !/Orion/.test(m.texte), `${T} X2 iPhone : la ligne d'état ne contredit pas les pas (Orion)`, m.statut);
  }
  await o.pg.locator('[data-parcours-nouveau] .dm-corps').evaluate((e) => { e.scrollTop = 0; }).catch(() => {});
  await capture(o.pg, `x-${W}-extension`);
  dit(o.journal.erreurs.length === 0, `${T} aucune erreur JS`, o.journal.erreurs);
  await o.ctx.close();
}

// ── V. LES ÉCRANS VIDES D'UN COMPTE NEUF ─────────────────────────────────────
// `ECRANS=achats,argent` pour n'en jouer que certains (un banc long se coupe en morceaux de SA variable, §6 CI).
const ECRANS = [['journee', 'aujourdhui'], ['ventes', 'ventes'], ['achats', 'achats'], ['messages', 'messages'], ['compta', 'argent']]
  .filter(([, nom]) => !process.env.ECRANS || liste('ECRANS', '').includes(nom));
async function partieV(nav, W) {
  const T = (nom) => `[V ${W} ${nom}]`;
  for (const [tab, nom] of ECRANS) {
    const base = { lignes: [MAIN({ ...SITES, ...FINI })], comptes: [], panne: null };
    const o = await H.ouvrir(nav, { PORT, W, sombre: true, base, tab, creeLe: new Date().toISOString(), ua: W < 600 ? UA_IPHONE : UA_CHROME, api: API_NOUVEAU });
    // L'état posé : du texte, et ni squelette ni « Lecture… » qui reste.
    await H.attendre(o.pg, async () => { const s = await SONDE(o.pg); return s.texte.length > 20 && s.pleins.length > 0; }, 15000);
    await o.pg.waitForTimeout(1500);
    const s = await SONDE(o.pg);
    await capture(o.pg, `v-${W}-${nom}`);
    dit(s.texte.length > 20, `${T(nom)} V1 du texte, jamais un écran blanc`, s.texte.length);
    dit(s.pleins.length === 1, `${T(nom)} V2 exactement UN geste principal`, s.pleins);
    // (12 déc., revue) Le MÊME verbe sur les cinq écrans vides, et rien de dit deux fois.
    dit(s.pleins.length === 1 && /^Relier un compte$/.test(s.pleins[0]), `${T(nom)} V5 le même geste partout : « Relier un compte »`, s.pleins);
    dit(!s.filets.length, `${T(nom)} V6 aucun filet qui traverse l'écran vide`, s.filets);
    dit(!s.redits.aucunRelie && !s.redits.misAJour && !s.redits.scanner && !s.redits.titreEnDouble, `${T(nom)} V7 ni « Aucun compte relié » ni le titre en double, ni « Mis à jour », ni scanner sans compte`, s.redits);
    const j = (s.texte.match(JARGON) || [''])[0];
    dit(!j, `${T(nom)} V4 aucun mot de jargon`, j + ' — ' + s.texte.slice(0, 200));
    if (s.pleins.length >= 1) {
      const avant = s.texte;
      await o.pg.locator('.vrm-main .n-v4-plein:visible, .vrm-main [data-n-variante="plein"]:visible').first().click({ timeout: 4000 }).catch(() => {});
      await o.pg.waitForTimeout(2000);
      const a = await SONDE(o.pg);
      const ailleurs = await o.pg.evaluate(() => { const st = history.state && history.state.vrmTab; return String(st || new URLSearchParams(location.search).get('tab') || ''); });
      dit(a.texte !== avant && /vintedaccounts|messites|comptes|atelier/i.test(ailleurs + ' ' + (await o.pg.evaluate(() => (document.querySelector('[data-v2-ecran]') || document.body).getAttribute('data-v2-ecran') || ''))) || (a.texte !== avant && /compte/i.test(a.texte)),
        `${T(nom)} V3 le geste mène quelque part de réel (Mes sites, où un compte se relie)`, { ailleurs, debut: a.texte.slice(0, 120) });
      await capture(o.pg, `v-${W}-${nom}-apres-geste`);
    }
    dit(o.journal.erreurs.length === 0, `${T(nom)} aucune erreur JS`, o.journal.erreurs);
    await o.ctx.close();
  }
}

// ── C. LA LISTE « BIEN DÉMARRER » ────────────────────────────────────────────
const sondeBD = (pg) => pg.evaluate(() => { const c = document.querySelector('[data-ux-bien-demarrer]'); return c ? { n: c.getAttribute('data-ux-bien-demarrer'), etapes: [...c.querySelectorAll('[data-ux-bd-etape]')].map((e) => e.getAttribute('data-ux-bd-etape')) } : null; });
async function partieC(nav, W) {
  const T = `[C ${W}]`;
  let o = await H.ouvrir(nav, { PORT, W, sombre: true, base: { lignes: [MAIN({ ...SITES, ...FINI })], comptes: [], panne: null }, tab: 'journee', creeLe: new Date().toISOString() });
  await H.attendre(o.pg, async () => !!(await sondeBD(o.pg)), 15000);
  const s = await sondeBD(o.pg);
  // (1er janv.) Au téléphone, Aujourd'hui sans compte ne porte QUE l'état vide et son geste (src/natif/ecrans/Aujourdhui.jsx,
  // `data-v4-sans-compte`) : la liste vit à l'ordinateur et sur la page « Premiers pas ».
  if (W < 600) dit(!s && (await o.pg.locator('[data-v4-vide="sans-compte"] [data-v4-vide-geste]').count()) === 1, `${T} C1 au téléphone : l'état vide et SON geste, aucune liste au-dessus`, s);
  else
  // (30 déc., lancement) + la boîte e-mail, prouvée par le SERVEUR (`dernier` de l'adresse VRM) ; la route muette ({}) ⇒ pas su.
  dit(!!s && s.n === '0/4' && s.etapes.join() === 'extension,compte,emails,lecture', `${T} C1 compte neuf : la liste, 4 étapes (extension, compte, boîte e-mail, premiers chiffres)`, s);
  await capture(o.pg, `c-${W}-liste`);
  await o.ctx.close();
  const cap = new Date(Date.now() - 600e3).toISOString();
  const RELIES = { id: 'vrm_comptes_relies', data: { v: 1, bases: { vinted: Date.now() - 864e5 }, connus: { 'vinted:9001': { at: Date.now() - 864e5, accueilli: Date.now() - 864e5, notifie: Date.now() - 864e5 } } } };
  const DRESSING = { id: 'harvest_9001_listings', data: { type: 'listings', uid: '9001', capturedAt: cap, nItems: 1, complete: true, payload: { items: [{ id: 70001, title: 'Article essai A', price: { amount: '45.00', currency_code: 'EUR' }, photos: [], is_hidden: false }] } }, meta: { capturedAt: cap } };
  // La route de l'adresse VRM dit qu'un e-mail y est arrivé (`dernier`) : la boîte est prouvée.
  const ADRESSE_RECUE = (u) => (/email-rattacher\?mode=adresse-unique/.test(u) ? { body: { ok: true, pret: true, adresse: 'vendeuse-k7p2@recu-vrm.exemple', actif: true, dernier: { at: new Date(Date.now() - 3600e3).toISOString(), sujet: 'Bordereau', de: 'no-reply@vinted.fr' }, essai: null } } : null);
  o = await H.ouvrir(nav, { PORT, W, sombre: true, base: { lignes: [MAIN({ ...SITES, ...FINI, vrm_annonce_numeros: {} }), RELIES, DRESSING], comptes: H.COMPTE, panne: null }, tab: 'journee', creeLe: new Date().toISOString(), api: ADRESSE_RECUE });
  // La liste peut se montrer « 3/3 » un instant avant de partir : on attend son départ (20 s au plus), jamais un délai fixe.
  await H.attendre(o.pg, async () => !(await sondeBD(o.pg)), 20000);
  dit(!(await sondeBD(o.pg)), `${T} C2 tout prouvé ⇒ la liste part d'elle-même (jamais un rappel)`, await sondeBD(o.pg));
  await capture(o.pg, `c-${W}-fini`);
  await o.ctx.close();
}

(async () => {
  try { const N = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href); DEJA = { ids: N.NOUVEAUTES.map((n) => n.id), at: iso(1) }; } catch (_) {}
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) {
      if (PARTIES.includes('X')) await essaie(`[X ${W}]`, () => partieX(nav, W));
      if (PARTIES.includes('V')) await essaie(`[V ${W}]`, () => partieV(nav, W));
      if (PARTIES.includes('C')) await essaie(`[C ${W}]`, () => partieC(nav, W));
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
