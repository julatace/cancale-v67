// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LES VENTES VUES PAR E-MAIL, DANS ANNONCES » (18 déc., Julien sur iPhone : « c'est bon dans les Ventes, mais dans
//  Annonces, dans les "vendus par e-mail", je ne vois pas cette vente, je n'y ai pas accès »).
//  Récit : docs/passation/2026-12-18-ventes-email-annonces.md. Audit de la règle : scripts/audit-ventes-email-annonces.cjs.
//  La FORME mesurée le 18 déc. (lecture seule) — valeurs INVENTÉES : l'extension ne passe plus ⇒ le dressing du compte a plus
//  de 24 h (ses annonces « à confirmer »), la liste des ventes aussi ; deux e-mails de vente sont arrivés depuis :
//    A. la photo de l'e-mail = l'image d'une annonce du dressing (N° 262) ⇒ Annonces la dit « Vendue · par e-mail » ;
//    B. la photo d'une annonce que AUCUNE lecture ne porte (publiée après le dressing) ⇒ Annonces la montre quand même, seule,
//       et un toucher ouvre SA fiche (la fiche de la vente : n° de transaction, photo).
//  Ventes montre les deux (la même liste). VUES=tel-sombre,ordi (défaut). BANC_DIST : le build ; ETIQUETTE=avant|apres.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const ETQ = process.env.ETIQUETTE || 'apres';
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'ventes-email-annonces');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel-sombre,ordi').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('ventes-email-annonces-' + ETQ);
const TITRE_A = 'Pull col rond bleu banc', TITRE_B = 'Pull laine écru banc';
const TX_A = 24999000901, TX_B = 24999000902;
const dos = (k) => `05_000df_BancVea${k}InventeAbCdEfGh`, fic = (k) => (0x7a1d4700 + k).toString(16);
const photoAnnonce = (k) => `https://images1.vinted.net/tc/${dos(k)}/${fic(k)}.jpeg?s=${'5ca53aa8'.repeat(5)}`;
const photoMail = (k) => `https://images1.vinted.net/t/${dos(k)}/150x210/${fic(k)}.jpeg?s=${'e2eda205'.repeat(5)}`;
const ID_A = 10924999901;

function poser(base) {
  const lst = base.rows.find((r) => /_listings$/.test(r.id));
  const uid = lst.id.split('_')[1];
  const sold = base.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  if (sold) sold.data.capturedAt = new Date(Date.now() - 30 * 3600000).toISOString();
  lst.data.capturedAt = new Date(Date.now() - 26 * 3600000).toISOString();               // plus de 24 h : « à confirmer »
  lst.data.payload.items.unshift({ id: ID_A, title: TITRE_A, brand_title: 'Banc', size_title: 'M', status: 'Très bon état', price: { amount: '25.0', currency_code: 'EUR' },
    is_closed: false, is_hidden: false, is_draft: false, favourite_count: 3, view_count: 40, created_at_ts: new Date(Date.now() - 5 * 86400000).toISOString(),
    photo: { url: photoAnnonce(1), high_resolution: { timestamp: Math.floor((Date.now() - 5 * 86400000) / 1000) } } });
  lst.data.nItems = lst.data.payload.items.length;
  const pub = base.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  if (pub) { pub.data.capturedAt = lst.data.capturedAt; pub.data.ids.push(ID_A); pub.data.items.push({ id: ID_A, title: TITRE_A }); pub.data.n = pub.data.ids.length; }
  base.main[0].data.vinted_annonce_numeros[ID_A] = { num: '262', numero: '262', title: TITRE_A, photo: photoAnnonce(1), photoK: `${dos(1)}/${fic(1)}`.toLowerCase(), size: 'M', price: '25.0', accountId: uid,
    numberedAt: new Date(Date.now() - 5 * 86400000).toISOString() };
  const mail = (tx, titre, prix, photo, min) => base.rows.push({ id: `email_sale_tx${tx}`, data: { type: 'vente', transaction: String(tx), uid: String(uid), receivedAt: new Date(Date.now() - min * 60000).toISOString(), designation: titre, prix, photo, pro: true } });
  mail(TX_A, TITRE_A, '25.00', photoMail(1), 50);
  mail(TX_B, TITRE_B, '31.50', photoMail(2), 30);
  return uid;
}

