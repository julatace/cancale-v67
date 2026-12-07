// ════════════════════════════════════════════════════════════════════════════
//  BANC « COQUE : LOGO, NOM, NOTIFICATIONS, E-MAILS » (1er déc., Julien) — récit : docs/passation/2026-12-01-coque-logo-nom.md
//   « En haut à gauche, le logo VRM est en carré, j'aime pas du tout. »
//   « Il y a mon nom, prénom, numéro d'entreprise en haut, mais c'est aussi en bas. »
//   « Les notifications […] là ça fait un pop-up qui apparaît comme ça. »
//   « Les emails […] tu peux faire 10 fois mieux. »
//  L'app RENDUE (dist/), le harnais de nouveau-vendeur (fausse base), données INVENTÉES. Il MESURE (data-*, boîtes,
//  styles calculés — jamais un libellé exact) :
//   L1  la tête de la barre latérale : la marque est un MOT-SYMBOLE (« VRM. » tracé, <svg><use> de public/vrm-marque.svg), aucune image carrée,
//       aucune tuile (fond, bord ou rayon autour de la marque) ;
//   L2  le nom du vendeur s'écrit UNE fois dans la barre (la carte du compte, en pied) ; le SIRET n'y est nulle part ;
//       rien d'autre que la marque (et le « + ») dans la tête ;
//   N1  le centre de notifications s'ouvre en PANNEAU ancré (à droite à l'ordinateur, feuille du bas au téléphone),
//       jamais une fenêtre centrée de 1 080 px : bord droit = bord de la fenêtre, largeur ≤ 440 ;
//   N2  rangé par jour (en-têtes), une icône par entrée, non-lues marquées (point), « Tout marquer lu » présent ;
//   N3  toucher une entrée ⇒ le panneau se ferme et l'écran de la cible s'ouvre ;
//   E1  E-mails à l'ordinateur : sans sélection la liste prend toute la largeur (Julien, 19 nov.) ; ouvrir un e-mail le
//       montre dans un volet de lecture À CÔTÉ, la liste reste visible ;
//   E2  chaque rangée : logo de l'expéditeur, sujet, aperçu d'UNE ligne, date, et la nature en étiquette ;
//   E3  filtres par nature et par compte, et une recherche, en tête de la liste ;
//   E4  au téléphone : la lecture POUSSE un écran plein (la liste disparaît), retour ⇒ la liste ;
//   X   aucune erreur de page, rien ne déborde de côté, cibles ≥ 44 au doigt (téléphone).
//  `BANC_DIST=<dist d'avant>` : les mêmes mesures sur le code d'avant (rouge voulu). `SHOTS=dossier` : les captures.
//  `MUTATION=carre|nom|popup|volet` : réaffaiblit une règle (rouge attendu).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(11000 + Math.floor(Math.random() * 9000));
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const PORT = NV.PORT;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '1512,390').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const PARTIES = liste('PARTIES', 'coque,notifs,emails');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-coque-logo-nom');
const MUT = process.env.MUTATION || '';
const DSF = Number(process.env.DSF || 1);
fs.mkdirSync(SHOTS, { recursive: true });
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '  ✅ ' : '  ❌ '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };

