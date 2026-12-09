// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « MAQUETTE v3 » (8 déc.) — chaque onglet du téléphone a EXACTEMENT le contenu de la maquette de Julien.
//
//  Julien (8 déc., #1863) a envoyé la maquette v3 (Aujourd'hui, Annonces, Ventes, Achats, À retirer, Argent) : « Tout doit être
//  comme ça appliqué » ; « je veux les mêmes boutons, le même graphique » = les mêmes que LA MAQUETTE. Ce banc ouvre chaque
//  onglet à 390 (sombre), base inventée (design-passe + `_base-messages-stock`, rien de réel), et relève dans l'ordre du document :
//    T · les titres de section (h1…h6, role=heading, titres de groupe) ;
//    B · les boutons visibles (bouton, lien, onglet, choix…) par leur nom accessible — hors tuiles et photos ;
//    U · les tuiles (leur libellé : « En attente », « Vendu »…) ;
//    P · les photos (nombre).
//  Chaque liste est comparée à la liste ÉCRITE ICI depuis la maquette (boutons10/v3.png) : même suite, même ordre. Ce qui dépend
//  des données (le nombre de rangées, une ligne d'alerte, le nom d'un point relais) est une case « de 0 à N » à SA place ;
//  tout le reste est exact. Les chiffres sont remplacés par « # ».
//
//    node scripts/bancs/maquette-v3.cjs      (BANC_DIST=<dist> · ONGLETS=journee,… · SHOTS=<dossier>)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { lancer } = require('./_navigateur.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const ONGLETS = String(process.env.ONGLETS || 'journee').split(',').filter(Boolean);
const URL_ONGLET = { journee: 'journee', annonces: 'annonces', ventes: 'ventes', achats: 'achats', retirer: 'achats', argent: 'compta' };

