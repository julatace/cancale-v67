// ════════════════════════════════════════════════════════════════════════════
//  BANC « ux-reglages » (21 nov.) — les choix de Julien n° 24, 25, 27, 32, 33, 34 (récit :
//  docs/passation/2026-11-21-ux-reglages.md). Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort), le DOM que voit
//  Julien (le design natif, pas celui d'avant le 17 nov.). Il MESURE (data-*, styles calculés, nombres) :
//   P  PARAMÈTRES — la liste (rangées, pas de tuiles), UNE recherche ; « Enregistrement… » absent au repos, présent
//      PENDANT une écriture tenue, puis « Enregistré » ≤ 2,5 s puis rien ; Apparence = Clair · Sombre · Comme l'appareil,
//      aucun interrupteur « Mode sombre » ; Mon compte : plus de carte « Protège ton compte », la rangée « Double
//      vérification » dit l'état ; sous-page : UN retour texte « ‹ Paramètres », pas de fil d'Ariane, groupes à la même
//      largeur que le premier écran.
//   E  E-MAILS — 3 segments au plus, une seule recherche, « Ventes » / « Achats » dans « Plus de filtres ».
//   V  ÉCRANS VIDES — Ventes, Achats, Annonces, Messages, E-mails, Stock, Notifications (et Statistiques) : base vide ⇒
//      le `Vide` natif (.n-vide, ou le Vide v4 d'un compte neuf .n-v4-vide) avec UN geste ; jamais un squelette et un vide en même temps ; Achats vide sans
//      Calculette, ni « Relier achats et ventes », ni bande de tirets, ni « meilleures sources ». En cours (lecture
//      TENUE) ⇒ `Attente`, pas de Vide ; pas su (500) ⇒ phrase + Réessayer, pas de Vide « aucun ».
//   M  MOUVEMENTS — toucher 100 ms + scale 0,97 ; feuille 250 ms ; fondu de segment 150 ms ; réduits ⇒ rien.
//   N  « NOUVEAU » — une feuille ≤ 3 lignes à la première ouverture ; « Plus tard » la ferme ; rechargée, elle ne revient pas.
//   B  « BIEN DÉMARRER » — compte neuf : la carte N/5 en haut d'Aujourd'hui, cochée par les PREUVES (compte relié, statut
//      fiscal, N° posé…) ; tout prouvé ⇒ partie ; compte d'avant ⇒ jamais ; « × » ⇒ partie, et rechargée, elle ne revient pas.
//  `BANC_DIST` (juger un autre build), `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>` (captures à
//  REGARDER), `PARTIES=P,E,V,M,N,B`. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (4790 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = liste('PARTIES', 'P,E,V,M,N,B');
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le banc a pu jouer', String(e && e.message || e).slice(0, 300)); } };
const iso = H.iso;

// ── Les e-mails inventés (la forme de /api/email-rattacher?mode=journal) ──────
const idM = (i) => 'email_reception_' + String(i).padStart(4, '0') + 'e'.repeat(60);
const MAILS = [
  { t: 'suivi', s: 'Votre colis 12345678 est disponible', f: 'Mondial Relay <noreply@mondialrelay.fr>', r: { v: 1, t: 'suivi', tr: 'mondialrelay', s: '12345678', st: 'available', code: '418205' } },
  { t: 'bordereau', s: "Bordereau d'envoi pour Baskets essai A", f: 'Vinted <no-reply@vinted.fr>', r: { v: 1, t: 'bordereau', tx: '12345678901', pdf: 1 } },
  { t: 'vente', s: 'Ton article est vendu !', f: 'Vinted <no-reply@vinted.fr>', r: { v: 1, t: 'vente', a: 'Baskets essai B', px: '55' } },
  { t: 'achat', s: 'Ton reçu pour la commande « Baskets essai C »', f: 'Vinted <no-reply@vinted.fr>', r: { v: 1, t: 'achat', tx: '98765432101', px: '45,00' } },
].map((m, i) => ({ id: idM(i + 1), at: iso(i * 0.2), etat: i === 0 ? 'a-verifier' : 'integre', type: m.t, subject: m.s, from: m.f, resume: m.r, pj: 0, lu: i > 1, adresses: ['vendeuse.ux@exemple.test'], compte: { id: '1', nom: 'compte-essai' }, compteAmbigu: false, sourceDate: null }));
const journal = (emails) => ({ ok: true, page: 0, parPage: 50, suite: false, emails, adresses: [{ adresse: 'vendeuse.ux@exemple.test', nom: 'compte-essai' }], lus: 'lu', dernierAt: emails[0] ? emails[0].at : null,
  compteurs: { sur: emails.length, plus: false, integre: emails.length, aVerifier: emails.filter((e) => e.etat === 'a-verifier').length, erreur: 0, incompris: 0, nonLus: emails.filter((e) => !e.lu).length, parRubrique: { ventes: emails.filter((e) => e.type === 'vente').length, achats: emails.filter((e) => e.type === 'achat').length, codes: 0, colis: emails.filter((e) => ['suivi', 'bordereau'].includes(e.type)).length, offres: 0, autres: 0 } } });
const apiMails = (emails, { statut = 200, tenue = null } = {}) => (u) => {
  if (!/email-rattacher/.test(u)) return null;
  const q = new URL(u).searchParams;
  if (q.get('mode') === 'adresse-unique') return { body: { ok: true, pret: true, adresse: 'vendeuse-ux@recu-vrm.exemple', actif: true } };
  if (q.get('mode') !== 'journal') return { body: { ok: true, emails: [] } };
  if (tenue) return tenue.then(() => ({ body: journal(emails) }));
  if (statut !== 200) return { status: statut, body: { ok: false } };
  const b = q.get('boite') || '';
  const l = emails.filter((e) => !b || (b === 'colis' ? ['suivi', 'bordereau'].includes(e.type) : b === 'ventes' ? e.type === 'vente' : b === 'achats' ? e.type === 'achat' : true)).filter((e) => q.get('etat') !== 'a-verifier' || e.etat === 'a-verifier');
  return { body: journal(l) };
};

