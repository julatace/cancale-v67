// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACCESSIBILITÉ — LE CONTRAT DES FENÊTRES, LES ANNONCES, LES GESTES AU CLAVIER » (12 déc., lot accessibilite).
//  Suite d'`accessibilite.cjs` (axe, contraste, cibles), `accessibilite-clavier.cjs` (zoom 200 %, contour au focus) et
//  `accessibilite-feuilles.cjs`. Socle `_a11y.cjs` : données INVENTÉES, aucune fx/, aucune écriture réelle.
//
//  G. LE CONTRAT D'UNE FENÊTRE (WCAG 2.1.1, 2.1.2, 2.4.3, 4.1.2), ouverte AU CLAVIER (focus sur son bouton + Entrée), à 1512
//     et à 390 tactile, en sombre : elle porte un rôle `dialog` et un NOM ; le focus y ENTRE ; une fenêtre modale
//     (`aria-modal="true"`) garde 25 Tab DEDANS ; Échap la ferme ; le focus REVIENT au bouton qui l'a ouverte.
//     Fenêtres : « Nouveau », « Scanner » (Retrouver un colis), « État des actions », « Une question ? » (aide), « ⋯ » de Ventes (390).
//  H. UN RÉSULTAT DIT PENDANT QU'UNE FEUILLE EST OUVERTE (WCAG 4.1.3) : une feuille modale rend ce qui est dehors muet pour le
//     lecteur d'écran (Chrome élague l'arbre d'accessibilité) ; le message de l'île doit être lu DANS la feuille du dessus —
//     une zone `role="status"`/`aria-live` de la feuille porte son texte, et l'arbre d'accessibilité de Chrome (CDP) le contient.
//  I. LES GESTES PRINCIPAUX AU CLAVIER SEUL (1512) : depuis le haut de la page, Tab atteint puis Entrée FAIT : imprimer les
//     bordereaux (Colis), ouvrir un article (Annonces), republier (Annonces, filtre « à republier »), ouvrir une conversation
//     (Messages) — et le focus suit (dans l'aperçu, la fiche, le fil). ⚠️ (23 déc.) Leboncoin et Vestiaire sont « Arrive bientôt »
//     (fermés, aucune annonce) : leurs gestes d'ouverture au clavier sont retirés jusqu'à leur réouverture.
//  J. MOUVEMENT RÉDUIT (WCAG 2.3.3, `prefers-reduced-motion: reduce`) : une fois l'écran posé, aucune animation sans fin
//     visible (reflet, roue, pulsation) ne tourne, sur chaque écran principal et dans une feuille ouverte.
//  BANC_MUTATION=nom|piege|retour|annonce : la PREUVE que le contrôle sait échouer (la page est sabotée après son ouverture).
//  BANC_PORT, BANC_DIST, BANC_CAPTURES, BANC_LARGEUR=390|1512, BANC_SEUL=G,H,I,J (une ou plusieurs), BANC_CPU=n (H ralenti), BANC_GESTES=id,id (I : quelques gestes).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const A = require('./_a11y.cjs');
const { dit, essaie } = A;
// Les parties (la CI les lance une à une : `accessibilite-contrat@BANC_SEUL=G` …, scripts/ci-controles.py lit ce défaut).
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const PARTIES = liste('BANC_SEUL', 'G,H,I,J');
const saute = (p) => !PARTIES.includes(p);
const MUT = process.env.BANC_MUTATION || '';
const largeurs = [1512, 390].filter((l) => !process.env.BANC_LARGEUR || String(l) === process.env.BANC_LARGEUR);

// Les fenêtres : leur bouton (un attribut posé par l'app, jamais un libellé) ; `tel`/`ordi` : où le bouton existe.
const FENETRES = [
  { id: 'nouveau', nom: '« Nouveau »', ouvreur: '[data-nv-ouvrir]', ordi: true },
  // (14 déc., barre-laterale) À l'ordinateur, Scanner et Aide sont des lignes du MENU de la carte du compte : le banc l'ouvre
  // d'abord (`menu`), et le focus revient à la CARTE (la ligne n'existe plus une fois le menu refermé).
  { id: 'scanner', nom: '« Scanner » (Retrouver un colis)', ouvreur: '[data-n-tete-scanner]', ordi: true, tel: true, menu: true },
  { id: 'etat', nom: '« État des actions »', ouvreur: '[data-n-entree="etat-actions"]', ordi: true },
  { id: 'aide', nom: '« Une question ? »', ouvreur: '[data-question-ouvrir]', ordi: true, menu: true },
  // Le « ⋯ » de Ventes (téléphone) ouvre SA feuille (maquette 08 ; ailleurs il mène à l'écran Menu, qui n'est pas une fenêtre).
  { id: 'plus-ventes', nom: '« ⋯ » de Ventes', ouvreur: '[data-v4-rond="menu"]', tab: 'ventes', tel: true },
];
const DIALOGUES = '[role="dialog"],[role="alertdialog"]';

