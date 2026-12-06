#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════
//  « J'AI EXPÉDIÉ LES P-6000 ET LES AUTRY » (1er déc. 2026, ext. 5.477.0 `ventesdetail`)
//  Récit : docs/passation/2026-12-01-ventes-expediees.md.
//  MESURÉ (lecture seule, sa base) : `GET /api/v2/my_orders` → 404 sur TOUS ses comptes depuis le 23 nov. ;
//  `GET /api/v2/transactions/{n°}` → 200 ; formes du détail côté vendeur : `transaction.{id, user_side,
//  status, shipment.{status, status_title, status_updated_at}}` (200/230 bordereau, 300 expédiée, 310 déposée,
//  400 livrée, 600 retournée) ; l'étiquette Mondial Relay d'une vente porte le point relais de l'acheteur aux
//  Pays-Bas (« 1 dddd LL VILLE NL ») ; un bon de retour d'achat dont la date limite est passée de 8 jours
//  restait « à imprimer ».
//    E1–E4  le VRAI background.js (`_fond-vm.cjs`) : liste en 404 ⇒ le détail de chaque vente à envoyer de CE
//           compte, par la page, rangé ; ni une vente partie, ni un autre compte ; 404 retenu ; 429 ⇒ rien.
//    R1–R4  la règle (api/_lib/depart-vente.js) : Vinted dit parti (côté vendeur, 300/310/350/400/600) ⇒ la
//           vente sort de « à envoyer » ; 230/500/côté acheteur ⇒ rien ; recopie de l'extension identique.
//    A1–A3  l'app : lecture du détail en scalaires (src/expedieesVinted.js), branchée sur la règle et sur la
//           fraîcheur (« Vinted pas relu ») ; « depuis 238 h » ⇒ « depuis 9 jours ».
//    C1–C4  Mondial Relay : codes postaux hors de France lus sur l'étiquette, une étiquette lue avant relue.
//    P1–P2  un bon de retour périmé ne s'imprime plus ; un bon valable si.
//    U1     le détail d'une vente : aucune note en ambre, la valeur longue sous le libellé.
//  Données INVENTÉES (dépôt public). `--prouve` : chaque mutation doit rendre ROUGE.
// ═══════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const { prouver, sansCommentaires } = require('./_mutations-audit.cjs');
const MUTATIONS = {
  'liste-404-sans-detail': [['vinted-sync-extension/background.js', "      const d = await relireVentesParDetail(uid, acc);\n      if (d.ecrits) return { ok: true, ecrit: true, raison: 'detail' };", "      const d = { ecrits: 0 };"]],
  'detail-autre-compte': [['vinted-sync-extension/background.js', "&meta->>uid=eq.${u}&meta->>receivedAt", "&meta->>receivedAt"]],
  'detail-relit-les-parties': [['vinted-sync-extension/background.js', "      if (ETATS_ENVOI_PARTI_EXT.includes(String(r.ss == null ? '' : r.ss)) || /^(450|5\\d\\d)$/.test(String(r.s == null ? '' : r.s))) continue;", '']],
  'detail-identite-ignoree': [['vinted-sync-extension/background.js', "    if (String(t.id) !== String(tx)) { noterDiag('ventes_detail_autre_tx'); continue; }", '']],
  'regle-vinted-ignoree': [['api/_lib/depart-vente.js', "    if (vx && !avantVente(vx.at)) return out({ type: 'vinted', at: vx.at, ss: vx.ss });", '']],
  'cote-acheteur-compte': [['api/_lib/depart-vente.js', "    if (!/^\\d{6,20}$/.test(tx) || String(l.side || '') !== 'seller') continue;", "    if (!/^\\d{6,20}$/.test(tx)) continue;"]],
  'bordereau-compte-parti': [['api/_lib/depart-vente.js', "export const ETATS_ENVOI_PARTI = Object.freeze(['300', '310', '350', '400', '600']);", "export const ETATS_ENVOI_PARTI = Object.freeze(['230', '300', '310', '350', '400', '600']);"]],
  'app-sans-detail': [['src/ecrans/Comptabilite.jsx', "      expediees: envoisVinted && envoisVinted.expediees instanceof Map ? envoisVinted.expediees : null,", '']],
  'fraicheur-sans-detail': [['src/ecrans/Comptabilite.jsx', "    if (o.transaction_id != null && detailVenteFrais(envoisVinted, o.transaction_id, ENLIGNE_FRAIS_MS)) return null;", '']],
  'heures-pas-jours': [['src/ecrans/Comptabilite.jsx', "h >= 48 ? tr('bd.ac.jours', { n: Math.floor(h / 24) }) :", '']],
  'cp-5-chiffres-seuls': [['api/_lib/depart-colis.js', "export const RE_CP_MR = /^(?:\\d{5}|[1-9]\\d{3}(?:[A-Z]{2})?)$/;", "export const RE_CP_MR = /^\\d{5}$/;"]],
  'etiquette-jamais-relue': [['api/_lib/depart-colis.js', "export const cpsAJour = (t) => !!t && !!t.cpsLu && Number(t.cpsV) >= CPS_REGLE_V;", "export const cpsAJour = (t) => !!t && !!t.cpsLu;"]],
  'retour-perime-imprime': [['src/impression/retoursLot.js', " || c.etape !== 'a-deposer' || c.depassee === true) continue;", " || c.etape !== 'a-deposer') continue;"]],
  'note-ambre': [['src/natif/ecrans/Ventes.jsx', 'titre={n.texte} lignes={2} ton="neutre"', 'titre={n.texte} lignes={2} ton="ambre"']],
  'escrow-valeurs-gardees': [['vinted-sync-extension/background.js', "    out.push(`${pre || '(racine)'}:${x === null ? 'null' : typeof x}`);", "    out.push(`${pre || '(racine)'}:${x === null ? 'null' : typeof x}=${String(x)}`);"]],
  'escrow-sans-certitude': [['vinted-sync-extension/background.js', " && typeof el.status === 'string' && el.status.trim() !== ''", ''], ['vinted-sync-extension/background.js', "    const ok = RE_ID_ESCROW.test(String(el.transaction_id == null ? '' : el.transaction_id))", "    const ok = true || RE_ID_ESCROW.test(String(el.transaction_id == null ? '' : el.transaction_id))"]],
  'escrow-complete-ecrase': [['vinted-sync-extension/background.js', "      await storeHarvestRow(uid, type, { my_orders: c[type] }, domain || 'www.vinted.fr');", "      await storeHarvestRow(uid, type, { my_orders: c[type], pagination: parsed.pagination }, domain || 'www.vinted.fr');"]],
  'escrow-non-capte': [['vinted-sync-extension/inject.js', "type: 'escrow_orders' },", "type: 'escrow_orders_x' },"]],
};
if (process.argv.includes('--prouve')) { prouver(__filename, R, MUTATIONS, ['vinted-sync-extension']); return; }

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (m, f) => { try { await f(); } catch (e) { dit(false, m + ' — le contrôle a pu s’exécuter', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ').slice(0, 300)); } };
const importer = (p) => import('file://' + path.join(R, p));
const J = (x) => JSON.stringify(x);
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');

// Inventé : deux comptes, trois ventes au bordereau récent.
const UID = '111', AUTRE = '222';
const TX_ENVOI = '24000000001', TX_PARTIE = '24000000002', TX_AUTRE = '24000000003';
const jourAvant = (j) => new Date(Date.now() - j * 86400000).toISOString();
const bord = (uid, tx, suivi) => ({ uid, type: 'bordereau', transaction: tx, suivi, suiviPdf: suivi, transporteur: 'mondialrelay', transporteurPdf: 'mondialrelay', receivedAt: jourAvant(1), numero: '9' });
// La forme MESURÉE du détail (côté vendeur), valeurs inventées.
const detail = (tx, ss, s = 230) => ({ transaction: { id: Number(tx), user_side: 'seller', status: s, status_title: 'Le paiement a été validé', item_id: 1,
  status_updated_at: '2026-11-30T10:00:00+01:00', shipment: { status: ss, status_title: ss === 310 ? 'La livraison n\'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais' : 'Bordereau envoyé au vendeur', status_updated_at: '2026-12-01T09:30:00+01:00' } } });

(async () => {
  // ── E : le vrai fond de l'extension ──
  const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
  const SRC = path.join(R, 'vinted-sync-extension', 'background.js');
  const lignes = () => ({
    [`email_bord_${TX_ENVOI}`]: bord(UID, TX_ENVOI, '40000001'),
    [`email_bord_${TX_PARTIE}`]: bord(UID, TX_PARTIE, '40000002'),
    [`email_bord_${TX_AUTRE}`]: bord(AUTRE, TX_AUTRE, '40000003'),
    [`harvest_${UID}_txn_${TX_PARTIE}`]: { type: 'transaction', uid: UID, capturedAt: jourAvant(1), payload: detail(TX_PARTIE, 400, 230) },
  });
  const vintedDe = (liste) => (req) => {
    if (/^\/api\/v2\/my_orders/.test(req.chemin)) return { status: liste, body: liste === 404 ? { code: 404 } : {} };
    const m = /^\/api\/v2\/transactions\/(\d+)$/.exec(req.chemin);
    if (m) return { status: 200, body: detail(m[1], 310) };
    return { status: 404, body: {} };
  };
  await essaie('E1', async () => {
    const f = faireFond({ src: SRC, lignes: lignes(), vinted: vintedDe(404), connecte: UID });
    const r = await f.ctx.rafraichirVentes(UID);
    const ecrit = f.lignes[`harvest_${UID}_txn_${TX_ENVOI}`];
    const ss = ecrit && ecrit.payload && ecrit.payload.transaction && ecrit.payload.transaction.shipment && ecrit.payload.transaction.shipment.status;
    const chemins = f.j.vinted.map((x) => x.methode + ' ' + x.chemin.split('?')[0]);
    dit(!!ecrit && ss === 310 && r && r.ecrit === true, 'E1 liste en 404 ⇒ le DÉTAIL de la vente à envoyer est relu et rangé (`harvest_{uid}_txn_{n°}`, shipment.status lu)', J({ r, ss, chemins }));
    dit(!chemins.some((c) => c.includes(TX_PARTIE)) && !chemins.some((c) => c.includes(TX_AUTRE)), 'E2 ni la vente déjà partie (400), ni la vente d’un AUTRE compte ne sont demandées', J(chemins));
    const reqTx = f.j.vinted.find((x) => x.chemin === `/api/v2/transactions/${TX_ENVOI}`);
    const ent = (reqTx && reqTx.entetes) || {};
    dit(!!reqTx && reqTx.methode === 'GET' && !Object.keys(ent).some((k) => /^authorization$/i.test(k)) && reqTx.credentials === 'include', 'E3 le détail part de la PAGE (GET, cookies, sans Authorization) — la forme de la page', J({ m: reqTx && reqTx.methode, cred: reqTx && reqTx.credentials, h: Object.keys(ent) }));
    const avant = f.j.vinted.length;
    await f.ctx.rafraichirVentes(UID);
    const apres = f.j.vinted.slice(avant).map((x) => x.chemin.split('?')[0]);
    dit(!apres.some((c) => /my_orders/.test(c)) && !apres.some((c) => c.includes(TX_ENVOI)), 'E4 juste après : la liste en 404 n’est pas redemandée, le détail relu il y a moins de 2 h non plus', J(apres));
  });
  await essaie('E5', async () => {
    const f = faireFond({ src: SRC, lignes: lignes(), vinted: vintedDe(429), connecte: UID });
    await f.ctx.rafraichirVentes(UID);
    dit(!f.j.vinted.some((x) => /transactions\//.test(x.chemin)), 'E5 Vinted freine (429) ⇒ aucun détail ne part', J(f.j.vinted.map((x) => x.chemin)));
  });
  await essaie('E6', async () => {
    const f = faireFond({ src: SRC, lignes: lignes(), connecte: UID, vinted: (req) => (/my_orders/.test(req.chemin) ? { status: 404, body: {} } : /transactions\//.test(req.chemin) ? { status: 200, body: detail('24000000099', 310) } : { status: 404, body: {} }) });
    await f.ctx.rafraichirVentes(UID);
    dit(!f.lignes[`harvest_${UID}_txn_${TX_ENVOI}`] && !f.lignes[`harvest_${UID}_txn_24000000099`], 'E6 un détail rendu sous un AUTRE n° n’est jamais rangé (l’identité prime)', J(Object.keys(f.lignes).filter((k) => /_txn_/.test(k))));
  });

  // ── S : la nouvelle liste de la page (`escrow-orders`), captée en passant ──
  await essaie('S', async () => {
    const URL_ESCROW = 'https://www.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders?type=sold&page=1&per_page=20';
    // Une réponse PLAUSIBLE (forme jamais captée chez lui) : des champs personnels à côté des champs connus.
    const SECRETS = ['acheteur_secret', 'secret@exemple.fr', '12 rue Secrète', 'Baskets du banc', '24000000011', '7000000001', '35999'];
    const certaine = { escrow_orders: [{ transaction_id: 24000000011, item_id: 7000000001, status: 'Bordereau d’envoi envoyé', title: 'Baskets du banc', current_user_side: 'seller',
      price: { amount: '40.0', currency_code: 'EUR' }, buyer: { login: 'acheteur_secret', email: 'secret@exemple.fr' }, address: { line1: '12 rue Secrète', postal_code: '35999' } }], pagination: { total_entries: 1, total_pages: 1 } };
    const ancienne = { type: 'orders_sold', uid: UID, capturedAt: jourAvant(9), nItems: 1, payload: { my_orders: [{ transaction_id: 23000000000, title: 'Ancienne', status: 'Commande finalisée', item_id: 6000000000 }] } };
    const f = faireFond({ src: SRC, lignes: { [`harvest_${UID}_orders_sold`]: ancienne }, connecte: UID, vinted: () => ({ status: 404, body: {} }) });
    await f.ctx.storeHarvest('www.vinted.fr', 'escrow_orders', null, JSON.stringify(certaine), URL_ESCROW);
    await new Promise((r) => setTimeout(r, 30));
    const forme = f.lignes[`harvest_${UID}_forme_escrow_orders`];
    const texte = JSON.stringify(forme || {});
    dit(!!forme && Array.isArray(forme.forme) && forme.forme.some((x) => /escrow_orders:liste\[1\]/.test(x)) && forme.forme.some((x) => /buyer\.login:string/.test(x)), 'S1 la FORME de la liste est rangée (chemins, types, longueurs)', J(forme && forme.forme && forme.forme.slice(0, 6)));
    dit(!!forme && !SECRETS.some((v) => texte.includes(v)) && /type=sold/.test(texte), 'S2 rien de personnel dans la ligne de forme (ni pseudo, ni e-mail, ni adresse, ni titre, ni n°)', SECRETS.filter((v) => texte.includes(v)).join(',') || 'aucune valeur');
    const os = f.lignes[`harvest_${UID}_orders_sold`];
    const txs = ((os && os.payload && os.payload.my_orders) || []).map((o) => String(o.transaction_id));
    dit(txs.includes('24000000011') && txs.includes('23000000000'), 'S3 champs connus et certains (n°, état texte, annonce, côté) ⇒ FUSIONNÉE dans les ventes, sans rien effacer', J(txs));
    const incertaine = { escrow_orders: [{ transaction_id: 24000000012, status: 230, item: { id: 7000000002 }, current_user_side: 'seller', buyer: { login: 'acheteur_secret' } }] };
    const g = faireFond({ src: SRC, lignes: { [`harvest_${UID}_orders_sold`]: ancienne }, connecte: UID, vinted: () => ({ status: 404, body: {} }) });
    await g.ctx.storeHarvest('www.vinted.fr', 'escrow_orders', null, JSON.stringify(incertaine), URL_ESCROW);
    await new Promise((r) => setTimeout(r, 30));
    const os2 = g.lignes[`harvest_${UID}_orders_sold`];
    dit(!!g.lignes[`harvest_${UID}_forme_escrow_orders`] && J(os2) === J(ancienne), 'S4 forme incertaine (état en nombre, aucun item_id) ⇒ la forme SEULE, les ventes rangées intactes');
    const inj = lire('vinted-sync-extension/inject.js');
    dit(/escrow-orders\\\/api\\\/v\\d\+\\\/current-user\\\/escrow-orders[^\n]*type: 'escrow_orders'/.test(inj) && /h\.type === 'escrow_orders' && \(String\(method\)\.toUpperCase\(\) !== 'GET'/.test(inj), 'S5 la page la capte en passant (GET réussi seulement, aucune requête de plus)');
  });

  // ── R : la règle ──
  const V = await importer('api/_lib/depart-vente.js');
  await essaie('R', async () => {
    // (3 déc.) Le dépôt APRÈS la vente (jourAvant(1)) : une date fixe du 1er déc. tombait « avant la vente » dès le 3 déc.
    const lignesTx = [
      { tx: TX_ENVOI, side: 'seller', ss: '310', su: jourAvant(0.5), cap: new Date().toISOString() },
      { tx: '24000000004', side: 'seller', ss: '230', su: '', cap: new Date().toISOString() },
      { tx: '24000000005', side: 'buyer', ss: '400', su: '', cap: new Date().toISOString() },
      { tx: '24000000006', side: 'seller', ss: '500', su: '', cap: new Date().toISOString() },
    ];
    const ex = V.expedieesParVinted(lignesTx);
    dit(ex instanceof Map && ex.has(TX_ENVOI) && !ex.has('24000000004') && !ex.has('24000000005') && !ex.has('24000000006'), 'R1 Vinted dit parti seulement côté VENDEUR, à 300/310/350/400/600 (230 bordereau, 500, côté acheteur ⇒ rien)', J([...(ex || new Map()).keys()]));
    const b = { transaction: TX_ENVOI, suivi: '40000001', suiviPdf: '40000001', transporteur: 'mondialrelay', receivedAt: jourAvant(1) };
    // Le transporteur dit seulement « en préparation » (la forme lue le 1er déc. : etat en_route, detail prepare, aucune prise en charge).
    const departs = new Map([['40000001', { suivi: '40000001', carrier: 'mondialrelay', etat: 'en_route', detail: 'prepare', priseAt: null, essaiRes: 'ok' }]]);
    const sans = V.ventesPartiesParPreuve({ bordsParTx: { [TX_ENVOI]: b }, departs });
    const avec = V.ventesPartiesParPreuve({ bordsParTx: { [TX_ENVOI]: b }, departs, expediees: ex });
    const r = avec.get(TX_ENVOI);
    dit(!sans.has(TX_ENVOI) && r && r.type === 'vinted' && /Vinted/.test(r.phrase), 'R2 « en préparation » chez le transporteur, expédiée chez Vinted ⇒ la vente est PARTIE (type vinted)', J({ sans: [...sans.keys()], r }));
    dit(V.etapeEnvoiVente({ aExpedier: true, raison: r, pret: true }) === 'parti' && V.compterEnvois([V.etapeEnvoiVente({ aExpedier: true, raison: r, pret: true })]).aEnvoyer === 0, 'R3 elle sort de « à envoyer » et de « à imprimer »');
    const ext = /const ETATS_ENVOI_PARTI_EXT = (\[[^\]]*\]);/.exec(lire('vinted-sync-extension/background.js'));
    dit(!!ext && J(JSON.parse(ext[1].replace(/'/g, '"'))) === J([...V.ETATS_ENVOI_PARTI]), 'R4 la recopie de l’extension est la MÊME liste que la règle', ext && ext[1]);
  });

  // ── A : l'app ──
  await essaie('A', async () => {
    const E = await importer('src/expedieesVinted.js');
    let requete = '';
    const res = await E.lireEnvoisVinted([TX_ENVOI], async (q) => { requete = q; return [{ id: `harvest_${UID}_txn_${TX_ENVOI}`, side: 'seller', ss: '310', su: '2026-12-01T09:30:00+01:00', cap: new Date().toISOString() }]; });
    dit(res && res.expediees.has(TX_ENVOI) && E.detailVenteFrais(res, TX_ENVOI, 24 * 3600000) && !/select=data(&|$|,)/.test(requete) && /shipment->>status/.test(requete), 'A1 l’app lit le détail en SCALAIRES (jamais select=data), Vinted dit partie, relu < 24 h', requete.slice(0, 160));
    const pasSu = await E.lireEnvoisVinted([TX_ENVOI], async () => null);
    dit(pasSu === null, 'A2 lecture ratée ⇒ null (pas su), jamais « aucune »');
    const C = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
    dit(/expediees:\s*envoisVinted\s*&&\s*envoisVinted\.expediees instanceof Map/.test(C) && /detailVenteFrais\(envoisVinted,\s*o\.transaction_id/.test(C) && /h >= 48 \? tr\('bd\.ac\.jours'/.test(C), 'A3 Ventes : la règle reçoit le détail, « Vinted pas relu » le regarde, « 238 h » se dit en jours');
    const langues = ['fr', 'en', 'es', 'it', 'de'].map((l) => lire(`src/i18n/langues/${l}/envois.js`));
    dit(langues.every((t) => /"envois\.aConfirmer": "[^"]*\{depuis\}[^"]*"/.test(t) && !/"envois\.aConfirmer": "[^"]*\{heures\}/.test(t)), 'A4 la phrase « à confirmer » prend {depuis} dans les 5 langues');
  });

  // ── C : Mondial Relay, codes postaux hors de France ──
  await essaie('C', async () => {
    const D = await importer('api/_lib/depart-colis.js');
    const L = await importer('api/_lib/transporteurs-lecture.js');
    // La DISPOSITION de l'étiquette mesurée (texte du PDF), mots et numéros inventés.
    const texte = 'D - 00 0000 R 23999 VILLEA RUEB 1 / 1 Expediteur Le 7000 1 / 1 Colis N° EXPED (A) 28/11/2026 0.50 kg Destinataire\nFR-35000 VILLEC 24/7 Point Relais 1 6511 KX NIJMEGEN NL\n24R C / R09 24R';
    const cps = D.cpsDeLEtiquette(texte);
    dit(cps.includes('6511KX') && cps.includes('6511') && !cps.includes('0000') && !cps.includes('7000'), 'C1 le code postal du point relais aux Pays-Bas (4 chiffres + 2 lettres) est lu ; ni « 0000 » ni un nombre suivi d’un chiffre', J(cps));
    const ancienne = D.departDeMeta({ id: 'depart_mondialrelay_40000009', suivi: '40000009', carrier: 'mondialrelay', cpsPdf: '23999,35000', cpsRefuses: '23999,35000', cpsLu: jourAvant(3), essai: jourAvant(3), essaiRes: 'cp-inconnu', essais: 2 });
    dit(D.mrSansCodePostal(ancienne) === false && Number.isFinite(D.prochainEssaiDepart(ancienne)), 'C2 une étiquette lue AVANT la règle (tous ses codes refusés) n’est plus « sans code postal » pour toujours : relue', J({ sans: D.mrSansCodePostal(ancienne), quand: D.prochainEssaiDepart(ancienne) }));
    const ajour = D.departDeMeta({ id: 'depart_mondialrelay_40000009', suivi: '40000009', carrier: 'mondialrelay', cpsPdf: '23999,35000,6511KX', cpsRefuses: '23999,35000,6511KX', cpsLu: jourAvant(1), cpsV: D.CPS_REGLE_V, achLu: jourAvant(1) });
    // (4 déc.) « plus rien à essayer » exige AUSSI l'adresse de l'acheteur cherchée (`achLu`) : sans elle, la ligne n'est pas close.
    const sansAdresse = D.departDeMeta({ id: 'depart_mondialrelay_40000009', suivi: '40000009', carrier: 'mondialrelay', cpsPdf: '23999,35000,6511KX', cpsRefuses: '23999,35000,6511KX', cpsLu: jourAvant(1), cpsV: D.CPS_REGLE_V });
    dit(D.mrSansCodePostal(ajour) === true && D.mrSansCodePostal(sansAdresse) === false && D.cpDepartMr({ ...ajour, cpsRefuses: '23999,35000' }).cp === '6511KX', 'C3 relue par la règle d’aujourd’hui : le code suivant est essayé, plus rien (étiquette ET adresse de l’acheteur cherchées) ⇒ aucune requête', J(D.cpDepartMr({ ...ajour, cpsRefuses: '23999,35000' })));
    dit(/CodePostal=6511KX$/.test(String(L.urlTransporteur('mondialrelay', '40000009', '6511KX') || '')) && L.urlTransporteur('mondialrelay', '40000009', '0000') === null, 'C4 la requête à Mondial Relay accepte ce code (jamais un code hors forme)');
  });

  // ── P : bons de retour ──
  await essaie('P', async () => {
    const RL = await importer('src/impression/retoursLot.js');
    const carte = (tx, depassee) => ({ tx, pdf: true, etape: 'a-deposer', rembourse: { etat: 'non' }, depassee, titre: 'Article', num: '' });
    const l = RL.lignesRetoursLot({ etat: 'lu', cartes: [carte('9501', true), carte('9502', false)] });
    dit(l.length === 1 && l[0].tx === '9502', 'P1 un bon de retour dont la date limite est passée ne s’imprime plus ; un bon valable reste', J(l.map((x) => x.tx)));
  });

  // ── U : le détail d'une vente ──
  await essaie('U', async () => {
    const T = sansCommentaires(lire('src/natif/ecrans/Ventes.jsx'));
    dit(/titre=\{n\.texte\} lignes=\{2\} ton="neutre"/.test(T) && /String\(e\.valeur\)\.length > 14 \? e\.valeur : ''/.test(T), 'U1 aucune note en ambre ; une valeur longue (« Mondial Relay · n° ») passe sous « Bordereau », jamais coupée');
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
