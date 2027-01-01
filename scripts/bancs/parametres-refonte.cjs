require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
process.env.BANC_REGLAGES_SANS_AIDE = '1';   // ce banc juge le chemin du vendeur À LA MAIN (pas l'aide des bancs d'avant)
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // (1er janv., v20) l'écran que voit le vendeur, pas le DOM d'échafaudage
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  PARAMÈTRES EN DIX CATÉGORIES (15 nov.) — ce qu'on MESURE, sur l'app RENDUE.
//  Julien : « je veux que les paramètres soient améliorés », « pratique et compréhensible »,
//  « un meilleur visuel ». Récit : docs/passation/2026-11-15-parametres.md.
//    S structure  — 390 : le premier écran porte les catégories (10, dont « Sécurité des
//                   données » à part), AUCUNE rangée de réglage, et tient court (la dernière
//                   catégorie au plus à 1,25 écran) ; 1512 : le sommaire (10) + les 10 catégories ;
//    C catégories — 390 : chaque catégorie s'ouvre au doigt (sa rangée), montre ses rangées,
//                   « ‹ Paramètres » ramène au premier écran ; chaque PANNEAU d'une catégorie
//                   s'ouvre (`[data-sous-ecran]` visible), et « ‹ » ramène à SA catégorie ;
//    D débord     — rien ne dépasse la largeur de l'écran (premier écran, catégories, panneaux) ;
//    V chevauche  — dans une rangée, le nom et la valeur ne se recouvrent pas ; deux rangées non plus ;
//    T cibles     — 390 tactile : chaque rangée, retour, champ de recherche ≥ 44 px de haut ;
//    L liens      — chaque ancien lien profond (`LIENS_PROFONDS`, relevé dans le code) ouvre le
//                   bon réglage : son panneau visible, ou sa rangée ;
//    R recherche  — des mots de vendeur (« papier », « URSSAF », « numéro », « mot de passe »,
//                   « supprimer mon compte », « double »…) trouvent CHACUN le bon réglage, et le
//                   toucher l'ouvre ; un mot sans réponse le dit ;
//    A alerte     — « Tout va bien ? » en tête quand l'extension est en retard (base du banc :
//                   5.375 < attendue), UN geste, qui ouvre le panneau « Tout va bien ? ».
//  ⚠️ (1er janv., v20) Ce banc jugeait le DOM d'AVANT le 17 nov. (l'échafaudage, src/designV2/reglage.js), que personne ne voit. Les mêmes
//  exigences, sur l'écran servi : Mon compte + DIX catégories (21 et 30 déc.) ; 390 : trois cadres, l'expert dans le dernier ; 1512 : la vue
//  générale (26 déc.) = dix cartes, puis CHAQUE catégorie ouverte au sommaire (D et V la jugent) ; A : la case « À régler » en tête, et la rangée
//  d'alerte en haut d'Aide (9 déc.) ; C descend aussi dans les sous-pages ; R : un résultat mène à SA rangée, vue et surlignée, un toucher
//  l'ouvre, et « ‹ » revient aux résultats.
//  390 tactile ET 1512, clair ET sombre (C et L : 390 clair, le plus long). Base INVENTÉE
//  (`design-passe.cjs`), garde réseau. `BANC_DIST=` (avant/après), `SHOTS=`, `LARGEURS=`, `THEMES=`,
//  `PARTIES=S,C,D,V,T,L,R,A`. Un banc ne meurt pas, il rapporte.
//  Preuve : rouge sur origin/main (structure, recherche), vert après ; `MUTATION=1` coupe la
//  recherche dans « Mon compte » (le mot de passe ne se trouve plus : doit rougir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { pathToFileURL } = require('url');
const P = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-parametres');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const PARTIES = new Set(liste('PARTIES', 'S,C,D,V,T,L,R,A'));
const MUTATION = process.env.MUTATION === '1';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && detail !== undefined ? ' — ' + (typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''}`); };
const att = (pg, ms) => pg.waitForTimeout(ms);

// ── Mesures DANS la page ──
function mesurerEcran() {
  const W = window.innerWidth;
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden';
  const racine = document.querySelector('.vrm-set');
  const out = { deborde: [], chevauche: [], petites: [] };
  if (!racine) return { ...out, absent: true };
  const nom = (e) => `${e.tagName.toLowerCase()}${e.getAttribute('data-sous-ouvrir') ? '[' + e.getAttribute('data-sous-ouvrir') + ']' : ''}${e.getAttribute('data-categorie-ouvrir') ? '[cat ' + e.getAttribute('data-categorie-ouvrir') + ']' : ''} « ${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 36)} »`;
  for (const e of racine.querySelectorAll('*')) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    // Un élément qui DÉFILE de lui-même (rangée de puces, tableau) a le droit d'être plus large que son parent.
    let p = e.parentElement, defile = false; while (p && p !== racine) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { defile = true; break; } p = p.parentElement; }
    if (!defile && (r.right > W + 1 || r.left < -1)) out.deborde.push(`${nom(e)} ${Math.round(r.left)}→${Math.round(r.right)}`);
  }
  const RANG = '.vrm-set-ligne, .v2-pm-rangee';
  for (const l of racine.querySelectorAll(RANG)) {
    if (!vis(l)) continue;
    const lib = l.querySelector('.vrm-set-lib, .v2-pm-lib'), val = l.querySelector('.vrm-set-val, .v2-pm-val');
    if (lib && val && vis(val)) { const a = lib.getBoundingClientRect(), b = val.getBoundingClientRect(); if (a.right > b.left + 1 && a.bottom > b.top && b.bottom > a.top) out.chevauche.push(`nom/valeur ${nom(l)}`); }
    const s = l.nextElementSibling; if (s && s.matches(RANG) && vis(s)) { const a = l.getBoundingClientRect(), b = s.getBoundingClientRect(); /* (1er janv.) à l'ordinateur une catégorie seule est sur DEUX colonnes (26 déc.) : deux rangées côte à côte ne se recouvrent que si leurs rectangles se croisent */ if (b.top < a.bottom - 1 && a.top < b.bottom - 1 && b.left < a.right - 1 && a.left < b.right - 1) out.chevauche.push(`rangées ${nom(l)} / ${nom(s)}`); }
  }
  // Les cibles de la STRUCTURE (rangées, retours, champ de recherche) — pas l'intérieur des panneaux d'avant.
  for (const e of racine.querySelectorAll('.vrm-set-ligne, .v2-pm-rangee, .pr-etat, [data-sous-retour], [data-categorie-retour], [data-recherche-reglages] input')) {
    if (!vis(e) || e.closest('[data-sous-ecran]')) continue;
    const r = e.getBoundingClientRect(); if (r.height < 43.5) out.petites.push(`${nom(e)} ${Math.round(r.height)} px`);
  }
  return out;
}
const etat = (pg) => pg.evaluate(() => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
  const r = document.querySelector('.vrm-set');
  return {
    cat: r ? r.getAttribute('data-categorie-ouverte') || '' : null,
    sous: r ? r.getAttribute('data-sous-ecran-ouvert') || '' : null,
    cats: [...document.querySelectorAll('[data-categorie-ouvrir]')].filter(vis).map((e) => e.getAttribute('data-categorie-ouvrir')),
    sections: [...document.querySelectorAll('[data-categorie-ecran]')].filter(vis).map((e) => e.getAttribute('data-categorie-ecran')),
    rangees: [...document.querySelectorAll('[data-sous-ouvrir]')].filter(vis).map((e) => e.getAttribute('data-sous-ouvrir')),
    panneaux: [...document.querySelectorAll('[data-sous-ouvrir][aria-haspopup="true"]')].filter(vis).map((e) => e.getAttribute('data-sous-ouvrir')),
    basDerniereCat: (() => { const l = [...document.querySelectorAll("[data-categorie-ouvrir]")].filter(vis).pop(); return l ? Math.round(l.getBoundingClientRect().bottom) : null; })(),
    alerte: (() => { const a = [...document.querySelectorAll('[data-reglages-alerte]')].find(vis); return a ? a.getAttribute('data-reglages-alerte') : null; })(),
    cadres: [...document.querySelectorAll('[data-pm-section]')].filter(vis).map((s) => [...s.querySelectorAll('[data-categorie-ouvrir]')].map((e) => e.getAttribute('data-categorie-ouvrir'))),
    cartes: [...document.querySelectorAll('[data-pr-carte]')].filter(vis).map((e) => [e.getAttribute('data-pr-carte'), [...e.querySelectorAll('[data-reglage-id]')].filter(vis).length]),
    regler: [...document.querySelectorAll('[data-pr-etat="regler"]')].filter(vis).map((e) => ({ n: Number((e.querySelector('.pr-etat-val') || {}).textContent), vif: e.hasAttribute('data-pr-vif'), haut: Math.round(e.getBoundingClientRect().bottom), avantListe: (() => { const c = [...document.querySelectorAll('[data-pm-section], [data-pr-carte]')].find(vis); return !!c && e.getBoundingClientRect().bottom <= c.getBoundingClientRect().top + 1; })() })),
    resultats: [...document.querySelectorAll('[data-v2-pm-resultat]')].filter(vis).map((e) => e.getAttribute('data-v2-pm-resultat')),
    trouves: (() => { const t = [...document.querySelectorAll('[data-recherche-trouves]')].find(vis); return t ? Number(t.getAttribute('data-recherche-trouves')) : null; })(),
  };
});
const remonter = async (pg) => { for (let i = 0; i < 3; i++) { const b = pg.locator('[data-sous-retour]:visible, [data-categorie-retour]:visible').first(); if (!(await b.count())) return; await b.click(); await att(pg, 350); } };

(async () => {
  const C = await import(pathToFileURL(path.join(__dirname, '..', '..', 'src', 'parametres', 'categories.js')).href);
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const ouvrir = async (W, t, url = '/?tab=settings') => { const o = await P.ouvrir(nav, { W, sombre: t === 'sombre', b: P.base(), url }); await P.pret(o.pg); await o.pg.waitForSelector('.vrm-set', { timeout: 20000 }).catch(() => {}); await att(o.pg, 400); return o; };
  try {
    for (const W of LARG) for (const t of THEMES) {
      const tag = `${W} ${t}`;
      const o = await ouvrir(W, t);
      const pg = o.pg;
      await pg.screenshot({ path: path.join(SHOTS, `racine-${W}-${t}.png`) });
      const e0 = await etat(pg);
      // ── S. La structure ──
      if (PARTIES.has('S')) {
        const DIX = e0.cats.filter((c) => c !== 'compte');
        if (W < 600) {
          dit(e0.cats[0] === 'compte' && DIX.length === 10 && new Set(e0.cats).size === 11, `S ${tag} : le premier écran porte Mon compte et les dix catégories`, e0.cats);
          dit(!e0.rangees.length, `S ${tag} : aucune rangée de réglage sur le premier écran (elles vivent dans leur catégorie)`, e0.rangees.slice(0, 12));
          dit(e0.basDerniereCat != null && e0.basDerniereCat <= 844 * 1.25, `S ${tag} : le premier écran est court (la dernière catégorie finit à ${e0.basDerniereCat} px ≤ ${Math.round(844 * 1.25)})`, e0.basDerniereCat);
          dit(e0.cadres.length >= 2 && e0.cadres[e0.cadres.length - 1].includes('securite-donnees') && !e0.cadres.slice(0, -1).flat().includes('securite-donnees'), `S ${tag} : « Sécurité des données » (l’expert) est à part, dans le dernier cadre`, e0.cadres);
        } else {
          dit(e0.cats[0] === 'compte' && DIX.length === 10 && new Set(e0.cats).size === 11, `S ${tag} : le sommaire porte Mon compte et les dix catégories`, e0.cats);
          dit(JSON.stringify(e0.cartes.map((c) => c[0])) === JSON.stringify(DIX) && e0.cartes.every((c) => c[1] >= 1), `S ${tag} : les dix catégories sont à droite, chacune avec ses réglages`, e0.cartes);
        }
      }
      // ── A. Ce qui ne va pas, en tête ──
      if (PARTIES.has('A') && !e0.cat) {
        const g = e0.regler[0];
        dit(!!g && g.n >= 1 && g.vif && g.avantListe, `A ${tag} : « À régler » en tête, allumé et compté, quand l’extension est en retard`, e0.regler);
        dit(e0.regler.length === 1, `A ${tag} : UNE case, un geste`, e0.regler);
        if (g) { await pg.locator('[data-pr-etat="regler"]:visible').first().click(); await att(pg, 700); const e = await etat(pg); dit(e.sous === 'toutvabien', `A ${tag} : le geste ouvre « Tout va bien ? »`, e); await remonter(pg); }
        // En haut d'Aide, la rangée qui dit QUOI regarder (une seule), et le même panneau derrière.
        await pg.locator('[data-categorie-ouvrir="aide"]:visible').first().click(); await att(pg, 600);
        const ea = await etat(pg), nGestes = await pg.locator('[data-reglages-alerte]:visible').count();
        dit(ea.alerte && /extension/.test(ea.alerte) && nGestes === 1, `A ${tag} : Aide s’ouvre sur UNE rangée d’alerte, qui nomme l’extension`, { alerte: ea.alerte, nGestes });
        if (ea.alerte) { await pg.locator('[data-reglages-alerte]:visible').first().click(); await att(pg, 700); const e = await etat(pg); dit(e.sous === 'toutvabien', `A ${tag} : cette rangée ouvre « Tout va bien ? »`, e); }
        await remonter(pg);
        if (W >= 600) { await pg.locator('[data-pr-accueil-ouvrir]:visible').first().click().catch(() => {}); await att(pg, 400); }
      }
      // ── D / V / T sur le premier écran ──
      const juger = async (ou) => {
        const m = await pg.evaluate(mesurerEcran);
        if (PARTIES.has('D')) dit(!m.deborde.length, `D ${tag} · ${ou} : rien ne dépasse l’écran`, m.deborde.slice(0, 6));
        if (PARTIES.has('V')) dit(!m.chevauche.length, `V ${tag} · ${ou} : rien ne se chevauche`, m.chevauche.slice(0, 6));
        if (PARTIES.has('T') && W < 600) dit(!m.petites.length, `T ${tag} · ${ou} : cibles de 44 px`, m.petites.slice(0, 6));
        return m;
      };
      await juger('premier écran');
      // ── C. Chaque catégorie, chaque panneau (390) ──
      if (W < 600 && (PARTIES.has('C') || PARTIES.has('D'))) {
        const toutes = t === 'clair' ? e0.cats : e0.cats.slice(0, 4);
        for (const c of toutes) {
          { const ok = await pg.locator(`[data-categorie-ouvrir="${c}"]`).first().click({ timeout: 15000 }).then(() => true, (e) => { dit(false, `C ${tag} : toucher « ${c} »`, String(e.message).split('\n')[0]); return false; }); if (!ok) continue; }
          await att(pg, 500);
          const e = await etat(pg);
          dit(e.cat === c && e.rangees.length >= 1, `C ${tag} : « ${c} » s’ouvre au doigt (${e.rangees.length} rangées)`, e);
          await pg.screenshot({ path: path.join(SHOTS, `cat-${c}-${W}-${t}.png`), fullPage: false });
          await juger(`catégorie ${c}`);
          // Un panneau, et s'il est une SOUS-PAGE (`data-v4-sous-page`), les panneaux qu'elle range : « ‹ » ramène à celui d'où l'on vient.
          const ouvrirPanneau = async (id, parent) => {
            { const ok = await pg.locator(`[data-sous-ouvrir="${id}"]:visible`).first().click({ timeout: 15000 }).then(() => true, (e) => { dit(false, `C ${tag} : toucher ${c} › ${id}`, String(e.message).split('\n')[0]); return false; }); if (!ok) return; }
            await att(pg, 550);
            const s = await etat(pg);
            const visible = await pg.locator(`[data-sous-ecran="${id}"]`).first().isVisible().catch(() => false);
            dit(s.sous === id && visible, `C ${tag} : ${c} › ${parent ? parent + ' › ' : ''}${id} s’ouvre`, s);
            const m = await pg.evaluate(mesurerEcran);
            if (m.deborde.length) dit(false, `D ${tag} · panneau ${id} : rien ne dépasse l’écran`, m.deborde.slice(0, 4));
            if (!parent) for (const x of s.panneaux.filter((y) => y !== id)) await ouvrirPanneau(x, id);
            await pg.locator('[data-sous-retour]:visible').first().click().catch(() => {});
            await att(pg, 350);
            const r = await etat(pg);
            dit(r.cat === c && r.sous === (parent || ''), `C ${tag} : « ‹ » ramène de ${id} à « ${parent || c} »`, r);
          };
          if (t === 'clair' && PARTIES.has('C')) for (const id of e.panneaux) await ouvrirPanneau(id, '');
          await pg.locator('[data-categorie-retour]').first().click().catch(() => {});
          await att(pg, 350);
          const r = await etat(pg);
          dit(!r.cat && !r.sous && r.cats.length === e0.cats.length && r.cats.length === 11, `C ${tag} : « ‹ Paramètres » ramène de « ${c} » au premier écran`, r);
        }
      }
      // (1512) Une seule catégorie à droite depuis le 26 déc. : chacune s'ouvre au sommaire, et D / V la jugent (avant : toutes dépliées).
      if (W >= 600 && (PARTIES.has('C') || PARTIES.has('D') || PARTIES.has('V'))) {
        for (const c of e0.cats) {
          await pg.locator(`.vrm-pm-sommaire [data-categorie-ouvrir="${c}"]:visible`).first().click({ timeout: 15000 }).catch(() => {}); await att(pg, 500);
          const e = await etat(pg);
          dit(e.sections.length === 1 && e.sections[0] === c && e.rangees.length >= 1, `C ${tag} : « ${c} » s’ouvre au sommaire (${e.rangees.length} rangées)`, { sections: e.sections, rangees: e.rangees });
          await pg.screenshot({ path: path.join(SHOTS, `cat-${c}-${W}-${t}.png`) });
          await juger(`catégorie ${c}`);
        }
        await pg.locator('[data-pr-accueil-ouvrir]:visible').first().click().catch(() => {}); await att(pg, 400);
      }
      // ── R. La recherche ──
      if (PARTIES.has('R') && t === 'clair') {
        const CAS = [['papier', 'imprimante'], ['URSSAF', 'regime'], ['numéro', 'numeros'], ['mot de passe', 'motdepasse'], ['supprimer mon compte', 'fermer'], ['double vérification', 'double'], ['facture', 'abonnement'], ['vacances', 'vacances'], ['langue', 'langue'], ['sombre', 'apparence'], ['notification', 'push'], ['extension', 'verifier'], ['sauvegarde', 'export']];
        const champ = pg.locator('[data-recherche-reglages] input').first();
        let trouves = 0;
        for (const [q, id] of CAS) {
          if (MUTATION && id === 'motdepasse') { await champ.fill('zzz-mutation'); } else await champ.fill(q);
          await att(pg, 300);
          const e = await etat(pg);
          const vu = e.resultats.filter((x) => x === id).length;
          if (vu && e.trouves >= 1) trouves++;
          dit(vu > 0 && e.trouves >= 1, `R ${tag} : « ${q} » trouve « ${id} » (${e.trouves} réglage(s))`, { trouves: e.trouves, resultats: e.resultats.slice(0, 12) });
        }
        // (17 nov. et 29 déc., src/ecrans/Reglages.jsx `allerARangee`) Toucher un résultat MÈNE à sa rangée : sa catégorie ouverte, la rangée
        // à l'écran et surlignée ; un toucher l'ouvre ; « ‹ » revient aux résultats, le mot gardé.
        await champ.fill('papier'); await att(pg, 300);
        await pg.locator('[data-v2-pm-resultat="imprimante"]:visible').first().click().catch(() => {}); await att(pg, 900);
        const ici = await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-sous-ouvrir="imprimante"]')].find((e) => e.getClientRects().length); if (!l) return null; const r = l.getBoundingClientRect(); return { vue: r.top >= 0 && r.bottom <= innerHeight, surligne: l.classList.contains('v2-pm-surligne') || !!l.closest('.v2-pm-surligne') }; });
        dit(!!ici && ici.vue && ici.surligne, `R ${tag} : toucher le réglage trouvé mène à SA rangée, à l’écran et surlignée`, ici);
        await pg.locator('[data-sous-ouvrir="imprimante"]:visible').first().click().catch(() => {}); await att(pg, 600);
        const e1 = await etat(pg);
        dit(e1.sous === 'imprimante', `R ${tag} : un toucher de plus l’ouvre`, e1);
        await pg.locator('[data-sous-retour]:visible').first().click().catch(() => {}); await att(pg, 400);
        if (W < 600) { await pg.locator('[data-categorie-retour]:visible').first().click().catch(() => {}); await att(pg, 400); }
        const e3 = await etat(pg), mot = await champ.inputValue().catch(() => '');
        dit(e3.resultats.includes('imprimante') && mot === 'papier', `R ${tag} : « ‹ » revient aux résultats, le mot gardé`, { resultats: e3.resultats, mot });
        await champ.fill('xyzzy introuvable'); await att(pg, 300);
        const e2 = await etat(pg);
        dit(e2.trouves === 0, `R ${tag} : un mot sans réponse le dit`, e2.trouves);
        await champ.fill(''); await att(pg, 300);
        console.log(`   recherche : ${trouves}/${CAS.length} mots de vendeur trouvent leur réglage`);
      }
      await o.ctx.close();
      // ── L. Les anciens liens profonds (390 clair) ──
      if (PARTIES.has('L') && W < 600 && t === 'clair') {
        const o2 = await P.ouvrir(nav, { W, sombre: false, b: P.base(), url: '/?tab=settings' }); await P.pret(o2.pg);
        const LIENS = [...C.LIENS_PROFONDS.map((id) => [`?tab=settings&reglage=${id}`, C.rangeeDuLien(id)]), ...Object.entries(C.SECTIONS_ANCIENNES).map(([s, id]) => [`?tab=settings&section=${s}`, id])];
        let bons = 0;
        for (const [lien, id] of LIENS) {
          await o2.pg.goto(`http://localhost:${P.PORT}/${lien}`, { waitUntil: 'domcontentloaded' });
          await o2.pg.waitForSelector('.vrm-set', { timeout: 20000 }).catch(() => {});
          await att(o2.pg, 1300);
          const e = await etat(o2.pg);
          const panneau = await o2.pg.locator(`[data-sous-ecran="${id}"]`).first().isVisible().catch(() => false);
          const rangee = await o2.pg.locator(`[data-reglage-id="${id}"]:visible`).count();
          const ok = (e.sous === id && panneau) || (!e.sous && rangee > 0);
          // Un réglage que CE vendeur n'a pas (propriétaire seul, eBay pas relié, widget sans clé) n'existe nulle
          // part dans la page : le lien ouvre Paramètres, rien d'autre — dit, pas compté rouge.
          const existe = await o2.pg.locator(`[data-sous-ecran="${id}"], [data-reglage-id="${id}"], [data-categorie-contient~="${id}"]`).count();
          if (!ok && !existe) { console.log(`   · L ${lien} : « ${id} » n’est pas offert à ce vendeur (pas mesuré)`); continue; }
          if (ok) bons++;
          dit(ok, `L ${lien} ouvre « ${id} »`, e);
        }
        console.log(`   liens profonds : ${bons}/${LIENS.length}`);
        await o2.ctx.close();
      }
    }
  } catch (e) { dit(false, 'le banc a planté', String(e && e.stack || e).slice(0, 600)); }
  finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} parametres-refonte : ${n - ko}/${n} — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