const visibles = (pg, sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false; } return !e.closest('[inert]'); }).length, sel);
const nav0 = async () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
// Les aides d'accueil (visite en bulles, conseil) coupées : elles se posent par-dessus tout, ce banc juge autre chose.
// « Nouveau » déjà montré (toutes les nouveautés du dépôt) — sauf dans la partie N, qui juge les îles (la feuille est refusée, 8 déc.).
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
let DEJA = { ids: [] };
const MAIN = (extra, { nouveau = false } = {}) => H.MAIN({ vrm_aides_accueil: AIDES_OFF, ...(nouveau ? {} : { vrm_nouveau_feuille: DEJA, vrm_nouveautes_vues: { vues: Object.fromEntries(DEJA.ids.map((id) => [id, iso(1)])) } }), ...extra });
const baseVide = () => ({ lignes: [MAIN({})], comptes: [], panne: null });
const ANCIEN = '2026-09-01T08:00:00.000Z';   // FIXE (1er janv.) : « il y a 30 jours » avait dépassé la mise en ligne (21 nov., DEBUT_BIEN_DEMARRER) et devenait un compte nouveau
// Un compte d’avant la mise en ligne (pas de « Bien démarrer », pas d'accueil « compte relié »)

// ── P. PARAMÈTRES ─────────────────────────────────────────────────────────────
// Le « ⋯ » des e-mails : sur la rangée des outils à l'ordinateur ; dans la barre du haut au téléphone (9 déc., v4, `vrm:v4-plus`).
const PLUS_MAIL = '[data-v2-mail-plus], [data-v4-plus="emails"]';
async function partieP(nav, W, th) {
  const T = `[P ${W} ${th}]`;
  const base = baseVide();
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: 'settings', creeLe: ANCIEN });
  const pg = o.pg;
  await pg.waitForSelector('[data-categorie-ouvrir]', { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(3500);
  const racine = await pg.evaluate(() => ({ rangees: document.querySelectorAll('[data-categorie-ouvrir]').length, tuiles: document.querySelectorAll('.vg-pm-tuile, .vg-pm-grille').length,
    gauche: (() => { const r = document.querySelector('[data-categories-reglages] [data-categorie-ouvrir], .vrm-pm-sommaire [data-categorie-ouvrir]'); const e = (r && r.closest('.v2-pm-liste')) || r;   /* (1er janv.) la CARTE, comparée à une carte (la rangée a 15 px de marge dedans) */ return e ? Math.round(e.getBoundingClientRect().left) : null; })() }));
  dit(racine.rangees >= 8 && racine.tuiles === 0, `${T} P1 le premier écran est une LISTE de rangées (aucune tuile)`, racine);
  dit(await visibles(pg, 'input[type="search"], input[type="text"][placeholder]') === 1, `${T} P2 une seule recherche`, await visibles(pg, 'input[type="search"], input[type="text"][placeholder]'));
  dit(await visibles(pg, '[data-statut-reglages="encours"]') === 0, `${T} P3 « Enregistrement… » absent au repos`);
  await capture(pg, `p-racine-${W}-${th}`);
  // Mon compte : la rangée « Double vérification », plus de carte.
  if (W < 600) await pg.locator('[data-categorie-ouvrir="compte"]').first().click().catch(() => {});
  else await pg.locator('.vrm-pm-sommaire [data-categorie-ouvrir="compte"]').first().click().catch(() => {});
  await pg.waitForTimeout(1200);
  // (9 déc., maquette v4 27) « Double vérification » est une rangée de « Connexion et sécurité », la sous-page de Mon compte : on l'y lit.
  const compte = { carte: await pg.evaluate(() => !!document.querySelector('[data-carte-mfa]')), double: '' };
  const lireDouble = () => pg.evaluate(() => { const e = [...document.querySelectorAll('[data-reglage-id="double"]')].find((x) => x.getClientRects().length); return e ? e.innerText : ''; });
  const sousPage = async () => { await pg.locator('[data-sous-ouvrir="connexion-securite"]').filter({ visible: true }).first().click().catch(() => {}); await pg.waitForTimeout(900); compte.double = await lireDouble(); compte.carte = compte.carte || await pg.evaluate(() => !!document.querySelector('[data-carte-mfa]'));
    await capture(pg, `p-connexion-${W}-${th}`); await pg.locator('[data-sous-retour]').filter({ visible: true }).first().click().catch(() => {}); await pg.waitForTimeout(700); };
  await sousPage();
  dit(!compte.carte, `${T} P4 plus de carte « Protège ton compte » (§2.10)`);
  dit(/Désactivée/.test(compte.double), `${T} P4 la rangée « Double vérification » dit « Désactivée »`, compte.double);
  if (W < 600) {
    // (26 nov., zero-rouge-bancs-2) Depuis le 22 nov. (App.jsx, `data-n-retour-reglages` : « une catégorie ou un panneau de Paramètres
    // ouvert : la barre porte SON retour ») le « ‹ Paramètres » VISIBLE est celui de la barre de titre, comme une page poussée
    // d'iPhone ; celui de la page (`data-categorie-retour`) est caché. On juge le retour VU (un seul), sa place (dans la barre de
    // titre, plus « sous » elle), son texte et l'absence de fil d'Ariane.
    const barre = await pg.evaluate(() => { const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const vus = [...document.querySelectorAll('[data-n-retour-reglages], [data-categorie-retour], [data-sous-retour]')].filter(vis); const b = vus[0] || null;
      const fil = [...document.querySelectorAll('.vg-pm-nav-txt small')].filter((e) => e.getClientRects().length).length;
      return { dansBarre: !!(b && b.closest('.n-barre-titre')), texte: b ? (b.innerText.trim() || b.getAttribute('aria-label') || '') : null,   /* (9 déc., maquette v4 26) le rond « ‹ » : son nom accessible dit « Paramètres » */ natif: !!(b && (b.classList.contains('n-barre-retour') || b.classList.contains('n-bouton') || b.classList.contains('n-bouton-icone-seule'))), fil, retours: vus.length, titre: (document.querySelector('[data-ux-pm-titre]') || {}).innerText || '' }; });
    dit(barre.dansBarre && barre.natif && /Paramètres/.test(barre.texte || '') && barre.fil === 0 && barre.retours === 1, `${T} P5 sous-page : UN retour « ‹ Paramètres » en texte (dans la barre de titre), aucun fil d'Ariane`, barre);
    const g = await pg.evaluate(() => { const e = document.querySelector('[data-categorie-ecran] .vrm-set-liste, [data-categorie-ecran] .n-groupe-carte'); return e ? Math.round(e.getBoundingClientRect().left) : null; });
    dit(g != null && racine.gauche != null && Math.abs(g - racine.gauche) <= 2, `${T} P6 les groupes de la sous-page ont la même marge que le premier écran`, { sous: g, racine: racine.gauche });
    await capture(pg, `p-compte-${W}-${th}`);
    await pg.locator('[data-n-retour-reglages], [data-categorie-retour], [data-sous-retour]').filter({ visible: true }).first().click().catch(() => {});   // le retour VU (barre de titre)
    await pg.waitForTimeout(800);
  }
  // Apparence : trois choix, aucun interrupteur « Mode sombre ».
  if (W < 600) { await pg.locator('[data-categorie-ouvrir="apparence"]').first().click().catch(() => {}); await pg.waitForTimeout(900); }
  else { await pg.locator('.vrm-pm-sommaire [data-categorie-ouvrir="apparence"]').first().click().catch(() => {}); await pg.waitForTimeout(900); }
  // (9 déc., maquette v4 40) « Sombre » est une pilule (radio) du thème : aucun INTERRUPTEUR ni rangée « Mode sombre » à côté.
  dit(await visibles(pg, '[data-reglage-sombre]:not([role="radio"]), [data-reglage-id="sombre"]') === 0 && await visibles(pg, '[role="radiogroup"] [role="radio"][data-reglage-sombre]') === 1, `${T} P7 aucun interrupteur « Mode sombre » (un seul réglage : la pilule « Sombre »)`);
  await pg.locator('[data-sous-ouvrir="apparence"]').first().click().catch(() => {});
  await pg.waitForTimeout(900);
  const choix = await pg.evaluate(() => [...document.querySelectorAll('[data-apparence]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-apparence')));
  dit(JSON.stringify(choix) === '["sombre","clair","auto"]', `${T} P7 Apparence : Sombre · Clair · Comme l'appareil (sombre d'abord : le défaut depuis le 25 nov.)`, choix);
  // (1er janv.) Le thème choisi se VOIT et se LIT : un fond à lui, son nom à 4,5:1 au moins (il s'écrivait noir sur noir à l'ordinateur).
  const lu = await pg.evaluate(() => {
    const rgb = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); const v = m ? m[1].split(/[ ,/]+/).filter(Boolean).map(Number) : [0, 0, 0, 0]; return v.length < 4 ? [...v, 1] : v; };
    const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const fond = (e) => { for (let p = e; p; p = p.parentElement) { const c = rgb(getComputedStyle(p).backgroundColor); if (c[3] > 0.5) return c; } return [255, 255, 255, 1]; };
    return [...document.querySelectorAll('[role="radiogroup"] [data-apparence]')].filter((e) => e.getClientRects().length).map((e) => { const t = e.querySelector('*') || e, a = lum(rgb(getComputedStyle(t).color)), b = lum(fond(e)); return { m: e.getAttribute('data-apparence'), choisi: e.getAttribute('aria-checked') === 'true', plein: rgb(getComputedStyle(e).backgroundColor)[3] > 0.5, contraste: Math.round((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) * 10) / 10 }; });
  });
  dit(lu.length === 3 && lu.every((x) => x.contraste >= 4.5) && lu.filter((x) => x.choisi).length === 1 && lu.find((x) => x.choisi).plein, `${T} P7 chaque thème se lit (≥ 4,5:1), celui en service porte un fond`, lu);
  await capture(pg, `p-apparence-${W}-${th}`);
  // L'écriture TENUE : « Enregistrement… » pendant, « Enregistré » après, puis rien.
  base.lent = 2500;
  const autre = th === 'sombre' ? 'clair' : 'sombre';
  await pg.locator(`[data-apparence="${autre}"] button, [data-apparence="${autre}"]`).first().click().catch(() => {});
  const vuEncours = await H.attendre(pg, async () => (await visibles(pg, '[data-statut-reglages="encours"]')) > 0, 6000);
  dit(vuEncours, `${T} P8 « Enregistrement… » PENDANT l'écriture réelle`);
  const vuFait = await H.attendre(pg, async () => (await visibles(pg, '[data-statut-reglages="enregistre"]')) > 0, 9000);
  dit(vuFait, `${T} P8 puis « Enregistré »`);
  await pg.waitForTimeout(2600);
  dit(await visibles(pg, '[data-statut-reglages]') === 0, `${T} P8 puis plus rien (1,5 s)`);
  // P9 · (13 déc., vidéo de Julien : à chaque ouverture de Paramètres, « Enregistrement… » apparaissait sans rien toucher et poussait
  // l'écran de 40 px) une écriture SANS geste de sa part dans l'écran (une écriture de fond : ici le même réglage écrit par un
  // `.click()` de script, sans toucher ni touche) ne dit RIEN et ne déplace rien ; l'écriture tenue part bien (base.lent).
  const yAvant = await pg.evaluate(() => { const e = document.querySelector('[data-apparence]'); return e ? Math.round(e.getBoundingClientRect().top) : null; });
  await pg.evaluate((a) => { const e = document.querySelector(`[data-apparence="${a}"] button, [data-apparence="${a}"]`); if (e) e.click(); }, th);
  let vuFond = false; const t9 = Date.now();
  while (Date.now() - t9 < 4000) { if ((await visibles(pg, '[data-statut-reglages="encours"], [data-statut-reglages="enregistre"]')) > 0) { vuFond = true; break; } await pg.waitForTimeout(100); }
  const yApres = await pg.evaluate(() => { const e = document.querySelector('[data-apparence]'); return e ? Math.round(e.getBoundingClientRect().top) : null; });
  dit(!vuFond && yAvant != null && yAvant === yApres, `${T} P9 une écriture de fond (aucun geste ici) : rien dit, rien ne bouge`, { vuFond, yAvant, yApres });
  await pg.waitForTimeout(3000);
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

