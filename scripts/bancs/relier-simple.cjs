require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  RELIER — LA FEUILLE UNIQUE (12 déc. 2026, lot relier-simple). Julien : « Pour relier les articles c'est assez compliqué. »
//  Base INVENTÉE (design-passe : 3 comptes ; chaque vente a SON achat arrivé 15 j avant, une sur cinq trois achats identiques —
//  l'égalité). 390 × 844 tactile et 1512 × 950, sombre par défaut (THEMES=clair,sombre pour les deux). Mesures data-* et boîtes :
//    F  Ventes ▸ « Relier » d'une vente ouvre LA feuille (`data-fr-feuille`) : l'objet en haut, « Suggestions » (la meilleure
//       marquée), « Tous mes achats » avec une recherche ; rien ne déborde ; « Relier » ≥ 44 px ;
//    N  ouvrir la feuille ne relie RIEN (liens enregistrés et ventes « libres » inchangés) ;
//    T  relier = 2 touchers depuis la liste (« Relier » de la vente, « Relier » de la suggestion) : la feuille se ferme, la vente
//       n'est plus « libre », et le lien est ENREGISTRÉ (relu dans le stockage) sans autre toucher ;
//    U  « Annuler » (la pilule du geste) défait le lien : la vente redevient « libre », rien n'est enregistré ;
//    E  une vente à égalité (trois achats identiques) : AUCUNE suggestion marquée meilleure, « à égalité » dit ;
//    R  la recherche filtre « Tous » ;
//    I  Achats ▸ « Relier à une vente / annonce » ouvre la MÊME feuille, l'achat en haut.
//    D  (20 déc., relier-clair — Julien : « beaucoup plus simple, beaucoup plus explicatif ») UNE phrase dit ce que relier fait ;
//       LA proposition en tête : les deux côte à côte (photo, titre, prix), POURQUOI, « Relier » et « Ce n'est pas ça » (≥ 44 px) ;
//       « Ce n'est pas ça » écarte sans rien relier ;
//    G  (20 déc. — « ça me passe à un fond gris ») chaque surface de Relier (la feuille, « Relier en glissant » d'Achats, « Filtres
//       et lots ») a le fond de la page v4 (--n-fond), jamais l'ardoise d'avant (#22262B la nuit).
//  `BANC_DIST=…` juge un autre build (le code d'avant : rouge attendu). `SHOTS=dossier` garde les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-relier-simple');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const sansToasts = async (pg) => { await pg.evaluate(() => { for (const e of document.querySelectorAll('body *')) { if (getComputedStyle(e).position !== 'fixed' || !/paires? numérotées?|articles? numérotés?/.test(e.textContent || '') || e.closest('.n-onglets, .vrm-tabbar')) continue;
  const f = [...e.querySelectorAll('button')].find((b) => /fermer|close|×/i.test((b.getAttribute('aria-label') || '') + b.textContent)); if (f) { f.click(); break; } } }).catch(() => {}); await pg.waitForTimeout(400); };

const MODELES = ['Adidas Handball Spezial bleu marine', 'Nike Air Force 1 blanc', 'Salomon XT-6 noir', 'Asics Gel Kayano 14 argent', 'New Balance 550 vert', 'Nike Dunk Low panda noir',
  'Adidas Samba beige', 'Onitsuka Tiger Mexico 66 jaune', 'Nike Air Max 90 rouge', 'Asics Novablast 4 bleu', 'Saucony Triumph 21 gris', 'New Balance 9060 rose', 'Adidas Gazelle vert', 'Nike Vomero 5 gris', 'Salomon Speedcross 6 orange'];
