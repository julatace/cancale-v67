// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES : RELIER UN ACHAT » (2 déc. 2026, lot ventes-relier-achat — capture iPhone de Julien, Ventes « À envoyer 7 ») :
//  « On ne doit pas avoir le bouton Relier à l'annonce : c'est plutôt RELIER UN ACHAT. […] On ne relie jamais une vente à une
//  annonce, puisque l'application le fait automatiquement. » Récit : docs/passation/2026-12-02-ventes-relier-achat.md.
//  Base INVENTÉE (la forme mesurée le 24 nov. et le 2 déc. : la liste des ventes n'est plus relue, les ventes ne sont connues
//  que par e-mail — compte Pro, n° de transaction, photo de l'annonce). Trois ventes « À envoyer » :
//   A · e-mail SANS photo : aucune identité ⇒ pas de N°, « Attente Vinted », « Relier un achat » ;
//   B · e-mail AVEC la photo exacte d'une annonce numérotée (N° 262) ⇒ son N° (le lien automatique, inchangé) ;
//   C · e-mail relié à la main à son annonce le 24 nov. (`vrm_vente_mail_liens`) ET à son achat (`buyFromId`) ⇒ « ✓ Relié » vert,
//       plus de « Délier » isolé sous la rangée.
//  Jugé, en 390 tactile et 1512, clair et sombre : aucun « Relier à l'annonce » ; chaque vente libre porte « Relier un achat » ;
//  son toucher ouvre « Relier achats et ventes » avec CETTE vente choisie ; aucun « Délier » isolé ; « Relié » au vert, son toucher
//  propose « Délier » ; la fiche dit « Annonce · En attente » (+ Pourquoi ?) ou « Reliée », « Achat ». Aucune erreur.
//  BANC_DIST : le build jugé ; ETIQUETTE=avant|apres (noms des captures). VUES=tel,tel-sombre,ordi,ordi-sombre (défaut : les 4).
// ═════════════════════════════════════════════════════════════════════════════
require("./_porte-banc.cjs");
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const ETQ = process.env.ETIQUETTE || 'apres';
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'ventes-relier-achat');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('ventes-relier-achat-' + ETQ);

const T_A = 'Asics gel kayano gris taille 41';
const T_B = 'Autry reelwind low noir taille 36';
const T_C = 'New balance 530 blanc taille 40';
const TX_A = 24999100041, TX_B = 24999100036, TX_C = 24999100040;
// (31 déc.) Une rangée se retrouve par SON n° de transaction (`data-fl-tx`, une identité) — au téléphone le titre s'affiche « titre · taille ».
const TX_DE = { [T_A]: String(TX_A), [T_B]: String(TX_B), [T_C]: String(TX_C) };
const dossier = (i) => `05_000df_Banc${String(i).padStart(3, '0')}RelierAchatAbCdEfGh`;
const fichier = (i) => (0x7a1d4700 + i).toString(16);
const photoAnnonce = (i) => `https://images1.vinted.net/tc/${dossier(i)}/${fichier(i)}.jpeg?s=${'5ca53aa8'.repeat(5)}`;
const photoMail = (i) => `https://images1.vinted.net/t/${dossier(i)}/150x210/${fichier(i)}.jpeg?s=${'e2eda205'.repeat(5)}`;
const ID_B = 10924600262, ID_C = 10924600263;

