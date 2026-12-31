require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Banc : UN COLIS VINTED GO, DEUX E-MAILS, ET LA CARTE « COLIS » SANS TRANSPORTEUR NI QR (31 déc., capture iPhone de Julien,
//  Achats → À retirer : « j'ai simplement eu le code de retrait mais je n'ai pas eu le détail. Le transporteur, je ne sais pas si
//  c'était Vinted Go […] et en plus j'ai pas eu le QR code »).
//  Base INVENTÉE (dépôt public) à la forme MESURÉE le 31 déc. (lecture seule, projections ; docs/passation/historique-colis-retraits.md) :
//   · l'e-mail Vinted « Commande mise à jour pour <titre> » forme « ici » (« Ta commande t'attend ici : <Enseigne>, <rue>, <CP> <Ville>.
//     Utilise le code <lettre + 5 chiffres> ») — `email_track_autre_conv-<uuid>`, carrier 'autre', AUCUN n°, conv, consigne, pas de limite ;
//   · 14 min plus tard, l'e-mail Vinted Go « Libère de la place dans la consigne… #<n° 16 chiffres> » — `email_track_vinted_<n°>`, le MÊME
//     code, le QR hébergé `p.vintedgo.com/public/v1/qr_codes/<n°>:<code>:<signature>` (http), lieu « Consigne Vinted Go, <Enseigne>,
//     <lieu-dit> », limite LUE ;
//   · le suivi Vinted Go de CE n° (`transp_vinted_<n°>` : disponible, `limiteAt`, ville, `pointId`, ni rue ni code postal) ;
//   · l'achat (« Mes commandes ») : SA conversation = celle de l'e-mail ; encore « expédiée » côté Vinted ; et la ligne de suivi de
//     l'extension (`harvest_{uid}_suivi_{tx}` : CE n°, VINTEDGO-SHOP-FR).
//  Toutes les identités se tiennent (conversation ⇒ achat ⇒ n° ⇒ e-mail Vinted Go ⇒ code) : la carte DOIT dire Vinted Go, le titre
//  et la photo de l'achat, et montrer le QR fourni par Vinted Go. Témoin (§5, esprit d'audit-identite) : un AUTRE achat au MÊME titre,
//  au même point, sans aucune identité commune ⇒ jamais nommé sur cette carte.
//  Jugé sur les data-* RENDUS de la vitrine d'Achats (390 tactile, sombre ; 1512 aussi). `SHOTS=dossier` (captures à regarder).
//  `BANC_URL` (serveur de développement) ou `BANC_DIST`.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-retrait-vinted-go-ici');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1400) : '')); } return c; };
const MS = Date.now(), M = 60000, H = 3600000, J = 86400000;
const iso = (ms) => new Date(MS + ms).toISOString();
const jourParis = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const UID = '4242';
B.VUES['t390-sombre'] = { W: 390, H: 860, t: true, s: true }; B.VUES['t390'] = { W: 390, H: 860, t: true, s: false };
const N = '1799000000000731';                 // le n° Vinted Go (16 chiffres, la forme mesurée), inventé
const CODE = 'K40731';                         // lettre + 5 chiffres (la forme mesurée), inventé
const SIG = 'ab'.repeat(32);                   // la signature de 64 caractères hexadécimaux
const ENSEIGNE = 'Super Banc', RUE = 'Rue Essais', CP = '35999', VILLE = 'Saint-Essai-sur-Banc', LIEUDIT = RUE;   // la forme mesurée : « A A, A A, 99999 A-A-A-A » et « Consigne Vinted Go, A A, A A » (la rue sans numéro)
const TITRE = 'Veste en jean fictive Trucker M';
const TX = 99500001, TX_TEMOIN = 99500002;
const conv = (tx) => `0000bbbb-0000-4000-8000-${String(tx).padStart(12, '0')}`;
const photoDe = (tx) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="hsl(${tx % 360} 45% 55%)"/><text x="60" y="70" font-size="20" text-anchor="middle">${tx}</text></svg>`);
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';   // 1×1, ne code rien
const EXPEDIE = "Commande expédiée et en cours d'acheminement ! ";
// complet : les deux e-mails, le suivi ; avant-vg : LA CAPTURE DE JULIEN — l'e-mail Vinted est là, celui de Vinted Go pas encore (14 min),
// le serveur suit déjà le n° que Vinted donne à l'achat ; seul : l'e-mail Vinted seul, aucun n° nulle part.
const SCENARIOS = String(process.env.SCENARIOS || 'complet,avant-vg,seul').split(',');
function base(sombre, scen) {
  const accounts = [{ id: 1, vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', updated_at: iso(-H), created_at: iso(-900 * H) }];
  const cap = iso(-H);
  const achat = (tx, prix) => ({ transaction_id: tx, conversation_id: conv(tx), title: TITRE, price: { amount: prix, currency_code: 'EUR' }, status: EXPEDIE,
    transaction_user_status: 'waiting', date: iso(-3 * J), photo: { url: photoDe(tx) } });
  const rows = [
    { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: [achat(TX, '23.50'), achat(TX_TEMOIN, '19.00')] } } },
    { id: `harvest_${UID}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: [] } } },
  ];
  // La ligne de suivi de l'extension (« journey ») : CE n° pour CETTE transaction.
  if (scen !== 'seul') rows.push({ id: `harvest_${UID}_suivi_${TX}`, data: { n: 6, v: 1, tx: String(TX), suivi: N, source: 'journey', capturedAt: iso(-90 * M), transporteur: 'VINTEDGO-SHOP-FR',
    suivisVinted: N, transporteursVinted: 'VINTEDGO-SHOP-FR', suiviCourant: N, suivisLusAt: iso(-90 * M), livraison: 'point', relaisNom: ENSEIGNE,
    dernier: { t: 'Colis en transit', at: iso(-20 * H), code: 'in_transit' } } });
  // (1) l'e-mail Vinted « Commande mise à jour pour … » forme « ici » : SA conversation, le code, aucun n°, pas de limite.
  const cle = `email_track_autre_conv-${conv(TX)}`;
  rows.push({ id: cle, data: { type: 'suivi', carrier: 'autre', suivi: '', source: 'vinted-commande', forme: 'ici', conv: conv(TX), cleLigne: cle,
    status: 'available', statusLabel: 'Arrivé au point relais (Vinted)', subject: `Commande mise à jour pour ${TITRE}`, receivedAt: iso(-35 * M), emailAt: iso(-35 * M), arriveLe: iso(-35 * M),
    lieu: `${ENSEIGNE}, ${RUE}, ${CP} ${VILLE}`, code: CODE, code2: null, limite: null, consigne: true, qrB64: null, qrType: null, qrUrl: null, artTitle: TITRE, account: 'compte_banc' } });
  if (scen === 'complet') {
    // (2) 14 min plus tard, l'e-mail Vinted Go de la consigne : CE n°, le MÊME code, le QR hébergé, la limite LUE.
    rows.push({ id: `email_track_vinted_${N}`, data: { type: 'suivi', carrier: 'vinted', suivi: N, status: 'available', statusLabel: 'Arrivé au point de retrait',
      subject: `Libère de la place dans la consigne : récupère ton colis sans attendre ! #${N}`, receivedAt: iso(-21 * M), emailAt: iso(-21 * M),
      lieu: `Consigne Vinted Go, ${ENSEIGNE}, ${LIEUDIT}`, code: CODE, code2: null, limite: jourParis(MS + 6 * J), consigne: true,
      qrB64: null, qrType: null, qrUrl: `http://p.vintedgo.com/public/v1/qr_codes/${N}:${CODE}:${SIG}?email_code=abc&amp;time=2026-12-31T13%3A30%3A33Z`, artTitle: null, account: 'compte_banc' } });
  }
  // (3) le suivi Vinted Go de CE n° (lu par le serveur dès que l'extension a lu le n° de l'achat, AVANT l'e-mail Vinted Go) :
  // disponible, limite à l'heure, la ville seule, son pointId.
  if (scen !== 'seul') {
    rows.push({ id: `transp_vinted_${N}`, data: { v: 1, rev: 1, lu: iso(-10 * M), etat: 'disponible', fini: false, voie: 'vg-v3', suivi: N, etatAt: iso(-36 * M), lieuCp: '', lieuRue: '', lieuNom: '', lieuVille: VILLE,
      pointId: 'VG-BANC-0001', limite: jourParis(MS + 7 * J), limiteAt: iso(7 * J), limiteSure: true, source: 'serveur', carrier: 'vinted', libelle: 'Le colis est prêt à être retiré en consigne',
      essai: iso(-600e3), essaiRes: 'ok', essais: 0, evenements: [] } });
  }
  return { accounts, rows, main: [{ id: 'main', data: { vinted_dark: !!sombre, vinted_accounts_hidden: [], vinted_pickup_done: {}, vinted_ship_done: {} } }] };
}
const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; };
  const cartes = [...document.querySelectorAll('[data-av-rangee]')].filter(vis).map((c) => ({
    cle: c.getAttribute('data-av-rangee'), code: c.getAttribute('data-av-rangee-code') || '', tx: c.getAttribute('data-av-rangee-tx') || '',
    titre: ((c.querySelector('[data-av-titre]') || {}).textContent || '').trim(), photo: c.getAttribute('data-av-photo') || '',
    logo: [...c.querySelectorAll('[data-av-logo]')].map((e) => e.getAttribute('data-av-logo')).filter(Boolean),
    qr: !!c.querySelector('[data-av-qr] img'), qrSrc: ((c.querySelector('[data-av-qr] img') || {}).getAttribute ? (c.querySelector('[data-av-qr] img') || { getAttribute: () => '' }).getAttribute('src') : ''),
    transpPasSu: !!c.querySelector('[data-av-transp-pas-su]'), aRelier: c.querySelector('[data-av-a-relier]') ? c.querySelector('[data-av-a-relier]').getAttribute('data-av-a-relier') : null,
    vinted: c.querySelector('[data-av-ouvrir-vinted]') ? c.querySelector('[data-av-ouvrir-vinted]').getAttribute('href') : null,
    carte: c.querySelector('[data-av-voir-carte]') ? c.querySelector('[data-av-voir-carte]').getAttribute('href') : null,
    date: (c.querySelector('[data-av-date-bloc]') || { getAttribute: () => '' }).getAttribute('data-av-date-bloc'), vintedH: (() => { const a = c.querySelector('[data-av-ouvrir-vinted]'); return a ? a.getBoundingClientRect().height : 0; })(),
    texte: c.innerText.replace(/\s+/g, ' ').slice(0, 300) }));
  return { cartes, points: [...document.querySelectorAll('[data-av-point]')].filter(vis).length };
});

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const ici = process.env.BANC_URL || ICI;
  try {
    for (const SCEN of SCENARIOS) for (const vue of (process.env.VUES ? process.env.VUES.split(',') : ['t390-sombre'])) {
      console.log(`\n── le colis Vinted Go « ici » · ${SCEN} · ${vue}`);
      const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, base(B.VUES[vue].s, SCEN));
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
      // Le QR hébergé par Vinted Go : servi ici par une image inventée (rien ne sort ; la dernière route posée passe en premier).
      await pg.route(/^https?:\/\/p\.vintedgo\.com\//i, (r) => r.fulfill({ status: 200, contentType: 'image/png', body: Buffer.from(PNG, 'base64') }));
      try {
        await B.demarrer(pg, ici, 'achats');
        await pg.waitForSelector('[data-av]', { timeout: 90000 }).catch(() => {});
        await pg.waitForFunction((c) => [...document.querySelectorAll('[data-av-rangee]')].some((e) => (e.getAttribute('data-av-rangee-code') || '').replace(/\s/g, '') === c), CODE, { timeout: 90000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const m = await lire(pg);
        await pg.screenshot({ path: path.join(SHOTS, `vgici-${SCEN}-${vue}.png`) }).catch(() => {});
        const el = await pg.$(`[data-av-rangee-code="${CODE}"]`);
        if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(400); await el.screenshot({ path: path.join(SHOTS, `vgici-${SCEN}-${vue}-carte.png`) }).catch(() => {}); }
        const ce = m.cartes.filter((c) => c.code.replace(/\s/g, '') === CODE);
        const x = ce[0] || { logo: [], titre: '', photo: '', qrSrc: '', texte: '' };
        const lien = `https://www.vinted.fr/inbox/${conv(TX)}`;
        dit(ce.length === 1, `${SCEN} ${vue} : le colis = UNE carte`, m.cartes);
        if (SCEN === 'complet') {
          dit(x.logo.includes('vinted') && !x.transpPasSu, `${SCEN} ${vue} : la carte dit son transporteur (Vinted Go, par le n° de l'e-mail Vinted Go)`, x);
          dit(x.qr && /p\.vintedgo\.com\/public\/v1\/qr_codes\//.test(x.qrSrc || ''), `${SCEN} ${vue} : le QR FOURNI par Vinted Go (jamais un QR fabriqué)`, x);
          dit(x.titre.includes('Veste en jean') && x.photo.includes(encodeURIComponent(String(TX))), `${SCEN} ${vue} : le titre et la photo de L'achat (même n°)`, x);
          dit(!x.vinted, `${SCEN} ${vue} : QR fourni ⇒ pas de détour par Vinted`, x);
        } else if (SCEN === 'avant-vg') {
          // La capture de Julien : « Colis », le code, ni logo ni QR, « 6 j · Dernier jour jeu. 7 janv. ». Le colis réuni (l'e-mail Vinted
          // + la ligne du transporteur de SON achat, réunis par SA commande) garde le n° et le transporteur de la moitié qui les porte.
          dit(x.logo.includes('vinted') && !x.transpPasSu, `${SCEN} ${vue} : Vinted Go dit (le n° que Vinted donne à cet achat, suivi chez Vinted Go)`, x);
          dit(x.titre.includes('Veste en jean') && x.photo.includes(encodeURIComponent(String(TX))), `${SCEN} ${vue} : le titre et la photo de L'achat (le n° du colis = celui de l'achat)`, x);
          dit(!x.qr, `${SCEN} ${vue} : aucun QR fabriqué (l'e-mail Vinted Go qui le porte n'est pas arrivé)`, x);
          dit(x.vinted === lien && x.vintedH >= 44, `${SCEN} ${vue} : « Ouvrir dans Vinted » mène à SA conversation (le QR de Vinted y est), 44 px`, x);
          dit(x.date === 'lue', `${SCEN} ${vue} : la date limite LUE chez le transporteur reste`, x);
        } else {
          // Aucun n° : ni transporteur ni article ne sont devinés — « Transporteur pas su », un toucher vers SA conversation Vinted.
          dit(!x.logo.length && x.transpPasSu, `${SCEN} ${vue} : « Transporteur pas su » (aucun logo deviné)`, x);
          dit(!x.qr, `${SCEN} ${vue} : aucun QR inventé`, x);
          dit(x.vinted === lien && x.vintedH >= 44, `${SCEN} ${vue} : « Ouvrir dans Vinted » mène à SA conversation, 44 px`, x);
          dit(!x.titre.includes('Veste en jean') && !x.photo, `${SCEN} ${vue} : ni titre ni photo sans le même n° (21 déc.)`, x);
        }
        dit(!x.photo.includes(encodeURIComponent(String(TX_TEMOIN))) && x.tx !== String(TX_TEMOIN), `${SCEN} ${vue} : jamais le témoin au même titre`, x);
        dit(!Jp.erreurs.filter((e) => !/Service Worker registration blocked/.test(e)).length, `${SCEN} ${vue} : aucune erreur de page`, Jp.erreurs.slice(0, 3));
      } finally { await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