// ── E. E-MAILS ────────────────────────────────────────────────────────────────
async function partieE(nav, W, th) {
  const T = `[E ${W} ${th}]`;
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [MAIN({})], comptes: H.COMPTE, panne: null }, tab: 'emails', creeLe: ANCIEN, api: apiMails(MAILS) });
  const pg = o.pg;
  await pg.waitForSelector('[data-boite-rubrique-v2]', { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  const segs = await pg.evaluate(() => [...document.querySelectorAll('[data-boite-rubrique-v2]')].map((e) => e.getAttribute('data-boite-rubrique-v2')));
  dit(segs.length > 0 && segs.length <= 3 && segs.includes('colis') && segs.includes('tout'), `${T} E1 trois segments au plus (À traiter · Colis · Tout)`, segs);
  const champs = () => visibles(pg, '.vrm-main input[type="search"], .vrm-main input[placeholder]');
  // (9 déc., v4 ; 1er janv., v20 du banc) Au téléphone la recherche et les natures rares (Ventes, Achats…) sont dans « ⋯ » : au repos aucun champ,
  // UNE rangée « Chercher » l'ouvre — jugée comme à l'ordinateur : une seule recherche, atteinte en deux touchers.
  const telMail = W < 600, auRepos = await champs();
  dit(await visibles(pg, '[data-boite-email]') >= 1, `${T} E3 des e-mails en rangées`);
  await capture(pg, `e-boite-${W}-${th}`);
  await pg.locator(PLUS_MAIL).filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(900);
  const plus = await pg.evaluate(() => [...document.querySelectorAll('[data-v2-mail-choix], [data-mail-v4-nature]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-mail-v4-nature') || e.getAttribute('data-v2-mail-choix')));
  dit(plus.includes('ventes') && plus.includes('achats'), `${T} E4 « Ventes » et « Achats » dans « Plus de filtres »`, plus);
  await capture(pg, `e-plus-${W}-${th}`);
  if (telMail) {
    const portes = await visibles(pg, '[data-mail-v4-chercher]');
    await pg.locator('[data-mail-v4-chercher]').filter({ visible: true }).first().click().catch(() => {}); await pg.waitForTimeout(900);
    const ouverts = await champs();
    dit(auRepos === 0 && portes === 1 && ouverts === 1, `${T} E2 une seule recherche (« ⋯ », puis « Chercher »)`, { auRepos, portes, ouverts });
    await capture(pg, `e-chercher-${W}-${th}`);
    await pg.locator(PLUS_MAIL).filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(900);
    await pg.locator('[data-mail-v4-nature="ventes"]').filter({ visible: true }).first().click().catch(() => {});
  } else {
    dit(auRepos === 1, `${T} E2 une seule recherche`, auRepos);
    // (1er déc., coque-logo-nom) « Ventes » est une PASTILLE de nature (au-dessus de la liste) : elle s'allume (aria-pressed) et filtre.
    await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
    await pg.locator('[data-mail-filtre-nature="ventes"]').first().click().catch(() => {});
  }
  await pg.waitForTimeout(1500);
  const f = await pg.evaluate(() => { const vis = (e) => !!e && e.getClientRects().length > 0; const c = [...document.querySelectorAll('[data-mail-filtre-nature="ventes"], [data-v2-mail-filtre]')].find(vis); return { chip: c && (c.hasAttribute('data-v2-mail-filtre') || c.getAttribute('aria-pressed') === 'true') ? (c.innerText || '') : '', n: [...document.querySelectorAll('[data-boite-email]')].filter(vis).length }; });
  await capture(pg, `e-ventes-${W}-${th}`);
  dit(/Ventes/.test(f.chip) && f.n === 1, `${T} E4 le filtre « Ventes » s'applique et se dit`, f);
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

// ── V. ÉCRANS VIDES ───────────────────────────────────────────────────────────
const ECRANS_V = [['ventes', 'Ventes'], ['achats', 'Achats'], ['annonces', 'Annonces'], ['messages', 'Messages'], ['emails', 'E-mails'], ['garage', 'Stock']];
const sondeVide = (pg) => pg.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let p = e; p && p !== document.documentElement; p = p.parentElement) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.05) return false; } return !e.closest('[inert]'); };
  const main = document.querySelector('.vrm-main') || document.body;
  // (9 déc., v4 ; 31 déc., « beaucoup plus accompagné ») L'écran vide d'un compte neuf est le Vide v4 (un titre, une ligne, LE bouton) : jugé
  // comme l'ancien. Un Vide qui n'a ni titre ni phrase visibles ne compte pas.
  const vides = [...main.querySelectorAll('.n-vide, .n-v4-vide')].filter(vis).filter((v) => v.classList.contains('n-vide') || [...v.querySelectorAll('.n-v4-vide-titre, .n-v4-vide-ligne')].some((e) => vis(e) && e.innerText.trim().length > 3));
  const ecrases = vides.flatMap((v) => [...v.querySelectorAll('button, a[href]')].filter(vis)).filter((b) => { const r = b.getBoundingClientRect(); return r.height > 64 || r.width < 96; }).length;
  // (1er janv.) ce qui se lit et se touche dans le Vide garde une marge au bord de l'écran (Achats et Messages étaient à 0).
  const dedans = vides.flatMap((v) => [...v.querySelectorAll('.n-v4-vide-titre, .n-v4-vide-ligne, .n-vide-phrase, button'), ...(v.closest('.va') || v).querySelectorAll('.va-etapes')]).filter(vis).map((e) => e.getBoundingClientRect());
  const marge = dedans.length ? Math.round(Math.min(...dedans.map((r) => Math.min(r.left, innerWidth - r.right)))) : 0;
  return { ecrases, marge, largeur: vides.length ? Math.round(Math.min(...vides.map((v) => v.getBoundingClientRect().width))) : 0, vides: vides.length, gestes: vides.reduce((n, v) => n + [...v.querySelectorAll('button, a[href]')].filter(vis).length, 0),
    squelettes: [...main.querySelectorAll('.n-attente, [data-boite-chargement], .vrm-attente-squelette')].filter(vis).length,
    achats: { calculette: [...main.querySelectorAll('[data-achats-calculette]')].filter(vis).length, glisser: [...main.querySelectorAll('[data-glisser-ouvrir]')].filter(vis).length, hero: [...main.querySelectorAll('[data-achats-hero]')].filter(vis).length, sources: [...main.querySelectorAll('[data-achats-sources]')].filter(vis).length },
    blanc: (main.innerText || '').replace(/\s+/g, ' ').trim().length };
});
async function partieV(nav, W, th) {
  for (const [tab, nom] of ECRANS_V) {
    await essaie(`[V ${nom} ${W} ${th}]`, async () => {
      const T = `[V vide ${nom} ${W} ${th}]`;
      const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab, creeLe: ANCIEN, api: apiMails([]) });
      await o.pg.waitForTimeout(6500);
      const s = await sondeVide(o.pg);
      dit(s.vides >= 1 && s.largeur >= 240 && s.marge >= 12, `${T} V1 le Vide natif (phrase), à sa largeur (jamais écrasé en colonne), jamais collé au bord`, s);
      dit(s.gestes >= 1 && s.ecrases === 0, `${T} V1 UN geste utile dans le vide, sur une ligne (jamais écrasé)`, s);
      dit(!(s.vides && s.squelettes), `${T} V2 jamais un squelette et un vide en même temps`, s);
      if (tab === 'achats') dit(!s.achats.calculette && !s.achats.glisser && !s.achats.hero && !s.achats.sources, `${T} V3 Achats vide : ni Calculette, ni Relier, ni tirets, ni sources`, s.achats);
      dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
      await capture(o.pg, `v-${tab}-${W}-${th}`);
      await o.ctx.close();
    });
  }
  // E-mails : en cours (réponse TENUE) ⇒ Attente seule ; pas su (500) ⇒ phrase + Réessayer.
  await essaie(`[V E-mails états ${W} ${th}]`, async () => {
    let lacher; const tenue = new Promise((r) => { lacher = r; });
    const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab: 'emails', creeLe: ANCIEN, api: apiMails([], { tenue }) });
    await o.pg.waitForTimeout(3500);
    let s = await sondeVide(o.pg);
    dit(s.squelettes >= 1 && s.vides === 0, `[V E-mails ${W} ${th}] V4 en cours : le squelette, pas de Vide`, s);
    await capture(o.pg, `v-emails-encours-${W}-${th}`);
    lacher(); await o.pg.waitForTimeout(2000);
    s = await sondeVide(o.pg);
    dit(s.squelettes === 0 && s.vides >= 1, `[V E-mails ${W} ${th}] V4 lu et vide : le Vide, plus de squelette`, s);
    await o.ctx.close();
    const p = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab: 'emails', creeLe: ANCIEN, api: apiMails([], { statut: 500 }) });
    await p.pg.waitForTimeout(4000);
    const r = await p.pg.evaluate(() => ({ passu: !!document.querySelector('[data-boite="pas-su"]'), reessayer: !!document.querySelector('[data-boite-reessayer]'), vide: !!document.querySelector('[data-boite="vide"]') }));
    dit(r.passu && r.reessayer && !r.vide, `[V E-mails ${W} ${th}] V4 pas su : la phrase et « Réessayer », jamais « vide »`, r);
    await capture(p.pg, `v-emails-passu-${W}-${th}`);
    await p.ctx.close();
  });
  // Notifications (la cloche) : lecture TENUE ⇒ Attente ; lue vide ⇒ Vide ; jamais les deux.
  await essaie(`[V Notifications ${W} ${th}]`, async () => {
    const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab: 'journee', creeLe: ANCIEN, tenir: /notif|journal_notif|vrm_notif/i });
    await o.pg.waitForTimeout(4000);
    await o.pg.evaluate(() => window.dispatchEvent(new Event('vrm:centre-notifs')));
    await o.pg.waitForSelector('[data-centre-notifs]', { timeout: 8000 }).catch(() => {});
    await o.pg.waitForTimeout(1200);
    const e1 = await o.pg.evaluate(() => { const f = document.querySelector('[data-centre-notifs]'); return { etat: f ? f.getAttribute('data-centre-etat') : null, attente: !!(f && f.querySelector('.n-attente')), vide: !!(f && f.querySelector('.n-vide')), lecture: !!(f && /Lecture en cours/.test(f.innerText)) }; });
    dit(e1.etat !== 'lecture' || (e1.attente && !e1.vide && !e1.lecture), `[V Notifications ${W} ${th}] V5 en cours : Attente native, ni « Lecture en cours… » ni Vide`, e1);
    await capture(o.pg, `v-notifs-encours-${W}-${th}`);
    o.relacher(); await o.pg.waitForTimeout(2500);
    const e2 = await o.pg.evaluate(() => { const f = document.querySelector('[data-centre-notifs]'); return { etat: f ? f.getAttribute('data-centre-etat') : null, attente: !!(f && f.querySelector('.n-attente')), vide: !!(f && f.querySelector('.n-vide')) }; });
    dit(e2.etat === 'vide' && e2.vide && !e2.attente, `[V Notifications ${W} ${th}] V5 lu et vide : le Vide natif seul`, e2);
    await capture(o.pg, `v-notifs-vide-${W}-${th}`);
    await o.ctx.close();
  });
}

