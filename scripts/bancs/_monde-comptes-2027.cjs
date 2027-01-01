// Un monde INVENTÉ à trois comptes (1er janv. 2027) : un compte normal, un compte Pro Vinted, et (au choix) un compte dont les ventes ne se
// lisent pas. Les totaux exacts sont calculés ICI, à la main, sans une ligne de l'app : en centimes, jours et mois de Paris.
'use strict';
const { deVentes, UID } = require('./_monde-argent-v20.cjs');
const PRO = '3150000001', MUET = '3150000002', T = Date.parse;
const c = (x) => Math.round(x * 100);
const jourParis = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
// Chaque montant est différent : une vente comptée deux fois, oubliée ou au mauvais mois change le total d'une somme reconnaissable.
const VENTES = [
  { qui: UID, prix: 41.10, vendu: T('2026-10-03T10:00:00Z'), verse: T('2026-10-12T10:00:00Z'), achat: 15 },
  { qui: PRO, prix: 52.35, vendu: T('2026-11-05T10:00:00Z'), verse: T('2026-11-14T10:00:00Z'), achat: 20.5 },
  { qui: UID, prix: 63.20, vendu: T('2026-12-05T10:00:00Z'), verse: T('2026-12-14T10:00:00Z'), achat: 30 },
  { qui: PRO, prix: 74.45, vendu: T('2026-12-10T10:00:00Z'), verse: T('2026-12-31T22:30:00Z'), achat: 31 },   // versée le 31 déc. 23 h 30 à Paris
  { qui: UID, prix: 85.60, vendu: T('2026-12-20T10:00:00Z'), verse: T('2026-12-31T23:05:00Z'), achat: 42 },   // versée le 1er janv. 0 h 05 à Paris
  { qui: PRO, prix: 96.75, vendu: T('2026-12-22T10:00:00Z'), verse: T('2026-12-31T23:06:00Z'), achat: 43 },   // idem, compte Pro
  { qui: UID, prix: 17.85, vendu: T('2026-12-31T22:40:00Z'), verse: null, achat: 5 },                          // vendue le 31 déc. 23 h 40
  { qui: UID, prix: 28.95, vendu: T('2026-12-31T23:02:00Z'), verse: null, achat: 6 },                          // vendue le 1er janv. 0 h 02
  { qui: PRO, prix: 39.05, vendu: T('2026-12-31T23:03:00Z'), verse: null, achat: 7 },
  { qui: UID, prix: 110.15, vendu: T('2027-01-04T10:00:00Z'), verse: T('2027-01-11T10:00:00Z'), achat: 50 },
  { qui: UID, prix: 21.25, vendu: T('2027-01-31T22:50:00Z'), verse: null, achat: 8 },                          // vendue le 31 janv. 23 h 50
];
function monde({ muet = false, sansType = false, jumelles = false, maintenant = Date.now() } = {}) {
  const V = VENTES.filter((v) => v.vendu <= maintenant).map((v) => ({ ...v, frais: 0, verse: v.verse != null && v.verse <= maintenant ? v.verse : null }));
  const b = deVentes(V, { main: { vinted_urssaf_freq: 'mensuel', vinted_regime: 'micro', vinted_urssaf_taux: 12.3, vinted_urssaf_taux_at: '2026-12-01T10:00:00.000Z' } });
  const D = b.main[0].data, frais = new Date(maintenant - 120000).toISOString();
  // Les ventes du compte Pro quittent le premier compte : mêmes lignes, autre propriétaire.
  const sold = b.rows.find((r) => r.id === `harvest_${UID}_orders_sold`), tous = sold.data.payload.my_orders;
  const auPro = new Set(V.map((v, i) => (v.qui === PRO ? 24000000000 + i : 0)).filter(Boolean));
  for (const r of b.rows) { const m = /_txn_(\d+)$/.exec(r.id); if (m && auPro.has(Number(m[1]))) r.id = r.id.replace(UID, PRO); }
  for (const v of Object.values(D.vinted_annonce_numeros)) { const i = Number(v.numero) - 1; if (V[i] && V[i].qui === PRO) v.accountId = PRO; }
  const liste = (uid, l) => ({ id: `harvest_${uid}_orders_sold`, data: { capturedAt: frais, nItems: l.length, payload: { my_orders: l } } });
  const garde = tous.filter((o) => !auPro.has(o.transaction_id)); sold.data.payload.my_orders = garde; sold.data.nItems = garde.length;
  b.rows.push(liste(PRO, tous.filter((o) => auPro.has(o.transaction_id))), { id: `harvest_${PRO}_orders_purchased`, data: { capturedAt: frais, nItems: 0, payload: { my_orders: [] } } });
  const modele = b.rows.find((r) => r.id === `harvest_${UID}_profile`), profil = (uid, login, pro) => { const p = JSON.parse(JSON.stringify(modele)); p.id = `harvest_${uid}_profile`; p.data.uid = uid;
    Object.assign(p.data.payload.user, { id: Number(uid), login, business: pro, business_account: pro ? { id: 9 } : null, business_account_id: pro ? 9 : null }); return p; };
  const login = modele.data.payload.user.login; b.rows = b.rows.filter((r) => r !== modele);
  b.rows.push(profil(UID, login, false), profil(PRO, 'atelier_pro', true));
  // Le stock : le compte Pro a deux articles en ligne, inventés (40 € et 62,50 €), à côté de ceux du premier compte.
  const lst = b.rows.find((r) => r.id === `harvest_${UID}_listings`).data.payload.items, duPro = [40, 62.5].map((px, i) => ({ ...JSON.parse(JSON.stringify(lst[i])), id: 7990000000 + i, title: `Article du compte Pro ${i + 1}`, photo: { url: `https://images1.vinted.net/t/${7990000000 + i}/f800/p.jpeg?s=demo`, high_resolution: { timestamp: 1799654400 - i } }, price: { amount: String(px), currency_code: 'EUR' } }));   // chacun SA photo : la même photo = le même article
  b.rows.push({ id: `harvest_${PRO}_listings`, data: { capturedAt: frais, nItems: 2, payload: { items: duPro, pagination: { total_entries: 2 } } } }, { id: `harvest_${PRO}_enligne`, data: { capturedAt: frais, complet: true, n: 2, ids: duPro.map((x) => x.id), items: duPro } });
  b.accounts.push({ ...b.accounts[0], id: 1001, vinted_user_id: PRO, login: 'atelier_pro' });
  if (muet) { b.accounts.push({ ...b.accounts[0], id: 1002, vinted_user_id: MUET, login: 'compte_muet' }); b.rows.push(profil(MUET, 'compte_muet', false)); }
  D.vrm_comptes_pro = { vus: { [PRO]: { at: '2026-06-01T10:00:00.000Z' } } };
  if (sansType) { b.rows = b.rows.filter((r) => !/_profile$/.test(r.id)); delete D.vrm_comptes_pro; }   // VRM n'a jamais lu si ces comptes sont Pro
  // (1er janv. 2027) LE MÊME FICHIER PHOTO, en ligne deux fois : A sous le même N° (deux comptes), B sous deux N°, C sans N°, et E où IL a dit
  // « Ce n'est pas un doublon ». A, B, C comptent UN article chacun ; E en compte deux. 4 annonces du compte Pro, jumelles de 4 déjà là.
  if (jumelles) {
    const F = D.vinted_annonce_numeros, fiche = (x, n, uid) => { F[String(x.id)] = { numero: n, num: n, accountId: uid, numberedAt: '2026-12-30T10:00:00.000Z', title: x.title, photo: x.photo.url }; };
    const paires = lst.slice(0, 4).map((x, i) => ({ x, y: { ...JSON.parse(JSON.stringify(x)), id: 7990000100 + i } }));
    const N = [['501', '501'], ['502', '503'], null, ['504', '505']];
    paires.forEach(({ x, y }, i) => { if (N[i]) { fiche(x, N[i][0], UID); fiche(y, N[i][1], PRO); } });
    D.vrm_photo_double_non = { [[String(paires[3].x.id), String(paires[3].y.id)].sort().join(',')]: '2026-12-30T10:00:00.000Z' };
    const neuves = paires.map((p) => p.y); duPro.push(...neuves);
    for (const r of b.rows) { if (r.id === `harvest_${PRO}_listings`) { r.data.nItems = duPro.length; r.data.payload.pagination.total_entries = duPro.length; } if (r.id === `harvest_${PRO}_enligne`) { r.data.n = duPro.length; r.data.ids = duPro.map((x) => x.id); } }
  }
  const enLigne = [...lst, ...duPro.slice(0, 2), ...(jumelles ? [duPro[5]] : [])];   // les ARTICLES : une jumelle n'en est pas un de plus
  const s = (f) => V.reduce((t, v) => t + (f(v) ? c(v.prix) : 0), 0), mv = (v, k) => jourParis(v.vendu).startsWith(k), mr = (v, k) => v.verse != null && jourParis(v.verse).startsWith(k);
  const vrai = {
    nEnLigne: enLigne.length, nAnnonces: lst.length + duPro.length, valeurEnLigne: enLigne.reduce((t, x) => t + c(Number(x.price.amount)), 0),
    vendu: (k) => s((v) => mv(v, k)), nVendu: (k) => V.filter((v) => mv(v, k)).length,
    recu: (k) => s((v) => mr(v, k)), nRecu: (k) => V.filter((v) => mr(v, k)).length,
    marge: (k) => V.filter((v) => mr(v, k)).reduce((t, v) => t + c(v.prix) - c(v.achat), 0),
    // 2026 : tous les comptes se déclarent ; dès 2027, seulement ceux qui ne sont pas Pro sur Vinted (décision de Julien).
    declarer: (k) => s((v) => mr(v, k) && (k < '2027' || v.qui !== PRO)), parVinted: (k) => (k < '2027' ? 0 : s((v) => mr(v, k) && v.qui === PRO)),
  };
  return { b, V, vrai, login };
}
module.exports = { monde, jourParis, UID, PRO, MUET };
