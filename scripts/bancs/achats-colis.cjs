require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ACHATS : LE POINT RELAIS EXACT, LE TRANSPORTEUR, RANGÉS PAR POINT ; FILTRES ; ACTIONS DE LA SÉLECTION (1er déc. 2026, lot achats-colis)
//  Julien (capture du tableau d'Achats, 1512) : « il y a 3 Super U, ça ne suffit pas » ; « le transporteur n'est même pas mis » ;
//  « réorganise comme les Annonces » ; « la sélection ne sert à rien ». Base INVENTÉE (dépôt public) aux FORMES mesurées le 1er déc.
//  (lecture seule, nombres seulement) : e-mails Mondial Relay « disponible » au lieu « NOM, rue, CP VILLE » ; Vinted Go : l'e-mail
//  sans code postal + `transp_vinted_{n°}` (rue, ville, `pointId`) ; la ligne de suivi de l'extension (n° + transporteur) par tx.
//  Mesures RENDUES (data-* et nombres) — 1512 (tableau) clair et sombre, 390 (rangées) clair et sombre :
//    K1 trois « Super U » au même code postal, trois rues : TROIS intertitres de point, chacun avec SON adresse et son code postal ;
//    K2 la cellule du point écrit l'adresse entière ; K3 l'ordre : les points d'abord, puis « En route », puis « Historique » ;
//    K4 le transporteur de chaque point (logo) ; la consigne Vinted Go porte l'identifiant de son point ;
//    K5 cocher une ligne : « Relier » en premier, LE bouton plein ; « Prix d'achat » éteint avec SA raison ; « Tout sélectionner (N) » ;
//    K6 « Filtres » : choisir un point montre exactement le nombre que la puce annonçait ; « Trier » existe ;
//    K7 tél. : aucune barre horizontale, le point sur la rangée.
//  `BANC_DIST=<dist d'avant>` pour le juger sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-colis');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000, NOW = Date.now();
const iso = (ms) => new Date(NOW + ms).toISOString();
const jour = (ms) => new Date(NOW + ms).toISOString().slice(0, 10);
const AU_POINT = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
const TX = 99520000;
// Les achats inventés : 3 « Super U » (même code postal, trois rues), une consigne Vinted Go, un en route, un fini.
const A = [
  { k: 'u1', tx: TX + 1, titre: 'Nike Air Max banc 42', prix: '31.0', status: AU_POINT, tus: 'needs_action', j: 4, suivi: '88520001', car: 'mondialrelay', lieu: 'SUPER U, 1 RUE DES ESSAIS, 99001 VILLETEST', code: '111222', limite: 2 },
  { k: 'u2', tx: TX + 2, titre: 'Adidas Samba banc 41', prix: '22.5', status: AU_POINT, tus: 'needs_action', j: 5, suivi: '88520002', car: 'mondialrelay', lieu: 'SUPER U, 45 AVENUE DU BANC, 99001 VILLETEST', code: '333444', limite: 4 },
  { k: 'u3', tx: TX + 3, titre: 'Asics Gel banc 43', prix: '18.0', status: AU_POINT, tus: 'needs_action', j: 6, suivi: '88520003', car: 'mondialrelay', lieu: 'SUPER U, 7 PLACE FICTIVE, 99001 VILLETEST', code: '555666', limite: 5 },
  { k: 'u4', tx: TX + 4, titre: 'Puma Suede banc 40', prix: '15.0', status: AU_POINT, tus: 'needs_action', j: 6, suivi: '88520004', car: 'mondialrelay', lieu: 'SUPER U, 1 RUE DES ESSAIS, 99001 VILLETEST', code: '777888', limite: 2 },
  { k: 'vg', tx: TX + 5, titre: 'New Balance banc 44', prix: '40.0', status: AU_POINT, tus: 'needs_action', j: 3, suivi: '99520005', car: 'vinted', lieu: 'Consigne Vinted Go, Tabac Exemple, 4 Rue Fictive', code: '246810', limite: 6, pointId: '900123', rue: '4 Rue Fictive', ville: 'Bourgdemo' },
  { k: 'route', tx: TX + 6, titre: 'Vans banc 42', prix: '19.0', status: "Commande expédiée et en cours d'acheminement ! ", tus: 'waiting', j: 2 },
  { k: 'fini', tx: TX + 7, titre: 'Salomon banc 45', prix: '55.0', status: "Transaction finalisée - L'acheteur a validé la commande", tus: 'completed', j: 20 },
];
function baseColis() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  ligne.data.capturedAt = iso(-H);
  for (const x of [...A].reverse()) ligne.data.payload.my_orders.unshift({ transaction_id: x.tx, conversation_id: 'conv-bc' + x.tx, title: x.titre, price: { amount: x.prix, currency_code: 'EUR' }, status: x.status,
    transaction_user_status: x.tus, date: iso(-x.j * J), photo: { url: `https://images1.vinted.net/t/b${x.tx}/f800/p.jpeg` } });
  for (const x of A.filter((y) => y.suivi)) {
    b.rows.push({ id: `harvest_${uid}_suivi_${x.tx}`, data: { n: 1, v: 1, tx: String(x.tx), suivi: x.suivi, source: 'journey', capturedAt: iso(-H), transporteur: x.car,
      etapes: [{ t: 'Disponible au point relais', at: iso(-20 * H), code: 'available_for_pickup' }], dernier: { t: 'Disponible au point relais', at: iso(-20 * H), code: 'available_for_pickup' } } });
    b.rows.push({ id: `email_track_${x.car}_${x.suivi}`, data: { type: 'suivi', carrier: x.car, suivi: x.suivi, status: 'available', statusLabel: 'Disponible', subject: `Votre colis ${x.suivi} est disponible`,
      receivedAt: iso(-20 * H), emailAt: iso(-20 * H), arriveLe: iso(-20 * H), code: x.code, lieu: x.lieu, limite: jour(x.limite * J), account: '', ...(x.car === 'vinted' ? { consigne: true } : {}) } });
    if (x.pointId) b.rows.push({ id: `transp_vinted_${x.suivi}`, data: { v: 1, lu: iso(-2 * H), etat: 'disponible', fini: false, voie: 'vg-v3', suivi: x.suivi, etatAt: iso(-21 * H), lieuCp: '', limite: jour(x.limite * J), source: 'serveur', carrier: 'vinted',
      libelle: 'Le colis est prêt à être retiré en consigne', lieuNom: '', lieuRue: x.rue, pointId: x.pointId, lieuVille: x.ville, limiteSure: true } });
  }
  return b;
}
async function monter(nav, W, th, b) {
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_tableau_achats'); localStorage.removeItem('vrm_filtres_achats'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseColis();
  const tx = (k) => String(A.find((x) => x.k === k).tx);
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Achats · colis · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await monter(nav, W, th, b);
      if (W >= 1000) {
        const vu = await attendre(pg, (t) => !!document.querySelector(`[data-achats-tableau] [data-achat-tx="${t}"]`) && !!document.querySelector('[data-achats-tableau] [data-ac-point]'), 45000, tx('u1'));
        await pg.waitForTimeout(800);
        const T = await pg.evaluate(() => {
          const vis = (e) => !!e && e.getClientRects().length > 0;
          const t = document.querySelector('[data-achats-tableau]');
          const pts = [...t.querySelectorAll('[data-ac-point]')].filter(vis).map((e) => ({ cle: e.getAttribute('data-ac-point'), id: e.getAttribute('data-ac-point-id') || '', txt: e.textContent.replace(/\s+/g, ' '), logo: !!e.querySelector('.ac-g-logo svg') }));
          const ordre = [...t.querySelectorAll('[data-tt-groupe]')].filter(vis).map((e) => e.getAttribute('data-tt-groupe'));
          const cell = (txv) => { const r = t.querySelector(`[data-achat-tx="${txv}"]`); const c = r && r.querySelector('[data-achat-retrait]'); const vis2 = (e) => !!e && e.getClientRects().length > 0; return c ? { sous: c.getAttribute('data-achat-sous-point') === '1', adresse: !!c.querySelector('[data-achat-adresse]'), txt: ((c.querySelector('[data-achat-code]') || {}).textContent || '') } : null; };
          const ths = [...t.querySelectorAll('[data-tt-th]')].filter(vis).map((e) => e.getAttribute('data-tt-th'));
          return { pts, ordre, ths, cells: Object.fromEntries([...t.querySelectorAll('[data-achat-tx]')].map((r) => [r.getAttribute('data-achat-tx'), cell(r.getAttribute('data-achat-tx'))])) };
        });
        const superU = T.pts.filter((p) => /Super U/i.test(p.txt));
        dit(vu && superU.length === 3 && new Set(superU.map((p) => p.cle)).size === 3, `K1 trois « Super U » à trois adresses : ${superU.length} intertitres distincts`, T.pts);
        // K8 — ni orange ni ambre : la date qui presse et l'étiquette « À retirer » ne prennent aucune teinte chaude.
        const chaud = await pg.evaluate(() => [...document.querySelectorAll('[data-achats-tableau] [data-presse="1"], [data-achats-tableau] .n-tt-etiquette, [data-achats-tableau] .ac-g-limite')].filter((e) => e.getClientRects().length).map((e) => getComputedStyle(e).color).filter((c) => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return false; const [r, g, b] = m.map(Number); return r > 150 && r - b > 60 && g > 60; }));
        dit(chaud.length === 0, `K8 aucune couleur orange ni ambre (${chaud.length})`, chaud);
        dit(superU.every((p) => /99001/.test(p.txt)) && superU.some((p) => /Essais/i.test(p.txt)) && superU.some((p) => /Banc/i.test(p.txt)) && superU.some((p) => /Fictive/i.test(p.txt)), 'K1 chaque intertitre écrit SA rue et son code postal', superU.map((p) => p.txt.slice(0, 90)));
        const c1 = T.cells[tx('u1')] || {};
        dit(/111222/.test(c1.txt) && !c1.adresse, `K2 la colonne « Code » porte le code de retrait (« ${c1.txt} »), le point reste dans l'intertitre`, T.cells);
        // (2 déc., lot achats-kops, comme Kops) Article (prix et vendeur dessous) · Transporteur (n° dessous) · Statut · Code de retrait · Commandé le.
        const ordreCols = T.ths.filter((k) => ['prix', 'date', 'transporteur', 'suivi', 'code', 'statut', 'retrait'].includes(k)).join(',');
        dit(ordreCols === 'transporteur,statut,code,date', `K2 colonnes : Article, ${ordreCols}`, T.ths);
        const iRoute = T.ordre.indexOf('route'), iHisto = T.ordre.indexOf('histo'), iDernierPoint = Math.max(...T.ordre.map((g, i) => (g.startsWith('p:') ? i : -1)));
        dit(iDernierPoint >= 0 && iRoute > iDernierPoint && (iHisto === -1 || iHisto > iRoute) && T.ordre.indexOf('p:__inconnu') === iDernierPoint, `K3 points (${T.ordre.filter((g) => g.startsWith('p:')).length}), puis En route, puis Historique (${T.ordre.join(' › ').slice(0, 160)})`, T.ordre);
        const u1u4 = T.pts.find((p) => /Essais/i.test(p.txt));
        dit(u1u4 && /\b2\b/.test(u1u4.txt) && superU.every((p) => p.logo && /Mondial Relay/.test(p.txt)), 'K4 le point Super U de la rue des Essais porte ses 2 colis, chaque point son transporteur (logo + nom)', superU);
        const vg = T.pts.find((p) => p.id === '900123');
        dit(!!vg && /Vinted Go/.test(vg.txt) && /900123/.test(vg.txt), `K4 la consigne Vinted Go dit l'identifiant de son point (« ${vg && vg.txt.slice(0, 100)} »)`, T.pts);
        await pg.evaluate(() => { const t = document.querySelector('[data-achats-tableau]'); if (t) t.scrollIntoView({ block: 'start' }); });
        await pg.waitForTimeout(500);
        await pg.screenshot({ path: path.join(SHOTS, `tableau-${W}-${th}.png`) });
        // K5 — la sélection a des actions ; « Relier » d'abord (plein), « Prix d'achat » éteint et dit pourquoi.
        // L'achat fini (arrivé chez lui, libre) : retrouvé par la recherche, coché ; « Relier » s'allume pour lui.
        await pg.fill('[data-achats-tableau] [data-tt-recherche] input', 'banc');
        await pg.waitForTimeout(500);
        await pg.click(`[data-achat-tx="${tx('fini')}"] .n-tt-coche`).catch(() => {});
        await pg.waitForTimeout(400);
        const S = await pg.evaluate(() => {
          const b = document.querySelector('[data-tt-barre-sel]'); if (!b) return null;
          const d = [...b.querySelectorAll('[data-tt-action-directe]')].map((e) => ({ k: e.getAttribute('data-tt-action-directe'), plein: !!e.closest('[data-n-variante="plein"], .n-bouton-plein') || /plein/.test(e.className), off: e.getAttribute('aria-disabled') === 'true' || e.disabled }));
          return { d, tout: (b.querySelector('[data-tt-tout-choisir]') || {}).getAttribute ? b.querySelector('[data-tt-tout-choisir]').getAttribute('data-tt-tout-choisir') : '', raison: b.innerText.replace(/\s+/g, ' ') };
        });
        dit(!!S && S.d.length >= 3 && S.d[0].k === 'relier' && S.d[0].plein && !S.d[0].off, `K5 « Relier » en premier, plein, allumé pour l’achat arrivé (${S && S.d.map((x) => x.k + (x.off ? '·éteint' : '')).join(', ')})`, S);
        dit(!!S && S.d.every((x, i) => i === 0 || !x.off), 'K5 les boutons directs ne montrent que ce qui est possible (le reste sous « Plus »)', S);
        await pg.click('[data-tt-barre-sel] [data-tt-action-bas]').catch(() => {}); await pg.waitForTimeout(300);
        const prix = await pg.evaluate(() => { const e = document.querySelector('[data-tt-barre-sel] .n-tt-pop [data-tt-action="prix"]'); return e ? { off: e.getAttribute('aria-disabled') === 'true', txt: e.textContent } : null; });
        dit(!!prix && prix.off && /Vinted/.test(prix.txt), 'K5 « Prix d’achat » éteint sous « Plus », avec SA raison (lu sur Vinted)', prix);
        await pg.screenshot({ path: path.join(SHOTS, `selection-plus-${W}-${th}.png`) });
        await pg.keyboard.press('Escape');
        dit(!!S && Number(S.tout) >= 5, `K5 « Tout sélectionner (${S && S.tout}) »`, S);
        await pg.screenshot({ path: path.join(SHOTS, `selection-${W}-${th}.png`) });
        await pg.keyboard.press('Escape'); await pg.evaluate(() => { const x = document.querySelector('[data-tt-deselect]'); if (x) x.click(); });
        await pg.fill('[data-achats-tableau] [data-tt-recherche] input', ''); await pg.waitForTimeout(400);
        // K6 — « Filtres » : la puce d'un point annonce N ; la choisir montre N lignes.
        await pg.click('[data-tt-menu-plus="filtres"]'); await pg.waitForTimeout(400);
        const puce = await pg.evaluate(() => { const p = [...document.querySelectorAll('[data-ac-filtre="point"] [data-ac-puce]')].find((e) => /Essais|Super U/i.test(e.textContent)); return p ? { k: p.getAttribute('data-ac-puce'), n: Number(p.getAttribute('data-ac-n')) } : null; });
        await pg.screenshot({ path: path.join(SHOTS, `filtres-${W}-${th}.png`) });
        if (puce) { await pg.click(`[data-ac-puce="${puce.k}"]`); await pg.waitForTimeout(600); }
        const apres = await pg.evaluate(() => ({ n: Number((document.querySelector('[data-tt-nombre]') || {}).getAttribute ? document.querySelector('[data-tt-nombre]').getAttribute('data-tt-nombre') : -1), badge: (document.querySelector('[data-ac-filtres-n]') || {}).getAttribute ? document.querySelector('[data-ac-filtres-n]').getAttribute('data-ac-filtres-n') : '' }));
        dit(!!puce && apres.n === puce.n && apres.badge === '1', `K6 la puce annonçait ${puce && puce.n}, la liste en montre ${apres.n}, badge ${apres.badge}`, { puce, apres });
        dit(await pg.evaluate(() => !!document.querySelector('[data-tt-ouvre="tri"]')), 'K6 « Trier » est dans la barre d’outils');
      } else {
        await attendre(pg, () => document.querySelectorAll('.vrm-buy-row, [data-rp-point]').length > 0, 45000);
        await pg.waitForTimeout(1500);
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        dit(deb <= 0, `K7 tél. : aucun défilement horizontal (${deb})`);
        const pts = await pg.evaluate(() => [...document.querySelectorAll('[data-rp-point]')].length);
        dit(pts >= 4, `K7 tél. : un point = une carte (${pts} cartes pour 3 Super U + 1 consigne)`);
        await pg.screenshot({ path: path.join(SHOTS, `tel-${W}-${th}.png`) });
      }
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-colis : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
