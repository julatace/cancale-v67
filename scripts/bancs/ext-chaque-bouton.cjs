// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE BOUTON FAIT SON ACTION » (30 déc., avant le lancement de l'extension)
//
//  Julien, 30 déc. : « chaque bouton doit marcher, chaque bouton doit vraiment faire fonctionner son action ».
//  Le VRAI panneau (vrm-ui.js, vrm-badge.js…) relié au VRAI fond (background.js en vm, `_pont-panneau.cjs` : fausse base,
//  faux Vinted, faux vrm.center — rien ne sort). Pour CHAQUE écran de la barre de gauche (et chaque écran qu'un toucher
//  y ouvre), le banc recense chaque élément qui se touche (button, [role=button|switch|tab|checkbox|menuitem], a[href],
//  summary, case et bouton radio) et le touche avec un VRAI pointeur (souris de Playwright au centre de l'élément), après
//  avoir vérifié par `elementFromPoint` que rien ne le recouvre. Puis il exige un effet observable :
//    · un message au fond (`chrome.runtime.sendMessage`) — noté avec son action ;
//    · un changement d'écran, une feuille ouverte ou fermée, un état qui change (l'arbre du panneau change) ;
//    · une écriture dans le stockage de l'extension ;
//    · une adresse ouverte (onglet, fenêtre) ou la page qui navigue.
//  Ce que le toucher fait apparaître (feuille, menu, confirmation) est touché à son tour (deux niveaux).
//  ⚠️ Aucun geste destructif n'est exécuté, même chez le faux Vinted : les actions de `DESTRUCTIF` sont arrêtées au pont
//     (`t.forcer`) et seulement NOTÉES — le message parti est l'effet ; une confirmation montrée l'est aussi.
//  Verdicts : MORT (aucun effet), COUVERT (un autre élément reçoit le pointeur à son centre), MUET (le fond n'a pas
//  répondu), LEVÉ (le fond ou la page a levé). Le banc ne meurt pas, il rapporte (§6.4) : le relevé est écrit en JSON.
//  Le panneau est chargé EN ENTIER (Statistiques, Comptabilité, Stock, Mon compte… compris) ; « --complet » au téléphone = le panneau complet
//  (sans lui, celui que l'iPhone montre).
//  « --donnees » : les ventes, achats, statistiques et la comptabilité inventées d'`ext-tour-complet` (sans elles, Gestion n'a presque rien à toucher).
//  Usage : node scripts/bancs/ext-chaque-bouton.cjs [--complet] [--donnees] [--ecrans=accueil,annonces] [--taille=1512|390] [--profondeur=2]
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la preuve sur le code d'avant (§6.1). `BANC_SUIVI=1` : chaque toucher.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-chaque-bouton') : path.join(__dirname, 'captures', 'ext-chaque-bouton');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SEULS = (arg('ecrans') || '').split(',').filter(Boolean), TAILLE = Number(arg('taille') || 1512), PROFONDEUR = Number(arg('profondeur') || 2);
const MOBILE = TAILLE < 600;

// Les gestes qui agiraient chez Vinted, Leboncoin ou Vestiaire (ou qui fermeraient la session) : arrêtés au pont, notés.
const DESTRUCTIF = ['republier', 'republierLbcCarte', 'remettreLbcCarte', 'masquerCarte', 'modifierCarte', 'prixCarte', 'baisse', 'offreCarte', 'offreAcheteurCarte',
  'lbcOffreCarte', 'vcOffreCarte', 'repondreCarte', 'repondreAcheteurs', 'relancesEnvoyer', 'favorisLot', 'atelierLancer', 'atelierProgrammer', 'atelierReprendre', 'depotLancer',
  'depotPublierUn', 'publierAussiLancer', 'pretPublier', 'iaEnvoyerPrepare', 'bravoRepondre', 'ecrireInteressesLbc', 'seDeconnecter', 'bordereauxCommander', 'publierCarte',
  'publierFicheCarte', 'exclureMembre', 'toutArreter', 'pauseTout', 'secuArret', 'vacancesCarte', 'vacancesVrm', 'iaJournalEffacer', 'apprisOublier', 'authLogin', 'authCodeDemande',
  'reparer', 'telecharger', 'bordereauxUnPdf', 'exportAnnonces', 'lierAvecVRM', 'oauthDepart', 'voirComme', 'repubReprendre', 'repubLaisser', 'annulerGeste', 'arreter'];
