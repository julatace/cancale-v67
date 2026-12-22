// ═════════════════════════════════════════════════════════════════════════════
//  BANC « UN RECHARGEMENT NE CHANGE RIEN » (4 déc. 2026 — Julien : « l'actualisation lorsque l'on recharge l'application doit
//  être absolument parfaite et irréprochable […] relié avec l'identifiant de l'annonce […] que le numéro soit bien attribué à
//  la vente […] quand on relie, ça relie bien »).
//  Base INVENTÉE (dépôt public), à la forme du banc ventes-relier-achat (ventes connues par e-mail, compte Pro) :
//   A · vente SANS identité (e-mail sans photo) ⇒ jamais de N° ;
//   B · vente avec la photo EXACTE de l'annonce N° 262 ⇒ 262 ;
//   C · vente reliée à son achat (`buyFromId`) ⇒ « Relié » ; son ancien lien à la main vers l'annonce N° 263 (`vrm_vente_mail_liens`,
//       plus lu depuis le 2 déc. : le lien vente → annonce est l'identité seule) ⇒ aucun N° — un blanc, jamais un faux ;
//   T · le TÉMOIN (§5, audit-identite) : une annonce au MÊME titre, même taille, même prix que B, autre photo, N° 264 — son N°
//       ne doit JAMAIS apparaître sur B ni sur A.
//  Jugé en 390 tactile et 1512 :
//   R0 ouverte par un LIEN (`?tab=ventes`, une notification), un rechargement RESTE sur Ventes (l'adresse est nettoyée : sans
//      reprise rangée, il retombait sur Ma journée — mesuré le 4 déc.) ;
//   R1 l'état SU (N° et « Relié » de chaque vente) est le même au 1er chargement, après DEUX rechargements, et sur un appareil
//      NEUF (aucune copie locale) ;
//   R2 PENDANT chaque chargement (MutationObserver posé avant l'app), une vente n'affiche JAMAIS un N° autre que le sien —
//      un blanc le temps de lire est permis, un faux N° même une seconde ne l'est pas (« mieux vaut un blanc qu'un faux ») ;
//   R3 les identités : A sans N°, B = 262, C « Relié » sans N°, 264 nulle part dans Ventes ;
//   R4 aucune erreur de page.
//  BANC_DIST : le build jugé. VUES=tel,ordi (défaut).
// ═════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'rechargement-identique');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('rechargement-identique');

const T_A = 'Asics gel kayano gris taille 41';
const T_B = 'Autry reelwind low noir taille 36';
const T_C = 'New balance 530 blanc taille 40';
const TX_A = 24999300041, TX_B = 24999300036, TX_C = 24999300040;
const ID_B = 10924700262, ID_C = 10924700263, ID_T = 10924700264;
const dossier = (i) => `05_000df_Rech${String(i).padStart(3, '0')}IdentiqueAbCdEfGhIj`;
const fichier = (i) => (0x7b2e5800 + i).toString(16);
const photoAnnonce = (i) => `https://images1.vinted.net/tc/${dossier(i)}/${fichier(i)}.jpeg?s=${'5ca53aa8'.repeat(5)}`;
const photoMail = (i) => `https://images1.vinted.net/t/${dossier(i)}/150x210/${fichier(i)}.jpeg?s=${'e2eda205'.repeat(5)}`;

function poser(base) {
  const lst = base.rows.find((r) => /_listings$/.test(r.id));
  const uid = lst.id.split('_')[1];
  const sold = base.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  if (sold) sold.data.capturedAt = new Date(Date.now() - 9 * 86400000).toISOString();
  lst.data.capturedAt = new Date(Date.now() - 3 * 3600000).toISOString();
  const fiches = base.main[0].data.vinted_annonce_numeros;
  const annonce = (id, i, titre, taille, num) => {
    lst.data.payload.items.unshift({ id, title: titre, brand_title: require('./_marque-banc.cjs')(titre), size_title: taille, status: 'Très bon état', price: { amount: '84.0', currency_code: 'EUR' },
      is_closed: false, is_hidden: false, is_draft: false, favourite_count: 4, view_count: 120, created_at_ts: new Date(Date.now() - 86400000).toISOString(),
      photo: { url: photoAnnonce(i), high_resolution: { timestamp: Math.floor((Date.now() - 86400000) / 1000) } } });
    fiches[id] = { num, numero: num, title: titre, photo: photoAnnonce(i), photoK: `${dossier(i)}/${fichier(i)}`.toLowerCase(), size: taille, price: '84.0', accountId: uid, numberedAt: new Date(Date.now() - 20 * 3600000).toISOString() };
  };
  annonce(ID_B, 1, T_B, '36', '262');
  annonce(ID_C, 2, T_C, '40', '263');
  annonce(ID_T, 3, T_B, '36', '264');   // le témoin : même titre, même taille, même prix que B — autre photo
  lst.data.nItems = lst.data.payload.items.length;
  const pub = base.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  if (pub) { pub.data.capturedAt = lst.data.capturedAt; for (const id of [ID_B, ID_C, ID_T]) { pub.data.ids.push(id); pub.data.items.push({ id }); } pub.data.n = pub.data.ids.length; }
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
  m.vinted_sale_overrides = { ...(m.vinted_sale_overrides || {}), [String(TX_C)]: { buyFromId: '88800022345', buyPrice: '41.50',
    buyFrom: { title: 'New balance 530 blanc 40 (achat)', price: 41.5, date: new Date(Date.now() - 12 * 86400000).toISOString() } } };
  return uid;
}

