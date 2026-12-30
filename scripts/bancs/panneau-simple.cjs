// ════════════════════════════════════════════════════════════════════════════
//  BANC — le panneau simple (12 déc., décisions de Julien)
//
//  « Pratique, pas chiant » (§2.10) appliqué au panneau de l'extension, mesuré sur le VRAI panneau relié au VRAI fond
//  (scripts/bancs/_pont-panneau.cjs), en sombre, à 1512 px :
//    N1. Vinted : six onglets — Accueil · Favoris · Annonces · Ventes · Achats · Messages (+ Paramètres ; « Achats » ajouté le
//        21 déc., ext. 5.747 `ongletachats`, décision de Julien : « un onglet achat dédié ») ; plus d'onglet
//        « Automatisations », « File d'actions » ni « Santé ».
//    N2. Leboncoin / Vestiaire sans liste lue : aucun onglet Annonces / Ventes / Messages, et jamais « ci-dessous ».
//    P1. au plus UN bouton plein par écran ;
//    P2. aucun bouton grisé sans sa raison visible (aria-describedby vers un texte montré) ;
//    P3. au plus 16 commandes distinctes par écran (une rangée de liste répétée compte une fois) ;
//    P4. aucun faux bouton : un `<button>` montré a une action (un attribut data-*, un id, aria-expanded / controls,
//        un formulaire) — jamais un état déguisé en bouton.
//    C1. La connexion : UNE surface — la phrase, l'état en trois (« pas connecté » / « en attente de VRM… » /
//        « expirée »), UN plein « Se connecter avec VRM », le formulaire e-mail derrière UN lien ; la carte ne change pas
//        de hauteur quand l'état passe à « en attente ».
//    C2. La fenêtre de l'extension, pas reliée : la même phrase, la même ligne d'état, le même plein, l'e-mail replié.
//    M1. Le refus d'« Afficher » dit « Afficher », jamais le texte de « Masquer » (exécuté sur le vrai fond).
//  Tout est inventé (dépôt public). `BANC_EXT=<arbre>/vinted-sync-extension` : la preuve sur le code d'avant (§6.1).
//  `BANC_CAPTURES=<dossier>` : garde les captures (sombre, 1512) de chaque écran mesuré.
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
const MAX_DISTINCTS = 16;
// BANC_LARGEUR=390 : le même banc au téléphone (tactile), captures « 390-sombre-* ».
const LARG = Number(process.env.BANC_LARGEUR) || 1512, MOB = LARG < 700, TAILLE = { largeur: LARG, hauteur: MOB ? 844 : 900, mobile: MOB };

