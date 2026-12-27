// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'EXTENSION SIMPLE ET SOBRE (14 déc., Julien : « fais ça aussi pour l'extension, elle doit être simple et sobre »)
//
//  Le VRAI panneau relié au VRAI fond (scripts/bancs/_pont-panneau.cjs), la VRAIE fenêtre de l'extension (popup.html),
//  base inventée (dépôt public), à 390 (tactile) et 1512 px, en sombre et en clair. Sur chaque écran :
//    S1  aucune couleur vive inutile : ni orange, ni violet (texte, fond, bordure) — les logos des sites exceptés ;
//    S2  toute commande montrée fait au moins 44 px de haut (les cases à cocher : leur étiquette) ;
//    S3  au plus UN bouton plein ;
//    S4  une phrase ≤ 8 mots par bloc (hors listes, tables, états et « Pourquoi ? » fermé) ;
//  et ce qui était illogique (constaté le 14 déc. sur 5.645.0) :
//    L1  Accueil, première visite : le titre dit la fenêtre réelle (« Les dernières 24 heures »), jamais « Depuis ta dernière
//        visite » au-dessus d'un sous-titre « Les dernières 24 heures » qui le contredit ;
//    L2  « Tes achats Vinted · jamais lus » (l'accord suit la famille : achats, messages au masculin) ;
//    L3  Accueil : pas de second bloc « Capté depuis ta dernière visite » vide (« — » / « Rien de nouveau ») sous le premier ;
//    L4  Ventes : la colonne Bordereau ne répète pas la colonne Statut (« Déjà parti », « Commande finie », « Annulée ») ;
//        « 5 commande(s) » ne répète pas le nombre du filtre choisi (« Toutes 5 ») ;
//    L5  Messages : aucune PHRASE identique (plus de 5 mots) sur deux rangées — un état court (« Pas encore lu par VRM »)
//        se répète comme une étiquette, une phrase avec son geste non ; le geste des fils pas lus dit UNE fois ;
//    L6  barre latérale : aucun titre de groupe (« Leboncoin ») sans page dessous ;
//    L7  Paramètres : le nom de la garde du prix est court (le seuil se lit dans sa page).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : la preuve sur le code d'avant (§6.1). `BANC_CAPTURES=<dossier>` : les images.
//  `BANC_LARGEURS=1512` / `BANC_THEMES=sombre` : un morceau (mise au point).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const P = require(path.join(__dirname, '_pont-panneau.cjs'));

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const CAPT = process.env.BANC_CAPTURES || '';
if (CAPT) fs.mkdirSync(CAPT, { recursive: true });
const LARGEURS = (process.env.BANC_LARGEURS || '390,1512').split(',').map(Number);
const THEMES = (process.env.BANC_THEMES || 'sombre,clair').split(',');
const LBC = 'https://www.leboncoin.fr/mes-annonces', VC = 'https://fr.vestiairecollective.com/';
const ECRANS = [
  { nom: 'vinted-accueil', page: 'accueil' }, { nom: 'vinted-favoris', page: 'favoris' }, { nom: 'vinted-annonces', page: 'annonces' },
  { nom: 'vinted-ventes', page: 'ventes' }, { nom: 'vinted-messages', page: 'messages' }, { nom: 'vinted-parametres', page: 'parametres' },
  { nom: 'leboncoin-accueil', page: 'accueil', url: LBC }, { nom: 'vestiaire-accueil', page: 'accueil', url: VC },
];