async function lire(nav, ICI, vue) {
  const base = B.fabriquer({});
  poser(base);
  const { ctx, pg, J } = await B.ouvrir(nav, vue, base);
  const cap = (n) => pg.screenshot({ path: path.join(SORTIE, `${ETQ}-${vue}-${n}.png`) }).catch(() => {});
  const out = { err: [] };
  await B.demarrer(pg, ICI, 'ventes');
  await pg.locator('[data-toast-numeros] .n-toast-action').click({ timeout: 1500 }).catch(() => {});
  await pg.waitForTimeout(6000);
  out.ventes = await pg.evaluate(([a, b]) => { const t = (document.querySelector('.vrm-main') || document.body).innerText; return { a: t.includes(a), b: t.includes(b) }; }, [TITRE_A, TITRE_B]).catch(() => null);
  await cap('1-ventes');
  await B.aller(pg, 'annonces', 12000);
  await pg.evaluate(() => window.scrollTo(0, 0)).catch(() => {});
  const groupe = async () => pg.evaluate(() => ({
    reliees: [...document.querySelectorAll('[data-vm-annonce]')].map((e) => e.getAttribute('data-vm-annonce-num')),
    seules: [...document.querySelectorAll('[data-vem-seule]')].map((e) => ({ tx: e.getAttribute('data-vem-seule-tx'), texte: e.innerText.replace(/\s+/g, ' ').slice(0, 160) })),
  })).catch(() => null);
  out.annonces = await groupe();
  await pg.evaluate(() => { const g = document.querySelector('[data-vm-annonces]'); if (g) { g.scrollIntoView({ block: 'start' }); window.scrollBy(0, -170); const m = document.querySelector('.vrm-main'); if (m) m.scrollBy(0, -170); } }).catch(() => {});
  await pg.waitForTimeout(400);
  await cap('2-annonces');
  // Le toucher : la vente seule ouvre SA fiche.
  const seule = pg.locator(`[data-vem-seule-tx="${TX_B}"] button`).first();
  await seule.click({ timeout: 4000 }).catch(() => {});
  await pg.waitForTimeout(4000);
  out.fiche = await pg.evaluate(() => { const f = document.querySelector('[data-fiche-paire]'); const sous = f && f.querySelector('[data-vea-fiche-sous]'); const b = f && f.querySelector('[data-vea-ouvrir-vinted]');
    return f ? { cle: f.getAttribute('data-fiche-ligne-cle') || '', ident: f.getAttribute('data-fiche-identite') || '', sous: sous ? sous.innerText : '', vinted: b ? b.getAttribute('data-vea-ouvrir-vinted') : '', texte: f.innerText.replace(/\s+/g, ' ').slice(0, 200) } : null; }).catch(() => null);
  await cap('3-fiche-vente');
  out.err = [...new Set(J.erreurs)].filter((x) => !/Service Worker registration blocked|language detection/.test(x));
  await ctx.close();
  return out;
}

async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      const p = await lire(nav, ICI, vue);
      console.log(JSON.stringify(p));
      dit(vue, 'Ventes montre les deux ventes vues par e-mail', p.ventes && p.ventes.a && p.ventes.b, JSON.stringify(p.ventes));
      dit(vue, 'Annonces : l’annonce « à confirmer » à la même image est « Vendue · par e-mail » (N° 262)', p.annonces && p.annonces.reliees.includes('262'), JSON.stringify(p.annonces));
      dit(vue, 'Annonces : la vente sans annonce lue est visible, seule', p.annonces && p.annonces.seules.some((s) => s.tx === String(TX_B) && s.texte.includes(TITRE_B)), JSON.stringify(p.annonces));
      dit(vue, 'Annonces : la vente reliée n’est pas redite seule', p.annonces && !p.annonces.seules.some((s) => s.tx === String(TX_A)), JSON.stringify(p.annonces));
      dit(vue, 'un toucher ouvre la fiche de CETTE vente', p.fiche && p.fiche.cle.includes(String(TX_B)), JSON.stringify(p.fiche));
      dit(vue, 'la fiche dit la date et le compte, et « Ouvrir sur Vinted » mène à SA transaction', p.fiche && /vendeur_1/.test(p.fiche.sous) && p.fiche.vinted === String(TX_B), JSON.stringify(p.fiche));
      dit(vue, 'la rangée seule tient sur sa ligne (« Vue par e-mail »)', p.annonces && p.annonces.seules.some((s) => s.tx === String(TX_B) && /Vue par e-mail/.test(s.texte) && !/annonce pas/.test(s.texte)), JSON.stringify(p.annonces));
      dit(vue, 'aucune erreur', !p.err.length, p.err.slice(0, 3).join(' ¦ '));
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
}
main();
