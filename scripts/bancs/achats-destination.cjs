require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════
//  ACHATS : LA CASE « ARRIVE À » (19 déc. 2026, lot achats-destination, extension 5.714 `achatsdest`)
//  Julien : « sur tous les achats, je veux qu'on puisse voir où ça va aller, la case comme dans Kops » ; « ça capte le point
//  relais et le numéro de suivi » ; « ça me propose des points relais que j'ai même pas choisi ».
//  Base INVENTÉE (aucun vrai commerce, aucune vraie adresse) aux FORMES mesurées en lecture seule le 19 déc. :
//    · la ligne `harvest_{uid}_suivi_{tx}` (relaisNom/Rue/Cp/Ville, + 5.714 relaisPointId, relaisHoraires, relaisSorte,
//      livraison) lue en scalaires (`meta->>`) ; · l'e-mail d'arrivée relié par SON n° de suivi.
//  Mesures RENDUES (data-* et nombres, jamais un libellé) dans la FICHE de chaque achat (le toucher sur sa rangée, vue par défaut)
//  et dans la feuille « Suivi du colis » (vue tableau) — `MODES=fiche,feuille` :
//    D1 Mondial Relay payé (pas encore expédié) : le point PRÉVU lu sur SA commande, sorte relais, source vinted ;
//    D2 Chronopost en route, Relais Colis en route : chacun SON point, SON transporteur ;
//    D3 Vinted Go : une CONSIGNE (lue, jamais devinée d'un nombre) ;
//    D4 livraison à domicile : « À ton adresse », aucun itinéraire ;
//    D5 arrivé (e-mail relié par SON n°) : le point lu à l'arrivée, le code n'est écrit qu'UNE fois sur la fiche ;
//    D6 aucun point lu : « pas encore connu » + UN geste (l'extension, ici absente) — jamais un point d'un autre achat ;
//    D7 « Détails » : identifiant du point et horaires à UN toucher ; boutons ≥ 44 px ; aucun rouge, aucun orange, aucun violet ;
//    D8 aucune erreur de page, aucun défilement horizontal.
//  `BANC_DIST=<dist d'avant>` pour le juger sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-destination');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const MODES = liste('MODES', 'fiche,feuille');
const VUES = liste('VUES', '390:sombre,390:clair,1512:sombre').map((x) => { const [w, t] = x.split(':'); return { W: Number(w), th: t || 'sombre' }; });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000;
const NOW = Date.now();
const iso = (ms) => new Date(NOW + ms).toISOString();
const jour = (ms) => new Date(NOW + ms).toISOString().slice(0, 10);

const TX = 99520000;
const EN_ROUTE = "Commande expédiée et en cours d'acheminement ! ";
const A = {
  mr: { tx: TX + 1, titre: 'Nike Air Max banc 42', status: 'Paiement validé', tus: 'waiting', j: 1,
    suivi: { transporteur: 'mondialrelay', relaisNom: 'RELAIS BANC MONDIAL', relaisRue: '1 rue des Essais', relaisCp: '35000', relaisVille: 'Rennes', relaisPointId: 'MR-000123', relaisHoraires: 'lun 09:00–19:00 · dim fermé', relaisSorte: 'relais', livraison: 'point' } },
  chrono: { tx: TX + 2, titre: 'Adidas Samba banc 41', status: EN_ROUTE, tus: 'waiting', j: 2, n: 'XW952000002TS',
    suivi: { transporteur: 'chronopost', relaisNom: 'TABAC BANC CHRONO', relaisRue: '2 place du Banc', relaisCp: '22100', relaisVille: 'Dinan', relaisSorte: 'relais', livraison: 'point' } },
  rc: { tx: TX + 3, titre: 'Asics Gel banc 43', status: EN_ROUTE, tus: 'waiting', j: 3, n: '9520000003RC',
    suivi: { transporteur: 'relaiscolis', relaisNom: 'EPICERIE BANC RELAIS', relaisRue: '3 avenue des Tests', relaisCp: '35400', relaisVille: 'Saint-Malo', relaisPointId: 'RC-4455', livraison: 'point' } },
  vgo: { tx: TX + 4, titre: 'New Balance 550 banc 40', status: EN_ROUTE, tus: 'waiting', j: 2, n: 'VG95200000004',
    suivi: { transporteur: 'vintedgo', relaisNom: 'Consigne Vinted Go Banc', relaisRue: '4 boulevard du Banc', relaisCp: '35700', relaisVille: 'Rennes', relaisSorte: 'consigne', livraison: 'point' } },
  dom: { tx: TX + 5, titre: 'Salomon XT banc 44', status: EN_ROUTE, tus: 'waiting', j: 2, n: '6A95200000005',
    suivi: { transporteur: 'colissimo', livraison: 'domicile' } },
  inconnu: { tx: TX + 6, titre: 'Puma Suede banc 39', status: 'Paiement validé', tus: 'waiting', j: 0 },
  arrive: { tx: TX + 7, titre: 'Vans Era banc 42', status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", tus: 'needs_action', j: 5, n: 'XW952000007TS',
    suivi: { transporteur: 'chronopost', relaisNom: 'PRESSING BANC', relaisRue: '7 rue du Banc', relaisCp: '35000', relaisVille: 'Rennes', livraison: 'point' },
    email: { lieu: 'PRESSING BANC, 7 RUE DU BANC, 35000 RENNES', code: '735519', limite: jour(4 * J) } },
};

