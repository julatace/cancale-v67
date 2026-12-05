// ════════════════════════════════════════════════════════════════════════════
//  BANC « MESSAGES À L'ORDINATEUR = UNE MESSAGERIE » (5 déc., Julien, photo de Messages à l'ordinateur : « Regarde comment
//  c'est mal agencé, je veux que ce soit beaucoup mieux, beaucoup plus beau… là c'est vraiment pas ouf »)
//  Vrai `dist/`, base de lisible-partout (`baseFiches`), 1512 et 1280, sombre et clair :
//   M1 la liste n'est PAS une carte dans la carte : la colonne liste n'a ni fond propre, ni coin arrondi, ni ombre ;
//      elle fait 380–420 px et commence au bord gauche de la messagerie ;
//   M2 les rangées n'ont ni bord ni coin ni fond propre (sauf la choisie) et se suivent sans espace (filets fins) ;
//   M3 la conversation partage la même surface (aucune seconde carte arrondie autour) ;
//   M4 chaque rangée a une ligne d'aperçu non vide (dernier message, offre, article, ou « pas encore lu ») ;
//   M5 la messagerie tient dans l'écran (son bas ≤ la hauteur de la fenêtre).
//  Au téléphone (390), rien de cela ne change (rangées en cartes) : vérifié à part (M6).
//  v2 (5 déc., « presque la même image… pas assez ») — une conversation ouverte, aux mêmes largeurs :
//   V1 deux volets ⇒ AUCUNE flèche retour visible dans l'en-tête de la conversation (au téléphone, elle reste : V8) ;
//   V2 le pied porte le champ de réponse ; éteint (porte fermée), sa raison se LIT sur UNE ligne dans le champ (entière à
//      1512 ; plus étroit, coupée seulement si la phrase entière est au survol) ;
//   V3 « Proposer une offre » est une touche COMPACTE de la barre du bas (≤ 45 % de sa largeur, ≤ 48 px de haut),
//      plus une barre pleine largeur dans le fil ;
//   V4 les bulles des deux côtés : l'autre à gauche sur un fond à elle (pas celui du volet), moi à droite ; l'heure dedans ;
//   V5 la liste : la tuile fait 40 px, la diode « non lu » est à GAUCHE de la tuile ;
//   V6 l'état de l'extension est UNE pastille dans la barre du haut, à droite contre la cloche, plus une ligne en tête de la liste ;
//   V7 le carton de l'article (photo 48 px) s'ouvre d'un toucher sur SA fiche (« Tout sur le N° »).
//   P1 (aux 4 largeurs, téléphone compris) la rangée Plateformes · Comptes de Ventes (`BarreSitesComptes`) est EN HAUT de
//      l'écran, au-dessus de la messagerie : « Toutes », les logos des sites, « Comptes » à droite ; l'ancien filtre du volet
//      (puces dans la liste, bouton « Tous les comptes ») n'existe plus.
//  Rapporte, ne meurt pas ; code de sortie 1 au premier rouge.   node scripts/bancs/messages-messagerie.cjs  (BANC_DIST=…)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { baseFiches } = require('./ecrans-verre-2.cjs');
let ko = 0;
const dit = (ok, m, d = '') => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const [W, th] of [[1512, 'sombre'], [1512, 'clair'], [1280, 'sombre'], [390, 'sombre']]) {
      const o = await P.ouvrir(nav, { W: W < 600 ? 390 : 1512, sombre: th === 'sombre', b: baseFiches(), url: '/manifest.webmanifest', api: B.apiVolume });
      if (W === 1280) await o.pg.setViewportSize({ width: 1280, height: 800 });
      await o.pg.goto(`http://localhost:${P.PORT}/?tab=messages`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
      await o.pg.waitForSelector('[data-fils-tous] [data-fil]', { timeout: 20000 }).catch(() => {});
      await o.pg.waitForTimeout(2500);
      const r = await o.pg.evaluate(() => {
        const ws = document.querySelector('[data-fils-tous] > .vrm-message-workspace');
        const col = ws && ws.querySelector('.vrm-inbox-column');
        const chat = ws && ws.querySelector('.vrm-chat-column');
        const s = (e) => (e ? getComputedStyle(e) : null);
        const vide = (c) => !c || /rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor);
        const rangs = [...document.querySelectorAll('[data-fils-tous] .vg-ms-liste > .vg-fil')].filter((b) => b.getClientRects().length).slice(0, 8);
        const R = rangs.map((b) => { const c = getComputedStyle(b); return { r: parseFloat(c.borderTopLeftRadius) || 0, bd: parseFloat(c.borderTopWidth) || 0, choisi: b.classList.contains('is-current'), fond: vide(c), y: b.getBoundingClientRect().top, h: b.getBoundingClientRect().height, ap: ((b.querySelector('.vg-fil-apercu') || {}).textContent || '').trim().length }; });
        const ecarts = R.slice(1).map((x, i) => Math.round(x.y - (R[i].y + R[i].h)));
        const cs = s(col), ch = s(chat);
        return { ws: !!ws, colW: col ? Math.round(col.getBoundingClientRect().width) : 0, colG: col && ws ? Math.round(col.getBoundingClientRect().left - ws.getBoundingClientRect().left) : 99,
          colFond: vide(cs), colR: cs ? parseFloat(cs.borderTopLeftRadius) || 0 : 99, colOmbre: cs ? cs.boxShadow : '',
          chatR: ch ? parseFloat(ch.borderTopLeftRadius) || 0 : 99, chatOmbre: ch ? ch.boxShadow : '',
          R, ecarts, bas: ws ? Math.round(ws.getBoundingClientRect().bottom) : 9999, H: innerHeight };
      });
      const T = `${W} · ${th}`;
      if (W < 600) {
        dit(r.R.length > 0 && r.R.every((x) => x.r >= 8), `M6 ${T} · au téléphone, les rangées restent des cartes (inchangé)`, JSON.stringify(r.R.map((x) => x.r)));
      } else {
        dit(r.ws && r.colFond && r.colR === 0 && (r.colOmbre === 'none' || !r.colOmbre) && r.colW >= 380 && r.colW <= 420 && r.colG <= 1, `M1 ${T} · la liste n'est pas une carte (sans fond, coin ni ombre ; ${r.colW} px, au bord)`, JSON.stringify({ colFond: r.colFond, colR: r.colR, colOmbre: r.colOmbre, colW: r.colW, colG: r.colG }));
        dit(r.R.length >= 4 && r.R.every((x) => x.r === 0 && x.bd === 0 && (x.fond || x.choisi)) && r.ecarts.every((e) => Math.abs(e) <= 1), `M2 ${T} · rangées sans bord ni coin ni fond, sans espace entre elles`, JSON.stringify({ r: r.R.map((x) => x.r), bd: r.R.map((x) => x.bd), ecarts: r.ecarts }));
        dit(r.chatR === 0 && (r.chatOmbre === 'none' || !r.chatOmbre), `M3 ${T} · la conversation partage la surface (aucune seconde carte)`, JSON.stringify({ r: r.chatR, ombre: r.chatOmbre }));
        dit(r.R.length > 0 && r.R.every((x) => x.ap > 0), `M4 ${T} · chaque rangée a sa ligne d'aperçu`, JSON.stringify(r.R.map((x) => x.ap)));
        dit(r.bas <= r.H, `M5 ${T} · la messagerie tient dans l'écran`, `${r.bas} / ${r.H}`);
      }
      const p = await o.pg.evaluate(() => {
        const vis = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().width > 4);
        const barre = document.querySelector('[data-fils-tous] [data-fsc="messages"]');
        const ws = document.querySelector('[data-fils-tous] > .vrm-message-workspace');
        const comptes = barre && barre.querySelector('[data-fsc-ouvrir="comptes"]');
        const logos = barre ? [...barre.querySelectorAll('[data-fsc-site]')].filter(vis).length : 0;
        const bb = barre && vis(barre) ? barre.getBoundingClientRect() : null, wb = ws ? ws.getBoundingClientRect() : null, cb = comptes && vis(comptes) ? comptes.getBoundingClientRect() : null;
        return { barre: !!bb, dessus: !!(bb && wb && bb.bottom <= wb.top + 1), logos, comptesDroite: !!(cb && bb && cb.right >= bb.right - 24),
          anciens: document.querySelectorAll('[data-msg-filtre-compte], .vrm-inbox-column [data-fp="messages"]').length };
      });
      dit(p.barre && p.dessus && p.logos >= 1 && p.comptesDroite && p.anciens === 0, `P1 ${T} · la rangée Plateformes · Comptes en haut de l'écran, « Comptes » à droite`, JSON.stringify(p));
      // ── v2 : une conversation ouverte ──
      await o.pg.click('[data-fils-tous] [data-fil]').catch(() => {});
      await o.pg.waitForSelector('.vrm-chat-panel .vrm-chat-history .vrm-bulle', { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(1500);
      const v = await o.pg.evaluate(() => {
        const vis = (e) => !!(e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().width > 4);
        const box = (e) => { const b = e.getBoundingClientRect(); return { l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
        const panel = document.querySelector('.vrm-chat-panel');
        const back = [...document.querySelectorAll('.vrm-chat-panel .vrm-chat-back')].filter(vis).length;
        const foot = panel && panel.querySelector('.vrm-chat-foot');
        const comp = foot && foot.querySelector('[data-agir-composer]');
        const ro = comp && comp.getAttribute('data-agir') === 'lecture';
        const raison = comp && comp.querySelector('[data-mp-compose-ro="raison"]');
        const rb = raison && vis(raison) ? { ...box(raison), entiere: raison.scrollWidth <= raison.clientWidth + 1, titre: (raison.getAttribute('title') || '') === raison.textContent } : null;
        const champ = comp && comp.querySelector('textarea');
        const offreFoot = foot && foot.querySelector('[data-faire-offre-fil]');
        const offreFil = panel && panel.querySelector('.vrm-chat-history [data-faire-offre-fil]');
        const ob = offreFoot && vis(offreFoot) ? box(offreFoot) : null;
        const fb = foot ? box(foot) : null;
        const hist = panel && panel.querySelector('.vrm-chat-history'); const hb = hist ? box(hist) : null; const mil = hb ? hb.l + hb.w / 2 : 0;
        let fondPanel = ''; for (let e = hist; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\(0, 0, 0, 0\)|transparent/.test(c)) { fondPanel = c; break; } }
        const bulles = [...document.querySelectorAll('.vrm-chat-history .vrm-bulle')].filter(vis).map((b) => { const x = box(b); const h = b.querySelector('.vrm-bulle-h'); const hb2 = h ? box(h) : null; return { qui: b.getAttribute('data-bulle'), l: x.l, r: x.r, fond: getComputedStyle(b).backgroundColor, heureDedans: !!(hb2 && hb2.l >= x.l && hb2.r <= x.r && hb2.t >= x.t && hb2.t + hb2.h <= x.t + x.h) }; });
        const rang = [...document.querySelectorAll('[data-fils-tous] .vg-ms-liste > .vg-fil')].find((b) => b.querySelector('.vg-fil-nl'));
        const tuile = rang && rang.querySelector('.vg-fil-tuile'); const nl = rang && rang.querySelector('.vg-fil-nl');
        const tb = tuile ? box(tuile) : null; const nb = nl ? box(nl) : null;
        const statuts = [...document.querySelectorAll('.n-msg-statut')].filter(vis);
        const paire = panel && panel.querySelector('.vrm-chat-paire'); const ph = paire && paire.querySelector('.vrm-chat-paire-ph');
        return { back, comp: !!(comp && vis(comp)), ro, rb, champ: !!(champ && vis(champ)), offreFoot: !!ob, ob, fb, offreFil: !!(offreFil && vis(offreFil)), mil, fondPanel, bulles,
          tb, nb, statuts: statuts.length, statutDansListe: statuts.filter((s) => s.closest('.vrm-inbox-column')).length, statutBarre: statuts.filter((s) => s.closest('.vrm-barre-haut')).length, pastilleD: statuts[0] ? Math.round(statuts[0].getBoundingClientRect().right) : 0, cloche: (() => { const r = document.querySelector('.vrm-barre-haut .vrm-barre-haut-ronds'); return r ? Math.round(r.getBoundingClientRect().left) : 0; })(),
          paire: !!paire, ph: ph ? box(ph) : null, ouvrir: !!(paire && paire.querySelector('[data-fil-paire-ouvrir]')) };
      });
      if (W < 600) {
        dit(v.back === 1, `V8 ${T} · au téléphone, la flèche retour reste`, String(v.back));
        dit(v.offreFil && !v.offreFoot, `V8 ${T} · au téléphone, « Proposer une offre » reste dans le fil (inchangé)`, JSON.stringify({ fil: v.offreFil, pied: v.offreFoot }));
      } else {
        dit(v.back === 0, `V1 ${T} · deux volets : aucune flèche retour`, String(v.back));
        dit(v.comp && (v.ro ? !!(v.rb && v.rb.h <= 24 && v.rb.w >= 100 && (W >= 1500 ? v.rb.entiere : (v.rb.entiere || v.rb.titre))) : v.champ), `V2 ${T} · le champ de réponse est en bas${v.ro ? ', éteint, sa raison lisible sur une ligne' : ''}`, JSON.stringify({ comp: v.comp, ro: v.ro, rb: v.rb }));
        dit(v.offreFoot && !v.offreFil && v.ob && v.fb && v.ob.w <= v.fb.w * 0.45 && v.ob.h <= 48, `V3 ${T} · « Proposer une offre » : une touche compacte de la barre du bas`, JSON.stringify({ pied: v.offreFoot, fil: v.offreFil, ob: v.ob, fb: v.fb && v.fb.w }));
        const autres = v.bulles.filter((b) => b.qui === 'acheteur'), moi = v.bulles.filter((b) => b.qui === 'moi');
        dit(autres.length && moi.length && autres.every((b) => b.r <= v.mil + 40 && !/rgba\(0, 0, 0, 0\)|transparent/.test(b.fond) && b.fond !== v.fondPanel) && moi.every((b) => b.l >= v.mil - 40) && v.bulles.every((b) => b.heureDedans),
          `V4 ${T} · bulles des deux côtés (l'autre à gauche sur son fond, moi à droite), l'heure dedans`, JSON.stringify({ mil: v.mil, fondPanel: v.fondPanel, bulles: v.bulles }));
        dit(!!(v.tb && v.nb && Math.abs(v.tb.w - 40) <= 1 && Math.abs(v.tb.h - 40) <= 1 && v.nb.r <= v.tb.l), `V5 ${T} · tuile de 40 px, diode « non lu » à gauche`, JSON.stringify({ tuile: v.tb, diode: v.nb }));
        dit(v.statuts === 1 && v.statutDansListe === 0 && v.statutBarre === 1 && v.cloche > 0 && v.cloche - v.pastilleD >= 0 && v.cloche - v.pastilleD <= 24, `V6 ${T} · l'état de l'extension : une pastille dans la barre du haut, contre la cloche`, JSON.stringify({ n: v.statuts, liste: v.statutDansListe, barre: v.statutBarre, pastilleD: v.pastilleD, cloche: v.cloche }));
        let fiche = false;
        if (v.ouvrir) { await o.pg.click('[data-fil-paire-ouvrir]').catch(() => {}); fiche = await o.pg.waitForSelector('[data-recherche-ouverte="1"]', { timeout: 5000 }).then(() => true).catch(() => false); }
        dit(v.paire && v.ph && Math.abs(v.ph.w - 48) <= 1 && fiche, `V7 ${T} · le carton de l'article (photo 48 px) ouvre sa fiche`, JSON.stringify({ ph: v.ph, ouvrir: v.ouvrir, fiche }));
      }
      await o.ctx.close().catch(() => {});
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} messages-messagerie : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
