// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHASSE AUX BUGS À L'ORDINATEUR » (10 déc.) — Julien : « tout doit être absolument parfait, irréprochable » ;
//  « le noir n'est pas appliqué en plein écran à l'ordinateur ».
//  Vrai `dist/`, base INVENTÉE (la démo v4 `_base-demo-v4.cjs`), garde réseau : rien ne sort. Une vérification par défaut
//  corrigé (docs/passation/2026-12-10-bugs-ordinateur.md), chacune ROUGE sur le build d'avant sa correction :
//    N1 · le noir partout (1512, 1920, 2560 sombre) : aucune surface visible ≥ 1 500 px² peinte d'un gris qui n'est pas un jeton
//         v4 (#0B0B0D page, #17171A carte, #202024 surface, #26262B filet, #2A2A30, le plein #F5F5F7) ;
//    N2 · la fiche d'une paire ouverte d'Annonces (portail hors de .vrm-main) : le même noir (N1) et aucune carte cerclée d'un
//         filet (box-shadow 0 0 0 1px visible) ;
//    S1 · Argent › Statistiques : aucun libellé de segmenté coupé (« Pilota… », « Financ… » à 1920 px) ;
//    M1 · Messages : « eBay : pas pu lire » sous la liste n'est pas collé au bord du volet (≥ 12 px du bord de sa colonne) ;
//    V1 · Stock sans meuble : « Aucun meuble » centré sur la largeur du Stock (pas dans la 1re case de 360 px à gauche) ;
//    E1 · E-mails à l'ordinateur : chaque rangée commence à gauche (le sujet à moins de 120 px du bord de la rangée), jamais
//         poussée vers la droite par la tuile d'icône du téléphone ;
//    A1 · Achats à 1024 : la recherche garde au moins 200 px (elle tombait à 46 px, un rond vide) ;
//    L1 · colonne latérale, fenêtre ≤ 960 de haut (1440 × 900, 1024 × 768) : la tête (marque, « Nouveau », « Réduire ») ne
//         déborde pas, le rond « Réduire » reste entier dans la colonne ;
//    P1 · Paramètres à 820 (iPad) : la page ouverte à droite garde au moins 260 px (126 px avant : « A… », « Se d… ») ;
//    I1 · Annonces sur iPad (820) : le grand titre n'est pas mangé par le masque de 32 px de la barre collée, et chaque cœur de la
//         liste garde sa petite taille (≤ 20 px ; des cœurs de 40 px posés sur les prix avant) ;
//    C1 · panneau des notifications : jamais un squelette visible ET « Rien pour l'instant » en même temps (relevé toutes les
//         150 ms pendant 6 s dès l'ouverture) ;
//    K1 · cases des tableaux (Annonces, Ventes) : la cible au doigt fait 44 × 44 (32 avant ; la case visible reste 18) et le coin
//         de la cible touche bien la case ;
//    X1 · Argent › Statistiques : rien ne saute à l'ouverture — somme des décalages (layout-shift) < 0,02 sur 12 s, le morceau
//         du Pilotage TENU 3 s (0,38 avant : ~1 000 px posés d'un coup au-dessus de la vitrine) ;
//    X2 · E-mails et Messages (base de 1 000 articles) : rien ne saute à l'ouverture, décalage cumulé < 0,02 sur 14 s (0,2 sur
//         E-mails : « E-mails à rattacher » posés avant la liste, poussés hors de l'écran ; 0,05 à 0,08 sur Messages : la barre
//         du haut grandissait de 8 px à l'arrivée de la pastille de l'extension) ;
//    H1 · haut d'écran = UN modèle (décision du 11 déc.) : une cloche, sur la ligne du titre (centres à ≤ 24 px), aucune barre
//         en bande au-dessus du titre, aucun bouton sous la cloche (Aujourd'hui pose déjà la sienne ; Menu, sans titre, à part) ;
//    E2 · E-mails sous 1 100 px (décision du 11 déc.) : chaque rangée = expéditeur, sujet, date ; ni nature, ni N°, ni compte,
//         ni commande, ni code à côté (coupés en « Re… », « dé… » avant) ;
//    R1 · Argent (décision du 11 déc.) : Mois et Statistiques portent la MÊME rangée (Mois · Année · Depuis le début · Statistiques · Déclarer ·
//         Factures) ; un chiffre pas su (« — ») n'est jamais dessiné en grand gras (≥ 40 px, ≥ 600 : une barre blanche) ;
//    D1 · Ventes : UN seul choix « Toutes » (décision du 11 déc. ; le choix des sites dit « Tous les sites ») ;
//    E9 · aucune erreur de page.
//    node scripts/bancs/ordi-bugs-10dec.cjs      (BANC_DIST=<dist> · SHOTS=<dossier> · VERIFS=N1,E1 · VUES=1512-sombre,…)
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const SHOTS = process.env.SHOTS || '';
const VERIFS = String(process.env.VERIFS || 'N1,N2,S1,M1,V1,E1,A1,L1,P1,I1,C1,K1,X1,X2,D1,H1,R1,E2').split(',').filter(Boolean);
// La base de 1 000 articles (3 comptes, 1 000 annonces, 1 000 ventes, 600 achats), inventée (`_base-volume.cjs`).
function baseMille() {
  const { fabriquer } = require('./_base-volume.cjs'); const AT = new Date().toISOString();
  const b = fabriquer({ comptes: 3, annonces: 1000, ventes: 1000, achats: 600 });
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at: AT }, vrm_visite_vue: { at: AT }, vrm_configuration: { etat: 'fait', at: AT, statut: null, version: 1 }, vrm_parcours: { etat: 'fini', at: AT }, vrm_bilan_minute: { vu: AT, fin: 'vu' } });
  return b;
}
const DIM = { 1512: [1512, 982], 1920: [1920, 1080], 2560: [2560, 1440], 1024: [1024, 768], 1440: [1440, 900], 820: [820, 1180] };

