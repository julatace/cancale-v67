// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LA VENTE ARRIVE PAR E-MAIL PENDANT QUE L'APP EST OUVERTE » (16 déc., question de Julien : « comment l'app sait,
//  sans que je recharge, que la vente par mail c'est le bon article, et le retire des annonces en ligne ? il peut y avoir
//  plusieurs annonces similaires »). Complète scripts/bancs/vente-mail-annonce.cjs (e-mail DÉJÀ en base à l'ouverture).
//  Ici l'app est ouverte sur Annonces, 50 annonces « Autry reelwind low noir taille 36 » IDENTIQUES (titre, marque, taille,
//  prix, compte) EN LIGNE ; PUIS le serveur range l'e-mail de vente (ligne `email_sale_*` écrite dans la base inventée, sans
//  aucun signal dans la page — l'extension n'a rien capté). On juge, SANS RECHARGER :
//    D1 la SEULE annonce dont l'image est celle de l'e-mail (N° 262) sort d'« En ligne » (« Vendue · par e-mail ») ;
//    D2 les 49 autres restent en ligne (le compteur baisse de 1 exactement) ;
//    D3 le délai entre l'écriture et l'écran (mesuré, borné à 30 s) ; aucune navigation ;
//    D4 un e-mail SANS identité (même titre, pas de photo) arrivé de même : rien ne sort d'« En ligne ».
//  Deux vues : tel (390 tactile) et ordi (1512). Valeurs inventées, aucune donnée réelle.
//  BANC_DIST : le build jugé ; VUES=tel,ordi (défaut).
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'vente-mail-annonce-direct');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('vente-mail-annonce-direct');
const TITRE = 'Autry reelwind low noir taille 36';
const TX = 24999000262;
const N = 50, ICI_I = 37;
const MAX_MS = 30000;
const dossier = (i) => `05_000df_Banc${String(i).padStart(3, '0')}InventeAbCdEfGhIjKl`;
const fichier = (i) => (0x941d4700 + i).toString(16);
const photoAnnonce = (i) => `https://images1.vinted.net/tc/${dossier(i)}/${fichier(i)}.jpeg?s=${'5ca53aa8'.repeat(5)}`;
const photoMail = (i) => `https://images1.vinted.net/t/${dossier(i)}/150x210/${fichier(i)}.jpeg?s=${'e2eda205'.repeat(5)}`;
const idAnnonce = (i) => 10924548300 + i;

// Les 50 annonces identiques, en ligne, lues AVANT l'e-mail (le dressing il y a 3 h, la liste des ventes la veille).
function poser(base) {
  const lst = base.rows.find((r) => /_listings$/.test(r.id));
  const uid = lst.id.split('_')[1];
  const sold = base.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  if (sold) sold.data.capturedAt = new Date(Date.now() - 30 * 3600000).toISOString();
  lst.data.capturedAt = new Date(Date.now() - 3 * 3600000).toISOString();
  const fiches = base.main[0].data.vinted_annonce_numeros;
  for (let i = 0; i < N; i++) {
    const id = idAnnonce(i);
    lst.data.payload.items.unshift({ id, title: TITRE, brand_title: 'Autry', size_title: '36', status: 'Très bon état', price: { amount: '84.0', currency_code: 'EUR' },
      is_closed: false, is_hidden: false, is_draft: false, favourite_count: 42, view_count: 120, created_at_ts: new Date(Date.now() - 86400000).toISOString(),
      photo: { url: photoAnnonce(i), high_resolution: { timestamp: Math.floor((Date.now() - 86400000) / 1000) } } });
    const n = i === ICI_I ? '262' : String(900 + i);
    fiches[id] = { num: n, numero: n, title: TITRE, photo: photoAnnonce(i), photoK: `${dossier(i)}/${fichier(i)}`.toLowerCase(), size: '36', price: '84.0', accountId: uid, numberedAt: new Date(Date.now() - 20 * 3600000).toISOString() };
  }
  lst.data.nItems = lst.data.payload.items.length;
  const pub = base.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  if (pub) { pub.data.capturedAt = lst.data.capturedAt; for (let i = 0; i < N; i++) { pub.data.ids.push(idAnnonce(i)); pub.data.items.push({ id: idAnnonce(i), title: TITRE }); } pub.data.n = pub.data.ids.length; }
  return uid;
}
// Le serveur range l'e-mail (api/email-inbound.js) : une ligne neuve, `updated_at` = maintenant (comme `withOwner`).
function rangerEmail(base, uid, { photo }) {
  const now = new Date().toISOString();
  const id = photo ? `email_sale_tx${TX}` : 'email_sale_m0123456789abcdef';
  base.rows.push({ id, updated_at: now, data: { type: 'vente', ...(photo ? { transaction: String(TX), pro: true } : {}), uid: String(uid), receivedAt: now, designation: TITRE, prix: '77.00', pseudo: 'acheteur_banc', photo: photo ? photoMail(ICI_I) : '' } });
}