function poser(base) {
  const lst = base.rows.find((r) => /_listings$/.test(r.id));
  const uid = lst.id.split('_')[1];
  const sold = base.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  if (sold) sold.data.capturedAt = new Date(Date.now() - 9 * 86400000).toISOString();   // la liste des ventes : plus relue (panne)
  lst.data.capturedAt = new Date(Date.now() - 3 * 3600000).toISOString();                 // le dressing : avant les e-mails
  const fiches = base.main[0].data.vinted_annonce_numeros;
  const annonce = (id, i, titre, taille, num) => {
    lst.data.payload.items.unshift({ id, title: titre, brand_title: require('./_marque-banc.cjs')(titre), size_title: taille, status: 'Très bon état', price: { amount: '84.0', currency_code: 'EUR' },
      is_closed: false, is_hidden: false, is_draft: false, favourite_count: 4, view_count: 120, created_at_ts: new Date(Date.now() - 86400000).toISOString(),
      photo: { url: photoAnnonce(i), high_resolution: { timestamp: Math.floor((Date.now() - 86400000) / 1000) } } });
    fiches[id] = { num, numero: num, title: titre, photo: photoAnnonce(i), photoK: `${dossier(i)}/${fichier(i)}`.toLowerCase(), size: taille, price: '84.0', accountId: uid, numberedAt: new Date(Date.now() - 20 * 3600000).toISOString() };
  };
  annonce(ID_B, 1, T_B, '36', '262');
  annonce(ID_C, 2, T_C, '40', '263');
  lst.data.nItems = lst.data.payload.items.length;
  const pub = base.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  if (pub) { pub.data.capturedAt = lst.data.capturedAt; for (const id of [ID_B, ID_C]) { pub.data.ids.push(id); pub.data.items.push({ id }); } pub.data.n = pub.data.ids.length; }
  const vente = (tx, titre, taille, photo, min) => {
    base.rows.push({ id: `email_sale_tx${tx}`, data: { type: 'vente', transaction: String(tx), uid: String(uid), receivedAt: new Date(Date.now() - min * 60000).toISOString(), designation: titre, prix: '77.00', photo, pro: true } });
    base.rows.push({ id: `email_bord_${tx}`, data: { type: 'bordereau', filename: `bordereau-${tx}.pdf`, transaction: String(tx), uid: String(uid), receivedAt: new Date(Date.now() - (min - 20) * 60000).toISOString(), article: titre, modele: titre, taille,
      suivi: '9' + String(tx).slice(-7), transporteur: 'mondialrelay', dateLimite: new Date(Date.now() + 6 * 86400000).toISOString(), pdfB64: 'JVBERi0' + 'x'.repeat(400) } });
  };
  vente(TX_A, T_A, '41', '', 50);
  vente(TX_B, T_B, '36', photoMail(1), 45);
  vente(TX_C, T_C, '40', '', 40);
  const m = base.main[0].data;
  m.vrm_vente_mail_liens = { ...(m.vrm_vente_mail_liens || {}), [String(TX_C)]: { item: String(ID_C), at: new Date(Date.now() - 30 * 60000).toISOString() } };
  m.vinted_sale_overrides = { ...(m.vinted_sale_overrides || {}), [String(TX_C)]: { buyFromId: '88800012345', buyPrice: '41.50', buyFrom: { title: 'New balance 530 blanc 40 (achat)', price: 41.5, date: new Date(Date.now() - 12 * 86400000).toISOString(), account: 'compte_achat' } } };
  return uid;
}