// Sabotages (BANC_MUTATION) posés dans la page après l'ouverture : chacun doit faire sortir G ou H rouge.
const saboter = (pg) => pg.evaluate((m) => {
  if (m === 'nom') new MutationObserver(() => document.querySelectorAll('[role="dialog"]').forEach((d) => { d.removeAttribute('aria-label'); d.removeAttribute('aria-labelledby'); })).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'] });
  if (m === 'piege') document.addEventListener('keydown', (e) => { if (e.key === 'Tab') e.stopImmediatePropagation(); }, true);
  if (m === 'retour') document.addEventListener('keyup', (e) => { if (e.key === 'Escape') setTimeout(() => { try { document.activeElement && document.activeElement.blur(); } catch (_) {} }, 200); }, true);
  if (m === 'annonce') new MutationObserver(() => document.querySelectorAll('[data-n-annonce]').forEach((z) => z.remove())).observe(document.body, { subtree: true, childList: true });
}, MUT);

const dessus = (pg) => pg.evaluate((D) => {
  const ds = [...document.querySelectorAll(D)].filter((e) => e.getClientRects().length && !e.closest('[inert]'));
  const d = ds[ds.length - 1]; if (!d) return null;
  const lab = d.getAttribute('aria-labelledby');
  const nom = (d.getAttribute('aria-label') || (lab ? lab.split(/\s+/).map((i) => (document.getElementById(i) || {}).textContent || '').join(' ') : '')).trim();
  return { n: ds.length, nom, modal: d.getAttribute('aria-modal') === 'true', dedans: d.contains(document.activeElement), cls: String(d.className || '').slice(0, 60) };
}, DIALOGUES);

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  try {
    // ── G. Le contrat des fenêtres ────────────────────────────────────────────
    for (const largeur of largeurs) {
      if (saute('G')) break;
      const tel = largeur < 700, T = tel ? '📱' : '🖥️';
      for (const F of FENETRES) {
        if (tel ? !F.tel : !F.ordi) continue;
        await essaie(`${T} G ${F.nom}`, async () => {
          const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre: true, tab: F.tab || 'journee', attente: 7000 });
          if (MUT) await saboter(pg);
          const n0 = (await pg.evaluate((D) => [...document.querySelectorAll(D)].filter((e) => e.getClientRects().length).length, DIALOGUES));
          const parMenu = !tel && F.menu;
          if (parMenu) { await pg.locator('[data-n-laterale] [data-nav-compte]').first().click({ timeout: 15000 }).catch(() => {}); await pg.waitForSelector('[data-n-menu-compte]', { timeout: 5000 }).catch(() => {}); }
          // Le bouton, au clavier : il garde le focus (une coque qui se redessine pouvait le remplacer : on attend qu'il TIENNE).
          await pg.waitForFunction((s) => { const c = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length); if (!c) return false; document.querySelectorAll('[data-banc-ouvreur]').forEach((x) => x !== c && x.removeAttribute('data-banc-ouvreur')); c.setAttribute('data-banc-ouvreur', '1'); if (document.activeElement !== c) { c.focus(); return false; } return true; }, F.ouvreur, { timeout: 15000, polling: 300 });
          await pg.keyboard.press('Enter');
          await pg.waitForTimeout(1200);
          const d = await dessus(pg);
          const ouverte = !!d && d.n > n0;
          dit(ouverte, `${T} G ${F.nom} s'ouvre au clavier (Entrée)`, JSON.stringify(d));
          if (!ouverte) { await ctx.close(); return; }
          await A.capture(pg, `contrat-${F.id}-${largeur}`);
          dit(!!d.nom, `${T} G ${F.nom} : la fenêtre a un NOM`, JSON.stringify(d));
          dit(d.dedans, `${T} G ${F.nom} : le focus ENTRE dans la fenêtre`, JSON.stringify(d));
          if (d.modal) {
            let sorties = 0;
            for (let k = 0; k < 25; k++) { await pg.keyboard.press('Tab'); const x = await dessus(pg); if (!x || !x.dedans) sorties++; }
            dit(sorties === 0, `${T} G ${F.nom} : 25 Tab restent DANS la fenêtre modale`, `${sorties}/25 dehors`);
          }
          await pg.keyboard.press('Escape');
          await pg.waitForTimeout(900);
          // Le focus sur LE bouton, ou sur son double redessiné (la coque du téléphone remonte ses ronds) : le même attribut, visible.
          const apres = await pg.evaluate(({ D, s }) => { const a = document.activeElement; return { n: [...document.querySelectorAll(D)].filter((e) => e.getClientRects().length && !e.closest('[inert]')).length, retour: !!(a && (a.hasAttribute('data-banc-ouvreur') || (a.matches(s) && a.getClientRects().length))), actif: (a && a.outerHTML || '').slice(0, 90) }; }, { D: DIALOGUES, s: parMenu ? '[data-n-laterale] [data-nav-compte]' : F.ouvreur });
          dit(apres.n <= n0, `${T} G ${F.nom} : Échap la ferme`, JSON.stringify(apres));
          dit(apres.n <= n0 && apres.retour, `${T} G ${F.nom} : le focus REVIENT au bouton qui l'a ouverte`, JSON.stringify(apres));
          dit(errs.length === 0, `${T} G ${F.nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
          await ctx.close();
        });
      }
    }

    // ── H. Un résultat dit pendant qu'une feuille modale est ouverte ─────────────
    for (const largeur of largeurs) {
      if (saute('H')) break;
      const T = largeur < 700 ? '📱' : '🖥️';
      await essaie(`${T} H annonce dans une feuille`, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre: true, tab: 'journee', attente: 7000 });
        if (MUT) await saboter(pg);
        // BANC_CPU=n : le processeur ralenti n fois (une CI chargée), pour PROUVER que H n'a plus de course (12 déc.).
        if (Number(process.env.BANC_CPU) > 1) await (await ctx.newCDPSession(pg)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.BANC_CPU) });
        // La feuille « Une question ? » (aide), ouverte par son événement (le même à toutes les largeurs).
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aide', { detail: { ecran: 'ventes' } })));
        await pg.waitForFunction(() => !!document.querySelector('[role="dialog"][aria-modal="true"]'), null, { timeout: 30000 });
        await pg.waitForTimeout(600);
        const MOT = 'Banc annonce 4217';
        // Un événement (le bus des pop-ups de l'app, src/natif/PopEvenements.jsx) ; `galerie` : il passe même sous une feuille.
        await pg.evaluate((t) => window.dispatchEvent(new CustomEvent('vrm:evenement', { detail: { title: t, tag: 'banc-a11y', galerie: true } })), MOT);
        // (12 déc.) On attend l'ÉTAT, jamais un délai (§6.5) : l'île s'ouvre, puis la zone de la feuille reçoit le texte (vidée d'abord,
        // remplie deux minuteries plus tard, src/natif/annonce.js). Une attente fixe de 1,8 s lisait trop tôt sur une CI chargée (la zone
        // créée, encore vide : rouge une fois sur deux). Jamais dite au bout de 15 s ⇒ rouge, comme avant (BANC_MUTATION=annonce le prouve).
        await pg.waitForFunction((t) => {
          const ds = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].filter((e) => e.getClientRects().length);
          const d = ds[ds.length - 1];
          return !!d && [...d.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]')].some((z) => (z.textContent || '').includes(t));
        }, MOT, { timeout: 15000 }).catch(() => {});
        const r = await pg.evaluate((t) => {
          const ds = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].filter((e) => e.getClientRects().length);
          const d = ds[ds.length - 1];
          const zones = d ? [...d.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]')] : [];
          const dite = zones.some((z) => (z.textContent || '').includes(t));
          const ile = document.querySelector('.n-ile-zone');
          return { feuille: !!d, dite, ileMontree: !!(ile && (ile.textContent || '').includes(t)), ileLive: ile ? ile.getAttribute('aria-live') : null };
        }, MOT);
        dit(r.feuille && r.ileMontree, `${T} H l'île montre le message pendant que la feuille est ouverte`, JSON.stringify(r));
        dit(r.dite, `${T} H le message est dans une zone annoncée DE la feuille modale`, JSON.stringify(r));
        dit(r.ileLive === 'off', `${T} H la zone de l'île, hors de la feuille, se tait (pas deux fois)`, JSON.stringify(r));
        // L'arbre d'accessibilité de Chrome : ce que lit le lecteur d'écran (les nœuds élagués par aria-modal n'y sont pas).
        const cdp = await ctx.newCDPSession(pg);
        // L'arbre se met à jour après le DOM : relu jusqu'à 5 s (l'état, pas un délai), puis jugé.
        let nodes = [];
        for (let k = 0; k < 25; k++) { ({ nodes } = await cdp.send('Accessibility.getFullAXTree')); if (nodes.some((n) => !n.ignored && String((n.name && n.name.value) || '').includes(MOT))) break; await pg.waitForTimeout(200); }
        const lu = nodes.some((n) => !n.ignored && n.name && String(n.name.value || '').includes(MOT)) || nodes.some((n) => !n.ignored && n.role && n.role.value === 'StaticText' && String((n.name && n.name.value) || '').includes(MOT));
        dit(lu, `${T} H l'arbre d'accessibilité de Chrome CONTIENT le message (il sera lu)`);
        dit(errs.length === 0, `${T} H · aucune erreur de page`, errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
    }

    // ── I. Les gestes principaux au clavier seul (ordinateur) ───────────────────
    const GESTES = [
      { id: 'imprimer', nom: 'imprimer les bordereaux (Colis)', tab: 'cat_bord', attente: 8000, cible: '[data-colis-barre-btn="imprimer"]',
        fait: () => { const a = document.querySelector('[data-impr-apercu], [data-impr-papier-choix]'); const d = a && a.closest('[role="dialog"]'); return { fait: !!a, focus: !!(d && d.contains(document.activeElement)) }; } },
      { id: 'article', nom: 'ouvrir un article (Annonces)', tab: 'annonces', cible: '.vrm-main [data-tt-ligne], .vrm-main [data-tt-ligne] .n-ad-titre',   // (1er janv.) la ligne du tableau, ou le titre de la carte (grille d'office depuis le 31 déc., v19-onglets)
        fait: () => { const d = [...document.querySelectorAll('[role="dialog"], aside[data-vn-detail], [data-n-poussee]')].filter((e) => e.getClientRects().length).pop(); return { fait: !!d, focus: !!(d && d.contains(document.activeElement)) }; } },
      { id: 'republier', nom: 'republier (Annonces, filtre « à republier »)', tab: 'annonces', cible: '[data-tt-filtre="dort"], [data-tt-ouvre="filtres"]',   // (21 déc.) à l'ordinateur : le menu « Filtres » unique
        suite: async (pg) => { await pg.waitForTimeout(500); for (let k = 0; k < 12; k++) { if (await pg.evaluate(() => !!(document.activeElement && document.activeElement.matches('[data-tt-filtre-choix="dort:arepublier"]')))) break; await pg.keyboard.press('ArrowDown'); } await pg.keyboard.press('Enter'); await pg.waitForTimeout(1200); },
        // Le choix fait (la vue « à republier ») et le focus PAS perdu sur <body> (le menu fermé par le choix le rend).
        fait: () => { const a = document.activeElement; return { fait: !!document.querySelector('[data-eg-ecran][data-eg-etat="arepublier"]'), focus: !!(a && a !== document.body && a.getClientRects().length), actif: a ? a.tagName + '.' + String(a.className).slice(0, 30) : '' }; } },
      // ⚠️ (23 déc., navigation « comme Boursorama » — CLAUDE.md §3 « Leboncoin, Vestiaire ») Leboncoin et Vestiaire sont FERMÉS aux
      // vendeurs (« Arrive bientôt » : l'écran Bientôt, aucune liste d'annonces, `audit-sites-bientot`). Le parcours « ouvrir une annonce
      // Leboncoin/Vestiaire au clavier » n'existe donc plus : il n'y a aucune annonce de ces sites à atteindre. On l'a RETIRÉ ici (plutôt
      // que d'affirmer une fiche qui ne s'ouvre pas) ; l'ouverture d'une annonce au clavier reste prouvée par le geste Vinted « article »
      // ci-dessus. À rétablir le jour où ces sites rouvrent (une annonce de nouveau publiable).
      // Messages (ordinateur, liste + fil côte à côte) : Entrée ouvre le fil, et le Tab suivant entre DANS le fil (son en-tête, ses gestes).
      { id: 'conversation', nom: 'ouvrir une conversation (Messages)', tab: 'messages', attente: 8000, cible: '.vrm-main button', texte: 'acheteur_banc',
        suite: async (pg) => { await pg.keyboard.press('Tab'); await pg.waitForTimeout(300); },
        fait: () => { const a = document.activeElement; return { fait: /Toujours dispo/.test((document.querySelector('.vrm-main') || {}).innerText || ''), focus: !!(a && a.closest && a.closest('[data-msg-fils-hote]')), actif: a ? a.tagName + '.' + String(a.className).slice(0, 30) : '' }; } },
    ];
    for (const G of GESTES) {
      if (saute('I') || (process.env.BANC_LARGEUR && process.env.BANC_LARGEUR !== '1512')) break;
      if (process.env.BANC_GESTES && !process.env.BANC_GESTES.split(',').includes(G.id)) continue;   // (17 déc.) BANC_GESTES=leboncoin,vestiaire : quelques gestes seulement (par défaut : tous)
      await essaie(`🖥️ I ${G.nom}`, async () => {
        const { pg, ctx, errs } = await A.ouvrir(b, { largeur: 1512, sombre: true, tab: G.tab, url: G.url, attente: G.attente || 7000 });
        // (24 déc.) L'écran Colis (bordereaux + PDF, le plus lourd) peut mettre jusqu'à ~12 s à monter sa barre quand la CI
        // lance 3 bancs à la fois (mesuré : le bouton « Imprimer » présent à 8–12 s) : la marche au clavier partait, à l'`attente`
        // FIXE de 8 s, AVANT que le bouton soit dans le DOM — un faux « pas atteint en 120 Tab ». On ATTEND donc que la cible
        // du geste soit présente et visible (borné à 15 s) avant de marcher ; un délai fixe n'est pas une correction (§6). Rien
        // n'est masqué : une cible qui ne vient jamais fait quand même échouer la marche, et le seuil de 120 Tab ne bouge pas
        // (le bouton est atteint en ~27 Tab une fois rendu).
        try { await pg.waitForSelector(G.cible, { state: 'visible', timeout: 15000 }); } catch (_) {}
        await pg.evaluate(() => { try { document.activeElement && document.activeElement.blur(); } catch (_) {} window.scrollTo(0, 0); });
        let n = -1;
        for (let k = 0; k < 120; k++) {
          await pg.keyboard.press('Tab');
          if (await pg.evaluate(({ s, t }) => { const a = document.activeElement; return !!(a && a.matches && a.matches(s) && (!t || (a.innerText || '').includes(t))); }, { s: G.cible, t: G.texte || '' })) { n = k + 1; break; }
        }
        dit(n > 0, `🖥️ I ${G.nom} : atteint au clavier depuis le haut de la page`, n > 0 ? `${n} Tab` : 'pas atteint en 120 Tab');
        if (n > 0) {
          await pg.keyboard.press('Enter');
          await pg.waitForTimeout(1500);
          if (G.suite) await G.suite(pg);
          const r = await pg.evaluate(G.fait);
          await A.capture(pg, `geste-${G.id}`);
          dit(r.fait, `🖥️ I ${G.nom} : Entrée le FAIT`, JSON.stringify(r));
          dit(r.fait && r.focus, `🖥️ I ${G.nom} : le focus suit (dans ce qui vient de s'ouvrir)`, JSON.stringify(r));
        }
        dit(errs.length === 0, `🖥️ I ${G.nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
        await ctx.close();
      });
    }

    // ── J. Mouvement réduit ─────────────────────────────────────────────────────
    const sansFin = (pg) => pg.evaluate(() => {
      const out = [];
      for (const a of document.getAnimations()) {
        const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
        const el = a.effect && a.effect.target;
        if (a.playState !== 'running' || !t || !el || !el.getClientRects || !el.getClientRects().length) continue;
        if (t.endTime === Infinity) out.push(`${a.animationName || 'waapi'}@${String((el.className && (el.className.baseVal ?? el.className)) || el.tagName).slice(0, 40)}`);
      }
      return [...new Set(out)];
    });
    for (const largeur of largeurs) {
      if (saute('J')) break;
      const T = largeur < 700 ? '📱' : '🖥️';
      for (const [tab, nom, url] of A.ECRANS) {
        await essaie(`${T} J ${nom}`, async () => {
          const { pg, ctx } = await A.ouvrir(b, { largeur, sombre: true, tab, url, attente: 300 });
          await pg.emulateMedia({ reducedMotion: 'reduce' });
          await pg.reload({ waitUntil: 'domcontentloaded' });
          await pg.waitForTimeout(6000);
          const x = await sansFin(pg);
          dit(x.length === 0, `${T} J ${nom} : rien ne tourne sans fin en mouvement réduit`, x.slice(0, 4).join(' ║ '));
          if (tab === 'journee') {
            await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aide', { detail: { ecran: 'ventes' } })));
            await pg.waitForTimeout(1500);
            const y = await sansFin(pg);
            dit(y.length === 0, `${T} J feuille « Une question ? » : rien ne tourne sans fin en mouvement réduit`, y.slice(0, 4).join(' ║ '));
          }
          await ctx.close();
        });
      }
    }
  } finally {
    await b.close().catch(() => {});
    A.srv.close();
  }
  const { ok, ko } = A.compte();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
