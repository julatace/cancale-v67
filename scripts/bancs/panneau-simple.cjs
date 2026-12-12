// ════════════════════════════════════════════════════════════════════════════
//  BANC — le panneau simple (12 déc., décisions de Julien)
//
//  « Pratique, pas chiant » (§2.10) appliqué au panneau de l'extension, mesuré sur le VRAI panneau relié au VRAI fond
//  (scripts/bancs/_pont-panneau.cjs), en sombre, à 1512 px :
//    N1. Vinted : cinq onglets — Accueil · Favoris · Annonces · Ventes · Messages (+ Paramètres) ; plus d'onglet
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
require(path.join(__dirname, '_porte-banc.cjs'));
const { chromium } = require('playwright');
const P = require(path.join(__dirname, '_pont-panneau.cjs'));

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const CAPT = process.env.BANC_CAPTURES || '';
if (CAPT) fs.mkdirSync(CAPT, { recursive: true });
const MAX_DISTINCTS = 16;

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
  return { controles: all.length, distincts, pleins: pleins.map(lab), grisSansRaison: off.filter((e) => !raison(e)).map(lab), faux: faux.map(lab), nav, texte: (zone.innerText || '').replace(/\s+/g, ' ') };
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
    for (const c of ECRANS) {
      console.log(c.nom);
      const m = await P.monde({ url: c.url, store: store0() });
      const t = await P.ouvrir(nav, m, Object.assign({ scheme: 'dark' }, c.url ? { url: c.url } : {}));
      try {
        await t.montrer(); await t.pg.waitForTimeout(1000);
        const aller = (p) => sr(t, (p) => { const r = document.getElementById('vrm-badge').shadowRoot; const b = Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); if (!b) return false; b.click(); return true; }, p);
        if (c.groupe) {
          await aller('parametres'); await t.pg.waitForTimeout(900);
          const g = await sr(t, (s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(`[data-auto-groupe="${s}"]`); if (!b) return false; b.click(); return true; }, c.groupe);
          dit(g, `${c.nom} · le groupe « ${c.groupe} » s'ouvre depuis Paramètres`);
        } else if (c.page !== 'accueil') dit(await aller(c.page), `${c.nom} · l'onglet « ${c.page} » est là`);
        await t.pg.waitForTimeout(1400);
        if (c.sel) { await sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; Array.from(r.querySelectorAll('li input[type=checkbox], [data-a-case], [data-sel]')).filter((x) => x.getClientRects().length).slice(1, 3).forEach((x) => x.click()); }); await t.pg.waitForTimeout(900); }
        const me = await sr(t, MESURE);
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, `1512-sombre-${c.nom}.png`) });
        if (c.nom === 'vinted-accueil') {
          const att = ['accueil', 'favoris', 'annonces', 'ventes', 'messages'];
          dit(att.every((k) => me.nav.includes(k)) && me.nav.filter((k) => k !== 'parametres').length === 5, 'N1 · Vinted : cinq onglets (+ Paramètres)', me.nav);
          dit(!me.nav.some((k) => ['automatisations', 'file', 'sante'].includes(k)), 'N1 · ni « Automatisations », ni « File d’actions », ni « Santé » dans la barre', me.nav);
        }
        if (c.url) {
          dit(!me.nav.some((k) => ['annonces', 'ventes', 'messages'].includes(k)), `N2 · ${c.nom} : aucun onglet sans liste lue`, me.nav);
          dit(!/ci-dessous/i.test(me.texte), `N2 · ${c.nom} : jamais « ci-dessous »`);
        }
        dit(me.pleins.length <= 1, `P1 · ${c.nom} : au plus un bouton plein`, me.pleins);
        dit(me.grisSansRaison.length === 0, `P2 · ${c.nom} : aucun bouton grisé sans sa raison`, me.grisSansRaison);
        dit(me.distincts <= MAX_DISTINCTS, `P3 · ${c.nom} : ${me.distincts} commandes distinctes (≤ ${MAX_DISTINCTS})`, me.distincts);
        dit(me.faux.length === 0, `P4 · ${c.nom} : aucun faux bouton`, me.faux);
        dit(t.erreurs.length === 0, `${c.nom} · aucune erreur de page`, t.erreurs.slice(0, 2));
      } finally { await t.fermer(); }
    }

    console.log('C1. La connexion dans le panneau');
    {
      const m = await P.monde({ store: Object.assign(store0(), { __sansSession: true }) });
      const t = await P.ouvrir(nav, m, { scheme: 'dark' });
      try {
        await t.montrer(); await t.pg.waitForTimeout(1300);
        const lire = () => sr(t, () => { const r = document.getElementById('vrm-badge').shadowRoot; const c = r.querySelector('[data-connexion-carte]') || r.querySelector('.carte'); const e = r.querySelector('[data-cx-etat3]'); const pl = Array.from(r.querySelectorAll('button')).filter((b) => b.getClientRects().length && (b.matches('.vu-plein, .plein, [data-principal]'))); return { h: c ? Math.round(c.getBoundingClientRect().height) : 0, etat: e ? e.getAttribute('data-cx-etat3') : null, pleins: pl.map((b) => b.innerText.trim()), email: !!Array.from(r.querySelectorAll('[data-cx-email]')).find((x) => x.getClientRects().length), champs: Array.from(r.querySelectorAll('input[type=password]')).filter((x) => x.getClientRects().length).length, texte: (c ? c.innerText : '').replace(/\s+/g, ' ') }; });
        const a = await lire();
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, '1512-sombre-connexion-panneau.png') });
        dit(/Connecte l.extension à ton compte VRM\./.test(a.texte), 'C1 · la phrase : « Connecte l’extension à ton compte VRM. »', a.texte.slice(0, 200));
        dit(a.pleins.length === 1 && a.pleins[0] === 'Se connecter avec VRM', 'C1 · UN plein « Se connecter avec VRM »', a.pleins);
        dit(a.etat === 'pas-connecte' && /Pas connecté/.test(a.texte), 'C1 · l’état : « Pas connecté »', a.etat);
        dit(a.email && a.champs === 0, 'C1 · l’e-mail derrière un lien, aucun mot de passe montré d’entrée', a);
        await sr(t, () => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-cx-relier]'); if (b) b.click(); });
        await t.pg.waitForTimeout(900);
        const b = await lire();
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, '1512-sombre-connexion-panneau-attente.png') });
        dit(b.etat === 'attente' && /En attente de VRM/.test(b.texte), 'C1 · après le toucher : « En attente de VRM… »', b.etat);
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
        if (CAPT) await t.pg.screenshot({ path: path.join(CAPT, '1512-sombre-connexion-fenetre.png'), fullPage: true });
        dit(/Connecte l.extension à ton compte VRM\./.test(a.texte), 'C2 · la même phrase', a.texte.slice(0, 200));
        dit(a.pleins.length === 1 && a.pleins[0] === 'Se connecter avec VRM', 'C2 · le même plein', a.pleins);
        dit(a.etat === 'pas-connecte', 'C2 · la même ligne d’état', a.etat);
        dit(a.ferme && /e-mail/i.test(a.resume), 'C2 · le formulaire e-mail replié derrière UN lien', a);
      } finally { await t.fermer(); }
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