function baseDest() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  for (const a of b.accounts) { const l = b.rows.find((r) => r.id === `harvest_${a.vinted_user_id}_orders_purchased`); if (l) l.data.capturedAt = iso(-H); }
  const achats = ligne.data.payload.my_orders;
  for (const k of Object.keys(A).reverse()) {
    const x = A[k];
    achats.unshift({ transaction_id: x.tx, conversation_id: 'conv-banc-' + x.tx, title: x.titre, price: { amount: '30.0', currency_code: 'EUR' }, status: x.status, transaction_user_status: x.tus,
      date: iso(-x.j * J - H), photo: { url: `https://images1.vinted.net/t/d${x.tx}/f800/p.jpeg` } });
    if (x.suivi) {
      b.rows.push({ id: `harvest_${uid}_suivi_${x.tx}`, data: { n: 1, v: 1, tx: String(x.tx), source: 'escrow', capturedAt: iso(-H), lieuLuAt: iso(-H), ...(x.n ? { suivi: x.n, suivisVinted: [x.n], suivisLusAt: iso(-H) } : {}), ...x.suivi,
        etapes: x.n ? [{ t: 'Colis en transit', at: iso(-20 * H), code: 'in_transit' }] : [], ...(x.n ? { dernier: { t: 'Colis en transit', at: iso(-20 * H), code: 'in_transit' } } : {}) } });
    }
    if (x.email) {
      b.rows.push({ id: `email_track_chronopost_${x.n}`, data: { type: 'suivi', carrier: 'chronopost', suivi: x.n, status: 'available', statusLabel: 'Arrivé au point de retrait',
        subject: `Votre colis ${x.n} est disponible`, receivedAt: iso(-5 * H), emailAt: iso(-5 * H), arriveLe: iso(-5 * H), code: x.email.code, lieu: x.email.lieu, limite: x.email.limite, account: '' } });
    }
  }
  return b;
}

