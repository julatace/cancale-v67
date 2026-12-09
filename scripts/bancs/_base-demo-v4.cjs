// ════════════════════════════════════════════════════════════════════════════
//  LA BASE DE DÉMONSTRATION DE LA v4 (9 déc.) — ENTIÈREMENT INVENTÉE (le dépôt est public : aucun pseudo, aucun montant,
//  aucune paire réels). Elle reproduit le CONTENU des maquettes validées (scratchpad v4-maquettes 01, 06, 09, 12) pour
//  juger les captures côte à côte : on ne juge pas un écran qui dit « — » ou « Rien à retirer ».
//
//  Rien n'est écrit pour l'écran : ce sont des DONNÉES (ventes, transactions, bordereaux, colis, solde) que l'app lit et
//  calcule par ses propres règles — si un chiffre diffère de la maquette, c'est la règle qui le dit, pas la base.
//    · Aujourd'hui : 13 ventes sur les 7 derniers jours (567 €), 506 € la semaine d'avant (+12 %), 6 bordereaux prêts,
//      solde 212 € en attente / 84 € disponible, 9 conversations non lues ;
//    · Ventes : 30 à envoyer (limites lues dans les e-mails des bordereaux : une demain, les autres dans la semaine),
//      18 en route ;
//    · Achats : 12 en route, 41 arrivés, 3 à retirer (4821 et 7730 au même relais, un QR seul dans un locker) ;
//    · Argent : 1 284 € reçus ce mois (versements des ventes finalisées), cinq mois d'avant, 1 088 € reçus du 1er au 9 du
//      mois d'avant (+18 % au 9).
//  Les dates partent du dernier midi passé (comme _base-volume.cjs) : deux passages le même jour servent la même base.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const midi = new Date(); midi.setHours(12, 0, 0, 0);
if (midi.getTime() > Date.now()) midi.setDate(midi.getDate() - 1);
const NOW = midi.getTime(), J = 86400000;
const iso = (t) => new Date(t).toISOString();
const ilYa = (j, h = 0) => NOW - j * J - h * 3600000;
const frais = (ms) => new Date(Date.now() - ms).toISOString();
const UID = '3150000000';
const LOGIN = 'atelier_sneakers';

