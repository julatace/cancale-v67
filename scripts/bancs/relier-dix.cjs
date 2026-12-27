require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  RELIER DIX ARTICLES — touchers, temps, et le lien qui tient (26 déc. 2026, lot ro-relier). Base INVENTÉE.
//  Julien : « Une expérience unique où les gens se disent : waouh, le temps que je gagne. »
//    D  relier 10 ventes à leur achat, au doigt (390) et à l'ordinateur (1512) : touchers comptés, temps mesuré ;
//    K  chaque lien est celui de la rangée touchée (n° de transaction), 10 liens distincts, enregistrés ;
//    S  après un lien, le suivant est là sans rien rouvrir ; la chaîne du dernier relié se voit, avec « Annuler » ;
//    A  « Annuler » défait le dernier lien seulement ;
//    F  le registre figé (src/relier/lienFige.js) porte les liens ; ils tiennent après rechargement.
//  `BANC_VITE=1 BANC_PORT=…` juge un serveur vite déjà lancé ; `AVANT=1` : compte seulement (le code d'avant). `SHOTS=dossier`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs'); const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const AVANT = !!process.env.AVANT, N = Number(process.env.N) || 10;
let ok = 0, ko = 0; const dit = (c, m, d) => { if (AVANT) { console.log(`  ${c ? 'oui' : 'non'} · ${m}`); return c; } if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500))); } return c; };
const attendre = async (pg, f, ms = 20000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(60); } return false; };
const MODELES = ['Adidas Handball Spezial bleu marine', 'Nike Air Force 1 blanc', 'Salomon XT-6 noir', 'Asics Gel Kayano 14 argent', 'New Balance 550 vert', 'Nike Dunk Low panda noir', 'Adidas Samba beige', 'Onitsuka Tiger Mexico 66 jaune', 'Nike Air Max 90 rouge', 'Asics Novablast 4 bleu', 'Saucony Triumph 21 gris', 'New Balance 9060 rose', 'Adidas Gazelle vert', 'Nike Vomero 5 gris', 'Salomon Speedcross 6 orange'];
const TAILLES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47'];
const svg = (h) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><rect width="240" height="240" fill="hsl(${h},12%,82%)"/><path d="M36 156c34-6 58-32 84-46 18 20 48 28 84 28v22H36z" fill="hsl(${h},22%,28%)"/></svg>`);
function baseDix() {
  const b = base(); let k = 0, tx = 99000000000; const achatsDe = new Map();
  for (const r of b.rows) if (/_orders_purchased$/.test(r.id)) achatsDe.set(r.id.replace(/_orders_purchased$/, ''), r);
  for (const r of b.rows) { if (!/_orders_sold$/.test(r.id)) continue; const pr = achatsDe.get(r.id.replace(/_orders_sold$/, '')); if (!pr) continue;
    for (const o of r.data.payload.my_orders || []) { const m = MODELES[k % MODELES.length], t = TAILLES[Math.floor(k / MODELES.length) % TAILLES.length];
      o.title = `${m} taille ${t}`; o.size_title = t; o.photo = { url: svg((k * 37) % 360) };
      pr.data.payload.my_orders.push({ transaction_id: ++tx, conversation_id: tx, title: `${m} ${t}`, price: { amount: String(18 + (k % 9)) + '.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: new Date(Date.parse(o.date) - 15 * 86400e3).toISOString(), photo: { url: svg((k * 37 + 8) % 360) } }); k++; } }
  for (const r of b.rows) if (/_orders_purchased$/.test(r.id)) for (const a of r.data.payload.my_orders || []) if (!a.photo) a.photo = { url: svg((Number(a.transaction_id) * 37) % 360) };
  b.garderEcritures = true; return b;
}
const liens = (pg) => pg.evaluate(() => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let m = null; try { m = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {} for (const [c, e] of Object.entries(m || {})) if (e && e.buyFromId) out[k[7] + ':' + c] = String(e.buyFromId); } return out; });
const feuille = () => { const f = document.querySelector('[data-fr-feuille][data-fr-charge="1"]'); if (!f || document.querySelector('[data-fr-fait]')) return ''; const b = f.querySelector('[data-fr-duel] [data-fr-relier]') || f.querySelector('[data-fr-relier]'); return b ? ((f.querySelector('[data-relier-cible-titre]') || {}).textContent || '') + '|' + b.getAttribute('data-fr-relier') : ''; };

(async () => {
  if (!process.env.BANC_VITE) await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of String(process.env.VUES || '390,1512').split(',').map(Number)) {
    const tel = W < 600, b = baseDix(); console.log(`\n── Relier ${N} · ${W}`);
    const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=ventes', dsf: SHOTS ? 2 : 1 });
    await attendre(pg, () => !!document.querySelector(innerWidth < 600 ? '.vrm-main .n-v3-ligne-corps' : '[data-vt-relier="libre"]'), 200000); await pg.waitForTimeout(2500);
    const shot = async (n) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `${n}-${W}.png`) }); };
    if (SHOTS && process.env.VOIR) { await shot('0-depart'); console.log(await pg.evaluate(() => document.body.innerText.slice(0, 300).replace(/\n+/g, ' | ')), erreurs.slice(0, 3)); }
    const avant = await liens(pg); let touchers = 0, ouvertures = 0, passes = 0, faits = 0, i = 0; const t0 = Date.now(); const attendus = [];
    const toucher = async (sel, idx = 0) => { const r = await pg.evaluate(([s, i]) => { const e = [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length)[i]; if (!e) return false; e.scrollIntoView({ block: 'center' }); (e.matches('button') ? e : e.querySelector('button') || e).click(); return true; }, [sel, idx]); if (r) touchers++; return r; };
    while (faits < N && i < N * 3) {
      let vu = await pg.evaluate(feuille).catch(() => '');
      if (!vu) { i++;
        if (tel) { if (await pg.evaluate(() => !!document.querySelector('[data-vn-v4-retour]'))) await toucher('[data-vn-v4-retour]'); await pg.waitForTimeout(250);
          if (!await toucher('.vrm-main .n-v3-ligne-corps', i - 1)) break; if (!await attendre(pg, () => !!document.querySelector('[data-vn-v4-achat="arelier"]'), 4000)) continue; await toucher('[data-vn-v4-achat="arelier"]'); }
        else if (!await toucher('[data-vt-relier="libre"]', 0)) break;
        if (!await attendre(pg, feuille, 15000)) { console.log('   pas de feuille', i); continue; } vu = await pg.evaluate(feuille); ouvertures++; if (faits === 0) { await pg.waitForTimeout(500); await shot('1-proposition'); } }
      // Pas de proposition en tête : « Passer » (un toucher), jamais un achat pris au hasard dans la liste.
      const duelVu = await attendre(pg, () => !!document.querySelector('[data-fr-duel] [data-fr-relier]'), 1500);
      if (!duelVu && process.env.VOIR) { console.log('   sans duel :', vu, await pg.evaluate(() => [...document.querySelectorAll('[data-fr-suggestions] [data-fr-cle]')].map((x) => x.innerText.replace(/\n+/g, ' ')).join(' / ').slice(0, 300))); await shot('x-sans-duel-' + passes); }
      if (!duelVu) { passes++; if (!await toucher('[data-la-passer]')) await toucher('[data-relier-fermer]'); await pg.waitForTimeout(500); if (++i > N * 3) break; continue; }
      await pg.waitForTimeout(400); vu = await pg.evaluate(feuille) || vu;   // l'œil regarde les deux photos
      const cle = vu.split('|').pop(); attendus.push(cle); await toucher('[data-fr-duel] [data-fr-relier]'); faits++;
      if (faits === 1) { await pg.waitForTimeout(130); await shot('2-relie'); }
      await attendre(pg, (v) => { const f = document.querySelector('[data-fr-feuille]'); if (!f) return true; if (document.querySelector('[data-fr-fait]')) return false; const b = f.querySelector('[data-fr-relier]'); return !!b && !(document.querySelector('[data-fr-feuille]').innerHTML.includes(`data-fr-relier="${v}"`)); }, 6000, cle);
      if (faits === 2) { await pg.waitForTimeout(400); await shot('3-suivant'); }
    }
    const ms = Date.now() - t0; await pg.waitForTimeout(900); const apres = await liens(pg); const neufs = Object.entries(apres).filter(([k, v]) => avant[k] !== v).map(([, v]) => v);
    console.log(`   MESURE ${W} : ${faits} liens · ${touchers} touchers (${ouvertures} ouvertures, ${passes} passés) · ${(ms / 1000).toFixed(1)} s (machine)`);
    dit(neufs.length === N && new Set(neufs).size === N && attendus.every((x) => neufs.includes(x)), 'K les liens enregistrés sont ceux des rangées touchées, tous distincts', { neufs: neufs.length, attendus: attendus.length });
    if (!AVANT) {
      dit(touchers <= N + 2, `D ${N} liens en ${N + 2} touchers au plus`, touchers);
      dit(await pg.evaluate(() => !!document.querySelector('[data-fr-feuille]') && !!document.querySelector('[data-fr-dernier]')), 'S le suivant est déjà là, la chaîne du dernier relié se voit');
      await shot('4-dix');
      await toucher('[data-fr-dernier-annuler]'); await pg.waitForTimeout(1200); const ann = await liens(pg);
      dit(Object.keys(ann).filter((k) => avant[k] !== ann[k]).length === N - 1 && !Object.values(ann).includes(attendus[N - 1]), 'A « Annuler » défait le dernier lien seulement', Object.keys(ann).length);
      const reg = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_liens_figes')).reg.l; } catch (_) { return null; } });
      const actifs = Object.values(reg || {}).filter((x) => x.r > (x.d || 0)).map((x) => x.a.tx);
      dit(attendus.slice(0, N - 1).every((x) => actifs.includes(x)) && !actifs.includes(attendus[N - 1]), 'F le registre figé porte les liens, pas celui annulé', { n: actifs.length });
      await pg.waitForTimeout(1500); await pg.reload(); await pg.waitForTimeout(6000); const rel = await liens(pg);
      dit(attendus.slice(0, N - 1).every((x) => Object.values(rel).includes(x)), 'F après rechargement, tous les liens sont là', Object.keys(rel).length);
      dit(!erreurs.length, 'aucune erreur', erreurs.slice(0, 2));
    }
    await ctx.close();
  }
  await nav.close(); if (srv.listening) srv.close(); console.log(AVANT ? '' : `\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