const ARRET = { ok: false, code: 'banc', raison: 'geste arrêté par le banc (rien n’est exécuté)' };

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 4000) : ''}`); } };

// ── Dans la page : recenser, situer, photographier l'état.
const DANS_PAGE = () => {
  const racine = () => { const h = document.getElementById('vrm-badge'); return h && h.shadowRoot; };
  // Un élément d'un <details> FERMÉ n'est pas à l'écran (Chrome lui garde une boîte : content-visibility), sauf son <summary>.
  const fermePar = (el) => { const d = el.parentElement && el.parentElement.closest('details:not([open])'); return !!d && !(el.tagName === 'SUMMARY' && el.parentElement === d) && !(d.querySelector(':scope > summary') && d.querySelector(':scope > summary').contains(el)); };
  const vis = (el) => { if (!el || !el.getClientRects().length || fermePar(el)) return false; for (let p = el; p && p.nodeType === 1; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; if (p.hasAttribute('inert')) return false; } return true; };
  const SEL = 'button, a[href], summary, [role=button], [role=switch], [role=tab], [role=checkbox], [role=menuitem], [role=option], input[type=checkbox], input[type=radio]';
  const sig0 = (el) => {
    const at = Array.from(el.attributes).filter((a) => /^data-/.test(a.name) || ['type', 'name', 'role', 'aria-label', 'href'].includes(a.name)).map((a) => a.name + '=' + String(a.value).slice(0, 48).replace(/\d{10,}/g, '~')).sort().join(',');
    const txt = (el.innerText || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 32).replace(/\d+/g, '#');
    return el.tagName.toLowerCase() + '|' + at + '|' + txt;
  };
  const tous = () => {
    const r = racine(); if (!r) return [];
    const vus = {}, out = [];
    // Une feuille MODALE ouverte (aria-modal) : seul ce qu'elle porte se touche ; ce qui est dessous est voilé, c'est voulu.
    const modales = Array.from(r.querySelectorAll('[aria-modal="true"]')).filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden');
    const dans = modales.length ? modales[modales.length - 1] : r;
    for (const el of dans.querySelectorAll(SEL)) {
      if (el.classList.contains('btn') && !el.closest('.carte')) continue;   // le rond VRM lui-même
      if (!vis(el)) continue;
      // Un bouton DANS un autre (rangée touchable qui porte un bouton) : chacun est recensé.
      const s0 = sig0(el); vus[s0] = (vus[s0] || 0) + 1;
      el.__sig = s0 + (vus[s0] > 1 ? '#' + vus[s0] : '');
      out.push(el);
    }
    return out;
  };
  const lister = () => tous().map((el) => {
    const b = el.getBoundingClientRect();
    const courant = ['aria-pressed', 'aria-selected', 'aria-checked'].some((a) => el.getAttribute(a) === 'true' && !/switch|checkbox/.test(el.getAttribute('role') || '')) || el.hasAttribute('aria-current') || el.hasAttribute('data-actif') || (el.tagName === 'INPUT' && el.type === 'radio' && el.checked);
    return { s: el.__sig, tag: el.tagName, courant, nav: !!el.closest('.side6'), off: !!(el.disabled || el.getAttribute('aria-disabled') === 'true'), w: Math.round(b.width), h: Math.round(b.height), texte: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 48), onglet: el.getAttribute('data-onglet-b') || '' };
  });
  const trouver = (s) => tous().find((el) => el.__sig === s) || null;
  // Le point où le VRAI pointeur touchera : le centre, une fois l'élément amené à l'écran ; et qui le reçoit.
  const viser = (s) => {
    const el = trouver(s); if (!el) return { absent: true };
    try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (_) {}
    const r = racine(), lab = el.tagName === 'INPUT' ? (el.closest('label') || (el.id && r.querySelector('label[for="' + el.id + '"]'))) : null;
    const b = (lab || el).getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    if (!(b.width > 0 && b.height > 0)) return { absent: true };
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return { x, y, couvert: 'hors écran' };
    const top = r.elementFromPoint(x, y);
    const sien = top && (top === el || el.contains(top) || (lab && (lab === top || lab.contains(top))) || (el.tagName === 'INPUT' && el.parentElement && el.parentElement.contains(top)));
    return { x, y, couvert: sien ? null : top ? top.tagName.toLowerCase() + '.' + String(top.className || '').slice(0, 40) + (top.getAttribute && top.getAttribute('data-vx') !== null ? '[data-vx]' : '') : 'rien' };
  };
  const etat = () => {
    const r = racine(); if (!r) return '';
    let h = '';
    const marche = (n) => {
      for (const el of n.children) {
        if (el.tagName === 'STYLE' || el.tagName === 'SVG' || el.tagName === 'svg') continue;
        if (!el.getClientRects().length && el.tagName !== 'DETAILS') { h += '<' + el.tagName + ' caché>'; continue; }
        h += '<' + el.tagName; for (const a of el.attributes) if (a.name !== 'style') h += ' ' + a.name + '=' + a.value;
        if ('value' in el && el.tagName !== 'BUTTON' && el.tagName !== 'LI') h += ' v=' + el.value; if (el.checked) h += ' ✓'; if (el.open) h += ' ouvert'; if (el.validity && el.validity.customError) h += ' dit:' + el.validationMessage;   // un champ qui DIT pourquoi (bulle du navigateur) est un effet
        h += '>';
        for (const c of el.childNodes) if (c.nodeType === 3) h += c.nodeValue.trim();
        marche(el);
      }
    };
    marche(r);
    // Ce qui bouge seul (les heures, « il y a 5 min », un compte à rebours) n'est pas un effet.
    return h.replace(/il y a [^<]{1,24}|à l'instant|dans [^<]{1,16}|\d{1,2}:\d{2}(:\d{2})?|\d+ ?(s|min|h|j)\b|data-(lu|at|t|depuis|maj|garde-at)=\d+/g, '~');
  };
  const ouverte = () => { const r = racine(); const c = r && r.querySelector('.carte'); return !!(c && c.classList.contains('on')); };
  const page = () => { const r = racine(); const v = r && r.querySelector('[data-vx]'); return v ? v.getAttribute('data-page') : null; };
  // Ce qu'un toucher envoie LUI-MÊME (son gestionnaire, et ce qui en découle avant la prochaine tâche) : noté à part du bruit.
  window.__parClic = []; let clic = false;
  for (const ev of ['click', 'pointerup', 'change']) window.addEventListener(ev, () => { clic = true; setTimeout(() => { clic = false; }, 0); }, true);
  const sm = window.chrome.runtime.sendMessage;
  window.chrome.runtime.sendMessage = function (msg, ...r) { if (clic) window.__parClic.push(String(msg && msg.action)); return sm.call(this, msg, ...r); };
  window.__banc = { parClic: () => window.__parClic.length, lister, viser, etat, ouverte, page, cocher: (s) => { const el = trouver(s); return el ? { checked: !!el.checked, pressed: el.getAttribute('aria-pressed'), aria: el.getAttribute('aria-checked') } : null; } };
};

async function calme(pg, max = 3500) {
  let avant = null; const t0 = Date.now();
  for (;;) {
    const e = await pg.evaluate(() => window.__banc.etat()).catch(() => '');
    if (e === avant || Date.now() - t0 > max) return e;
    avant = e; await pg.waitForTimeout(200);
  }
}

// Un monde neuf : le fond, la page, le panneau ouvert ; `chemin` = les touchers qui mènent à l'écran.
// Le fond (vm) est fait UNE fois : chaque monde neuf repart de SON stockage de départ (une écriture d'un toucher ne fuit pas au suivant).
let FOND = null, STOCK0 = null, LIGNES0 = null, ABO = null;
async function monde(nav, chemin) {
  if (!ABO && process.argv.includes('--donnees')) ABO = await require('./ext-tour-complet.cjs').vrmDe('plein');
  if (!FOND) { FOND = await P.monde({ ...(process.argv.includes('--donnees') ? { lignes: require('./ext-tour-complet.cjs').lignesDe('plein', Date.now()), vrm: async (q) => (q.mode === 'abonnement' ? ABO : FOND ? FOND.sv.vrm(q) : null) } : {}), store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } }); STOCK0 = JSON.stringify(FOND.f.store); LIGNES0 = JSON.stringify(FOND.base.lignes); }
  else { const st = FOND.f.store; for (const k of Object.keys(st)) delete st[k]; Object.assign(st, JSON.parse(STOCK0)); const L = FOND.base.lignes; for (const k of Object.keys(L)) delete L[k]; Object.assign(L, JSON.parse(LIGNES0)); }   // la base aussi (une déclaration annulée ne fuit pas au suivant)
  const m = FOND;
  const t = await P.ouvrir(nav, m, MOBILE ? { largeur: 390, hauteur: 844, mobile: true, orion: !process.argv.includes('--complet'), complet: true } : { largeur: TAILLE, hauteur: 900, complet: true });
  for (const a of DESTRUCTIF) t.forcer[a] = ARRET;
  t.pages = []; t.ctx.on('page', (p) => t.pages.push(p.url()));
  await t.pg.evaluate(DANS_PAGE);
  await t.montrer();
  await calme(t.pg);
  for (const s of chemin) {
    const v = await t.pg.evaluate((x) => window.__banc.viser(x), s);
    if (v.absent || v.couvert) { await t.fermer(); return null; }
    await toucher(t, v); await calme(t.pg);
  }
  t.m = m;
  return t;
}
async function toucher(t, v) {
  if (MOBILE) await t.pg.touchscreen.tap(v.x, v.y);
  else { await t.pg.mouse.move(v.x, v.y, { steps: 2 }); await t.pg.mouse.down(); await t.pg.mouse.up(); }
}

// Le BRUIT : ce que le panneau demande tout seul, panneau ouvert, sans qu'on touche rien (relectures, présence).
async function bruit(t) {
  const n = t.messages.length, st = cles(t.m.f.store); await t.pg.waitForTimeout(2500);
  return { actions: new Set(t.messages.slice(n).map((x) => x.msg && x.msg.action)), cles: changees(st, cles(t.m.f.store)) };
}
// Le stockage, clé par clé ; les clés que le panneau réécrit tout seul (bruit) ne sont pas un effet.
const cles = (st) => Object.fromEntries(Object.keys(st).map((k) => [k, JSON.stringify(st[k])]));
const changees = (a, b) => new Set([...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]));

async function parcourir(nav, ecran, releve, ecransVus, fileEcrans) {
  const T = ecran.nom;
  let t = await monde(nav, ecran.chemin);
  if (!t) { releve.perdus.push(`${T} : l’écran ne s’atteint plus`); return; }
  const pageEcran = await t.pg.evaluate(() => window.__banc.page());
  try { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${TAILLE}-${T.replace(/[^a-z0-9]+/gi, '-')}.png`) }); } catch (_) {}
  const br = await bruit(t), BRUIT = new Set(['etat', 'panneauEtat', 'panneauGarde', 'panneauOuvert', 'pauseToutVue', 'carteListes', 'offresCompte', 'comptesAjoutes', 'accueilEtat', 'observation', 'serveur', 'miniEtat', ...br.actions]), BRUIT_CLES = br.cles;
  // Ce que N'IMPORTE QUEL toucher envoie (un toucher sur le titre de la page, qui ne fait rien) : pas un effet.
  const CLIC_BRUIT = new Set();
  { const n = await t.pg.evaluate(() => window.__banc.parClic()); const v = await t.pg.evaluate(() => { const h = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vx-titre]'); if (!h) return null; const b = h.getBoundingClientRect(); return { x: b.left + 4, y: b.top + b.height / 2 }; });
    if (v) { await toucher(t, v); await t.pg.waitForTimeout(400); for (const a of await t.pg.evaluate((n) => window.__parClic.slice(n), n)) CLIC_BRUIT.add(a); } }
  const depart = await t.pg.evaluate(() => window.__banc.lister());
  const dejaVus = new Set(depart.map((c) => c.s));
  const file = depart.filter((c) => !c.nav || ecran.chemin.length === 0).map((c) => ({ c, chemin: [] }));
  let sale = false;
  const neuve = async () => { if (t) await Promise.race([t.fermer(), new Promise((r) => setTimeout(r, 10000))]); t = await monde(nav, ecran.chemin); sale = false; return !!t; };
  while (file.length) {
    const { c, chemin } = file.shift();
    // Un toucher qui ne rend jamais la main (page figée, fond bloqué) : BLOQUÉ, dit, et la suite repart d’un monde neuf.
    const fini = await Promise.race([(async () => {
      const nom = `${T} : ${chemin.concat(c.s).map((s) => s.split('|').slice(0, 3).join('|')).join(' ▸ ')}`;
      releve.total++;
      if (c.off) { releve.grises.push(nom); return 'fini'; }
      if (chemin.length) sale = true;
      // Revenir à l'état de départ de ce contrôle : un monde neuf si le toucher d'avant a changé quoi que ce soit.
      const rejouer = async () => {
        if (sale || !t) { if (!(await neuve())) return null; }
        for (const s of chemin) { const v = await t.pg.evaluate((x) => window.__banc.viser(x), s); if (v.absent || v.couvert) return null; await toucher(t, v); await calme(t.pg); }
        return t.pg.evaluate((x) => window.__banc.viser(x), c.s);
      };
      let v = await rejouer();
      if (!v || v.absent) { sale = true; v = await rejouer(); }
      if (!v || v.absent) { releve.perdus.push(nom); return 'fini'; }
      if (v.couvert) { releve.couverts.push(`${nom} — couvert par ${v.couvert}`); sale = true; return 'fini'; }
      const avant = { e: await calme(t.pg), nMsg: t.messages.length, nErr: t.erreurs.length, st: cles(t.m.f.store), url: t.pg.url(), ouverts: await t.pg.evaluate(() => window.__ouverts.length), pages: t.pages.length, page: await t.pg.evaluate(() => window.__banc.page()), coche: await t.pg.evaluate((x) => window.__banc.cocher(x), c.s), nClic: await t.pg.evaluate(() => window.__banc.parClic()), ctl: new Set((await t.pg.evaluate(() => window.__banc.lister())).map((x) => x.s)) };
      await toucher(t, v);
      await t.pg.waitForTimeout(300);
      const e2 = await calme(t.pg);
      const apres = { nMsg: t.messages.length, st: cles(t.m.f.store), url: t.pg.url(), ouverts: await t.pg.evaluate(() => window.__ouverts.length).catch(() => 0), pages: t.pages.length, page: await t.pg.evaluate(() => window.__banc.page()).catch(() => null), ouverte: await t.pg.evaluate(() => window.__banc.ouverte()).catch(() => false), parClic: await t.pg.evaluate((n) => window.__parClic.slice(n), avant.nClic).catch(() => []) };
      const msgs = t.messages.slice(avant.nMsg), utiles = msgs.filter((x) => !BRUIT.has(x.msg && x.msg.action));
      const effet = { ecran: e2 !== avant.e, message: utiles.length > 0 || apres.parClic.some((a) => !CLIC_BRUIT.has(a)), ecriture: [...changees(avant.st, apres.st)].some((k) => !BRUIT_CLES.has(k)), ouvert: apres.ouverts > avant.ouverts || apres.pages > avant.pages, adresse: apres.url !== avant.url };
      const aEffet = Object.values(effet).some(Boolean);
      if (process.env.BANC_SUIVI) console.log(`     … ${nom} ⇒ ${Object.keys(effet).filter((k) => effet[k]).join('+') || 'RIEN'}${utiles.length ? ' [' + utiles.map((x) => x.msg.action + (x.force ? ' (arrêté)' : '') + (x.muet ? ' MUET' : '')).join(',') + ']' : ''}${apres.parClic.length ? ' {clic: ' + apres.parClic.join(',') + '}' : ''}`);
      releve.gestes.push({ nom, texte: c.texte, effet: Object.keys(effet).filter((k) => effet[k]), msgs: utiles.map((x) => x.msg.action + (x.force ? ' (arrêté)' : '')), parClic: apres.parClic, page: apres.page });
      if (!aEffet && !c.courant) releve.morts.push(`${nom} « ${c.texte} »`);
      for (const x of utiles) { if (x.muet && !x.force) releve.muets.push(`${nom} ⇒ ${JSON.stringify(x.msg).slice(0, 200)}`); if (x.leve) releve.leves.push(`${nom} ⇒ ${x.msg.action} : ${x.leve}`); }
      for (const er of t.erreurs.slice(avant.nErr)) releve.erreurs.push(`${nom} ⇒ ${er}`);
      // Un toucher qui ouvre un AUTRE écran du panneau : cet écran est parcouru à son tour (une fois).
      if (apres.page && apres.page !== avant.page && apres.ouverte && !ecransVus.has(apres.page)) { ecransVus.add(apres.page); fileEcrans.push({ nom: apres.page, chemin: ecran.chemin.concat(chemin, c.s) }); }
      // Ce que ce toucher a fait apparaître sur le MÊME écran (feuille, menu, confirmation) : à toucher aussi.
      if (chemin.length + 1 < PROFONDEUR && effet.ecran && apres.page === pageEcran && apres.ouverte) {
        const neufs = (await t.pg.evaluate(() => window.__banc.lister()).catch(() => [])).filter((x) => !x.nav && !avant.ctl.has(x.s) && !dejaVus.has(x.s));
        for (const x of neufs) { dejaVus.add(x.s); file.push({ c: x, chemin: chemin.concat(c.s) }); }
      }
      if (aEffet || !apres.ouverte) sale = true;
    return 'fini'; })().catch((e) => 'leve:' + (e && e.message)), new Promise((r) => setTimeout(() => r('bloque'), 120000))]);
    if (fini !== 'fini') { releve.bloques.push(`${T} : ${chemin.concat(c.s).join(' ▸ ')} ⇒ ${fini}`); if (t) { const v = t; t = null; v.fermer().catch(() => {}); } sale = true; }
  }
  if (t) await t.fermer();
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const releve = { taille: TAILLE, total: 0, bloques: [], ecrans: [], gestes: [], morts: [], couverts: [], muets: [], leves: [], erreurs: [], perdus: [], grises: [] };
  try {
    // Les écrans : chaque entrée de la barre de gauche (au téléphone : la barre du bas et « Plus »).
    const t0 = await monde(nav, []);
    const barre = (await t0.pg.evaluate(() => window.__banc.lister())).filter((c) => c.nav);
    await t0.fermer();
    const ecransVus = new Set(), fileEcrans = [{ nom: 'accueil', chemin: [] }];
    ecransVus.add('accueil');
    for (const c of barre) { const k = c.onglet || c.texte || c.s; if (ecransVus.has(k)) continue; ecransVus.add(k); fileEcrans.push({ nom: k, chemin: [c.s], barre: true }); }
    // Au téléphone, les écrans rangés sous « Plus » sont des écrans comme les autres (« Plus » n'est qu'une feuille : son parcours ne les ouvrait pas).
    const plus = MOBILE && barre.find((c) => (c.onglet || c.texte) === 'Plus');
    if (plus) { const t1 = await monde(nav, [plus.s]); const l = (await t1.pg.evaluate(() => window.__banc.lister())).filter((c) => c.onglet), dans = await t1.pg.evaluate(() => Array.from(document.getElementById('vrm-badge').shadowRoot.querySelectorAll('[data-vx-plus-feuille] [data-onglet-b]')).map((x) => x.getAttribute('data-onglet-b'))); await t1.fermer();   // la feuille seule : l'Accueil, derrière, porte aussi des onglets
      l.splice(0, l.length, ...l.filter((c) => dans.includes(c.onglet)));
      // « Automatisations » n'est pas dans la feuille (12 déc.) : Plus → Paramètres → sa rangée.
      const par = l.find((c) => c.onglet === 'parametres');
      if (par && !dans.includes('automatisations')) { const t2 = await monde(nav, [plus.s, par.s]); const a = t2 && (await t2.pg.evaluate(() => window.__banc.lister())).find((c) => c.onglet === 'automatisations' || /^Automatisations/.test(c.texte || '')); if (t2) await t2.fermer(); if (a) { ecransVus.add('automatisations'); fileEcrans.push({ nom: 'automatisations', chemin: [plus.s, par.s, a.s], barre: true }); } }
      for (const c of l) if (!ecransVus.has(c.onglet)) { ecransVus.add(c.onglet); fileEcrans.push({ nom: c.onglet, chemin: [plus.s, c.s], barre: true }); } }
    while (fileEcrans.length) {
      const e = fileEcrans.shift();
      if (SEULS.length && !SEULS.includes(e.nom)) continue;
      const n0 = releve.total, m0 = releve.morts.length;
      try { await parcourir(nav, e, releve, ecransVus, fileEcrans); } catch (x) { releve.erreurs.push(`${e.nom} : le parcours a levé — ${String(x && x.message).slice(0, 300)}`); }
      releve.ecrans.push(e.nom);
      console.log(`  · ${e.nom} : ${releve.total - n0} élément(s) touché(s), ${releve.morts.length - m0} sans effet`);
      try { fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(path.join(SORTIE, `releve-${TAILLE}.json`), JSON.stringify(Object.assign({ partiel: true }, releve), null, 1)); } catch (_) {}
    }
  } finally { await nav.close(); }
  for (const k of ['bloques', 'morts', 'couverts', 'muets', 'leves', 'erreurs', 'perdus']) releve[k] = Array.from(new Set(releve[k]));
  try { fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(path.join(SORTIE, `releve-${TAILLE}.json`), JSON.stringify(releve, null, 1)); } catch (_) {}
  const L = (l) => (l.length ? `${l.length} :\n      · ` + l.slice(0, 60).join('\n      · ') : '');
  console.log(`\n${releve.ecrans.length} écrans, ${releve.total} éléments recensés (${releve.grises.length} éteints), ${releve.gestes.length} touchés au pointeur`);
  dit(releve.ecrans.length >= (SEULS.length ? SEULS.length : 6) && releve.gestes.length > 0, 'chaque écran de la barre s’ouvre et ses éléments sont touchés', releve.ecrans.join(', '));
  dit(releve.morts.length === 0, 'aucun élément SANS EFFET (message, écran, feuille, état, écriture ou adresse)', L(releve.morts));
  dit(releve.couverts.length === 0, 'aucun élément recouvert à son centre (elementFromPoint)', L(releve.couverts));
  dit(releve.muets.length === 0, 'le fond répond à chaque message parti d’un toucher', L(releve.muets));
  dit(releve.leves.length === 0, 'aucun gestionnaire du fond ne lève', L(releve.leves));
  dit(releve.erreurs.length === 0, 'aucune erreur de page', L(releve.erreurs));
  dit(releve.bloques.length === 0, 'aucun toucher ne fige le panneau (120 s au plus)', L(releve.bloques));
  dit(releve.perdus.length === 0, 'chaque élément recensé se retrouve pour être touché', L(releve.perdus));
  console.log(`\n${ko ? '❌' : '✅'} chaque bouton : ${ok} bon(s), ${ko} défaut(s) — relevé : ${path.join(SORTIE, `releve-${TAILLE}.json`)}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