// La rangée (téléphone) ou la ligne (tableau) d'une vente, trouvée par son titre (inventé, unique ici — jamais une règle de l'app).
async function ligne(pg, T) {
  return pg.evaluate(([T, tx]) => {
    const cands = [...document.querySelectorAll('[data-vn-rang], [data-vt-rang], [data-vn-route], tr, [role="row"]')].filter((e) => (e.innerText || '').includes(T) || (tx && (e.matches(`[data-fl-tx="${tx}"]`) || !!e.querySelector(`[data-fl-tx="${tx}"]`))));
    const r = cands.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length)[0];
    if (!r) return null;
    const box = r.closest('li, .n-rangee, .n-v3-ligne, [role="listitem"], tr, [role="row"]') || r;
    const t = (box.innerText || '').replace(/\s+/g, ' ');
    const vis = (e) => { if (!e) return false; const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0; };
    const relierA = box.querySelector('[data-vl-relier-achat], [data-vt-relier="libre"]');
    const relie = box.querySelector('[data-relie="1"]');
    // « Délier » ISOLÉ sous la rangée (le pied d'avant) : un bouton/texte « Délier » posé dans la rangée, hors de la confirmation.
    const delier = [...box.querySelectorAll('button, a, [role="button"], span')].some((e) => /^\s*Délier\s*$/.test(e.innerText || '') && vis(e)) || !!box.querySelector('[data-vm-delier]');
    const rb = relierA ? relierA.getBoundingClientRect() : null;
    const pl = box.querySelector('[data-vt-num]'); const numPl = pl && pl.getAttribute('data-vt-num') !== '?' ? pl.getAttribute('data-vt-num') : '';
    return { num: r.getAttribute('data-vn-num') || numPl, texte: t.slice(0, 220), relierAnnonce: /Relier à l.annonce/.test(t) || !!box.querySelector('[data-vm-relier]'),
      relierAchat: !!relierA && /Relier un achat/.test(relierA.innerText || relierA.getAttribute('aria-label') || ''), relie: !!relie, relieVert: relie ? getComputedStyle(relie).color : '', relieJeton: relie ? (() => { const t = document.createElement('i'); t.style.color = 'var(--n-vert)'; relie.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; })() : '',
      delier, attenteVinted: !!box.querySelector('[data-vl-attente-vinted]'), cible: rb ? { w: rb.width, h: rb.height } : null };
  }, [T, TX_DE[T] || '']).catch(() => null);
}
// (31 déc.) La liste du téléphone se dessine au fil du défilement (423 ventes dans la base du banc) : on DÉFILE jusqu'à la rangée
// (jamais une recherche par titre qui changerait ce qu'on regarde), puis on la centre.
const voir = async (pg, T) => {
  for (let i = 0; i < 60; i++) {
    const vu = await pg.evaluate(([T, tx]) => { const e = [...document.querySelectorAll('[data-vn-rang], [data-vt-rang], [data-vn-route], tr, [role="row"]')].find((x) => (x.innerText || '').includes(T) || (tx && (x.matches(`[data-fl-tx="${tx}"]`) || !!x.querySelector(`[data-fl-tx="${tx}"]`))));
      if (e) { e.scrollIntoView({ block: 'center' }); return true; }
      const pas = Math.round(window.innerHeight * 0.85); window.scrollBy(0, pas);
      const rangs = document.querySelectorAll('[data-vn-rang], [data-vt-rang], [data-vn-route]'); const dernier = rangs[rangs.length - 1];
      for (let x = dernier && dernier.parentElement; x; x = x.parentElement) { const o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight + 4) { x.scrollTop += pas; break; } }
      if (dernier) dernier.scrollIntoView({ block: 'end' });
      return false; }, [T, TX_DE[T] || '']).catch(() => true);
    if (vu) return;
    await pg.waitForTimeout(200);
  }
};
const toutes = (pg) => pg.locator('[data-colis-onglet-choix="toutes"][aria-pressed="false"]').first().click({ timeout: 4000 }).then(() => pg.waitForTimeout(1500)).catch(() => {});
const toucherDans = (pg, T, sel) => pg.evaluate(([T, sel, tx]) => {
  const cands = [...document.querySelectorAll('[data-vn-rang], [data-vt-rang], [data-vn-route], tr, [role="row"]')].filter((e) => (e.innerText || '').includes(T) || (tx && (e.matches(`[data-fl-tx="${tx}"]`) || !!e.querySelector(`[data-fl-tx="${tx}"]`))));
  const r = cands.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length)[0]; if (!r) return false;
  const box = r.closest('li, .n-rangee, .n-v3-ligne, [role="listitem"], tr, [role="row"]') || r; const b = box.querySelector(sel); if (!b) return false; b.click(); return true;
}, [T, sel, TX_DE[T] || '']).catch(() => false);

// (31 déc.) Au téléphone, la rangée de « Toutes » est une INFORMATION (titre · taille, N°, date) : l'achat (« Relier un achat »,
// « Relié ») et l'annonce vivent dans SA fiche (src/ecrans/VentesToutes.jsx). Le même geste se joue donc dans la fiche : on l'ouvre
// par SA rangée (son n° de transaction) et on lit la rangée « Achat » (data-vl-ligne="achat"), mêmes règles qu'à l'ordinateur.
const ouvrirFiche = (pg, T) => pg.evaluate(([T, tx]) => { const e = [...document.querySelectorAll('[data-vn-rang], [data-vt-rang], [data-vn-route], tr, [role="row"]')].filter((x) => (x.innerText || '').includes(T) || (tx && (x.matches(`[data-fl-tx="${tx}"]`) || !!x.querySelector(`[data-fl-tx="${tx}"]`)))).sort((a, b) => a.innerText.length - b.innerText.length)[0];
  const t = e && (e.querySelector('.n-v3-ligne-corps, .n-rangee-titre, [data-tt-titre], td:nth-child(3)') || e); if (t) { t.click(); return true; } return false; }, [T, TX_DE[T] || '']).catch(() => false);
