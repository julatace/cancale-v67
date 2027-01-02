#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  BANC « FAVORIS ET OFFRES AU TÉLÉPHONE » (31 déc., lot favoris-iphone) — Julien : « tu peux faire beaucoup mieux ».
//  La vraie app, le monde INVENTÉ de _favoris-iphone-monde.cjs (200 favoris, 19 personnes, 12 articles, 2 offres). À 390 tactile :
//   I1 UNE ligne d'état : l'heure du prochain message (celle du serveur) et les envoyés du jour ; elle ouvre le détail ; pause ⇒
//      la raison et « Reprendre » (UNE demande) ; éteint ⇒ « éteints », jamais une heure ;
//   I2 les offres en tête (la plus récente d'abord), Refuser · Contre-offre · Accepter ≥ 44 px ; Accepter DEMANDE, rien ne part ;
//   I3 la liste : aucune personne deux fois, le plus récent d'abord, la 1re rangée au premier écran, tout aligné à 16 px, rien ne
//      déborde, les états prouvés (« A acheté », « A répondu », « Part à » sur LE favori désigné seulement) ;
//   I4 toucher une rangée ouvre la personne et ses articles ; glisser ouvre Exclure et Écrire ; « Écrire » ⇒ la feuille, UNE personne ;
//   I5 « Choisir » : 15 au plus, la barre dit le nombre ; annuler rend tout ;
//   I6 un favori arrive : en tête, avec la lumière « Nouveau » ; liste défilée ⇒ la rangée regardée ne bouge pas (≤ 1 px) ;
//   I7 rouvrir l'app : la liste gardée est là AVANT toute réponse du serveur ; lecture en panne ⇒ elle reste, avec l'heure de la lecture ;
//   I9 les nombres des filtres se somment ; I10 aucun compte eBay au choix sous Vinted ; les observateurs lus sont dans l'onglet eBay ;
//   I8 filtres et recherche ; vide ⇒ une phrase ; aucune erreur de page.
//    BANC_DIST=… BANC_CAPTURE=/tmp/x [FORMES=sombre,clair,mutation] node scripts/bancs/favoris-iphone.cjs [--mutation]
//  --mutation : la même page, une règle cassée dans la page servie (CSS ou DOM) ⇒ SON contrôle rougit.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { creer, attendre, DIST0, DEV } = require('./_favoris-iphone-monde.cjs');
const CAPT0 = process.env.BANC_CAPTURE || '';
const liste = (v, d) => String(process.env[v] || d).split(',').filter(Boolean);
const FORMES = liste('FORMES', 'sombre,clair,mutation');
let CLAIR = false, CAPT = '';
let ok = 0, ko = 0; const rouges = new Set();
const dit = (bon, cle, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${cle} ${quoi}`); } else { ko++; rouges.add(cle); console.log(`  ❌ ${cle} ${quoi}${det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 700) : ''}`); } };
const photo = async (pg, nom) => { if (!CAPT) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, nom + '.png') }).catch(() => {}); };
const clic = (pg, s) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (e) e.click(); return !!e; }, s).catch(() => false);
const LIRE = () => {
  const R = (e) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, d: r.right, b: r.bottom, h: r.height, w: r.width }; };
  const v = document.querySelector('[data-vfi]'); if (!v) return null;
  const et = v.querySelector('[data-vfi-etat]');
  return { etat: et && et.getAttribute('data-vfi-etat'), etatT: et && et.innerText.replace(/\s+/g, ' ').trim(), etatH: et && R(et).h, envoyes: et && et.querySelector('[data-vfi-envoyes]') && et.querySelector('[data-vfi-envoyes]').getAttribute('data-vfi-envoyes'),
    offres: [...v.querySelectorAll('[data-vfi-offre]')].map((o) => ({ prix: o.getAttribute('data-vfi-offre-prix'), y: R(o).y, boutons: [...o.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => ({ t: b.innerText.trim(), h: R(b).h, y: R(b).y, x: R(b).x, d: R(b).d, coupe: b.scrollWidth > b.clientWidth + 1 })) })),
    rangees: [...v.querySelectorAll('[data-vfi-rangee]')].map((r) => ({ cle: r.getAttribute('data-vfi-rangee'), id: r.getAttribute('data-vmf-rangee'), fil: r.getAttribute('data-vfi-fil'), n: Number(r.getAttribute('data-vfi-articles')), neuf: r.getAttribute('data-vrm-nouveau'), t: r.innerText.replace(/\s+/g, ' ').trim(), quand: Number((r.querySelector('[data-fil-quand]') || { getAttribute: () => 0 }).getAttribute('data-fil-quand')), ...R(r) })),
    bords: [...v.querySelectorAll('.vfi-etat, .vfi-carte, .vfi-offre:first-child')].map((e) => Math.round(R(e).x)), droites: [...v.querySelectorAll('.vfi-etat, .vfi-carte')].map((e) => Math.round(innerWidth - R(e).d)),
    filtres: Object.fromEntries([...v.querySelectorAll('[data-vfi-filtre]')].map((b) => [b.getAttribute('data-vfi-filtre'), Number(b.getAttribute('data-vfi-n'))])), hFiltres: [...v.querySelectorAll('[data-vfi-filtre]')].map((b) => R(b).h), filtresD: Math.max(...[...v.querySelectorAll('[data-vfi-filtre]')].map((b) => R(b).d)),
    coupes: [...v.querySelectorAll('[data-vfi-filtre] > span, [data-vfi-rangee] .n-rangee-sous-texte, .vfi-mot')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent), aussi: v.querySelectorAll('.vfi-aussi').length, heures: (v.innerText.match(/\d{1,2}[ \u00a0]?h[ \u00a0]?\d{2}\b/g) || []).length, alertes: [...document.querySelectorAll('[data-alertes-ligne]')].filter((e) => e.getClientRects().length).length,
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth, barre: !!document.querySelector('[data-vmf-barre]'), pied: (v.querySelector('.vfi-pied') || {}).innerText || '' };
};
const defiler = (pg, y) => pg.evaluate((y) => { let x = document.querySelector('[data-vfi-liste]'); while (x && x !== document.body) { const o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) break; x = x.parentElement; } const s = x && x !== document.body ? x : document.scrollingElement; s.scrollTo(0, y); return s.scrollTop; }, y);

const MUTATIONS = {
  I1: { css: '.vfi-etat { height: 96px !important; }' },
  I2: { css: '.vfi-offre { zoom: .6; }' },
  I3: { css: '.vfi-carte { margin-left: 9px !important; }' },
  I9: { js: () => { new MutationObserver(() => { const b = document.querySelector('[data-vfi-filtre="aecrire"]'), t = document.querySelector('[data-vfi-filtre="tous"]'); if (b && t && b.getAttribute('data-vfi-n') !== t.getAttribute('data-vfi-n')) b.setAttribute('data-vfi-n', t.getAttribute('data-vfi-n')); }).observe(document, { childList: true, subtree: true, attributes: true }); } },
  I6: { js: () => { const d = Object.getOwnPropertyDescriptor(Element.prototype, 'scrollTop'); Object.defineProperty(Element.prototype, 'scrollTop', { ...d, set(v) { if (!window.__fige) d.set.call(this, v); } }); } },
  I7: { js: () => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { return String(k).startsWith('vrm_favoris_copie:') ? null : g.call(this, k); }; } },
};
async function jouer(W, mut) {
  const seul = mut || '', veut = (...c) => !seul || c.includes(seul);
  const contexte = async (o) => { const c = await W.contexte({ sombre: !CLAIR, ...o }); if (mut) { const m = MUTATIONS[mut]; if (m.js) await c.addInitScript(m.js); if (m.css) await c.addInitScript((css) => { const f = () => { const s = document.createElement('style'); s.textContent = css; document.documentElement.appendChild(s); }; if (document.documentElement) f(); else document.addEventListener('readystatechange', f, { once: true }); }, m.css); } return c; };
  const pret = (pg) => W.attendreQue(pg, () => { const r = document.querySelector('[data-vmf]'); return r && r.getAttribute('data-vmf-lecture') === 'non' && !r.closest('.vrm-attente-cache, [data-copie-ecran]') && r.querySelector('[data-vfi-rangee], .vfi-vide') ? true : null; }, null, DEV ? 170000 : 60000);
  const lire = (pg) => pg.evaluate(LIRE).catch(() => null);
  if (veut('I1', 'I2', 'I3', 'I4', 'I5', 'I8', 'I9')) {
    W.poser({}); const ctx = await contexte({}); const pg = await W.ouvrir(ctx); await pret(pg);
    await W.attendreQue(pg, () => (document.querySelector('[data-vfi-etat="marche"]') && document.querySelector('[data-vfi-offre] button') ? 1 : null), null, 30000); await attendre(1500);
    const v = (await lire(pg)) || { rangees: [], offres: [], bords: [], droites: [], filtres: {}, hFiltres: [] }; await photo(pg, 'haut');
    const h = new Date(W.SCENE.a), hh = String(h.getHours()).padStart(2, '0'), mm = String(h.getMinutes()).padStart(2, '0');
    dit(v.etat === 'marche' && new RegExp(`${hh}\\D{0,3}${mm}`).test(v.etatT) && Number(v.envoyes) >= 1 && v.etatH <= 52, 'I1', 'UNE ligne : allumés, l\'heure du prochain (celle du serveur), les envoyés', { etat: v.etat, t: v.etatT, h: v.etatH, attendu: hh + ':' + mm });
    dit(v.offres.length === 2 && v.offres[0].prix === '76' && v.offres.every((o) => o.boutons.length === 3 && o.boutons.every((b) => b.h >= 44 && !b.coupe) && Math.max(...o.boutons.map((b) => b.y)) - Math.min(...o.boutons.map((b) => b.y)) < 2), 'I2', 'les offres en tête, trois gestes sur une ligne, 44 px, aucun coupé', v.offres);
    const cles = v.rangees.map((r) => r.cle);
    dit(cles.length >= 10 && new Set(cles).size === cles.length && v.rangees.every((r, i, l) => !i || !r.quand || l[i - 1].quand >= r.quand), 'I3', 'aucune personne deux fois, le plus récent d\'abord', cles.length + ' / ' + new Set(cles).size);
    dit(v.rangees[0] && v.rangees[0].b <= 844 - 60, 'I3', 'la première personne se voit au premier écran, offres comprises', v.rangees[0] && v.rangees[0].y);
    dit(v.bords.length && v.bords.every((x) => x === 16) && v.droites.every((x) => x === 16) && v.deb <= 0 && v.filtresD <= 391 && v.hFiltres.every((x) => x >= 44), 'I3', 'tout s\'aligne à 16 px, rien ne déborde, filtres entiers et ≥ 44 px', { b: v.bords, d: v.droites, deb: v.deb, f: v.filtresD });
    const F = v.filtres; dit(F.tous === F.aecrire + F.envoyes + F.reponses + F.cote && F.tous > 100, 'I9', 'À écrire + Écrits + Réponses + De côté = Tous', F);
    dit(!v.coupes.length && v.aussi > 0, 'I3', 'aucun titre, aucun état, aucun filtre coupé ; « +1 autre article aimé » en toutes lettres (VoiceOver)', v.coupes.slice(0, 4));
    dit(v.heures === 0 && v.alertes === 1, 'I8', 'un seul format d\'heure ; la ligne « À vérifier » une fois, au pied', { h: v.heures, a: v.alertes });
    const part = v.rangees.filter((r) => r.fil === 'part'), suiv = W.TOUS.find((x) => x.cochable);
    dit(part.length === 1 && part[0].id === suiv.id, 'I3', '« Part à » : LE favori désigné par le serveur, seul', part.map((r) => r.id));
    if (!seul || seul === 'I2') {
      await clic(pg, '[data-vfi-offre] [data-agir-accepter]'); const q = await W.attendreQue(pg, () => (document.querySelector('[data-agir-accepter-confirmer]') ? 1 : null), null, 8000); await attendre(500); await photo(pg, 'accepter');
      dit(q && !W.commandes().length, 'I2', 'Accepter demande d\'abord : rien n\'est parti', { q, n: W.commandes().length }); await pg.keyboard.press('Escape'); await attendre(700);
    }
    if (!seul) {
      await clic(pg, '[data-vfi-etat-ouvrir]'); const d = await W.attendreQue(pg, () => { const e = document.querySelector('[data-vfi-feuille-etat]'); return e && e.querySelector('[data-vav]') && e.querySelector('.ro-fav') && e.querySelector('[data-favoris-reglages]') ? 1 : null; }, null, 8000); await attendre(800); await photo(pg, 'etat-ouvert');
      dit(d, 'I1', 'la ligne ouvre le détail : état, réglages, chiffres'); await pg.keyboard.press('Escape'); await attendre(800);
      await clic(pg, '[data-vfi-filtre="reponses"]'); await attendre(400); const rep = await lire(pg); await photo(pg, 'reponses');
      const fils = rep.rangees.map((r) => r.fil).sort().join(); await clic(pg, '[data-vfi-filtre="cote"]'); await attendre(300); const cote = await lire(pg); dit(cote.rangees.length === F.cote && cote.rangees.some((r) => r.fil === 'exclu') && cote.rangees.some((r) => r.fil === 'verifier'), 'I9', '« De côté » : l\'exclu et l\'envoi à vérifier y sont', cote.rangees.map((r) => r.fil).join()); dit(fils === 'accepte,achete,repondu' && rep.filtres.reponses === 3, 'I3', '« A acheté », « A répondu », « Offre acceptée » : les trois prouvés, eux seuls', fils);
      await clic(pg, '[data-vfi-filtre="tous"]'); await attendre(300);
      await pg.fill('[data-vfi-chercher] input, input[data-vfi-chercher]', 'levi').catch(() => {}); await attendre(500); const ch = await lire(pg);
      dit(ch.rangees.length >= 1 && ch.rangees.every((r) => /Levi/.test(r.t)), 'I8', 'la recherche montre l\'article cherché sur chaque personne', ch.rangees.slice(0, 3).map((r) => r.t)); await pg.fill('[data-vfi-chercher] input, input[data-vfi-chercher]', '').catch(() => {}); await attendre(500);
      const plusieurs = (await lire(pg)).rangees.find((r) => r.n > 1); await clic(pg, `[data-vfi-rangee="${plusieurs.cle}"] .n-rangee-corps`);
      const f = await W.attendreQue(pg, () => { const e = document.querySelector('[data-vfi-feuille-personne]'); const l = e ? e.querySelectorAll('[data-vfi-article]').length : 0; return l ? { l, ex: !!e.querySelector('[data-exclure-membre], [data-exclu-membre]') } : null; }, null, 8000); await attendre(800); await photo(pg, 'personne');
      dit(f && f.l === plusieurs.n && f.ex, 'I4', 'toucher ouvre la personne : chacun de ses articles, et « Exclure »', { f, n: plusieurs.n }); await pg.keyboard.press('Escape'); await attendre(800);
      const g = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-vfi-rangee]')].find((x) => x.getAttribute('data-vfi-fil') === 'rien'); const c = r.querySelector('.n-rangee-corps'), b = c.getBoundingClientRect(), y = b.top + 20; const ev = (t, x, k) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true, button: 0 })); ev('pointerdown', 300); for (let x = 290; x >= 150; x -= 20) ev('pointermove', x); ev('pointerup', 150); return r.getAttribute('data-vmf-rangee'); });
      await attendre(500); await photo(pg, 'glisser'); const a = await pg.evaluate(() => [...document.querySelectorAll('[data-vfi-rangee][data-n-ouverte] [data-n-action]')].map((b) => b.getAttribute('data-n-action')).join());
      dit(a === 'exclure,ecrire', 'I4', 'glisser une rangée : Exclure, Écrire', a); await clic(pg, '[data-vfi-rangee][data-n-ouverte] [data-n-action="ecrire"]');
      const e1 = await W.attendreQue(pg, () => { const e = document.querySelector('[data-fc-feuille-ecrire]'); return e ? e.getAttribute('data-fc-feuille-ecrire') : null; }, null, 8000); await attendre(700); await photo(pg, 'ecrire');
      dit(e1 === '1' && !W.commandes().length, 'I4', '« Écrire » ouvre la feuille pour UNE personne ; rien n\'est parti', { e1, g }); await pg.keyboard.press('Escape'); await attendre(900);
      dit(!(await lire(pg)).barre, 'I4', 'feuille refermée : personne ne reste choisi', '');
      await clic(pg, '[data-vfi-choisir="non"]'); await attendre(300); await clic(pg, '[data-vmf-tout-cocher="oui"]'); await attendre(500); await photo(pg, 'choisir');
      const s = await pg.evaluate(() => ({ n: document.querySelector('[data-vmf-envoyer]') && document.querySelector('[data-vmf-envoyer]').getAttribute('data-vmf-envoyer'), c: document.querySelectorAll('[data-vfi-rangee] input:checked').length }));
      const max = Math.min(15, v.filtres.aecrire); dit(Number(s.n) === max && s.c === max, 'I5', `« Tout choisir » : une fois chaque personne, 15 au plus (${max})`, s);
      await clic(pg, '[data-vfi-choisir="oui"]'); await attendre(400); dit(!(await lire(pg)).barre && !(await pg.$('[data-vfi-rangee] input')), 'I5', '« Annuler » rend la liste', '');
      await clic(pg, '[data-vfi] [data-cc-bouton]'); await attendre(900); await photo(pg, 'comptes');
      // (1er janv. 2027, Julien : « sur Vinted, j'ai la possibilité de sélectionner un compte eBay, c'est pas normal ») Favoris est un onglet de Vinted :
      // plus de compte eBay ici. Ses observateurs se lisent dans l'onglet eBay (total et annonce par annonce).
      const cc = await pg.evaluate(() => ({ v: document.querySelectorAll('[data-vfi] [data-cc-choix], [data-cc-groupe="vinted"] [data-cc-choix], [data-cc-choix]').length, e: !!document.querySelector('[data-cc-groupe="ebay"]') || [...document.querySelectorAll('[data-cc-choix]')].some((x) => /ebay/i.test(x.innerText)) }));
      dit(cc.v >= 2 && !cc.e, 'I10', 'le choix du compte : Vinted seulement', cc); await pg.keyboard.press('Escape'); await attendre(700);
      const pe = await W.ouvrir(ctx, '/?tab=plat_ebay&section=annonces'); const vus = await W.attendreQue(pe, () => { const t = [...document.querySelectorAll('.ro-eba-obs, .ebv-sous, [data-ebay-etat]')].map((x) => x.textContent).join(' | '); return /\b12\b/.test(t) && /\b7\b/.test(t) ? t.slice(0, 300) : null; }, null, 30000); await photo(pe, 'ebay');
      dit(!!vus, 'I10', 'eBay : les observateurs lus (12 et 7) se lisent dans SON onglet, annonce par annonce', await pe.evaluate(() => document.body.innerText.slice(0, 400)).catch(() => '')); await pe.close();
      dit(!W.erreurs.length, 'I8', 'aucune erreur de page', W.erreurs.slice(0, 2));
    }
    await ctx.close();
  }
  if (!seul) for (const [auto, veutE] of [['pause', 'arret'], ['eteint', 'eteint']]) {
    W.poser({ auto, offres: false }); W.postes = []; const ctx = await contexte({}); const pg = await W.ouvrir(ctx); await pret(pg);
    await W.attendreQue(pg, (x) => (document.querySelector(`[data-vfi-etat="${x}"]`) ? 1 : null), veutE, 20000); await attendre(900); const v = await lire(pg); await photo(pg, auto);
    dit(v && v.etat === veutE && !v.rangees.some((r) => r.fil === 'part'), 'I1', `${auto} : dit tel quel, aucune heure de départ`, v && v.etatT);
    if (auto === 'pause') { await clic(pg, '[data-vav-reprendre]'); await attendre(1200); dit(W.postes.length === 1 && W.postes[0].action === 'auto_pause' && W.postes[0].pause === false, 'I1', '« Reprendre » : UNE demande', W.postes); }
    await ctx.close();
  }
  if (!seul) {
    W.poser({ ordi: 'absent' }); const ctx = await contexte({}); const pg = await W.ouvrir(ctx); await pret(pg); await W.attendreQue(pg, () => (document.querySelector('[data-vfi-offre] button') && document.querySelector('[data-vmf]').getAttribute('data-vmf-porte') !== 'ok' && document.querySelector('[data-vmf]').getAttribute('data-vmf-porte') !== 'lecture' ? 1 : null), null, 30000); await attendre(1500); await photo(pg, 'sans-extension');
    await clic(pg, '[data-vfi-offre] [data-agir-accepter]'); await attendre(500); const r = await pg.evaluate(() => ({ off: [...document.querySelectorAll('[data-vfi-offre]:first-child button')].filter((b) => b.getClientRects().length).map((b) => b.getAttribute('aria-disabled') === 'true' || b.disabled), dit: !!document.querySelector('[data-vfi-offre] [data-agir-offre-raison]'), q: !!document.querySelector('[data-agir-accepter-confirmer]') }));
    dit(r.off.length >= 2 && r.off.every(Boolean) && r.dit && !r.q && !W.commandes().length, 'I2', 'extension pas connectée : gestes éteints, la raison dite, rien n\'est parti', r); await ctx.close();
  }
  if (!seul) { W.poser({ vide: true, offres: false }); const ctx = await contexte({}); const pg = await W.ouvrir(ctx); await pret(pg); await attendre(1200); await photo(pg, 'vide'); const t = await pg.evaluate(() => { const e = document.querySelector('.vfi-vide'); return e ? e.innerText.trim() : ''; }); dit(t && !/\b0\b/.test(t), 'I8', 'vide : une phrase, aucun zéro', t); await ctx.close(); }
  // I11 (1er janv. 2027) le compte ouvert n'a aucun favori, un autre compte est essayé (réponse retenue 2,5 s) : gris, puis UN état. Jamais
  // « aucun favori », puis gris, puis autre chose.
  if (veut('I11')) for (const cas of ['rien nulle part', 'un autre compte en a']) {
    W.poser({ vide: true, offres: false, autreLent: 2500, ...(cas === 'un autre compte en a' ? { autreListe: W.desFavoris(12) } : {}) });
    const ctx = await contexte({}); await ctx.addInitScript(() => { const L = window.__etats = []; setInterval(() => { const vu = (q) => [...document.querySelectorAll(q)].some((e) => e.getClientRects().length && !e.closest('[data-copie-ecran], #vrm-apercu, #vrm-demarrage')); const e = vu('[data-vfi-rangee]') ? 'liste' : vu('.vfi-vide') ? 'vide' : vu('[data-vfi-squelette]') ? 'gris' : ''; if (e && L[L.length - 1] !== e) L.push(e); }, 16); });
    const pg = await W.ouvrir(ctx); const fin = cas === 'rien nulle part' ? 'vide' : 'liste'; await W.attendreQue(pg, (f) => (window.__etats || []).includes(f) ? true : null, fin, 30000); await attendre(4500);
    const L = await pg.evaluate(() => window.__etats); dit(L.join(' > ') === 'gris > ' + fin, 'I11', `${cas} : une seule transition (gris > ${fin})`, L); await ctx.close();
  }
  if (veut('I6')) {
    W.poser({ offres: false }); const ctx = await contexte({}); const pg = await W.ouvrir(ctx); await pret(pg); await attendre(3500);
    const relire = () => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:exclus-change')));
    await defiler(pg, 1100); await attendre(500); const avant = (await lire(pg)).rangees.find((r) => r.y > 180 && r.y < 700);
    if (mut) await pg.evaluate(() => { window.__fige = true; });
    W.nouveau(); await relire(); await W.attendreQue(pg, () => (document.querySelector('[data-vmf-rangee^="neuf"]') ? 1 : null), null, 9000); await attendre(700);
    const apres = (await lire(pg)).rangees.find((r) => r.cle === avant.cle); await photo(pg, 'nouveau-defile');
    dit(apres && Math.abs(apres.y - avant.y) <= 1, 'I6', 'liste défilée : la rangée regardée ne bouge pas', { avant: avant && avant.y, apres: apres && apres.y });
    if (!mut) { dit(await clic(pg, '[data-vfi-dessus]'), 'I6', '« Nouveaux favoris » ramène en haut'); await attendre(1300); const v = await lire(pg); await photo(pg, 'nouveau');
      dit(/^neuf/.test(v.rangees[0].id) && v.rangees[0].neuf && v.rangees[0].y > 0 && v.rangees[0].y < 700, 'I6', 'le nouveau favori est en tête, avec la lumière « Nouveau »', v.rangees[0]); }
    await ctx.close();
  }
  if (veut('I7')) {
    W.poser({ offres: false }); const ctx = await contexte({}); let pg = await W.ouvrir(ctx); await pret(pg); await attendre(3000); const n0 = (await lire(pg)).filtres.tous; await pg.close();
    let libere; W.SCENE.tenir = new Promise((r) => { libere = r; });
    // (1er janv.) La copie d'écran générale (src/CopieEcran.jsx, annoncée comme telle) passe d'abord : c'est la liste VIVANTE qui est jugée ici, serveur toujours tenu.
    pg = await W.ouvrir(ctx); const vu = await W.attendreQue(pg, () => (!document.querySelector('[data-copie-ecran] [data-vfi-rangee]') && document.querySelectorAll('[data-vfi-rangee]').length > 5 ? 1 : null), null, 25000); const v = await lire(pg);
    dit(vu && v && v.filtres.tous === n0 && !v.rangees.some((r) => r.fil === 'part'), 'I7', 'rouvert : la liste gardée se voit AVANT toute réponse, sans rien promettre', { vu, part: v && v.rangees.filter((r) => r.fil === 'part').slice(0, 2), n: v && v.filtres, n0 });
    if (!mut) { W.SCENE.panne = true; libere(); await W.attendreQue(pg, () => (/\d\d:\d\d/.test((document.querySelector('.vfi-pied') || {}).innerText || '') ? 1 : null), null, 9000); const p = await lire(pg); await photo(pg, 'panne'); dit(p.rangees.length > 5 && /\d\d:\d\d/.test(p.pied), 'I7', 'lecture en panne : la liste reste, l\'heure de SA lecture est dite', p.pied); } else libere();
    await ctx.close();
  }
}
(async () => {
  const W = await creer(); console.log(`app ${DEV || DIST0}`);
  try {
    if (process.argv.includes('--mutation')) FORMES.splice(0, FORMES.length, 'mutation');
    for (const f of ['sombre', 'clair']) if (FORMES.includes(f)) { CLAIR = f === 'clair'; CAPT = CAPT0 ? path.join(CAPT0, f) : ''; console.log(`\n── 390 ${f}`); await jouer(W, ''); }
    if (FORMES.includes('mutation')) { CLAIR = false; CAPT = ''; const g = [ok, ko]; let faux = 0;
      for (const m of Object.keys(MUTATIONS).filter((x) => !process.env.MUT || x === process.env.MUT)) { rouges.clear(); console.log(`\n── mutation ${m}`); await jouer(W, m); if (!rouges.has(m)) { faux++; console.log(`  ❌ la mutation ${m} passe inaperçue`); } }
      ok = g[0] + Object.keys(MUTATIONS).length - faux; ko = g[1] + faux; console.log(faux ? `\n${faux} mutation(s) inaperçue(s).` : '\nToutes les mutations rougissent.'); }
  } finally { await W.fermer(); }
  console.log(`\n${ok} verts, ${ko} rouges.`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