// ── M. MOUVEMENTS ─────────────────────────────────────────────────────────────
async function partieM(nav, W) {
  for (const reduit of [false, true]) {
    const T = `[M ${W} ${reduit ? 'réduit' : 'normal'}]`;
    const o = await H.ouvrir(nav, { PORT, W, base: { lignes: [MAIN({})], comptes: H.COMPTE, panne: null }, tab: 'emails', creeLe: ANCIEN, api: apiMails(MAILS), reduit });
    await o.pg.waitForSelector('[data-v2-mail-plus]', { state: 'attached', timeout: 15000 }).catch(() => {});
    await o.pg.waitForTimeout(1500);
    const m = await o.pg.evaluate(() => {
      const b = document.querySelector('.n-bouton, .n-bouton-icone-seule'); const sb = b ? getComputedStyle(b) : null;
      const l = document.querySelector('[data-n-fondu]'); const sl = l ? getComputedStyle(l) : null;
      return { bProp: sb ? sb.transitionProperty : '', bDur: sb ? sb.transitionDuration : '', fondu: sl ? sl.animationName + ' ' + sl.animationDuration : '' };
    });
    await o.pg.locator(PLUS_MAIL).filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
    await o.pg.waitForTimeout(700);
    const f = await o.pg.evaluate(() => { const e = document.querySelector('.n-feuille'); return e ? getComputedStyle(e).transitionDuration : ''; });
    if (!reduit) {
      // (31 déc., « un seul jeu de mouvement ») l'appui anime `scale` (même effet que transform) en 100 ms ; les durées sont --mvt-long 280 et --mvt-court 160.
      dit(/\b(scale|transform)\b/.test(m.bProp) && /0\.1s/.test(m.bDur), `${T} M1 toucher : l'enfoncement (scale) en 100 ms`, m);
      dit(/^0\.28s/.test(f), `${T} M2 feuille : 280 ms (--mvt-long)`, f);
      dit(/n-fondu-court 0\.16s/.test(m.fondu), `${T} M3 segment : fondu 160 ms (--mvt-court)`, m.fondu);
    } else {
      // « réduit » : la règle globale coupe toute durée à 0,01 ms ; au-delà de 1 ms, l'enfoncement est animé.
      dit(!/\b(scale|transform)\b/.test(m.bProp) || m.bDur.split(',').every((d) => parseFloat(d) <= 0.001), `${T} M4 réduit : pas d'enfoncement animé`, m);
      dit(!/n-fondu-court/.test(m.fondu), `${T} M4 réduit : pas de fondu`, m.fondu);
      dit(!/^0\.(2|3)/.test(f), `${T} M4 réduit : la feuille ne glisse pas`, f);
    }
    await o.ctx.close();
  }
}