const TAILLES = ['36', '37', '38', '39', '40', '41', '42', '43', '44', '45', '46', '47'];
const svg = (h) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="hsl(${h},40%,62%)"/><path d="M14 52c10-2 18-10 26-14 6 6 16 8 26 8v8H14z" fill="hsl(${h},30%,30%)"/></svg>`);
function baseRelier() {
  const b = base();
  const attendu = new Map();
  let k = 0, tx = 99000000000;
  const achatsDe = new Map();
  for (const r of b.rows) if (/_orders_purchased$/.test(r.id)) achatsDe.set(r.id.replace(/_orders_purchased$/, ''), r);
  for (const r of b.rows) {
    if (!/_orders_sold$/.test(r.id)) continue;
    const pr = achatsDe.get(r.id.replace(/_orders_sold$/, '')); if (!pr) continue;
    const achats = pr.data.payload.my_orders;
    for (const o of r.data.payload.my_orders || []) {
      const m = MODELES[k % MODELES.length], t = TAILLES[Math.floor(k / MODELES.length) % TAILLES.length];
      o.title = `${m} taille ${t}`; o.size_title = t;
      if (!o.photo) o.photo = { url: svg((k * 37) % 360) };
      const d = new Date(Date.parse(o.date) - 15 * 86400e3).toISOString();
      const genre = k % 5 === 4 ? 'egalite' : 'meilleure';
      attendu.set(o.title, genre);
      const nb = genre === 'egalite' ? 3 : 1;
      for (let j = 0; j < nb; j++) achats.push({ transaction_id: ++tx, conversation_id: tx, title: `${m} ${t}`, price: { amount: String(18 + (k % 9)) + '.0', currency_code: 'EUR' },
        status: 'Commande finalisée', date: new Date(Date.parse(d) - j * 3600e3).toISOString(), photo: { url: svg((k * 37 + j * 90) % 360) } });
      k++;
    }
  }
  for (const r of b.rows) if (/_orders_purchased$/.test(r.id)) for (const a of r.data.payload.my_orders || []) if (!a.photo) a.photo = { url: svg((Number(a.transaction_id) * 37) % 360) };
  return { b, attendu };
}

const mesure = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const R = (e) => e.getBoundingClientRect();
  const f = document.querySelector('[data-fr-feuille]');
  const boite = f && f.closest('.vrm-relier-feuille-boite');
  const rel = f ? [...f.querySelectorAll('[data-fr-relier]')].filter(vis) : [];
  const petits = f ? [...f.querySelectorAll('button')].filter(vis).filter((b) => R(b).height < 43.5 || R(b).width < 43.5).map((b) => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 30)) : [];
  return { ouverte: !!f, sens: f ? f.getAttribute('data-fr-feuille') : '', titre: ((f && f.querySelector('[data-relier-cible-titre]')) || { textContent: '' }).textContent.trim(),
    certains: f && f.querySelector('[data-fr-certains]') ? Number(f.querySelector('[data-fr-certains]').getAttribute('data-fr-certains')) : 0,
    // (20 déc.) la proposition en tête (`data-fr-duel`) est une suggestion : seule, la liste « Autres suggestions » ne s'affiche pas.
    suggestions: f && f.querySelector('[data-fr-suggestions]') ? Number(f.querySelector('[data-fr-suggestions]').getAttribute('data-fr-suggestions')) : (f && f.querySelector('[data-fr-duel]') ? 1 : 0),
    meilleure: !!(f && f.querySelector('[data-fr-meilleure] [data-fr-relier]')), egalite: !!(f && f.querySelector('[data-la-egalite]')),
    raison: ((f && f.querySelector('[data-fr-meilleure] [data-fr-raison]')) || { textContent: '' }).textContent.trim(),
    // (18 déc., relier-achat-suggestions) avec des suggestions, la liste attend « Voir tout » (son nombre, sa recherche derrière).
    tous: f && f.querySelector('[data-fr-tous]') ? Number(f.querySelector('[data-fr-tous]').getAttribute('data-fr-tous')) : (f && f.querySelector('[data-fr-voir-tout]') ? Number(f.querySelector('[data-fr-voir-tout]').getAttribute('data-fr-voir-tout')) : -1),
    recherche: !!(f && (f.querySelector('[data-fr-recherche]') || f.querySelector('[data-fr-voir-tout]'))),
    relierH: rel.length ? Math.min(...rel.map((b) => Math.round(R(b).height))) : 0, petits, oui: !!document.querySelector('[data-la-oui]'),
    phrase: ((f && f.querySelector('[data-fr-phrase]')) || { textContent: '' }).textContent.trim(),
    gain: ((f && f.querySelector('[data-fr-gain]')) || { textContent: '' }).textContent.trim(),
    duel: (() => { const d = f && f.querySelector('[data-fr-duel]'); if (!d || !vis(d)) return null;
      const cartes = [...d.querySelectorAll('[data-fr-duel-cote]')].filter(vis);
      const rc = cartes.map(R);
      const btn = (q) => { const x = d.querySelector(q); return x && vis(x) ? Math.round(Math.min(R(x).height, R(x).width)) : 0; };
      return { cle: d.getAttribute('data-fr-duel'), n: cartes.length,
        coteACote: rc.length === 2 && Math.abs(rc[0].top - rc[1].top) < 4 && rc[0].right <= rc[1].left + 1,
        photos: cartes.filter((c) => c.querySelector('.n-fr-duel-photo img')).length,
        titres: cartes.filter((c) => (c.querySelector('.n-fr-duel-titre') || { textContent: '' }).textContent.trim().length > 2).length,
        prix: cartes.filter((c) => /\d.*€/.test((c.querySelector('[data-fr-duel-prix]') || { textContent: '' }).textContent)).length,
        pourquoi: ((d.querySelector('[data-fr-duel-pourquoi]')) || { textContent: '' }).textContent.trim(),
        relier: btn('[data-fr-relier]'), pasCa: btn('[data-fr-pas-ca]') }; })(),
    deborde: boite ? [...boite.querySelectorAll('.n-fr-rangee, .n-fr-cible, .n-fr-duel-carte')].filter(vis).some((e) => R(e).right > R(boite).right + 1) : true, debordePage: document.documentElement.scrollWidth - innerWidth };
};
// G — le fond calculé d'une surface comparé au jeton de page v4 (une sonde `background: var(--n-fond)` posée au même endroit).
const fondDe = (pg, sel) => pg.evaluate((sel) => {
  const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!e) return null;
  const sonde = document.createElement('div'); sonde.style.cssText = 'position:fixed;width:1px;height:1px;background:var(--n-fond)'; (e.parentElement || document.body).appendChild(sonde);
  const attendu = getComputedStyle(sonde).backgroundColor; sonde.remove();
  return { fond: getComputedStyle(e).backgroundColor, attendu };
}, sel);
const liensLocaux = (pg) => pg.evaluate(() => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let m = null; try { m = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { m = null; } for (const [c, e] of Object.entries(m || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[k + ':' + c] = String(e.buyFromId); } return JSON.stringify(Object.entries(out).sort()); });
// L'état « sans achat » de la cible : à l'ordinateur, le nombre de cellules « Relier » libres ; au téléphone, la rangée « Achat » de la vente ouverte.
const libres = (pg) => pg.evaluate(() => { const v = document.querySelector('[data-vn-v4-achat]'); if (v && v.getClientRects().length) return v.getAttribute('data-vn-v4-achat') === 'arelier' ? 1 : 0;
  return [...document.querySelectorAll('[data-vt-relier="libre"]')].filter((e) => e.getClientRects().length).length; });
const boutonAnnuler = (pg) => pg.evaluate(() => [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /^annuler$/i.test(x.textContent.trim())).length);
const fermer = async (pg) => { await pg.locator('[data-relier-feuille] [data-relier-fermer]').first().click({ timeout: 4000 }).catch(() => {}); await attendre(pg, () => !document.querySelector('[data-relier-feuille]'), 5000); };
// Ouvrir « Relier » de la i-ème vente. Ordinateur : la cellule « Relier » de la colonne Achat (1 toucher). Téléphone : la vente
// (1 toucher) puis « Relier un achat » de sa fiche (1 toucher). Rend le nombre de touchers, ou 0 (pas de feuille).
const tel = (pg) => pg.evaluate(() => innerWidth < 600);
const ouvrirRangee = async (pg, i) => {
  if (await tel(pg)) {
    if (!await pg.evaluate(() => !!document.querySelector('[data-vn-v4-achat]'))) {
      const okc = await pg.evaluate((i) => { const r = [...document.querySelectorAll('.vrm-main .n-v3-ligne-corps')].filter((e) => e.getClientRects().length)[i]; if (!r) return false; r.scrollIntoView({ block: 'center' }); r.click(); return true; }, i);
      if (!okc) return 0;
      if (!await attendre(pg, () => !!document.querySelector('[data-vn-v4-fiche]'), 8000)) return 0;
      await pg.waitForTimeout(400);
    }
    const ar = await pg.evaluate(() => { const b = document.querySelector('[data-vn-v4-achat="arelier"]'); if (!b) return false; (b.querySelector('button') || b).click(); return true; });
    if (!ar) return 0;
    return (await attendre(pg, () => !!document.querySelector('[data-fr-feuille][data-fr-charge="1"] :is([data-fr-tous], [data-fr-voir-tout])'), 12000)) ? 2 : 0;
  }
  await pg.evaluate((i) => { const r = [...document.querySelectorAll('[data-vt-relier="libre"]')].filter((e) => e.getClientRects().length)[i]; if (r) { r.scrollIntoView({ block: 'center' }); r.click(); } }, i);
  return (await attendre(pg, () => !!document.querySelector('[data-fr-feuille][data-fr-charge="1"] :is([data-fr-tous], [data-fr-voir-tout])'), 12000)) ? 1 : 0;
};
const retourListe = async (pg) => { if (await tel(pg)) { await pg.locator('[data-vn-v4-retour]').first().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500); } };

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const { b, attendu } = baseRelier();
  // (20 déc.) La ligne `main` GARDE ce que l'app écrit, comme la vraie base (design-passe `garderEcritures`) : sans lui, une relecture
  // du nuage effaçait un lien enregistré au milieu du parcours (mesuré : « Ce n'est pas ça » semblait délier le lien d'avant). Chaque
  // passage repart de la base d'origine.
  b.garderEcritures = true;
  const mainOrigine = b.main[0] ? JSON.stringify(b.main[0].data) : null;
  try {
    for (const W of LARG) for (const th of THEMES) {
      if (mainOrigine) b.main[0].data = JSON.parse(mainOrigine);
      const tel = W < 600;
      console.log(`\n── Relier (feuille unique) · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await ouvrir(nav, { W: tel ? 390 : 1512, sombre: th === 'sombre', b, url: '/?tab=ventes', dsf: DSF });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await attendre(pg, () => !!document.querySelector(innerWidth < 600 ? '.vrm-main .n-v3-ligne-corps' : '[data-vt-relier="libre"]'), 60000);
      await pg.waitForTimeout(1500); await sansToasts(pg);
      const n = tel ? 40 : await libres(pg);
      let vuM = false, vuE = false, vuR = false, vuP = false;
      let vuF = false;
      for (let i = 0; i < Math.min(n, tel ? 40 : 12) && (!vuM || !vuE || !vuP); i++) {
        const L0 = await liensLocaux(pg);
        let N0 = 0;
        if (tel) {   // la vente d'abord (ouverte, sa rangée « Achat » lue), puis « Relier un achat »
          const okc = await pg.evaluate((i) => { const r = [...document.querySelectorAll('.vrm-main .n-v3-ligne-corps')].filter((e) => e.getClientRects().length)[i]; if (!r) return false; r.scrollIntoView({ block: 'center' }); r.click(); return true; }, i);
          if (!okc || !await attendre(pg, () => !!document.querySelector('[data-vn-v4-fiche]'), 8000)) { await retourListe(pg); continue; }
          await pg.waitForTimeout(300);
          if (!await pg.evaluate(() => !!document.querySelector('[data-vn-v4-achat="arelier"]'))) { await retourListe(pg); continue; }
        }
        N0 = await libres(pg);
        const touchesOuvrir = await ouvrirRangee(pg, i);
        if (!touchesOuvrir) { if (!vuF) dit(false, `F la feuille unique s’ouvre depuis « Relier » (vente ${i})`); vuF = true; await fermer(pg); await retourListe(pg); if (!tel) break; continue; }
        vuF = true;
        await pg.waitForTimeout(500);
        const m = await pg.evaluate(mesure);
        const gk = [...attendu.keys()].find((k) => m.titre.endsWith(k)); const g = gk ? attendu.get(gk) : '?';
        if (g === 'meilleure' && !vuM && m.meilleure) {
          vuM = true;
          await pg.screenshot({ path: path.join(SHOTS, `feuille-${W}-${th}.png`) });
          dit(m.ouverte && m.sens === 'achat', 'F « Relier » d’une vente ouvre LA feuille unique', m);
          // (27 déc., Julien : « proposer d'abord de saisir le prix d'achat ») le prix EN TÊTE, un champ que l'iPhone ne zoome pas, et rien n'est écrit sans « Enregistrer ».
          const px = await pg.evaluate(() => { const b = document.querySelector('[data-fr-prix-main]'), c = document.querySelector('[data-fr-prix-champ]'), s0 = document.querySelector('.n-fr-corps'); if (!b || !c) return null; const r = c.getBoundingClientRect(); return { avant: s0 && b.getBoundingClientRect().bottom <= s0.getBoundingClientRect().top + 1, h: Math.round(r.height), police: parseFloat(getComputedStyle(c).fontSize), eteint: document.querySelector('[data-fr-prix-ok]').disabled }; });
          dit(px && px.avant && px.h >= 44 && px.police >= 16 && px.eteint, 'P sans achat relié : le prix d’achat d’abord (≥ 44 px, ≥ 16 px), vide ⇒ rien à enregistrer', px);
          dit(m.suggestions >= 1 && m.meilleure && /taille/.test(m.raison), `F « Suggestions » : la meilleure marquée, sa raison (« ${m.raison} »)`);
          dit(m.tous >= 0 && m.recherche, `F « Tous mes achats » + recherche (${m.tous})`);
          dit(m.relierH >= 44 && !m.petits.length, `F « Relier » ≥ 44 px (${m.relierH}), aucune cible < 44`, m.petits);
          dit(!m.deborde && m.debordePage <= 1, 'F rien ne déborde', m);
          dit(!m.oui, 'F aucune étape « Oui »');
          // (26 déc., « pas beaucoup de phrases ») plus de phrase : le bénéfice que ce lien donnera, en chiffres.
          dit(!m.phrase && /[+−]\d/.test(m.gain), `D aucune phrase, le bénéfice en chiffres (« ${m.gain} »)`);
          const d = m.duel || {};
          dit(!!m.duel && d.n === 2 && d.coteACote, 'D la proposition en tête : les deux côte à côte', m.duel);
          dit(!!m.duel && d.photos === 2 && d.titres === 2 && d.prix === 2, 'D … chacun avec sa photo, son titre et son prix', m.duel);
          dit(!!m.duel && d.pourquoi.length > 5, `D … POURQUOI elle est proposée (« ${d.pourquoi || ''} »)`);
          dit(!!m.duel && d.relier >= 44 && d.pasCa >= 44, `D « Relier » et « Ce n’est pas ça », ≥ 44 px (${d.relier}/${d.pasCa})`);
          const g = await fondDe(pg, '[data-fr-feuille]');
          dit(!!g && g.fond === g.attendu, `G la feuille a le fond de la page v4 (${g && g.fond} = ${g && g.attendu})`, g);
          dit((await liensLocaux(pg)) === L0, 'N ouvrir la feuille ne relie rien');
          // T — le 2e toucher relie.
          await pg.locator('[data-fr-meilleure] [data-fr-relier]').first().click();
          // (26 déc.) la feuille est déjà sur l'article suivant (le dernier lien en tête, avec « Annuler »), ou fermée s'il n'y en a plus.
          const ferme = await attendre(pg, () => !document.querySelector('[data-relier-feuille]') || !!document.querySelector('[data-fr-dernier]'), 8000);
          await pg.waitForTimeout(600);
          const N1 = await libres(pg), ann = await boutonAnnuler(pg);
          await pg.screenshot({ path: path.join(SHOTS, `relie-${W}-${th}.png`) });
          const touchers = (tel ? touchesOuvrir - 1 : touchesOuvrir) + 1;   // depuis l'article (la vente ouverte au téléphone, la rangée à l'ordinateur)
          dit(ferme && N1 === N0 - 1 && ann >= 1 && touchers <= 2, `T ${touchers} touchers depuis l'article : le suivant est là (ou la feuille se ferme), la vente est reliée (${N0} → ${N1}), « Annuler » offert (${ann})`);
          // U — « Annuler » défait.
          await pg.evaluate(() => { const x = [...document.querySelectorAll('button')].find((y) => y.getClientRects().length && /^annuler$/i.test(y.textContent.trim())); if (x) x.click(); });
          await pg.waitForTimeout(1500); await fermer(pg); await pg.waitForTimeout(5500);
          const N2 = await libres(pg), L2 = await liensLocaux(pg);
          dit(N2 === N0 && L2 === L0, `U « Annuler » : la vente redevient libre (${N2}/${N0}), rien d’enregistré`);
          // T bis — sans « Annuler », le lien est enregistré.
          if (await ouvrirRangee(pg, tel ? i : i)) {
            await pg.waitForTimeout(400);
            await pg.locator('[data-fr-meilleure] [data-fr-relier]').first().click().catch(() => {});
            const enr = await attendre(pg, (l0) => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let mm = null; try { mm = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {} for (const [c, e] of Object.entries(mm || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[k + ':' + c] = String(e.buyFromId); } return JSON.stringify(Object.entries(out).sort()) !== l0; }, 15000, L0);
            dit(enr, 'T sans « Annuler », le lien est ENREGISTRÉ (2 touchers, aucun autre)');
            // la même vente, rouverte : « Relié » en tête (le certain), « Délier » à côté.
            await pg.waitForTimeout(800); await fermer(pg);
            const rel = await pg.evaluate(() => [...document.querySelectorAll('[data-vt-relier], [data-vn-v4-achat]')].filter((e) => e.getClientRects().length && /relie/.test(e.getAttribute('data-vt-relier') || e.getAttribute('data-vn-v4-achat') || '') && !/arelier|libre/.test(e.getAttribute('data-vt-relier') || e.getAttribute('data-vn-v4-achat') || '')).length);
            dit(rel >= 1, `T la vente dit son achat (${rel})`);
          }
          await retourListe(pg);
          continue;
        }
        if (vuM && !vuP && m.duel) {
          vuP = true;
          const avant = m.duel.cle;
          const Lav = await liensLocaux(pg);   // juste avant le toucher : ce que « Ce n'est pas ça » ne doit pas changer
          const pil = () => pg.evaluate(() => { const x = document.querySelector('[data-geste-pilule], .vrm-geste-pilule, [role="status"]'); return x ? x.textContent.trim().slice(0, 80) : ''; });
          const pilAv = await pil();
          await pg.locator('[data-fr-duel] [data-fr-pas-ca]').first().click();
          await pg.waitForTimeout(400);
          const m2 = await pg.evaluate(mesure);
          await pg.screenshot({ path: path.join(SHOTS, `pas-ca-${W}-${th}.png`) });
          dit(!m2.duel || m2.duel.cle !== avant, `D « Ce n’est pas ça » écarte la proposition (${avant} → ${m2.duel ? m2.duel.cle : 'aucune'})`);
          { const Lp = await liensLocaux(pg); dit(Lp === Lav, 'D … et ne relie rien', Lp === Lav ? undefined : { ouverture: L0, avant: Lav, apres: Lp, pilAv, pilAp: await pil() }); }
        }
        if (g === 'egalite' && !vuE) {
          vuE = true;
          await pg.screenshot({ path: path.join(SHOTS, `egalite-${W}-${th}.png`) });
          dit(!m.meilleure && m.egalite && m.suggestions >= 2, `E égalité : aucune meilleure, « à égalité » dit, ${m.suggestions} suggestions`, m);
          { const Le = await liensLocaux(pg); dit(Le === L0, 'E … rien n’est relié', Le === L0 ? undefined : { avant: L0, apres: Le }); }
        }
        if (!vuR && m.tous > 1) {
          vuR = true;
          await pg.locator('[data-fr-voir-tout]').click({ timeout: 1500 }).catch(() => {});
          await pg.waitForTimeout(300);
          await pg.locator('[data-fr-recherche]').fill('zzzz introuvable');
          await pg.waitForTimeout(300);
          const v = await pg.evaluate(() => !!document.querySelector('[data-fr-vide]'));
          await pg.locator('[data-fr-recherche]').fill(m.titre.split(' ')[0] || '');
          await pg.waitForTimeout(300);
          const t2 = await pg.evaluate(() => Number((document.querySelector('[data-fr-tous]') || { getAttribute: () => -1 }).getAttribute('data-fr-tous')));
          await pg.screenshot({ path: path.join(SHOTS, `recherche-${W}-${th}.png`) });
          dit(v && t2 >= 0 && t2 <= m.tous, `R la recherche filtre « Tous » (${m.tous} → ${t2}, rien pour « zzzz »)`);
        }
        await fermer(pg); await retourListe(pg);
      }
      dit(vuM, 'F une vente avec une meilleure proposition a été vue');
      dit(vuE, 'E une vente à égalité a été vue');
      dit(vuP, 'D « Ce n’est pas ça » a été essayé');
      dit(!erreurs.length, 'aucune erreur de page (Ventes)', erreurs.slice(0, 3));
      await ctx.close();

      // I — depuis un achat.
      const A = await ouvrir(nav, { W: tel ? 390 : 1512, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: DSF });
      await A.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      await attendre(A.pg, () => !!document.querySelector('.vrm-buy-more, [data-achats-tableau] [data-tt-ligne]'), 40000);
      await A.pg.waitForTimeout(1500); await sansToasts(A.pg);
      // G — « Relier » d'Achats (« Relier en glissant ») : le fond de la page v4, pas l'ardoise d'avant.
      {
        // Au téléphone, « Relier » (data-glisser-ouvrir) est dans le menu « ⋯ » d'Achats (`data-ach-plus`) : on l'ouvre d'abord.
        if (tel) { await A.pg.locator('[data-ach-plus]').first().click({ timeout: 4000 }).catch(() => {}); await A.pg.waitForTimeout(700); }
        const okg = await A.pg.evaluate(() => { const x = [...document.querySelectorAll('[data-glisser-ouvrir]')].find((y) => y.getClientRects().length); if (!x) return false; x.scrollIntoView({ block: 'center' }); x.click(); return true; })
          // au téléphone (Achats v4), sans pilule visible : le geste même des entrées « Relier » de l'app (`vrm:relier-ouvrir`).
          || (tel && await A.pg.evaluate(() => { try { window.__vrmRelierCible = { at: Date.now(), cible: '', retour: '' }; window.dispatchEvent(new Event('vrm:relier-ouvrir')); return true; } catch (_) { return false; } }));
        if (okg) {
          await attendre(A.pg, () => !!document.querySelector('.vrm-rg'), 10000);
          await A.pg.waitForTimeout(600);
          // G2 (21 déc.) la colonne des achats MONTRE les achats libres de la base (aucun « … » sans fin, jamais vide quand il y en a).
          await attendre(A.pg, () => !!document.querySelector('.vrm-rg [data-glisser-achats] .vrm-rg-achat'), 12000);
          const g2 = await A.pg.evaluate(() => ({ n: [...document.querySelectorAll('.vrm-rg [data-glisser-achats] .vrm-rg-achat')].filter((x) => x.getClientRects().length).length,
            attente: !!document.querySelector('[data-glisser-attente]'), vide: !!document.querySelector('[data-glisser-vide="achats"]'), total: (document.querySelector('[data-glisser-achats]') || { getAttribute: () => '' }).getAttribute('data-glisser-achats') }));
          dit(g2.n >= 1 && !g2.attente && !g2.vide, `G2 « Relier » d’Achats : la colonne des achats montre ses achats libres (${g2.n} vus sur ${g2.total})`, g2);
          await A.pg.screenshot({ path: path.join(SHOTS, `glisser-${W}-${th}.png`) });
          const g = await fondDe(A.pg, '.vrm-rg');
          // H — (20 déc.) le filtre choisi (« Libres ») n'est pas une capsule blanche : rayon ≤ 12, fond à moins de 30 % de l'encre.
          // Au téléphone (côte à côte), le choix de chaque colonne est une pastille qui ouvre les filtres : on juge sa forme dessinée.
          const h = await A.pg.evaluate(() => { const x = [...document.querySelectorAll('.vrm-rg [data-glisser-filtre][aria-pressed="true"]')].find((y) => y.getClientRects().length)
              || [...document.querySelectorAll('.vrm-rg [data-rg-pilule] .vrm-rg-pilule-in')].find((y) => y.getClientRects().length); if (!x) return null;
            const rgb = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number); return /^color\(/.test(String(c)) ? v.map((x, i) => (i < 3 ? x * 255 : x)) : v; }, lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
            const cs = getComputedStyle(x), f = rgb(cs.backgroundColor), p = rgb(getComputedStyle(document.querySelector('.vrm-rg')).backgroundColor);
            // « plein » : un fond opaque très loin de celui de la feuille (la capsule blanche en sombre, noire en clair).
            return { rayon: parseFloat(cs.borderTopLeftRadius), fond: cs.backgroundColor, feuille: getComputedStyle(document.querySelector('.vrm-rg')).backgroundColor, plein: (f.length > 3 ? f[3] : 1) > 0.5 && Math.abs(lum(f) - lum(p)) > 110 }; });
          dit(!!h && h.rayon <= 12 && !h.plein, `H le filtre choisi : une tuile (rayon ${h && h.rayon} px), pas une capsule pleine à l'encre`, h);
          dit(!!g && g.fond === g.attendu, `G « Relier » d’Achats a le fond de la page v4 (${g && g.fond} = ${g && g.attendu})`, g);
          await A.pg.locator('.vrm-rg-fermer').first().click({ timeout: 3000 }).catch(() => {});
          await attendre(A.pg, () => !document.querySelector('.vrm-rg'), 5000);
          await A.pg.waitForTimeout(400);
        } else dit(false, 'G « Relier » d’Achats (data-glisser-ouvrir) trouvé');
      }
      let ouvert = false;
      if (tel && await A.pg.evaluate(() => !!document.querySelector('[data-achats-serie]'))) {
        // Au téléphone, Achats (tableau v4) : « N achats arrivés sans vente » ouvre la feuille sur le 1er achat libre (série).
        await A.pg.evaluate(() => { const x = document.querySelector('[data-achats-serie]'); x.scrollIntoView({ block: 'center' }); x.click(); });
        ouvert = true;
      } else if (tel) {
        const idx = await A.pg.evaluate((mods) => { const out = []; document.querySelectorAll('.vrm-buy-more').forEach((x, i) => { const r = x.closest('[data-buy-row], .vrm-buy-row, li, [class*="vrm-buy-item"]') || x.parentElement.parentElement.parentElement; if (r && mods.some((m) => r.textContent.includes(m))) out.push(i); }); return out; }, MODELES);
        for (const i of idx.slice(0, 8)) {
          if (ouvert) break;
          await A.pg.evaluate((i) => { const x = document.querySelectorAll('.vrm-buy-more')[i]; if (x) { x.scrollIntoView({ block: 'center' }); x.click(); } }, i);
          await A.pg.waitForTimeout(300);
          if (await A.pg.evaluate(() => !!document.querySelector('[data-achat-relier]'))) { await A.pg.locator('[data-achat-relier]').first().click(); ouvert = true; }
          else await A.pg.keyboard.press('Escape').catch(() => {});
        }
      } else {
        // À l'ordinateur : le « ⋯ » d'une rangée (`data-tt-plus`) ▸ « Relier à une vente / annonce » (`data-tt-plus-choix="relier"`),
        // offert seulement pour un achat arrivé et libre — on essaie les rangées jusqu'à en trouver un.
        // Les achats arrivés sont sous « Terminées » (les premiers de « Toutes » sont en route).
        await A.pg.evaluate(() => { const o = document.querySelector('[data-ak-onglet="terminees"]'); if (o) o.click(); });
        await A.pg.waitForTimeout(800);
        const n = await A.pg.evaluate(() => document.querySelectorAll('[data-achats-tableau] [data-tt-plus]').length);
        for (let i = 0; i < Math.min(n, 100) && !ouvert; i++) {
          await A.pg.evaluate((i) => { const bt = document.querySelectorAll('[data-achats-tableau] [data-tt-plus]')[i]; if (bt) { bt.scrollIntoView({ block: 'center' }); bt.click(); } }, i);
          await A.pg.waitForTimeout(250);
          const it = await A.pg.evaluate(() => { const x = [...document.querySelectorAll('[data-tt-plus-choix="relier"]')].find((y) => y.getClientRects().length); if (x) { x.click(); return true; } return false; });
          if (!it) { await A.pg.keyboard.press('Escape').catch(() => {}); await A.pg.waitForTimeout(150); continue; }
          // Un achat sans article vendu APRÈS lui n'a rien à proposer (juste) : on referme et on prend le suivant.
          await attendre(A.pg, () => !!document.querySelector('[data-fr-feuille="article"][data-fr-charge="1"]'), 15000);
          if (await A.pg.evaluate(() => !!document.querySelector('[data-fr-tous] [data-fr-relier], [data-fr-suggestions] [data-fr-relier]'))) ouvert = true;
          else { await A.pg.locator('[data-relier-fermer]').first().click().catch(() => {}); await A.pg.waitForTimeout(400); }
        }
      }
      dit(ouvert, 'I « Relier à une vente / annonce » depuis un achat');
      if (ouvert) {
        await attendre(A.pg, () => !!document.querySelector('[data-fr-feuille="article"][data-fr-charge="1"]'), 15000);
        await A.pg.waitForTimeout(600);
        // Série : un achat sans article vendu APRÈS lui n'a rien à proposer (« Rien d'autre à relier », juste) ⇒ « Passer ».
        for (let k = 0; k < 20 && await A.pg.evaluate(() => !document.querySelector('[data-fr-tous] [data-fr-relier], [data-fr-suggestions] [data-fr-relier]') && !!document.querySelector('[data-la-passer]')); k++) {
          await A.pg.locator('[data-la-passer]').click(); await A.pg.waitForTimeout(500);
        }
        const m = await A.pg.evaluate(mesure);
        await A.pg.screenshot({ path: path.join(SHOTS, `inverse-${W}-${th}.png`) });
        dit(m.ouverte && m.sens === 'article', 'I la MÊME feuille, l’achat en haut', m);
        dit(m.tous >= 1 && m.recherche, `I « Tous mes articles » + recherche (${m.tous})`);
        dit(!m.deborde && m.debordePage <= 1 && !m.petits.length && !m.oui, 'I rien ne déborde, cibles ≥ 44, aucune étape « Oui »', m.petits);
        { const g = await fondDe(A.pg, '[data-fr-feuille]'); dit(!!g && g.fond === g.attendu, `G la feuille depuis un achat a le fond de la page v4 (${g && g.fond})`, g); }
      }
      dit(!A.erreurs.length, 'aucune erreur de page (Achats)', A.erreurs.slice(0, 3));
      await A.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