// ── LE JEU INVENTÉ ──────────────────────────────────────────────────────────
const NOM = 'Camille Exemple', SIRET = '99999999900018';
const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString(), MIN = 60000;
const ilYa = (min) => new Date(now - min * MIN).toISOString();
const COMPTES = [...NV.JEU_COMPTES];
const JOURNAL = { n: 6, rev: 'r1', entrees: [
  { seq: 6, at: ilYa(12), famille: 'ventes', cat: 'vente', titre: 'Vendu !', texte: 'Baskets de banc taille 42 — 45 € (vendeuse_a)', url: '/?tab=ventes&site=vinted&cible=vente&tx=90000006', etat: 'envoyee' },
  { seq: 5, at: ilYa(95), famille: 'arrives', cat: 'colis', titre: 'Ton colis Mondial Relay t’attend', texte: 'Tabac du Quai, Portville · code 123456', url: '/?tab=cat_bord&cible=retrait&suivi=80000005', etat: 'calme' },
  { seq: 4, at: ilYa(160), famille: 'offres', cat: 'offre', titre: 'Offre 30 € de acheteur_banc', texte: 'Sur Sneakers de banc blanches', url: '/?tab=ventes&site=vinted', etat: 'envoyee' },
  { seq: 3, at: ilYa(60 * 26), famille: 'doublevente', cat: 'doublevente', titre: 'N°12 vendu sur Vinted · encore en ligne sur Leboncoin', texte: 'Baskets de banc', url: '/?tab=annonces&site=leboncoin&cible=doublon&plat=leboncoin&num=12', etat: 'envoyee' },
  { seq: 2, at: ilYa(60 * 27), famille: 'rappels', cat: 'soir', titre: 'Demain : 2 colis à poster', texte: 'Le premier avant 12 h', url: '/?tab=cat_bord&cible=colonne&colonne=prets', etat: 'sans-appareil' },
  { seq: 1, at: ilYa(60 * 50), famille: 'test', cat: 'test', titre: 'VRM — test réussi !', texte: 'Les notifications push fonctionnent sur cet appareil.', url: '/', etat: 'envoyee' },
] };
const jeu = () => {
  const l = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  const main = l.find((x) => x.id === 'main').data;
  main.vinted_account_emails = { 111: 'vendeuse.a@exemple.test', 222: 'vendeuse.b@exemple.test' };
  l.push({ id: 'vrm_pro_facture', data: { nom: NOM, siret: SIRET } });
  l.push({ id: 'push_journal', data: JOURNAL });
  l.push({ id: 'push_journal_lu', data: { luJusqua: 2, lus: [4], rev: 1 } });
  return l;
};
const H = (m) => new Date(now - m * MIN).toISOString();
const eid = (i) => 'email_reception_' + String(i).padStart(4, '0') + 'f'.repeat(60);
const A = { adresses: ['vendeuse.a@exemple.test'], compte: { id: '111', nom: 'vendeuse_a' }, compteAmbigu: false, sourceDate: null, pj: 0 };
const B = { adresses: ['vendeuse.b@exemple.test'], compte: { id: '222', nom: 'vendeuse_b' }, compteAmbigu: false, sourceDate: null, pj: 0 };
const EMAILS = [
  { ...A, id: eid(1), at: H(12), etat: 'integre', type: 'message', subject: 'Nouveau message à propos de Blouson en jean délavé', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'message', de: 'lea_montreuil', a: 'Blouson en jean délavé' }, lu: false },
  { ...B, id: eid(4), at: H(50), etat: 'integre', type: 'offre', subject: 'Nouvelle offre sur Nike Air Max 90 blanche', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'offre', mt: '45', a: 'Nike Air Max 90 blanche', de: 'tom.r' }, lu: false },
  { ...A, id: eid(5), at: H(80), etat: 'integre', type: 'suivi', subject: 'Votre colis 40817263 est disponible dans votre Point Relais®', from: 'Mondial Relay <noreply@mondialrelay.fr>', resume: { v: 1, t: 'suivi', tr: 'mondialrelay', s: '40817263', st: 'available', code: '582913', lieu: 'Le Fournil, 8 rue de la Paix 35000 Rennes', lim: new Date(now + 3 * 864e5).toISOString().slice(0, 10) }, lu: true },
  { ...A, id: eid(6), at: H(140), etat: 'integre', type: 'vente', subject: 'Ton article est vendu !', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'vente', a: 'Adidas Samba OG noire', px: '55', n: '17' }, lu: true },
  { ...A, id: eid(3), at: H(300), etat: 'integre', type: 'connu-sans-action', subject: 'Tu as reçu une nouvelle évaluation', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'connu-sans-action', f: 'Évaluation' }, lu: true },
  { ...B, id: eid(7), at: H(1500), etat: 'integre', type: 'vente-vestiaire', subject: 'Votre article a été vendu', from: 'Vestiaire Collective <no-reply@vestiairecollective.com>', resume: { v: 1, t: 'vente-vestiaire', a: 'Jordan 1 Mid Chicago', mt: '182,40' }, lu: true },
  { ...B, id: eid(8), at: H(1600), etat: 'integre', type: 'message', subject: 'Nouveau message', from: 'Vinted <no-reply@vinted.fr>', resume: { v: 1, t: 'message', de: 'sam_92' }, lu: true },
];
const CORPS = (id) => { const e = EMAILS.find((x) => x.id === id); return e ? { ...e, text: `Bonjour,\n\n${e.subject}.\n\nÀ bientôt sur la plateforme.`, html: null } : null; };
const reponseBoite = (q) => {
  let e = EMAILS.slice();
  if (q.get('etat') === 'a-verifier') e = e.filter((x) => x.etat === 'a-verifier');
  return { ok: true, page: 0, parPage: 50, suite: false, emails: e, lus: 'lu', dernierAt: e[0] ? e[0].at : null,
    compteurs: { sur: e.length, plus: false, integre: e.length, aVerifier: 0, erreur: 0, incompris: 0, nonLus: e.filter((x) => x.lu === false).length, parRubrique: { ventes: 2, achats: 0, codes: 1, colis: 1, offres: 1, autres: 3 } },
    adresses: [{ adresse: 'vendeuse.a@exemple.test', nom: 'vendeuse_a' }, { adresse: 'vendeuse.b@exemple.test', nom: 'vendeuse_b' }] };
};

