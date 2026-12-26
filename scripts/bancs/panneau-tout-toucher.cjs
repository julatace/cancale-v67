// ════════════════════════════════════════════════════════════════════════════
//  BANC « TOUT TOUCHER » (22 nov., audit complet de l'extension)
//
//  Julien, 22 nov. : « audite toute l'extension, ne laisse aucun bug, que tous les boutons marchent ».
//  Le VRAI panneau (vrm-badge.js, vrm-ui.js) relié au VRAI fond (background.js en vm) par `_pont-panneau.cjs`.
//  Pour chaque page du panneau, à l'ordinateur (1512) et au téléphone (390, Orion), le banc RECENSE chaque
//  contrôle visible (bouton, lien, case, interrupteur, champ, liste, « summary ») et le TOUCHE, puis touche ce
//  que ce toucher a fait apparaître (feuille, rangée dépliée, menu : deux niveaux). Il juge :
//   · MORT     : le toucher n'a rien produit (ni message au fond, ni écriture, ni changement à l'écran, ni
//                adresse ouverte) ;
//   · MUET     : le message parti n'a reçu aucune réponse du fond (aucun gestionnaire) ;
//   · LEVÉ     : le gestionnaire du fond, ou la page, a levé ;
//   · FORME    : le fond a refusé la FORME du message (code `invalide`, `quoi`, `action`, `cle`, `geste`…) ;
//   · PETIT    : cible de moins de 44 px ; COUVERT : un autre élément reçoit le toucher à sa place ;
//   · CLÉ BRUTE: un texte visible qui est une clé de traduction (5 langues).
//  Le banc ne meurt pas, il rapporte (§6.4) : le relevé complet est écrit en JSON à côté des captures.
//  Usage : node scripts/bancs/panneau-tout-toucher.cjs [--pages=annonces,ventes] [--taille=390|1512] [--profondeur=3] [--langues]
//  Le parcours complet est LONG (plus de 500 contrôles par taille, chacun rejoué depuis un monde neuf) : `--pages` / `BANC_PAGES`, `BANC_TAILLE`, `BANC_MORCEAU=i/n` le découpent.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la preuve sur le code d'avant.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'panneau-tout-toucher') : path.join(__dirname, 'captures', 'panneau-tout-toucher');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
// Les mêmes réglages en variables (la CI découpe un banc par SA variable : `panneau-tout-toucher@BANC_PAGES=annonces`) :
//   BANC_PAGES=annonces,ventes · BANC_TAILLE=390|1512 · BANC_MORCEAU=2/3 (le 2e tiers des contrôles de départ de chaque page).
const MORCEAU = (() => { const m = /^(\d+)\/(\d+)$/.exec(process.env.BANC_MORCEAU || arg('morceau') || ''); return m && Number(m[1]) >= 1 && Number(m[1]) <= Number(m[2]) ? [Number(m[1]) - 1, Number(m[2])] : null; })();
const SEULES = (arg('pages') || arg('page') || process.env.BANC_PAGES || '').split(',').filter(Boolean), SEULE = SEULES.length ? SEULES : null, TAILLE = arg('taille') || process.env.BANC_TAILLE || null, LANGUES = process.argv.includes('--langues'), PROFONDEUR = Number(arg('profondeur') || 2);
const connu = require('./_panneau-connus.cjs');

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 1500) : ''}`); } };

// ── Dans la page : recenser, toucher, photographier l'état.
const DANS_PAGE = () => {
  // Le panneau vit dans la racine fermée du logo ; la FENÊTRE de l'extension (popup.html) est le document lui-même.
  const racine = () => { const h = document.getElementById('vrm-badge'); return (h && h.shadowRoot) || (window.__bancFenetre ? document : null); };
  const vis = (el) => { if (!el || !el.getClientRects().length) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; for (let p = el; p; p = p.parentElement) { if (p.hasAttribute && (p.hasAttribute('inert') || p.getAttribute('aria-hidden') === 'true')) return false; if (p.tagName === 'DETAILS' && !p.open && el !== p && !(el.tagName === 'SUMMARY' && el.parentElement === p)) return false; } return true; };
  const SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch], [role=checkbox], [role=menuitem], [role=option], [tabindex="0"]';
  const sig0 = (el) => {
    const at = Array.from(el.attributes).filter((a) => /^data-/.test(a.name) || ['type', 'name', 'role', 'aria-label'].includes(a.name)).map((a) => a.name + '=' + String(a.value).slice(0, 48).replace(/\d{10,}/g, '~')).sort().join(',');   // un horodatage (data-lu) change à chaque lecture
    const t = el.tagName.toLowerCase();
    const txt = at.replace(/type=\w+,?/, '') ? '' : (el.innerText || el.getAttribute('placeholder') || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 32);
    return t + '|' + at + (txt ? '|' + txt : '');
  };
  const lister = () => {
    const r = racine(); if (!r) return [];
    const vus = {}, out = [];
    for (const el of r.querySelectorAll(SEL)) {
      if (el.classList.contains('btn') && !el.closest('.carte')) continue;   // le rond VRM lui-même
      if (!vis(el)) continue;
      const s0 = sig0(el); vus[s0] = (vus[s0] || 0) + 1;
      const s = s0 + (vus[s0] > 1 ? '#' + vus[s0] : '');
      el.__sig = s;
      const b = el.getBoundingClientRect();
      // Le label qui porte une case : c'est LUI la cible (une case de 16 px dans une rangée de 44 px se touche par la rangée).
      const lab = (el.tagName === 'INPUT' && (el.closest('label') || (el.id && r.querySelector('label[for="' + el.id + '"]')))) || null;
      const cible = lab && vis(lab) ? lab.getBoundingClientRect() : b;
      const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      const couvert = null;   // jugé au moment du toucher (`couvertPar`), une fois le contrôle amené à l'écran
      void cx; void cy;
      // Le choix DÉJÀ courant d'un groupe (filtre choisi, onglet courant, bouton radio coché) : y toucher ne change rien, c'est voulu.
      const courant = ['aria-pressed', 'aria-selected', 'aria-checked'].some((a) => el.getAttribute(a) === 'true') || el.hasAttribute('aria-current') || (el.tagName === 'INPUT' && el.type === 'radio' && el.checked);
      out.push({ s, courant, nOpts: el.tagName === 'SELECT' ? el.options.length : 0, tag: el.tagName, type: el.getAttribute('type') || '', off: !!(el.disabled || el.getAttribute('aria-disabled') === 'true'), w: Math.round(cible.width), h: Math.round(cible.height), x: Math.round(b.left), y: Math.round(b.top), couvert, horsEcran: b.right < 0 || b.left > innerWidth, texte: (el.innerText || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 40) });
    }
    return out;
  };
  const trouver = (s) => { lister(); const r = racine(); if (!r) return null; for (const el of r.querySelectorAll(SEL)) if (el.__sig === s && vis(el)) return el; return null; };
  const etat = () => {
    const r = racine(); if (!r) return '';
    let h = '';
    const marche = (n) => {
      for (const el of n.children) {
        if (el.tagName === 'STYLE') continue;
        if (!el.getClientRects().length && el.tagName !== 'DETAILS') { h += '<' + el.tagName + ' caché>'; continue; }
        h += '<' + el.tagName; for (const a of el.attributes) if (a.name !== 'style' || true) h += ' ' + a.name + '=' + a.value;
        if ('value' in el && el.tagName !== 'BUTTON' && el.tagName !== 'LI') h += ' v=' + el.value; if (el.checked) h += ' ✓'; if (el.open) h += ' ouvert';
        h += '>';
        for (const c of el.childNodes) if (c.nodeType === 3) h += c.nodeValue.trim();
        marche(el);
      }
    };
    marche(r);
    // Les textes qui bougent seuls (« il y a 5 min », l'heure) ne sont pas un effet.
    return h.replace(/il y a [^<]{1,24}|à l'instant|\d{1,2}:\d{2}(:\d{2})?|\d+ ?(s|min|h)\b/g, '~');
  };
  // Le contrôle amené au milieu de l'écran : qui reçoit le toucher à son centre ? (lui, un enfant, son label — ou un autre.)
  const couvertPar = (s) => {
    const el = trouver(s); if (!el) return null;
    try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
    const r = racine(), b = el.getBoundingClientRect(), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    if (!(b.width > 0 && b.height > 0)) return null;
    if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return 'hors écran (' + Math.round(cx) + ',' + Math.round(cy) + ')';
    const lab = (el.tagName === 'INPUT' && (el.closest('label') || (el.id && r.querySelector('label[for="' + el.id + '"]')))) || null;
    const top = r.elementFromPoint(cx, cy);
    if (!top || top === el || el.contains(top) || top.contains(el) || (lab && (lab.contains(top) || top.contains(lab)))) return null;
    // Une case ou un bouton radio dessiné par-dessus (interrupteur) : le voisin dans le même label / la même rangée le porte.
    if (el.tagName === 'INPUT' && el.parentElement && el.parentElement.contains(top)) return null;
    return top.tagName + '.' + String(top.className || '').slice(0, 30);
  };
  const agir = (s, opt) => {
    const el = trouver(s); if (!el) return 'absent';
    try { el.scrollIntoView({ block: 'center', inline: 'center' }); } catch (_) {}
    const t = el.tagName, ty = (el.getAttribute('type') || '').toLowerCase();
    if (t === 'SELECT') { const o = Array.from(el.options).filter((x) => !x.disabled); if (o.length < 2) return 'select-1'; if (opt != null) { const x = el.options[opt]; if (!x || x.disabled) return 'option-grisee'; if (el.selectedIndex === opt) return 'option-courante'; el.selectedIndex = opt; } else { const i = (el.selectedIndex + 1) % el.options.length; el.selectedIndex = el.options[i].disabled ? o.indexOf(o[0]) : i; } el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return 'select'; }
    if (t === 'TEXTAREA' || (t === 'INPUT' && !['checkbox', 'radio', 'button', 'submit', 'range', 'file', 'color'].includes(ty))) {
      el.focus();
      const v = ty === 'number' ? String((Number(el.value) || Number(el.min) || 1) + 1) : ty === 'email' ? 'banc@vrm.test' : ty === 'time' ? '10:30' : ty === 'date' ? '2026-12-01' : (el.value || '') + ' banc';
      const set = Object.getOwnPropertyDescriptor(t === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set; set.call(el, v);
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.blur();
      return 'saisie';
    }
    if (t === 'INPUT' && ty === 'range') { el.value = String(Number(el.value) + Number(el.step || 1)); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return 'curseur'; }
    if (t === 'INPUT' && ty === 'file') return 'fichier';
    // Un LIEN vers une vraie adresse est son propre effet (il ouvre un onglet) : on relève où il mène, sans y aller.
    if (t === 'A' && /^https?:/i.test(el.href || '') && (el.target === '_blank' || new URL(el.href).origin !== location.origin)) return 'lien:' + el.href;
    el.click();
    return 'clic';
  };
  const brutes = () => {
    const r = racine(); if (!r) return [];
    const out = new Set(), U = globalThis.VRM_UI;
    const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const p = n.parentElement; if (!p || p.tagName === 'STYLE' || p.tagName === 'SCRIPT' || !vis(p)) continue;
      for (const m of n.nodeValue.split(/\s+/)) if (/^[a-z][a-z0-9]{0,6}_[a-z0-9_]{2,40}$/.test(m) && !/^(shop_sophie|julien_kicks|acheteu(r|se)_\d+|compte_banc)$/.test(m)) out.add(m);
      // Les VARIABLES d'un message ({pseudo}, {prix_mini}…) sont dites au vendeur telles quelles ; toute autre accolade est un texte mal rempli.
      if (/\{[a-zA-Z_]{1,20}\}/.test(n.nodeValue.replace(/\{(pseudo|username|article|titre|taille|prix|prix_mini|price|marque|numero)\}/g, '')) && !p.closest('textarea, [data-variables], small, .note5, label, p, .aide, option')) out.add('{}:' + n.nodeValue.trim().slice(0, 40));
      if (/\bundefined\b|\bNaN\b|\[object Object\]|\bnull\b/.test(n.nodeValue)) out.add('valeur:' + n.nodeValue.trim().slice(0, 40));
    }
    for (const el of r.querySelectorAll('[placeholder], [aria-label], [title]')) { if (!vis(el)) continue; for (const a of ['placeholder', 'aria-label', 'title']) { const v = el.getAttribute(a) || ''; if (/^[a-z][a-z0-9]{0,6}_[a-z0-9_]{2,40}$/.test(v) || /\bundefined\b|\[object Object\]/.test(v)) out.add(a + ':' + v); } }
    return Array.from(out);
  };
  const debord = () => { const r = racine(); const c = r && r.querySelector('.carte'); return { page: document.documentElement.scrollWidth > innerWidth + 1, carte: !!(c && c.scrollWidth > c.clientWidth + 1) }; };
  window.__banc = { lister, etat, agir, couvertPar, brutes, debord, ouverte: () => { if (window.__bancFenetre) return true; const r = racine(); const c = r && r.querySelector('.carte'); return !!(c && c.classList.contains('on')); }, page: () => { const r = racine(); const v = r && r.querySelector('[data-vx]'); return v ? v.getAttribute('data-page') : null; } };
};

const PAGES = ['accueil', 'annonces', 'ventes', 'messages', 'achats', 'favoris', 'parametres', 'auto-favoris', 'auto-offres', 'auto-baisse', 'auto-ailleurs', 'auto-apresvente', 'etat-deconnecte', 'etat-choix', 'etat-sans-compte', 'etat-leboncoin', 'etat-vestiaire', 'fenetre-reliee', 'fenetre-pas-reliee', 'fenetre-onglet-etat', 'fenetre-reparer'];
// 12 déc. : les automatisations sont cinq groupes de Paramètres (`auto-<groupe>`) ; file et santé ne sont plus des pages.
const NAV = require('./_panneau-chemin.cjs');
const pageVue = (p) => (/^auto-/.test(p) ? 'automatisations' : p);
const FORME_REFUSEE = new Set(['invalide', 'quoi', 'action', 'cle', 'geste', 'inconnu', 'forme']);

async function calme(pg, max = 4000) {
  let avant = null; const t0 = Date.now();
  for (;;) {
    const e = await pg.evaluate(() => window.__banc.etat()).catch(() => '');
    if (e === avant || Date.now() - t0 > max) return e;
    avant = e; await pg.waitForTimeout(220);
  }
}

// Les ÉTATS du panneau qui ne sont pas une page : pas connecté à VRM (formulaire de connexion), compte pas encore choisi
// (« c'est bien un de tes comptes ? »), aucun compte Vinted dans l'onglet, et le panneau sur Leboncoin / Vestiaire.
const ETATS = {
  'etat-deconnecte': { store: { __sansSession: true } },
  'etat-choix': { store: { vrmChoixComptes: {} } },
  'etat-sans-compte': { connecte: null },
  'etat-leboncoin': { url: 'https://www.leboncoin.fr/mes-annonces' },
  'etat-vestiaire': { url: 'https://fr.vestiairecollective.com/' },
  // La fenêtre de l'extension (popup.html) : reliée, pas reliée, vue « État de l'extension », réparation.
  'fenetre-reliee': { fenetre: '' },
  'fenetre-pas-reliee': { fenetre: '', store: { __sansSession: true } },
  'fenetre-onglet-etat': { fenetre: '?mode=onglet&depuis=7&vue=etat' },
  'fenetre-reparer': { fenetre: '?mode=reparer' },
};
async function session(nav, cfg, page) {
  const E = ETATS[page] || {};
  const m = await P.monde({ url: E.url, ...(E.connecte !== undefined ? { connecte: E.connecte } : {}), store: Object.assign({ vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } }, E.store || {}) });
  const t = E.fenetre !== undefined ? await P.ouvrirFenetre(nav, m, Object.assign({}, cfg, { query: E.fenetre })) : await P.ouvrir(nav, m, Object.assign({}, cfg, E.url ? { url: E.url } : {}));
  if (E.fenetre !== undefined) await t.pg.evaluate(() => { window.__bancFenetre = true; });
  if (ETATS[page]) page = null;
  await t.pg.evaluate(DANS_PAGE);
  await t.montrer();
  t.aller = async () => {
    if (!(await t.pg.evaluate(() => window.__banc.ouverte()))) await t.montrer();
    if (page && /^auto-/.test(page)) { if ((await t.pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-auto-groupe-page]'); return x && x.getAttribute('data-auto-groupe-page'); })) !== page.slice(5)) await NAV.ouvrirGroupe(t.pg, page.slice(5)); await calme(t.pg); return; }
    if (page && (await t.pg.evaluate(() => window.__banc.page())) !== page) {
      await t.pg.evaluate((p) => { const r = document.getElementById('vrm-badge').shadowRoot; let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); let plus = null; if (!b) { plus = r.querySelector('[data-vx-plus]'); if (plus) plus.click(); b = r.querySelector(`[data-onglet-b="${p}"]`); } if (b) b.click(); else if (plus) plus.click(); }, page);
      // 12 déc. (panneau simple) : un onglet RETIRÉ (file, santé) n'a plus de bouton — le menu ouvert pour le chercher se referme,
      //    le panneau reste sur la page où l'onglet a été migré (Accueil) et c'est elle qui est touchée.
    }
    await calme(t.pg);
  };
  await t.aller();
  t.m = m;
  return t;
}

async function parcourir(nav, cfg, page, releve) {
  const T = `${cfg.nom} · ${page}`;
  let t = await session(nav, cfg, page);
  const neuve = async () => { await t.fermer(); t = await session(nav, cfg, page); };
  if (!process.env.BANC_SANS_CAPTURE) try { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.cle}-${page}.png`) }); } catch (_) {}
  releve.brutes.push(...(await t.pg.evaluate(() => window.__banc.brutes())).map((b) => `${T} : ${b}`));
  const deb = await t.pg.evaluate(() => window.__banc.debord());
  if (deb.page || deb.carte) releve.debords.push(`${T} : ${JSON.stringify(deb)}`);
  const racineCtl = await t.pg.evaluate(() => window.__banc.lister());
  // Un contrôle GRISÉ au départ (« Choisir une action » sans sélection) n'est pas « déjà vu » : il sera touché quand un
  // autre toucher l'aura rendu utilisable.
  const dejaVus = new Set(racineCtl.filter((c) => !c.off).map((c) => c.s));
  // Une liste déroulante est touchée option par option (« Choisir une action » : chaque action a sa feuille).
  const entrees = (c, chemin) => (c.nOpts > 1 && !c.off ? Array.from({ length: c.nOpts }, (_, i) => ({ chemin, c, opt: i })) : [{ chemin, c, opt: null }]);
  const pas = (e) => e.s + (e.opt != null ? ` [option ${e.opt}]` : '');
  // Une page qui n'est pas celle demandée rendrait un parcours vert pour rien : c'est une erreur, dite.
  const la0 = ETATS[page] ? null : await t.pg.evaluate(() => window.__banc.page());
  if (la0 != null && la0 !== pageVue(page)) releve.erreurs.push(`${T} : la page demandée ne s'ouvre pas (ouverte : ${la0})`);
  const file = racineCtl.filter((c, i) => !MORCEAU || i % MORCEAU[1] === MORCEAU[0]).flatMap((c) => entrees(c, []));
  let sale = false;
  while (file.length) {
    const { chemin, c, opt } = file.shift();
    const nom = `${T} : ${chemin.map(pas).concat(pas({ s: c.s, opt })).join(' ▸ ')}`;
    releve.total++;
    const ou = { cfg: cfg.cle, page, chemin: chemin.map((e) => e.s), s: c.s, texte: c.texte };
    if (c.off) { releve.grises.push(nom); continue; }
    if ((c.h < 44 || c.w < 44) && c.tag !== 'A' && !(c.tag === 'INPUT' && !['checkbox', 'radio'].includes(c.type)) && c.tag !== 'TEXTAREA' && c.tag !== 'SELECT' && !connu.petit(ou, c)) releve.petits.push(`${nom} — ${c.w}×${c.h}`);
    if (connu.sauter(ou)) { releve.sautes.push(nom); continue; }
    // Revenir à l'état de départ de ce contrôle : la page, puis son chemin.
    // Un contrôle atteint par un CHEMIN (case cochée ▸ action choisie ▸ …) se rejoue toujours depuis un monde neuf : rejouer
    // le chemin sur l'état laissé par le toucher précédent décocherait la case qu'il venait de cocher.
    if (chemin.length) sale = true;
    const rejouer = async () => {
      if (sale) { await neuve(); sale = false; } else await t.aller();
      for (const e of chemin) { const r = await t.pg.evaluate((e) => window.__banc.agir(e.s, e.opt), e); if (r === 'absent') return false; await calme(t.pg); }
      return !!(await t.pg.evaluate((s) => !!window.__banc.lister().find((x) => x.s === s), c.s));
    };
    let la = await rejouer();
    if (!la) { sale = true; la = await rejouer(); }
    if (!la) { releve.perdus.push(nom); continue; }
    { const cv = await t.pg.evaluate((s) => window.__banc.couvertPar(s), c.s).catch(() => null); if (cv && !connu.couvert(ou)) releve.couverts.push(`${nom} — couvert par ${cv}`); }
    const avant = { e: await calme(t.pg), nMsg: t.messages.length, nErr: t.erreurs.length, st: JSON.stringify(t.m.f.store), url: t.pg.url(), ouverts: await t.pg.evaluate(() => window.__ouverts.length), ctl: new Set((await t.pg.evaluate(() => window.__banc.lister())).filter((x) => !x.off).map((x) => x.s)) };
    const geste = await t.pg.evaluate((e) => window.__banc.agir(e.s, e.opt), { s: c.s, opt }).catch((e) => 'leve:' + e.message);
    await t.pg.waitForTimeout(260);
    const e2 = await calme(t.pg);
    const apres = { nMsg: t.messages.length, st: JSON.stringify(t.m.f.store), url: t.pg.url(), ouverts: await t.pg.evaluate(() => window.__ouverts.length).catch(() => 0) };
    const msgs = t.messages.slice(avant.nMsg);
    const effet = { ecran: e2 !== avant.e, message: msgs.length > 0, ecriture: apres.st !== avant.st, ouvert: apres.ouverts > avant.ouverts, adresse: apres.url !== avant.url };
    const aEffet = Object.values(effet).some(Boolean) || /^lien:/.test(String(geste));
    // (4 déc., A4) Un toucher qui a changé l'écran (menu des comptes ouvert, feuille…) : le contrôle suivant repart d'un monde
    // neuf — revenir à la page seule laissait ce menu ouvert, et son voile « couvrait » l'en-tête (faux « recouvert »).
    if (effet.ecran) sale = true;
    if (/^lien:/.test(String(geste))) { releve.liens.push(String(geste).slice(5)); if (!/^https:\/\/(vrm\.center|www\.vinted\.fr|www\.leboncoin\.fr|[a-z]+\.vestiairecollective\.com|www\.ebay\.fr|www\.mondialrelay\.fr|www\.chronopost\.fr|[a-z.]*laposte\.fr|[a-z.]*colissimo\.fr|[a-z.]*vintedgo\.com|[a-z.]*ups\.com|[a-z.]*relaiscolis\.com)(\/|$)/.test(String(geste).slice(5))) releve.liensEtrangers.push(`${nom} ⇒ ${String(geste).slice(5)}`); }
    if (process.env.BANC_SUIVI) console.log(`     … ${nom} (${geste}) ⇒ ${Object.keys(effet).filter((k) => effet[k]).join('+') || 'RIEN'}${msgs.length ? ' [' + msgs.map((x) => x.msg.action + (x.muet ? ' MUET' : '') + (process.env.BANC_SUIVI === 'piles' ? '{' + x.pile + '}' : '')).join(',') + ']' : ''}`);
    releve.gestes.push({ nom, geste, effet: Object.keys(effet).filter((k) => effet[k]), msgs: msgs.map((x) => ({ a: x.msg.action, q: x.msg.quoi, muet: x.muet, leve: x.leve, rep: x.rep && typeof x.rep === 'object' ? { ok: x.rep.ok, accepte: x.rep.accepte, code: x.rep.code, raison: (x.rep.raison || x.rep.error || x.rep.message) && String(x.rep.raison || x.rep.error || x.rep.message).slice(0, 80) } : x.rep })) });
    if (!aEffet && !['fichier', 'select-1', 'option-grisee', 'option-courante'].includes(geste) && !c.courant && !connu.mort(ou)) releve.morts.push(`${nom} (${geste})`);
    if (!aEffet && c.courant) releve.courants.push(nom);
    for (const x of msgs) {
      if (x.muet) releve.muets.push(`${nom} ⇒ ${JSON.stringify(x.msg).slice(0, 200)}`);
      if (x.leve) releve.leves.push(`${nom} ⇒ ${x.msg.action} : ${x.leve}`);
      if (x.rep && typeof x.rep === 'object' && (x.rep.ok === false || x.rep.accepte === false) && !(x.rep.raison || x.rep.error || x.rep.message || x.rep.code || x.rep.avis) && !connu.sansRaison(ou, x)) releve.sansRaison.push(`${nom} ⇒ ${x.msg.action}${x.msg.quoi ? ':' + x.msg.quoi : ''} ⇒ ${JSON.stringify(x.rep).slice(0, 100)}`);
      if (x.rep && typeof x.rep === 'object' && FORME_REFUSEE.has(String(x.rep.code || x.rep.raison || '')) && !connu.forme(ou, x)) releve.formes.push(`${nom} ⇒ ${JSON.stringify(x.msg).slice(0, 200)} ⇒ ${JSON.stringify(x.rep).slice(0, 120)}`);
    }
    for (const er of t.erreurs.slice(avant.nErr)) releve.erreurs.push(`${nom} ⇒ ${er}`);
    releve.brutes.push(...(await t.pg.evaluate(() => window.__banc.brutes()).catch(() => [])).map((b) => `${nom} : ${b}`));
    // Ce que ce toucher a fait apparaître : à toucher aussi (jusqu'à PROFONDEUR).
    // (Un toucher qui a changé de PAGE n'est pas déplié : la page d'arrivée a son propre parcours.)
    const pageApres = await t.pg.evaluate(() => window.__banc.page()).catch(() => null);
    if (chemin.length + 1 < PROFONDEUR && effet.ecran && (ETATS[page] || pageApres === pageVue(page))) {
      const neufs = (await t.pg.evaluate(() => window.__banc.lister()).catch(() => [])).filter((x) => !x.off && !avant.ctl.has(x.s) && !dejaVus.has(x.s));
      for (const x of neufs) { dejaVus.add(x.s); file.push(...entrees(x, chemin.concat({ s: c.s, opt }))); }
      if (neufs.length) { try { await t.pg.screenshot({ path: path.join(SORTIE, `${cfg.cle}-${page}-${releve.total}.png`) }); } catch (_) {} }
    }
    // Un toucher qui a navigué ou fermé le panneau : la suite repart d'un monde neuf. (Un contrôle qu'un toucher
    // précédent a fait disparaître est retrouvé dans un monde neuf aussi : voir `rejouer`.)
    if (effet.adresse || !(await t.pg.evaluate(() => window.__banc.ouverte()).catch(() => false))) sale = true;
  }
  await t.fermer();
}