// [vérification, écran ?tab=, vues, fonction jugée dans la page]
const CAS = [];
const ECRANS_NOIR = ['journee', 'annonces', 'ventes', 'achats', 'compta', 'dashboard', 'messages', 'cat_bord', 'garage', 'plat_ebay', 'favoris', 'settings', 'menu', 'emails', 'extension', 'communaute'];
for (const e of ECRANS_NOIR) CAS.push(['N1', e, ['1512-sombre', '1920-sombre', '2560-sombre']]);
CAS.push(['E1', 'emails', ['1512-sombre', '1920-sombre', '1512-clair']]);
CAS.push(['S1', 'dashboard', ['1512-sombre', '1920-sombre', '1024-clair']]);
CAS.push(['M1', 'messages', ['1512-sombre', '2560-sombre']]);
CAS.push(['V1', 'garage', ['1920-sombre', '1512-clair']]);
CAS.push(['A1', 'achats', ['1024-sombre', '1024-clair']]);
CAS.push(['L1', 'journee', ['1024-sombre', '1440-clair']]);
CAS.push(['P1', 'settings', ['820-sombre', '1024-clair']]);
CAS.push(['I1', 'annonces', ['820-sombre', '820-clair']]);
CAS.push(['C1', 'journee', ['1512-sombre', '1920-clair'], 'button[aria-label*="otification"]']);
CAS.push(['K1', 'annonces', ['1512-sombre']]);
CAS.push(['K1', 'ventes', ['1920-clair']]);
CAS.push(['X1', 'dashboard', ['1512-sombre', '1920-clair', '1024-sombre']]);
CAS.push(['X2', 'emails', ['1920-sombre', '1512-clair']]);
CAS.push(['X2', 'messages', ['1920-sombre', '1512-sombre']]);
for (const e of ['annonces', 'ventes', 'achats', 'compta', 'messages', 'garage', 'settings', 'emails', 'extension', 'communaute']) CAS.push(['H1', e, ['1512-sombre', '1920-clair']]);
for (const e of ['journee', 'ventes', 'achats', 'compta']) CAS.push(['H1', e, ['820-sombre']]);   // iPad : le même modèle, le même seuil que la coque
CAS.push(['E2', 'emails', ['1024-sombre', '1024-clair']]);
CAS.push(['R1', 'compta', ['1512-sombre', '1920-clair']]);
CAS.push(['R1', 'dashboard', ['1512-sombre', '1024-clair']]);
CAS.push(['D1', 'ventes', ['1512-sombre', '1920-clair']]);
CAS.push(['N2', 'annonces', ['1512-sombre', '1920-sombre'], '.n-tt-article-titre']);