const PAIRES = [
  ['Asics Gel-1130', '42'], ['New Balance XT-6', '40'], ['New Balance 550', '37'], ['Nike Dunk Low', '40'], ['Salomon XT-4', '43'],
  ['Adidas Samba OG', '41'], ['Adidas Spezial', '39'], ['Nike Air Max 1', '44'], ['Asics Gel-Kayano 14', '42'], ['Adidas Gazelle', '38'],
  ['New Balance 2002R', '43'], ['Nike Air Max 90', '42'], ['Salomon XT-6', '41'], ['Vans Old Skool', '40'],
];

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
      dateLimite: iso(limite), ...(pdf ? { pdfB64: 'JVBERi0xLjQK' + 'x'.repeat(2000) } : {}) } });
    numeros[it] = { numero: String(num), num: String(num), accountId: UID, numberedAt: iso(quand - 20 * J), title: `${modele} taille ${taille}`, ...(achat != null ? { buyPrice: String(achat) } : {}), ...(fr != null ? { frais: fr } : {}) };
    num++;
    return t;
  };
  // ── Aujourd'hui : 13 ventes des 7 derniers jours = 567 € (par jour, de J−6 à aujourd'hui : 52 · 64 · 88 · 76 · 96 · 80 · 111) ──
  const parJour = [[52], [30, 34], [44, 44], [40, 36], [58, 38], [44, 36], [53, 58]];   // J−6 … J−0 ; 13 ventes
  let k = 0, prets = 0;
  parJour.forEach((prixDuJour, i) => {
    const d = 6 - i;
    prixDuJour.forEach((p, n) => {
      // limite lue : J+1 pour la plus récente seulement (« Avant demain · 1 »), les autres dans la semaine
      const lim = d === 0 && n === 0 ? NOW + 1 * J : NOW + (2 + ((k * 3) % 5)) * J;
      vente({ quand: ilYa(d, 2 + n), prix: p, k: k++, etat: 'envoyer', limite: lim, pdf: prets < 6 && (prets++, true) });
    });
  });
  // ── 17 autres ventes à envoyer, vendues il y a 14 à 16 jours (hors des deux semaines comparées) ──
  for (let i = 0; i < 17; i++) vente({ quand: ilYa(14 + (i % 3), i % 5), prix: 40 + (i * 7) % 35, k: k++, etat: 'envoyer', limite: NOW + (2 + (i % 5)) * J });
  // ── 18 en route, vendues il y a 17 à 19 jours ──
  for (let i = 0; i < 18; i++) vente({ quand: ilYa(17 + (i % 3), i % 4), prix: 35 + (i * 9) % 50, k: k++, etat: 'route' });
  // ── La semaine d'avant (J−7, J−8) : 9 ventes FINALISÉES = 506 €, versées depuis ──
  const jourMois = new Date(NOW).getDate();
  const avant = [62, 48, 70, 55, 44, 66, 58, 51, 52];
  avant.forEach((p, i) => vente({ quand: ilYa(7 + (i % 2), i % 5), prix: p, k: k++, etat: 'fini', versement: ilYa(Math.max(0, Math.min(6, jourMois - 2) - (i % 3))), achat: Math.round(p * 0.55), frais: 0 }));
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
    items.push({ id, title: `${modele} taille ${taille}`, brand_title: modele.split(' ')[0], size_title: taille, status: 'Très bon état', price: { amount: String(40 + (i * 7) % 80) + '.0', currency_code: 'EUR' },
      is_closed: false, is_hidden: false, is_draft: false, favourite_count: i % 6, view_count: 12 + i % 50, created_at_ts: iso(ilYa(1 + i % 90)),
      photo: { url: `https://images1.vinted.net/t/${id}/f800/p.jpeg?s=demo`, high_resolution: { timestamp: Math.floor(ilYa(1 + i % 90) / 1000) } } });
    numeros[id] = { numero: String(num), num: String(num), accountId: UID, numberedAt: iso(ilYa(1 + i % 90)), title: items[i].title, photo: items[i].photo.url };
    num++;
  }
  rows.push({ id: `harvest_${UID}_listings`, data: { capturedAt: frais(60000), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } });
  rows.push({ id: `harvest_${UID}_enligne`, data: { capturedAt: frais(60000), complet: true, n: items.length, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } });
  rows.push({ id: `harvest_${UID}_profile`, data: { capturedAt: frais(60000), payload: { user: { id: Number(UID), login: LOGIN, feedback_reputation: 1 } } } });
  // ── Le solde : 212 € en attente, 84 € disponibles ──
  rows.push({ id: `harvest_${UID}_billing`, data: { capturedAt: frais(60000), payload: { user_balance: { escrow_amount: { amount: '212.0' }, available_amount: { amount: '84.0' } } } } });
  // ── Achats : 12 en route, 41 arrivés ──
  const achats = []; let conv = 19000000000;
  for (let i = 0; i < 12; i++) achats.push({ transaction_id: tx++, conversation_id: conv++, title: `${PAIRES[(i + 3) % PAIRES.length][0]} taille ${PAIRES[(i + 3) % PAIRES.length][1]}`, price: { amount: String(30 + (i * 5) % 40) + '.0', currency_code: 'EUR' }, status: 'Colis en cours d\'acheminement', date: iso(ilYa(1 + i % 4)), photo: { url: `https://images1.vinted.net/t/${item++}/f800/a.jpeg?s=demo` } });
  for (let i = 0; i < 41; i++) achats.push({ transaction_id: tx++, conversation_id: conv++, title: `${PAIRES[(i + 5) % PAIRES.length][0]} taille ${PAIRES[(i + 5) % PAIRES.length][1]}`, price: { amount: String(28 + (i * 3) % 45) + '.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: iso(ilYa(8 + i)), photo: { url: `https://images1.vinted.net/t/${item++}/f800/a.jpeg?s=demo` } });
  rows.push({ id: `harvest_${UID}_orders_purchased`, data: { capturedAt: frais(120000), nItems: achats.length, payload: { my_orders: achats } } });
  // ── 3 à retirer : 4821 et 7730 au même relais, un QR seul dans un locker ──
  const jourDans = (j) => new Date(NOW + j * J).toISOString().slice(0, 10);
  const track = (carrier, suivi, lieu, extra) => ({ id: `email_track_${carrier}_${suivi}`, data: { type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Arrivé au point de retrait',
    subject: `Votre colis ${suivi} est disponible`, receivedAt: iso(ilYa(0, 3)), emailAt: iso(ilYa(0, 3)), arriveLe: iso(ilYa(0, 3)), lieu, consigne: false, account: '', ...extra } });
  rows.push(track('mondialrelay', '90000201', 'RELAIS TABAC DU PORT, 4 Quai Gambetta, 35260 Cancale', { code: '4821', limite: jourDans(0), artTitle: 'Nike Air Max 90 · 42' }));
  rows.push(track('mondialrelay', '90000202', 'RELAIS TABAC DU PORT, 4 Quai Gambetta, 35260 Cancale', { code: '7730', limite: jourDans(-1), artTitle: 'Adidas Samba · 41' }));
  const qrcode = require('qrcode-generator');
  const q = qrcode(0, 'M'); q.addData('VINTEDGO-DEMO-0003'); q.make(); const u = q.createDataURL(8, 16);
  rows.push(track('vintedgo', 'VG000000203', 'LOCKER GARE, Place de la Gare, 35400 Saint-Malo', { code: null, qrB64: u.split(',')[1], qrType: u.slice(5, u.indexOf(';')), limite: jourDans(-2), artTitle: 'New Balance 2002R · 43', consigne: true }));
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

module.exports = { fabriquerDemo };