const CSS_MUT = {
  carre: 'html body [data-n-marque] [data-marque-vrm] { width: 28px !important; height: 28px !important; background: #444 !important; border-radius: 8px !important; }',
  popup: 'html body [data-centre-notifs] { left: 50% !important; right: auto !important; transform: translateX(-50%) !important; width: 1080px !important; max-width: 1080px !important; }',
  volet: 'html body [data-boite-lecture-col] { display: none !important; }',
}[MUT] || '';

async function ouvrir(nav, { W, theme, tab }) {
  const base = { lignes: jeu(), comptes: COMPTES, ecritures: 0 };
  const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base, tab: 'journee' });
  o.base = base;
  if (DSF !== 1 || W < 600) { /* le contexte du harnais garde son échelle */ }
  await o.pg.route('**/api/**', (route) => {
    const u = route.request().url();
    const q = new URL(u).searchParams;
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (/mode=profil-avatar/.test(u)) return j({ ok: true, nomMasque: false, image: '', hash: 'banc' });
    if (/email-rattacher/.test(u)) {
      if (q.get('lire')) return j({ ok: true, id: q.get('lire'), email: CORPS(q.get('lire')) });
      if (q.get('mode') === 'adresse-unique') return j({ ok: true, pret: true, adresse: 'vendeuse-k7p2@recu-vrm.exemple', actif: true, dernier: null, essai: null, code: null });
      if (q.get('mode') !== 'journal') return j({ ok: true, emails: [] });
      return j(reponseBoite(q));
    }
    return j({});
  });
  await o.pg.route(/\/rest\/v1\/app_data\?.*meta(->>|-%3E%3E)account=eq\./, (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }));
  await o.pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  if (CSS_MUT) await o.pg.addStyleTag({ content: CSS_MUT }).catch(() => {});
  return o;
}