function juger({ quoi }) {
  const out = [];
  const vis = (el) => { if (!el || !el.isConnected) return false; if (el.closest('[hidden],[data-ecran-cache],.vrm-sr-only,.sr-only')) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth; };
  const nom = (el) => { const c = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    return `${el.tagName.toLowerCase()}${c ? '.' + c : ''} « ${(el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24)} »`; };
  const rgba = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  if (quoi === 'N1' || quoi === 'N2') {
    const PAL = [[11, 11, 13], [23, 23, 26], [32, 32, 36], [38, 38, 43], [42, 42, 48], [245, 245, 247], [0, 0, 0],
      // (31 déc., Julien : « les mêmes designs d'onglets que sur l'extension ») les trois surfaces du panneau : --ro-1, --ro-2, --ro-3 (src/natif/panneau/panneau.css)
      [20, 20, 23], [28, 28, 31], [38, 38, 40],
      // le fond du plan des points relais (--apt-plan, carte-retraits-ordi.css) et le gris des barres des graphiques (--rg-gris, refonte-onglets.css)
      [16, 17, 19], [107, 110, 118]];
    for (const el of document.querySelectorAll('body *')) {
      if (out.length > 10) break;
      if (!vis(el) || el.closest('img,canvas,video,svg')) continue;
      const r = el.getBoundingClientRect(); if (r.width * r.height < 1500) continue;
      const b = rgba(getComputedStyle(el).backgroundColor); if (!b || b.a < 0.6) continue;
      const lum = (b.r + b.g + b.b) / 3; if (lum < 8 || lum >= 120) continue;
      if (Math.max(b.r, b.g, b.b) - Math.min(b.r, b.g, b.b) > 30) continue;   // une couleur (logo de transporteur), pas un gris
      if (PAL.some(([x, y, z]) => Math.abs(b.r - x) <= 2 && Math.abs(b.g - y) <= 2 && Math.abs(b.b - z) <= 2)) continue;
      out.push(`${nom(el)} ${getComputedStyle(el).backgroundColor} ${Math.round(r.width)}×${Math.round(r.height)}`);
    }
  }
  if (quoi === 'N2') {
    const f = document.querySelector('.n-fiche[data-fiche-paire][data-n-etat="ouverte"]');
    if (!f || !vis(f)) out.push('la fiche ne s’est pas ouverte');
    else for (const el of f.querySelectorAll('*')) {
      if (out.length > 10) break;
      if (!vis(el)) continue; const r = el.getBoundingClientRect(); if (r.width < 200) continue;
      const m = getComputedStyle(el).boxShadow.match(/rgba?\([^)]+\) 0px 0px 0px 1px/);
      if (m && !/, 0\)$/.test(m[0].split(' 0px')[0])) out.push(`${nom(el)} cerclée (${m[0]})`);
    }
  }
  if (quoi === 'S1') {
    // Le choix de la période de Statistiques (Mois · Année · Depuis le début · Dates) : ses boutons quel que soit leur dessin, et tout `Segmente`.
    const libs = [...new Set([...document.querySelectorAll('.n-segmente-libelle, .vrm-main :is(button, label, a, [role="tab"], [role="radio"])')])].filter(vis)
      .filter((e) => e.matches('.n-segmente-libelle') || /^(Mois|Année|Depuis le début|Dates)$/.test((e.innerText || '').trim()));
    if (!libs.some((e) => /Depuis le début/.test(e.innerText || ''))) out.push('le choix de la période n’est pas montré');
    if (!libs.length) out.push('aucun segmenté visible');
    // un onglet agrandit sa zone de toucher autour de lui (7 px de `scrollWidth` en plus, texte entier) : là, c'est la largeur du TEXTE qui se mesure.
    const texte = (l) => { if (l.matches('.n-segmente-libelle')) return l.scrollWidth; const t = document.createRange(); t.selectNodeContents(l); return t.getBoundingClientRect().width; };
    for (const l of libs) if (texte(l) > l.clientWidth + 1 || [...l.querySelectorAll('*')].some((x) => getComputedStyle(x).textOverflow === 'ellipsis' && x.scrollWidth > x.clientWidth + 1)) out.push(`« ${l.textContent.trim()} » coupé (${l.clientWidth} < ${l.scrollWidth})`);
  }
  if (quoi === 'M1') {
    const p = document.querySelector('[data-fils-pas-lus]');
    if (p) p.scrollIntoView({ block: 'center' });
    if (!p || !vis(p)) out.push('la ligne « pas pu lire » n’est pas montrée (base de démo : eBay pas lu)');
    else { const t = document.createRange(); t.selectNodeContents(p); const g = t.getBoundingClientRect().left - p.parentElement.getBoundingClientRect().left;
      if (g < 12) out.push(`« ${p.textContent.trim().slice(0, 28)} » à ${Math.round(g)} px du bord de sa colonne`); }
  }
  if (quoi === 'V1') {
    const v = document.querySelector('.sm-tous > .n-vide');
    if (v) v.scrollIntoView({ block: 'center' });
    if (!v || !vis(v)) out.push('« Aucun meuble » n’est pas montré');
    else { const r = v.getBoundingClientRect(), p = v.parentElement.getBoundingClientRect(); const d = Math.abs((r.left + r.right) / 2 - (p.left + p.right) / 2);
      if (d > 4) out.push(`« Aucun meuble » décentré de ${Math.round(d)} px (${Math.round(r.width)} sur ${Math.round(p.width)} px)`); }
  }
  if (quoi === 'E1') {
    const lignes = [...document.querySelectorAll('.n-mail-ligne')].filter(vis);
    if (!lignes.length) out.push('aucune rangée d’e-mail visible');
    for (const l of lignes.slice(0, 20)) {
      const s = l.querySelector('.n-mail-sujet'); if (!s) continue;
      const d = s.getBoundingClientRect().left - l.getBoundingClientRect().left;
      if (d > 120) out.push(`« ${s.textContent.trim().slice(0, 30)} » commence à ${Math.round(d)} px du bord de sa rangée`);
    }
  }
  if (quoi === 'A1') {
    const c = document.querySelector('.av3-cherche');
    if (!c || !vis(c)) out.push('la recherche d’Achats n’est pas montrée');
    else if (c.getBoundingClientRect().width < 200) out.push(`recherche écrasée à ${Math.round(c.getBoundingClientRect().width)} px`);
  }
  if (quoi === 'L1') {
    const t = document.querySelector('.n-laterale-tete'), r = document.querySelector('.n-laterale-tete .n-laterale-reduire'), col = document.querySelector('.n-laterale');
    if (!t || !r || !col) out.push('tête de la colonne latérale introuvable');
    else {
      // (1er janv.) ce qui est DESSINÉ hors de la tête : la zone de toucher agrandie du « + » (un ::after à inset négatif) élargit scrollWidth sans rien peindre.
      const bt = t.getBoundingClientRect(); for (const e of t.querySelectorAll('*')) { if (!vis(e) || (e.closest('svg') && e.tagName !== 'svg')) continue; const q = e.getBoundingClientRect(); if (q.right > bt.right + 1 || q.left < bt.left - 1) out.push(`la tête déborde : ${nom(e)} (${Math.round(q.right)} > ${Math.round(bt.right)})`); }
      const a = r.getBoundingClientRect(), b = col.getBoundingClientRect();
      if (a.right > b.right - 2) out.push(`« Réduire » coupé par le bord de la colonne (${Math.round(a.right)} > ${Math.round(b.right)})`);
    }
  }
  if (quoi === 'P1') {
    // (17 déc., audit tablette T1) sous 1 024 px : le sommaire PUIS la page (Reglages.jsx, `useEtroitReglages`) — plus les deux côte à côte.
    const et = document.querySelector('.vrm-set[data-reglages-disposition="telephone"]');
    if (et && innerWidth < 1024) {
      const t = et.querySelector('.vrm-set-tete > .vrm-set-h1'), ch = et.querySelector('.vrm-set-recherche'), rac = et.querySelector('.vrm-pm-racine');
      if (!rac || !vis(rac) || rac.getBoundingClientRect().width < 260) out.push('le sommaire des Paramètres n’est pas montré');
      if (!t || !vis(t)) out.push('le titre « Paramètres » n’est pas montré');
      const a = ch && ch.getBoundingClientRect();
      for (const b of document.querySelectorAll('.vrm-main > .vrm-barre-haut button')) { if (!vis(b) || !a) continue; const q = b.getBoundingClientRect();
        if (q.left < a.right && a.left < q.right && q.top < a.bottom && a.top < q.bottom) { out.push(`« ${nom(b)} » recouvre la recherche`); break; } }
      return out;
    }
    const c = document.querySelector('.vrm-set[data-reglages-disposition="ordinateur"] .vrm-pm-contenu');
    if (!c || !vis(c)) out.push('la page ouverte des Paramètres n’est pas montrée');
    else if (c.getBoundingClientRect().width < 260) out.push(`page ouverte écrasée à ${Math.round(c.getBoundingClientRect().width)} px`);
  }
  if (quoi === 'I1') {
    const h = document.querySelector('.vrm-main h1.n-grand-titre'), b = document.querySelector('.vrm-main > .vrm-barre-haut');
    if (h && b && vis(h)) { const m = getComputedStyle(b).boxShadow.match(/0px -(\d+)px 0px 0px/);
      const haut = b.getBoundingClientRect().top - (m ? Number(m[1]) : 0), bas = h.getBoundingClientRect().bottom;
      if (m && haut < bas - 2) out.push(`grand titre mangé de ${Math.round(bas - haut)} px par le masque de la barre`); }
    // la grille est la vue d'arrivée d'Annonces (l'inventaire d'ordinateur) : les cœurs et les yeux de ses cartes ; en rangées, ceux des rangées.
    const coeurs = [...document.querySelectorAll('.n-ar-liste .n-ar svg, .n-inv-stat svg')].filter(vis).filter((s) => s.closest('.n-ar-v4-fav, .n-ar-v4-droite, .n-inv-stat'));
    if (!coeurs.length) out.push('aucune annonce avec son cœur');
    const gros = coeurs.filter((s) => s.getBoundingClientRect().height > 20);
    if (gros.length) out.push(`${gros.length} cœur(s) de ${Math.round(gros[0].getBoundingClientRect().height)} px`);
  }
  if (quoi === 'C1') {
    const p = document.querySelector('[data-centre-notifs]');
    if (!p) return ['le panneau des notifications ne s’est pas ouvert'];
    const os = [...p.querySelectorAll('.n-os, [data-centre-attente]')].filter(vis).filter((e) => getComputedStyle(e).visibility !== 'hidden');
    const vide = [...p.querySelectorAll('[data-centre-vide]')].filter(vis);
    if (os.length && vide.length) out.push(`squelette (${nom(os[0])}) ET « Rien pour l’instant » ensemble`);
  }
  if (quoi === 'K1') {
    // seulement les cases ENTIÈRES à l'écran : le coin d'une rangée coupée par le bas de la fenêtre ne se touche pas
    const cibles = [...document.querySelectorAll('.n-tt-cible-case')].filter(vis).filter((c) => { const r = c.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }).slice(0, 12);
    if (!cibles.length) out.push('aucune case de tableau visible');
    for (const c of cibles) { const r = c.getBoundingClientRect();
      if (r.width < 44 || r.height < 44) { out.push(`cible de case ${Math.round(r.width)} × ${Math.round(r.height)}`); break; }
      const e = document.elementFromPoint(r.left + 3, r.top + 3); if (!e || !c.contains(e)) { out.push('le coin de la cible ne touche pas la case'); break; } }
  }
  if (quoi === 'D1') {   // Ventes : UN seul choix « Toutes » à l'écran (décision de Julien, 11 déc.)
    const b = [...document.querySelectorAll('.vrm-main button, .vrm-main [role="radio"], .vrm-main [role="tab"]')].filter(vis)
      .filter((e) => /^(toutes|tous)\b/i.test((e.innerText || '').trim()) && !/^(tous|toutes) les\b/i.test((e.innerText || '').trim()));
    if (b.length !== 1) out.push(`${b.length} choix « Toutes » : ${b.map(nom).join(' · ')}`);
  }
  if (quoi === 'E2') {   // E-mails sous 1 100 px : expéditeur, sujet, date — rien d'autre sur la rangée
    const l = [...document.querySelectorAll('.vrm-main .n-mail-ligne')].filter(vis).slice(0, 10);
    if (!l.length) out.push('aucune rangée d’e-mail');
    for (const r of l) {
      const de = r.querySelector('.n-mail-avatar, .n-mail-marque'), su = r.querySelector('.n-mail-de'), da = r.querySelector('.n-mail-date time, .n-mail-v4-2');
      if (!vis(de) || !vis(su) || !da || !vis(da)) { out.push(`rangée sans expéditeur, sujet ou date : ${nom(r)}`); break; }
      const autres = [...r.querySelectorAll('.n-mail-milieu, .n-mail-ref')].filter(vis);
      if (autres.length) { out.push(`méta encore sur la rangée : ${autres.map(nom).join(' · ')}`); break; }
    }
    const codes = [...document.querySelectorAll('.vrm-main .n-mail-code')].filter(vis);
    if (codes.length) out.push(`${codes.length} code(s) posé(s) à côté des rangées`);
  }
  if (quoi === 'R1') {   // Argent : la même rangée sur Mois et Statistiques ; un chiffre pas su n'est jamais une grande barre
    const rg = [...document.querySelectorAll('.vrm-main [data-arg-pilules]')].filter(vis)
      .map((r) => [...r.querySelectorAll('button, [role="radio"]')].filter(vis).map((b) => (b.innerText || '').trim()).filter(Boolean).join('|'));
    // (26 déc., maquette validée par Julien) « Depuis le début » est une page de plus, sur les deux écrans (ENTREES_ARGENT_LARGE) : toujours UNE liste, exacte et la même partout.
    const attendu = ['Mois', 'Année', 'Depuis le début', 'Statistiques', 'Déclarer', 'Factures'].join('|');
    if (!rg.includes(attendu)) out.push(`navigation d’Argent « ${rg.join(' / ') || 'absente'} » (attendu ${attendu})`);
    const barres = [...document.querySelectorAll('.vrm-main *')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === '—'))
      .filter((e) => { const cs = getComputedStyle(e); return parseFloat(cs.fontSize) >= 40 && Number(cs.fontWeight) >= 600; });
    if (barres.length) out.push(`« — » dessiné en grande barre : ${barres.map(nom).join(' · ')}`);
  }
  if (quoi === 'H1') {   // haut d'écran = UN modèle : la cloche sur la ligne du titre, rien ne la chevauche
    const cl = [...document.querySelectorAll('[data-tete-cloche]')].filter(vis);
    // le titre de l'écran : le premier visible en haut, à 17 px (26 déc., maquette validée par Julien, `refonte-ordi.css` §2 : « une ligne de 60 px, titre 17, un filet » ;
    // 24 px et plus avant) — Paramètres garde en plus un h1 pour le lecteur d'écran.
    const t = [...document.querySelectorAll('.vrm-main h1, .vrm-main h2, .vrm-main [class*="titre"]')].filter((e) => vis(e) && e.getBoundingClientRect().width > 20
      && e.getBoundingClientRect().top < 220 && parseFloat(getComputedStyle(e).fontSize) >= 17 && (e.textContent || '').trim())[0];
    if (cl.length !== 1) out.push(`${cl.length} cloche(s) visibles`);
    else if (!t) out.push('aucun titre visible');
    else {
      const c = cl[0].getBoundingClientRect(), r = t.getBoundingClientRect();
      const ecart = Math.abs((c.top + c.bottom) / 2 - (r.top + r.bottom) / 2);
      if (ecart > 24) out.push(`cloche hors de la ligne du titre (centres à ${Math.round(ecart)} px)`);
      const b = cl[0].closest('.vrm-barre-haut'); if (b && b.getBoundingClientRect().bottom <= r.top - 4) out.push('la barre du haut est une bande au-dessus du titre');
      const autres = [...document.querySelectorAll('.vrm-main button, .vrm-main a[href], .vrm-main [role="button"]')].filter((e) => vis(e) && !cl[0].contains(e) && !e.contains(cl[0]));
      const ch = autres.filter((e) => { const x = e.getBoundingClientRect(); return x.left < c.right - 2 && x.right > c.left + 2 && x.top < c.bottom - 2 && x.bottom > c.top + 2; });
      if (ch.length) out.push(`la cloche chevauche ${ch.map(nom).join(' · ')}`);
    }
  }
  if (quoi === 'X1' || quoi === 'X2') {
    const ls = (window.__ls || []); const t = ls.reduce((a, x) => a + x.v, 0);
    if (quoi === 'X1' && !document.querySelector('[data-stats-pilotage] .n-ps')) out.push('le Pilotage n’est pas arrivé');
    if (t >= 0.02) out.push(`la page saute : décalage cumulé ${t.toFixed(3)} (${ls.filter((x) => x.v >= 0.005).map((x) => x.src).slice(0, 2).join(' ; ')})`);
  }
  return out;
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  const defauts = []; let juges = 0;
  const dire = (ok, l) => console.log(`${ok ? '✅' : '❌'} ${l}`);
  const VUES = process.env.VUES ? String(process.env.VUES).split(',') : null;
  try {
    for (const [quoi, tab, vues, clic] of CAS) {
      if (!VERIFS.includes(quoi)) continue;
      for (const vue of vues) {
        if (VUES && !VUES.includes(vue)) continue;
        const [Ws, theme] = vue.split('-'); const [W, H] = DIM[Ws]; const sombre = theme !== 'clair';
        const o = await P.ouvrir(nav, { W: 1512, sombre, b: quoi === 'X2' ? baseMille() : fabriquerDemo(), url: '/manifest.webmanifest', api: B.apiVolume, dsf: 1,
          contexte: { viewport: { width: W, height: H } }, ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
        if (quoi === 'X1' || quoi === 'X2') {   // les décalages depuis le tout début de l'écran, et le morceau du Pilotage TENU 3 s
          await o.pg.addInitScript(() => { window.__ls = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__ls.push({ v: e.value, src: (e.sources || []).map((x) => { const d = x.node && (x.node.nodeType === 1 ? x.node : x.node.parentElement); return d ? `${d.tagName.toLowerCase()}.${String(d.className).split(' ')[0]} ${Math.round(x.previousRect.y)}→${Math.round(x.currentRect.y)}` : '?'; }).join(', ') }); }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {} });
          if (quoi === 'X1') await o.pg.route(/StatsBranche[^/]*\.js/, async (r) => { await new Promise((ok) => setTimeout(ok, 3000)); await r.continue(); });
        }
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
        if (quoi === 'X1') { await o.pg.waitForSelector('[data-stats-pilotage] .n-ps', { timeout: 30000 }).catch(() => {}); await o.pg.waitForTimeout(6000); }
        if (quoi === 'X2') await o.pg.waitForTimeout(10000);
        await o.pg.waitForTimeout(4000);
        if (clic && quoi === 'C1') {   // relevé serré dès le toucher : l'état transitoire est celui qui compte
          await o.pg.locator(clic).first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
          await o.pg.locator(clic).first().click({ timeout: 15000 }).catch(() => {});
          // le relevé part dès que le panneau est là (avant, un premier relevé pris avant l'image du panneau disait « pas ouvert »)
          await o.pg.waitForSelector('[data-centre-notifs]', { timeout: 8000 }).catch(() => {});
          const vus = new Set();
          for (let i = 0; i < 40; i++) { for (const x of await o.pg.evaluate(juger, { quoi })) vus.add(x); await o.pg.waitForTimeout(150); }
          if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${quoi}-${tab}-${vue}.png`) }).catch(() => {}); }
          juges++; const u = [...vus];
          dire(!u.length, `${quoi} · ${tab} · ${vue}${u.length ? ' — ' + u.slice(0, 3).join(' ; ') : ''}`);
          if (u.length) defauts.push({ quoi, tab, vue, n: u.length });
          await o.ctx.close().catch(() => {}); continue;
        }
        if (quoi === 'N2') await o.pg.locator('.vrm-main [data-tt-vue="liste"]').first().click({ timeout: 20000 }).catch(() => {});   // la fiche s'ouvre d'une ligne du tableau
        if (clic) {   // la machine peut être lente : on attend l'élément, on touche, puis on attend que la fiche soit ouverte
          await o.pg.locator(clic).first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => {});
          await o.pg.locator(clic).first().click({ timeout: 15000 }).catch(() => {});
          await o.pg.waitForSelector('[data-n-etat="ouverte"]', { timeout: 15000 }).catch(() => {}); await o.pg.waitForTimeout(1500);
        }
        if (quoi === 'M1') await o.pg.waitForSelector('[data-fils-pas-lus]', { timeout: 20000 }).catch(() => {});
        // Annonces s'ouvre en grille : les cases vivent dans la vue « En liste », ouverte par son bouton.
        if (quoi === 'K1' && tab === 'annonces') await o.pg.locator('.vrm-main [data-tt-vue="liste"]').first().click({ timeout: 20000 }).catch(() => {});
        if (quoi === 'K1') await o.pg.waitForSelector('.n-tt-cible-case', { timeout: 30000 }).catch(() => {});
        if (quoi === 'I1') await o.pg.waitForSelector('.n-ar-v4-fav, .n-inv-stat', { timeout: 30000 }).catch(() => {});
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `${quoi}-${tab}-${vue}.png`) }).catch(() => {}); }
        const r = await o.pg.evaluate(juger, { quoi });
        juges++;
        const u = [...new Set([...r, ...o.erreurs.slice(0, 2).map((e) => 'erreur de page : ' + e)])];
        dire(!u.length, `${quoi} · ${tab} · ${vue}${u.length ? ' — ' + u.slice(0, 4).join(' ; ') + (u.length > 4 ? ` (+${u.length - 4})` : '') : ''}`);
        if (u.length) defauts.push({ quoi, tab, vue, n: u.length });
        await o.ctx.close().catch(() => {});
      }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${defauts.length ? '❌' : '✅'} bugs ordinateur : ${juges} écrans jugés, ${defauts.length} défaut(s)`);
  process.exit(defauts.length || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