// ── N. « NOUVEAU » UNE FOIS ───────────────────────────────────────────────────
// (8 déc., Julien : « Le pop-up, c'est vraiment de la grosse merde, ne le mettez pas ») Plus de FEUILLE : une petite île en
// haut par nouveauté à cible (`data-ux-nouveau-ile`), une à la fois ; la toucher ouvre son écran ; rechargée, rien ne revient.
async function partieN(nav, W, th) {
  const T = `[N ${W} ${th}]`;
  const base = { lignes: [MAIN({}, { nouveau: true })], comptes: H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: 'journee', creeLe: iso(4) });
  const vue = await H.attendre(o.pg, async () => (await visibles(o.pg, '[data-ux-nouveau-ile]')) > 0, 20000);
  const n = await o.pg.evaluate(() => ({ iles: document.querySelectorAll('[data-ux-nouveau-ile]').length, feuille: document.querySelectorAll('[data-ux-nouveau]').length }));
  dit(vue && n.iles === 1 && n.feuille === 0, `${T} N1 une île « Nouveau » en haut (une à la fois), aucune feuille`, n);
  await capture(o.pg, `n-ile-${W}-${th}`);
  const avant = await o.pg.evaluate(() => (document.querySelector('.vrm-main[data-ecran]') || { getAttribute: () => '' }).getAttribute('data-ecran'));
  const tab = await o.pg.evaluate(() => (document.querySelector('[data-ux-nouveau-ile]') || { getAttribute: () => '' }).getAttribute('data-ux-nouveau-tab'));
  await o.pg.locator('[data-ux-nouveau-ile] .n-ile-toucher').first().click({ timeout: 8000 }).catch(() => {});
  await o.pg.waitForTimeout(2000);
  const apres = await o.pg.evaluate(() => (document.querySelector('.vrm-main[data-ecran]') || { getAttribute: () => '' }).getAttribute('data-ecran'));
  dit(!!apres && apres !== avant && (tab === apres || (tab === 'favoris' && apres === 'messages') || tab === 'vintedaccounts'), `${T} N4 l'île touchée ouvre son écran`, { avant, apres, tab });
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