const releveCase = (sel) => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const c0 = [...document.querySelectorAll(sel)].filter(vis).pop(); if (!c0) return null;
  const f = c0.closest('[data-ak-suivi], .n-fiche, [role="dialog"]') || document.body;
  const c = c0.matches('[data-arrive-a]') ? c0 : c0.querySelector('[data-arrive-a]'); if (!c) return { sansCase: true };
  const tx = (s) => ((c.querySelector(s) || {}).textContent || '').trim();
  const boutons = [...c.querySelectorAll('a, button')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { a: e.getAttribute('data-aa-action'), h: Math.round(r.height), w: Math.round(r.width), href: e.getAttribute('href') || '' }; });
  const couleurs = [...c.querySelectorAll('*')].filter(vis).map((e) => getComputedStyle(e).color);
  const vive = couleurs.some((s) => { const m = String(s).match(/\d+/g); if (!m) return false; const [r, g, b2] = m.map(Number); return (r > 180 && g < 90 && b2 < 90) || (r > 200 && g > 90 && g < 170 && b2 < 70) || (r > 120 && b2 > 160 && g < 90); });
  const codes = ((f.innerText || '').replace(/(\d{3})\s(\d{3})/g, '$1$2').match(/\b\d{6}\b/g) || []);
  const rf = f.getBoundingClientRect(), rc = c.getBoundingClientRect();
  return { etat: c.getAttribute('data-arrive-a'), sorte: c.getAttribute('data-aa-sorte') || '', source: c.getAttribute('data-aa-source') || '', transporteur: c.getAttribute('data-aa-transporteur') || '',
    geste: c.getAttribute('data-aa-geste') || '', nom: tx('[data-aa-nom]') || tx('.n-aa-nom'), adresse: tx('[data-aa-adresse]'), trTexte: tx('[data-aa-tr]'), boutons, vive, codes, debord: rc.right > rf.right + 1 || rc.left < rf.left - 1,
    prixVide: (() => { const p = f.querySelector('[data-v4-case="prix"] .n-v4-case-v'); return !!p && p.textContent.trim() === '—'; })() };
};

async function monter(nav, W, th, b, mode) {
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript((mode) => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_tableau_achats'); localStorage.removeItem('vrm_achats_onglet');
    if (mode === 'feuille') { localStorage.setItem('vrm_achats_vue', 'tableau'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); localStorage.setItem('vrm_achats_vue_v2', '1'); } else { localStorage.removeItem('vrm_achats_vue'); localStorage.removeItem('vrm_achats_vue_tel'); localStorage.removeItem('vrm_achats_rangees'); } } catch (_) {} }, mode);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}