(async () => {
  const lancer = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  let nav = await lancer();
  const CFGS = [
    { cle: 'tel', nom: '390 Orion', largeur: 390, hauteur: 844, mobile: true, orion: true },
    { cle: 'ordi', nom: '1512', largeur: 1512, hauteur: 900 },
  ].filter((c) => !TAILLE || String(c.largeur) === TAILLE);
  const releve = { total: 0, gestes: [], morts: [], muets: [], leves: [], formes: [], petits: [], couverts: [], brutes: [], erreurs: [], perdus: [], grises: [], sautes: [], debords: [], courants: [], liens: [], liensEtrangers: [], sansRaison: [] };
  try {
    for (const cfg of CFGS) for (const page of PAGES.filter((p) => !SEULE || SEULE.includes(p))) {
      const n0 = releve.total;
      if (!nav.isConnected()) nav = await lancer();   // le navigateur tombé sur une page n'emporte pas les suivantes
      try { await parcourir(nav, cfg, page, releve); } catch (e) { releve.erreurs.push(`${cfg.nom} · ${page} : le parcours a levé — ${String(e && e.message).slice(0, 300)}`); }
      console.log(`  · ${cfg.nom} · ${page} : ${releve.total - n0} contrôle(s) touché(s)`);
      // Le relevé est rangé page après page : un banc arrêté en route (machine chargée) garde ce qu'il a touché.
      try { fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(path.join(SORTIE, 'releve.json'), JSON.stringify(Object.assign({ partiel: true }, releve), null, 1)); } catch (_) {}
    }
    if (LANGUES) for (const langue of ['en', 'es', 'it', 'de']) for (const page of PAGES.filter((p) => !SEULE || SEULE.includes(p))) {
      const t = await session(nav, { cle: 'tel-' + langue, nom: '390 ' + langue, largeur: 390, hauteur: 844, mobile: true, langue }, page);
      releve.brutes.push(...(await t.pg.evaluate(() => window.__banc.brutes())).map((b) => `390 ${langue} · ${page} : ${b}`));
      for (const er of t.erreurs) releve.erreurs.push(`390 ${langue} · ${page} ⇒ ${er}`);
      try { await t.pg.screenshot({ path: path.join(SORTIE, `tel-${langue}-${page}.png`) }); } catch (_) {}
      await t.fermer();
    }
  } finally { await nav.close(); }
  for (const k of ['morts', 'muets', 'leves', 'formes', 'petits', 'couverts', 'brutes', 'erreurs', 'perdus', 'debords', 'liensEtrangers', 'sansRaison']) releve[k] = Array.from(new Set(releve[k]));
  try { fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(path.join(SORTIE, 'releve.json'), JSON.stringify(releve, null, 1)); } catch (_) {}
  console.log(`\n${releve.total} contrôles recensés (${releve.grises.length} grisés, ${releve.sautes.length} écartés et dits, ${releve.gestes.length} touchés)`);
  const L = (l) => (l.length ? `${l.length} :\n      · ` + l.slice(0, 40).join('\n      · ') : '');
  dit(releve.total > 0 && releve.gestes.length > 0, 'le panneau s’ouvre et des contrôles sont touchés');
  dit(releve.morts.length === 0, 'aucun contrôle MORT (chaque toucher produit un effet)', L(releve.morts));
  dit(releve.muets.length === 0, 'aucun message MUET (le fond répond à tout ce que le panneau envoie)', L(releve.muets));
  dit(releve.leves.length === 0, 'aucun gestionnaire du fond ne LÈVE', L(releve.leves));
  dit(releve.formes.length === 0, 'aucune FORME de message refusée par le fond', L(releve.formes));
  dit(releve.sansRaison.length === 0, 'aucun refus du fond SANS raison ni code (le panneau a toujours quoi dire)', L(releve.sansRaison));
  dit(releve.erreurs.length === 0, 'aucune erreur de page', L(releve.erreurs));
  dit(releve.petits.length === 0, 'cibles ≥ 44 px', L(releve.petits));
  dit(releve.couverts.length === 0, 'aucun contrôle recouvert', L(releve.couverts));
  dit(releve.brutes.length === 0, 'aucune clé de traduction brute, ni « undefined », ni « NaN »', L(releve.brutes));
  dit(releve.debords.length === 0, 'rien ne déborde en largeur', L(releve.debords));
  dit(releve.liensEtrangers.length === 0, `les liens (${new Set(releve.liens).size}) ne mènent qu’à VRM, au site de l’onglet ou à un transporteur`, L(releve.liensEtrangers));
  dit(releve.perdus.length === 0, 'chaque contrôle recensé se retrouve pour être touché', L(releve.perdus));
  console.log(`\n${ko ? '❌' : '✅'} tout toucher : ${ok} bon(s), ${ko} défaut(s) — relevé : ${path.join(SORTIE, 'releve.json')}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