const achatFiche = (pg) => pg.evaluate(() => {
  const ac = document.querySelector('[data-vl-ligne="achat"]'); if (!ac) return null;
  const b = (ac.querySelector('button') || ac).getBoundingClientRect(); const relie = ac.querySelector('[data-relie="1"]');
  return { arelier: ac.getAttribute('data-vl-achat') === 'arelier' && /Relier un achat/.test(ac.innerText || ''), cible: { w: b.width, h: b.height },
    relie: !!relie, relieVert: relie ? getComputedStyle(relie).color : '',
    relieJeton: relie ? (() => { const t = document.createElement('i'); t.style.color = 'var(--n-vert)'; relie.appendChild(t); const c = getComputedStyle(t).color; t.remove(); return c; })() : '',
    attente: !!document.querySelector('[data-vl-annonce="attente"]') };
}).catch(() => null);
const fermerFiche = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
  await pg.evaluate(() => { const b = document.querySelector('[data-fiche-paire] [aria-label="Retour"], [data-fiche-paire] .n-fiche-retour, [data-fiche-paire] button[aria-label^="Fermer"]'); if (b) b.click(); }).catch(() => {}); await pg.waitForTimeout(500); };

async function lire(nav, ICI, vue) {
  const base = B.fabriquer({});
  poser(base);
  const { ctx, pg, J } = await B.ouvrir(nav, vue, base);
  const cap = (n) => pg.screenshot({ path: path.join(SORTIE, `${ETQ}-${vue}-${n}.png`) }).catch(() => {});
  await B.demarrer(pg, ICI, 'annonces');
  await pg.locator('[data-toast-numeros] .n-toast-action').click({ timeout: 1500 }).catch(() => {});
  await pg.waitForTimeout(6000);
  await B.aller(pg, 'ventes', 9000);
  // (31 déc.) Ventes s'ouvre sur « À expédier » (la règle `aExpedier`, champ machine) : une vente VUE PAR E-MAIL n'y est pas encore.
  // Les trois ventes du banc sont dans « Toutes » : on y va (même liste, mêmes rangées, mêmes gestes).
  await toutes(pg);
  await voir(pg, T_A); await pg.waitForTimeout(500);
  const out = { err: [] };
  out.A = await ligne(pg, T_A); await voir(pg, T_B); out.B = await ligne(pg, T_B); await voir(pg, T_C); out.C = await ligne(pg, T_C); await voir(pg, T_A);
  out.texteRelierAnnonce = await pg.evaluate(() => /Relier à l.annonce/.test((document.querySelector('.vrm-main') || document.body).innerText) || !!document.querySelector('[data-vm-relier], [data-vm-delier]')).catch(() => null);
  await cap('1-ventes');
  // A : « Relier un achat » ⇒ le panneau, CETTE vente choisie.
  const tel = /^tel/.test(vue);
  let ok = await toucherDans(pg, T_A, '[data-vl-relier-achat], [data-vt-relier="libre"]');
  if (!ok && tel && out.A && !out.A.relierAchat) {
    await ouvrirFiche(pg, T_A); await pg.locator('[data-vl-ligne="achat"]').first().waitFor({ timeout: 8000 }).catch(() => {});
    const fA = await achatFiche(pg);
    if (fA) { out.A.relierAchat = fA.arelier; out.A.cible = fA.cible; out.A.attenteVinted = fA.attente; out.A.dansFiche = true; }
    ok = !!(fA && fA.arelier) && await pg.evaluate(() => { const el = document.querySelector('[data-vl-ligne="achat"][data-vl-achat="arelier"]'); if (!el) return false; (el.querySelector('button') || el).click(); return true; }).catch(() => false);
  }
  await pg.waitForSelector('[data-glisser-cible]', { timeout: 9000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  out.panneau = ok ? await pg.evaluate((k) => { const c = document.querySelector(`[data-glisser-cible="${k}"]`); const an = document.querySelector('[data-glisser-choisi] [data-glisser-achat-etat]'); return { ouvert: !!document.querySelector('[data-glisser-cible]'), cible: !!c, choisie: !!(c && c.getAttribute('aria-pressed') === 'true'), annonce: an ? an.getAttribute('data-glisser-achat-etat') : null }; }, 'v:' + TX_A).catch(() => null) : null;
  await cap('2-panneau');
  await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button[aria-label]')].find((x) => /Fermer/i.test(x.getAttribute('aria-label')) && x.closest('.vrm-rg, [data-glisser], [role="dialog"]')); if (b) b.click(); }).catch(() => {});
  await pg.waitForTimeout(800);
  if (await pg.$('[data-glisser-cible]')) { await B.aller(pg, 'journee', 1500); await B.aller(pg, 'ventes', 6000); await toutes(pg); }
  // C : « Relié » ⇒ l'achat montré, « Délier » proposé (dans la confirmation, pas sous la rangée).
  await voir(pg, T_C); await pg.waitForTimeout(400);
  let okC = await toucherDans(pg, T_C, '[data-relie="1"]');
  if (!okC && tel && out.C && !out.C.relie) {
    await ouvrirFiche(pg, T_C); await pg.locator('[data-vl-ligne="achat"]').first().waitFor({ timeout: 8000 }).catch(() => {});
    const fC = await achatFiche(pg);
    if (fC) { out.C.relie = fC.relie; out.C.relieVert = fC.relieVert; out.C.relieJeton = fC.relieJeton; out.C.dansFiche = true; }
    okC = !!(fC && fC.relie);
  }
  await pg.waitForTimeout(1200);
  // (7 déc.) Sur la rangée, « Relié » est une INFORMATION (la rangée entière ouvre sa fiche) : le bouton « Relié » est dans la fiche.
  await pg.evaluate(() => { const b = document.querySelector('[data-vl-ligne="achat"] button[data-relie="1"]'); if (b) b.click(); }).catch(() => {});
  await pg.waitForTimeout(1200);
  // (30 déc., v18-relier-unique) « Relié » touché : LE tableau posé sur CETTE vente, « Relié à … » (l'achat montré) et « Délier » dessus.
  await pg.waitForSelector('[data-relier-glisser] [data-glisser-lien-actuel]', { timeout: 6000 }).catch(() => {});
  out.relieToucher = okC ? await pg.evaluate((k) => { const t = document.querySelector('[data-relier-glisser]'); if (!t) return { tableau: false };
    const f = t.querySelector('[data-glisser-focus="1"]'); const la = f && f.querySelector('[data-glisser-lien-actuel]'); const d = f && f.querySelector('[data-glisser-delier]');
    return { tableau: true, sur: t.getAttribute('data-glisser-ouvert-sur'), focus: !!(f && f.querySelector(`[data-glisser-cible="${k}"]`)), achat: la ? la.getAttribute('data-glisser-lien-actuel') : '', delier: !!d && /Délier/.test(d.innerText || '') }; }, 'v:' + TX_C).catch(() => null) : null;
  await cap('3-relie-toucher');
  await pg.locator('[data-relier-glisser] .vrm-rg-fermer').first().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500);
  await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button, [role="alertdialog"] button')].find((x) => /Annuler/.test(x.innerText || '')); if (b) b.click(); }).catch(() => {});
  await pg.waitForTimeout(600);
  // La fiche de A (puis celle de B) : les deux liens.
  const fiche = async (T) => {
    await voir(pg, T);
    await ouvrirFiche(pg, T); await pg.locator('[data-vl-liens], [data-vl-ligne], [data-toutes-gestes]').first().waitFor({ timeout: 8000 }).catch(() => {});
    // Au téléphone, la fiche de « Toutes » mène au détail de la vente (« Ses gestes dans Ventes · Vinted ») : son annonce et son achat.
    if (!(await pg.$('[data-vl-liens]')) && await pg.$('[data-toutes-gestes]')) { await pg.locator('[data-toutes-gestes]').first().click({ timeout: 4000 }).catch(() => {}); await pg.locator('[data-vl-liens]').first().waitFor({ timeout: 8000 }).catch(() => {}); }
    await pg.waitForTimeout(1500);
    return pg.evaluate(() => { const l = document.querySelector('[data-vl-liens]'); const an = document.querySelector('[data-vl-annonce]'); const ac = document.querySelector('[data-vl-ligne="achat"]');
      return { liens: !!l, annonce: an ? an.getAttribute('data-vl-annonce') : null, pourquoi: !!document.querySelector('[data-vl-pourquoi]'), achat: ac ? ac.getAttribute('data-vl-achat') : null,
        relierAnnonce: /Relier à l.annonce/.test(document.body.innerText) }; }).catch(() => null);
  };
  out.ficheA = await fiche(T_A);
  await cap('4-fiche-A');
  await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
  await B.aller(pg, 'journee', 1500); await B.aller(pg, 'ventes', 6000); await toutes(pg);
  out.ficheB = await fiche(T_B);
  await cap('5-fiche-B');
  out.err = [...new Set(J.erreurs)].filter((x) => !/Service Worker registration blocked|language detection/.test(x));
  await ctx.close();
  return out;
}

// Le vert du jeton « fait » : le canal vert domine (clair #17744A, sombre #7BE8BE).
const vert = (c) => { const m = /rgba?\((\d+), ?(\d+), ?(\d+)/.exec(String(c || '')); return !!m && +m[2] > +m[1] + 30 && +m[2] > +m[3]; };
async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      const p = await lire(nav, ICI, vue);
      console.log(JSON.stringify(p));
      dit(vue, 'les trois ventes sont à l’écran', p.A && p.B && p.C, JSON.stringify([!!p.A, !!p.B, !!p.C]));
      dit(vue, 'aucun « Relier à l’annonce » (rangées, fiche)', p.texteRelierAnnonce === false && !(p.A && p.A.relierAnnonce) && !(p.ficheA && p.ficheA.relierAnnonce), JSON.stringify([p.texteRelierAnnonce, p.A && p.A.relierAnnonce]));
      dit(vue, 'la vente libre porte « Relier un achat »', p.A && p.A.relierAchat, JSON.stringify(p.A));
      dit(vue, '« Relier un achat » : cible au doigt ≥ 44 px (zone) — dessinée ≥ 28 px', p.A && p.A.cible && p.A.cible.h >= 28, JSON.stringify(p.A && p.A.cible));
      dit(vue, 'son toucher ouvre « Relier achats et ventes » avec CETTE vente choisie', p.panneau && p.panneau.ouvert && p.panneau.choisie, JSON.stringify(p.panneau));
      dit(vue, 'le panneau dit l’état de l’ACHAT de la vente choisie : « Pas d’achat relié » (8 déc.)', p.panneau && p.panneau.annonce === 'aucun', JSON.stringify(p.panneau));
      dit(vue, 'sans identité : pas de N°, « Attente Vinted » (jamais deviné par le titre)', p.A && !p.A.num && p.A.attenteVinted, JSON.stringify(p.A));
      dit(vue, 'photo exacte : le N° de SON annonce (262), automatiquement', p.B && (p.B.num === '262' || /N° ?262/.test(p.B.texte)), JSON.stringify(p.B));
      dit(vue, 'reliée à son achat : « ✓ Relié » au jeton « fait » (vert ; en sombre ardoise, le neutre du 5 déc.)', p.C && p.C.relie && (vert(p.C.relieVert) || (p.C.relieJeton && p.C.relieVert === p.C.relieJeton)), JSON.stringify(p.C));
      dit(vue, 'aucun « Délier » isolé sous une rangée', p.A && p.C && !p.A.delier && !p.C.delier && !(p.B && p.B.delier), JSON.stringify([p.A && p.A.delier, p.B && p.B.delier, p.C && p.C.delier]));
      dit(vue, '« Relié » touché : LE tableau sur CETTE vente, SON achat montré (88800012345) et « Délier » proposé', !!p.relieToucher && p.relieToucher.tableau && p.relieToucher.sur === 'v:' + TX_C && p.relieToucher.focus && p.relieToucher.achat === '88800012345' && p.relieToucher.delier, JSON.stringify(p.relieToucher));
      dit(vue, 'fiche (sans identité) : « Annonce · En attente » + « Pourquoi ? » ; « Achat » à relier', p.ficheA && p.ficheA.annonce === 'attente' && p.ficheA.pourquoi && p.ficheA.achat === 'arelier', JSON.stringify(p.ficheA));
      dit(vue, 'fiche (photo exacte) : « Annonce · Reliée »', p.ficheB && p.ficheB.annonce === 'reliee', JSON.stringify(p.ficheB));
      dit(vue, 'aucune erreur', !p.err.length, p.err.slice(0, 3).join(' ¦ '));
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
}
main();
