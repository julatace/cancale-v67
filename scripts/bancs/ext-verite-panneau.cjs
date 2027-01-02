// ════════════════════════════════════════════════════════════════════════════
//  scripts/bancs/ext-verite-panneau.cjs — LE PANNEAU DIT LA MÊME CHOSE PARTOUT, ET RIEN NE SAUTE (vérification du 1er janvier)
//  Le vrai panneau et le vrai fond (`_pont-panneau.cjs`), données inventées (celles d'`ext-tour-complet`). Rien ne sort.
//   V1 le contour d'un N° tient dans sa pastille (il entourait toute la liste) ;   V2 chaque groupe de Ventes dit le nombre de son onglet ;
//   V3 les automatismes allumés : le même nombre sur l'Accueil, Paramètres et Automatisations ;   V4 la colonne ne bouge pas d'une page à l'autre ;
//   V5 un groupe d'une vente n'a pas de vide sous elle ;   V6 Paramètres : pas de « — » là où il n'y a rien à lire ;
//   V7 Gestion sans offre lue : la raison ET « Réessayer », qui relit ;   V8 au téléphone, pas de volet « Choisis une conversation » sous la liste ;
//   V9 au téléphone, le prix d'une annonce est aligné à droite et son état ne sort pas de la ligne.
//   V10 le transporteur d'un colis à retirer est nommé et dessiné par la règle de l'app (`cleTransp`), jamais son code brut.
//   V11 une sous-page de réglage dit son titre, « × » à sa place ;   V12 sa première ligne ne colle pas au bord.
//   V13 « Passer » du prix plancher bascule ;   V14 une période plus récente que le dernier envoi de VRM n'est pas « 0 » mais « — », avec la date.
//   V19 idem quand VRM a envoyé le jour même, avant la vente déjà lue par le panneau.
//   V15 Comptabilité : jamais « au moins 0,00 € » ni « 0 ventes », et l'année dite sur « Vendu » et « Reçu » ;   V16 offre Gratuit : la carte d'offre tient toute la largeur ;   V17 : aucun choix coupé (« Anti-… ») ;   V18 au téléphone, l'âge de la lecture en entier.
//  Preuve : BANC_EXT=<arbre d'avant>/vinted-sync-extension ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const P = require('./_pont-panneau.cjs'), { lignesDe, vrmDe, calme } = require('./ext-tour-complet.cjs');
const { basketSvg } = require('./_basket-svg.cjs');
let ok = 0, ko = 0; const dit = (b, q, d) => { if (b) { ok++; console.log('  ✅ ' + q); } else { ko++; console.log(`  ❌ ${q} — ${JSON.stringify(d)}`); } };
const R = 'document.getElementById("vrm-badge").shadowRoot';

