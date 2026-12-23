require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  RELIER UNE VENTE À UN ACHAT KOPS (21 déc. 2026, lot vente-achat-kops)
//  Julien : « Je veux qu'on ait aussi la possibilité de relier une vente à un achat Kops. »
//  Base INVENTÉE (design-passe, 1 compte, forme réelle) + la vente « Nike Dunk Low Panda 42 » et, lus sur Kops
//  (`harvest_{owner}_achats_tiers_t3`) :
//    K1 « Nike Dunk Low Panda 42 » payé 80 € (total lu) — seulement dans Kops ;
//    K2 « Nike Dunk Low Panda 42 noir » montant INCERTAIN — seulement dans Kops ;
//    K3 « Adidas achat 1 (Kops) » sans n° de transaction, relié par SON toucher dans l'onglet Achats à l'achat Vinted
//       « Adidas achat 1 » (`harvest_{owner}_achats_liens`) ⇒ UNE rangée.
//  Mesures data-* (390 tactile sombre, 1512 clair et sombre) :
//    F  « Relier un achat » de la vente ouvre la feuille ; K1 et K2 y sont marqués Kops ; K2 dit « — » (jamais 0) et sa raison ;
//       K3 n'apparaît qu'UNE fois (la rangée Vinted marquée Kops) ;
//    N  ouvrir la feuille ne relie rien (aucune liaison par ressemblance) ;
//    T  SON toucher relie K1 : la vente porte l'identité (n° + clé Kops) et le prix 80,00 ; la fiche dit « Acheté via Kops · 80 € · le 12/12 » ;
//    S  une saisie à la main (vente « Adidas spezial », 55 €) reliée à K2 garde 55 ;
//    O  offre sans Kops : K1 et K2 absents, la note compte 2 achats cachés et nomme l’offre qui ouvre Kops (lue dans plan-offres).
//  `BANC_DIST=…` juge un autre build (le code d'avant : rouge attendu). `SHOTS=dossier` garde les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-vente-achat-kops');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const VUES = liste('VUES', '390-sombre,1512-clair,1512-sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400e3;
const T_VENTE = 'Nike Dunk Low Panda', T_SAISIE = 'Adidas spezial';
// (23 déc., §6.4) La note juge la RÈGLE, pas un libellé : l'offre qui ouvre Kops = la PREMIÈRE offre de la grille
// (api/_lib/plan-offres.js, `LIMITES_OFFRES`, dans l'ordre écrit) dont `kops` vaut true ; son nom, celui de l'app (fr).
const OFFRE_KOPS = (() => {
  const R = path.join(__dirname, '..', '..');
  const src = fs.readFileSync(path.join(R, 'api', '_lib', 'plan-offres.js'), 'utf8');
  const cle = ([...src.matchAll(/^\s*(\w+): Object\.freeze\(\{[^\n]*\bkops: (true|false)/gm)].find((m) => m[2] === 'true') || [])[1];
  const nom = cle ? ((new RegExp(`"offres\\.nom\\.${cle}": "([^"]+)"`).exec(fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', 'fr-accueil.js'), 'utf8')) || [])[1]) : null;
  if (!cle || !nom) throw new Error('vente-achat-kops : l’offre qui ouvre Kops est introuvable dans plan-offres.js');
  return { cle, nom };
})();

function baseKops({ plan = 'proprietaire' } = {}) {
  const b = base({ comptes: 1, formeReelle: true });
  const uid = b.accounts[0].vinted_user_id;
  const S = b.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  const v0 = S.data.payload.my_orders[3];   // « à envoyer » : dans la liste « En cours »
  v0.title = 'Nike Dunk Low Panda taille 42';
  const v1 = S.data.payload.my_orders[9];
  v1.title = 'Adidas spezial taille 38';   // « Adidas spezial taille 38 » : un prix d'achat SAISI à la main
  const m = b.main[0].data;
  m.vinted_sale_overrides = { ...(m.vinted_sale_overrides || {}), [String(v1.transaction_id)]: { buyPrice: '55' } };
  const A = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  const vAdidas = A.data.payload.my_orders[1];
  vAdidas.status = 'Commande finalisée'; vAdidas.transaction_user_status = 'completed';
  const iso = (ms) => new Date(ms).toISOString();
  b.rows.push({ id: `harvest_${UID}_achats_tiers_t3`, data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(Date.now() - 600000), comptes: { 'id:444': { id: '444', pseudo: 'achat_kops' } }, achats: {
    'tx:99800000001': { cle: 'tx:99800000001', tx: '99800000001', titre: 'Nike Dunk Low Panda 42', compte: 'achat_kops', compteId: '444', totalC: 8000, statutCode: 450, commandee: '2026-12-12T10:00:00.000Z', photo: 'https://images1.vinted.net/t/kops1/f800/v.jpeg' },
    'tx:99800000002': { cle: 'tx:99800000002', tx: '99800000002', titre: 'Nike Dunk Low Panda 42 noir', compte: 'achat_kops', compteId: '444', prixC: 7000, montantIncertain: true, statutCode: 450, commandee: '2026-12-14T10:00:00.000Z' },
    'item:88001': { cle: 'item:88001', items: ['88001'], titre: 'Adidas achat 1 (Kops)', compte: 'achat_kops', compteId: '444', totalC: 2100, statutCode: 450, commandee: iso(Date.now() - 1.2 * J) },
  } } });
  b.rows.push({ id: `harvest_${UID}_achats_liens`, data: { type: 'achats_liens', v: 1, liens: { 'item:88001': { tx: String(vAdidas.transaction_id), at: Date.now() - 3600e3 } } } });
  if (plan !== 'proprietaire') b.abonnement = { ok: true, acces: true, statut: 'active', plan, configure: true };
  return { b, txVente: String(v0.transaction_id), txSaisie: String(v1.transaction_id), txAdidas: String(vAdidas.transaction_id) };
}

// Les liens enregistrés (la vente : `vinted_sale_overrides[tx]` ou la fiche de SON annonce `vinted_annonce_numeros[item]`).
const liensVentes = (pg) => pg.evaluate(() => { const out = {}; for (const k of ['vinted_sale_overrides', 'vinted_annonce_numeros']) { let m = null; try { m = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {} for (const [c, e] of Object.entries(m || {})) if (e && (e.buyFromId != null || e.buyPrice != null)) out[k + ':' + c] = e; } return out; });
const lienVers = async (pg, achat) => Object.values(await liensVentes(pg)).find((e) => String(e.buyFromId) === achat) || null;
// Ouvrir la vente par SON n° (`data-fl-tx` de la rangée), puis « Relier un achat » : ordinateur, la cellule « Relier » de la
// rangée ; téléphone, la vente puis « Relier un achat » de sa fiche.
async function ouvrirRelier(pg, tx) {
  const vu = await attendre(pg, (t) => [...document.querySelectorAll(`[data-vn-rang="v:${t}"], [data-fl-tx="${t}"]`)].some((e) => e.getClientRects().length), 20000, tx);
  if (!vu) return 'vente-absente';
  const direct = await pg.evaluate((t) => {
    const r = [...document.querySelectorAll(`[data-vn-rang="v:${t}"], [data-fl-tx="${t}"]`)].find((e) => e.getClientRects().length);
    const b = [...r.querySelectorAll('[data-vt-relier="libre"], [data-vt-relier="prix"], [data-vl-relier-achat]')].find((x) => x.getClientRects().length);
    if (b) { b.scrollIntoView({ block: 'center' }); b.click(); return 'rangee'; }
    const c = r.querySelector('.n-v3-ligne-corps') || r; c.scrollIntoView({ block: 'center' }); c.click(); return 'fiche';
  }, tx);
  if (direct === 'fiche') {
    if (!await attendre(pg, () => !!document.querySelector('[data-vn-v4-fiche], [data-vl-liens]'), 8000)) return 'fiche-absente';
    await pg.waitForTimeout(400);
    const ok2 = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-vn-v4-achat="arelier"], [data-vl-liens] [data-vl-relier-achat]')].find((x) => x.getClientRects().length); if (!b) return false; (b.querySelector('button') || b).click(); return true; });
    if (!ok2) return 'pas-de-geste';
  }
  return (await attendre(pg, () => !!document.querySelector('[data-fr-feuille="achat"][data-fr-charge="1"]'), 20000)) ? 'ok' : 'feuille-absente';
}
// Rouvrir la fiche de la vente (téléphone : déjà ouverte ; ordinateur : la rangée).
async function ouvrirFiche(pg, tx) {
  if (await pg.evaluate(() => [...document.querySelectorAll('[data-vn-v4-fiche], [data-vl-liens]')].some((x) => x.getClientRects().length))) return;
  await pg.evaluate((t) => { const r = [...document.querySelectorAll(`[data-vn-rang="v:${t}"], [data-fl-tx="${t}"]`)].find((e) => e.getClientRects().length); if (r) { const c = r.querySelector('.n-v3-ligne-corps, [data-tt-titre]') || r; c.click(); } }, tx);
}
const retour = async (pg) => { await pg.locator('[data-vn-v4-retour]').first().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500); };
const mesureFeuille = () => {
  const f = document.querySelector('[data-fr-feuille="achat"]');
    const rangs = f ? [...f.querySelectorAll('.n-fr-rangee')].filter((r) => r.getClientRects().length) : [];
  const d = rangs.map((r) => ({ cle: r.getAttribute('data-fr-cle'), kops: r.getAttribute('data-fr-kops') || '', prix: r.getAttribute('data-fr-prix'), prixTexte: ((r.querySelector('.n-fr-prix') || {}).textContent || '').trim(), titre: ((r.querySelector('.n-fr-titre') || {}).textContent || '').trim(), meta: ((r.querySelector('.n-fr-meta') || {}).textContent || '').trim(), raison: ((r.querySelector('[data-fr-prix-raison]') || {}).textContent || '').trim(),
    coupe: [...r.querySelectorAll('.n-fr-meta, .n-fr-titre, [data-fr-prix-raison]')].filter((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1).map((x) => x.className + ':' + x.scrollWidth + '/' + x.clientWidth + ',' + x.scrollHeight + '/' + x.clientHeight).join(' ') }));
  const note = f && f.querySelector('[data-fr-note]');
  return { ouverte: !!f, rangs: d, note: note ? { cle: note.getAttribute('data-fr-note'), texte: note.textContent.trim() } : null, deborde: document.documentElement.scrollWidth - innerWidth };
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const vue of VUES) {
      const [W, th] = vue.split('-'); const sombre = th === 'sombre';
      console.log(`\n── Vente ↔ achat Kops · ${W} · ${th}`);
      // ── offre à 20 € (propriétaire) ──
      const { b, txVente, txSaisie, txAdidas } = baseKops();
      const { ctx, pg, erreurs } = await ouvrir(nav, { W: Number(W), sombre, b, url: '/?tab=ventes', dsf: process.env.SHOTS ? 2 : 1 });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await pg.waitForTimeout(4000);
      if (process.env.PILE) { pg.on('pageerror', (e) => console.log('PILE', String(e.stack).slice(0, 2500))); pg.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 2500)); }); }
      const relies = async () => JSON.stringify(Object.entries(await liensVentes(pg)).filter(([, e]) => e.buyFromId != null && String(e.buyFromId) !== '').map(([k, e]) => k + '=' + e.buyFromId).sort());
      const L0 = await relies();
      const r = await ouvrirRelier(pg, txVente);
      if (!dit(r === 'ok', 'F « Relier un achat » de la vente ouvre la feuille', r)) { await pg.screenshot({ path: path.join(SHOTS, `echec-${vue}.png`) }); await ctx.close(); continue; }
      await pg.locator('[data-fr-voir-tout]').first().click({ timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(1200);
      const m = await pg.evaluate(mesureFeuille);
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SHOTS, `feuille-${vue}.png`) });
      const k1 = m.rangs.find((x) => x.cle === '99800000001'), k2 = m.rangs.find((x) => x.cle === '99800000002');
      console.log('    rangées Kops : ' + JSON.stringify(m.rangs.filter((x) => x.kops || /Adidas achat 1\b|Dunk/.test(x.titre))));
      dit(k1 && k1.kops === 'seul' && /Kops/.test(k1.meta) && k1.prix === '80', 'F l’achat Kops K1 est dans la feuille, marqué « Kops », 80 € (montant lu)', k1);
      dit(k2 && k2.kops === 'seul' && k2.prix === 'pas-su' && k2.prixTexte.startsWith('—') && /pas sûr/i.test(k2.raison) && !k2.coupe, 'F K2 au montant incertain : « — » et sa raison dessous, en entier, jamais 0', k2);
      const adidas = m.rangs.filter((x) => x.titre === 'Adidas achat 1' || /Adidas achat 1 \(Kops\)/.test(x.titre));
      dit(adidas.length === 1 && adidas[0].cle === txAdidas && adidas[0].kops === 'toi' && /Kops/.test(adidas[0].meta), 'F l’achat Kops relié dans l’onglet Achats n’apparaît qu’UNE fois (la rangée Vinted, marquée Kops)', adidas);
      dit(m.rangs.filter((x) => x.kops).every((x) => !x.coupe), 'F les rangées Kops ne coupent rien (date, compte, raison : deux lignes au besoin)', m.rangs.filter((x) => x.kops && x.coupe));
      { await pg.locator('[data-fr-recherche]').first().focus().catch(() => {}); await pg.waitForTimeout(250);
        const anneau = await pg.evaluate(() => { const i = document.querySelector('[data-fr-recherche]'), l = i && i.closest('.n-fr-cherche'); if (!i || !l) return null; const ci = getComputedStyle(i), cl = getComputedStyle(l);
          return { focus: document.activeElement === i, entree: ci.outlineStyle !== 'none' && parseFloat(ci.outlineWidth) > 0 || ci.boxShadow !== 'none', o: ci.outlineStyle + ' ' + ci.outlineWidth + ' ' + ci.outlineColor, bs: ci.boxShadow, champ: cl.boxShadow !== 'none' }; });
        await pg.screenshot({ path: path.join(SHOTS, `recherche-focus-${vue}.png`) });
        dit(anneau && anneau.focus && !anneau.entree && anneau.champ, 'F recherche au focus : UN anneau (celui du champ, qui suit son arrondi), aucun 2e contour dedans', anneau);
        await pg.evaluate(() => document.activeElement && document.activeElement.blur()); }
      dit(!m.note && m.deborde <= 1, 'F offre à 20 € : aucune note de Kops caché, rien ne déborde', m);
      dit((await relies()) === L0, 'N ouvrir la feuille ne relie rien (aucune liaison par ressemblance)');
      // T — SON toucher relie K1.
      await pg.locator('[data-fr-cle="99800000001"] [data-fr-relier]').first().click().catch(() => {});
      const t0 = Date.now(); let e = null; while (Date.now() - t0 < 15000 && !(e = await lienVers(pg, '99800000001'))) await pg.waitForTimeout(300);
      const lie = !!e; e = e || {};
      dit(lie && e.buyFromId === '99800000001' && e.buyFrom && e.buyFrom.kopsCle === 'tx:99800000001' && e.buyPrice === '80,00' && e.buyFrom && e.buyFrom.via === 'kops', 'T SON toucher : la vente porte l’identité (n° + clé Kops) et le prix 80,00 lu dans Kops', e);
      await pg.waitForTimeout(1500);
      await pg.screenshot({ path: path.join(SHOTS, `relie-${vue}.png`) });
      // La fiche de la vente : « Acheté via Kops · 80 € · le 12/12 ».
      await attendre(pg, () => !document.querySelector('[data-fr-feuille]'), 6000);
      await ouvrirFiche(pg, txVente);
      await attendre(pg, () => !!document.querySelector('[data-vak-achat]'), 8000);
      const f = await pg.evaluate(() => { const x = [...document.querySelectorAll('[data-vak-achat]')].find((y) => y.getClientRects().length); return x ? { etat: x.getAttribute('data-vak-achat'), texte: x.innerText.replace(/\s+/g, ' ').trim() } : null; });
      dit(f && f.etat === 'lu' && /Acheté via Kops · 80\s€ · le 12\/12/.test(f.texte), 'T la fiche de la vente dit « Acheté via Kops · 80 € · le 12/12 »', f);
      await pg.screenshot({ path: path.join(SHOTS, `fiche-${vue}.png`) });
      // S — la vente au prix SAISI (55) reliée à K2 garde 55.
      await retour(pg);
      const r2 = await ouvrirRelier(pg, txSaisie);
      if (r2 === 'ok') {
        await pg.evaluate(() => { const vt = document.querySelector('[data-fr-voir-tout]'); if (vt) vt.click(); });
        await pg.waitForTimeout(500);
        await pg.locator('[data-fr-cle="99800000002"] [data-fr-relier]').first().click().catch(() => {});
        const t1 = Date.now(); while (Date.now() - t1 < 15000 && !(await lienVers(pg, '99800000002'))) await pg.waitForTimeout(300);
      }
      const e2 = (await lienVers(pg, '99800000002')) || {};
      dit(r2 === 'ok' && e2.buyFromId === '99800000002' && e2.buyPrice === '55' && e2.buyFrom && e2.buyFrom.price == null, 'S relier K2 (montant incertain) à une vente au prix SAISI : 55 reste, aucun montant inventé', { r2, e2 });
      dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 3));
      await ctx.close();
      // ── offre Extension (10 €) : Kops caché, et dit ──
      const x = baseKops({ plan: 'solo' });
      const o2 = await ouvrir(nav, { W: Number(W), sombre, b: x.b, url: '/?tab=ventes', dsf: process.env.SHOTS ? 2 : 1 });
      await o2.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await o2.pg.waitForTimeout(4000);
      const r3 = await ouvrirRelier(o2.pg, x.txVente);
      if (r3 === 'ok') { await o2.pg.locator('[data-fr-voir-tout]').first().click({ timeout: 3000 }).catch(() => {}); await o2.pg.waitForTimeout(1000); }
      const m3 = r3 === 'ok' ? await o2.pg.evaluate(mesureFeuille) : null;
      await o2.pg.screenshot({ path: path.join(SHOTS, `offre-sans-kops-${vue}.png`) });
      dit(m3 && !m3.rangs.some((x) => x.kops === 'seul') && m3.note && m3.note.cle === 'kops-offre' && /\(2\)/.test(m3.note.texte) && m3.note.texte.includes(OFFRE_KOPS.nom), `O offre sans Kops (Solo, app entière) : achats Kops absents, la note compte 2 achats cachés et nomme l’offre qui ouvre Kops (« ${OFFRE_KOPS.nom} », lue dans plan-offres)`, { r3, note: m3 && m3.note, kops: m3 && m3.rangs.filter((x) => x.kops) });
      await o2.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
