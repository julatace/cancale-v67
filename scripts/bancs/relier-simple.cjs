require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  RELIER — UNE SEULE MANIÈRE : LE TABLEAU (12 déc. 2026, lot relier-simple ; refait le 30 déc., v18-relier-unique — Julien : « quand on
//  relie, ça ouvre le tableau avec les deux colonnes […] il y en a une seule »). Base INVENTÉE (design-passe : 3 comptes ; chaque vente a
//  SON achat arrivé 15 j avant, une sur cinq trois achats identiques — l'égalité). 390 × 844 tactile et 1512 × 950, sombre par défaut
//  (THEMES=clair,sombre pour les deux). Mesures data-* et boîtes :
//    F  Ventes ▸ « Relier » d'une vente ouvre LE tableau (`data-relier-glisser`), posé sur CETTE vente (sa ligne `v:{tx}`, choisie) ;
//       « Très probable » marque l'achat de CETTE vente (son modèle et sa taille), et lui seul ; recherche ; rien ne déborde ; ≥ 44 px ;
//    N  ouvrir le tableau ne relie RIEN (liens enregistrés et ventes « libres » inchangés) ;
//    T  relier = « Relier » de la vente, l'achat, « Oui » (la question nomme CET achat et CETTE vente) : la vente n'est plus « libre » ;
//       sans « Annuler », le lien est ENREGISTRÉ (relu dans le stockage) et la vente dit son achat ;
//    U  « Annuler » (la pilule du geste) défait le lien : la vente redevient « libre », rien n'est enregistré ;
//    D  « Annuler » de la question écarte la proposition sans rien relier ;
//    E  une vente à égalité (trois achats identiques) : AUCUN achat marqué « Très probable », rien n'est relié ;
//    R  la recherche filtre la colonne des achats ;
//    I  Achats ▸ « Relier à une vente / annonce » ouvre LE MÊME tableau, l'achat choisi en haut, ventes et annonces à droite ;
//    G  fond du tableau : la nuit, le noir (#0B0B0D, décision du 30 déc.) ; le jour, le fond de la page v4 (--n-fond).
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
  let k = 0, tx = 99000000000, garde = 0;
  const achatsDe = new Map();
  for (const r of b.rows) if (/_orders_purchased$/.test(r.id)) achatsDe.set(r.id.replace(/_orders_purchased$/, ''), r);
  for (const r of b.rows) {
    if (!/_orders_sold$/.test(r.id)) continue;
    const pr = achatsDe.get(r.id.replace(/_orders_sold$/, '')); if (!pr) continue;
    const achats = pr.data.payload.my_orders;
    // (31 déc.) La base fabriquée a grandi (423 ventes) : au-delà de MODELES × TAILLES (180), deux ventes portaient le MÊME modèle à la
    // MÊME taille, et le moteur refuse — à raison — de dire « Très probable » quand un achat ressemble autant à deux ventes. Le banc ne
    // garde que des ventes UNIQUES (le cas « meilleure » qu'il veut juger) ; le cas « égalité » reste fait exprès (trois achats identiques).
    r.data.payload.my_orders = (r.data.payload.my_orders || []).filter(() => (garde++) < MODELES.length * TAILLES.length);
    for (const o of r.data.payload.my_orders || []) {
      const m = MODELES[k % MODELES.length], t = TAILLES[Math.floor(k / MODELES.length) % TAILLES.length];
      o.title = `${m} taille ${t}`; o.size_title = t;
      // (31 déc.) La taille d'une vente se lit aussi sur la FICHE numérotée de SON annonce (par identifiant) : la même, sinon le moteur
      // voit « taille 44 » au titre et « 40 » sur la fiche et ne peut rien proposer (fixture d'avant la base fabriquée d'aujourd'hui).
      { const fi = b.main && b.main[0] && b.main[0].data && b.main[0].data.vinted_annonce_numeros; const f = fi && o.item_id != null ? fi[String(o.item_id)] : null; if (f) { f.size = t; f.title = o.title; } }
      if (!o.photo) o.photo = { url: svg((k * 37) % 360) };
      // (31 déc.) L'achat AVANT la vente : la base fabriquée date l'objet au 30 déc. mais la vente vue (sa transaction) jusqu'au 3 déc. ;
      // à −15 j l'achat tombait APRÈS la vente montrée et le moteur l'écartait (à raison). −40 j le place avant toute date de la vente.
      const d = new Date(Date.parse(o.date) - 40 * 86400e3).toISOString();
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

// Le tableau tel qu'il est rendu : ouvert, sur quoi, l'article posé, « Très probable », recherche, tailles, débordement.
const mesure = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const R = (e) => e.getBoundingClientRect();
  const t = [...document.querySelectorAll('[data-relier-glisser]')].find(vis);
  // (1er janv., bancs-4) Ouvert sur UN article au téléphone, le tableau ne montre que les achats, sur toute la largeur (31 déc., « Relier ouvert
  // sur un article ») : la vente visée est l'en-tête `data-glisser-choisi`, VISIBLE et nommée, à la place de sa ligne dans la 2e colonne.
  const seule = !!t && t.getAttribute('data-glisser-seule') === '1';
  const focus = !t ? null : seule ? [...t.querySelectorAll('[data-glisser-choisi]')].find(vis) : t.querySelector('[data-glisser-focus="1"] [data-glisser-cible]');
  const props = t ? [...t.querySelectorAll('[data-glisser-propose]')].filter(vis) : [];
  const tel = innerWidth < 600;
  const petits = t && tel ? [...t.querySelectorAll('[data-glisser-achat], [data-glisser-cible], [data-glisser-oui], [data-glisser-non], [data-glisser-delier]')].filter(vis)
    .filter((b) => R(b).height < 43.5).map((b) => (b.getAttribute('aria-label') || b.textContent).trim().slice(0, 30)) : [];
  return { ouvert: !!t, n: document.querySelectorAll('[data-relier-glisser]').length, ancienne: document.querySelectorAll('[data-fr-feuille], [data-relier-cible-titre]').length,
    sur: t ? t.getAttribute('data-glisser-ouvert-sur') || '' : '', choisi: t ? ((t.querySelector('[data-glisser-choisi]') || { getAttribute: () => '' }).getAttribute('data-glisser-choisi') || '') : '',
    focus: focus ? focus.getAttribute(seule ? 'data-glisser-choisi' : 'data-glisser-cible') : '', titre: focus ? focus.innerText.replace(/\s+/g, ' ').trim() : '',
    propose: props.map((x) => { const r = x.closest('[data-glisser-achat]'); return { pour: x.getAttribute('data-glisser-propose'), tx: r ? r.getAttribute('data-glisser-achat') : '', titre: r ? r.innerText.replace(/\s+/g, ' ').trim() : '' }; }),
    recherche: !!(t && t.querySelector('[data-glisser-cherche="achats"] input')), achats: t ? [...t.querySelectorAll('[data-glisser-achat]')].filter(vis).length : 0,
    cibles: t ? [...t.querySelectorAll('[data-glisser-cible]')].filter(vis).length : 0, petits, debordePage: document.documentElement.scrollWidth - innerWidth };
};
// G — le fond calculé du tableau ; le jour, comparé au jeton de page v4 (une sonde `background: var(--n-fond)` posée au même endroit).
const fondDe = (pg, sel) => pg.evaluate((sel) => {
  const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (!e) return null;
  const sonde = document.createElement('div'); sonde.style.cssText = 'position:fixed;width:1px;height:1px;background:var(--n-fond)'; (e.parentElement || document.body).appendChild(sonde);
  const attendu = getComputedStyle(sonde).backgroundColor; sonde.remove();
  return { fond: getComputedStyle(e).backgroundColor, attendu, nuit: document.documentElement.getAttribute('data-theme') === 'dark' };
}, sel);
const fondJuste = (g) => !!g && (g.nuit ? g.fond === 'rgb(11, 11, 13)' : g.fond === g.attendu);
const liensLocaux = (pg) => pg.evaluate(() => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let m = null; try { m = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { m = null; } for (const [c, e] of Object.entries(m || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[k + ':' + c] = String(e.buyFromId); } return JSON.stringify(Object.entries(out).sort()); });
// L'état « sans achat » de la cible : à l'ordinateur, le nombre de cellules « Relier » libres ; au téléphone, la rangée « Achat » de la vente ouverte.
const libres = (pg) => pg.evaluate(() => { const v = document.querySelector('[data-vn-v4-achat]'); if (v && v.getClientRects().length) return v.getAttribute('data-vn-v4-achat') === 'arelier' ? 1 : 0;
  return [...document.querySelectorAll('[data-vt-relier="libre"]')].filter((e) => e.getClientRects().length).length; });
const fermer = async (pg) => { await pg.locator('[data-relier-glisser] .vrm-rg-fermer').first().click({ timeout: 4000 }).catch(() => {}); await attendre(pg, () => !document.querySelector('[data-relier-glisser]'), 5000); await pg.waitForTimeout(300); };
// Ouvrir « Relier » de la i-ème vente. Ordinateur : la cellule « Relier » de la colonne Achat (1 toucher). Téléphone : la vente
// (1 toucher) puis « Relier un achat » de sa fiche (1 toucher). Rend le nombre de touchers, ou 0 (pas de tableau).
const tel = (pg) => pg.evaluate(() => innerWidth < 600);
const ouvrirRangee = async (pg, i) => {
  const pret = () => attendre(pg, () => !!document.querySelector('[data-relier-glisser] [data-glisser-focus="1"], [data-relier-glisser][data-glisser-seule="1"] [data-glisser-choisi]') && !!document.querySelector('[data-relier-glisser] [data-glisser-achat]'), 15000);
  if (await tel(pg)) {
    if (!await pg.evaluate(() => !!document.querySelector('[data-vn-v4-achat]'))) {
      const okc = await pg.evaluate((i) => { const r = [...document.querySelectorAll('.vrm-main .n-v3-ligne-corps')].filter((e) => e.getClientRects().length)[i]; if (!r) return false; r.scrollIntoView({ block: 'center' }); r.click(); return true; }, i);
      if (!okc) return 0;
      if (!await attendre(pg, () => !!document.querySelector('[data-vn-v4-fiche]'), 8000)) return 0;
      await pg.waitForTimeout(400);
    }
    const ar = await pg.evaluate(() => { const b = document.querySelector('[data-vn-v4-achat="arelier"]'); if (!b) return false; (b.querySelector('button') || b).click(); return true; });
    if (!ar) return 0;
    return (await pret()) ? 2 : 0;
  }
  await pg.evaluate((i) => { const r = [...document.querySelectorAll('[data-vt-relier="libre"]')].filter((e) => e.getClientRects().length)[i]; if (r) { r.scrollIntoView({ block: 'center' }); r.click(); } }, i);
  return (await pret()) ? 1 : 0;
};
const retourListe = async (pg) => { if (await tel(pg)) { await pg.locator('[data-vn-v4-retour]').first().click({ timeout: 3000 }).catch(() => {}); await pg.waitForTimeout(500); } };
// Toucher (doigt ou souris) un élément du tableau, amené à l'écran d'abord.
const toucherEl = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); if (await tel(pg)) await l.tap({ timeout: 5000 }); else await l.click({ timeout: 5000 }); };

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
      for (let i = 0; i < Math.min(n, tel ? 40 : 12) && (!vuM || !vuE || !vuP || !vuR); i++) {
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
        if (!touchesOuvrir) { if (!vuF) dit(false, `F le tableau s’ouvre depuis « Relier » (vente ${i})`, await pg.evaluate(mesure)); vuF = true; await fermer(pg); await retourListe(pg); if (!tel) break; continue; }
        vuF = true;
        await pg.waitForTimeout(800);
        // L'affectation se recalcule quand les données se sont POSÉES (0,9 s sans changement, puis le calcul) : on attend qu'elle ait
        // répondu (une marque « Très probable » posée, ou 8 s) — jamais un délai fixe qui juge avant le calcul.
        await attendre(pg, () => !!document.querySelector('[data-relier-glisser] [data-glisser-propose]'), 8000);
        const m = await pg.evaluate(mesure);
        const gk = [...attendu.keys()].find((k) => m.titre.includes(k)); const g = gk ? attendu.get(gk) : '?';
        if (process.env.BANC_DEBUG && g === 'meilleure' && !m.propose.length) console.log('    · (debug) sans « Très probable » :', m.titre, JSON.stringify(await pg.evaluate(() => [...document.querySelectorAll('[data-relier-glisser] [data-glisser-achat]')].slice(0, 4).map((e) => (e.innerText || '').replace(/\s+/g, ' ').slice(0, 70)))));
        if (g === 'meilleure' && !vuM && m.propose.length) {
          vuM = true;
          await pg.screenshot({ path: path.join(SHOTS, `tableau-${W}-${th}.png`) });
          dit(m.ouvert && m.n === 1 && !m.ancienne && /^v:\d+$/.test(m.sur) && m.focus === m.sur && m.choisi === m.sur, '« Relier » d’une vente ouvre LE tableau, posé sur CETTE vente (sa ligne choisie), aucune autre feuille', m);
          const [mod, , taille] = /^(.*) taille (\d+)$/.exec(gk) || [];
          const p0 = m.propose[0] || {};
          dit(m.propose.length === 1 && p0.pour === m.sur && p0.titre.includes(gk.replace(' taille ', ' ')), `F « Très probable » : UN achat marqué, celui de CETTE vente (« ${p0.titre.slice(0, 60)} »)`, m.propose);
          dit(m.recherche && m.achats >= 1, `F la colonne des achats et sa recherche (${m.achats} vus)`);
          dit(!m.petits.length, `F au doigt, chaque ligne et chaque bouton ≥ 44 px`, m.petits);
          dit(m.debordePage <= 1, 'F rien ne déborde', m.debordePage);
          const gf = await fondDe(pg, '.vrm-rg');
          dit(fondJuste(gf), `G le tableau : ${gf && gf.nuit ? 'noir la nuit (#0B0B0D)' : 'le fond de la page v4'} (${gf && gf.fond})`, gf);
          dit((await liensLocaux(pg)) === L0, 'N ouvrir le tableau ne relie rien');
          // T — l'achat marqué, puis « Oui ».
          await toucherEl(pg, `[data-glisser-achat="${p0.tx}"]`); await pg.waitForTimeout(300);
          const q = await pg.locator('[data-glisser-question]').getAttribute('data-glisser-question').catch(() => null);
          dit(q === `${p0.tx}>${m.sur}`, `T la question nomme CET achat et CETTE vente (« ${q} »)`, q);
          dit((await liensLocaux(pg)) === L0, 'T … rien n’est relié avant « Oui »');
          await toucherEl(pg, '[data-glisser-oui]');
          const ecrit = await attendre(pg, (l0) => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let mm = null; try { mm = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {} for (const [c, e] of Object.entries(mm || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[k + ':' + c] = String(e.buyFromId); } return JSON.stringify(Object.entries(out).sort()) !== l0; }, 8000, L0);
          const L1 = await liensLocaux(pg);
          const nouveau = JSON.parse(L1).filter((x) => !JSON.parse(L0).some((y) => y[0] === x[0] && y[1] === x[1]));
          dit(ecrit && nouveau.length === 1 && nouveau[0][1] === p0.tx, `T « Oui » : UN lien, vers CET achat (${JSON.stringify(nouveau)})`, nouveau);
          const touchers = (tel ? touchesOuvrir - 1 : touchesOuvrir) + 2;
          dit(touchers <= 3, `T ${touchers} touchers depuis l’article (« Relier », l’achat, « Oui »)`);
          const ann = await pg.locator('[data-pilule-annuler]').count();
          await pg.screenshot({ path: path.join(SHOTS, `relie-${W}-${th}.png`) });
          dit(ann >= 1, `T « Annuler » offert (${ann})`);
          // « Annuler » reçoit le TOUCHER (l'île « Achat relié » s'ouvrait dessus au téléphone), et l'île reste lisible : elles ne se couvrent pas.
          await pg.waitForTimeout(900);
          const pa = await pg.evaluate(() => { const b = document.querySelector('[data-pilule-annuler]'), R = (e) => e && e.getBoundingClientRect(); if (!b) return null;
            const r = R(b), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2), p = R(b.closest('.vrm-pil')), i = R(document.querySelector('.n-ile[data-n-ile-phase="ouvert"]'));
            return { touche: !!e && (e === b || b.contains(e)), chevauche: !!i && !(i.bottom <= p.top || i.top >= p.bottom || i.right <= p.left || i.left >= p.right), ile: !!i }; });
          await pg.screenshot({ path: path.join(SHOTS, `annuler-${W}-${th}.png`) });
          dit(!!pa && pa.touche && !pa.chevauche, 'T « Annuler » reçoit le toucher, l’île ne le couvre pas', pa);
          // U — « Annuler » défait.
          await pg.locator('[data-pilule-annuler]').first().click({ timeout: 4000 }).catch(() => {});
          await pg.waitForTimeout(1500); await fermer(pg); await pg.waitForTimeout(4000);
          const N2 = await libres(pg), L2 = await liensLocaux(pg);
          dit(N2 === N0 && L2 === L0, `U « Annuler » : la vente redevient libre (${N2}/${N0}), rien d’enregistré`, { L0, L2 });
          // T bis — sans « Annuler », le lien est enregistré.
          if (await ouvrirRangee(pg, i)) {
            await pg.waitForTimeout(600);
            const mb = await pg.evaluate(mesure);
            const pb = mb.propose[0];
            if (pb) { await toucherEl(pg, `[data-glisser-achat="${pb.tx}"]`); await pg.waitForTimeout(300); await toucherEl(pg, '[data-glisser-oui]'); }
            const enr = await attendre(pg, (l0) => { const out = {}; for (const k of ['vinted_annonce_numeros', 'vinted_sale_overrides']) { let mm = null; try { mm = JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) {} for (const [c, e] of Object.entries(mm || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[k + ':' + c] = String(e.buyFromId); } return JSON.stringify(Object.entries(out).sort()) !== l0; }, 15000, L0);
            dit(!!pb && enr, 'T sans « Annuler », le lien est ENREGISTRÉ');
            await pg.waitForTimeout(6000); await fermer(pg);
            dit(JSON.parse(await liensLocaux(pg)).some((x) => x[1] === pb.tx), 'T … et le reste (la pilule passée, le tableau fermé)');
            const rel = await pg.evaluate(() => [...document.querySelectorAll('[data-vt-relier], [data-vn-v4-achat]')].filter((e) => e.getClientRects().length && /relie/.test(e.getAttribute('data-vt-relier') || e.getAttribute('data-vn-v4-achat') || '') && !/arelier|libre/.test(e.getAttribute('data-vt-relier') || e.getAttribute('data-vn-v4-achat') || '')).length);
            dit(rel >= 1, `T la vente dit son achat (${rel})`);
          }
          await retourListe(pg);
          continue;
        }
        if (vuM && !vuP && m.propose.length) {
          // D — « Annuler » de la question : la proposition écartée, rien de relié.
          vuP = true;
          const Lav = await liensLocaux(pg);
          await toucherEl(pg, `[data-glisser-achat="${m.propose[0].tx}"]`); await pg.waitForTimeout(300);
          const q1 = await pg.locator('[data-glisser-question]').count();
          await toucherEl(pg, '[data-glisser-non]'); await pg.waitForTimeout(500);
          const q2 = await pg.locator('[data-glisser-question]').count();
          await pg.screenshot({ path: path.join(SHOTS, `pas-ca-${W}-${th}.png`) });
          dit(q1 === 1 && q2 === 0, `D « Annuler » de la question l’écarte (${q1} → ${q2})`);
          dit((await liensLocaux(pg)) === Lav, 'D … et ne relie rien');
        }
        if (g === 'egalite' && !vuE) {
          vuE = true;
          await pg.screenshot({ path: path.join(SHOTS, `egalite-${W}-${th}.png`) });
          dit(m.ouvert && m.focus === m.sur && !m.propose.length, `E égalité (trois achats identiques) : AUCUN « Très probable » (${m.propose.length})`, m.propose);
          { const Le = await liensLocaux(pg); dit(Le === L0, 'E … rien n’est relié', Le === L0 ? undefined : { avant: L0, apres: Le }); }
        }
        if (!vuR && m.achats > 1) {
          vuR = true;
          const inp = pg.locator('[data-relier-glisser] [data-glisser-cherche="achats"] input').first();
          await inp.fill('zzzz introuvable'); await pg.waitForTimeout(400);
          const v = await pg.evaluate(() => !!document.querySelector('[data-glisser-vide="achats"]') && !document.querySelector('[data-relier-glisser] [data-glisser-achat]'));
          await inp.fill((gk || m.titre).split(' ')[0] || ''); await pg.waitForTimeout(400);
          const t2 = await pg.evaluate(() => [...document.querySelectorAll('[data-relier-glisser] [data-glisser-achat]')].filter((e) => e.getClientRects().length).length);
          const tot = Number(await pg.evaluate(() => Number((document.querySelector('[data-glisser-achats]') || { getAttribute: () => -1 }).getAttribute('data-glisser-achats'))));
          await pg.screenshot({ path: path.join(SHOTS, `recherche-${W}-${th}.png`) });
          dit(v && t2 >= 1 && (tot < 0 || t2 <= tot), `R la recherche filtre les achats (rien pour « zzzz », ${t2} pour « ${(gk || m.titre).split(' ')[0]} »)`);
          await inp.fill(''); await pg.waitForTimeout(200);
        }
        await fermer(pg); await retourListe(pg);
      }
      dit(vuM, 'F une vente avec un achat « Très probable » a été vue');
      dit(vuE, 'E une vente à égalité a été vue');
      dit(vuP, 'D « Annuler » de la question a été essayé');
      dit(vuR, 'R la recherche a été essayée');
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
          dit(fondJuste(g), `G « Relier » d’Achats : ${g && g.nuit ? 'noir la nuit (#0B0B0D)' : 'le fond de la page v4'} (${g && g.fond})`, g);
          await A.pg.locator('.vrm-rg-fermer').first().click({ timeout: 3000 }).catch(() => {});
          await attendre(A.pg, () => !document.querySelector('.vrm-rg'), 5000);
          await A.pg.waitForTimeout(400);
        } else dit(false, 'G « Relier » d’Achats (data-glisser-ouvrir) trouvé');
      }
      // I — depuis UN achat : au téléphone, sa carte ouvre SA fiche, « Relier à une vente ou une annonce » ; à l'ordinateur, le « ⋯ » de
      // sa rangée (`data-tt-plus`) ▸ « Relier à une vente / annonce ». L'un et l'autre : LE tableau, CET achat choisi.
      let ouvert = false, txI = '';
      await A.pg.evaluate(() => { const o = document.querySelector('[data-ak-onglet="terminees"]'); if (o) o.click(); });
      await A.pg.waitForTimeout(800);
      if (tel) {
        const txs = await A.pg.evaluate(() => [...document.querySelectorAll('[data-achat-tx]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-achat-tx')));
        for (const tx of txs.slice(0, 12)) {
          if (ouvert) break;
          await A.pg.evaluate((tx) => { const c = document.querySelector(`[data-achat-tx="${tx}"] .ak-ct-ouvrir`); if (c) { c.scrollIntoView({ block: 'center' }); c.click(); } }, tx);
          if (!await attendre(A.pg, (tx) => !!document.querySelector(`[data-fiche-relier-achat="${tx}"]`), 5000, tx)) { await A.pg.keyboard.press('Escape').catch(() => {}); await A.pg.waitForTimeout(400); continue; }
          await A.pg.locator(`[data-fiche-relier-achat="${tx}"]`).first().click(); ouvert = true; txI = tx;
        }
      } else {
        const n = await A.pg.evaluate(() => document.querySelectorAll('[data-achats-tableau] [data-tt-plus]').length);
        for (let i = 0; i < Math.min(n, 100) && !ouvert; i++) {
          const tx = await A.pg.evaluate((i) => { const bt = document.querySelectorAll('[data-achats-tableau] [data-tt-plus]')[i]; if (!bt) return ''; bt.scrollIntoView({ block: 'center' }); bt.click(); return bt.getAttribute('data-tt-plus') || ''; }, i);
          await A.pg.waitForTimeout(250);
          const it = await A.pg.evaluate(() => { const x = [...document.querySelectorAll('[data-tt-plus-choix="relier"]')].find((y) => y.getClientRects().length); if (x) { x.click(); return true; } return false; });
          if (!it) { await A.pg.keyboard.press('Escape').catch(() => {}); await A.pg.waitForTimeout(150); continue; }
          ouvert = true; txI = tx;
        }
      }
      dit(ouvert, 'I « Relier à une vente / annonce » depuis un achat');
      if (ouvert) {
        await attendre(A.pg, () => !!document.querySelector('[data-relier-glisser] [data-glisser-choisi]') && !!document.querySelector('[data-relier-glisser] [data-glisser-cible]'), 15000);
        await A.pg.waitForTimeout(800);
        const m = await A.pg.evaluate(mesure);
        await A.pg.screenshot({ path: path.join(SHOTS, `inverse-${W}-${th}.png`) });
        dit(m.ouvert && m.n === 1 && !m.ancienne && (!txI || m.choisi === txI), `I LE MÊME tableau, CET achat choisi en haut (${m.choisi})`, m);
        dit(m.cibles >= 1 && m.recherche, `I ventes et annonces à droite (${m.cibles}) + recherche`);
        dit(m.debordePage <= 1 && !m.petits.length, 'I rien ne déborde, cibles ≥ 44 au doigt', m.petits);
        { const g = await fondDe(A.pg, '.vrm-rg'); dit(fondJuste(g), `G le tableau depuis un achat : ${g && g.nuit ? 'noir la nuit' : 'le fond de la page v4'} (${g && g.fond})`, g); }
      }
      dit(!A.erreurs.length, 'aucune erreur de page (Achats)', A.erreurs.slice(0, 3));
      await A.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