async function partieCoque(nav, { W, theme }) {
  if (W < 600) return;
  const T = `[${W} ${theme}] coque`;
  console.log('\n' + T);
  const o = await ouvrir(nav, { W, theme, tab: 'journee' });
  const { pg } = o;
  await pg.waitForSelector('[data-rail-natif]', { timeout: 30000 }).catch(() => {});
  await pg.waitForFunction((n) => { const r = document.querySelector('[data-rail-natif]'); return r && r.textContent.includes(n); }, NOM, { timeout: 15000 }).catch(() => {});
  await attendre(900);
  if (MUT === 'nom') await pg.evaluate((n) => { const m = document.querySelector('[data-n-marque]'); if (m) { const x = document.createElement('span'); x.textContent = n; m.appendChild(x); } }, NOM);
  await pg.mouse.move(W - 5, 900);
  await pg.screenshot({ path: path.join(SHOTS, `coque-${W}-${theme}.png`) });
  await pg.screenshot({ path: path.join(SHOTS, `marque-${W}-${theme}.png`), clip: { x: 0, y: 0, width: 240, height: 120 } });
  const r = await pg.evaluate(([nom, siret]) => {
    const vis = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
    const rail = document.querySelector('[data-rail-natif]'); if (!rail) return null;
    const tete = rail.querySelector('[data-n-marque]');
    // Une image de la tête : jamais CARRÉE (l'icône d'application) — la marque est un mot-symbole, plus large que haut (≥ 2:1).
    const imgs = tete ? [...tete.querySelectorAll('img')].filter(vis).map((i) => { const b = i.getBoundingClientRect(); return { l: Math.round(b.width), h: Math.round(b.height) }; }).filter((x) => x.l < x.h * 2) : [];
    const mot = tete && tete.querySelector('[data-marque-vrm]');
    let tuile = null;
    if (mot) { for (let n = mot; n; n = n.parentElement) { const s = getComputedStyle(n); const plein = !/rgba\(0, 0, 0, 0\)|transparent/.test(s.backgroundColor) || s.backgroundImage !== 'none'; if (plein || parseFloat(s.borderTopWidth) > 0) { tuile = (n.className || n.tagName) + ':' + s.backgroundColor; break; } if (n === tete) break; } }
    const motTexte = mot ? (mot.getAttribute('alt') || mot.getAttribute('aria-label') || '') : '';
    const occ = []; const w = document.createTreeWalker(rail, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.includes(nom) || !vis(n.parentElement)) continue; occ.push(n.parentElement.closest('[data-n-marque]') ? 'tete' : n.parentElement.closest('[data-n-carte-compte]') ? 'pied' : 'ailleurs'); }
    const siretVu = (rail.innerText || '').replace(/\s/g, '').includes(siret);
    // Hors des BOUTONS (le « Nouveau » de la tête, 1er déc., rafale-plus) : aucun texte — ni nom, ni entreprise, ni SIRET.
    const teteTextes = tete ? [...tete.childNodes].filter((n) => !(n.nodeType === 1 && n.closest && (n.matches('button') || n.querySelector('button')))).map((n) => n.textContent || '').join(' ').trim() : '';
    return { imgs, mot: !!mot, motTexte, tuile, occ, siretVu, teteTextes, cote: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
  }, [NOM, SIRET]).catch((e) => ({ err: String(e.message) }));
  dit(r && r.mot && r.motTexte === 'VRM' && r.imgs.length === 0 && !r.tuile, `${T} L1 la marque est un mot-symbole, sans image carrée ni tuile`, JSON.stringify(r));
  dit(r && r.occ && r.occ.length === 1 && r.occ[0] === 'pied', `${T} L2 le nom s'écrit une fois, en pied`, JSON.stringify(r && r.occ));
  dit(r && !r.siretVu, `${T} L2 le SIRET n'est pas dans la barre`);
  dit(r && !/[a-z]{3,}/i.test((r.teteTextes || '').replace(/VRM/g, '')), `${T} L2 la tête ne porte que la marque (et ses boutons)`, r && r.teteTextes);
  dit(!o.journal.erreurs.length, `${T} X aucune erreur de page`, o.journal.erreurs.join(' ¦ '));
  try { await o.ctx.close(); } catch (_) {}
}