// ── B. « BIEN DÉMARRER » ──────────────────────────────────────────────────────
const sondePP = (pg) => pg.evaluate(() => { const l = [...document.querySelectorAll('[data-pp-carte]')].filter((e) => e.getClientRects().length); const n = l[0] ? l[0].getAttribute('data-pp-carte') : ''; const [f, t] = n.split('/').map(Number);
  const s = l[0] && l[0].querySelector('[data-pp-carte-suivante]'); return { n, faites: f, total: t, cartes: l.length, bd: document.querySelectorAll('[data-ux-bien-demarrer]').length, suivante: s ? s.getAttribute('data-pp-carte-suivante') : '' }; });
const sondeBD = (pg) => pg.evaluate(() => { const c = document.querySelector('[data-ux-bien-demarrer]'); return c ? { n: c.getAttribute('data-ux-bien-demarrer'), etats: Object.fromEntries([...c.querySelectorAll('[data-ux-bd-etape]')].map((e) => [e.getAttribute('data-ux-bd-etape'), e.getAttribute('data-ux-bd-etat')])) } : null; });
// (31 déc., « on doit être beaucoup plus accompagné ») AU TÉLÉPHONE, Aujourd'hui sans compte ne porte PAS la carte : l'état vide et ses
// étapes numérotées (src/premiersPas/VideAccompagne.jsx). Mêmes exigences : un seul guide, UN geste plein, la 1re étape mène à son
// écran, rien n'est coché sans preuve, et tout part dès qu'un compte est relié. Les preuves de la carte (n/4) se jugent à l'ordinateur.
const sondeVA = (pg) => pg.evaluate(() => { const vis = (e) => !!e && e.getClientRects().length > 0; const q = (s) => [...document.querySelectorAll(s)].filter(vis);
  return { carte: q('[data-ux-bien-demarrer]').length, guides: q('[data-va-etapes]').length, etapes: q('[data-va-etape]').map((e) => e.getAttribute('data-va-etape')), numeros: q('.va-n').map((e) => e.textContent.trim()),
    coches: q('[data-va-etapes] :is(.n-rangee-coche, [data-fait], [aria-checked="true"])').length + q('.va-n').filter((e) => !/^\d$/.test(e.textContent.trim())).length,
    plein: q('[data-v4-vide="sans-compte"] button').map((e) => Math.round(e.getBoundingClientRect().height)), hauts: q('[data-va-etape] > button').map((e) => Math.round(e.getBoundingClientRect().height)),
    ecran: (document.querySelector('.vrm-main[data-ecran]') || { getAttribute: () => '' }).getAttribute('data-ecran') }; });