// Posé AVANT l'app, à chaque chargement : chaque N° montré sur la rangée d'une vente (trouvée par son titre inventé, unique ici —
// jamais une règle de l'app) est noté, du premier rendu au dernier. Lu par le banc avant le rechargement suivant.
const OBSERVER = ([titres]) => {
  window.__vrmNumsVus = {};
  const noter = () => {
    for (const r of document.querySelectorAll('[data-vn-rang], [data-vn-route], tr, [role="row"]')) {
      const t = r.innerText || ''; const T = titres.find((x) => t.includes(x)); if (!T) continue;
      const n = r.getAttribute('data-vn-num') || ''; if (!n) continue;
      (window.__vrmNumsVus[T] = window.__vrmNumsVus[T] || {})[n] = true;
    }
  };
  const go = () => { try { new MutationObserver(noter).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-vn-num'] }); } catch (_) {} };
  if (document.documentElement) go(); else document.addEventListener('DOMContentLoaded', go);
};

async function etat(pg) {
  return pg.evaluate((titres) => {
    const out = {};
    for (const T of titres) {
      const cands = [...document.querySelectorAll('[data-vn-rang], [data-vn-route], tr, [role="row"]')].filter((e) => (e.innerText || '').includes(T));
      const r = cands.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length)[0];
      if (!r) { out[T] = null; continue; }
      const box = r.closest('li, .n-rangee, [role="listitem"], tr, [role="row"]') || r;
      out[T] = { num: r.getAttribute('data-vn-num') || '', relie: !!box.querySelector('[data-relie="1"]') };
    }
    out.n264 = [...document.querySelectorAll('[data-vn-num]')].some((e) => e.getAttribute('data-vn-num') === '264' && [...document.querySelectorAll('[data-vn-rang], [data-vn-route]')].includes(e));
    out.vus = window.__vrmNumsVus || {};
    return out;
  }, [T_A, T_B, T_C]).catch(() => null);
}
// Les journaux du banc lui-même (Playwright bloque le service worker), jamais une erreur de l'app.
const IGN = /Failed to load resource|ERR_INTERNET|net::ERR|favicon|status of 50[23]|preload|ERR_FAILED|Could not connect|access control checks|Service Worker registration blocked by Playwright/;
const pret = async (pg) => {
  await pg.waitForSelector('.vrm-main, main', { timeout: 60000 }).catch(() => {});
  await pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || d.hasAttribute('data-sortie') || getComputedStyle(d).opacity === '0'; }, null, { timeout: 60000 }).catch(() => {});
  await pg.waitForFunction((T) => [...document.querySelectorAll('[data-vn-rang], [data-vn-route], tr, [role="row"]')].some((e) => (e.innerText || '').includes(T)), T_C, { timeout: 30000 }).catch(() => {});
  // L'écran se POSE : à l'ordinateur, un rechargement montre d'abord l'instantané de Ventes (`vrm_ventes_instantane`, sans les
  // repères des rangées) puis la liste lue. On attend l'état su (B porte un N°, C « Relié »), 40 s au plus : s'il ne revient
  // jamais, l'état lu reste blanc et R1/R3 le disent (une attente ne masque rien).
  await pg.waitForFunction(([TB, TC]) => { const r = (T) => [...document.querySelectorAll('[data-vn-rang], [data-vn-route], tr, [role="row"]')].filter((e) => (e.innerText || '').includes(T)).sort((a, b) => a.innerText.length - b.innerText.length)[0];
    const b = r(TB), c = r(TC); const box = c && (c.closest('li, .n-rangee, [role="listitem"], tr, [role="row"]') || c);
    return !!(b && b.getAttribute('data-vn-num') && box && box.querySelector('[data-relie="1"]')); }, [T_B, T_C], { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(3000);   // puis le calme : un N° qui changerait encore serait noté (R2)
};

async function passer(nav, ICI, vue) {
  const base = B.fabriquer({});
  poser(base);
  const res = { etats: [], err: [], ecrans: [] };
  // Le même navigateur (copie locale gardée) : 1er chargement, puis deux rechargements.
  {
    const { ctx, pg, J } = await B.ouvrir(nav, vue, base, { erreursIgnorees: IGN });
    await pg.addInitScript(OBSERVER, [[T_A, T_B, T_C]]);
    await pg.goto(`${ICI}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
    await pret(pg);
    res.etats.push({ quand: '1er chargement', e: await etat(pg) });
    await pg.screenshot({ path: path.join(SORTIE, `${vue}-1.png`) }).catch(() => {});
    for (const k of [2, 3]) {
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pret(pg);
      res.ecrans.push(await pg.evaluate(() => (document.querySelector('#vrm-contenu') || {}).dataset?.ecran || '').catch(() => ''));
      res.etats.push({ quand: `rechargement ${k - 1}`, e: await etat(pg) });
    }
    await pg.screenshot({ path: path.join(SORTIE, `${vue}-3.png`) }).catch(() => {});
    res.err.push(...J.erreurs);
    await ctx.close();
  }
  // Un appareil NEUF : aucune copie locale, la même base.
  {
    const { ctx, pg, J } = await B.ouvrir(nav, vue, base, { erreursIgnorees: IGN });
    await pg.addInitScript(OBSERVER, [[T_A, T_B, T_C]]);
    await pg.goto(`${ICI}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
    await pret(pg);
    res.etats.push({ quand: 'appareil neuf', e: await etat(pg) });
    res.err.push(...J.erreurs);
    await ctx.close();
  }
  return res;
}

async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      const p = await passer(nav, ICI, vue);
      const su = (e) => (e ? [T_A, T_B, T_C].map((T) => (e[T] ? `${e[T].num || '—'}${e[T].relie ? '+relié' : ''}` : 'absente')).join(' | ') : 'illisible');
      const premier = p.etats[0] && p.etats[0].e;
      dit(vue, 'les trois ventes sont à l’écran à chaque chargement', p.etats.every((x) => x.e && x.e[T_A] && x.e[T_B] && x.e[T_C]), p.etats.map((x) => `${x.quand}: ${su(x.e)}`).join(' ¦ '));
      dit(vue, 'R1 le même état après deux rechargements et sur un appareil neuf', p.etats.every((x) => su(x.e) === su(premier)), p.etats.map((x) => `${x.quand}: ${su(x.e)}`).join(' ¦ '));
      dit(vue, 'R0 ouverte par un lien, chaque rechargement reste sur Ventes', p.ecrans.length === 2 && p.ecrans.every((e) => e === 'ventes'), p.ecrans.join(', '));
      const attendu = { [T_A]: '', [T_B]: '262', [T_C]: '' };
      const faux = [];
      for (const x of p.etats) for (const T of [T_A, T_B, T_C]) for (const n of Object.keys((x.e && x.e.vus && x.e.vus[T]) || {})) if (n !== attendu[T]) faux.push(`${x.quand} · ${T.split(' ').slice(0, 2).join(' ')} a montré ${n}`);
      dit(vue, 'R2 pendant chaque chargement, aucune vente ne montre un autre N° que le sien (même un instant)', !faux.length, faux.slice(0, 6).join(' ¦ '));
      dit(vue, 'R3 A sans identité ⇒ aucun N°', p.etats.every((x) => x.e && x.e[T_A] && !x.e[T_A].num), su(premier));
      dit(vue, 'R3 B (photo exacte) ⇒ 262, jamais 264 (le témoin au même titre)', p.etats.every((x) => x.e && x.e[T_B] && x.e[T_B].num === '262'), su(premier));
      dit(vue, 'R3 C ⇒ « Relié » (son achat), aucun N° par un ancien lien à la main', p.etats.every((x) => x.e && x.e[T_C] && !x.e[T_C].num && x.e[T_C].relie), su(premier));
      dit(vue, 'R3 le N° du témoin (264) n’apparaît sur aucune vente', p.etats.every((x) => x.e && !x.e.n264));
      dit(vue, 'R4 aucune erreur de page', !p.err.length, p.err.slice(0, 3).join(' ¦ '));
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
}
main();
