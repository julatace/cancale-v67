// ════════════════════════════════════════════════════════════════════════════
//  BANC « CHAQUE CLIC » (28 déc., lot v18-boutons)
//
//  Julien, 28 déc. : « Les boutons, quand on appuie dessus, ne marchent pas forcément. »
//  `panneau-tout-toucher.cjs` touche chaque contrôle par `el.click()` : un clic de programme, qui ne passe ni par la
//  souris, ni par ce qui est posé PAR-DESSUS le bouton, ni par un rendu qui tombe ENTRE l'appui et le relâché. C'est
//  pourtant ce qui arrive sur vinted.fr : la page capte un lot, le panneau se relit et se redessine (`rafraichir`,
//  `rendre` ⇒ `replaceChildren`) ; si ce rendu tombe pendant que le bouton est enfoncé, le bouton relâché n'est plus
//  le même nœud et le navigateur ne fait AUCUN clic.
//  Ici, le VRAI panneau relié au VRAI fond (`_pont-panneau.cjs`) ; pour chaque contrôle visible de chaque page du
//  panneau (1512, souris) et de la fenêtre de l'extension, depuis un monde neuf à chaque essai :
//   · A  « clic »       : la vraie souris (déplacer, appuyer, relâcher) au centre du contrôle ;
//   · B  « pendant un rafraîchissement » : appuyer, faire relire le panneau (ce que fait une capture de Vinted), attendre
//        que ce rendu soit tombé (ou 1,2 s), relâcher. Le résultat doit être LE MÊME que A (même écran, mêmes messages) ;
//   · C  « double clic » : un message d'ÉCRITURE envoyé une fois par A ne doit pas partir deux fois.
//  Juge aussi : CIBLE (le point touché appartient au contrôle : `elementFromPoint`), ERREUR (page ou console),
//  SANS RETOUR (un message d'écriture parti, rien de changé à l'écran : le vendeur ne sait pas que c'est fait).
//  Le banc rapporte tout (JSON à côté des captures) ; il rougit sur A sans effet attendu, B ≠ A, C double, une cible
//  couverte, une erreur.
//  Usage : node scripts/bancs/extension-chaque-clic.cjs [--pages=accueil,annonces] [--max=40] [--seul=<expression>]
//  Sans option, TOUT est cliqué (chaque page, chaque contrôle visible) : compter 20 à 40 s par contrôle sur une machine libre.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la preuve sur le code d'avant (§6.1).
//  `MUTATION=rendu` : une copie de l'extension SANS la garde du rendu pendant l'appui (<clic-garde-regle>), sur l'ancien rendu
//     qui remplace tout (`__vrmRenduRemplace`) ⇒ B doit rougir. `MUTATION=remplace` (ancien rendu, garde gardée) : vert.
//  `MUTATION=double` : une copie où la garde du double envoi est retirée (<double-envoi-regle>) ⇒ C doit rougir.
//  ROBOT (28 déc., Julien sur 5.817 : « quand je clique sur la croix, ça ne veut pas s'enlever le message, et pareil sur Réessayer ») —
//     la carte « La republication n'a pas abouti » du robot (vrm-capte.js, <retour-carte-regle>), à la VRAIE souris :
//     R1 la croix la ferme, et la MÊME issue redite par la série (même annonce, même cause) ne revient pas ;
//     R2 « Réessayer » d'une republication hors de l'atelier relance UNE fois par le fond (deux clics ⇒ une reprise), le bouton
//        dit « En cours… » et ne se retouche pas pendant l'attente ; la réponse (refusée) REMPLACE le geste dans la carte.
//     `--pages=robot` : seulement eux.
//  `MUTATION=pourquoi` : un « Pourquoi ? » ouvert n'est plus gardé d'un rendu à l'autre (<pourquoi-garde-regle>) ⇒ B rougit sur « Pourquoi ? ».
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const os = require('os');
// La mutation : une copie de l'extension (liens vers les vrais fichiers) dont UN fichier est réaffaibli, AVANT de charger le pont.
if (process.env.MUTATION) {
  const SRC = process.env.BANC_EXT || path.join(__dirname, '..', '..', 'vinted-sync-extension');
  const dst = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-mutation-'));
  process.on('exit', () => { try { fs.rmSync(dst, { recursive: true, force: true }); } catch (_) {} });   // la copie (des liens) ne reste pas
  for (const f of fs.readdirSync(SRC)) fs.symlinkSync(path.join(SRC, f), path.join(dst, f));
  const MUT = {
    // (28 déc., réunion avec le lot « stable ») Le rendu RÉCONCILIÉ (<rendu-garde-regle>) garde déjà le bouton enfoncé : sans la
    //    garde du clic seule, aucun clic ne se perd (les deux règles se doublent, c'est voulu). La mutation juge donc la garde du
    //    clic SEULE : sur l'ancien remplacement (`__vrmRenduRemplace`, le secours de vrm-badge.js) ET sans elle ⇒ rouge.
    //    (Le rendu réconcilié seul est jugé par `extension-stable` sous `MUTATION=recree`.)
    rendu: ['vrm-badge.js', (t) => { const u = t.replace('if (appui16 && appui16.on) { appui16.differe = true; return; }', ''); return u === t ? t : 'globalThis.__vrmRenduRemplace = true;\n' + u; }],
    // Le témoin de la précédente : l'ancien remplacement AVEC la garde du clic ⇒ vert (la garde suffit seule).
    remplace: ['vrm-badge.js', (t) => 'globalThis.__vrmRenduRemplace = true;\n' + t],
    double: ['vrm-badge.js', (t) => t.replace('if (!vrmDoubleEnvoi16(ev)) return;', 'return;')],
    pourquoi: ['vrm-badge.js', (t) => t.replace('    pqRouvrir16(el, ouverts);\n', '')],
  }[process.env.MUTATION];
  if (!MUT) { console.error('MUTATION inconnue'); process.exit(2); }
  const avant = fs.readFileSync(path.join(SRC, MUT[0]), 'utf8'), apres = MUT[1](avant);
  if (apres === avant) { console.error('❌ la mutation ne trouve pas sa règle dans ' + MUT[0]); process.exit(1); }
  fs.unlinkSync(path.join(dst, MUT[0])); fs.writeFileSync(path.join(dst, MUT[0]), apres);
  process.env.BANC_EXT = dst;
  console.log(`  (mutation « ${process.env.MUTATION} » : ${dst})`);
}
const P = require('./_pont-panneau.cjs');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'extension-chaque-clic') : path.join(__dirname, 'captures', 'extension-chaque-clic');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SEULES = (arg('pages') || '').split(',').filter(Boolean);
const MAX = Number(arg('max') || 1e9);
// `--seul=<expression>` : seulement les contrôles dont le texte ou la signature y répond (une preuve ciblée sur une machine chargée).
const SEUL = arg('seul') ? new RegExp(arg('seul'), 'i') : null;
const SUIVI = !!process.env.BANC_SUIVI;

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 3000) : ''}`); } };

// Les messages qui LISENT (le panneau les envoie seul, à chaque rendu ou relecture) : jamais comptés comme « l'effet » d'un
// clic, ni comme une double action. Tout autre message est une demande du vendeur.
// (28 déc., réunion stable + chaque clic) `santeCarte` est une LECTURE (la carte « santé », fond `santeCarte` : rien d'écrit),
//    relue par un rendu quand son cache de 30 s expire — une double lecture tombée là n'est pas un double geste.
const LECTURE = /^(etat|etatSite|etatCarte|listes|listesPanneau|lire|charger|apercu|santePanneau|santeCarte|fournisseursConnexion|vrmEtat|presence|ping|canal|journal|compteur|stats)/i;
const estLecture0 = (a) => !a || LECTURE.test(String(a)) || /^(lire|charger|etat|liste|apercu|compter|voir)[A-Z_]/.test(String(a)) || /(Lire|Etat|Liste|Apercu|Lu|Vue)$/.test(String(a));
// Un message est une LECTURE par son action, ou par son `quoi` (« observation:etat », « serveur:etat », « tiers:etat »…).
const estLecture = (m) => (m && typeof m === 'object' ? estLecture0(m.action) || (m.quoi != null && /^(etat|lire|liste|vue|apercu|journal|lu)\b/i.test(String(m.quoi))) : estLecture0(m));

const DANS_PAGE = () => {
  const racine = () => { const h = document.getElementById('vrm-badge'); return (h && h.shadowRoot) || (window.__bancFenetre ? document : null); };
  const vis = (el) => { if (!el || !el.getClientRects().length) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; for (let p = el; p; p = p.parentElement) { if (p.hasAttribute && (p.hasAttribute('inert') || p.getAttribute('aria-hidden') === 'true')) return false; if (p.tagName === 'DETAILS' && !p.open && el !== p && !(el.tagName === 'SUMMARY' && el.parentElement === p)) return false; } return true; };
  // Ce qu'on CLIQUE : boutons, liens internes, résumés, rôles de bouton, cases. (Les champs de saisie et les listes ont leur banc.)
  const SEL = 'button, a[href], summary, [role=button], [role=tab], [role=switch], [role=checkbox], [role=menuitem], input[type=checkbox], input[type=radio]';
  const sig0 = (el) => {
    const at = Array.from(el.attributes).filter((a) => /^data-/.test(a.name) || ['type', 'name', 'role', 'aria-label'].includes(a.name)).map((a) => a.name + '=' + String(a.value).slice(0, 48).replace(/\d{10,}/g, '~')).sort().join(',');
    const txt = (el.innerText || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 32);
    return el.tagName.toLowerCase() + '|' + at + '|' + txt;
  };
  const tous = () => { const r = racine(); if (!r) return []; const vus = {}, out = []; for (const el of r.querySelectorAll(SEL)) { if (el.classList.contains('btn') && !el.closest('.carte')) continue; if (!vis(el)) continue; const s0 = sig0(el); vus[s0] = (vus[s0] || 0) + 1; el.__sig = s0 + (vus[s0] > 1 ? '#' + vus[s0] : ''); out.push(el); } return out; };
  // Un bouton grisé dit POURQUOI : son `title`, `aria-describedby`, ou une phrase juste à côté (`data-raison`, `.aide`, `small`, `.note5`).
  const raison = (el) => !!(el.getAttribute('title') || el.getAttribute('aria-describedby') || el.getAttribute('data-raison') || el.getAttribute('aria-busy') === 'true' || (el.parentElement && el.parentElement.querySelector(':scope > small, :scope > .aide, :scope > .note5, :scope > [data-raison], :scope > p')));
  const lister = () => tous().map((el) => ({ s: el.__sig, w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height), raison: raison(el), off: !!(el.disabled || el.getAttribute('aria-disabled') === 'true'), courant: ['aria-pressed', 'aria-selected', 'aria-checked'].some((a) => el.getAttribute(a) === 'true') || el.hasAttribute('aria-current') || (el.tagName === 'INPUT' && el.checked && el.type === 'radio'), tag: el.tagName, texte: (el.innerText || el.getAttribute('aria-label') || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 40), titre: el.getAttribute('title') || '', lien: el.tagName === 'A' ? el.getAttribute('href') || '' : '' }));
  const trouver = (s) => tous().find((el) => el.__sig === s) || null;
  // Le point à toucher : le centre du contrôle (ou de son label, pour une case dessinée), amené à l'écran.
  const point = (s) => {
    const el = trouver(s); if (!el) return { absent: true };
    try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
    const r = racine();
    const lab = (el.tagName === 'INPUT' && (el.closest('label') || (el.id && r.querySelector('label[for="' + el.id + '"]')))) || null;
    const cible = lab || el, b = cible.getBoundingClientRect();
    const x = b.left + b.width / 2, y = b.top + b.height / 2;
    if (!(b.width > 0 && b.height > 0)) return { absent: true };
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return { x, y, horsEcran: true };
    // Qui reçoit vraiment le toucher à ce point ? (le document d'abord : une page posée par-dessus l'hôte le prend.)
    let haut = document.elementFromPoint(x, y);
    const h = document.getElementById('vrm-badge');
    if (h && haut === h) haut = r.elementFromPoint(x, y);
    const a = haut && (haut === el || el.contains(haut) || haut.contains(el) || (lab && (lab.contains(haut) || haut.contains(lab))) || (el.tagName === 'INPUT' && el.parentElement && el.parentElement.contains(haut)));
    return { x, y, couvert: a ? null : (haut ? haut.tagName + '.' + String(haut.className || '').slice(0, 40) + (haut.id ? '#' + haut.id : '') : 'rien') };
  };
  const etat = () => {
    const r = racine(); if (!r) return '';
    let h = '';
    const marche = (n) => { for (const el of n.children) { if (el.tagName === 'STYLE') continue; if (!el.getClientRects().length && el.tagName !== 'DETAILS') { h += '<' + el.tagName + ' caché>'; continue; } h += '<' + el.tagName; for (const a of el.attributes) if (a.name !== 'style') h += ' ' + a.name + '=' + a.value; if ('value' in el && el.tagName !== 'BUTTON' && el.tagName !== 'LI') h += ' v=' + el.value; if (el.checked) h += ' ✓'; if (el.open) h += ' ouvert'; h += '>'; for (const c of el.childNodes) if (c.nodeType === 3) h += c.nodeValue.trim(); marche(el); } };
    marche(r);
    return h.replace(/il y a [^<]{1,24}|à l'instant|\d{1,2}:\d{2}(:\d{2})?|\d+ ?(s|min|h)\b/g, '~').replace(/data-(lu|at|t|vu|depuis|fav-dans|os-t)=\d+/g, '');
  };
  // Les rendus : chaque remplacement qui ENLÈVE un bouton de l'ombre est compté (le rendu du panneau remplace tout son contenu).
  let rendus = 0;
  const observer = () => { const r = racine(); if (!r || window.__bancObs) return; window.__bancObs = new MutationObserver((l) => { for (const m of l) if (m.type === 'childList' && Array.from(m.removedNodes).some((n) => n.nodeType === 1 && (n.tagName === 'BUTTON' || (n.querySelector && n.querySelector('button'))))) { rendus++; break; } }); window.__bancObs.observe(r, { childList: true, subtree: true }); };
  observer();
  // Les clics VRAIS qui arrivent aux gestionnaires du panneau (posé sous la racine : la garde du double clic, sur la racine, passe avant).
  let clics = 0;
  const compteur = () => { const r = racine(); const c = r && (window.__bancFenetre ? document.body : r.querySelector('.carte')); if (!c || c.__bancClics) return; c.__bancClics = true; c.addEventListener('click', (e) => { if (e.isTrusted && !(e.target && e.target.closest && e.target.closest('[data-repete], input, select, textarea, label'))) clics++; }, true); };
  compteur();
  window.__banc = { lister, point, etat, rendus: () => rendus, observer, clics: () => clics, compteur,
    ouverte: () => { if (window.__bancFenetre) return true; const r = racine(); const c = r && r.querySelector('.carte'); return !!(c && c.classList.contains('on')); },
    page: () => { const r = racine(); const v = r && r.querySelector('[data-vx]'); return v ? v.getAttribute('data-page') : null; },
    // Ce que fait une capture de Vinted pendant qu'il appuie : le panneau se relit, puis se redessine.
    relire: () => { document.dispatchEvent(new Event('visibilitychange')); if (window.__bancFenetre && window.__stChange) window.__stChange({ vrmFlux: { newValue: Date.now() } }); },
  };
};

const PAGES = ['accueil', 'annonces', 'ventes', 'achats', 'messages', 'favoris', 'automatisations', 'parametres', 'fenetre-reliee', 'fenetre-onglet-etat'];
const ETATS = { 'fenetre-reliee': { fenetre: '' }, 'fenetre-onglet-etat': { fenetre: '?mode=onglet&depuis=7&vue=etat' } };

async function calme(pg, max = 3500) {
  let avant = null; const t0 = Date.now();
  for (;;) {
    const e = await pg.evaluate(() => window.__banc.etat()).catch(() => '');
    if (e === avant || Date.now() - t0 > max) return e;
    avant = e; await pg.waitForTimeout(200);
  }
}

async function session(nav, page) {
  const E = ETATS[page] || {};
  const cfg = { largeur: 1512, hauteur: 900 };
  const m = await P.monde({ store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
  const t = E.fenetre !== undefined ? await P.ouvrirFenetre(nav, m, Object.assign({}, cfg, { query: E.fenetre })) : await P.ouvrir(nav, m, cfg);
  if (E.fenetre !== undefined) await t.pg.evaluate(() => { window.__bancFenetre = true; });
  await t.pg.evaluate(DANS_PAGE);
  await t.montrer();
  t.aller = async () => { if (ETATS[page]) return; await t.pg.evaluate((p) => { const r = document.getElementById('vrm-badge').shadowRoot; if (p === 'favoris' && !r.querySelector('.om17')) { const m = r.querySelector('.side6 [data-onglet-b="messages"]'); if (m) m.click(); } let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); let plus = null; if (!b) { plus = r.querySelector('[data-vx-plus]'); if (plus) plus.click(); b = r.querySelector(`[data-onglet-b="${p}"]`); } if (b) b.click(); else if (plus) plus.click(); }, page); };
  await t.aller();
  await calme(t.pg);
  await t.pg.evaluate(() => window.__banc.observer());
  await t.pg.mouse.move(2, 2);
  t.m = m;
  t.depart = await calme(t.pg);
  t.st0 = JSON.stringify(m.f.store);
  // Revenir au départ sans monde neuf : l'onglet de la page (Échap fermerait le panneau) ; gardé seulement si l'écran est EXACTEMENT celui du départ.
  t.revenir = async () => {
    try {
      if (!(await t.pg.evaluate(() => window.__banc.ouverte()))) return false;
      await t.aller();
      return (await calme(t.pg)) === t.depart && JSON.stringify(m.f.store) === t.st0;
    } catch (_) { return false; }
  };
  return t;
}

// Le navigateur : relancé s'il est tombé (machine chargée : « Target crashed »), l'essai rejoué une fois.
let NAV = null;
const lancer = async () => { if (NAV && NAV.isConnected()) return NAV; try { if (NAV) await NAV.close(); } catch (_) {} NAV = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-gpu'] }); return NAV; };
// Une session est GARDÉE d'un essai au suivant tant que l'essai n'a rien changé (ni écran, ni adresse, ni stockage) ;
//    sinon le suivant repart d'un monde neuf (la machine est partagée : un monde par essai la faisait tomber).
let GARDEE = null;
async function sessionPour(page) { if (GARDEE && GARDEE.page === page) { const t = GARDEE.t; GARDEE = null; return t; } if (GARDEE) { await GARDEE.t.fermer(); GARDEE = null; } return session(await lancer(), page); }
async function essai(_nav, page, s, mode) {
  for (let i = 0; ; i++) {
    // Un renderer tué en silence (mémoire de la machine) laisse un appel Playwright pendu : 150 s au plus, puis on rejoue.
    let minut; const delai = new Promise((_, ko) => { minut = setTimeout(() => ko(new Error('Target : délai dépassé (renderer tué ?)')), 150000); });
    try { const r = await Promise.race([essai1(page, s, mode), delai]); clearTimeout(minut); return r; }
    catch (e) { clearTimeout(minut); GARDEE = null; if (!/crash|closed|Target|détruit|destroyed/i.test(String(e && e.message))) throw e; if (i >= 4) return { absent: true, tombe: true }; console.log(`     (navigateur tombé, essai rejoué : ${String(e.message).split('\n')[0].slice(0, 80)})`); try { await NAV.close(); } catch (_) {} NAV = null; await new Promise((ok) => setTimeout(ok, 8000)); }
  }
}
// Un essai : `mode` = 'clic' | 'pendant' | 'double'.
async function essai1(page, s, mode) {
  const t = await sessionPour(page);
  let garder = false;
  try {
    const e0 = await calme(t.pg);
    const pt = await t.pg.evaluate((s) => window.__banc.point(s), s);
    if (pt.absent) return { absent: true };
    const n0 = t.messages.length, er0 = t.erreurs.length, st0 = JSON.stringify(t.m.f.store), url0 = t.pg.url(), ouv0 = await t.pg.evaluate(() => window.__ouverts.length);
    let rerendu = null;
    if (mode === 'clic') { await t.pg.mouse.move(pt.x, pt.y, { steps: 2 }); await t.pg.mouse.down(); await t.pg.waitForTimeout(60); await t.pg.mouse.up(); }
    else if (mode === 'double') { await t.pg.evaluate(() => window.__banc.compteur()); const k0 = await t.pg.evaluate(() => window.__banc.clics()); await t.pg.mouse.move(pt.x, pt.y, { steps: 2 }); await t.pg.mouse.dblclick(pt.x, pt.y, { delay: 40 }); await t.pg.waitForTimeout(80); var clicsArrives = (await t.pg.evaluate(() => window.__banc.clics())) - k0; }
    else {
      await t.pg.mouse.move(pt.x, pt.y, { steps: 2 });
      const r0 = await t.pg.evaluate(() => window.__banc.rendus());
      await t.pg.mouse.down();
      await t.pg.evaluate(() => window.__banc.relire());
      // Attendre que le rendu soit tombé pendant l'appui (ou, garde en place, que la relecture ait répondu).
      const t0 = Date.now();
      for (;;) { await t.pg.waitForTimeout(80); const r = await t.pg.evaluate(() => window.__banc.rendus()); if (r > r0) { rerendu = true; break; } if (Date.now() - t0 > 1300) { rerendu = false; break; } }
      await t.pg.waitForTimeout(60);
      await t.pg.mouse.up();
    }
    await t.pg.waitForTimeout(300);
    const e1 = await calme(t.pg);
    const msgs = t.messages.slice(n0);
    const ouv1 = await t.pg.evaluate(() => window.__ouverts.length).catch(() => ouv0);
    const ecritures = msgs.filter((x) => !estLecture(x.msg)).map((x) => x.msg.action + (x.msg.quoi ? ':' + x.msg.quoi : ''));
    const r = { clics: typeof clicsArrives === 'number' ? clicsArrives : null, pt, e0, e1, ecran: e1 !== e0, ecritures, toutes: msgs.map((x) => x.msg && x.msg.action), ecriture: JSON.stringify(t.m.f.store) !== st0, adresse: t.pg.url() !== url0, ouvert: ouv1 > ouv0, erreurs: t.erreurs.slice(er0), rerendu, muets: msgs.filter((x) => x.muet).map((x) => x.msg.action), leves: msgs.filter((x) => x.leve).map((x) => x.msg.action + ' : ' + x.leve) };
    garder = !r.adresse && !r.ouvert && !r.ecriture && !ecritures.length && (await t.revenir());
    return r;
  } finally { if (garder) GARDEE = { page, t }; else await t.fermer(); }
}

const compte = (l) => l.reduce((o, a) => { o[a] = (o[a] || 0) + 1; return o; }, {});

// ROBOT : la carte d'un retour raté (R1, R2), la vraie souris dans le vrai vrm-capte.js relié au vrai fond.
async function robotRetours() {
  const ID = '5550007';
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const LIRE = () => { const h = document.querySelector('vrm-retour'); const r = h && h.shadowRoot; const coin = r && r.querySelector('[data-retours]');
    if (!coin || coin.hidden) return { n: 0 };
    const g = r.querySelector('[data-retour-geste]'), f = r.querySelector('[data-retour-fermer]'), res = r.querySelector('[data-retour-resultat]');
    const centre = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; };
    return { n: r.querySelectorAll('.ligne').length, geste: g ? g.textContent : '', gesteOff: !!(g && g.disabled), pg: centre(g), pf: centre(f), resultat: res ? res.getAttribute('data-retour-resultat') : '' }; };
  const attendre = async (pg, cond, max = 5000) => { const fin = Date.now() + max; let e = null; while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); } return e; };
  const RET = { v: 1, issue: 'echec', action: 'republier', cause: 'reseau', etat: 'intact', phrase: 'intact_enligne', geste: 'reessayer', vars: { site: 'vinted' } };
  try {
    const m = await P.monde({ url: 'https://www.vinted.fr/member/' + P.UID, store: { vrmRobot: 'oui', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } } });
    const c = m.f.ctx; c.chrome.runtime.id = 'x'; c.notifierApp = async () => {};
    const s = { reprises: 0 };
    c.repubReprendrePanneau = async () => { s.reprises++; await new Promise((ok) => setTimeout(ok, 1500)); return { ok: false, code: 'reseau', raison: 'Vinted n’a pas répondu.' }; };
    const t = await P.ouvrir(nav, m, { largeur: 1512, robot: true, url: 'https://www.vinted.fr/member/' + P.UID });
    try {
      await t.pg.waitForTimeout(800);
      // R1
      await c.publierRetour(RET, { origine: 'clic', uid: P.UID, cible: ID });
      const e1 = await attendre(t.pg, (e) => e.n === 1 && e.pf);
      if (e1 && e1.pf) await t.pg.mouse.click(e1.pf.x, e1.pf.y);
      const e1b = await attendre(t.pg, (e) => e.n === 0, 3000);
      dit(e1 && e1.n === 1 && e1b && e1b.n === 0, 'robot · R1 la croix ferme la carte « La republication n’a pas abouti »', JSON.stringify([e1, e1b]));
      await t.pg.waitForTimeout(400);
      await c.publierRetour(RET, { origine: 'clic', uid: P.UID, cible: ID });   // la série redit la MÊME issue (nouvel identifiant)
      await t.pg.waitForTimeout(1800);
      const e1c = await t.pg.evaluate(LIRE);
      dit(e1c.n === 0, 'robot · R1 fermée pour de bon : la même issue de la même annonce, redite par la série, ne revient pas', JSON.stringify(e1c));
      // R2 (une autre annonce : pas fermée)
      await c.publierRetour(RET, { origine: 'clic', uid: P.UID, cible: '5550008' });
      const e2 = await attendre(t.pg, (e) => e.n === 1 && e.pg);
      if (e2 && e2.pg) await t.pg.mouse.click(e2.pg.x, e2.pg.y, { clickCount: 1 });
      const e2b = await attendre(t.pg, (e) => e.gesteOff, 1000);
      if (e2 && e2.pg) await t.pg.mouse.click(e2.pg.x, e2.pg.y);   // un second clic pendant l'attente
      dit(e2b && e2b.gesteOff && /En cours/.test(e2b.geste), 'robot · R2 « Réessayer » dit « En cours… » et ne se retouche pas pendant l’attente', JSON.stringify(e2b));
      const e2c = await attendre(t.pg, (e) => e.resultat, 5000);
      dit(s.reprises === 1, 'robot · R2 « Réessayer » relance UNE fois par le fond (hors de l’atelier : la reprise du compte)', `reprises : ${s.reprises}`);
      dit(e2c && e2c.n === 1 && e2c.resultat === 'encore-refuse' && !e2c.pg, 'robot · R2 la réponse refusée REMPLACE le geste dans la carte', JSON.stringify(e2c));
      try { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, 'robot-r2.png') }); } catch (_) {}
      if (e2c && e2c.pf) await t.pg.mouse.click(e2c.pf.x, e2c.pf.y);
      const e2d = await attendre(t.pg, (e) => e.n === 0, 3000);
      dit(e2d && e2d.n === 0, 'robot · R2 la croix ferme la carte qui dit le résultat', JSON.stringify(e2d));
      dit(!t.erreurs.length, 'robot · aucune erreur de page', t.erreurs.slice(0, 3).join(' | '));
    } finally { await t.fermer(); }
  } finally { await nav.close().catch(() => {}); }
}
(async () => {
  const nav = null;
  const R = { controles: [], nonTestes: [], grisesSansRaison: [], petits: [], morts: [], perdus: [], doubles: [], couverts: [], erreurs: [], sansRetour: [], muets: [], leves: [], rendusTombes: 0, essaisPendant: 0 };
  const noter = (nom, X, quoi) => { for (const e of X.erreurs || []) R.erreurs.push(`${nom} (${quoi}) ⇒ ${e}`); for (const e of X.muets || []) R.muets.push(`${nom} ⇒ ${e}`); for (const e of X.leves || []) R.leves.push(`${nom} ⇒ ${e}`); };
  // L'effet d'un clic. (Le stockage seul ne compte pas pendant une relecture : la relecture elle-même peut l'écrire.)
  const effet = (X, pendant) => !!(X.ecran || X.ecritures.length || X.ouvert || X.adresse || (!pendant && X.ecriture));
  try {
    for (const page of PAGES.filter((p) => !SEULES.length || SEULES.includes(p))) {
      let t; for (let i = 0; ; i++) { try { t = await sessionPour(page); break; } catch (e) { if (i >= 8) throw e; console.log(`     (navigateur tombé à l’ouverture de « ${page} », rejoué)`); try { await NAV.close(); } catch (_) {} NAV = null; await new Promise((ok) => setTimeout(ok, 10000)); } }
      const tousCtl = await t.pg.evaluate(() => window.__banc.lister());
      for (const c of tousCtl) { const nm = `${page} : ${c.texte || c.titre || c.s}`; if (c.off && !c.raison) R.grisesSansRaison.push(nm); if (!c.off && c.tag !== 'A' && c.tag !== 'INPUT' && (c.w < 44 || c.h < 44)) R.petits.push(`${nm} — ${c.w}×${c.h}`); }
      const ctl = tousCtl.filter((c) => !c.off);
      try { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${page}.jpg`), type: 'jpeg', quality: 60 }); } catch (_) {}
      const pageVue = await t.pg.evaluate(() => window.__banc.page());
      GARDEE = { page, t };
      if (!ETATS[page] && pageVue !== page) console.log(`  · ${page} : le panneau montre « ${pageVue} »`);
      let n = 0;
      for (const c of ctl) {
        if (SEUL && !SEUL.test(c.texte + ' ' + c.s)) continue;
        if (n++ >= MAX) break;
        const tc0 = Date.now();
        const nom = `${page} : ${c.texte || c.titre || c.s}`;
        // Un lien vers une vraie adresse s'ouvre ailleurs (un onglet) : son effet est l'adresse, pas jugé ici.
        if (c.tag === 'A' && /^https?:/i.test(c.lien)) continue;
        // B d'abord : le clic, un rendu tombé pendant l'appui. Un effet ⇒ le clic a porté.
        const B = await essai(nav, page, c.s, 'pendant');
        if (B.tombe) { R.nonTestes.push(nom); continue; }
        if (B.absent) { R.perdus.push(nom + ' (introuvable dans un monde neuf)'); continue; }
        R.essaisPendant++; if (B.rerendu) R.rendusTombes++;
        noter(nom, B, 'pendant');
        if (B.pt.couvert) R.couverts.push(`${nom} — couvert par ${B.pt.couvert}`);
        const ligne = { page, s: c.s, texte: c.texte, B: { rerendu: B.rerendu, ecran: B.ecran, ecritures: B.ecritures, ouvert: B.ouvert, adresse: B.adresse } };
        R.controles.push(ligne);
        let A = null;
        if (!effet(B, true)) {
          // Rien : est-ce le rendu qui a mangé le clic (A, sans relecture, a un effet), ou un bouton sans effet ?
          A = await essai(nav, page, c.s, 'clic');
          if (A.tombe) { R.nonTestes.push(nom); continue; }
          if (A.absent) { R.perdus.push(nom + ' (introuvable dans un monde neuf)'); continue; }
          noter(nom, A, 'clic');
          ligne.A = { ecran: A.ecran, ecritures: A.ecritures, ouvert: A.ouvert, adresse: A.adresse, ecriture: A.ecriture };
          // Un clic dont le SEUL effet est d'écrire le stockage (le choix déjà courant rangé à nouveau) : B l'a écrit aussi ⇒ il a porté.
          const seulStockage = A.ecriture && !A.ecran && !A.ecritures.length && !A.ouvert && !A.adresse;
          // Le choix DÉJÀ courant (filtre choisi, onglet de la page) ne fait rien, c'est voulu : un stockage écrit pendant A n'y change rien.
          if (effet(A, false) && !(seulStockage && (B.ecriture || c.courant))) R.perdus.push(`${nom} — clic perdu quand le panneau se redessine pendant l'appui${B.rerendu ? '' : ' (rendu pas tombé)'}`);
          else if (!c.courant) R.morts.push(`${nom} [${c.s}]`);
        }
        const X = A && effet(A, false) ? A : B;
        if (X.ecritures.length && !X.ecran && !X.ouvert && !X.adresse) R.sansRetour.push(`${nom} ⇒ ${X.ecritures.join(', ')}`);
        // C : un double clic = UN geste. Le second clic n'arrive pas aux gestionnaires (il retomberait sur le bouton redessiné :
        //    même demande deux fois, ou le « Oui » d'une confirmation à peine ouverte) ; et aucune écriture ne part deux fois.
        //    Sauf les boutons faits pour être répétés (± d'un délai, « Voir plus ») et les cases.
        const repete = /data-(repete|rl-delai-plus|rl-delai-moins|gb-moins|gb-plus|ven-plus|msg-plus|ann-plus|ret-plus|ij-plus)\b/.test(c.s) || c.tag === 'INPUT' || c.tag === 'LABEL';
        if (effet(X, false) && !repete) {
          const C = await essai(nav, page, c.s, 'double');
          if (!C.absent && !C.tombe) {
            const a = compte(X.ecritures), cc = compte(C.ecritures || []);
            const deux = Object.keys(cc).filter((k) => cc[k] > (a[k] || 0));
            ligne.C = { ecritures: C.ecritures, clics: C.clics };
            noter(nom, C, 'double');
            if (deux.length) R.doubles.push(`${nom} ⇒ ${deux.map((k) => `${k} ×${cc[k]}`).join(', ')}`);
            if (C.clics > 1) R.doubles.push(`${nom} ⇒ le second clic du double clic arrive aux gestionnaires (${C.clics} clics)`);
          }
        }
        if (SUIVI) console.log(`     … ${nom} ⇒ ${effet(B, true) ? 'ok' : A && R.perdus.length && R.perdus[R.perdus.length - 1].startsWith(nom + ' —') ? 'PERDU' : 'RIEN'}${B.rerendu ? ' (rendu pendant l’appui)' : ''} [${[X.ecran && 'écran', X.ecritures.join('+'), X.ouvert && 'ouvert', X.adresse && 'adresse'].filter(Boolean).join(' ')}]${ligne.C ? ' · double : ' + ligne.C.clics + ' clic(s) ' + ligne.C.ecritures.join('+') : ''} (${Math.round((Date.now() - tc0) / 1000)} s)`);
      }
      if (GARDEE) { await GARDEE.t.fermer(); GARDEE = null; }
      console.log(`  · ${page} : ${Math.min(ctl.length, MAX)} contrôle(s)`);
      try { fs.writeFileSync(path.join(SORTIE, 'releve.json'), JSON.stringify(R, null, 1)); } catch (_) {}
    }
  } finally { try { if (NAV) await NAV.close(); } catch (_) {} }
  if (!SEULES.length || SEULES.includes('robot')) await robotRetours();
  try { fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(path.join(SORTIE, 'releve.json'), JSON.stringify(R, null, 1)); } catch (_) {}
  const L = (l) => (l.length ? `${l.length} :\n      · ` + l.slice(0, 60).join('\n      · ') : '');
  console.log(`\n${R.controles.length} contrôles cliqués ; ${R.essaisPendant} clics pendant une relecture, dont ${R.rendusTombes} avec un rendu tombé pendant l'appui`);
  if (SEULES.join(',') !== 'robot') dit(R.controles.length > 0, 'le panneau s’ouvre et des contrôles sont cliqués');   // `--pages=robot` : la carte du robot seule
  // Un contrôle pas essayé (le navigateur est tombé cinq fois : machine saturée) n'est jamais un vert : il est dit et compté rouge.
  dit(R.nonTestes.length === 0, 'chaque contrôle a pu être essayé', L(R.nonTestes));
  dit(R.couverts.length === 0, 'chaque contrôle reçoit le clic à son centre (rien par-dessus)', L(R.couverts));
  dit(R.morts.length === 0, 'chaque clic à la souris produit un effet', L(R.morts));
  dit(R.perdus.length === 0, 'aucun clic perdu quand le panneau se relit pendant l’appui', L(R.perdus));
  dit(R.doubles.length === 0, 'un double clic ne fait qu’un geste (un seul clic aux gestionnaires, jamais deux fois la même demande)', L(R.doubles));
  dit(R.erreurs.length === 0, 'aucune erreur de page ni de console', L(R.erreurs));
  dit(R.muets.length === 0 && R.leves.length === 0, 'le fond répond à chaque demande sans lever', L(R.muets.concat(R.leves)));
  if (R.petits.length) console.log(`  ⚠️ cibles de moins de 44 px (rapporté ; jugé par panneau-tout-toucher) : ${L(R.petits)}`);
  if (R.grisesSansRaison.length) console.log(`  ⚠️ boutons grisés sans raison dite à côté (rapporté) : ${L(R.grisesSansRaison)}`);
  if (R.sansRetour.length) console.log(`  ⚠️ demandes parties sans rien de changé à l’écran (rapporté) : ${L(R.sansRetour)}`);
  console.log(`\n${ko ? '❌' : '✅'} chaque clic : ${ok} bon(s), ${ko} défaut(s) — relevé : ${path.join(SORTIE, 'releve.json')}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