// La mesure, dans la page (le shadow root du panneau ; la fenêtre : le document).
const MESURE = () => {
  const h = document.getElementById('vrm-badge'); const r = (h && h.shadowRoot) || document;
  const vis = (el) => { if (!el.getClientRects().length) return false; const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false; for (let p = el; p; p = p.parentElement) { if (p.hasAttribute && (p.hasAttribute('inert') || p.getAttribute('aria-hidden') === 'true')) return false; if (p.tagName === 'DETAILS' && !p.open && !(el.tagName === 'SUMMARY' && el.parentElement === p)) return false; } return true; };
  const zone = r.querySelector('.carte') || r.body || r;
  const SEL = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=switch]';
  const all = Array.from(zone.querySelectorAll(SEL)).filter(vis).filter((e) => !e.closest('nav.side6, header.tete6'));
  const lab = (e) => (e.innerText || e.value || e.placeholder || e.getAttribute('aria-label') || e.getAttribute('title') || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const sig = (e) => e.tagName + '|' + Array.from(e.attributes).filter((a) => /^(data-|role$|type$)/.test(a.name)).map((a) => a.name).sort().join(',');
  const parSig = new Map(); for (const e of all) parSig.set(sig(e), (parSig.get(sig(e)) || 0) + 1);
  // Une commande répétée (3 fois ou plus sous la même forme) est une rangée de liste ou un groupe de filtres : comptée une fois.
  const vus = new Set(); let distincts = 0;
  for (const e of all) { const s = sig(e); const k = parSig.get(s) >= 3 ? 'rep:' + s : 'el:' + all.indexOf(e); if (!vus.has(k)) { vus.add(k); distincts++; } }
  const pleins = all.filter((e) => e.matches('.vu-plein, .plein, [data-principal], .sb-btn-plein'));
  const off = all.filter((e) => e.disabled || e.getAttribute('aria-disabled') === 'true');
  const raison = (e) => { const ids = (e.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean); return ids.map((id) => { const x = r.getElementById ? r.getElementById(id) : r.querySelector('#' + CSS.escape(id)); return x && vis(x) ? x.innerText.trim() : ''; }).join(''); };
  const faux = all.filter((e) => e.tagName === 'BUTTON' && !e.disabled && !Array.from(e.attributes).some((a) => /^data-/.test(a.name)) && !e.id && !e.hasAttribute('aria-expanded') && !e.hasAttribute('aria-controls') && !e.form && !e.closest('summary'));
  const nav = Array.from(r.querySelectorAll('nav.side6 [data-onglet-b]')).filter(vis).map((b) => b.getAttribute('data-onglet-b'));
  // Au téléphone, la barre du bas montre 4 onglets + « Plus » (Annonces et Paramètres dedans) : on lit toute la barre.
  const navTout = Array.from(new Set(Array.from(r.querySelectorAll('nav.side6 [data-onglet-b]')).map((b) => b.getAttribute('data-onglet-b'))));
  return { navTout, controles: all.length, distincts, pleins: pleins.map(lab), grisSansRaison: off.filter((e) => !raison(e)).map(lab), faux: faux.map(lab), nav, texte: (zone.innerText || '').replace(/\s+/g, ' ') };
};

