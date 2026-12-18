// ════════════════════════════════════════════════════════════════════════════
//  LA BASE DE DÉMONSTRATION DE LA v4 (9 déc.) — ENTIÈREMENT INVENTÉE (le dépôt est public : aucun pseudo, aucun montant,
//  aucune paire réels). Elle reproduit le CONTENU des maquettes validées (scratchpad v4-maquettes 01, 06, 09, 12) pour
//  juger les captures côte à côte : on ne juge pas un écran qui dit « — » ou « Rien à retirer ».
//
//  Rien n'est écrit pour l'écran : ce sont des DONNÉES (ventes, transactions, bordereaux, colis, solde) que l'app lit et
//  calcule par ses propres règles — si un chiffre diffère de la maquette, c'est la règle qui le dit, pas la base.
//    · Aujourd'hui : 13 ventes cette semaine (567 €), 506 € à la même période de la semaine d'avant (+12 %), 6 bordereaux prêts,
//      solde 212 € en attente / 84 € disponible, 9 conversations non lues ;
//    · Ventes : 30 à envoyer (limites lues dans les e-mails des bordereaux : une demain, les autres dans la semaine),
//      18 en route ;
//    · Achats : 12 en route, 41 arrivés, 3 à retirer (4821 et 7730 au même relais, un QR seul dans un locker) ;
//    · Argent : 1 284 € reçus ce mois (versements des ventes finalisées), cinq mois d'avant, 1 088 € reçus du 1er au 9 du
//      mois d'avant (+18 % au 9).
//  Les dates partent du jour du lancement (jours du calendrier).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// « Maintenant » = l'instant du lancement ; un jour J−d est le jour du CALENDRIER (une vente « d'aujourd'hui » est toujours
// aujourd'hui, avant maintenant), entre 8 h et 14 h.
const NOW = Date.now() - 60000, J = 86400000;
const iso = (t) => new Date(t).toISOString();
const ilYa = (j, h = 0) => { const d = new Date(NOW); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - j); const t = d.getTime() + (8 + h) * 3600000; return t < NOW ? t : NOW - (h + 1) * 60000; };
const frais = (ms) => new Date(Date.now() - ms).toISOString();
const UID = '3150000000';
// La limite d'envoi telle que l'e-mail du bordereau l'écrit (« 10/12/2026 18 h 00 », heure de Paris — api/_lib/limite-envoi.js).
const limiteTexte = (t) => { const p = Object.fromEntries(new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date(t)).map((x) => [x.type, x.value])); return `${p.day}/${p.month}/${p.year} 18 h 00`; };
const LOGIN = 'atelier_sneakers';

const PAIRES = [
  ['Asics Gel-1130', '42'], ['New Balance XT-6', '40'], ['New Balance 550', '37'], ['Nike Dunk Low', '40'], ['Salomon XT-4', '43'],
  ['Adidas Samba OG', '41'], ['Adidas Spezial', '39'], ['Nike Air Max 1', '44'], ['Asics Gel-Kayano 14', '42'], ['Adidas Gazelle', '38'],
  ['New Balance 2002R', '43'], ['Nike Air Max 90', '42'], ['Salomon XT-6', '41'], ['Vans Old Skool', '40'],
];

// (18 déc., coordinateur : la feuille Filtrer disait « New 47 » ET « New Balance 12 ») La MARQUE inventée d'une annonce, comme
// Vinted la donne (`brand_title`, un champ entier : « New Balance », jamais « New ») — les marques de plusieurs mots d'abord. L'app,
// elle, ne lit JAMAIS la marque dans le titre (décision de Julien, src/articles/facettes.js) : c'est la base du banc qui la coupait.
const MARQUES_MOTS = ['New Balance', 'Onitsuka Tiger', 'Comme des Garçons', 'Maison Margiela', 'Stone Island', 'The North Face', 'Ralph Lauren', 'Air Jordan', 'Nike SB'];
function marqueDuModele(modele) {
  const t = String(modele || '').trim(); const bas = t.toLocaleLowerCase('fr');
  const m = MARQUES_MOTS.find((x) => bas === x.toLocaleLowerCase('fr') || bas.startsWith(x.toLocaleLowerCase('fr') + ' '));
  return m || t.split(/\s+/)[0] || '';
}

