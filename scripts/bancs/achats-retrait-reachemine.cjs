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
//    R9 un achat au point dont seul le TRANSPORTEUR de SON n° nomme le point (« Tabac du Banc », disponible) : la carte prend ce nom.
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
    { transaction_id: 9811003, conversation_id: 'c-banc-dt', title: 'Écharpe banc rayée', price: { amount: '9.0', currency_code: 'EUR' }, status: DEPOSE, transaction_user_status: 'needs_action', date: iso(MS - 4 * 24 * H), photo: null },
  ];
  const rows = [
    { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: achats } } },
    { id: `harvest_${UID}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: [] } } },
    { id: 'panel_colis_relais', data: { [TX]: { tx: TX, conv: CONV, code: '', lieu: CONSIGNE, at: iso(dispoVinted + 10 * 60e3), arriveLe: iso(dispoVinted), titre: TITRE, qr: '' } } },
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
  const CAS = (process.env.CAS || '').split(',');
  if (CAS.includes('vc')) rows.push({ id: `email_track_autre_conv-${CONV}`, data: { type: 'suivi', carrier: 'autre', suivi: '', status: 'available', statusLabel: 'Arrivé au point relais (Vinted)', subject: `Commande mise à jour pour ${TITRE}`, receivedAt: iso(dispoVinted + 5 * 60e3), emailAt: iso(dispoVinted + 5 * 60e3), arriveLe: iso(dispoVinted), code: null, lieu: CONSIGNE, limite: null, consigne: false, conv: CONV, source: 'vinted-commande', forme: 'mise-a-jour', cleLigne: `email_track_autre_conv-${CONV}`, artTitle: TITRE, account: 'compte_a' } });
  if (CAS.includes('ev')) rows.push({ id: `email_track_vinted_${N}`, data: { type: 'suivi', carrier: 'vinted', suivi: N, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `${TITRE} a été livré`, receivedAt: iso(dispoVinted + 5 * 60e3), emailAt: iso(dispoVinted + 5 * 60e3), arriveLe: iso(dispoVinted), code: null, code2: null, lieu: CONSIGNE, limite: null, consigne: true, artTitle: TITRE, account: 'compte_a', qrB64: null, qrType: null, qrUrl: null } });
  if (CAS.includes('tr')) rows.push({ id: `transp_chronopost_${N}`, data: { v: 1, rev: 1, carrier: 'chronopost', suivi: N, etat: 'disponible', fini: false, detail: null, etatAt: iso(mailChrono - H), libelle: 'Colis disponible en agence', lieuNom: process.env.TR_LIEU || 'CONSIGNE PICKUP EPICERIE BANC', lieuVille: 'VILLEBANC', lieuCp: '35999', lieuRue: '', pointId: '', limite: null, limiteSure: false, lu: iso(MS - H), source: 'serveur', essai: iso(MS - 600e3), essaiRes: 'ok', essais: 0, voie: 'cp-ws2', evenements: [] } });
  if (CAS.includes('transit')) Object.assign(rows.find((r) => r.id === `email_track_chronopost_${N}`).data, { status: 'transit', statusLabel: 'En transit', subject: 'Votre colis a été réacheminé', relaisChange: true, arriveLe: undefined });
  if (CAS.includes('sansnum')) { const r = rows.find((x) => x.id === `harvest_${UID}_suivi_${TX}`); r.data.suivi = null; }
  if (CAS.includes('code')) Object.assign(rows.find((r) => r.id === `email_track_chronopost_${N}`).data, { code: '771234', consigne: true });
  const main = [{ id: 'main', data: { vinted_dark: true, vinted_accounts_hidden: [], vinted_pickup_done: {}, vinted_ship_done: {}, vrm_colis_collected: [], vrm_colis_collected_at: {} } }];
  return { accounts, rows, main };
}

const lire = (pg) => pg.evaluate(([n, tx]) => {
  const av = document.querySelector('[data-av]');
  const txt = (e) => (e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : '');
  const rangees = [...document.querySelectorAll('[data-av] [data-av-rangee]')].map((r) => ({ cle: r.getAttribute('data-av-rangee'), tx: r.getAttribute('data-av-rangee-tx') || '', compte: r.getAttribute('data-av-compte'),
    point: (r.closest('[data-av-point]') || { getAttribute: () => '' }).getAttribute('data-av-point-nom') || '', texte: txt(r).slice(0, 220), reach: (r.querySelector('[data-av-reachemine]') || { getAttribute: () => '' }).getAttribute('data-av-reachemine') || '' }));
  const tuiles = [...document.querySelectorAll('[data-av] [data-av-tuile]')].map((r) => ({ cle: r.getAttribute('data-av-tuile'), cat: r.getAttribute('data-av-cat'), texte: txt(r).slice(0, 200) }));
  const points = [...document.querySelectorAll('[data-av] [data-av-point]')].map((p) => ({ nom: p.getAttribute('data-av-point-nom'), texte: txt(p).slice(0, 300) }));
  return { retirer: av && av.getAttribute('data-av-retirer'), aVerifier: av && av.getAttribute('data-av-a-verifier'), rangees, tuiles, points, page: txt(document.querySelector('[data-av]')).slice(0, 1500) };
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
        const r9 = m.rangees.find((x) => x.tx === '9811006' || /Gants banc/.test(x.texte));
        J.dit(vue, 'R9 le point nommé par le transporteur de SON n° nomme la carte', !!r9 && /Tabac du Banc/i.test(r9.point), r9 ? JSON.stringify(r9) : JSON.stringify(m.points.map((p) => p.nom)));
        const r8 = m.rangees.find((x) => x.tx === '9811003' || /Écharpe banc/.test(x.texte));
        J.dit(vue, 'R8 le point lu sur l’expédition de SA commande nomme la carte (jamais « Point relais inconnu »)', !!r8 && /Banc Paysage/i.test(r8.point) && !/inconnu/i.test(r8.point), r8 && JSON.stringify(r8));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}.png`) });
        // Le comptoir : ouvrir la rangée.
        if (r) {
          await pg.locator(`[data-av-rangee="${r.cle}"]`).first().click().catch(() => {});
          await pg.waitForSelector('[data-gc]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(600);
          const f = await pg.evaluate(() => { const g = document.querySelector('[data-gc]'); return g ? { t: (g.innerText || '').replace(/\s+/g, ' ').slice(0, 900), qr: !!g.querySelector('[data-gc-diapo] img[data-stream-image="code"]'), geste: (g.querySelector('[data-gc-geste]') || { getAttribute: () => '' }).getAttribute('data-gc-geste') } : { t: '', qr: false, geste: '' }; });
          console.log('COMPTOIR', JSON.stringify(f));
          J.dit(vue, 'R4 l’agence : « accueil », jamais « casier » ni « comptoir »', f.geste === 'agence' && /accueil/i.test(f.t) && !/casier|consigne|comptoir/i.test(f.t), f.t.slice(0, 300));
          J.dit(vue, 'R5 le QR de l’e-mail Chronopost est montré', f.qr, f.t.slice(0, 120));
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-comptoir.png`) });
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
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
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `achats-retrait-reachemine-${vue}-termines.png`) });
        J.dit(vue, 'aucune erreur d’app', !Jp.erreurs.filter((e) => /pageerror/.test(e)).length, Jp.erreurs.join(' | ').slice(0, 300));
      } finally { await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(J.fin(SHOTS || null) ? 1 : 0);
})();