// T1 (12 déc., revue) : le détail d'une automatisation — UNE ligne courte par bloc (≤ 8 mots), le reste sous UN « Pourquoi ? ».
//    Un bloc = le texte propre d'un élément montré ; hors « Pourquoi ? » fermé, état (role=status), confirmation (alertdialog),
//    champs de saisie. Les valeurs réglées ne changent pas (R2/R3 de panneau-reglages-conserves).
const TEXTES_DETAIL = () => {
  const r = document.getElementById('vrm-badge').shadowRoot, d = r.querySelector('.au6-d');
  if (!d) return { trouve: false };
  const vis = (el) => { for (let x = el; x && x !== d.parentNode; x = x.parentElement) { if (x.tagName === 'DETAILS' && !x.open && x.parentElement && !x.contains(el.closest('summary'))) return false; const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return el.getClientRects().length > 0; };
  const par = new Map();
  const w = document.createTreeWalker(d, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const el = n.parentElement; if (!el || !n.nodeValue.trim()) continue;
    if (el.closest('[role=status], [role=alertdialog], textarea, select, option, script, style')) continue;
    par.set(el, (par.get(el) || '') + ' ' + n.nodeValue);
  }
  const longs = [];
  for (const [el, t] of par) { const mots = t.replace(/\s+/g, ' ').trim().split(' ').filter((m) => /[\p{L}\p{N}]/u.test(m)); if (mots.length > 8 && vis(el)) longs.push(t.replace(/\s+/g, ' ').trim().slice(0, 90)); }
  const pq = Array.from(d.querySelectorAll('details')).filter((x) => /Pourquoi/.test((x.querySelector('summary') || {}).textContent || '') && vis(x.querySelector('summary')));
  return { trouve: true, longs, pourquoi: pq.length };
};

const VC = 'https://fr.vestiairecollective.com/', LBC = 'https://www.leboncoin.fr/mes-annonces';
const ECRANS = [
  { nom: 'vinted-accueil', page: 'accueil' }, { nom: 'vinted-favoris', page: 'favoris' }, { nom: 'vinted-annonces-sel', page: 'annonces', sel: true },
  { nom: 'vinted-ventes', page: 'ventes' }, { nom: 'vinted-messages', page: 'messages' }, { nom: 'vinted-parametres', page: 'parametres' },
  { nom: 'vinted-auto-favoris', groupe: 'favoris' }, { nom: 'vinted-auto-offres', groupe: 'offres' }, { nom: 'vinted-auto-baisse', groupe: 'baisse' }, { nom: 'vinted-auto-apresvente', groupe: 'apresvente' },
  { nom: 'leboncoin-accueil', page: 'accueil', url: LBC }, { nom: 'vestiaire-accueil', page: 'accueil', url: VC },
];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const store0 = () => ({ vrmApparence: 'sombre', vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: Date.now() - P.J } } });
  const sr = (t, fn, a) => t.pg.evaluate(fn, a);
  try {
    const SEULS = (process.env.BANC_ECRANS || '').split(',').filter(Boolean);   // ex. BANC_ECRANS=vinted-auto-offres (mise au point)
    for (const c of ECRANS.filter((x) => !SEULS.length || SEULS.includes(x.nom))) {
      console.log(c.nom);
      const m = await P.monde({ url: c.url, store: store0() });
      const t = await P.ouvrir(nav, m, Object.assign({ scheme: 'dark' }, TAILLE, c.url ? { url: c.url } : {}));
      try {
        await t.montrer(); await t.pg.waitForTimeout(1000);
        const aller = (p) => sr(t, (p) => { const r = document.getElementById('vrm-badge').shadowRoot; if (p === 'favoris' && !r.querySelector('.om17')) { const m = r.querySelector('.side6 [data-onglet-b="messages"]'); if (m) m.click(); }   /* 5.817 : Favoris est la seconde vue de Messages */ let b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); if (!b) { const plus = r.querySelector('[data-vx-plus]'); if (plus && plus.getClientRects().length) { plus.click(); b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); } } if (!b) return false; b.click(); return true; }, p);
        if (c.groupe) {
          await aller('parametres'); await t.pg.waitForTimeout(900);
          // 30 déc. : Paramètres n'a plus qu'UNE tuile « Automatisations » (les groupes sont les tuiles par but) ; l'ancien lien d'un groupe y mène encore.
          const g = await sr(t, (s) => { const r = document.getElementById('vrm-badge').shadowRoot, b = r.querySelector(`[data-auto-groupe="${s}"]`) || r.querySelector('[data-auto-groupe="tout"]'); if (!b) return false; b.click(); return true; }, c.groupe);
          dit(g, `${c.nom} · le groupe « ${c.groupe} » s'ouvre depuis Paramètres`);
        } else if (c.page !== 'accueil') dit(await aller(c.page), `${c.nom} · l'onglet « ${c.page} » est là`);
        await t.pg.waitForTimeout(1400);
        if (c.groupe) {
          // 30 déc. : chaque automatisation du groupe s'ouvre en FEUILLE depuis sa tuile ; une tuile du groupe absente est un rouge (jamais une boucle vide).
          const GRP = { favoris: ['favoris', 'lot', 'favfiltres'], offres: ['offres', 'paliers', 'relance', 'agent', 'reponses'], baisse: ['baisse', 'cycle', 'brouillons', 'sauvegarde', 'dressing'], ailleurs: ['retirer'], apresvente: ['av-bordereau', 'av-msgVente', 'av-msgEvaluation', 'av-eval5', 'av-msgFinalise', 'av-msgRelais', 'stockauto'] };
          const ids = await sr(t, (g) => { const r = document.getElementById('vrm-badge').shadowRoot; return g.filter((id) => r.querySelector(`[data-tu17-ouvrir="${id}"], [data-auto-choix="${id}"]`)); }, GRP[c.groupe] || []);
          dit(ids.length >= (GRP[c.groupe] || []).length - 1, `${c.nom} · chaque automatisation du groupe a sa tuile`, ids);
          for (const id of ids) {
            await sr(t, (id) => { const r = document.getElementById('vrm-badge').shadowRoot; const re = r.querySelector('[data-auto-retour]'); if (re && re.getClientRects().length) re.click(); const b = r.querySelector(`[data-tu17-ouvrir="${id}"], [data-auto-choix="${id}"]`); if (b) b.click(); }, id);
            await t.pg.waitForTimeout(700);
            const tx = await sr(t, TEXTES_DETAIL);
            if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${LARG}-sombre-${c.nom}-${id}.png`) });
            dit(tx.trouve && !tx.longs.length, `T1 · ${c.nom} › ${id} : une ligne courte par bloc (≤ 8 mots)`, tx.longs);
            dit(tx.trouve && tx.pourquoi <= 1, `T1 · ${c.nom} › ${id} : au plus UN « Pourquoi ? »`, tx.pourquoi);
          }
          await sr(t, (id) => { const r = document.getElementById('vrm-badge').shadowRoot; const re = r.querySelector('[data-auto-retour]'); if (re && re.getClientRects().length) re.click(); const b = r.querySelector(`[data-tu17-ouvrir="${id}"], [data-auto-choix="${id}"]`); if (b) b.click(); }, ids[0]);
          await t.pg.waitForTimeout(500);
        }
        if (c.sel) { await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; Array.from(r.querySelectorAll('li input[type=checkbox], [data-a-case], [data-sel]')).filter((x) => x.getClientRects().length).slice(1, 3).forEach((x) => x.click()); }); await t.pg.waitForTimeout(900); }
        const me = await sr(t, MESURE);
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${LARG}-sombre-${c.nom}.png`) });
        if (c.nom === 'vinted-accueil') {
          const att = ['accueil', 'annonces', 'ventes', 'achats', 'messages', 'automatisations'];   // 5.817 : Favoris et les offres sont DANS Messages ; Automatisations juste dessous (demande du 27 déc.)
          if (MOB) me.nav = me.navTout;
          dit(att.filter((k) => !MOB || k !== 'automatisations').every((k) => me.nav.includes(k)) && !me.nav.includes('favoris') && !me.nav.includes('offres'), 'N1 · Vinted : Messages porte les offres et les favoris ; Automatisations dessous', me.nav);
          dit(!me.nav.some((k) => ['file', 'sante'].includes(k)), 'N1 · ni « File d’actions », ni « Santé » dans la barre', me.nav);
        }
        if (c.url) {
          dit(!(MOB ? me.navTout : me.nav).some((k) => ['annonces', 'ventes', 'messages'].includes(k)), `N2 · ${c.nom} : aucun onglet sans liste lue`, me.nav);
          dit(!/ci-dessous/i.test(me.texte), `N2 · ${c.nom} : jamais « ci-dessous »`);
        }
        dit(me.pleins.length <= 1, `P1 · ${c.nom} : au plus un bouton plein`, me.pleins);
        dit(me.grisSansRaison.length === 0, `P2 · ${c.nom} : aucun bouton grisé sans sa raison`, me.grisSansRaison);
        dit(me.distincts <= MAX_DISTINCTS, `P3 · ${c.nom} : ${me.distincts} commandes distinctes (≤ ${MAX_DISTINCTS})`, me.distincts);
        dit(me.faux.length === 0, `P4 · ${c.nom} : aucun faux bouton`, me.faux);
        dit(t.erreurs.length === 0, `${c.nom} · aucune erreur de page`, t.erreurs.slice(0, 2));
      } finally { await t.fermer(); }
    }

    if (!SEULS.length || SEULS.includes('connexion')) {
    console.log('C1. La connexion dans le panneau');
    {
      const m = await P.monde({ store: Object.assign(store0(), { __sansSession: true }) });
      const t = await P.ouvrir(nav, m, Object.assign({ scheme: 'dark' }, TAILLE));
      try {
        await t.montrer(); await t.pg.waitForTimeout(1300);
        const lire = () => sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[data-connexion-carte]') || r.querySelector('.carte'); const e = r.querySelector('[data-cx-etat3]'); const pl = Array.from(r.querySelectorAll('button')).filter((b) => b.getClientRects().length && (b.matches('.vu-plein, .plein, [data-principal]'))); const ch = c ? c.querySelector('[data-cx-choix]') : null; return { h: c ? Math.round(c.getBoundingClientRect().height) : 0, vide: c && ch ? Math.round(c.getBoundingClientRect().bottom - ch.getBoundingClientRect().bottom) : null, etat: e ? e.getAttribute('data-cx-etat3') : null, pleins: pl.map((b) => b.innerText.trim()), email: !!Array.from(r.querySelectorAll('[data-cx-email]')).find((x) => x.getClientRects().length), champs: Array.from(r.querySelectorAll('input[type=password]')).filter((x) => x.getClientRects().length).length, texte: (c ? c.innerText : '').replace(/\s+/g, ' ') }; });
        const a = await lire();
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${LARG}-sombre-connexion-panneau.png`) });
        dit(/Connecte l.extension à ton compte VRM\./.test(a.texte), 'C1 · la phrase : « Connecte l’extension à ton compte VRM. »', a.texte.slice(0, 200));
        dit(a.pleins.length === 1 && a.pleins[0] === 'Se connecter avec VRM', 'C1 · UN plein « Se connecter avec VRM »', a.pleins);
        dit(a.etat === 'pas-connecte' && /Pas connecté/.test(a.texte), 'C1 · l’état : « Pas connecté »', a.etat);
        dit(a.email && a.champs === 0, 'C1 · l’e-mail derrière un lien, aucun mot de passe montré d’entrée', a);
        await sr(t, () => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-cx-relier]'); if (b) b.click(); });
        await t.pg.waitForTimeout(900);
        const b = await lire();
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${LARG}-sombre-connexion-panneau-attente.png`) });
        dit(b.etat === 'attente' && /En attente de VRM/.test(b.texte), 'C1 · après le toucher : « En attente de VRM… »', b.etat);
        dit(a.vide != null && a.vide <= 24 && b.vide <= 24, `C1 · la carte à la hauteur de son contenu (vide dessous : ${a.vide} / ${b.vide} px)`, { a: a.vide, b: b.vide });
        dit(a.h > 0 && a.h === b.h, `C1 · la carte garde sa hauteur (${a.h} → ${b.h} px)`, { avant: a.h, apres: b.h });
      } finally { await t.fermer(); }
    }

    console.log('C2. La fenêtre de l’extension, pas reliée');
    {
      const m = await P.monde({ store: Object.assign(store0(), { __sansSession: true }) });
      const t = await P.ouvrirFenetre(nav, m, { scheme: 'dark', query: '' });
      try {
        await t.pg.waitForTimeout(1500);
        const a = await t.pg.evaluate(() => { const vis = (x) => x && x.getClientRects().length; const pl = Array.from(document.querySelectorAll('button.plein')).filter(vis); const e = document.querySelector('[data-cx-etat3]'); const d = document.querySelector('details.cx-autre'); return { pleins: pl.map((b) => b.innerText.trim()), etat: e ? e.getAttribute('data-cx-etat3') : null, ferme: !!d && !d.open, resume: d ? d.querySelector('summary').innerText.trim() : '', texte: document.body.innerText.replace(/\s+/g, ' ') }; });
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `${LARG}-sombre-connexion-fenetre.png`), fullPage: true });
        dit(/Connecte l.extension à ton compte VRM\./.test(a.texte), 'C2 · la même phrase', a.texte.slice(0, 200));
        dit(a.pleins.length === 1 && a.pleins[0] === 'Se connecter avec VRM', 'C2 · le même plein', a.pleins);
        dit(a.etat === 'pas-connecte', 'C2 · la même ligne d’état', a.etat);
        dit(a.ferme && /e-mail/i.test(a.resume), 'C2 · le formulaire e-mail replié derrière UN lien', a);
      } finally { await t.fermer(); }
    }

    }
    console.log('M1. Le refus d’« Afficher »');
    {
      const m = await P.monde({ store: store0() });
      for (const [nom, url] of [['vinted.fr, geste pas appris', 'https://www.vinted.fr/member/111'], ['hors de vinted.fr', LBC]]) {
        const r = await m.f.envoyer({ from: 'vrm-badge', action: 'masquerCarte', voulu: false, confirme: true, ids: ['111006'] }, { tab: { id: 7, url, windowId: 1 }, url });
        dit(r && r.ok === false && r.raison && !/\bMasquer\b|masque une annonce toi-même/.test(r.raison) && /affiche/i.test(r.raison), `M1 · ${nom} : le refus parle d’« Afficher »`, r);
      }
    }
  } finally { await nav.close(); }
  console.log(ko ? `\n❌ panneau-simple : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ panneau-simple : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