async function ouvrirSuivi(pg, tx) {
  // L'onglet « Tout » (le tableau range par statut) puis la recherche : l'achat du banc est dans la première page.
  await pg.evaluate(() => { const b = document.querySelector('[data-ak-onglet="toutes"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); }).catch(() => {});
  await pg.fill('[data-achats-tableau] [data-tt-recherche] input', String(tx), { timeout: 3000 }).catch(() => {});
  await pg.waitForTimeout(700);
  const vu = await attendre(pg, (t) => { const e = document.querySelector(`[data-achat-tx="${t}"] [data-ak-geste="suivi"]`); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, 12000, String(tx));
  if (!vu) return false;
  return attendre(pg, () => !!document.querySelector('[data-ak-suivi] [data-arrive-a]'), 10000);
}
async function ouvrirFiche(pg, tx) {
  // Téléphone : la rangée de la vitrine (`data-av-rangee-tx`, par paquets : « Voir plus ») ; ordinateur : la ligne du tableau.
  const vu = await attendre(pg, (t) => {
    const e = document.querySelector(`[data-av-rangee-tx="${t}"], tr[data-achat-tx="${t}"] [data-tt-col="article"], .ak-carte-tel[data-achat-tx="${t}"] .n-ct-ouvrir, [data-av-tuile="${t}"] .n-v3-ligne-corps`);
    if (!e) { document.querySelectorAll('[data-av-plus]').forEach((b) => b.click()); document.querySelectorAll('[data-tt-voir-plus]').forEach((b) => b.click()); return false; }
    e.scrollIntoView({ block: 'center' }); e.click(); return true; }, 20000, String(tx));
  if (!vu) { if (process.env.BANC_DEBUG) { console.log('debug', await pg.evaluate(() => { const e0 = [...document.querySelectorAll('*')].filter((x) => /^Adidas Samba banc/.test((x.textContent || '').trim())).pop(); let r = e0; const out = []; for (let i = 0; i < 6 && r; i++, r = r.parentElement) out.push(r.tagName + ' ' + [...r.attributes].map((a) => a.name + '=' + a.value.slice(0, 24)).join(' ')); return out.join(' / '); }).catch((e) => String(e))); await pg.screenshot({ path: path.join(SHOTS, `rate-${tx}.png`) }); } return false; }
  const ok2 = await attendre(pg, () => !!document.querySelector('[data-fd-arrive-a]'), 12000);
  if (!ok2 && process.env.BANC_DEBUG) await pg.screenshot({ path: path.join(SHOTS, `rate-fiche-${tx}.png`) });
  return ok2;
}
async function fermerFiche(pg) {
  await pg.keyboard.press('Escape').catch(() => {});
  if (!(await attendre(pg, () => !document.querySelector('[data-fd-arrive-a]'), 3000))) { await pg.goBack().catch(() => {}); await attendre(pg, () => !document.querySelector('[data-fd-arrive-a]'), 4000); }
  await pg.evaluate(() => { const sc = document.scrollingElement; if (sc) sc.scrollTop = 0; });
}
async function fermer(pg) {
  await pg.keyboard.press('Escape').catch(() => {});
  await attendre(pg, () => !document.querySelector('[data-ak-suivi]'), 5000);
  await pg.fill('[data-achats-tableau] [data-tt-recherche] input', '', { timeout: 3000 }).catch(() => {});
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseDest();
  try {
    for (const { W, th } of VUES) for (const mode of MODES) {
      console.log(`\n── Achats · Arrive à · ${W} · ${th} · ${mode === 'fiche' ? 'fiche de l’achat' : 'feuille Suivi du colis'}`);
      const { ctx, pg, erreurs } = await monter(nav, W, th, b, mode);
      await attendre(pg, () => !!document.querySelector(mode === 'fiche' ? '[data-av-rangee-tx], [data-achat-tx], [data-ecran-achats]' : '[data-achats-tableau]'), 45000);
      await pg.waitForTimeout(1500);
      await pg.screenshot({ path: path.join(SHOTS, `achats-${mode}-${W}-${th}.png`) });
      const C = {};
      const sel = mode === 'fiche' ? '[data-fd-arrive-a]' : '[data-ak-suivi] [data-arrive-a]';
      // Dans la vue par défaut, un colis À RETIRER s'ouvre sur la carte de SON point (le guichet : point, code, itinéraire) —
      // pas sur la fiche ; l'arrivé se juge donc dans la feuille « Suivi du colis ».
      for (const k of Object.keys(A).filter((x) => !(mode === 'fiche' && x === 'arrive'))) {
        const vu = mode === 'fiche' ? await ouvrirFiche(pg, A[k].tx) : await ouvrirSuivi(pg, A[k].tx);
        await pg.waitForTimeout(500);
        C[k] = vu ? await pg.evaluate(releveCase, sel) : null;
        console.log(`   · ${k} : ${vu ? 'case vue' : 'case PAS vue'}`);
        if (vu && ['mr', 'vgo', 'dom', 'inconnu', 'arrive'].includes(k)) {
          await pg.evaluate((s2) => { const e = [...document.querySelectorAll(s2)].pop(); if (e) e.scrollIntoView({ block: 'center' }); }, sel);
          await pg.screenshot({ path: path.join(SHOTS, `arrive-a-${mode}-${k}-${W}-${th}.png`) });
        }
        if (vu && k === 'mr') {
          await pg.evaluate((s2) => { const e = [...document.querySelectorAll(s2)].pop(); const b2 = e && e.querySelector('[data-aa-action="details"]'); if (b2) b2.click(); }, sel);
          await pg.waitForTimeout(300);
          C.mrDetails = await pg.evaluate((s2) => { const e = [...document.querySelectorAll(s2)].pop(); return e ? [...e.querySelectorAll('[data-aa-d]')].map((x) => [x.getAttribute('data-aa-d'), (x.querySelector('dd') || {}).textContent || '']) : []; }, sel);
          await pg.screenshot({ path: path.join(SHOTS, `arrive-a-${mode}-mr-details-${W}-${th}.png`) });
        }
        if (mode === 'fiche') await fermerFiche(pg); else await fermer(pg);
      }
      const c = (k) => C[k] || {};
      dit(c('mr').etat === 'connu' && c('mr').sorte === 'relais' && c('mr').source === 'vinted' && /RELAIS BANC MONDIAL/i.test(c('mr').nom) && /35000/.test(c('mr').adresse),
        `D1 payé, pas expédié : le point PRÉVU de SA commande (« ${c('mr').nom} · ${c('mr').adresse} », ${c('mr').source})`, C.mr);
      dit(c('chrono').etat === 'connu' && /TABAC BANC CHRONO/i.test(c('chrono').nom) && c('chrono').transporteur === 'chronopost'
        && c('rc').etat === 'connu' && /EPICERIE BANC RELAIS/i.test(c('rc').nom) && c('rc').transporteur === 'relaiscolis',
        `D2 Chronopost et Relais Colis : chacun SON point (« ${c('chrono').nom} », « ${c('rc').nom} »)`, { chrono: C.chrono, rc: C.rc });
      dit(c('vgo').etat === 'connu' && c('vgo').sorte === 'consigne', `D3 Vinted Go : une consigne (${c('vgo').sorte})`, C.vgo);
      dit(c('dom').etat === 'connu' && c('dom').sorte === 'domicile' && !c('dom').adresse && !(c('dom').boutons || []).some((x) => x.a === 'itineraire'),
        `D4 domicile : « ${c('dom').nom} », aucune adresse, aucun itinéraire`, C.dom);
      if (mode === 'feuille') dit(c('arrive').etat === 'connu' && c('arrive').source === 'email' && /PRESSING BANC/i.test(c('arrive').nom) && (() => { const n = (c('arrive').codes || []).filter((x) => x === A.arrive.email.code).length; return mode === 'feuille' ? n === 1 : n <= 1; })(),
        `D5 arrivé : le point lu à l'arrivée (${c('arrive').source}), le code écrit une fois (${(c('arrive').codes || []).join(',')})`, C.arrive);
      const autresNoms = Object.keys(A).filter((k) => k !== 'inconnu' && A[k].suivi && A[k].suivi.relaisNom).map((k) => A[k].suivi.relaisNom.toUpperCase());
      dit(c('inconnu').etat === 'inconnu' && c('inconnu').geste === 'extension' && !autresNoms.some((n) => (c('inconnu').nom || '').toUpperCase().includes(n)),
        `D6 aucun point lu : « pas encore connu », geste ${c('inconnu').geste}, jamais le point d'un autre achat`, C.inconnu);
      const det = Object.fromEntries(C.mrDetails || []);
      dit(det.id === 'MR-000123' && /09:00/.test(det.horaires || ''), `D7 « Détails » à un toucher : n° du point ${det.id}, horaires « ${det.horaires} »`, C.mrDetails);
      const tous = Object.values(C).filter((x) => x && x.boutons);
      const petits = tous.flatMap((x) => x.boutons.filter((bb) => bb.h < 44));
      dit(petits.length === 0, `D7 chaque bouton de la case ≥ 44 px (${petits.length} trop petit)`, petits);
      dit(!tous.some((x) => x.vive), 'D7 aucun rouge, orange ni violet dans la case', tous.filter((x) => x.vive).map((x) => x.nom));
      dit(!tous.some((x) => x.debord), 'D8 la case tient dans sa fiche');
      // (20 déc., revue logique n° 59) la fiche d'un achat ne dit jamais « Prix — » à côté de son prix d'achat.
      if (mode === 'fiche') dit(!tous.some((x) => x.prixVide), 'D9 aucune case « Prix — » sur la fiche d’un achat', JSON.stringify(tous.map((x) => x.prixVide)));
      const itin = c('mr').boutons ? c('mr').boutons.find((x) => x.a === 'itineraire') : null;
      dit(!!itin && /^https:\/\/(www\.google\.com\/maps\/dir\/|maps\.apple\.com\/)/.test(itin.href), `D1 « Itinéraire » vers l'adresse du point (${itin && itin.href.slice(0, 50)})`, itin);
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      dit(deb <= 0, `D8 aucun défilement horizontal (${deb})`);
      dit(erreurs.length === 0, `D8 aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-destination : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