// ── LA MAQUETTE, écrite d'après boutons10/v3.png. Une case : [motif, min, max] (défaut 1, 1). ──
// La tête (commune) : Scanner · « + » · Messages ; la porte du Menu (la photo du compte) n'est PAS dans la maquette : c'est le
// seul écart, gardé tant que le Menu (Réglages, Stock…) n'a pas d'autre porte — dit à part (« écart déclaré »), jamais compté vert en silence.
const TETE = [['Scanner.*'], ['Nouveau.*|Ajouter.*|Créer.*'], ['Messages.*']];
const MENU = ['Ouvrir (le|ton|mon) compte.*|Compte.*|Menu.*'];   // l'écart déclaré (voir plus haut)
const BARRE = [['.*Aujourd.hui.*'], ['.*Annonces.*'], ['.*Ventes.*'], ['.*Achats.*'], ['.*Argent.*']];
const MAQUETTE = {
  journee: {
    titres: [['Aujourd.hui'], ['Porte-monnaie Vinted'], ['Chiffres'], ['Dernières ventes']],
    boutons: [...TETE, MENU, ['.*(régler|republier|vérifier|à faire).*'], ['Jour'], ['Mois'], ['Tout.*'], ...BARRE],
    tuiles: [['En attente'], ['Disponible'], ['Vendu'], ['Ventes'], ['Brut'], ['Net']],
    photos: [0, 4],
  },
  // Annonces : plateformes (Toutes · Vinted · Leboncoin · …) · états (En ligne · À publier · Dorment · Republier · …) · une ligne
  // d'alerte (0-1) · par compte : tri « Récentes » + filtre, les rangées · « Régler » (0-1).
  annonces: {
    titres: [['Annonces'], ['.+', 0, 20]],
    // (la bande des plateformes finit sur le rond des comptes, la bande des états sur « Actions », coupés au bord dans la maquette)
    boutons: [...TETE, MENU, ['Toutes.*'], ['.*Vinted.*'], ['.*Leboncoin.*', 0, 1], ['.*(eBay|Vestiaire).*', 0, 2], ['Comptes.*', 0, 1],
      ['En ligne.*'], ['À publier.*'], ['Dorment.*'], ['Republier.*'], ['Actions', 0, 1],
      ['.*(attente|bloqué|vérifier|Voir).*', 0, 1],
      // par compte : l'en-tête (« pseudo · N ») puis ses rangées (titre · N° · prix) — aucun « ⋯ » sur la rangée
      ['(Plus )?[Rr]écentes.*|Trier.*'], ['Filtr.*'], ['.+ · # · .*annonces.*|.+€.*', 0, 400], ['Régler.*', 0, 1], ...BARRE],
    tuiles: [],
    photos: [0, 400],
  },
  // Ventes : ligne de fraîcheur (0-1) · À envoyer · En route · Toutes · Annulées · la carte « N avant demain » + Imprimer · rangées ·
  // « À régler et retours ».
  ventes: {
    titres: [['Ventes'], ['.+', 0, 20]],
    boutons: [...TETE, MENU, ['.*(relues?|Pourquoi).*', 0, 1], ['À envoyer.*'], ['En route.*'], ['Toutes.*'], ['Annul.*'],
      ['Imprimer.*', 0, 1], ['.+€.*', 0, 400], ['À régler et retours.*'],
      // (le rappel « N sans bordereau » n'apparaît que s'il en manque : une ligne de données, sous « À régler et retours »)
      ['# sans bordereau.*', 0, 1], ...BARRE],
    tuiles: [],
    photos: [0, 400],
  },
  // Achats : plateformes · trois cases En route / À retirer / Arrivés · Action · Récents · filtre · « … » · rangées ·
  // Relier achats et ventes · Points relais.
  achats: {
    titres: [['Achats'], ['.+', 0, 20]],
    boutons: [...TETE, MENU, ['Toutes.*'], ['.*Vinted.*'], ['.*Leboncoin.*', 0, 1], ['.*(eBay|Vestiaire).*', 0, 2],
      ['Action.*'], ['Récents.*'], ['Filtr.*'], ['(Plus|Autres).*'], ['.+#.*', 0, 400], ['Relier achats et ventes.*'], ['Points relais.*'], ...BARRE],
    tuiles: [['En route'], ['À retirer'], ['Arrivés']],
    photos: [0, 400],
  },
  // À retirer : alerte « N colis à vérifier » (0-1) · par point : la carte du code (QR + code + ✓) · Scanner un code · Ajouter un QR.
  retirer: {
    titres: [['À retirer'], ['.+', 0, 40]],
    boutons: [...TETE, MENU, ['.*vérifier.*', 0, 1], ['.*(Retiré|retiré).*', 0, 200], ['Scanner un code'], ['Ajouter un QR'], ...BARRE],
    tuiles: [],
    photos: [0, 0],
  },
  // Argent : Vendu · Gagné · À déclarer · À venir · « Combien j'attends » · En route / Livrée · À revenir · Disponible · Comptes ·
  // Gains et versements.
  argent: {
    titres: [['Argent'], ['Combien j.attends.*']],
    // le grand chiffre se touche (l'écran « À venir ») ; une tuile par étape qui porte de l'argent (En route, Livrée… selon les ventes)
    boutons: [...TETE, MENU, ['Vendu'], ['Gagné'], ['À déclarer'], ['À venir'], ['(En attente|À venir|Combien).*', 0, 1],
      ['(À envoyer|En route|Livrée|Versement|En cours).*', 0, 5], ['À revenir.*', 0, 1], ['Disponible.*'], ['Comptes.*'],
      ['Gains et versements.*'], ...BARRE],
    tuiles: [],
    photos: [0, 0],
  },
};

