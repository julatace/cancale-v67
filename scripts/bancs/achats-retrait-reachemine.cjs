// ═════════════════════════════════════════════════════════════════════════════
//  BANC « UN COLIS RÉACHEMINÉ = UNE CARTE » (20 déc. — Julien : « j'ai 3 × 1 case pour le même colis, et ça ne met pas le bon
//  endroit ni le bon code de retrait »). Achats → À retirer.
//  Le cas, à la FORME des lignes rangées (base INVENTÉE : dépôt public — aucun titre, n°, code, nom ni adresse réels) :
//    · l'achat Vinted au point relais (`my_orders`, statut « déposé en point relais ») ;
//    · le message Vinted de SA conversation (`panel_colis_relais[tx]`) : une CONSIGNE Pickup (casier), SANS code ;
//    · le suivi Vinted de SA commande (`harvest_{uid}_suivi_{tx}`) : n° XW…TS, « Shop2Shop by Chronopost », « Disponible pour retrait » ;
//    · l'e-mail Chronopost du LENDEMAIN (`email_track_chronopost_{n°}`, le MÊME n°) : le colis est RÉACHEMINÉ à l'agence Chronopost,
//      QR à présenter « à l'accueil de l'agence », sans code.
//  Exigé (jugé sur les data-* rendus) :
//    R1 UNE carte pour ce colis dans tout l'onglet (comptés, à vérifier, « au point d'après Vinted ») ;
//    R2 son point est l'AGENCE (le lieu le plus frais, par la date de la preuve), jamais la consigne ;
//    R3 la carte DIT le réacheminement (« Réacheminé : était à <consigne> ») ;
//    R4 le comptoir ne dit ni « comptoir » d'un casier ni « casier » d'une agence : « à l'accueil » pour l'agence ;
//    R5 le QR montré est celui de l'e-mail Chronopost (le seul de ce n°) ;
//    R6 Terminés : la ligne d'un LOT ne dit jamais « 0 € récupérés · 0/0 » : « 4 articles à relier » (le lot se touche : ses cases) ;
//    R7 Terminés : jamais « Transporteur inconnu » ; un achat dont Vinted nomme le transporteur sur SON trajet (`transporteursVinted`)
//       le montre ; un achat dont seul le point est lu montre le point seul ; le prix pas lu s'écrit « — » (une disposition) ;
//    R8 un achat au point sans conversation ni e-mail : le point LU sur l'expédition de SA commande (`relaisNom`, `relaisSorte`
//       « consigne » — la forme du détail de commande Vinted relu par l'extension) nomme sa carte, jamais « Point relais inconnu » ;
//    R9 un achat au point dont seul le TRANSPORTEUR de SON n° nomme le point (« Tabac du Banc », disponible) : la carte prend ce nom ;
//    R10 (390) les rangées Chronopost se dessinent pareil : celles dont seul le détail de SA commande nomme Chronopost ont son logo ;
//    R11 le titre d'une rangée est le même au téléphone et à l'ordinateur (« Modèle · taille »).
//  LE CAS DE JULIEN REJOUÉ (J1–J7 et K1–K7, 20 déc. soir — « 3 cartes pour UN colis ») : deux achats, MÊME forme que le sien,
//  données inventées — UN n° de suivi (XW00000090xTS, inventé), UN réacheminement (consigne → agence), TROIS e-mails :
//    · « Commande mise à jour » de Vinted (sa conversation, la consigne, sans n°) ;
//    · l'e-mail de Vinted du n° (le lien de SA commande ⇒ `transaction`), la consigne, le QR de la consigne (J) ou le QR ET le
//      code de la consigne (K) — le code de la consigne est aussi dans la conversation ;
//    · l'e-mail Chronopost du LENDEMAIN, même n° : l'agence, SON QR (un autre que celui du 1er achat), sans code ;
//    et l'extension n'a PAS relevé le n° sur la commande (`harvest_…_suivi_{tx}` sans n°, le point lu = la consigne).
//  Exigé : J1 UNE carte · J2 l'agence · J3 « Réacheminé · était à <consigne> » · J4 geste de l'agence (jamais casier/comptoir)
//    · J5 le QR EXACT du dernier e-mail · J6 le code de la consigne n'est montré nulle part · J7 la carte porte SA commande.
//  390 tactile sombre + 1512 sombre. SHOTS=<dossier> : captures (regarde-les). BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MS = Date.now();
const iso = (t) => new Date(t).toISOString();
const H = 3600e3;
const UID = '111';
const TX = '9811001', CONV = 'c-banc-reach', N = 'XW000000901TS';
const TITRE = 'Veste banc croisée camel – Taille 38';
const CONSIGNE = 'Consigne Pickup Épicerie Banc, LIEU-DIT EXEMPLE, 35999 VILLEBANC';
const AGENCE = 'Agence Chronopost de Testville, Parc d’activité Exemple, 1 rue de l’Essai, 35998 BOURG-ESSAI';
const DEPOSE = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const FINAL = 'Commande finalisée';
// Un vrai PNG 1×1 en data: (la forme `qrB64` + `qrType`).
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
// LE CAS DE JULIEN, deux fois (J* puis K*) : un achat, un n°, un réacheminement consigne → agence, trois e-mails. J : l'e-mail de
// la consigne porte le QR de la consigne ; K : il porte le CODE de la consigne (le pire : avant, la carte restait à la consigne avec
// ce code). Chaque cas a SES images de QR (« le QR exact du dernier e-mail »). Tout est inventé (titres, n°, codes, lieux).
const JULIEN = [
  { k: 'J', tx: '9811007', conv: 'c-banc-julien', n: 'XW000000907TS', titre: 'Baskets banc blanches – Taille 42', mot: /Baskets banc/,
    consigne: 'Consigne Pickup Station Marché du Banc, ZONE EXEMPLE, 35994 SAINT-BANC', consNom: 'Consigne Pickup Station Marché du Banc', consCp: '35994', consVille: 'SAINT-BANC', ancien: /Marché du Banc/,
    agence: 'Agence Chronopost de Banc-Ouest, Zone de l’Essai, 2 rue du Banc, 35993 BANC-LES-ESSAIS', agenceNom: /Agence Chronopost de Banc-Ouest/,
    codeConv: '552211', codeMail: null, qrNeuf: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGM4kWIEAANWAV/oF4RSAAAAAElFTkSuQmCC',
    qrVieux: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPgEpEDAABoAD1UCKP3AAAAAElFTkSuQmCC' },
  { k: 'K', tx: '9811008', conv: 'c-banc-julien-k', n: 'XW000000908TS', titre: 'Mocassins banc bruns – Taille 41', mot: /Mocassins banc/,
    consigne: 'Consigne Pickup Station Primeur du Banc, ZONE TEST, 35992 BANC-SUR-ESSAI', consNom: 'Consigne Pickup Station Primeur du Banc', consCp: '35992', consVille: 'BANC-SUR-ESSAI', ancien: /Primeur du Banc/,
    agence: 'Agence Chronopost de Banc-Est, Rue de l’Exemple, 35991 BANC-LA-FORET', agenceNom: /Agence Chronopost de Banc-Est/,
    codeConv: '663322', codeMail: '663322', qrNeuf: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPQWBAFAAIWASMtLj6oAAAAAElFTkSuQmCC',
    qrVieux: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGOI0lgAAAICASMaWeXVAAAAAElFTkSuQmCC' },
];
const EN_ROUTE = [
  { tx: '9811011', titre: 'Derbies banc noires', transporteur: 'Mondial Relay', relaisNom: 'Fleuriste du Banc', relaisSorte: 'relais', cp: '35990', ville: 'BANC-FLEURI', livraison: 'point', attendu: { tr: /mondial/i, point: /Fleuriste du Banc/, sorte: 'relais' } },
  { tx: '9811012', titre: 'Bottines banc grises', transporteur: 'Shop2Shop by Chronopost', relaisNom: 'Consigne Pickup Station Gare du Banc', relaisSorte: 'consigne', cp: '35989', ville: 'GARE-BANC', livraison: 'point', attendu: { tr: /chronopost|shop2shop/i, point: /Gare du Banc/, sorte: 'consigne' } },
  { tx: '9811013', titre: 'Sandales banc beiges', transporteur: 'Colissimo', relaisNom: null, relaisSorte: null, cp: null, ville: null, livraison: 'domicile', attendu: { tr: /colissimo/i, point: null, sorte: 'domicile' } },
  { tx: '9811014', titre: 'Chaussons banc rouges', sansDetail: true, attendu: { tr: null, point: null, sorte: 'pas-lu' } },
];
const codeRe = (c) => new RegExp(String(c).slice(0, 3) + '\\s?' + String(c).slice(3));
const dispoVinted = MS - 24 * H;     // « Disponible pour retrait » chez Vinted (à la consigne)
const mailChrono = MS - 6 * H;       // l'e-mail Chronopost (réacheminé à l'agence), plus récent

function base() {
  const accounts = [{ id: 1, vinted_user_id: UID, login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS - H), created_at: iso(MS - 900 * H) }];
  const cap = iso(MS - H);
  const achats = [
    { transaction_id: Number(TX), conversation_id: CONV, title: TITRE, price: { amount: '28.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 5 * 24 * H), photo: null },
    // Un LOT acheté (un achat, plusieurs articles dans le titre), finalisé, rien relié : Terminés.
    { transaction_id: 9811002, conversation_id: 'c-banc-lot', title: 'Lot de 4 paires banc', price: { amount: '60.0', currency_code: 'EUR' }, status: FINAL, date: iso(MS - 30 * 24 * H), photo: null, is_bundle: true, items_count: 4 },
    // Deux achats finis : l'un dont Vinted nomme le transporteur sur son trajet (code « MONDIAL_RELAY »), l'autre dont seul le point est lu.
    { transaction_id: 9811004, conversation_id: 'c-banc-mr', title: 'Sweat banc bleu – Taille M', price: { amount: '15.0', currency_code: 'EUR' }, status: FINAL, date: iso(MS - 20 * 24 * H), photo: null },
    { transaction_id: 9811005, conversation_id: 'c-banc-pt', title: 'Bonnet banc gris', price: null, status: FINAL, date: iso(MS - 21 * 24 * H), photo: null },
    // Au point, ni conversation ni e-mail : le point vient de l'expédition de SA commande (détail de commande Vinted).
    { transaction_id: 9811006, conversation_id: 'c-banc-tb', title: 'Gants banc noirs', price: { amount: '7.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 4 * 24 * H), photo: null },
    // EN ROUTE (20 déc. soir, Julien : « c'est marqué en route, mais il y a pas le transporteur, ni l'endroit où il va arriver ») :
    // le DÉTAIL de SA commande Vinted (relu par l'extension, `harvest_{uid}_suivi_{tx}`) nomme le transporteur et le point (son type) ;
    // le 4e n'a pas encore de détail lu.
    ...EN_ROUTE.map((c) => ({ transaction_id: Number(c.tx), conversation_id: 'c-' + c.tx, title: c.titre, price: { amount: '30.0', currency_code: 'EUR' }, status: 'Commande expédiée et en cours d’acheminement !', transaction_user_status: 'waiting', date: iso(MS - 2 * 24 * H), photo: null })),
    // FANTÔMES (20 déc. soir, Julien : « Locker Intermarché · QR code pas reçu », « parti depuis au moins 3 mois », « je veux jamais
    // que ça existe ») : la liste Vinted (vieille) les dit encore « déposés en point relais » ; sa conversation nomme un point, mais
    // AUCUN n° de suivi, AUCUN code, AUCUN QR — un lieu sans colis.
    { transaction_id: 9811021, conversation_id: 'c-banc-fantome-1', title: 'Spezial banc vertes', price: { amount: '40.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 100 * 24 * H), photo: null },
    { transaction_id: 9811022, conversation_id: 'c-banc-fantome-2', title: 'Sabots banc marron', price: { amount: '22.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 6 * 24 * H), photo: null },
    // COCHÉ « RETIRÉ » MAIS RETOURNÉ (20 déc. soir, Julien : « les colis qui sont marqués retirés, tu dois regarder leur statut … s'ils
    // ont été marqués retournés ») : son e-mail « disponible » (code), sa coche « Retiré », et le transporteur qui dit « retour à
    // l'expéditeur » deux jours plus tard. La liste Vinted, vieille, dit encore « déposé ».
    { transaction_id: 9811031, conversation_id: 'c-banc-retour', title: 'Mules banc jaunes', price: { amount: '18.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 15 * 24 * H), photo: null },
    ...JULIEN.map((c) => ({ transaction_id: Number(c.tx), conversation_id: c.conv, title: c.titre, price: { amount: '45.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 5 * 24 * H), photo: null })),
    { transaction_id: 9811003, conversation_id: 'c-banc-dt', title: 'Écharpe banc rayée', price: { amount: '9.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 4 * 24 * H), photo: null },
  ];
  const rows = [
    { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: achats } } },
    { id: `harvest_${UID}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: [] } } },
    { id: 'panel_colis_relais', data: { [TX]: { tx: TX, conv: CONV, code: '', lieu: CONSIGNE, at: iso(dispoVinted + 10 * 60e3), arriveLe: iso(dispoVinted), titre: TITRE, qr: '' },
      '9811021': { tx: '9811021', conv: 'c-banc-fantome-1', code: '', lieu: 'Locker Intermarché du Banc, Parking, 35988 BANC-MARCHE', at: iso(MS - 95 * 24 * H), arriveLe: iso(MS - 95 * 24 * H), titre: 'Spezial banc vertes', qr: '' },
      '9811022': { tx: '9811022', conv: 'c-banc-fantome-2', code: '', lieu: 'Super U du Banc, accueil, 35987 BANC-LE-PORT', at: iso(MS - 3 * 24 * H), arriveLe: iso(MS - 3 * 24 * H), titre: 'Sabots banc marron', qr: '' } } },
    { id: 'email_track_mondialrelay_XW000000931TS', data: { type: 'suivi', carrier: 'mondialrelay', suivi: 'XW000000931TS', status: 'available', statusLabel: 'Disponible en Point Relais', subject: 'Votre colis XW000000931TS est disponible',
      receivedAt: iso(MS - 9 * 24 * H), emailAt: iso(MS - 9 * 24 * H), arriveLe: iso(MS - 9 * 24 * H), code: '445566', code2: null, lieu: 'Tabac Retour du Banc, 2 place du Banc, 35986 BANC-RETOUR', limite: null, consigne: false, transaction: '9811031', account: 'compte_a' } },
    { id: 'transp_mondialrelay_XW000000931TS', data: { v: 1, rev: 1, carrier: 'mondialrelay', suivi: 'XW000000931TS', etat: 'retour_expediteur', fini: true, detail: null, etatAt: iso(MS - 2 * 24 * H), libelle: 'Colis retourné à l’expéditeur', capturedAt: iso(MS - H) } },
    { id: `harvest_${UID}_suivi_${TX}`, data: { v: 1, n: 2, tx: TX, uid: UID, suivi: N, transporteur: 'Shop2Shop by Chronopost', capturedAt: cap, source: 'journey',
      dernier: { t: 'Disponible pour retrait', at: iso(dispoVinted), code: 'available_for_pickup' }, etapes: [{ t: 'En cours de livraison', at: iso(dispoVinted - 20 * H) }, { t: 'Disponible pour retrait', at: iso(dispoVinted), code: 'available_for_pickup' }] } },
    { id: `harvest_${UID}_suivi_9811004`, data: { v: 1, n: 1, tx: '9811004', uid: UID, suivi: '', transporteur: '', transporteursVinted: 'MONDIAL_RELAY', capturedAt: cap, source: 'journey', dernier: { t: 'Livré', at: iso(MS - 18 * 24 * H) } } },
    { id: `harvest_${UID}_suivi_9811005`, data: { v: 1, n: 1, tx: '9811005', uid: UID, suivi: '', transporteur: '', capturedAt: cap, source: 'shipment', relaisNom: 'Supérette Banc Nord', relaisRue: '3 rue du Banc', relaisCp: '35997', relaisVille: 'BANCVILLE', livraison: 'point', dernier: { t: 'Livré', at: iso(MS - 19 * 24 * H) } } },
    { id: `harvest_${UID}_suivi_9811003`, data: { v: 1, n: 2, tx: '9811003', uid: UID, suivi: 'XW000000902TS', transporteur: 'Chronopost', capturedAt: cap, source: 'shipment',
      relaisNom: 'Consigne Banc Paysage', relaisRue: 'Lieu-dit du Banc', relaisCp: '35996', relaisVille: 'BANC-SUR-MER', relaisSorte: 'consigne', livraison: 'point',
      dernier: { t: 'Disponible pour retrait', at: iso(MS - 30 * H), code: 'available_for_pickup' } } },
    { id: `harvest_${UID}_suivi_9811006`, data: { v: 1, n: 1, tx: '9811006', uid: UID, suivi: 'XW000000906TS', transporteur: 'Chronopost', capturedAt: cap, source: 'journey', dernier: { t: 'En cours de livraison', at: iso(MS - 50 * H) } } },
    { id: 'transp_chronopost_XW000000906TS', data: { v: 1, rev: 1, carrier: 'chronopost', suivi: 'XW000000906TS', etat: 'disponible', fini: false, detail: null, etatAt: iso(MS - 20 * H), libelle: 'Votre colis est disponible dans votre point de retrait', lieuNom: 'TABAC DU BANC', lieuVille: 'BANCVILLE', lieuCp: '35995', lieuRue: '', pointId: '', limite: null, limiteSure: false, lu: iso(MS - H), source: 'serveur', essai: iso(MS - 600e3), essaiRes: 'ok', essais: 0, voie: 'banc', evenements: [] } },
    { id: `email_track_chronopost_${N}`, data: { type: 'suivi', carrier: 'chronopost', suivi: N, status: 'available', statusLabel: 'Arrivé au point de retrait',
      subject: `Votre colis ${N} est disponible à l'agence Chronopost`, receivedAt: iso(mailChrono), emailAt: iso(mailChrono), arriveLe: iso(mailChrono),
      code: null, code2: null, lieu: AGENCE, limite: null, consigne: false, artTitle: null, account: 'compte_a',
      qrB64: PNG, qrType: 'image/png', qrUrl: null, ancienLieu: CONSIGNE } },
  ];
  for (const c of EN_ROUTE) if (!c.sansDetail) rows.push({ id: `harvest_${UID}_suivi_${c.tx}`, data: { v: 1, n: 1, tx: c.tx, uid: UID, suivi: null, transporteur: c.transporteur, capturedAt: cap, source: 'shipment',
    ...(c.relaisNom ? { relaisNom: c.relaisNom, relaisRue: '1 rue du Banc', relaisCp: c.cp, relaisVille: c.ville, relaisSorte: c.relaisSorte } : {}), livraison: c.livraison,
    dernier: { t: 'Colis expédié', at: iso(MS - 40 * H) } } });
  // ── LE CAS DE JULIEN : la conversation (consigne, son code), le suivi de SA commande SANS n° (le point lu = la consigne), trois e-mails.
  const dispo2 = MS - 30 * H, mail2 = MS - 10 * H;
  for (const c of JULIEN) {
    rows.find((r) => r.id === 'panel_colis_relais').data[c.tx] = { tx: c.tx, conv: c.conv, code: c.codeConv, lieu: c.consigne, at: iso(dispo2 + 10 * 60e3), arriveLe: iso(dispo2), titre: c.titre, qr: '' };
    rows.push(
      { id: `harvest_${UID}_suivi_${c.tx}`, data: { v: 1, n: 1, tx: c.tx, uid: UID, suivi: null, transporteur: 'Shop2Shop by Chronopost', capturedAt: cap, source: 'shipment',
        relaisNom: c.consNom, relaisRue: 'Zone Exemple', relaisCp: c.consCp, relaisVille: c.consVille, relaisSorte: 'consigne', livraison: 'point',
        dernier: { t: 'Disponible pour retrait', at: iso(dispo2), code: 'available_for_pickup' } } },
      { id: `email_track_autre_conv-${c.conv}`, data: { type: 'suivi', carrier: 'autre', suivi: '', status: 'available', statusLabel: 'Arrivé au point relais (Vinted)', subject: `Commande mise à jour pour ${c.titre}`,
        receivedAt: iso(dispo2 + 5 * 60e3), emailAt: iso(dispo2 + 5 * 60e3), arriveLe: iso(dispo2), code: null, lieu: c.consigne, limite: null, consigne: false, conv: c.conv,
        source: 'vinted-commande', forme: 'mise-a-jour', cleLigne: `email_track_autre_conv-${c.conv}`, artTitle: c.titre, account: 'compte_a' } },
      { id: `email_track_vinted_${c.n}`, data: { type: 'suivi', carrier: 'vinted', suivi: c.n, transaction: c.tx, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `${c.titre} est arrivé`,
        receivedAt: iso(dispo2 + 9 * 60e3), emailAt: iso(dispo2 + 9 * 60e3), arriveLe: iso(dispo2), code: c.codeMail, code2: null, lieu: c.consigne, limite: null, consigne: true,
        artTitle: c.titre, account: 'compte_a', qrB64: c.qrVieux, qrType: 'image/png', qrUrl: null } },
      { id: `email_track_chronopost_${c.n}`, data: { type: 'suivi', carrier: 'chronopost', suivi: c.n, status: 'available', statusLabel: 'Arrivé au point de retrait',
        subject: `Votre colis ${c.n} est disponible à l'agence Chronopost`, receivedAt: iso(mail2), emailAt: iso(mail2), arriveLe: iso(mail2),
        code: null, code2: null, lieu: c.agence, limite: c.k === 'J' && !(process.env.CAS || '').split(',').includes('sanslimite') ? iso(MS + 5 * 24 * H).slice(0, 10) : null, consigne: false, artTitle: null, account: 'compte_a', qrB64: c.qrNeuf, qrType: 'image/png', qrUrl: null } },
    );
  }
  // ── U « UN N° DE SUIVI, UNE CARTE » (21 déc., Julien : « tu fais le lien entre les 2 numéros de suivi. Si t'as pas le numéro de
  //    suivi, tu mets pas à quel article ça correspond », « exactement le même ») — tout est inventé :
  //    U1 l'achat Vinted (son n° LU sur SA commande) + l'e-mail de Vinted (« … a été livré », code, MÊME n°, SANS lien de transaction)
  //       + l'e-mail Chronopost (« disponible », le MÊME n° écrit en minuscules avec des espaces, code) ⇒ UNE carte, titre ET code ;
  //    U2 l'achat (n° …951TS) et un e-mail Chronopost au n° …952TS (un caractère de différence, code) ⇒ la carte du code ne porte
  //       PAS l'article (ni titre, ni photo) ;
  //    U3 un e-mail de retrait SANS n° (« Commande mise à jour » de Vinted : sa conversation, un code) ⇒ une carte sans titre d'article ;
  //    U4 l'achat SANS n° lu + sa « Commande mise à jour » (conversation, sans n°, sans code) à côté d'un e-mail Chronopost (code, n°)
  //       au même point, que rien ne relie ⇒ UNE seule carte (celle du code), jamais une carte « juste le nom de l'article ».
  { const dU = MS - 20 * H; const PT = 'Consigne Pickup Station Banc-U, ZONE U, 35985 BANC-U';
    const PT4 = 'Consigne Pickup Station Banc-Quatre, ZONE Q, 35984 BANC-QUATRE';
    const achatsU = [
      { transaction_id: 9811041, conversation_id: 'c-banc-u1', title: 'Pull banc rayé – Taille M', price: { amount: '21.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 4 * 24 * H), photo: null },
      { transaction_id: 9811042, conversation_id: 'c-banc-u2', title: 'Gilet banc vert – Taille L', price: { amount: '19.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 4 * 24 * H), photo: null },
      { transaction_id: 9811043, conversation_id: 'c-banc-u3', title: 'Short banc bleu – Taille S', price: { amount: '12.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 4 * 24 * H), photo: null },
      { transaction_id: 9811044, conversation_id: 'c-banc-u4', title: 'Cardigan banc écru – Taille XS', price: { amount: '26.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 4 * 24 * H), photo: null },
    ];
    rows.find((r) => r.id === `harvest_${UID}_orders_purchased`).data.payload.my_orders.push(...achatsU);
    const mail = (id, d) => rows.push({ id, data: { type: 'suivi', status: 'available', statusLabel: 'Arrivé au point de retrait', receivedAt: iso(dU), emailAt: iso(dU), arriveLe: iso(dU), code2: null, limite: null, account: 'compte_a', ...d } });
    rows.push({ id: `harvest_${UID}_suivi_9811041`, data: { v: 1, n: 1, tx: '9811041', uid: UID, suivi: 'XW000000941TS', transporteur: 'Chronopost', capturedAt: cap, source: 'journey', dernier: { t: 'Disponible pour retrait', at: iso(dU), code: 'available_for_pickup' } } });
    mail('email_track_vinted_XW000000941TS', { carrier: 'vinted', suivi: 'XW000000941TS', subject: 'Pull banc rayé – Taille M a été livré', code: '481516', lieu: PT, consigne: true, artTitle: 'Pull banc rayé – Taille M' });
    mail('email_track_chronopost_XW000000941TS-b', { carrier: 'chronopost', suivi: 'xw 000000941 ts', subject: 'Votre colis est disponible', code: '481516', lieu: PT, consigne: true, artTitle: null });
    rows.push({ id: `harvest_${UID}_suivi_9811042`, data: { v: 1, n: 1, tx: '9811042', uid: UID, suivi: 'XW000000951TS', transporteur: 'Chronopost', capturedAt: cap, source: 'journey', dernier: { t: 'En cours de livraison', at: iso(dU) } } });
    mail('email_track_chronopost_XW000000952TS', { carrier: 'chronopost', suivi: 'XW000000952TS', subject: 'Votre colis est disponible', code: '232425', lieu: PT, consigne: true, artTitle: null });
    mail('email_track_autre_conv-c-banc-u3', { carrier: 'autre', suivi: '', subject: 'Commande mise à jour pour Short banc bleu – Taille S', code: '171819', lieu: PT, consigne: false, conv: 'c-banc-u3', source: 'vinted-commande', forme: 'mise-a-jour', cleLigne: 'email_track_autre_conv-c-banc-u3', artTitle: 'Short banc bleu – Taille S' });
    mail('email_track_autre_conv-c-banc-u4', { carrier: 'autre', suivi: '', subject: 'Commande mise à jour pour Cardigan banc écru – Taille XS', code: null, lieu: PT4, consigne: false, conv: 'c-banc-u4', source: 'vinted-commande', forme: 'mise-a-jour', cleLigne: 'email_track_autre_conv-c-banc-u4', artTitle: 'Cardigan banc écru – Taille XS' });
    mail('email_track_vinted_XW000000961TS', { carrier: 'chronopost', suivi: 'XW000000961TS', subject: 'Cardigan banc écru – Taille XS a été livré', code: '919293', lieu: PT4, consigne: true, artTitle: 'Cardigan banc écru – Taille XS' });
  }
  const CAS = (process.env.CAS || '').split(',');
  if (CAS.includes('vc')) rows.push({ id: `email_track_autre_conv-${CONV}`, data: { type: 'suivi', carrier: 'autre', suivi: '', status: 'available', statusLabel: 'Arrivé au point relais (Vinted)', subject: `Commande mise à jour pour ${TITRE}`, receivedAt: iso(dispoVinted + 5 * 60e3), emailAt: iso(dispoVinted + 5 * 60e3), arriveLe: iso(dispoVinted), code: null, lieu: CONSIGNE, limite: null, consigne: false, conv: CONV, source: 'vinted-commande', forme: 'mise-a-jour', cleLigne: `email_track_autre_conv-${CONV}`, artTitle: TITRE, account: 'compte_a' } });
  if (CAS.includes('ev')) rows.push({ id: `email_track_vinted_${N}`, data: { type: 'suivi', carrier: 'vinted', suivi: N, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `${TITRE} a été livré`, receivedAt: iso(dispoVinted + 5 * 60e3), emailAt: iso(dispoVinted + 5 * 60e3), arriveLe: iso(dispoVinted), code: null, code2: null, lieu: CONSIGNE, limite: null, consigne: true, artTitle: TITRE, account: 'compte_a', qrB64: null, qrType: null, qrUrl: null } });
  if (CAS.includes('tr')) rows.push({ id: `transp_chronopost_${N}`, data: { v: 1, rev: 1, carrier: 'chronopost', suivi: N, etat: 'disponible', fini: false, detail: null, etatAt: iso(mailChrono - H), libelle: 'Colis disponible en agence', lieuNom: process.env.TR_LIEU || 'CONSIGNE PICKUP EPICERIE BANC', lieuVille: 'VILLEBANC', lieuCp: '35999', lieuRue: '', pointId: '', limite: null, limiteSure: false, lu: iso(MS - H), source: 'serveur', essai: iso(MS - 600e3), essaiRes: 'ok', essais: 0, voie: 'cp-ws2', evenements: [] } });
  if (CAS.includes('transit')) Object.assign(rows.find((r) => r.id === `email_track_chronopost_${N}`).data, { status: 'transit', statusLabel: 'En transit', subject: 'Votre colis a été réacheminé', relaisChange: true, arriveLe: undefined });
  if (CAS.includes('sansnum')) { const r = rows.find((x) => x.id === `harvest_${UID}_suivi_${TX}`); r.data.suivi = null; }
  if (CAS.includes('sanstx')) for (const c of JULIEN) delete rows.find((r) => r.id === `email_track_vinted_${c.n}`).data.transaction;   // (observation : sans le lien de SA commande ⇒ aucune identité, deux cartes : la règle)
  if (CAS.includes('code')) Object.assign(rows.find((r) => r.id === `email_track_chronopost_${N}`).data, { code: '771234', consigne: true });
  const main = [{ id: 'main', data: { vinted_dark: true, vinted_accounts_hidden: [], vinted_pickup_done: {}, vinted_ship_done: {}, vrm_colis_collected: ['XW000000931TS'], vrm_colis_collected_at: { XW000000931TS: iso(MS - 3 * 24 * H) } } }];
  return { accounts, rows, main };
}

const lire = (pg) => pg.evaluate(([n, tx]) => {
  const av = document.querySelector('[data-av]');
  const txt = (e) => (e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const rangees = [...document.querySelectorAll('[data-av] [data-av-rangee]')].map((r) => ({ cle: r.getAttribute('data-av-rangee'), tx: r.getAttribute('data-av-rangee-tx') || '', compte: r.getAttribute('data-av-compte'),
    point: (r.closest('[data-av-point]') || { getAttribute: () => '' }).getAttribute('data-av-point-nom') || '', texte: txt(r).slice(0, 220), reach: (r.querySelector('[data-av-reachemine]') || { getAttribute: () => '' }).getAttribute('data-av-reachemine') || '', logo: (r.querySelector('[data-av-logo]') || { getAttribute: () => '' }).getAttribute('data-av-logo') || '', titre: txt(r.querySelector('[data-av-titre]')) }));
  for (const r of rangees) { const el = [...document.querySelectorAll('[data-av] [data-av-rangee]')].find((x) => x.getAttribute('data-av-rangee') === r.cle);
    const an = el && el.querySelector('[data-av-anneau]'); const lt = el && el.querySelector('[data-av-limite-texte]');
    r.anneau = an ? { teinte: an.getAttribute('data-anneau-teinte'), part: an.getAttribute('data-anneau-part'), debut: an.getAttribute('data-anneau-debut'), fin: an.getAttribute('data-anneau-fin'), source: an.getAttribute('data-anneau-source'), texte: txt(an) } : null; r.limite = lt ? { cle: lt.getAttribute('data-av-limite-texte'), texte: txt(lt) } : null; }
  const tuiles = [...document.querySelectorAll('[data-av] [data-av-tuile]')].map((r) => ({ cle: r.getAttribute('data-av-tuile'), cat: r.getAttribute('data-av-cat'), texte: txt(r).slice(0, 200) }));
  const points = [...document.querySelectorAll('[data-av] [data-av-point]')].map((p) => ({ nom: p.getAttribute('data-av-point-nom'), texte: txt(p).slice(0, 300) }));
  const te = document.querySelector('[data-achats-tete]');
  const tete = te ? { limite: te.getAttribute('data-achats-tete-limite'), jours: te.getAttribute('data-achats-tete-jours'), texte: txt(te.querySelector('[data-achats-tete-heros]') || te) } : null;
  return { tete, retirer: av && av.getAttribute('data-av-retirer'), aVerifier: av && av.getAttribute('data-av-a-verifier'), rangees, tuiles, points, page: txt(document.querySelector('[data-av]')).slice(0, 1500) };
}, [N, TX]);

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('achats-retrait-reachemine');
  try {
    for (const vue of (process.env.VUES ? process.env.VUES.split(',') : ['tel-sombre', 'ordi-sombre'])) {
      const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, base());
      try {
        await B.demarrer(pg, ICI, 'achats');
        const vu = await pg.waitForSelector('[data-av]', { timeout: 40000 }).then(() => true).catch(() => false);
        J.dit(vue, 'Achats est monté', vu); if (!vu) continue;
        await pg.waitForFunction(() => { const a = document.querySelector('[data-av]'); return a && a.getAttribute('data-av-retirer') !== ''; }, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        await pg.locator('[data-av-pastille="retirer"]').first().click().catch(() => {}); await pg.waitForTimeout(600);
        await pg.evaluate(() => { const b = document.querySelector('[data-av-verif][aria-expanded="false"]'); if (b) b.click(); }); await pg.waitForTimeout(500);
        const m = await lire(pg);
        console.log(JSON.stringify(m, null, 1).slice(0, 4000));
        const duColis = [...m.rangees.filter((r) => r.tx === TX || /Veste banc/.test(r.texte)), ...m.tuiles.filter((t) => String(t.cle) === TX)];
        J.dit(vue, 'R1 une seule carte pour ce colis (rangées + « au point d’après Vinted »)', duColis.length === 1, JSON.stringify(duColis));
        const r = m.rangees.find((x) => x.tx === TX || /Veste banc/.test(x.texte));
        J.dit(vue, 'R2 son point est l’agence (le lieu le plus frais), pas la consigne', !!r && /Agence Chronopost/i.test(r.point) && !/Épicerie Banc/i.test(r.point), r && r.point);
        J.dit(vue, 'R2b aucune carte de point pour la consigne', !m.points.some((p) => /Épicerie Banc/i.test(p.nom)), JSON.stringify(m.points.map((p) => p.nom)));
        J.dit(vue, 'R3 la carte dit le réacheminement et l’ancien point (son nom)', !!r && r.reach === '1' && /Réachemin\S*.*Épicerie Banc/i.test(r.texte), r && r.texte);
        // (21 déc., revue de #2333) LA TÊTE « Le plus pressé » ne lit QUE les dates limites LUES : avant, une estimée (garde du
        // transporteur) y disait « dans 4 j » au-dessus d'une carte « Date limite pas sue ». Jugé sur les nombres et le point.
        { const lues = m.rangees.filter((x) => x.compte === '1' && x.limite && x.limite.cle === 'lue' && x.anneau)
            .map((x) => ({ point: x.point, j: Number(((x.anneau.texte || '').match(/(\d+)/) || [])[1]) })).filter((x) => Number.isFinite(x.j)).sort((a, b) => a.j - b.j);
          const t = m.tete; const nT = t ? Number(((t.texte || '').match(/(\d+)\s*j\b/) || [])[1]) : NaN;
          if (lues.length) J.dit(vue, 'H1 tête : le plus pressé est la date limite LUE la plus proche (son point, son nombre)', !!t && t.limite === 'lue' && Number(t.jours) === lues[0].j && nT === lues[0].j && t.texte.includes(lues[0].point) && !/pas sue/i.test(t.texte), JSON.stringify({ t, lues }));
          else J.dit(vue, 'H1 tête : aucune date limite lue ⇒ « Date limite pas sue », aucun « dans N j »', !!t && t.limite === 'pas-sue' && !Number.isFinite(nT), JSON.stringify(t));
          const sansLue = m.rangees.filter((x) => x.compte === '1' && x.limite && x.limite.cle === 'pas-sue').map((x) => x.point);
          J.dit(vue, 'H2 tête : jamais le point d’une carte sans date lue présenté comme « le plus pressé »', !!t && !(lues.length && sansLue.some((pn) => pn && pn !== lues[0].point && t.texte.includes('pressé : ' + pn))), JSON.stringify({ t, sansLue })); }
        // (21 déc., revue de #2333) « Retiré » au bout d'une carte (ordinateur) : une TUILE de la famille d'Achats (#2331), jamais une
        // capsule claire. Mesuré sur les styles calculés : rayon ≤ 12 px, fond peint (pas transparent) et sombre en sombre, hauteur ≥ 32.
        if (vue.startsWith('ordi')) { const bs = await pg.evaluate(() => [...document.querySelectorAll('[data-av] button.av3-retire')].map((b) => { const c = getComputedStyle(b); const r = b.getBoundingClientRect();
            const m = (c.backgroundColor.match(/[\d.]+/g) || []).map(Number); const lum = m.length >= 3 ? (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255 : null;
            return { rayon: parseFloat(c.borderTopLeftRadius), fond: c.backgroundColor, alpha: m.length >= 4 ? m[3] : (m.length >= 3 ? 1 : 0), lum, h: Math.round(r.height), w: Math.round(r.width) }; }));
          J.dit(vue, 'B1 « Retiré » : tuile d’Achats (rayon ≤ 12, fond peint et sombre, aucune capsule claire)', bs.length > 0 && bs.every((b) => b.rayon <= 12 && b.alpha > 0 && b.lum != null && b.lum < 0.35 && b.h >= 32 && b.rayon < b.h / 2), JSON.stringify(bs.slice(0, 3))); }
        const r9 = m.rangees.find((x) => x.tx === '9811006' || /Gants banc/.test(x.texte));
        J.dit(vue, 'R9 le point nommé par le transporteur de SON n° nomme la carte', !!r9 && /Tabac du Banc/i.test(r9.point), r9 ? JSON.stringify(r9) : JSON.stringify(m.points.map((p) => p.nom)));
        const r8 = m.rangees.find((x) => x.tx === '9811003' || /Écharpe banc/.test(x.texte));
        J.dit(vue, 'R8 le point lu sur l’expédition de SA commande nomme la carte (jamais « Point relais inconnu »)', !!r8 && /Banc Paysage/i.test(r8.point) && !/inconnu/i.test(r8.point), r8 && JSON.stringify(r8));
        // R10 (téléphone) LES MÊMES RANGÉES SE DESSINENT PAREIL : un achat dont seul le DÉTAIL de SA commande Vinted nomme Chronopost
        // (Écharpe, Gants) porte le logo Chronopost comme les rangées d'e-mail Chronopost (Veste) — jamais une rangée sans transporteur.
        if (/^tel/.test(vue)) {
          const cles = ['9811003', '9811006', TX].map((tx) => (m.rangees.find((x) => x.tx === tx) || {}).logo || '');
          J.dit(vue, 'R10 les rangées Chronopost (détail de commande ou e-mail) portent toutes le logo Chronopost', cles.every((k) => /chronopost/i.test(k)), JSON.stringify(cles));
        }
        // R11 UNE rangée, UN titre, au téléphone comme à l'ordinateur : « Modèle · taille » (jamais « – · 42 », jamais la taille deux fois).
        const titres = JULIEN.map((c) => (m.rangees.find((x) => x.tx === c.tx) || {}).titre || '');
        J.dit(vue, 'R11 le titre d’une rangée est le même partout : « Baskets banc blanches · 42 », « Mocassins banc bruns · 41 »', titres[0] === 'Baskets banc blanches · 42' && titres[1] === 'Mocassins banc bruns · 41', JSON.stringify(titres));
        // G FANTÔMES : un lieu sans n°, sans code, sans QR n'est JAMAIS une carte de retrait (ni à retirer, ni à vérifier, ni en double).
        for (const [tx, mot] of [['9811021', /Spezial banc/], ['9811022', /Sabots banc/]]) {
          const du = m.rangees.filter((x) => x.tx === tx || mot.test(x.texte));
          J.dit(vue, `G ${tx} : un lieu sans colis (ni n°, ni code, ni QR) n'est pas une carte de retrait`, du.length === 0, JSON.stringify(du));
        }
        // D LA DATE LIMITE : J (date LUE dans l'e-mail) ⇒ l'anneau teinté + « Disponible jusqu'au … » ; K (aucune date lue) ⇒ ni anneau
        // ni date, « Date limite pas sue ».
        { const j = m.rangees.find((x) => x.tx === '9811007'); const k = m.rangees.find((x) => x.tx === '9811008');
          if ((process.env.CAS || '').split(',').includes('sanslimite')) J.dit(vue, 'D1 (cas sans date lue) : ni anneau ni date, « Date limite pas sue »', !!j && !j.anneau && !!j.limite && j.limite.cle === 'pas-sue', JSON.stringify(j && { a: j.anneau, l: j.limite }));
          // (21 déc., Julien : « comme dans Kops, un rond qui se remplit ») l'anneau SE REMPLIT de l'arrivée lue (30 h avant) à la limite
          // lue (fin du jour J+5, Paris) : l’arrivée est lue il y a 10 à 30 h ⇒ part écoulée entre 0,04 et 0,3 — jamais teinté (ni vert ni rouge).
          else { const part = j && j.anneau ? Number(j.anneau.part) : NaN;
            J.dit(vue, 'D1 date lue : l’anneau se remplit (part écoulée depuis l’arrivée, entre 0,04 et 0,3), jamais teinté, « Disponible jusqu’au … »', !!j && !!j.anneau && j.anneau.source === 'lue' && j.anneau.teinte == null && j.anneau.debut === 'arrivee' && part > 0.04 && part < 0.3 && !j.anneau.fin && !!j.limite && j.limite.cle === 'lue' && /Disponible jusqu/i.test(j.limite.texte), JSON.stringify(j && { a: j.anneau, l: j.limite })); }
          J.dit(vue, 'D2 aucune date lue : ni anneau ni date inventée, « Date limite pas sue »', !!k && !k.anneau && !!k.limite && k.limite.cle === 'pas-sue' && /Date limite pas sue/i.test(k.limite.texte), JSON.stringify(k && { a: k.anneau, l: k.limite, t: k.texte }));
        }
        // U UN N° DE SUIVI, UNE CARTE (jugé sur les rangées rendues : leur tx, leur texte, leur code).
        { const avec = (re) => m.rangees.filter((x) => re.test(x.texte)); const tuilesDe = (tx) => m.tuiles.filter((t) => String(t.cle) === tx && t.cat === 'retirer');
          const u1 = [...m.rangees.filter((x) => x.tx === '9811041' || /Pull banc ray/.test(x.texte) || /481\s?516/.test(x.texte)), ...tuilesDe('9811041')];
          J.dit(vue, 'U1 achat + 2 e-mails au MÊME n° (espaces, casse) : UNE carte, avec le titre ET le code', u1.length === 1 && /Pull banc ray/.test(u1[0].texte) && /481\s?516/.test(u1[0].texte), JSON.stringify(u1));
          const u2 = avec(/232\s?425/);
          J.dit(vue, 'U2 n° différent d’un caractère : la carte du code ne porte pas l’article (ni titre, ni commande)', u2.length === 1 && !/Gilet banc/.test(u2[0].texte) && u2[0].tx !== '9811042', JSON.stringify(u2));
          const u3 = avec(/171\s?819/);
          J.dit(vue, 'U3 e-mail de retrait sans n° de suivi : une carte, sans titre d’article', u3.length === 1 && !/Short banc/.test(u3[0].texte) && u3[0].tx !== '9811043', JSON.stringify(u3));
          const u3t = m.tuiles.filter((t) => String(t.cle) === '9811043');
          J.dit(vue, 'U3b …et l’achat de SA conversation ne fait pas un second colis à côté (aucune tuile « au point d’après Vinted »)', u3t.length === 0, JSON.stringify(u3t));
          const u4 = [...m.rangees.filter((x) => x.tx === '9811044' || /Cardigan banc/.test(x.texte) || /919\s?293/.test(x.texte)), ...tuilesDe('9811044')];
          J.dit(vue, 'U4 achat sans n° + « Commande mise à jour » sans n° à côté d’un e-mail au code : UNE carte (le code), aucune « juste le titre »', u4.length === 1 && /919\s?293/.test(u4[0].texte), JSON.stringify(u4));
          if (SHOTS) { const el = await pg.$('[data-av-rangee-code="481516"]'); if (el) { await el.evaluate((e) => e.scrollIntoView({ block: 'start' })); await pg.waitForTimeout(400); await pg.evaluate(() => window.scrollBy(0, -120)); await pg.waitForTimeout(300); } await pg.screenshot({ path: path.join(SHOTS, `un-numero-une-carte-${vue}.png`) }).catch(() => {}); } }
        // T COCHÉ « RETIRÉ », RETOURNÉ PAR LE TRANSPORTEUR : plus « retiré » — l'achat est « Renvoyé à l'expéditeur · {date} ».
        { const g = m.rangees.filter((x) => x.tx === '9811031' || /Mules banc/.test(x.texte));
          J.dit(vue, 'T1 retourné : aucune carte « à retirer » ni « retiré »', g.length === 0, JSON.stringify(g));
          await pg.locator('[data-av-pastille="retours"]').first().click().catch(() => {}); await pg.waitForTimeout(700);
          // (le bloc « argent » des retours, `AnnulesRetours`, montre l'achat dans « Retours et litiges » : `data-ar-tx`)
          const t = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-av] [data-av-tuile], [data-av] [data-ar-tx]')].find((x) => (x.getAttribute('data-av-tuile') || x.getAttribute('data-ar-tx')) === '9811031'); return r ? (r.innerText || '').replace(/\s+/g, ' ').trim() : null; });
          let ou = JSON.stringify(await pg.evaluate(() => [...document.querySelectorAll('[data-av-pastille]')].map((x) => [x.getAttribute('data-av-pastille'), x.getAttribute('data-av-n')]))) + ' ' + JSON.stringify(await pg.evaluate(() => [...document.querySelectorAll('[data-tuile-retour],[data-av-retour],[data-achat-tx="9811031"],[data-av-tuile="9811031"]')].map((x) => x.outerHTML.slice(0, 200))));
          if (!t) for (const pa of ['route', 'confirmer', 'termines', 'annules', 'retirer']) { await pg.locator(`[data-av-pastille="${pa}"]`).first().click().catch(() => {}); await pg.waitForTimeout(500);
            const x = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-av] [data-av-tuile]')].find((y) => y.getAttribute('data-av-tuile') === '9811031'); return r ? (r.innerText || '').replace(/\s+/g, ' ').trim() : null; }); if (x) { ou = pa + ' : ' + x; break; } }
          J.dit(vue, 'T2 l’achat dit « Retourné le … » (la date du transporteur), jamais « retiré »', !!t && /(Renvoyé à l’expéditeur ·|Retourné le) \d/.test(t) && !/retir/i.test(t), t || ('ailleurs — ' + ou));
          await pg.locator('[data-av-pastille="retirer"]').first().click().catch(() => {}); await pg.waitForTimeout(500);
        }
        // ── Le cas de Julien (deux fois) : un n°, un réacheminement, trois e-mails ⇒ UNE carte, à l'agence, son QR, aucun code.
        const casJ = [];
        for (const c of JULIEN) {
          const du = [...m.rangees.filter((x) => x.tx === c.tx || c.mot.test(x.texte)), ...m.tuiles.filter((t) => String(t.cle) === c.tx || c.mot.test(t.texte))];
          J.dit(vue, `${c.k}1 cas de Julien : UNE carte (un n°, un réacheminement, trois e-mails)`, du.length === 1, JSON.stringify(du));
          const j = m.rangees.find((x) => x.tx === c.tx || c.mot.test(x.texte));
          J.dit(vue, `${c.k}2 cas de Julien : le point est l’agence (le plus frais), aucune carte de point pour la consigne`, !!j && c.agenceNom.test(j.point) && !m.points.some((p) => c.ancien.test(p.nom)), JSON.stringify({ point: j && j.point, points: m.points.map((p) => p.nom) }));
          J.dit(vue, `${c.k}3 cas de Julien : « Réacheminé · était à » la consigne`, !!j && j.reach === '1' && new RegExp('Réachemin\\S*.*' + c.ancien.source, 'i').test(j.texte), j && j.texte);
          J.dit(vue, `${c.k}6 cas de Julien : le code de la consigne n’est montré nulle part`, !codeRe(c.codeConv).test(m.page), (m.page.match(new RegExp('.{0,60}' + codeRe(c.codeConv).source + '.{0,30}')) || [''])[0]);
          J.dit(vue, `${c.k}7 cas de Julien : la carte porte SA commande (la transaction de l’e-mail de Vinted)`, !!j && j.tx === c.tx, j && JSON.stringify(j));
          casJ.push([c, j]);
        }
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}.png`), fullPage: true });
        // La liste défile dans son conteneur : une 2e capture, la dernière rangée en vue (toutes les rangées se regardent).
        if (SHOTS) { await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-av] [data-av-rangee]')].pop(); if (r) r.scrollIntoView({ block: 'end' }); }); await pg.waitForTimeout(400);
          await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-bas.png`) }); await pg.evaluate(() => window.scrollTo(0, 0)); }
        for (const [c, j] of casJ) {
          if (!j) { J.dit(vue, `${c.k}4 cas de Julien : geste de l’agence`, false, 'pas de carte'); J.dit(vue, `${c.k}5 cas de Julien : le QR exact`, false, 'pas de carte'); continue; }
          await pg.locator(`[data-av-rangee="${j.cle}"]`).first().click().catch(() => {});
          await pg.waitForSelector('[data-gc]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(600);
          const g = await pg.evaluate(() => { const e = document.querySelector('[data-gc]'); const im = e && e.querySelector('[data-gc-diapo] img[data-stream-image="code"], img[data-stream-image="code"]'); return e ? { t: (e.innerText || '').replace(/\s+/g, ' ').slice(0, 900), src: im ? im.getAttribute('src') || '' : '', geste: (e.querySelector('[data-gc-geste]') || { getAttribute: () => '' }).getAttribute('data-gc-geste') } : { t: '', src: '', geste: '' }; });
          console.log('COMPTOIR ' + c.k, JSON.stringify({ ...g, src: g.src.slice(0, 120) }));
          J.dit(vue, `${c.k}4 cas de Julien : geste de l’agence (« accueil »), jamais casier, consigne ni comptoir`, g.geste === 'agence' && /accueil/i.test(g.t) && !/casier|consigne|comptoir/i.test(g.t), g.t.slice(0, 300));
          J.dit(vue, `${c.k}5 cas de Julien : le QR EXACT du dernier e-mail (Chronopost), et aucun code`, g.src.includes(c.qrNeuf) && !codeRe(c.codeConv).test(g.t), g.src.slice(0, 140));
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-julien-${c.k}.png`) });
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
        }
        // Le comptoir : ouvrir la rangée.
        if (r) {
          await pg.locator(`[data-av-rangee="${r.cle}"]`).first().click().catch(() => {});
          await pg.waitForSelector('[data-gc]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(600);
          const f = await pg.evaluate(() => { const g = document.querySelector('[data-gc]'); return g ? { t: (g.innerText || '').replace(/\s+/g, ' ').slice(0, 900), qr: !!g.querySelector('[data-gc-diapo] img[data-stream-image="code"]'), src: ((g.querySelector('img[data-stream-image="code"]') || { getAttribute: () => '' }).getAttribute('src') || ''), geste: (g.querySelector('[data-gc-geste]') || { getAttribute: () => '' }).getAttribute('data-gc-geste') } : { t: '', qr: false, geste: '' }; });
          console.log('COMPTOIR', JSON.stringify(f));
          J.dit(vue, 'R4 l’agence : « accueil », jamais « casier » ni « comptoir »', f.geste === 'agence' && /accueil/i.test(f.t) && !/casier|consigne|comptoir/i.test(f.t), f.t.slice(0, 300));
          J.dit(vue, 'R5 le QR de l’e-mail Chronopost est montré (le sien, exactement)', f.qr && String(f.src || '').includes(PNG), f.t.slice(0, 120));
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-comptoir.png`) });
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
        }
        // EN ROUTE : chaque achat en route dit SON transporteur (logo) et OÙ il arrive (point + type, ou domicile) ; sans détail lu, « — »
        // et la raison (jamais un blanc).
        await pg.locator('[data-av-pastille="route"]').first().click().catch(() => {}); await pg.waitForTimeout(700);
        const er = await pg.evaluate((txs) => txs.map((tx) => { const r = [...document.querySelectorAll('[data-av] [data-av-tuile]')].find((x) => x.getAttribute('data-av-tuile') === tx);
          if (!r) return { tx, vu: false };
          const t = r.querySelector('[data-av-transport]'); const p = r.querySelector('[data-av-relais]');
          return { tx, vu: true, tr: t ? t.getAttribute('data-av-transport') || '' : '', logo: !!(t && t.querySelector('[data-transporteur-logo]')), point: p ? (p.innerText || '').replace(/\s+/g, ' ').trim() : '',
            sorte: (r.querySelector('[data-av-dest-sorte]') || { getAttribute: () => '' }).getAttribute('data-av-dest-sorte') || '', texte: (r.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200) }; }), EN_ROUTE.map((c) => c.tx));
        console.log('EN ROUTE', JSON.stringify(er));
        for (const c of EN_ROUTE) {
          const x = er.find((y) => y.tx === c.tx) || {};
          const ok = x.vu && (c.attendu.tr ? c.attendu.tr.test(x.tr) && x.logo : true) && (c.attendu.point ? c.attendu.point.test(x.point) : true) && x.sorte === c.attendu.sorte
            && (c.sansDetail ? /—/.test(x.texte) && /détail pas encore lu/i.test(x.texte) : true);
          J.dit(vue, `E ${c.titre} : transporteur (logo), point d'arrivée et son type « ${c.attendu.sorte} »`, ok, JSON.stringify(x));
        }
        // G3 l'achat d'un lieu sans colis reste DIT dans sa propre rangée : « À vérifier » — jamais « payé » ni « à retirer ».
        { const g3 = await pg.evaluate(() => ['9811021', '9811022'].map((tx) => { const r = [...document.querySelectorAll('[data-av] [data-av-tuile]')].find((x) => x.getAttribute('data-av-tuile') === tx); return r ? ((r.innerText || '').replace(/\s+/g, ' ').trim() + ' |etat=' + (r.getAttribute('data-av-etat') || (r.querySelector('[data-av-etat-pastille]') || { innerText: '' }).innerText)) : null; }));
          J.dit(vue, 'G3 l’achat sans identité de colis dit « À vérifier » dans sa rangée (ni « payé », ni « à retirer »)', g3.every((x) => !!x && /À vérifier/.test(x) && !/\bpayé\b|à retirer/i.test(x)), JSON.stringify(g3)); }
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-en-route.png`), fullPage: true });
        // À L'ORDINATEUR, LA « LISTE » (la capture de Julien : colonne « Point relais » vide) : les mêmes achats, la même règle.
        if (/^ordi/.test(vue)) {
          await pg.evaluate(() => { try { localStorage.setItem('vrm_achats_rangees', 'liste'); window.dispatchEvent(new Event('vrm:achats-rangees')); } catch (_) {} }); await pg.waitForTimeout(800);
          const et = await pg.evaluate((txs) => txs.map((tx) => { const r = [...document.querySelectorAll('[data-av] [data-av-tt-rangee]')].find((x) => x.getAttribute('data-av-tuile') === tx);
            if (!r) return { tx, vu: false }; const c = r.querySelector('.av3-tt-point'); const t = r.querySelector('.av3-tt-transp');
            return { tx, vu: true, tr: t ? t.getAttribute('data-av-transport') || '' : '', point: c ? (c.innerText || '').replace(/\s+/g, ' ').trim() : '', sorte: c ? c.getAttribute('data-av-dest-sorte') || '' : '' }; }), EN_ROUTE.map((c) => c.tx));
          console.log('LISTE', JSON.stringify(et));
          for (const c of EN_ROUTE) { const x = et.find((y) => y.tx === c.tx) || {};
            const ok = x.vu && (c.attendu.tr ? c.attendu.tr.test(x.tr) : true) && (c.attendu.point ? c.attendu.point.test(x.point) : true) && x.sorte === c.attendu.sorte && (c.sansDetail ? /—/.test(x.point) && /détail pas encore lu/i.test(x.point) : true)
              && (c.attendu.sorte === 'domicile' ? /domicile/i.test(x.point) : true);
            J.dit(vue, `EL ${c.titre} (Liste) : colonne « Point relais » remplie (point + type, domicile, ou « — » et la raison)`, ok, JSON.stringify(x)); }
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-liste.png`), fullPage: false });
          await pg.evaluate(() => { try { localStorage.removeItem('vrm_achats_rangees'); window.dispatchEvent(new Event('vrm:achats-rangees')); } catch (_) {} }); await pg.waitForTimeout(500);
        }
        // Terminés : la ligne du lot.
        await pg.locator('[data-av-pastille="termines"], [data-av-pastille="finalises"]').first().click().catch(() => {}); await pg.waitForTimeout(700);
        const t = await pg.evaluate(() => [...document.querySelectorAll('[data-av] [data-av-tuile]')].map((x) => (x.innerText || '').replace(/\s+/g, ' ').trim()));
        console.log('TERMINES', JSON.stringify(t));
        const lot = t.find((s) => /^Lot\b/.test(s)) || '';
        J.dit(vue, 'R6 le lot dit vrai : « 4 articles à relier », jamais « 0 € récupérés » ni « 0/4 »', /4 articles à relier/.test(lot) && !t.some((s) => /\b0\s*€\s*récupérés|\b0\/\d+\b/.test(s)), JSON.stringify(t));
        const page = await pg.evaluate(() => (document.querySelector('[data-av]') || document.body).innerText.replace(/\s+/g, ' '));
        const mr = t.find((s) => /Sweat banc/.test(s)) || '', pt = t.find((s) => /Bonnet banc/.test(s)) || '';
        J.dit(vue, 'R7 jamais « Transporteur inconnu » ; Vinted nomme Mondial Relay ; le point seul ; « — » pour le prix pas lu', !/Transporteur inconnu/i.test(page) && /Mondial Relay/i.test(mr) && /Supérette Banc Nord/.test(pt) && /—/.test(pt), JSON.stringify({ mr, pt }));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-termines.png`), fullPage: true });
        J.dit(vue, 'aucune erreur d’app', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.join(' | ').slice(0, 300));
      } finally { await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(J.fin(SHOTS || null) ? 1 : 0);
})();