function fabriquerDemo() {
  const rows = [], numeros = {};
  let tx = 23000000000, item = 7100000000, num = 1;
  const sold = [];
  // Une vente : la ligne de la liste des ventes, SA transaction, et (à envoyer) l'e-mail du bordereau avec SA limite.
  const vente = ({ quand, prix, k, etat, versement = null, limite = null, pdf = false, achat = null, frais: fr = null }) => {
    const t = tx++, it = item++;
    const [modele, taille] = PAIRES[k % PAIRES.length];
    const st = etat === 'envoyer' ? 'Le paiement a été validé' : etat === 'route' ? 'Colis en cours d\'acheminement' : 'Commande finalisée';
    sold.push({ transaction_id: t, title: `${modele} taille ${taille}`, price: { amount: prix.toFixed(1), currency_code: 'EUR' }, status: st, date: iso(quand), item_id: it,
      transaction_user_status: etat === 'envoyer' ? 'needs_action' : etat === 'route' ? 'waiting' : 'completed', photo: { url: `https://images1.vinted.net/t/${it}/f800/v.jpeg?s=demo` } });
    rows.push({ id: `harvest_${UID}_txn_${t}`, data: { capturedAt: iso(versement || quand), payload: { transaction: { id: t, item_id: it, status: etat === 'fini' ? 450 : 300, status_title: st,
      status_updated_at: iso(versement || quand), shipment: { status_title: etat === 'route' ? 'En cours d\'acheminement' : etat === 'fini' ? 'Livré' : '' }, item: { id: it, title: `${modele} taille ${taille}` } } } } });
    if (limite != null) rows.push({ id: `email_bord_${t}`, data: { filename: `bordereau-${t}.pdf`, transaction: String(t), receivedAt: iso(quand + 3600000), suivi: 'XW' + t, modele, numero: String(num),
      dateLimite: limiteTexte(limite), transporteurPdf: ['Mondial Relay', 'Chronopost', 'Relais Colis', 'Vinted Go'][t % 4],   /* (13 déc.) le transporteur de l'étiquette, inventé */
      ...(pdf ? { pdfB64: 'JVBERi0xLjQK' + 'x'.repeat(2000) } : {}) } });
    numeros[it] = { numero: String(num), num: String(num), accountId: UID, numberedAt: iso(quand - 20 * J), title: `${modele} taille ${taille}`, ...(achat != null ? { buyPrice: String(achat) } : {}), ...(fr != null ? { frais: fr } : {}) };
    num++;
    return t;
  };
  // ── Aujourd'hui : « cette semaine » = depuis lundi (w jours) : 13 ventes = 567 € réparties de lundi à aujourd'hui ; 17 autres à
  //    envoyer plus tôt dans les 7 jours (la courbe), hors de la semaine en cours ET de la même période de la semaine d'avant. ──
  const w = (new Date(NOW).getDay() + 6) % 7;                 // jours depuis lundi (0 le lundi)
  const PRIX13 = [53, 58, 44, 36, 40, 36, 44, 44, 30, 34, 52, 38, 58];   // 567 €
  let k = 0, prets = 0;
  PRIX13.forEach((p, i) => {
    const d = i % (w + 1);
    // le bordereau reçu (l'e-mail, sa limite LUE) : les 6 plus récentes ; la toute première a sa limite demain (« Avant demain · 1 »)
    const bord = prets < 6 && d === 0 || (prets < 6 && i >= 13 - (6 - prets));
    const lim = bord ? (prets === 0 ? NOW + 1 * J : NOW + (2 + prets) * J) : null;
    vente({ quand: ilYa(d, 1 + (i % 6)), prix: p, k: k++, etat: 'envoyer', limite: lim, pdf: bord });
    if (bord) prets++;
  });
  // les 17 autres : les jours d'avant lundi encore dans les 7 derniers jours, de moins en moins loin (la courbe monte vers aujourd'hui) ;
  // un lundi ou un mardi, il y a 3 à 6 jours.
  const tot = [];
  for (let d = Math.max(w + 1, 3); d <= 6; d++) tot.push(d);
  const parJ = { 6: 3, 5: 4, 4: 5, 3: 5 };
  let i17 = 0;
  for (const d of tot.sort((x, y) => x - y)) for (let n = 0; n < (parJ[d] || 4) && i17 < 17; n++, i17++) vente({ quand: ilYa(d, 1 + n), prix: 18 + ((i17 * 5) % 14), k: k++, etat: 'envoyer' });
  while (i17 < 17) { vente({ quand: ilYa(3, 1 + (i17 % 6)), prix: 20, k: k++, etat: 'envoyer' }); i17++; }
  // ── 18 en route, vendues il y a 17 à 19 jours ──
  for (let i = 0; i < 18; i++) vente({ quand: ilYa(17 + (i % 3), i % 4), prix: 35 + (i * 9) % 50, k: k++, etat: 'route' });
  // ── La semaine d'avant (J−7, J−8) : 9 ventes FINALISÉES = 506 €, versées depuis ──
  const jourMois = new Date(NOW).getDate();
  const avant = [62, 48, 70, 55, 44, 66, 58, 51, 52];
  // la MÊME période de la semaine d'avant (de lundi au même jour) : 506 €
  avant.forEach((p, i) => vente({ quand: ilYa(7 + (i % (w + 1)), 1 + (i % 5)), prix: p, k: k++, etat: 'fini', versement: ilYa(Math.max(0, Math.min(6, jourMois - 2) - (i % 3))), achat: Math.round(p * 0.55), frais: 0 }));
  // ── Le reste du reçu du mois : 778 € versés ce mois-ci (1 284 € en tout), ventes d'il y a 20 à 30 jours ──
  const reste = [92, 88, 104, 76, 98, 110, 84, 126];
  reste.forEach((p, i) => vente({ quand: ilYa(20 + i, 3), prix: p, k: k++, etat: 'fini', versement: ilYa(Math.max(0, (jourMois - 1) - (i % Math.max(1, jourMois)))), achat: Math.round(p * 0.55), frais: 0 }));
  // ── Les cinq mois d'avant (versements) : juil. 745 · août 950 · sept. 850 · oct. 1 195 · nov. 1 150 (dont 1 088 du 1er au 9) ──
  const m0 = new Date(NOW);
  const moisAvant = (n, jour) => new Date(m0.getFullYear(), m0.getMonth() - n, jour, 12).getTime();
  const MOIS = { 5: [745], 4: [950], 3: [850], 2: [1195], 1: [1088, 62] };
  for (const [n, sommes] of Object.entries(MOIS)) {
    sommes.forEach((total, s) => {
      const jourV = Number(n) === 1 ? (s === 0 ? 5 : 20) : 15;
      const parts = [0.22, 0.18, 0.2, 0.25, 0.15].map((x) => Math.round(total * x * 100) / 100);
      parts[parts.length - 1] = Math.round((total - parts.slice(0, -1).reduce((a, b) => a + b, 0)) * 100) / 100;
      parts.forEach((p, i) => { const v = moisAvant(Number(n), Math.min(jourV + (i % 3) - 1, 9 + (s ? 20 : 0)) ); vente({ quand: v - (8 + i) * J, prix: p, k: k++, etat: 'fini', versement: v, achat: Math.round(p * 0.55), frais: 0 }); });
    });
  }
  rows.push({ id: `harvest_${UID}_orders_sold`, data: { capturedAt: frais(120000), nItems: sold.length, payload: { my_orders: sold } } });
  // ── Le dressing : 214 annonces en ligne ──
  const items = [];
  for (let i = 0; i < 214; i++) {
    const id = item++; const [modele, taille] = PAIRES[i % PAIRES.length];
    items.push({ id, title: `${modele} taille ${taille}`, brand_title: marqueDuModele(modele), size_title: taille, status: 'Très bon état', price: { amount: String(40 + (i * 7) % 80) + '.0', currency_code: 'EUR' },
      is_closed: false, is_hidden: false, is_draft: false, favourite_count: i % 6, view_count: 12 + i % 50, created_at_ts: iso(ilYa(1 + i % 90)),
      photo: { url: `https://images1.vinted.net/t/${id}/f800/p.jpeg?s=demo`, high_resolution: { timestamp: Math.floor(ilYa(1 + i % 90) / 1000) } } });
    numeros[id] = { numero: String(num), num: String(num), accountId: UID, numberedAt: iso(ilYa(1 + i % 90)), title: items[i].title, photo: items[i].photo.url };
    num++;
  }
  rows.push({ id: `harvest_${UID}_listings`, data: { capturedAt: frais(60000), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } });
  rows.push({ id: `harvest_${UID}_enligne`, data: { capturedAt: frais(60000), complet: true, n: items.length, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } });
  rows.push({ id: `harvest_${UID}_profile`, data: { capturedAt: frais(60000), payload: { user: { id: Number(UID), login: LOGIN, feedback_reputation: 1, photo: { url: 'https://images1.vinted.net/t/demo_profil/f800/p.jpeg?s=demo', thumbnails: [{ type: 'thumb100', url: 'https://images1.vinted.net/t/demo_profil/100x100/p.jpeg?s=demo' }] } } } } });
  // ── Le solde : 212 € en attente, 84 € disponibles ──
  rows.push({ id: `harvest_${UID}_billing`, data: { capturedAt: frais(60000), payload: { main: { amount: '84.0', currency_code: 'EUR' }, escrow: { amount: '212.0', currency_code: 'EUR' } } } });
  // ── Achats : 12 en route, 41 arrivés ──
  const achats = []; let conv = 19000000000;
  for (let i = 0; i < 12; i++) achats.push({ transaction_id: tx++, conversation_id: conv++, title: `${PAIRES[(i + 3) % PAIRES.length][0]} taille ${PAIRES[(i + 3) % PAIRES.length][1]}`, price: { amount: String(30 + (i * 5) % 40) + '.0', currency_code: 'EUR' }, status: 'Colis en cours d\'acheminement', date: iso(ilYa(1 + i % 4)), photo: { url: `https://images1.vinted.net/t/${item++}/f800/a.jpeg?s=demo` } });
  for (let i = 0; i < 41; i++) achats.push({ transaction_id: tx++, conversation_id: conv++, title: `${PAIRES[(i + 5) % PAIRES.length][0]} taille ${PAIRES[(i + 5) % PAIRES.length][1]}`, price: { amount: String(28 + (i * 3) % 45) + '.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: iso(ilYa(1 + (i % 6))), photo: { url: `https://images1.vinted.net/t/${item++}/f800/a.jpeg?s=demo` } });
  rows.push({ id: `harvest_${UID}_orders_purchased`, data: { capturedAt: frais(120000), nItems: achats.length, payload: { my_orders: achats } } });
  // (13 déc., achats-transport) Le suivi relevé par l'extension pour les achats en route (`harvest_{uid}_suivi_{tx}`, scalaires) : le
  // transporteur et le point relais d'ARRIVÉE (deux sur trois), des commerces INVENTÉS — la ligne du transport de chaque achat.
  const ARRIVEES = [['Mondial Relay', 'Tabac du Port', 'Cancale', '35260'], ['Chronopost', 'Épicerie des Halles', 'Saint-Malo', '35400'], ['Vinted Go', 'Casier Gare', 'Saint-Malo', '35400'], ['Relais Colis', 'Presse du Centre', 'Dinard', '35800']];
  achats.slice(0, 12).forEach((a, i) => { const [transporteur, nom, ville, cp] = ARRIVEES[i % ARRIVEES.length];
    rows.push({ id: `harvest_${UID}_suivi_${a.transaction_id}`, data: { tx: String(a.transaction_id), suivi: 'DM' + a.transaction_id, transporteur, capturedAt: frais(300000), etapes: [{ t: 'Colis pris en charge', at: iso(ilYa(1)) }], dernier: { t: 'Colis pris en charge', at: iso(ilYa(1)) },
      ...(i % 3 === 2 ? {} : { relaisNom: nom, relaisVille: ville, relaisCp: cp, relaisRue: '' }) } }); });
  // ── 3 à retirer : 4821 et 7730 au même relais, un QR seul dans un locker ──
  const jourDans = (j) => new Date(NOW + j * J).toISOString().slice(0, 10);
  const track = (carrier, suivi, lieu, extra) => ({ id: `email_track_${carrier}_${suivi}`, data: { type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Arrivé au point de retrait',
    subject: `Votre colis ${suivi} est disponible`, receivedAt: iso(ilYa(0, 3)), emailAt: iso(ilYa(0, 3)), arriveLe: iso(ilYa(0, 3)), lieu, consigne: false, account: '', ...extra } });
  rows.push(track('mondialrelay', '90000201', 'RELAIS TABAC DU PORT, 4 Quai Gambetta, 35260 Cancale', { code: '4821', limite: jourDans(5), artTitle: 'Nike Air Max 90 · 42' }));
  rows.push(track('mondialrelay', '90000202', 'RELAIS TABAC DU PORT, 4 Quai Gambetta, 35260 Cancale', { code: '7730', limite: jourDans(4), artTitle: 'Adidas Samba · 41' }));
  const qrcode = require('qrcode-generator');
  const q = qrcode(0, 'M'); q.addData('VINTEDGO-DEMO-0003'); q.make(); const u = q.createDataURL(8, 16);
  rows.push(track('vintedgo', 'VG000000203', 'LOCKER GARE, Place de la Gare, 35400 Saint-Malo', { code: null, qrB64: u.split(',')[1], qrType: u.slice(5, u.indexOf(';')), limite: jourDans(3), artTitle: 'New Balance 2002R · 43', consigne: true }));
  // ── 9 conversations non lues ──
  const convs = [];
  for (let i = 0; i < 14; i++) convs.push({ id: conv + i, unread: i < 9, updated_at: iso(ilYa(0, i)), opposite_user: { id: 9100 + i, login: 'acheteur_demo_' + i }, item_count: 1, description: 'Bonjour, elle est toujours disponible ?' });
  rows.push({ id: `harvest_${UID}_inbox`, data: { capturedAt: frais(60000), payload: { conversations: convs, pagination: { current_page: 1, total_pages: 1 } } } });
  // ── L'extension vue à l'instant ──
  rows.push({ id: 'ext_appareil_0123456789abcdef', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.375.0', code: '5.375.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: { [UID]: Date.now() - 120000 } } } });
  const at = '2026-11-01T10:00:00.000Z';
  const main = [{ id: 'main', data: { vinted_annonce_numeros: numeros, vinted_used_numeros: Object.values(numeros).map((x) => Number(x.numero)), vinted_accounts_hidden: [], vinted_prenom: '',
    vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 },
    vrm_plateformes_affichees: { sites: ['vinted'], at }, vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' } } }];
  const accounts = [{ id: 1000, vinted_user_id: UID, login: LOGIN, domain: 'www.vinted.fr', updated_at: frais(3600000), created_at: iso(ilYa(400)), anon_id: 'x', owner: null }];
  return { accounts, rows, main };
}

module.exports = { fabriquerDemo, marqueDuModele };