function inventaire() {
  const vis = (e) => { if (!e || !e.isConnected) return false; if (e.closest('[hidden],[aria-hidden="true"],[inert],.n-feuille,[role="dialog"]')) return false;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x && x.nodeType === 1; x = x.parentElement) { const s = getComputedStyle(x); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
      // rogné par un parent (un bandeau replié à hauteur 0, `overflow: hidden`) : pas vu
      if (x !== e && s.display !== 'contents') { const p = x.getBoundingClientRect(), cy = /hidden|clip/.test(s.overflowY), cx = /hidden|clip/.test(s.overflowX);
        if ((cy && (r.bottom <= p.top + 1 || r.top >= p.bottom - 1)) || (cx && (r.right <= p.left + 1 || r.left >= p.right - 1))) return false; } }
    return true; };
  const propre = (t) => String(t || '').replace(/\s+/g, ' ').replace(/\d+([.,:   ]\d+)*/g, '#').trim().slice(0, 80);
  const nom = (e) => { const l = e.getAttribute('aria-label'); if (l) return l;
    const by = e.getAttribute('aria-labelledby'); if (by) { const t = by.split(/\s+/).map((i) => document.getElementById(i)).filter(Boolean).map((x) => x.textContent).join(' '); if (t.trim()) return t; }
    const t = e.innerText || e.textContent || ''; if (t.trim()) return t; return e.getAttribute('title') || ''; };
  const zone = document.querySelector('.vrm-app-shell') || document.body;
  const TUILE = '.n-tuile, .n-v3-tuile, .n-ccs .n-cc', PHOTO = '.n-v3-photo4, .n-inventaire-case';
  const SEL_B = 'button, a[href], [role="button"], [role="link"], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], summary, select';
  const out = { titres: [], boutons: [], tuiles: [], photos: 0 };
  for (const e of zone.querySelectorAll(TUILE)) { if (!vis(e) || (e.parentElement && e.parentElement.closest(TUILE))) continue;
    const l = e.querySelector('.n-tuile-libelle, .n-v3-tuile-libelle, .n-cc-tete, .n-cc-libelle'); out.tuiles.push(propre(l ? l.innerText : e.innerText.split('\n')[0])); }
  for (const e of zone.querySelectorAll(PHOTO)) { if (vis(e) && !e.matches('[aria-hidden="true"]')) out.photos++; }
  // (8 déc. soir) La pilule à menu (« Action ⌄ », « Récents ⌄ ») : son <select> natif est transparent (opacity 0) et couvre la
  // pilule — c'est LA PILULE qu'on voit ; elle doit l'être (src/natif/v3.jsx `PiluleMenu`).
  const vu = (e) => vis(e.matches('select.n-v3-pilule-choix') ? (e.closest('.n-v3-pilule-menu') || e) : e);
  for (const e of zone.querySelectorAll(SEL_B)) { if (!vu(e) || e.closest(TUILE) || e.closest(PHOTO)) continue; if (e.parentElement && e.parentElement.closest(SEL_B)) continue;
    out.boutons.push(propre(nom(e)) || '∅'); }
  for (const e of zone.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"], .n-groupe-titre')) { if (!vis(e) || e.closest(TUILE)) continue; if (e.parentElement && e.parentElement.closest('h1,h2,h3,h4,h5,h6,[role="heading"],.n-groupe-titre')) continue;
    const t = propre(e.innerText || e.textContent); if (t) out.titres.push(t); }
  return out;
}