// La mesure, dans la page : `racine` = le shadow root du panneau, ou le document (la fenêtre).
const MESURE = (fenetre) => {
  const h = document.getElementById('vrm-badge');
  const r = fenetre ? document : h.shadowRoot;
  const zone = fenetre ? document.body : (r.querySelector('.carte') || r);
  const vis = (el) => {
    if (!el.getClientRects || !el.getClientRects().length) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false;
    for (let p = el; p; p = p.parentElement) { if (p.hasAttribute && (p.hasAttribute('inert') || p.getAttribute('aria-hidden') === 'true')) return false; if (p.tagName === 'DETAILS' && !p.open && !(el.closest('summary') && el.closest('summary').parentElement === p)) return false; }
    return true;
  };
  // S1 — teinte (HSL) des couleurs calculées ; un gris (écart < 0,25) n'a pas de teinte.
  const rgb = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return null; const v = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); if ((v[3] == null ? 1 : v[3]) < 0.3) return null; return v.slice(0, 3); };
  const teinte = ([a, b, c]) => { const R = a / 255, G = b / 255, B = c / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), d = mx - mn; if (d < 0.25) return null; let t = mx === R ? 60 * (((G - B) / d) % 6) : mx === G ? 60 * ((B - R) / d + 2) : 60 * ((R - G) / d + 4); return t < 0 ? t + 360 : t; };
  const vives = [];
  for (const el of zone.querySelectorAll('*')) {
    if (el.tagName === 'IMG' || el.closest('svg') || !vis(el)) continue;   // les logos (images, dessins) gardent leur couleur
    const cs = getComputedStyle(el);
    for (const p of ['color', 'backgroundColor', 'borderTopColor']) {
      if (p === 'borderTopColor' && !(parseFloat(cs.borderTopWidth) > 0)) continue;
      if (p === 'color' && !Array.from(el.childNodes).some((n) => n.nodeType === 3 && n.nodeValue.trim())) continue;
      const c = rgb(cs[p]); if (!c) continue; const t = teinte(c); if (t == null) continue;
      if ((t >= 10 && t <= 50) || (t >= 250 && t <= 320)) vives.push(`${p} ${cs[p]} «${(el.textContent || '').trim().slice(0, 30)}»`);
    }
  }
  // S2 — cibles ≥ 44 px (une case à cocher compte par son étiquette). (26 déc., maquette VALIDÉE par Julien,
  //   docs/design/maquette-2026-12-26 ; CLAUDE.md §7 « cibles AU DOIGT 44 px ») à l'ordinateur, À LA SOURIS, le panneau est dense : 30 px au
  //   moins ; le même écran touché au doigt revient à 44 px partout (S2b).
  const souris = matchMedia('(min-width: 761px) and (pointer: fine)').matches;
  const SEL = 'button, a[href], input:not([type=hidden]):not([type=checkbox]):not([type=radio]), select, summary, [role=button], [role=switch]';
  const petits = Array.from(zone.querySelectorAll(SEL)).filter(vis).filter((e) => !e.closest('.ac-groupe a.ac-rg') || e.matches('a.ac-rg'))
    .map((e) => { const b = e.getBoundingClientRect(); return { h: Math.round(b.height), min: souris ? 30 : 44, c: String(e.className.baseVal || e.className || '').slice(0, 40) + (e.parentElement ? ' < ' + String(e.parentElement.className).slice(0, 40) : ''), t: (e.innerText || e.getAttribute('aria-label') || e.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 40) }; })
    .filter((x) => x.h < x.min);
  // S3 — les pleins.
  const pleins = Array.from(zone.querySelectorAll('button, a')).filter(vis).filter((e) => e.matches('.vu-plein, .plein, [data-principal], .sb-btn-plein')).map((e) => e.innerText.trim());
  // S4 — un bloc = le texte propre d'un élément montré, hors listes, tables, états, confirmations et champs.
  const par = new Map(); const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const el = n.parentElement; if (!el || !n.nodeValue.trim()) continue; if (el.closest('[role=status], [role=alertdialog], textarea, select, option, script, style, table, li, tr, .table6')) continue; par.set(el, (par.get(el) || '') + ' ' + n.nodeValue); }
  const longs = []; for (const [el, t] of par) { const mots = t.replace(/\s+/g, ' ').trim().split(' ').filter((m) => /[\p{L}\p{N}]/u.test(m)); if (mots.length > 8 && vis(el)) longs.push(t.replace(/\s+/g, ' ').trim().slice(0, 90)); }
  // L1–L3 — l'Accueil (vrm-accueil.js, le même dans le panneau et la fenêtre).
  const dep = r.querySelector('[data-ac-depuis]');
  const depuis = dep ? { titre: (dep.querySelector('h3') || {}).textContent || '', sous: (dep.querySelector('[data-ac-visite]') || {}).textContent || '' } : null;
  const manques = Array.from(r.querySelectorAll('[data-ac-manque]')).filter(vis).map((x) => (x.innerText || '').replace(/\s+/g, ' ').trim());
  const blocCapte = Array.from(r.querySelectorAll('.sec6')).filter(vis).map((s) => ({ titre: ((s.querySelector('h3') || {}).textContent || '').trim(), texte: (s.innerText || '').replace(/\s+/g, ' ').trim() }))
    .filter((s) => /^Capté depuis/.test(s.titre));
  // L4 — Ventes.
  const pq = Array.from(r.querySelectorAll('.table6 [data-ven-pourquoi]')).filter(vis).map((x) => (x.innerText || '').trim()).filter((t) => t && t !== '—');
  const seg = Array.from(r.querySelectorAll('[data-ven-filtre][aria-pressed="true"] b')).filter(vis).map((b) => b.textContent.trim())[0];
  const nLigne = Array.from(r.querySelectorAll('[data-ven-n]')).filter(vis).map((x) => (x.textContent.match(/\d+/) || [''])[0])[0];
  // L5 — Messages.
  const raisons = Array.from(r.querySelectorAll('.tc6-r')).filter(vis).map((x) => x.textContent.replace(/\s+/g, ' ').trim());
  const rep = {}; for (const t of raisons) if (t.split(' ').length > 5) rep[t] = (rep[t] || 0) + 1;
  const repetees = Object.entries(rep).filter(([, n]) => n >= 2);
  const notesPasLu = Array.from(r.querySelectorAll('[data-tc-pas-lu-note]')).filter(vis).length;
  // L6 — la barre latérale : un titre de groupe suivi d'au moins une page.
  //     (Paramètres, au pied de la barre, n'appartient à aucun groupe de site.)
  const grpVides = Array.from(r.querySelectorAll('nav.side6 .grp6')).filter(vis).filter((g) => {
    for (let n = g.nextElementSibling; n && !n.matches('.grp6'); n = n.nextElementSibling) {
      const pages = [n, ...n.querySelectorAll('[data-onglet-b]')].filter((x) => x.matches('[data-onglet-b]') && x.getAttribute('data-onglet-b') !== 'parametres' && vis(x));
      if (pages.length) return false;
    }
    return true;
  }).map((g) => g.textContent.trim());
  return { vives: Array.from(new Set(vives)).slice(0, 8), petits: petits.slice(0, 8), pleins, longs, depuis, manques, blocCapte, pq, seg, nLigne, repetees, notesPasLu, grpVides };
};

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const store0 = (ap) => ({ vrmApparence: ap, vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } });
  const communs = (nom, me) => {
    dit(me.vives.length === 0, `S1 · ${nom} : ni orange ni violet`, me.vives);
    dit(me.petits.length === 0, `S2 · ${nom} : toute commande ≥ 44 px`, me.petits);
    dit(me.pleins.length <= 1, `S3 · ${nom} : au plus un bouton plein`, me.pleins);
    dit(me.longs.length === 0, `S4 · ${nom} : une phrase ≤ 8 mots par bloc`, me.longs);
    dit(me.grpVides.length === 0, `L6 · ${nom} : aucun titre de groupe sans page dessous`, me.grpVides);
    if (me.depuis) {
      dit(!(/Depuis ta dernière visite/.test(me.depuis.titre) && /24 heures/.test(me.depuis.sous)), `L1 · ${nom} : « Depuis ta dernière visite » jamais sous-titré « Les dernières 24 heures »`, me.depuis);
      dit(/Les dernières 24 heures/.test(me.depuis.titre) || /Dernière visite/.test(me.depuis.sous), `L1 · ${nom} : la fenêtre dite est la vraie (première visite ⇒ « Les dernières 24 heures » en titre)`, me.depuis);
    }
    const achats = me.manques.filter((t) => /achats|messages/i.test(t));
    if (achats.length) dit(achats.every((t) => !/\blues\b/.test(t)), `L2 · ${nom} : « Tes achats … jamais lus » (l'accord suit la famille)`, achats);
  };
  try {
    for (const LARG of LARGEURS) for (const ap of THEMES) {
      const MOB = LARG < 700, scheme = ap === 'sombre' ? 'dark' : 'light';
      for (const c of ECRANS) {
        const nom = `${LARG}-${ap}-${c.nom}`;
        console.log(nom);
        const m = await P.monde({ url: c.url, store: store0(ap) });
        const t = await P.ouvrir(nav, m, Object.assign({ scheme, largeur: LARG, hauteur: MOB ? 844 : 900, mobile: MOB }, c.url ? { url: c.url } : {}));
        try {
          await t.montrer(); await t.pg.waitForTimeout(1000);
          if (c.page !== 'accueil') {
            const la = await t.pg.evaluate((p) => { const r = document.getElementById('vrm-badge').shadowRoot; if (p === 'favoris' && !r.querySelector('.om17')) { const m = r.querySelector('.side6 [data-onglet-b="messages"]'); if (m) m.click(); }   /* 5.817 : Favoris est la seconde vue de Messages */ let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); if (!b) { const plus = r.querySelector('[data-vx-plus]'); if (plus && plus.getClientRects().length) { plus.click(); b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); } } if (!b) return false; b.click(); return true; }, c.page);
            dit(la, `${nom} : l'onglet « ${c.page} » est là`);
          }
          await t.pg.waitForTimeout(1400);
          const me = await t.pg.evaluate(MESURE, false);
          if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${nom}.png`) });
          communs(nom, me);
          if (!MOB) {   // S2b — le même écran large touché AU DOIGT (tablette, écran tactile : `pointer: coarse`) : tout revient à 44 px.
            const cdp = await t.pg.context().newCDPSession(t.pg);
            await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }).catch(() => {});
            await t.pg.waitForTimeout(500);
            const fin = await t.pg.evaluate(() => matchMedia('(pointer: fine)').matches);
            const md = await t.pg.evaluate(MESURE, false);
            if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${nom}-doigt.png`) });
            dit(!fin && md.petits.length === 0, `S2b · ${nom} : au doigt, toute commande ≥ 44 px`, { fin, petits: md.petits });
            await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false }).catch(() => {}); await cdp.detach().catch(() => {});
          }
          if (c.page === 'accueil') dit(!me.blocCapte.some((s) => /—$|Rien de nouveau/.test(s.texte)), `L3 · ${nom} : pas de second bloc « Capté depuis ta dernière visite » vide`, me.blocCapte);
          if (c.page === 'ventes') {
            dit(me.pq.length === 0, `L4 · ${nom} : la colonne Bordereau ne répète pas le Statut`, me.pq);
            dit(!(me.nLigne && me.seg && me.nLigne === me.seg), `L4 · ${nom} : « N commandes » ne répète pas le nombre du filtre choisi`, { ligne: me.nLigne, filtre: me.seg });
          }
          if (c.page === 'messages' && !MOB) {
            dit(me.repetees.length === 0, `L5 · ${nom} : aucune phrase (> 5 mots) répétée de rangée en rangée`, me.repetees);
            dit(me.notesPasLu <= 1, `L5 · ${nom} : le geste des fils pas lus dit au plus une fois`, me.notesPasLu);
          }
          dit(t.erreurs.length === 0, `${nom} : aucune erreur de page`, t.erreurs.slice(0, 2));
        } finally { await t.fermer(); }
      }
      // La fenêtre de l'extension (popup.html), reliée : le même Accueil, les mêmes règles.
      {
        const nom = `${LARG}-${ap}-fenetre`;
        console.log(nom);
        const m = await P.monde({ store: store0(ap) });
        const t = await P.ouvrirFenetre(nav, m, { scheme, query: '' });
        try {
          await t.pg.waitForTimeout(2000);
          const me = await t.pg.evaluate(MESURE, true);
          if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${nom}.png`), fullPage: true });
          communs(nom, me);
        } finally { await t.fermer(); }
      }
    }
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ extension-sobre : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ extension-sobre : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