async function partieNotifs(nav, { W, theme }) {
  const T = `[${W} ${theme}] notifications`;
  console.log('\n' + T);
  const o = await ouvrir(nav, { W, theme, tab: 'journee' });
  const { pg } = o;
  await attendre(2500);
  if (process.env.CAPTURE_FOND) await pg.screenshot({ path: path.join(SHOTS, `notifs-fond-${W}-${theme}.png`) });
  await pg.evaluate(() => window.dispatchEvent(new Event('vrm:centre-notifs')));
  await pg.waitForSelector('[data-centre-notifs] [data-centre-entree]', { timeout: 15000 }).catch(() => {});
  await attendre(700);
  await pg.screenshot({ path: path.join(SHOTS, `notifs-${W}-${theme}.png`) });
  const r = await pg.evaluate((W) => {
    const vis = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
    const p = document.querySelector('[data-centre-notifs]'); if (!p || !vis(p)) return null;
    const b = p.getBoundingClientRect();
    const jours = [...p.querySelectorAll('[data-centre-jour], .vrm-cn-jour-titre')].filter(vis).length;
    const lignes = [...p.querySelectorAll('[data-centre-entree]')].filter(vis);
    const icones = lignes.filter((l) => l.querySelector('svg')).length;
    const nonLues = lignes.filter((l) => l.getAttribute('data-non-lue') === '1').length;
    const toutLu = !!p.querySelector('[data-centre-tout-lu]');
    const petits = W < 600 ? [...p.querySelectorAll('button')].filter(vis).map((x) => { const r = x.getBoundingClientRect(); return { k: (x.innerText || x.getAttribute('aria-label') || '').trim().slice(0, 18), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44) : [];
    return { x: Math.round(b.left), droite: Math.round(window.innerWidth - b.right), w: Math.round(b.width), h: Math.round(b.height), bas: Math.round(window.innerHeight - b.bottom), jours, n: lignes.length, icones, nonLues, toutLu, petits, cote: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
  }, W);
  if (W >= 600) dit(r && r.droite <= 12 && r.w <= 440 && r.h >= 600, `${T} N1 panneau ancré à droite, ≤ 440 px, pleine hauteur`, JSON.stringify(r));
  else dit(r && r.bas <= 1 && r.x <= 1 && r.droite <= 1, `${T} N1 feuille du bas, pleine largeur`, JSON.stringify(r));
  dit(r && r.jours >= 2 && r.n >= 4 && r.icones === r.n && r.nonLues >= 1 && r.toutLu, `${T} N2 rangé par jour, icônes, non-lues marquées, « Tout marquer lu »`, JSON.stringify(r));
  if (W < 600) dit(r && r.petits.length === 0, `${T} X cibles ≥ 44 au doigt`, JSON.stringify(r && r.petits));
  // N3
  await pg.locator('[data-centre-notifs] [data-centre-entree="6"]').first().click({ timeout: 5000 }).catch(() => {});
  await attendre(1500);
  const n3 = await pg.evaluate(() => ({ ferme: !document.querySelector('[data-centre-notifs]'), ecran: (document.querySelector('.vrm-main[data-ecran]') || { getAttribute: () => '' }).getAttribute('data-ecran'), url: location.search }));
  dit(n3.ferme && /ventes/.test(n3.ecran + n3.url), `${T} N3 toucher une entrée ⇒ le panneau se ferme et la vente s'ouvre`, JSON.stringify(n3));
  dit(!o.journal.erreurs.length, `${T} X aucune erreur de page`, o.journal.erreurs.join(' ¦ '));
  try { await o.ctx.close(); } catch (_) {}
}

async function partieEmails(nav, { W, theme }) {
  const T = `[${W} ${theme}] e-mails`;
  console.log('\n' + T);
  const o = await ouvrir(nav, { W, theme, tab: 'emails' });
  const { pg } = o;
  await pg.waitForSelector('[data-boite-email]', { timeout: 20000 }).catch(() => {});
  await attendre(900);
  await pg.screenshot({ path: path.join(SHOTS, `emails-${W}-${theme}.png`) });
  const m = await pg.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
    const rangs = [...document.querySelectorAll('[data-boite-email]')].filter(vis).map((b) => {
      const ap = b.querySelector('[data-mail-apercu]');
      const lh = ap ? parseFloat(getComputedStyle(ap).lineHeight) || 18 : 0;
      return { logo: !!b.querySelector('[data-logo-tuile], [data-marque] svg, [data-marque] img, .n-mail-avatar'), sujet: !!b.querySelector('[data-mail-sujet]'), apercu: ap ? Math.round(ap.getBoundingClientRect().height / lh) : 0, date: !!b.querySelector('time'), nature: !!b.querySelector('[data-mail-nature]') };
    });
    const volet = document.querySelector('[data-mail-volet]');
    const filtres = { nature: [...document.querySelectorAll('[data-mail-filtre-nature]')].filter(vis).length, compte: !!document.querySelector('[data-mail-filtre-compte]'), recherche: !!document.querySelector('[data-mail-recherche]') };
    const petits = [...document.querySelectorAll('.vrm-main button, .vrm-main input, .vrm-main select')].filter(vis).filter((n) => !n.closest('.n-laterale')).map((n) => { const r = n.getBoundingClientRect(); return { k: (n.innerText || n.getAttribute('aria-label') || n.getAttribute('placeholder') || '').trim().slice(0, 18), h: Math.round(r.height), w: Math.round(r.width) }; }).filter((x) => x.h < 44 || x.w < 44);
    const col = document.querySelector('[data-boite-liste-col]'), boite = document.querySelector('.n-mail-boite');
    return { rangs, volet: volet && vis(volet) ? Math.round(volet.getBoundingClientRect().width) : 0, listeL: col && boite ? col.getBoundingClientRect().width / boite.getBoundingClientRect().width : 0, filtres, petits, cote: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
  });
  dit(m.rangs.length >= 5 && m.rangs.every((r) => r.logo && r.sujet && r.apercu === 1 && r.date && r.nature), `${T} E2 chaque rangée : logo, sujet, aperçu d'une ligne, date, nature en étiquette`, JSON.stringify(m.rangs));
  dit(m.filtres.nature >= 3 && m.filtres.compte && m.filtres.recherche, `${T} E3 filtres par nature et compte, recherche`, JSON.stringify(m.filtres));
  if (W >= 600) dit(m.volet === 0 && m.listeL >= 0.9, `${T} E1 sans sélection, la liste prend toute la largeur (pas de volet vide)`, JSON.stringify({ volet: m.volet, liste: m.listeL }));
  // ouvrir un e-mail
  await pg.locator('[data-boite-email]').nth(0).click({ timeout: 5000 }).catch(() => {});
  await pg.waitForSelector('[data-boite-lecture]', { timeout: 8000 }).catch(() => {});
  await attendre(700);
  await pg.screenshot({ path: path.join(SHOTS, `emails-lu-${W}-${theme}.png`) });
  const l = await pg.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== 'hidden');
    const lec = document.querySelector('[data-boite-lecture]');
    // La liste est VUE si un point d'une rangée, à l'écran, est bien cette rangée (pas recouverte par la lecture).
    const listeVue = [...document.querySelectorAll('[data-boite-email]')].some((e) => { if (!vis(e) || (lec && lec.contains(e))) return false; const r = e.getBoundingClientRect(); const x = r.left + Math.min(40, r.width / 2), y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const h = document.elementFromPoint(x, y); return !!(h && e.contains(h)); });
    const dansVolet = !!(lec && lec.closest('[data-mail-volet]'));
    const b = lec && vis(lec) ? lec.getBoundingClientRect() : null;
    return { lec: !!b, dansVolet, listeVue, plein: b ? Math.round(b.width) >= innerWidth - 2 : false };
  });
  if (W >= 600) dit(l.lec && l.dansVolet && l.listeVue, `${T} E1 la lecture s'ouvre dans un volet à côté, la liste reste visible`, JSON.stringify(l));
  else {
    dit(l.lec && l.plein && !l.listeVue, `${T} E4 la lecture pousse un écran plein`, JSON.stringify(l));
    await pg.goBack().catch(() => {}); await attendre(900);
    const r2 = await pg.evaluate(() => ({ lec: !!document.querySelector('[data-boite-lecture]'), n: document.querySelectorAll('[data-boite-email]').length }));
    dit(!r2.lec && r2.n >= 5, `${T} E4 retour ⇒ la liste`, JSON.stringify(r2));
    dit(m.petits.length === 0, `${T} X cibles ≥ 44 au doigt`, JSON.stringify(m.petits));
  }
  dit(!m.cote, `${T} X rien ne déborde de côté`);
  dit(!o.journal.erreurs.length, `${T} X aucune erreur de page`, o.journal.erreurs.join(' ¦ '));
  try { await o.ctx.close(); } catch (_) {}
}

(async () => {
  await new Promise((r) => NV.srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const theme of THEMES) for (const W of LARGEURS) {
      if (PARTIES.includes('coque')) await partieCoque(nav, { W, theme }).catch((e) => dit(false, `[${W} ${theme}] coque au bout`, String(e && e.message).slice(0, 300)));
      if (PARTIES.includes('notifs')) await partieNotifs(nav, { W, theme }).catch((e) => dit(false, `[${W} ${theme}] notifs au bout`, String(e && e.message).slice(0, 300)));
      if (PARTIES.includes('emails')) await partieEmails(nav, { W, theme }).catch((e) => dit(false, `[${W} ${theme}] emails au bout`, String(e && e.message).slice(0, 300)));
    }
  } finally { await nav.close(); NV.srv.close(); }
  console.log(ko ? `\n❌ coque-logo-nom : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ coque-logo-nom : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