// la liste relevée suit-elle la maquette ? (une expression : chaque case à sa place, de min à max fois)
function suit(liste, cases) {
  const S = '\u0001', E = '\u0002';
  const re = new RegExp('^' + cases.map(([m, a = 1, b = 1]) => `(?:${S}(?:${m})${E}){${a},${b}}`).join('') + '$', 'u');
  return re.test(liste.map((x) => S + x + E).join(''));
}
// la plus longue tête qui suit : pour dire OÙ ça diverge
function ouCaDiverge(liste, cases) {
  for (let k = cases.length; k >= 0; k--) {
    const S = '\u0001', E = '\u0002';
    const re = new RegExp('^' + cases.slice(0, k).map(([m, a = 1, b = 1]) => `(?:${S}(?:${m})${E}){${a},${b}}`).join(''), 'u');
    const m = re.exec(liste.map((x) => S + x + E).join(''));
    if (m) { const lu = (m[0].match(/\u0002/g) || []).length; return `suit la maquette jusqu'à la case ${k} (« ${cases[k] ? cases[k][0] : 'fin'} ») ; relevé ensuite : ${liste.slice(lu, lu + 6).map((x) => `« ${x} »`).join(', ') || 'rien'}`; }
  }
  return '';
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await lancer(pw, { executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  let defauts = 0;
  const dire = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts++; };
  try {
    for (const onglet of ONGLETS) {
      const M = MAQUETTE[onglet]; if (!M) { dire(false, `${onglet} · pas de maquette écrite pour cet onglet`); continue; }
      const o = await P.ouvrir(nav, { W: 390, sombre: true, b: P.base(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 2,
        ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=${URL_ONGLET[onglet]}`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('.n-barre-titre, .n-onglets', { timeout: 25000 }).catch(() => {});
      await P.pret(o.pg); await o.pg.waitForTimeout(4000);
      if (onglet === 'retirer') {
        const sel = '[data-achats-case="retirer"],[data-v3-achats="retirer"],[data-achats-onglet="attente"],[data-achats-carte="attente"]';
        await o.pg.waitForSelector(sel, { timeout: 8000 }).catch(() => {});
        await o.pg.evaluate((s) => { const c = document.querySelector(s); if (c) c.click(); }, sel); await o.pg.waitForTimeout(1800);
      }
      if (onglet === 'argent') {   // la maquette montre l'onglet « À venir » (« Combien j'attends ») choisi
        await o.pg.waitForSelector('[data-arg-q="attends"]', { timeout: 8000 }).catch(() => {});
        await o.pg.evaluate(() => { const c = document.querySelector('[data-arg-q="attends"]'); if (c) c.click(); }); await o.pg.waitForTimeout(1500);
      }
      // la fenêtre aussi haute que l'écran défilant : tout l'écran est relevé (et la capture le montre entier)
      const h = await o.pg.evaluate(() => { let m = 0; for (const e of [document.scrollingElement, ...document.querySelectorAll('.vrm-main, main, .n-page')]) if (e) m = Math.max(m, e.scrollHeight - e.clientHeight); return innerHeight + m; });
      await o.pg.setViewportSize({ width: 390, height: Math.min(8000, Math.max(h, 844)) }); await o.pg.waitForTimeout(900);
      const r = await o.pg.evaluate(inventaire);
      for (const [cle, nomC] of [['titres', 'T titres'], ['boutons', 'B boutons'], ['tuiles', 'U tuiles']]) {
        const ok = suit(r[cle], M[cle]);
        dire(ok, `${onglet} · ${nomC} ${ok ? `comme la maquette (${r[cle].length})` : `≠ maquette — ${ouCaDiverge(r[cle], M[cle])}`}`);
      }
      dire(r.photos >= M.photos[0] && r.photos <= M.photos[1], `${onglet} · P photos : ${r.photos} (maquette : ${M.photos[0]} à ${M.photos[1]})`);
      if (r.boutons.some((x) => new RegExp('^(?:' + MENU[0] + ')$', 'u').test(x))) console.log(`ℹ️ ${onglet} · écart déclaré : la porte du Menu (photo du compte) est gardée — la maquette ne la montre pas`);
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true });
        await o.pg.screenshot({ path: path.join(SHOTS, `${onglet}-390-sombre.png`) }).catch(() => {}); }
      if (process.env.DETAIL) console.log(JSON.stringify(r));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(defauts ? `\n❌ banc maquette-v3 : ${defauts} défaut(s)` : '\n✅ banc maquette-v3 : chaque onglet a le contenu de la maquette');
  process.exitCode = defauts ? 1 : 0;
})();