async function partieBTel(nav, W, th) {
  const T = `[B ${W} ${th}]`;
  let o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab: 'journee', creeLe: new Date().toISOString() });
  await H.attendre(o.pg, async () => (await sondeVA(o.pg)).guides > 0, 15000); await o.pg.waitForTimeout(1500);
  let s = await sondeVA(o.pg);
  dit(s.carte + s.guides === 1 && s.etapes.length >= 3 && s.numeros.join('') === s.etapes.map((_, i) => i + 1).join('') && s.coches === 0, `${T} B1 compte neuf : UN guide, ses étapes numérotées, rien coché sans preuve`, s);
  dit(s.plein.length === 1 && s.plein[0] >= 44 && s.hauts.length >= 1 && s.hauts.every((h) => h >= 44), `${T} B6 UN geste plein, chaque étape touchable ≥ 44 px`, s);
  await capture(o.pg, `b-neuf-${W}-${th}`);
  await o.pg.locator('[data-va-etape] > button').first().click({ timeout: 8000 }).catch(() => {}); await o.pg.waitForTimeout(2000);
  const e = await sondeVA(o.pg);
  dit(!!e.ecran && e.ecran !== s.ecran && e.ecran !== 'journee', `${T} B8 la première étape mène à son écran`, [s.ecran, e.ecran]);
  await capture(o.pg, `b-etape-${W}-${th}`);
  await o.pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); await H.attendre(o.pg, async () => (await sondeVA(o.pg)).guides > 0, 15000);
  s = await sondeVA(o.pg); dit(s.guides === 1 && s.coches === 0, `${T} B9 aucune coche posée par un toucher`, s);
  dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
  const RELIES = { id: 'vrm_comptes_relies', data: { v: 1, bases: { vinted: Date.now() - 864e5 }, connus: { 'vinted:9001': { at: Date.now() - 864e5, accueilli: Date.now() - 864e5, notifie: Date.now() - 864e5 } } } };
  o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [MAIN({ vinted_regime: 'micro' }), RELIES], comptes: H.COMPTE, panne: null }, tab: 'journee', creeLe: new Date().toISOString() });
  await o.pg.waitForTimeout(7500); s = await sondeVA(o.pg);
  dit(s.ecran === 'journee' && s.guides === 0 && s.carte === 0, `${T} B2 un compte relié (prouvé) : le guide « sans compte » part`, s);
  await capture(o.pg, `b-relie-${W}-${th}`);
  await o.ctx.close();
}
async function partieB(nav, W, th) {
  if (W < 600) return partieBTel(nav, W, th);
  const T = `[B ${W} ${th}]`;
  const RELIES = { id: 'vrm_comptes_relies', data: { v: 1, bases: { vinted: Date.now() - 864e5 }, connus: { 'vinted:9001': { at: Date.now() - 864e5, accueilli: Date.now() - 864e5, notifie: Date.now() - 864e5 } } } };   // déjà accueilli : pas de feuille « compte relié » par-dessus
  // 1. Compte NEUF, rien relié : la carte, 0 fait (ou l'extension pas sue), étapes à faire.
  let o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab: 'journee', creeLe: new Date().toISOString() });
  await o.pg.waitForTimeout(7000);
  let s = await sondeBD(o.pg);
  // (1er déc., lot demarrage-visible) TROIS étapes : extension (installée ET connectée), compte, premiers chiffres.
  dit(!!s && s.n === '0/4' && 'emails' in s.etats && s.etats.emails !== 'fait' && s.etats.compte === 'afaire' && s.etats.extension === 'afaire' && !('fiscal' in s.etats) && !('numeros' in s.etats), `${T} B1 compte neuf : « Bien démarrer 0/4 » (+ la boîte e-mail, 30 déc.), rien coché sans preuve`, s);
  await capture(o.pg, `b-neuf-${W}-${th}`);
  // (23 nov., lot demarrage-guide) L'ACCOMPAGNEMENT : « Me guider » ouvre la feuille sur la 1re étape pas faite, une scène
  // animée, « Passer » la fige, « Étape suivante » mène à la suivante pas faite, aucune coche posée par un toucher.
  await o.pg.locator('[data-ux-bd-guider]').first().click().catch(() => {});
  await o.pg.waitForTimeout(900);
  const acc = await o.pg.evaluate(() => { const f = document.querySelector('[data-acc-feuille]'); const sc = f && f.querySelector('[data-acc-scene]'); return f ? { cle: f.getAttribute('data-acc-feuille'), scene: sc ? sc.getAttribute('data-acc-scene') : '', marches: (f.querySelector('[data-acc-marches]') || {}).childElementCount || 0, geste: !!f.querySelector('[data-acc-geste]'), txt: f.textContent || '' } : null; });
  dit(!!acc && (acc.cle === 'extension' || acc.cle === 'compte') && !!acc.scene && (acc.cle === 'extension' ? !/Ouvre la boutique|Mode développeur|dézipp|non empaquet/i.test(acc.txt) : acc.marches >= 2) && acc.geste, `${T} B6 « Me guider » : la feuille s'ouvre sur l'étape à faire, scène, marches, UN geste`, acc);
  await capture(o.pg, `b-guide-${W}-${th}`);
  await o.pg.locator('[data-acc-passer]').first().click().catch(() => {});
  await o.pg.waitForTimeout(200);
  dit(await o.pg.evaluate(() => !!document.querySelector('[data-acc-scene][data-acc-figee="1"]')), `${T} B7 « Passer l'animation » fige la scène`);
  const avant = acc && acc.cle;
  await o.pg.locator('[data-acc-suivante]').first().click().catch(() => {});
  await o.pg.waitForTimeout(500);
  const apres = await o.pg.evaluate(() => { const f = document.querySelector('[data-acc-feuille]'); return f ? f.getAttribute('data-acc-feuille') : null; });
  dit(!!apres && apres !== avant, `${T} B8 « Étape suivante » mène à l'étape d'après`, [avant, apres]);
  s = await sondeBD(o.pg);
  dit(!!s && s.n === '0/4', `${T} B9 aucune coche posée par un toucher`, s);
  await o.ctx.close();
  // 1 bis. (1er déc.) L'extension RÉPOND mais n'est pas connectée à VRM ⇒ « à faire », avec la raison ; connectée à CE
  // compte ⇒ cochée (1/3). Le faux pont répond à `ping` et `etat` comme la vraie (bridge.js).
  for (const connecte of [false, true]) {
    o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab: 'journee', creeLe: new Date().toISOString() });
    await o.pg.addInitScript(([uid, connecte]) => {
      const post = (m) => window.postMessage(m, '*');
      window.addEventListener('message', (e) => {
        const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
        if (d.__vmr === 'ping') post({ __vmr: 'ready', version: '5.450.0' });
        if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version: '5.450.0', code: '5.450.0', vrm: connecte ? { ok: true, connecte: true, user_id: uid } : { ok: true, connecte: false }, vinted: null, cmds: {} } });
      });
      post({ __vmr: 'ready', version: '5.450.0' });
    }, [H.UID, connecte]);
    await o.pg.reload({ waitUntil: 'domcontentloaded' });
    await H.attendre(o.pg, async () => { const x = await sondeBD(o.pg); return !!x && (connecte ? x.etats.extension === 'fait' : true); }, 12000);
    await o.pg.waitForTimeout(connecte ? 300 : 4000);
    s = await sondeBD(o.pg);
    const sous = await o.pg.evaluate(() => { const r = document.querySelector('[data-ux-bd-etape="extension"]'); return r ? r.textContent : ''; });
    if (connecte) dit(!!s && s.n === '1/4' && s.etats.extension === 'fait', `${T} B10b extension connectée à CE compte VRM ⇒ cochée, 1/4`, s);
    else dit(!!s && s.n === '0/4' && s.etats.extension === 'afaire' && /VRM/.test(sous), `${T} B10a extension qui répond sans être connectée ⇒ « à faire » + « Connecte-la à ton compte VRM »`, { s, sous });
    if (connecte) await capture(o.pg, `b-ext-connectee-${W}-${th}`);
    await o.ctx.close();
  }
  // 2. Compte relié (preuve), RIEN DE LU : (24 déc., nouvel-utilisateur) l'écran dit « Rien n'est encore lu » et UN geste plein — aucune
  //    liste par-dessus. Puis le dressing LU : (15 déc., premier-jour) « Bien démarrer » a fini, la carte « Premiers pas »
  //    prend le relais, TOUT en bas (`data-pp-v4`) : UNE carte à la fois, comptée par les preuves (jamais tout, jamais rien), l'étape suivante dite.
  const cap = new Date(Date.now() - 600e3).toISOString();
  const DRESSING = { id: 'harvest_9001_listings', data: { type: 'listings', uid: '9001', capturedAt: cap, nItems: 1, complete: true, payload: { items: [{ id: 70001, title: 'Baskets essai A', price: { amount: '45.00', currency_code: 'EUR' }, photos: [], is_hidden: false }] } }, meta: { capturedAt: cap } };
  const MAIN_LU = MAIN({ vinted_regime: 'micro', vinted_annonce_numeros: { 70001: { numero: '1' } }, vinted_used_numeros: ['1'] });
  o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [MAIN({ vinted_regime: 'micro' }), RELIES], comptes: H.COMPTE, panne: null }, tab: 'journee', creeLe: new Date().toISOString() });
  await o.pg.waitForTimeout(7500);
  const rl = await o.pg.evaluate(() => { const v = [...document.querySelectorAll('.vrm-main .n-v4-vide')].filter((e) => e.getClientRects().length); return { carte: document.querySelectorAll('[data-ux-bien-demarrer]').length, vides: v.length, titre: v[0] ? (v[0].querySelector('.n-v4-vide-titre') || {}).innerText || '' : '', gestes: v[0] ? [...v[0].querySelectorAll('button')].filter((b) => b.getClientRects().length).length : 0 }; });
  dit(rl.vides === 1 && /lu/.test(rl.titre) && rl.gestes === 1 && rl.carte === 0, `${T} B2 compte relié, rien de lu : l'écran le dit, UN geste, rien de coché`, rl);
  await capture(o.pg, `b-rienlu-${W}-${th}`);
  await o.ctx.close();
  o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [MAIN_LU, RELIES, DRESSING], comptes: H.COMPTE, panne: null }, tab: 'journee', creeLe: new Date().toISOString() });
  await H.attendre(o.pg, async () => !!(await sondePP(o.pg)).n, 25000);
  let pp = await sondePP(o.pg);
  dit(pp.bd === 0 && pp.cartes === 1 && pp.faites >= 1 && pp.faites < pp.total && !!pp.suivante && pp.suivante !== 'vinted', `${T} B2 dressing lu ⇒ UN guide : « Premiers pas » prend le relais, compté par les preuves, l'étape suivante dite`, pp);
  await o.pg.locator('[data-pp-carte]').first().scrollIntoViewIfNeeded().catch(() => {});
  await capture(o.pg, `b-relais-${W}-${th}`);
  await o.ctx.close();
  // 3. « × » (compte neuf, là où la carte est montrée) : partie, et rechargée elle ne revient pas ; l'écran vide reprend alors ses étapes.
  const baseNeuve = baseVide();
  o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseNeuve, tab: 'journee', creeLe: new Date().toISOString() });
  await H.attendre(o.pg, async () => !!(await sondeBD(o.pg)), 15000);
  // Le nuage GARDE ce que l'app y écrit (comme la vraie base) : le harnais ne range pas un PATCH de `main` (sans `id` dans le corps),
  // et la relecture qui suit rendait alors l'ancien réglage.
  const nuage = baseNeuve.lignes.find((l) => l.id === 'main');
  await o.pg.route('**/rest/v1/app_data?id=eq.main**', (r) => { if (r.request().method() !== 'PATCH') return r.fallback(); try { const b = JSON.parse(r.request().postData() || 'null'); if (b && b.data) nuage.data = b.data; } catch (_) {} return r.fallback(); });
  const posee = !!(await sondeBD(o.pg));
  await o.pg.locator('[data-ux-bd-masquer]').first().click().catch(() => {});
  await o.pg.waitForTimeout(800);
  dit(posee && !(await sondeBD(o.pg)), `${T} B3 « × » : la carte part`, { posee });
  await o.pg.waitForTimeout(3500);   // le choix est rangé dans le nuage avant de recharger
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await H.attendre(o.pg, async () => (await sondeVA(o.pg)).guides > 0, 15000); await o.pg.waitForTimeout(3000);
  const va = await sondeVA(o.pg);
  dit(!(await sondeBD(o.pg)) && va.guides === 1, `${T} B3 rechargée : elle ne revient pas (les étapes de l'écran vide la remplacent)`, va);
  await o.ctx.close();
  // 4. Tout prouvé (dressing lu, un e-mail REÇU à son adresse VRM : 4e étape, 30 déc.) : 4/4 ⇒ partie d'elle-même.
  const apiRecue = (u) => (/email-rattacher/.test(u) && /mode=adresse-unique/.test(u) ? { body: { ok: true, pret: true, adresse: 'vendeuse-ux@recu-vrm.exemple', actif: true, dernier: cap } } : null);
  o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: { lignes: [MAIN({ vinted_regime: 'micro', vinted_annonce_numeros: { 70001: { numero: '1' } }, vinted_used_numeros: ['1'] }), RELIES, DRESSING], comptes: H.COMPTE, panne: null }, tab: 'journee', creeLe: new Date().toISOString() , api: apiRecue });
  await H.attendre(o.pg, async () => !!(await sondePP(o.pg)).n, 25000);
  pp = await sondePP(o.pg);
  dit(!(await sondeBD(o.pg)) && pp.cartes === 1, `${T} B4 tout prouvé ⇒ la carte part d'elle-même (« Premiers pas » seule)`, pp);
  await o.ctx.close();
  // 5. Un compte d'avant (Julien) : jamais.
  o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base: baseVide(), tab: 'journee', creeLe: ANCIEN });
  await o.pg.waitForTimeout(7000);
  dit(!(await sondeBD(o.pg)), `${T} B5 compte d'avant : jamais « Bien démarrer »`);
  await o.ctx.close();
}

(async () => {
  try { const N = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'nouveautes.js')).href); DEJA = { ids: N.NOUVEAUTES.map((n) => n.id), at: iso(1) }; } catch (_) {}
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  const nav = await nav0();
  try {
    for (const W of LARGEURS) for (const th of THEMES) {
      if (PARTIES.includes('P')) await essaie(`[P ${W} ${th}]`, () => partieP(nav, W, th));
      if (PARTIES.includes('E')) await essaie(`[E ${W} ${th}]`, () => partieE(nav, W, th));
      if (PARTIES.includes('V')) await essaie(`[V ${W} ${th}]`, () => partieV(nav, W, th));
      if (PARTIES.includes('N')) await essaie(`[N ${W} ${th}]`, () => partieN(nav, W, th));
      if (PARTIES.includes('B')) await essaie(`[B ${W} ${th}]`, () => partieB(nav, W, th));
    }
    if (PARTIES.includes('M')) for (const W of LARGEURS) await essaie(`[M ${W}]`, () => partieM(nav, W));
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} OK · ${ko} KO`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log(' - ' + r); }
  process.exit(ko ? 1 : 0);
})();
