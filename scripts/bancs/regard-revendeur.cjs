require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « REGARD DE REVENDEUR » (22 déc., Julien : « tout doit être parfait, réfléchis comme un reseller :
//  quelqu'un qui a besoin d'un outil pratique, compréhensible et simple d'utilisation »).
//  Récit : docs/passation/2026-12-22-regard-revendeur.md.
//
//  Trois revendeurs INVENTÉS (aucune donnée réelle, garde réseau), chacun à 390 tactile (iPhone) ET 1512 :
//   · lea    — débutante : UN compte Vinted, ~30 articles, l'offre Extension (10 €) ;
//   · karim  — confirmé : 3 comptes Vinted + eBay (+ Leboncoin, Vestiaire), ~600 articles, Tout VRM (20 €) ;
//   · sophie — eBay seul (dropshipping), aucun compte Vinted, aucune extension, Tout VRM (20 €).
//  Chacun joue ses gestes du quotidien DEPUIS L'OUVERTURE (Aujourd'hui) et le banc compte :
//    touchers (le geste décisif compris, jamais joué s'il enverrait quelque chose) · écrans traversés
//    (onglet ou feuille qui change) · défilés · mots à lire.
//  Un geste a plusieurs chemins, du plus court au plus long : le premier qui ABOUTIT (son `but`, un data-*,
//  jamais un libellé) est retenu. Le juge (`_regard-revendeur-juge.cjs`) compare à la référence : ROUGE si un
//  geste prend plus de touchers qu'elle, ou s'il n'aboutit plus.
//  `PERSONAS=lea,karim` · `LARGEURS=390` · `GESTES=imprimer,offre` · `SHOTS=` captures · `DEBUG=1` (cibles
//  visibles à chaque impasse) · `RELEVE=1` (écrit les mesures dans SHOTS/mesures.json sans juger) · `BANC_DIST`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const D2 = require('./design-passe-2.cjs');
const JUGE = require('./_regard-revendeur-juge.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-regard-revendeur');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const PERSONAS = liste('PERSONAS', 'lea,karim,sophie');
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const VOULUS = liste('GESTES', '');

// ── Les bases. ──────────────────────────────────────────────────────────────
const ilYa = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const dans = (j) => new Date(Date.now() + j * 864e5).toISOString().slice(0, 10);
const UNE_OFFRE = 18999000001;
function ajouterOffreEtColis(b) {
  const a = b.accounts[0]; if (!a) return b;
  const uid = a.vinted_user_id, maintenant = Date.now();
  const conv = { id: UNE_OFFRE, unread: true, updated_at: new Date(maintenant - 20 * 60e3).toISOString(), description: 'Vous feriez 55 € ?', opposite_user: { id: 95001, login: 'offreur_jour' }, item_count: 1 };
  const boite = b.rows.find((r) => r.id === `harvest_${uid}_inbox`);
  if (boite) boite.data.payload.conversations.unshift(conv);
  const lst = (b.rows.find((r) => r.id === `harvest_${uid}_listings`) || { data: { payload: { items: [{ id: 7000000000 }] } } }).data;
  const itemId = (((lst.payload || {}).items || [])[0] || {}).id || 7000000000;
  b.rows.push({ id: `harvest_${uid}_conv_${conv.id}`, data: { capturedAt: new Date(maintenant - 60e3).toISOString(), payload: { conversation: {
    id: conv.id, opposite_user: conv.opposite_user, transaction: { id: 22999000001, item_id: itemId, current_user_side: 'seller' }, description: 'Article', allow_reply: true,
    messages: [
      { id: 990001, created_at_ts: new Date(maintenant - 25 * 60e3).toISOString(), entity_type: 'message', entity: { user_id: 95001, body: 'Vous feriez 55 € ?' } },
      { id: 990002, created_at_ts: new Date(maintenant - 20 * 60e3).toISOString(), entity_type: 'offer_request_message', entity: { user_id: 95001, current: true, status: 10, status_title: '', price: { amount: '55.0' }, transaction_id: 22999000001, offer_request_id: 77001 } },
    ] } } } });
  const track = (carrier, suivi, lieu, code) => ({ id: `email_track_${carrier}_${suivi}`, data: { type: 'suivi', carrier, suivi, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${suivi} est disponible`, receivedAt: ilYa(0.3), emailAt: ilYa(0.3), arriveLe: ilYa(1), code, lieu, limite: dans(5), consigne: false, account: '' } });
  b.rows.push(track('mondialrelay', '81000001', 'MAISON DU QUAI, 40 RUE DU QUAI, 35260 CANCALE', '418205'));
  return b;
}
function regime(b) { Object.assign(b.main[0].data, { vinted_regime: 'micro', vinted_urssaf_taux: 12.4, vinted_urssaf_freq: 'mensuel' }); return b; }

const BASES = {
  lea() {
    const b = regime(ajouterOffreEtColis(P.base({ comptes: 1 })));
    b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted'], at: '2026-11-01T10:00:00.000Z' };
    b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'extension', configure: true };
    return b;
  },
  karim() {
    const b = regime(ajouterOffreEtColis(D2.sites(P.base({ comptes: 3, annonces: 600 }))));
    b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'pro', configure: true };
    return b;
  },
  sophie() {
    const S = require('./ebay-seul.cjs');
    const b = P.base({ comptes: 1 });
    b.accounts = [];
    b.rows = b.rows.filter((r) => !/^harvest_|^ext_appareil_|^email_bord/.test(r.id));
    const m = b.main[0].data;
    m.vrm_plateformes_affichees = { sites: ['ebay'], at: '2026-11-01T10:00:00.000Z' };
    regime(b);
    const now = Date.now();
    b.rows.push(
      { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'boutique-sophie', pseudo: 'boutique_sophie', type: 'particulier', site: 'FR' }] } },
      { id: 'ebay_listings', data: { items: S.ANNONCES, ack: 'Success', status: 200, complet: true, capturedAt: now - 10 * 60e3 } },
      { id: 'ebay_orders', data: { orders: S.COMMANDES, capturedAt: now - 10 * 60e3, complet: true, lues: S.COMMANDES.length, total: S.COMMANDES.length } },
      { id: 'ebay_messages', data: { nonLus: 2, ids: S.MESSAGES.map((x) => x.id), complet: true, capturedAt: now - 10 * 60e3 } },
      { id: 'ebay_finances', data: { ok: true, dispo: '96.40', enAttente: '193.80', retenu: null, total: '290.20', devise: 'EUR', capturedAt: now - 10 * 60e3 } });
    b.abonnement = { ok: true, acces: true, statut: 'active', plan: 'pro', configure: true };
    b.__ebaySeul = S;
    return b;
  },
};
function apiPour(b) {
  const S = b.__ebaySeul;
  return (u, req) => {
    if (S && /\/api\/ebay/.test(u)) {
      if (req.method() !== 'POST') return { ok: true, ready: true, canConsent: true };
      let x = {}; try { x = JSON.parse(req.postData() || '{}'); } catch (_) {}
      const a = x.action;
      if (a === 'status') return { ok: true, connected: true, comptes: [{ cle: 'boutique-sophie', pseudo: 'boutique_sophie', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true }] };
      if (a === 'messages') return { ok: true, messages: S.MESSAGES, page: 1, totalPages: 1 };
      if (a === 'offresrecues') return { ok: true, offres: [], page: 1, totalPages: 1 };
      if (a === 'finances') return { ok: true, dispo: '96.40', enAttente: '193.80', retenu: null, total: '290.20', devise: 'EUR', capturedAt: Date.now() };
      if (a === 'offreinfo') return { ok: true, eligibles: [], complet: true };
      if (a === 'authurl') return { ok: false, error: 'banc : aucun départ vers eBay' };
      return { ok: true };
    }
    return D2.api(u, req);
  };
}

// ── Les gestes. Pas : ['t', sel] toucher · ['s', sel, texte] saisir · ['d', sel] toucher DÉCISIF (compté, pas joué) ·
//    ['a', sel] attendre · ['v', sel] lire (défilé compté, pas un toucher). ──
const vu = (sel) => (pg) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility()) && !e.closest('[inert]')), sel);
const BARRE = '.vrm-tabbar, .vrm-sidebar, nav[data-colonne-nav]';
const GESTES = require('./_regard-revendeur-gestes.cjs')({ vu });

// ── La mesure, DANS la page. ──
async function cible(pg, sel, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = await pg.evaluate((s) => {
      const tous = [...document.querySelectorAll(s)];
      const el = tous.find((e) => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) && !e.closest('[inert]'));
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { i: tous.indexOf(el), y: r.top, h: r.height, desactive: !!el.disabled || el.getAttribute('aria-disabled') === 'true' };
    }, sel).catch(() => null);
    if (r) return { ...r, attente: Date.now() - t0 };
    await pg.waitForTimeout(150);
  }
  return null;
}
const motsALEcran = (pg) => pg.evaluate(() => {
  let n = 0;
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const s = t.nodeValue.trim(); if (!s) continue;
    const el = t.parentElement; if (!el || el.closest('[hidden], [inert], .vrm-sr, .vrm-sr-seul, .vrm-sr-only, [aria-hidden="true"], script, style')) continue;
    const rg = document.createRange(); rg.selectNodeContents(t);
    const r = rg.getBoundingClientRect();
    if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    n += s.split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
  }
  return n;
});
// L'écran où l'on est : l'onglet (adresse) et la feuille du dessus — un changement = un écran de plus.
const ecranIci = (pg) => pg.evaluate(() => {
  const q = new URLSearchParams(location.search);
  const feuilles = [...document.querySelectorAll('[role="dialog"], .vrm-feuille, .vrm-confirmation, [data-feuille]')].filter((e) => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility()));
  const f = feuilles[feuilles.length - 1];
  return `${q.get('tab') || 'journee'}|${q.get('site') || ''}|${f ? (f.getAttribute('aria-label') || f.className || 'feuille').slice(0, 40) : ''}`;
}).catch(() => '?');
async function sondeCibles(pg) {
  return pg.evaluate(() => [...document.querySelectorAll('button, a, [role=button], [role=menuitem], [role=tab], summary, input')].filter((e) => e.getClientRects().length && (!e.checkVisibility || e.checkVisibility())).slice(0, 120).map((e) => {
    const r = e.getBoundingClientRect();
    const da = [...e.attributes].filter((a) => a.name.startsWith('data-') || a.name === 'aria-label' || a.name === 'href').map((a) => a.name + (a.value ? '=' + a.value.slice(0, 28) : '')).slice(0, 5).join(' ');
    return `${Math.round(r.top)},${Math.round(r.left)} ${e.tagName} « ${(e.innerText || e.value || '').replace(/\s+/g, ' ').slice(0, 40)} » ${da}`;
  }).join('\n'));
}

async function jouerChemin(o, g, ch, H) {
  const pg = o.pg;
  const m = { chemin: ch.nom, touchers: 0, ecrans: 0, defiles: 0, mots: 0, attente: 0 };
  let ici = await ecranIci(pg);
  for (const [sorte, sel, texte] of ch.pas) {
    const c = await cible(pg, sel, sorte === 'a' || sorte === 'd' ? 12000 : 7000);
    if (!c) return { ...m, impasse: `${sorte} ${sel} : introuvable` };
    m.attente = Math.max(m.attente, c.attente);
    if (sorte === 'a') continue;
    if (c.y < 0 || c.y + c.h > H - 4) {
      m.defiles++;
      await pg.evaluate(([s, i]) => document.querySelectorAll(s)[i].scrollIntoView({ block: 'center' }), [sel, c.i]);
      await pg.waitForTimeout(300);
    }
    m.mots += await motsALEcran(pg);
    if (sorte === 'v') continue;
    if (sorte === 's') { await pg.locator(sel).nth(c.i).fill(String(texte)).catch(() => {}); await pg.waitForTimeout(500); continue; }
    m.touchers++;
    if (sorte === 'd') continue;
    const el = pg.locator(sel).nth(c.i);
    if (o.tel) await el.tap({ timeout: 4000 }).catch(() => el.click({ timeout: 4000, force: true }).catch(() => {}));
    else await el.click({ timeout: 4000 }).catch(() => el.click({ timeout: 4000, force: true }).catch(() => {}));
    await pg.waitForTimeout(500);
    const apres = await ecranIci(pg);
    if (apres !== ici) { m.ecrans++; ici = apres; }
  }
  const t0 = Date.now();
  while (Date.now() - t0 < 12000) { if (await g.but(pg).catch(() => false)) return m; await pg.waitForTimeout(200); }
  return { ...m, impasse: 'but pas atteint' };
}

(async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const lancerNav = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  let nav = await lancerNav();
  const mesures = {}, detail = {};
  for (const persona of PERSONAS) {
    for (const W of LARGEURS) {
      const H = W < 600 ? 844 : 950;
      (mesures[persona] = mesures[persona] || {})[W] = {};
      for (const g of GESTES) {
        if (VOULUS.length && !VOULUS.includes(g.id)) continue;
        if (g.pour && !g.pour.includes(persona)) continue;
        const essais = [];
        let retenu = null;
        for (const ch of g.chemins) {
          if (ch.largeur && ch.largeur !== (W < 600 ? 'tel' : 'ordi')) continue;
          if (ch.pour && !ch.pour.includes(persona)) continue;
          let o;
          try {
            const b = BASES[persona]();
            o = await P.ouvrir(nav, { W, sombre: false, b, url: g.url || '/?tab=journee', api: apiPour(b) });
            o.tel = W < 600;
            await P.pret(o.pg);
            await cible(o.pg, '[data-nav-entree]', 25000);
            const r = await jouerChemin(o, g, ch, H);
            essais.push(r);
            if (!r.impasse || process.env.SHOTS_TOUS) await o.pg.screenshot({ path: path.join(SHOTS, `${persona}-${W}-${g.id}.png`) });
            if (r.impasse && process.env.DEBUG) console.log(`    [${persona} ${W} ${g.id}/${ch.nom}] ${r.impasse}\n` + (await sondeCibles(o.pg)).split('\n').map((l) => '      ' + l).join('\n'));
            if (!r.impasse) { retenu = r; break; }
          } catch (e) {
            if (/closed|crash/i.test(String(e.message || e))) { try { await nav.close(); } catch (_) {} nav = await lancerNav(); }
            essais.push({ chemin: ch.nom, impasse: 'erreur ' + String(e.message || e).slice(0, 120) });
          } finally { if (o) await o.ctx.close().catch(() => {}); }
        }
        mesures[persona][W][g.id] = retenu ? { touchers: retenu.touchers, ecrans: retenu.ecrans } : { impasse: essais.map((e) => `${e.chemin} : ${e.impasse}`).join(' | ') || 'aucun chemin' };
        (detail[persona] = detail[persona] || {})[`${W} ${g.id}`] = { retenu, essais };
        const r = retenu;
        console.log(`${r ? '·' : '✗'} ${persona.padEnd(7)} ${String(W).padEnd(5)} ${g.id.padEnd(12)} ${r ? `${r.touchers} toucher(s) · ${r.ecrans} écran(s) · défilés ${r.defiles} · mots ${r.mots} · « ${r.chemin} »` : 'IMPASSE'}`);
        if (!r) for (const e of essais) console.log(`      · ${e.chemin} : ${e.impasse}`);
      }
    }
  }
  fs.writeFileSync(path.join(SHOTS, 'mesures.json'), JSON.stringify(mesures, null, 1));
  fs.writeFileSync(path.join(SHOTS, 'detail.json'), JSON.stringify(detail, null, 1));
  await nav.close(); P.srv.close();
  if (process.env.RELEVE) { console.log('relevé :', path.join(SHOTS, 'mesures.json')); process.exit(0); }
  const { rouges } = JUGE.juger(mesures, JUGE.lireReference());
  for (const r of rouges) console.log('  ✗ ' + r);
  console.log(rouges.length ? `\n✗ ROUGE — ${rouges.length} geste(s) plus long(s) que la référence ou sans chemin` : '\n✓ VERT — aucun geste plus long que sa référence');
  console.log('captures :', SHOTS);
  process.exit(rouges.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