async function gratuit(nav) {
  const T0 = Date.now(), abo = await vrmDe('gratuit'); let m = null;
  m = await P.monde({ vrm: async (q) => (q.mode === 'abonnement' ? abo : m ? m.sv.vrm(q) : null), lignes: lignesDe('gratuit', T0), store: { vrmApparence: 'sombre', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
  const t = await P.ouvrir(nav, m, { largeur: 390, hauteur: 2200, mobile: true, orion: false, scheme: 'dark', robot: true, complet: true, images: (u) => basketSvg(u) });
  try { await t.montrer(); await calme(t.pg);
    const v = await t.pg.evaluate(`(() => { const b = ${R}.querySelector('.mz > [data-offres-vitrine].vt6-l'), a = ${R}.querySelector('.mz > .mz-c'); if (!b || !a) return null; const x = b.getBoundingClientRect(), y = a.getBoundingClientRect(); return [x.left - y.left, x.right - y.right].map(Math.round); })()`);
    dit(v && v.every((x) => Math.abs(x) <= 1), 'V16 390 : offre Gratuit, la carte « Avec Starter » est aussi large que les autres', v);
  } finally { await t.fermer(); }
}
// V19 : VRM a envoyé ses chiffres ce matin, AVANT la vente que le panneau a déjà lue (« Vendu aujourd'hui · 1 vente ») ⇒ « — », jamais « 0, aucune vente ».
async function retard(nav, w) {
  const T0 = Date.now(), abo = await vrmDe('plein'), L = lignesDe('plein', T0); let m = null; const min = new Date(); min.setHours(0, 0, 0, 0);
  L.vrm_gestion.at = T0 - 7 * P.MIN; L.vrm_gestion.s.v = L.vrm_gestion.s.v.filter((x) => x[0] * 1000 < min.getTime());
  m = await P.monde({ vrm: async (q) => (q.mode === 'abonnement' ? abo : m ? m.sv.vrm(q) : null), lignes: L, store: { vrmApparence: 'sombre', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
  const t = await P.ouvrir(nav, m, { largeur: w, hauteur: 1000, mobile: w < 600, orion: false, scheme: 'dark', robot: true, complet: true, images: (u) => basketSvg(u) });
  const lire = (f, a) => t.pg.evaluate(`(${f})(${R}, ${JSON.stringify(a === undefined ? null : a)})`);
  const plage = async (j) => { await lire((r, j) => { if (!r.querySelector('[data-ge-du]')) r.querySelector('[data-ge-dates]').click(); for (const q of ['du', 'au']) { const e = r.querySelector(`[data-ge-${q}]`); e.value = j; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } r.querySelector('[data-ge-plage-ok]').click(); }, j); await calme(t.pg);
    return lire((r) => { const e = r.querySelector('[data-ge-vide]'), v = r.querySelector('[data-vj]'); const g = e && e.querySelector('.ge-gr'); return e && { gros: g ? g.textContent : e.getAttribute('data-ge-vide') === 'zero' ? '0' : '', vendu: v && v.getAttribute('data-vj'), texte: e.textContent }; }); };
  try { await t.montrer(); await calme(t.pg);
    await lire(async (r) => { const b = () => [...r.querySelectorAll('[data-onglet-b="statistiques"]')].find((x) => x.getClientRects().length); if (!b()) { r.querySelector('[data-vx-plus]').click(); await new Promise((f) => setTimeout(f, 250)); } b().click(); }); await calme(t.pg);
    const d = new Date(), a = await plage(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`), b = await plage('2020-02-03');
    dit(a && Number(a.vendu) > 0 && a.gros === '—', `V19 ${w} : une vente lue après l'envoi de VRM ⇒ aujourd'hui dit « — », jamais « 0 »`, a);
    dit(b && b.gros === '0', `V19 ${w} : une période passée sans vente reste « 0 »`, b);
  } finally { await t.fermer(); }
}
// V21 : les achats mettent PLUS de 4 s. Tenus jusqu'à ce qu'on les lâche : leur rangée est déjà dans « À faire » ; une fois lus (un colis, puis
//   aucun), rien de ce qui suit ne bouge. V22 : Statistiques et Comptabilité disent leur portée. V23 : « Automatisations » est dans « Plus » à 390.
async function lents(nav, w, colis, langue) {
  const T0 = Date.now(), abo = await vrmDe('plein'), L = lignesDe('plein', T0); let m = null;
  m = await P.monde({ vrm: async (q) => (q.mode === 'abonnement' ? abo : m ? m.sv.vrm(q) : null), lignes: L, store: { vrmApparence: 'sombre', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
  let lacher; const tenu = new Promise((ok) => { lacher = ok; }), env = m.f.envoyer;   // la réponse du fond, TENUE
  m.f.envoyer = async (q, s) => { const r = await env.call(m.f, q, s); if (!q || q.action !== 'carteAchats' || !r) return r;
    if (!colis) { for (const g of r.groupes || []) g.achats = (g.achats || []).filter((y) => y.etat !== 'relais'); if (r.retraits) r.retraits = Object.assign({}, r.retraits, { liste: [] }); } await tenu; return r; };
  const t = await P.ouvrir(nav, m, { largeur: w, hauteur: 1400, mobile: w < 600, orion: false, scheme: 'dark', langue: langue || 'fr', robot: true, complet: true, images: (u) => basketSvg(u) });
  const lire = (f, a) => t.pg.evaluate(`(${f})(${R}, ${JSON.stringify(a === undefined ? null : a)})`);
  try {
    const mesure = () => lire((r) => { const af = r.querySelector('[data-mz-afaire]'), b = (e) => e && Math.round(e.getBoundingClientRect().top + (r.querySelector('.corps6') || {}).scrollTop); return { lignes: af ? [...af.querySelectorAll('[data-mz-faire]')].map((x) => x.getAttribute('data-mz-faire') + '@' + b(x)) : null, suite: [...r.querySelectorAll('[data-mz-afaire] ~ *')].map(b), vu: af && af.nextElementSibling ? getComputedStyle(af.nextElementSibling).visibility : '' }; });
    await t.montrer(); await t.pg.waitForTimeout(5200); const a = await mesure(); lacher(); await t.pg.waitForTimeout(500); const b = await mesure();
    const X = `V21 ${w} : achats lus en plus de 4 s (${colis ? 'un colis' : 'aucun colis'})`;
    dit(a.lignes && a.lignes.some((x) => /^achats-lecture@/.test(x)) && a.vu !== 'hidden', `${X}, leur rangée est déjà là et la page est montrée`, a);
    dit(b.lignes && b.lignes.some((x) => (colis ? /^retirer@/ : /^achats-aucun@/).test(x)), `${X}, la rangée dit ce qui a été lu`, b.lignes);
    dit(a.suite.length > 2 && JSON.stringify(a.suite) === JSON.stringify(b.suite), `${X}, rien ne bouge dessous`, { avant: a.suite, apres: b.suite });
    if (!colis) return;
    for (const k of ['statistiques', 'comptabilite']) { await lire(async (r, k) => { const b = () => [...r.querySelectorAll(`[data-onglet-b="${k}"]`)].find((x) => x.getClientRects().length); if (!b()) { r.querySelector('[data-vx-plus]').click(); await new Promise((f) => setTimeout(f, 250)); } b().click(); }, k); await calme(t.pg);
      const p = await lire((r) => { const e = r.querySelector('[data-ge-portee]'), q = e && e.getBoundingClientRect(), g = r.querySelector('.ge9'); return e && { t: e.textContent, vu: q.height > 10 && q.top < 400, tete: [...g.children].filter((x) => x.tagName !== 'STYLE')[0] === e }; });
      const att = k === 'comptabilite' ? { fr: /^Tous tes comptes/, en: /^All your accounts/, es: /^Todas tus cuentas/, it: /^Tutti i tuoi account/, de: /^Alle deine Konten/ } : { fr: /^Seulement ce compte : /, en: /^Only this account: |^This account only: /, es: /^Solo esta cuenta: /, it: /^Solo questo account: /, de: /^Nur dieses Konto: / };
      dit(p && p.vu && p.tete && att[langue || 'fr'].test(p.t), `V22 ${w} ${langue || 'fr'} ${k} : la portée en tête (${k === 'comptabilite' ? 'une seule déclaration, tous les comptes' : 'le seul compte de l’onglet'})`, p); }
    if (w < 600) { const q = await lire(async (r) => { r.querySelector('[data-vx-plus]').click(); await new Promise((f) => setTimeout(f, 300)); const b = [...r.querySelectorAll('[data-vx-plus-feuille] [data-onglet-b="automatisations"]')].find((x) => x.getClientRects().length); if (!b) return null; const h = b.getBoundingClientRect().height; b.click(); await new Promise((f) => setTimeout(f, 400)); return { h, page: r.querySelector('.vx6').getAttribute('data-page') }; });
      dit(q && q.h >= 44 && q.page === 'automatisations', `V23 ${w} : « Automatisations » s'ouvre directement de « Plus »`, q); }
  } finally { await t.fermer(); }
}
async function jouer(nav, w, sansOffre) {
  const T0 = Date.now(), abo = await vrmDe('plein'), tel = w < 600; let m = null, coupe = !!sansOffre;
  const L = JSON.parse(JSON.stringify(lignesDe('plein', T0)).replace(/"Mondial Relay"/g, '"MONDIAL"'));
  L.vrm_gestion.at = T0 - 3 * P.J; L.vrm_gestion.s.v = L.vrm_gestion.s.v.filter((x) => x[0] * 1000 < T0 - 3 * P.J);
  m = await P.monde({ vrm: async (q) => (q.mode === 'abonnement' ? (coupe ? { reseau: true } : abo) : m ? m.sv.vrm(q) : null), lignes: L, store: { vrmApparence: 'sombre', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
  const t = await P.ouvrir(nav, m, { largeur: w, hauteur: tel ? 1500 : 1000, mobile: tel, orion: false, scheme: 'dark', robot: true, complet: true, images: (u) => basketSvg(u) });
  const lire = (f, a) => t.pg.evaluate(`(${f})(${R}, ${JSON.stringify(a === undefined ? null : a)})`);
  const page = async (k) => { await lire(async (r, k) => { const b = () => [...r.querySelectorAll(`[data-onglet-b="${k}"]`)].find((x) => x.getClientRects().length); if (!b()) { const q = r.querySelector('[data-vx-plus]'); if (q) { q.click(); await new Promise((f) => setTimeout(f, 250)); } } const x = b(); if (x) x.click(); }, k); await calme(t.pg); };
  try {
    await t.montrer(); await calme(t.pg);
    if (sansOffre) {
      await page('statistiques');
      const v = await lire((r) => { const b = r.querySelector('.corps6 [data-of9-relire]'); return { bouton: !!(b && b.getClientRects().length), texte: r.querySelector('.corps6').innerText.trim().slice(0, 120) }; });
      dit(v.bouton, `V7 ${w} : offre pas lue ⇒ la raison et « Réessayer »`, v);
      if (v.bouton) { coupe = false; await lire((r) => r.querySelector('.corps6 [data-of9-relire]').click()); let q = false; for (let i = 0; i < 16 && !q; i++) { await t.pg.waitForTimeout(250); q = await lire((r) => !!r.querySelector('.ge9')); } dit(q, `V7 ${w} : « Réessayer » relit l'offre tout de suite (avant l'essai automatique des 10 s), les statistiques s'ouvrent`, q); }
      return;
    }
    const haut = (r) => { const s = r.querySelector('.side6 [data-ch12-ouvrir]'); return s ? Math.round(s.getBoundingClientRect().y) : null; };
    const h1 = await lire(haut), nAcc = await lire((r) => r.querySelectorAll('[data-mz-auto][data-on="oui"]').length);
    await page('annonces'); const h2 = await lire(haut);
    if (!tel) dit(h1 != null && h1 === h2, 'V4 1512 : la colonne garde sa place entre Accueil et Annonces', [h1, h2]);
    if (!tel) { await t.pg.setViewportSize({ width: 1512, height: 700 }); await calme(t.pg);
      const c = await lire((r) => { const v = r.querySelector('.side6 > .vj6'); if (!v) return -1; const q = v.getBoundingClientRect(); return [...r.querySelectorAll('.side6 [data-onglet-b]')].filter((b) => { const x = b.getBoundingClientRect(); return !v.contains(b) && x.height && x.top < q.bottom - 1 && x.bottom > q.top + 1; }).length; });
      dit(c === 0, 'V4 1512×700 : « Vendu aujourd’hui » ne recouvre aucune entrée du menu', c); await t.pg.setViewportSize({ width: 1512, height: 1000 }); await calme(t.pg); }
    const n = await lire((r) => [...r.querySelectorAll('.table6 .num5')].filter((e) => e.getClientRects().length).map((e) => { const b = getComputedStyle(e, '::before'), q = e.getBoundingClientRect(); return b.position === 'absolute' && b.content !== 'none' ? [Math.round(parseFloat(b.width) - q.width), Math.round(parseFloat(b.height) - q.height)] : [0, 0]; }));
    dit(n.length > 0 && n.every((x) => x[0] <= 1 && x[1] <= 1), `V1 ${w} : le contour d'un N° tient dans sa pastille`, n.slice(0, 3));
    if (tel) { const p = await lire((r) => [...r.querySelectorAll('.table6 .rangs > li')].map((li) => { const q = li.getBoundingClientRect(), b = li.querySelector('.cel6[data-col="prix"] b').getBoundingClientRect(), g = document.createRange(), s = li.querySelector('.cel6[data-col="statut"]'); if (s) g.selectNodeContents(s); return [Math.round(q.right - b.right), s && s.getClientRects().length ? Math.round(q.right - g.getBoundingClientRect().right) : 99]; }));
      dit(p.length > 0 && p.every((x) => x[0] === p[0][0] && x[1] >= 0), 'V9 390 : prix alignés à droite, état dans la ligne', p); }
    await page('ventes');
    const g = await lire((r) => ({ groupes: Object.fromEntries([...r.querySelectorAll('h3[data-gv9]')].map((h) => [h.dataset.gv9, Number(h.querySelector('span').textContent)])), onglets: Object.fromEntries([...r.querySelectorAll('[data-ven-filtre]')].map((b) => [b.getAttribute('data-ven-filtre'), Number((b.textContent.match(/(\d+)\s*$/) || [])[1])])),
      vides: [...r.querySelectorAll('ul[data-gv9]')].map((u) => Math.round(u.getBoundingClientRect().bottom - u.lastElementChild.getBoundingClientRect().bottom)) }));
    const diff = Object.entries(g.groupes).filter(([k, v]) => g.onglets[k] !== v);
    dit(Object.keys(g.groupes).length >= 3 && !diff.length, `V2 ${w} : chaque groupe de Ventes a le nombre de son onglet`, { diff, onglets: g.onglets });
    dit(g.vides.every((v) => v <= 2), `V5 ${w} : aucun vide sous la dernière vente d'un groupe`, g.vides);
    await page('achats');
    const tr = await lire((r) => { const c = r.querySelector('.cc11'); return c ? { texte: (c.querySelector('.cc11-s') || {}).textContent, logo: !c.querySelector('header .cc11-pin') } : null; });
    dit(tr && /^Mondial Relay/.test(tr.texte) && tr.logo, `V10 ${w} : « MONDIAL » s'écrit « Mondial Relay », avec son logo`, tr);
    if (tel) { await page('messages'); const v = await lire((r) => { const x = r.querySelector('.volet5 > .vide5'); return !!(x && x.getClientRects().length); }); dit(!v, 'V8 390 : pas de volet vide sous la liste des messages', v); }
    await page('parametres');
    const s = await lire((r) => ({ auto: (r.querySelector('.pm17-a small') || {}).textContent, tirets: [...r.querySelectorAll('.pm17-t .pm17-v')].filter((x) => x.getClientRects().length && x.textContent.trim() === '—').length }));
    dit(s.tirets === 0, `V6 ${w} : aucune tuile « — » sans rien à lire`, s);
    const sous = [];
    for (const k of ['pausetout', 'cadence', 'exclus', 'serveur']) {
      await page('parametres'); await lire((r, k) => { const b = [...r.querySelectorAll(`[data-par-sous-b="${k}"]`)].find((x) => x.getClientRects().length); if (b) b.click(); }, k); await calme(t.pg);
      sous.push(await lire((r, k) => { const h = r.querySelector('.tete6 h1'), x = r.querySelector('.tete6 .fermer').getBoundingClientRect(), g = r.querySelector('[data-par-sous] .grp5'), y = g.getBoundingClientRect().y;
        const e = [...g.children].filter((c) => c.getClientRects().length).map((c) => c.getBoundingClientRect().y + parseFloat(getComputedStyle(c).paddingTop)).sort((a, b) => a - b)[0], b = h.getBoundingClientRect();
        return { k, titre: b.width > 40 && h.scrollWidth <= h.clientWidth + 1, ligne: Math.abs((x.y + x.bottom) / 2 - (b.y + b.bottom) / 2) < 12, droite: innerWidth - x.right < 40, bord: Math.round(e - y) }; }, k));
    }
    dit(sous.every((x) => x.titre && x.ligne && x.droite), `V11 ${w} : chaque sous-page de réglage dit son titre en entier, « × » en haut à droite`, sous);
    dit(sous.every((x) => x.bord >= 8), `V12 ${w} : la première ligne d'un réglage ne colle pas au bord de sa carte`, sous.map((x) => x.bord));
    if (w < 600) for (const p of ['annonces', 'achats', 'ventes']) { await page(p);
      const m = await lire((r) => { const b = r.querySelector('.tete6 > .maj6'), s = b.querySelector('span'), cache = getComputedStyle(s).position === 'absolute'; const c = document.createElement('canvas').getContext('2d'), g = getComputedStyle(b); c.font = `${g.fontWeight} ${g.fontSize} ${g.fontFamily}`; const t = cache ? b.dataset.court : s.textContent, place = cache ? b.clientWidth - parseFloat(g.paddingLeft) - parseFloat(g.paddingRight) - b.querySelector('svg').getBoundingClientRect().width - parseFloat(g.columnGap) : s.clientWidth; return { t, large: Math.round(c.measureText(t).width), place: Math.round(place) }; });
      dit(m.large <= m.place + 1, `V18 ${w} ${p} : l'âge de la lecture se lit en entier à côté de « Relier »`, m); }
    if (w > 600) {
      await page('annonces'); await lire((r) => r.querySelector('[data-plancher-un]').click()); await calme(t.pg);
      const pas = await lire((r) => { const e = () => r.querySelector('[data-pm-passer]').getAttribute('aria-pressed'), l = [e()]; r.querySelector('[data-pm-passer]').click(); l.push(e()); r.querySelector('[data-pm-passer]').click(); l.push(e()); return l; });
      dit(pas.join() === 'false,true,false', `V13 ${w} : « Passer » (prix plancher d'un article) bascule à chaque toucher`, pas);
    }
    await page('statistiques'); await lire((r) => { if (!r.querySelector('[data-ge-du]')) r.querySelector('[data-ge-dates]').click(); }); await calme(t.pg);
    await lire((r) => { const d = new Date(), j = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; for (const q of ['du', 'au']) { const e = r.querySelector(`[data-ge-${q}]`); e.value = j; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); } r.querySelector('[data-ge-plage-ok]').click(); }); await calme(t.pg);
    const vd = await lire((r) => { const e = r.querySelector('[data-ge-vide]'); return e && { gros: e.querySelector('.ge-gr').textContent, texte: e.textContent, vrm: !!e.querySelector('a[href*="vrm.center"]') }; });
    dit(vd && vd.gros === '—' && vd.vrm, `V14 ${w} : VRM n'a rien envoyé depuis trois jours ⇒ aujourd'hui dit « — », jamais « 0 vente »`, vd);
    await page('moncompte'); await calme(t.pg);
    const mc = await lire(async (r) => { const L = [...r.querySelectorAll('[data-pg9-comptes] .pg9-l li')], ici = L.filter((x) => !x.querySelector('[data-compte-voir]')), au = L.filter((x) => x.querySelector('[data-compte-voir]')), b = au[0] && au[0].querySelector('button'); const v = { n: L.length, ici: ici.length, autres: au.map((x) => x.querySelector('span:not([aria-hidden])').innerText.trim()), chiffres: au.some((x) => /\d+ |€|achat/i.test(x.innerText)), h: b && b.getBoundingClientRect().height }; if (b) { b.click(); await new Promise((f) => setTimeout(f, 500)); v.choisi = !!r.querySelector('[data-lecture-seule]'); const q = r.querySelector('[data-compte-retour]'); if (q) q.click(); await new Promise((f) => setTimeout(f, 300)); } return v; });
    dit(mc.n >= 2 && mc.ici === 1 && !mc.chiffres && mc.h >= 44 && mc.choisi, `V20 ${w} : Mon compte, l'autre compte n'est qu'un choix (son nom, sans chiffre), et il se choisit`, mc);
    await page('comptabilite');
    const cp = await lire((r) => ({ texte: r.querySelector('.corps6').innerText.replace(/\s+/g, ' '), q: [...r.querySelectorAll('.ge-q4c')].slice(0, 2).map((x) => x.querySelector('span').textContent), an: String(new Date().getFullYear()) }));
    dit(cp.q.length === 0 && cp.texte.includes(cp.an) && !/au moins( ·)? 0,00|0,00 € au moins|\b0 ventes/.test(cp.texte), `V15 ${w} : Comptabilité dit l'année, sans les quatre chiffres de Statistiques, jamais « au moins 0,00 € »`, { q: cp.q, trouve: (cp.texte.match(/.{20}(au moins( ·)? 0,00|0,00 € au moins|\b0 ventes)/) || [])[0] });
    await page('parametres');
    await lire((r) => r.querySelector('.pm17-a').click()); await calme(t.pg);
    const nAut = await lire((r) => Number((r.querySelector('[data-tu17-allumees]') || { getAttribute: () => NaN }).getAttribute('data-tu17-allumees'))), nPar = Number((String(s.auto).match(/\d+/) || [0])[0]);
    dit(nAcc === nAut && nPar === nAut, `V3 ${w} : le même nombre d'automatismes allumés partout`, { accueil: nAcc, parametres: s.auto, automatisations: nAut });
    const coupes = await lire(async (r) => { const att = (ms) => new Promise((f) => setTimeout(f, ms)), vu = (x) => x.getClientRects().length, l = [], ids = [...new Set([...r.querySelectorAll('[data-tu17-ouvrir]')].filter(vu).map((x) => x.getAttribute('data-tu17-ouvrir')))];
      let segs = 0;
      for (const id of ids) { const b = [...r.querySelectorAll(`[data-tu17-ouvrir="${id}"]`)].find(vu); if (!b) continue; b.click(); await att(300); const f = r.querySelector('.tu17-f'); if (!f) { l.push(`${id} : sans feuille`); continue; }
        for (const x of f.querySelectorAll('.vu-seg button')) { if (!vu(x)) continue; segs++; if (x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().right > innerWidth) l.push(`${id} : ${x.textContent.trim()}`); }
        const q = f.querySelector('[data-tu17-fermer]') || [...f.querySelectorAll('button')].find((x) => /ferm/i.test(x.getAttribute('aria-label') || '')); if (q) q.click(); await att(150); }
      return { segs, l }; });
    dit(coupes.segs >= 10 && !coupes.l.length, `V17 ${w} : aucun choix coupé dans les réglages d'automatisation`, coupes);
    dit(!t.erreurs.length, `${w} : aucune erreur de page`, t.erreurs.slice(0, 2));
  } finally { await t.fermer(); }
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  await Promise.all([[1512], [390], [1512, true]].map(([w, s]) => jouer(nav, w, s).catch((e) => dit(false, `${w} : le parcours tient`, e.message))));
  await gratuit(nav).catch((e) => dit(false, 'gratuit : le parcours tient', e.message));
  await Promise.all([1512, 390].map((w) => retard(nav, w).catch((e) => dit(false, `retard ${w} : le parcours tient`, e.message))));
  await Promise.all([[1512, true, 'de'], [390, true, 'fr'], [390, false, 'fr']].map(([w, c, l]) => lents(nav, w, c, l).catch((e) => dit(false, `lents ${w} : le parcours tient`, e.message))));
  await nav.close(); console.log(`\n${ko ? '❌' : '✅'} ext-verite-panneau : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
