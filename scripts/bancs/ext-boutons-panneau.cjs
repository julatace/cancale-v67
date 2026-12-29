// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES BOUTONS DU PANNEAU RÉPONDENT » (29 déc., lot v18-boutons)
//
//  Julien, 29 déc. 17:20-17:25 (extension 5.818.2) : « Presque aucun bouton ne marche », puis « l'extension ne marche pas quand
//  j'appuie sur n'importe quel bouton ». Ses photos : les cases des Annonces ne se cochent pas, la liste « Tâches · 2/5 » est
//  dessinée PAR-DESSUS l'en-tête du tableau, la croix du panneau ne ferme pas, l'écran « VRM · en cours sur Vinted » couvre la
//  page, le pseudo (choix du compte) répond très tard, « Mon message » ne bascule pas.
//
//  `extension-chaque-clic.cjs` touche le panneau avec les SIX fichiers que monte `_pont-panneau.cjs` : il ne voit ni le bloc
//  « Tâches » (vrm-taches.js), ni l'écran « action en cours » (vrm-action.js), ni les fichiers du panneau à la demande
//  (FICHIERS_PANNEAU : Gestion, Mon compte, E-mails…) — tout ce qui se pose PAR-DESSUS ou DANS le panneau sur le vrai vinted.fr.
//  Ici : le VRAI panneau relié au VRAI fond (`_pont-panneau.cjs`), PLUS tous ces fichiers, dans l'ordre où l'extension les pose
//  (manifeste, puis le panneau à la demande). États :
//    · `repos`        : aucune action en cours ;
//    · `serie`        : une série « Republier » de 5 annonces (2 faites, la 3e en cours : `vrmAtelierRepub`), l'écran
//                       « action en cours » vivant (`vrmActionEnCours`, enCours:true) ;
//    · `serie-entre`  : la même série ENTRE deux annonces (actif:true, enCours:false — le délai au hasard) ;
//    · `serie-app`    : la série lancée hors de l'atelier (l'app, un créneau), entre deux annonces : le panneau montre SON suivi.
//  Pour chaque page du panneau et le menu du compte, chaque contrôle visible (bouton, lien, case, interrupteur, résumé) :
//    C1 CIBLE : `elementFromPoint` (à travers les ombres) au centre appartient au contrôle (sinon : QUI le couvre) ;
//    C2 EFFET : la vraie souris (déplacer, appuyer, relâcher) au centre ; quelque chose d'observable change (le dessin d'une des
//       ombres de VRM, un message au fond qui n'est pas une lecture, le stockage, l'adresse, un onglet ouvert, le focus) ;
//    C3 ERREUR : aucune erreur de page ou de console pendant le clic.
//  Et S1 : en série, l'en-tête du suivi dit « en cours » tant que la série n'est pas finie (jamais « Republication terminée »
//  à 2/5) ; S2 : la croix du panneau le ferme ; S3 : le logo le rouvre avec son contenu.
//  Le banc RAPPORTE tout (JSON + captures sous captures/ext-boutons-panneau/) ; il rougit sur une cible couverte, un contrôle
//  sans effet (hors contrôles grisés), une erreur, S1, S2, S3.
//  Usage : node scripts/bancs/ext-boutons-panneau.cjs [--etats=repos,serie,serie-entre] [--pages=annonces,favoris] [--max=30] [--json=f]
//  `BANC_ORDRE=reaccroche` : l'hôte de l'écran d'action retiré par la page puis raccroché (il passe après le panneau) — mesuré sur
//     la VRAIE extension 5.818.2 chargée dans Chromium : son voile couvre alors tout le panneau (chaque clic tombe sur `.voile`).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : un autre paquet (§6.1 ; par exemple le zip public décompressé).
//  Tout est inventé (le dépôt est public) ; rien ne sort (garde réseau, routes servies par le banc).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const EXT = P.EXT;
const lireExt = (f) => (fs.existsSync(path.join(EXT, f)) ? fs.readFileSync(path.join(EXT, f), 'utf8') : '');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const ETATS = (arg('etats') || 'repos,serie,serie-entre,serie-app').split(',').filter(Boolean);
const PAGES = (arg('pages') || 'accueil,annonces,ventes,messages,favoris,automatisations,statistiques,parametres,compte').split(',').filter(Boolean);
const MAX = Number(arg('max') || 30);
const SANS_BALAYAGE = !!arg('sans-balayage');
const SORTIE = path.join(__dirname, 'captures', 'ext-boutons-panneau');
fs.mkdirSync(SORTIE, { recursive: true });
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + String(det).slice(0, 900) : ''}`); } };
const rapport = { ext: EXT, version: (JSON.parse(lireExt('manifest.json')) || {}).version, etats: {} };

// Les fichiers que l'extension pose APRÈS vrm-badge.js sur vinted.fr (manifeste), puis le panneau à la demande (<fichiers-panneau>).
const FOND = lireExt('background.js');
const FP = (() => { const m = /const FICHIERS_PANNEAU = (\[[^\]]*\])/.exec(FOND); return m ? JSON.parse(m[1]) : []; })();
const APRES = ['vrm-taches.js', 'vrm-offre-site.js', 'vrm-offres.js', 'vrm-action.js', 'vrm-panneau-charge.js'].concat(FP.filter((f) => f !== 'vrm-depot.js'));

const LECTURE = /^(etat|etatSite|etatCarte|listes|listesPanneau|lire|charger|apercu|santePanneau|santeCarte|fournisseursConnexion|vrmEtat|presence|ping|canal|journal|compteur|stats|chargerPanneau)/i;
const estLecture = (m) => { const a = m && m.action; return !a || LECTURE.test(String(a)) || /^(lire|charger|etat|liste|apercu|compter|voir)[A-Z_]/.test(String(a)) || /(Lire|Etat|Liste|Apercu|Lu|Vue)$/.test(String(a)) || (m.quoi != null && /^(etat|lire|liste|vue|apercu|journal|lu)\b/i.test(String(m.quoi))); };

// Dans la page : lister, viser, juger.
const DANS_PAGE = () => {
  const hotes = () => ['vrm-badge', 'vrm-taches', 'vrm-action'].map((id) => document.getElementById(id)).concat(Array.from(document.querySelectorAll('vrm-robot, vrm-retour'))).filter(Boolean);
  const R = () => { const h = document.getElementById('vrm-badge'); return h && h.shadowRoot; };
  const vis = (el) => { if (!el || !el.getClientRects().length) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; for (let p = el; p; p = p.parentElement) { if (p.hasAttribute && (p.hasAttribute('inert') || p.getAttribute('aria-hidden') === 'true')) return false; if (p.tagName === 'DETAILS' && !p.open && el !== p && !(el.tagName === 'SUMMARY' && el.parentElement === p)) return false; } return true; };
  const SEL = 'button, a[href], summary, [role=button], [role=tab], [role=switch], [role=checkbox], [role=menuitem], input[type=checkbox], input[type=radio]';
  const sigDe = (el) => { const at = Array.from(el.attributes).filter((a) => /^data-/.test(a.name) || ['type', 'name', 'role', 'aria-label'].includes(a.name)).map((a) => a.name + '=' + String(a.value).slice(0, 40).replace(/\d{6,}/g, '~')).sort().join(','); return el.tagName.toLowerCase() + '|' + at + '|' + (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 32); };
  const desc = (e) => { if (!e) return 'rien'; const s = e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : ''); const d = Array.from(e.attributes || []).filter((a) => /^data-/.test(a.name)).slice(0, 2).map((a) => `[${a.name}${a.value ? '="' + a.value.slice(0, 20) + '"' : ''}]`).join(''); return s + d; };
  const profond = (x, y) => { let e = document.elementFromPoint(x, y), hote = null; while (e && e.shadowRoot) { hote = e; const i = e.shadowRoot.elementFromPoint(x, y); if (!i || i === e) break; e = i; } return { e, hote }; };
  const tous = () => { const r = R(); if (!r) return []; const vus = {}, out = []; for (const el of r.querySelectorAll(SEL)) { if (el.classList.contains('btn') && !el.closest('.carte')) continue; if (!vis(el) && !(el.tagName === 'INPUT' && el.parentElement && vis(el.parentElement))) continue; const s0 = sigDe(el); vus[s0] = (vus[s0] || 0) + 1; el.__sigB = s0 + (vus[s0] > 1 ? '#' + vus[s0] : ''); out.push(el); } return out; };
  // La barre latérale (la même sur chaque page) n'est touchée que sur l'Accueil : ailleurs, la place va aux contrôles DE la page.
  const lister = (tout) => tous().filter((el) => tout || !el.closest('.side6, nav, [data-side]')).map((el) => ({ s: el.__sigB, off: !!(el.disabled || el.getAttribute('aria-disabled') === 'true'), texte: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || (el.tagName === 'INPUT' ? el.type + (el.name ? ':' + el.name : '') : '')).replace(/\s+/g, ' ').trim().slice(0, 50), tag: el.tagName }));
  const trouver = (s) => tous().find((el) => el.__sigB === s) || null;
  const point = (s) => {
    const el = trouver(s); if (!el) return { absent: true };
    const r = R();
    const lab = (el.tagName === 'INPUT' && (el.closest('label') || (el.id && r.querySelector('label[for="' + el.id + '"]')))) || null;
    let cible = lab || el;
    try { cible.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (_) {}
    let b = cible.getBoundingClientRect();
    if (el.tagName === 'INPUT' && b.width * b.height < 4) { cible = el.parentElement; b = cible.getBoundingClientRect(); }
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    if (!(b.width > 0 && b.height > 0)) return { absent: true };
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return { x, y, horsEcran: true };
    const { e, hote } = profond(x, y);
    const a = e && (e === el || el.contains(e) || e.contains(el) || cible.contains(e) || (el.tagName === 'INPUT' && el.parentElement && el.parentElement.contains(e)));
    return { x, y, couvert: a ? null : { hote: hote ? desc(hote) : 'document', el: desc(e), pe: e ? getComputedStyle(e).pointerEvents : '', op: e ? getComputedStyle(e).opacity : '' } };
  };
  const etat = () => { let h = ''; for (const ho of hotes()) { const r = ho.shadowRoot; h += '#' + ho.id + ':' + ho.getAttribute('style') + '|'; if (!r) continue; const marche = (n) => { for (const el of n.children) { if (el.tagName === 'STYLE') continue; h += '<' + el.tagName; for (const a of el.attributes) if (a.name !== 'style') h += ' ' + a.name + '=' + a.value; if ('value' in el && el.tagName !== 'BUTTON' && el.tagName !== 'LI') h += ' v=' + el.value; if (el.checked) h += ' ✓'; if (el.open) h += ' ouvert'; h += '>'; for (const c of el.childNodes) if (c.nodeType === 3) h += c.nodeValue.trim(); marche(el); } }; marche(r); }
    const f = R() && R().activeElement; h += '|focus=' + (f ? desc(f) : '');
    return h.replace(/il y a [^<]{1,24}|à l'instant|\d{1,2}:\d{2}(:\d{2})?|\d+ ?(s|min|h)\b/g, '~').replace(/data-(lu|at|t|vu|depuis|fav-dans|os-t)=\d+/g, '').replace(/--place: ?\d+px;?/g, ''); };
  const ouverte = () => { const r = R(); const c = r && r.querySelector('.carte'); return !!(c && c.classList.contains('on')); };
  const page = () => { const r = R(); const v = r && r.querySelector('[data-vx]'); return v ? v.getAttribute('data-page') : null; };
  // Les couches posées par-dessus le panneau : chaque hôte, sa boîte, et ses grands éléments qui prennent les clics.
  const couches = () => hotes().map((h) => { const b = h.getBoundingClientRect(); const cs = getComputedStyle(h); const grands = h.shadowRoot ? Array.from(h.shadowRoot.querySelectorAll('*')).filter((x) => { const q = x.getBoundingClientRect(); const c = getComputedStyle(x); return q.width * q.height > 20000 && c.pointerEvents !== 'none' && c.display !== 'none' && c.visibility !== 'hidden'; }).slice(0, 3).map((x) => { const q = x.getBoundingClientRect(); return desc(x) + ` ${Math.round(q.left)},${Math.round(q.top)} ${Math.round(q.width)}×${Math.round(q.height)} op=${getComputedStyle(x).opacity}`; }) : null; return { id: h.id || h.tagName, display: cs.display, z: cs.zIndex, pe: cs.pointerEvents, boite: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)], ordre: Array.from(document.documentElement.children).indexOf(h), grands }; });
  const enTete = () => { const r = R(); const s = r && r.querySelector('[data-modif6]'); return s ? { etat: s.getAttribute('data-modif6-etat'), titre: (s.querySelector('h3') || {}).textContent || '' } : null; };
  window.__bb = { lister, point, etat, ouverte, page, couches, enTete, profond: (x, y) => { const { e, hote } = profond(x, y); return { el: desc(e), hote: hote ? desc(hote) : 'document' }; } };
};

async function calme(pg, max = 2500) { let avant = null; const t0 = Date.now(); for (;;) { const e = await pg.evaluate(() => window.__bb.etat()).catch(() => ''); if (e === avant || Date.now() - t0 > max) return e; avant = e; await pg.waitForTimeout(180); } }

function storeEtat(nom, T0) {
  const base = { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } };
  if (nom === 'repos') return base;
  const ids = ['111000', '111001', '111002', '111004', '111008'];
  const paires = { 111000: { etape: 'fait', at: T0 - 20 * P.MIN }, 111001: { etape: 'fait', at: T0 - 8 * P.MIN }, 111002: { etape: 'cours', at: T0 - P.MIN } };
  const atelier = { v: 1, uid: P.UID, ids, paires, etat: 'cours', i: 2, lanceLe: T0 - 30 * P.MIN, prochain: 0 };
  const entre = nom === 'serie-entre';
  const action = { v: 1, uid: P.UID, sorte: 'republier', actif: true, enCours: !entre, fait: 2, total: 5, nFini: 2, maj: T0, debut: T0 - 30 * P.MIN,
    item: { id: '111002', titre: 'New Balance 550 crème 41', num: '122' }, attente: entre ? 'delai' : '', prochain: entre ? T0 + 6 * P.MIN : null,
    modif: { debut: T0 - 30 * P.MIN, estimeMs: 90000 }, bilan: [{ id: '111000', sorte: 'republier', ok: true, at: T0 - 20 * P.MIN }, { id: '111001', sorte: 'republier', ok: true, at: T0 - 8 * P.MIN }], etape: 'brouillon' };
  // `serie-app` : la même série lancée HORS de l'atelier de ce panneau (l'app, un créneau programmé) — aucune `vrmAtelierRepub` :
  //    le panneau montre alors SON suivi (`suiviModif6Html`) ; on la prend ENTRE deux annonces (enCours:false), comme au délai.
  // `serie-form` : la même, par le FORMULAIRE de Vinted (la réserve `vrmRepubChemin`, `formulaire:true`) : l'écran plein reste voulu.
  if (nom === 'serie-form') return Object.assign(base, { vrmActionEnCours: Object.assign({}, action, { enCours: false, attente: 'publication', prochain: T0 + 6 * P.MIN, formulaire: true }) });
  if (nom === 'serie-app') return Object.assign(base, { vrmActionEnCours: Object.assign({}, action, { enCours: false, attente: 'publication', prochain: T0 + 6 * P.MIN }) });
  return Object.assign(base, { vrmAtelierRepub: atelier, vrmActionEnCours: action });
}

const re0 = () => (process.env.BANC_ORDRE === 'reaccroche' ? 1500 : 50);
async function ouvrirMonde(nav, nomEtat) {
  const m = await P.monde({ store: storeEtat(nomEtat, Date.now()) });
  const t = await P.ouvrir(nav, m, { largeur: 1512, hauteur: 900, robot: true });
  // Les fichiers posés après vrm-badge.js (manifeste), puis le panneau à la demande : dans la même page, le même `chrome`.
  await t.pg.evaluate((fichiers) => { for (const js of fichiers) { if (!js) continue; const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); } }, APRES.map(lireExt));
  await t.pg.waitForTimeout(600);
  // L'ordre des hôtes de la VRAIE page : vrm-action.js est dans un groupe du manifeste AVANT vrm-badge.js (même z-index : le
  //    dernier posé gagne). `BANC_ORDRE=reaccroche` rejoue ce qui arrive quand la page retire l'hôte de l'écran d'action et qu'il
  //    se raccroche (`accrocher`, vrm-action.js) : il revient APRÈS le panneau.
  await t.pg.evaluate((re) => { const a = document.getElementById('vrm-action'), b = document.getElementById('vrm-badge'); if (a && b) { if (re) { a.remove(); } else b.before(a); } }, process.env.BANC_ORDRE === 'reaccroche');
  await t.pg.waitForTimeout(re0());
  await t.pg.evaluate(DANS_PAGE);
  t.m = m;
  return t;
}

async function aller(t, page) {
  await t.pg.evaluate((p) => {
    const r = document.getElementById('vrm-badge').shadowRoot;
    if (p === 'compte') { const b = Array.from(r.querySelectorAll('[data-compte-menu], [data-comptes], [data-vx-compte], [data-choix-compte], [aria-haspopup]')).find((x) => x.getClientRects().length && /shop_sophie|compte/i.test(x.textContent + (x.getAttribute('aria-label') || ''))); if (b) b.click(); return; }
    if (p === 'favoris' && !r.querySelector('.om17')) { const m = r.querySelector('.side6 [data-onglet-b="messages"]'); if (m) m.click(); }
    let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); let plus = null;
    if (!b) { plus = r.querySelector('[data-vx-plus]'); if (plus) plus.click(); b = r.querySelector(`[data-onglet-b="${p}"]`); }
    if (b) b.click(); else if (plus) plus.click();
  }, page);
  await calme(t.pg);
}

async function preparer(nav, nomEtat, page) {
  const t = await ouvrirMonde(nav, nomEtat);
  await t.montrer();
  await calme(t.pg);
  if (page !== 'accueil') await aller(t, page);
  await t.pg.mouse.move(2, 2);
  await calme(t.pg);
  return t;
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage'] });
  console.log(`Paquet : ${EXT} (${rapport.version}) · fichiers ajoutés : ${APRES.filter((f) => lireExt(f)).join(', ')}`);
  for (const nomEtat of ETATS) {
    const RE = rapport.etats[nomEtat] = { pages: {}, morts: [], couverts: [], erreurs: [] };
    console.log(`\n═══ état « ${nomEtat} »`);
    // Les couches, S1, S2, S3
    {
      const t = await preparer(nav, nomEtat, 'annonces');
      try {
        RE.couches = await t.pg.evaluate(() => window.__bb.couches());
        RE.points = await t.pg.evaluate(() => [[756, 120], [756, 300], [756, 450], [300, 200], [1200, 700], [1350, 820]].map(([x, y]) => Object.assign({ x, y }, window.__bb.profond(x, y))));
        await t.pg.screenshot({ path: path.join(SORTIE, `${nomEtat}-annonces.png`) });
        console.log('  couches : ' + JSON.stringify(RE.couches));
        console.log('  qui prend le point : ' + JSON.stringify(RE.points));
        // S0 : le panneau ouvert prend TOUS les points (rien de VRM ni de la page ne se pose dessus).
        dit(RE.points.every((p) => /^div#vrm-badge/.test(p.hote)), `S0 [${nomEtat}] le panneau ouvert prend chaque point (aucune couche par-dessus)`, JSON.stringify(RE.points.filter((p) => !/^div#vrm-badge/.test(p.hote))));
        if (nomEtat.startsWith('serie')) { const h = await t.pg.evaluate(() => window.__bb.enTete()); RE.enTete = h; dit(nomEtat === 'serie-app' ? !!h && h.etat === 'cours' : !h || h.etat === 'cours', `S1 [${nomEtat}] série 2/5 pas finie : le suivi est montré et dit « en cours » (jamais « terminée »)`, JSON.stringify(h) + ' (null = suivi absent du panneau)'); }
        const croix = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll('.carte button, .carte [role=button]')).find((x) => x.getClientRects().length && (x.hasAttribute('data-fermer-carte') || /^(fermer|close)$/i.test((x.getAttribute('aria-label') || x.getAttribute('title') || '').trim()))); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2, s: b.outerHTML.slice(0, 160) }; });
        if (croix) {
          RE.croix = Object.assign({}, croix, { point: await t.pg.evaluate(({ x, y }) => window.__bb.profond(x, y), croix) });
          await t.pg.mouse.click(croix.x, croix.y); await t.pg.waitForTimeout(800);
          const fermee = !(await t.pg.evaluate(() => window.__bb.ouverte()));
          dit(fermee, `S2 [${nomEtat}] la croix du panneau le ferme`, JSON.stringify(RE.croix));
          await t.pg.screenshot({ path: path.join(SORTIE, `${nomEtat}-apres-croix.png`) });
          await t.montrer(); await calme(t.pg);
          const re = await t.pg.evaluate(() => ({ on: window.__bb.ouverte(), page: window.__bb.page(), n: window.__bb.lister().length }));
          dit(re.on && re.n > 5, `S3 [${nomEtat}] le logo rouvre le panneau avec son contenu`, JSON.stringify(re));
          await t.pg.screenshot({ path: path.join(SORTIE, `${nomEtat}-rouvert.png`) });
        } else dit(false, `S2 [${nomEtat}] croix du panneau introuvable`);
        RE.erreurs.push(...t.erreurs);
      } finally { await t.fermer(); }
    }
    if (SANS_BALAYAGE) continue;
    for (const page of PAGES) {
      let tt = await preparer(nav, nomEtat, page);
      const RP = RE.pages[page] = { controles: [] };
      try {
        const p0 = await tt.pg.evaluate(() => window.__bb.page());
        let base0 = await calme(tt.pg, 1500);
        await tt.pg.screenshot({ path: path.join(SORTIE, `${nomEtat}-${page}.png`) });
        const liste = (await tt.pg.evaluate((tout) => window.__bb.lister(tout), page === 'accueil')).slice(0, MAX);
        console.log(`\n  ── ${page} (page du panneau : ${p0}) · ${liste.length} contrôles`);
        for (const c of liste) {
          // Chaque contrôle part de l'écran de DÉPART de la page : sinon un volet resté ouvert (la recherche, un menu) couvre les suivants.
          if ((await calme(tt.pg, 1200)) !== base0) { await tt.pg.keyboard.press('Escape').catch(() => {}); await tt.pg.waitForTimeout(250); }
          if (!(await tt.pg.evaluate(() => window.__bb.ouverte()).catch(() => false)) || (await tt.pg.evaluate(() => window.__bb.page()).catch(() => '?')) !== p0 || (await calme(tt.pg, 1200)) !== base0) { await tt.fermer(); tt = await preparer(nav, nomEtat, page); base0 = await calme(tt.pg, 1500); }
          const pt = await tt.pg.evaluate((s) => window.__bb.point(s), c.s);
          const r = { s: c.s, texte: c.texte, off: c.off };
          if (pt.absent || pt.horsEcran) { r.vu = pt.absent ? 'absent' : 'hors écran'; RP.controles.push(r); continue; }
          r.couvert = pt.couvert;
          const e0 = await calme(tt.pg, 1200), n0 = tt.messages.length, er0 = tt.erreurs.length, st0 = JSON.stringify(tt.m.f.store), url0 = tt.pg.url(), ouv0 = await tt.pg.evaluate(() => window.__ouverts.length);
          const t0 = Date.now();
          await tt.pg.mouse.move(pt.x, pt.y, { steps: 2 }); await tt.pg.mouse.down(); await tt.pg.waitForTimeout(50); await tt.pg.mouse.up();
          let premier = null;   // le temps du premier signe (« le pseudo répond très tard »)
          for (let i = 0; i < 25; i++) { await tt.pg.waitForTimeout(100); const e = await tt.pg.evaluate(() => window.__bb.etat()).catch(() => e0); if (e !== e0 || tt.messages.slice(n0).some((x) => !estLecture(x.msg))) { premier = Date.now() - t0; break; } }
          await tt.pg.mouse.move(2, 2);
          const e1 = await calme(tt.pg, 1500);
          const msgs = tt.messages.slice(n0);
          const ecr = msgs.filter((x) => !estLecture(x.msg)).map((x) => x.msg.action + (x.msg.quoi ? ':' + x.msg.quoi : ''));
          Object.assign(r, { ms: premier, ecran: e1 !== e0, ecritures: ecr, stockage: JSON.stringify(tt.m.f.store) !== st0, adresse: tt.pg.url() !== url0, ouvert: (await tt.pg.evaluate(() => window.__ouverts.length).catch(() => ouv0)) > ouv0, erreurs: tt.erreurs.slice(er0), muets: msgs.filter((x) => x.muet).map((x) => x.msg.action) });
          r.effet = r.ecran || r.ecritures.length > 0 || r.stockage || r.adresse || r.ouvert;
          RP.controles.push(r);
          // Le voile d'un menu ou d'une feuille DU panneau (ex. le menu du compte, `[data-comptes-voile]`) couvre le reste exprès :
          //    le toucher le ferme. Seule une couche AUTRE que le panneau, ou un élément du panneau qui n'est pas un voile, rougit.
          const voileDuPanneau = r.couvert && /^div#vrm-badge/.test(r.couvert.hote) && /voile/.test(r.couvert.el);
          if (r.couvert && !voileDuPanneau) RE.couverts.push({ page, texte: c.texte, s: c.s, par: r.couvert, effet: r.effet });
          if (!r.effet && !c.off) RE.morts.push({ page, texte: c.texte, s: c.s, couvert: r.couvert });
          if (r.erreurs.length) RE.erreurs.push(...r.erreurs.map((x) => page + ' · ' + c.texte + ' : ' + x));
          console.log(`    ${r.couvert ? '🟥 COUVERT' : r.effet ? '🟩' : c.off ? '⬜ grisé' : '🟧 SANS EFFET'} ${page} · « ${c.texte || c.s.slice(0, 60)} »${r.couvert ? ' par ' + JSON.stringify(r.couvert) : ''}${r.ms != null ? ' · ' + r.ms + ' ms' : ''}${r.ecritures.length ? ' · ' + r.ecritures.join(',') : ''}${r.muets.length ? ' · muet ' + r.muets.join(',') : ''}${r.erreurs.length ? ' · ERREUR ' + r.erreurs[0].slice(0, 200) : ''}`);
        }
      } catch (e) { console.log('  (page tombée : ' + String(e && e.message).slice(0, 200) + ')'); }
      finally { await tt.fermer().catch(() => {}); }
    }
    console.log(`\n  ⇒ [${nomEtat}] couverts : ${RE.couverts.length} · sans effet : ${RE.morts.length} · erreurs : ${RE.erreurs.length}`);
    dit(!RE.couverts.length, `C1 [${nomEtat}] aucun contrôle couvert`, JSON.stringify(RE.couverts.slice(0, 8)));
    dit(!RE.morts.length, `C2 [${nomEtat}] chaque contrôle a un effet`, JSON.stringify(RE.morts.map((x) => x.page + ':' + x.texte).slice(0, 40)));
    dit(!RE.erreurs.length, `C3 [${nomEtat}] aucune erreur`, JSON.stringify(Array.from(new Set(RE.erreurs)).slice(0, 6)));
  }
  await nav.close();
  const j = arg('json') || path.join(SORTIE, 'rapport.json');
  fs.writeFileSync(j, JSON.stringify(rapport, null, 1));
  console.log(`\n${ok} ✅ · ${ko} ❌ · rapport : ${j}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