const etatAnnonces = (pg) => pg.evaluate((T) => {
  // (1er janv.) À l'ordinateur, Annonces s'ouvre en GRILLE fenêtrée (31 déc., v19-onglets) : les rangées montées ne sont plus la liste
  // entière. Son compteur est l'onglet « En ligne » (`data-px-onglet-n`), jugé comme au téléphone : exactement 1 de moins.
  const seg = document.querySelector('[data-eg-segment="enligne"]'), px = document.querySelector('[data-px-onglet="enligne"]');
  const n = seg ? Number(seg.getAttribute('data-eg-segment-n') || (seg.innerText.match(/\d+/) || [])[0]) : px && px.getAttribute('data-px-onglet-n') ? Number(px.getAttribute('data-px-onglet-n')) : NaN;
  const vendues = [...document.querySelectorAll('[data-vm-annonce]')].map((e) => e.getAttribute('data-vm-annonce-num'));
  // Les rangées EN LIGNE de la liste (hors du groupe « vendue · par e-mail ») : le N° 262 et les autres Autry (N° 900 à 949).
  // Au téléphone la liste est fenêtrée (une dizaine de rangées montées) : là, c'est le compteur « En ligne » qui juge.
  const rangs = [...document.querySelectorAll('[data-eg-numero]')].filter((e) => !e.closest('[data-vm-annonce]')).map((e) => e.getAttribute('data-eg-numero'));
  const autres = new Set(rangs.filter((x) => /^9[0-4]\d$/.test(x))).size;
  return { n: Number.isFinite(n) ? n : null, vendues, r262: rangs.includes('262'), autres, navs: performance.getEntriesByType('navigation').length };
}, TITRE).catch(() => ({ n: NaN, vendues: [], navs: -1 }));

async function passe(nav, ICI, vue, { photo }) {
  const base = B.fabriquer({});
  const uid = poser(base);
  const { ctx, pg, J } = await B.ouvrir(nav, vue, base);
  await B.demarrer(pg, ICI, 'annonces');
  await pg.locator('[data-toast-numeros] .n-toast-action').click({ timeout: 1500 }).catch(() => {});
  await pg.waitForTimeout(9000);
  const avant = await etatAnnonces(pg);
  await pg.screenshot({ path: path.join(SORTIE, `${vue}-${photo ? 'photo' : 'sansphoto'}-1-avant.png`) }).catch(() => {});
  const t0 = Date.now();
  rangerEmail(base, uid, { photo });
  let apres = avant, ms = null;
  const borne = photo ? MAX_MS + 5000 : 40000;
  while (Date.now() - t0 < borne) {
    apres = await etatAnnonces(pg);
    if (photo && apres.vendues.includes('262')) { ms = Date.now() - t0; break; }
    await pg.waitForTimeout(250);
  }
  await pg.waitForTimeout(1500);
  apres = await etatAnnonces(pg);
  await pg.screenshot({ path: path.join(SORTIE, `${vue}-${photo ? 'photo' : 'sansphoto'}-2-apres.png`) }).catch(() => {});
  const err = [...new Set(J.erreurs)].filter((x) => !/Service Worker registration blocked|language detection/.test(x));
  await ctx.close();
  return { avant, apres, ms, err };
}

async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      const p = await passe(nav, ICI, vue, { photo: true });
      console.log(JSON.stringify(p));
      dit(vue, 'avant l’e-mail : aucune annonce « vendue · par e-mail », le N° 262 en ligne', p.avant.vendues.length === 0 && (p.avant.n == null || p.avant.n >= N) && p.avant.r262 && p.avant.autres >= 1, JSON.stringify(p.avant));
      dit(vue, `D1 l’e-mail arrive, app ouverte : SON annonce (N° 262) sort d’« En ligne » sans recharger (< ${MAX_MS / 1000} s)`, p.ms != null && p.ms < MAX_MS && p.apres.vendues.length === 1 && p.apres.vendues[0] === '262' && !p.apres.r262, `${p.ms != null ? (p.ms / 1000).toFixed(1) + ' s' : 'jamais'} · ${JSON.stringify(p.apres.vendues)}`);
      dit(vue, 'D2 les 49 autres restent en ligne (le compteur baisse de 1, exactement ; sans compteur — 1512, liste entière — les 49 rangées restent)', (p.avant.n != null ? p.apres.n === p.avant.n - 1 : p.apres.n == null && p.apres.autres === p.avant.autres && p.apres.autres === N - 1), `compteur ${p.avant.n} → ${p.apres.n} · autres rangées ${p.avant.autres} → ${p.apres.autres}`);
      dit(vue, 'D3 aucun rechargement de la page', p.apres.navs === p.avant.navs && p.avant.navs >= 1, `${p.avant.navs} → ${p.apres.navs}`);
      const s = await passe(nav, ICI, vue, { photo: false });
      console.log(JSON.stringify(s));
      dit(vue, 'D4 e-mail sans identité (titre seul) : rien ne sort d’« En ligne »', s.apres.vendues.length === 0 && s.apres.n === s.avant.n && s.avant.r262 && s.apres.r262 && s.apres.autres === s.avant.autres, JSON.stringify([s.avant, s.apres]));
      for (const [k, x] of [['photo', p], ['sans photo', s]]) dit(vue, `aucune erreur (${k})`, !x.err.length, x.err.slice(0, 3).join(' ¦ '));
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
}
main();
