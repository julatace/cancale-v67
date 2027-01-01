// ════════════════════════════════════════════════════════════════════════════
//  BANC « ACCESSIBILITÉ WCAG 2.1 AA » (11 nov., lot accessibilité).
//  Données INVENTÉES (socle `_a11y.cjs` : un compte Vinted, quatre annonces, trois ventes dont
//  une à expédier avec son bordereau, un achat ; une annonce Leboncoin, eBay, Vestiaire),
//  aucune fx/, aucune écriture réelle.
//
//  A. axe-core (paquet npm `axe-core`, version exacte en devDependency) sur CHAQUE écran
//     principal (17 : Ma journée, Annonces, Ventes, Colis, Messages, Achats, Stock, Argent,
//     À trancher, E-mails, Paramètres, Statistiques, Communauté, Leboncoin, eBay, Vestiaire,
//     Organisation), à 390 px tactile et 1512 px, en clair ET en sombre : règles wcag2a,
//     wcag2aa, wcag21a, wcag21aa, + `aria-allowed-role` et `aria-dialog-name`. Toute violation
//     « serious »/« critical » (et toute violation de ces deux-là) est ROUGE (EXCEPTIONS du socle,
//     une par une, justifiée — vide). Les « moderate »/« minor » sont seulement dites.
//  B. Zones tactiles (390 px, clair) : chaque bouton visible offre 44 × 44 px au doigt.
//  C. Les FEUILLES principales (390 et 1512, clair et sombre), axe DANS la feuille ouverte :
//     fiche d'une paire (« Tout sur le N° »), fiche d'une vente, Nouvel achat, « Tout imprimer »,
//     la confirmation avant impression (N° « à vérifier sur son carton »).
//     Et la feuille « ? » : Échap la ferme et le focus REVIENT au bouton d'avant.
//  D. La page : <html lang="fr"> et un <title> qui nomme VRM.
//  E. (17 nov., audit WCAG 2.1 AA — `_a11y-mesure.cjs`) sur les 7 écrans de l'audit (Ma journée, Ventes,
//     Achats, Colis, Annonces, Argent, Paramètres), à 390 tactile clair et sombre et à 1512 clair :
//      E1 CONTRASTE MESURÉ SUR LES PIXELS (le fond tel qu'il s'affiche : verre, dégradé bleu) — aucun
//         texte sous 4,5:1 (3:1 en grand) ; E2 (390 clair) chaque contrôle offre 44 × 44 au doigt (un
//         lien dans une phrase est exempté) ; E3 aucun contrôle sans nom dans l'arbre de Chrome ;
//      E4 (1512) 45 Tab : le premier arrêt est le lien d'évitement, la navigation passe AVANT l'écran,
//         aucun arrêt dans les suggestions de la recherche, aucun arrêt invisible (0 px), un contour
//         à chaque arrêt ; Paramètres porte un h1 ;
//      E5 la fiche « Tout sur le N° » (390 et 1512) : le focus y ENTRE, 30 Tab restent DEDANS, Échap
//         la ferme et le focus REVIENT.
//     BANC_MUTATION=contraste|focus|cibles|noms|fiche sabote après l'ouverture : E doit sortir ROUGE.
//  R. (22 déc.) mouvement réduit PARTOUT : pendant l'ouverture d'un écran, d'une feuille et d'un message de l'île, aucune
//     animation ni transition > 100 ms (`BANC_MUTATION=mouvement`). T. un message de l'île est dit (zone annoncée, arbre de
//     Chrome ; `BANC_MUTATION=annonce`). E couvre aussi Stock et Messages, 1512 en sombre, et le DESIGN SERVI (✨, axe compris) :
//     la garde des bancs pose sinon le DOM d'avant le 17 nov. ; R et T jugent le design servi. BANC_DESIGN=ancien|servi.
//  Le zoom 200 % et le clavier seul : `accessibilite-clavier.cjs`.
//  BANC_PORT, BANC_DIST, BANC_CAPTURES, BANC_LARGEUR=390|1512, BANC_ECRANS=a,b, BANC_SEUL=A|C|E|R|T, BANC_DUMP=1, BANC_MUTATION. (mutations E : contraste, focus, cibles, noms, pilule, double ; R : mouvement ; T : annonce)
// ════════════════════════════════════════════════════════════════════════════
const DESIGN_V2_ENV = process.env.BANC_DESIGN_V2 === 'defaut';   // (22 déc.) posé par l'appelant : tout est jugé sur le design servi
const A = require('./_a11y.cjs');
const M = require('./_a11y-mesure.cjs');
const { dit, essaie } = A;

// Les feuilles : comment l'ouvrir, et où passer axe (la feuille du dessus).
const FEUILLES = [
  { id: 'fiche', nom: 'fiche d’une paire', tab: 'annonces', ctx: '[role="dialog"]',
    ouvrir: (pg) => pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '12' }))) },
  // (24 nov., main-vert) Ventes natif : une vente Vinted se touche dans la liste « Tous » (VentesListeTel) et ouvre SA fiche.
  // Ventes natif : toucher le TITRE d'une vente ouvre SA fiche (téléphone : page poussée, role=dialog ; ordinateur : la fiche
  // dans le volet de Ventes aside[data-vn-detail]). Le titre, pas la ligne : la ligne porte aussi la case et le champ « Payé ».
  // (24 déc.) Pas la rangée « Coût d'achat · N/M » posée en tête du tableau (`data-vn-prix-achat`, saisie en série) : son titre est
  // aussi sous `[data-vn-liste]` et ouvre, à raison, la saisie des prix — ce n'est pas une vente.
  { id: 'vente', nom: 'fiche d’une vente', url: '?tab=ventes', ctx: '[role="dialog"][data-n-poussee], aside[data-vn-detail], [role="dialog"]',
    ouvrir: async (pg) => { const sel = '.vrm-main [data-vn-liste] .n-rangee-titre:not([data-vn-prix-achat] *), .vrm-main [data-vn-liste] .n-v3-ligne-titre, .vrm-main tr[data-tt-ligne] .n-tt-article-titre, .vrm-main [data-toutes-vente] .n-rangee-titre'; await pg.waitForSelector(sel, { timeout: 15000 }).catch(() => {}); await pg.locator(sel).filter({ visible: true }).first().click(); },
    // ordinateur : la vente s'ouvre dans le VOLET de Ventes (`aside[data-vn-detail]`, src/natif/ecrans/Ventes.jsx).
    pret: (pg) => pg.evaluate(() => !!document.querySelector('[data-n-poussee][role="dialog"], aside[data-vn-detail]')) },
  // (1er janv. 2027) Le FORMULAIRE, dans sa feuille : avant, ce contrôle cherchait « Ce que tu as acheté », un titre remplacé par les étapes
  // (« Ce que c'est ») — et, à l'ordinateur, la feuille ne s'ouvrait vraiment pas.
  { id: 'achat', nom: 'Nouvel achat', url: '?tab=achats&achat=1', ctx: '[role="dialog"]', ouvrir: async () => {},
    pret: (pg) => pg.evaluate(() => [...document.querySelectorAll('[role="dialog"] [data-achat-hors-form] input')].some((e) => e.getClientRects().length)) },
  // (24 nov., main-vert) « Tout imprimer » = le bouton « Imprimer » des colis prêts (`data-colis-barre-btn="imprimer"`), qui ouvre
  // l'APERÇU AVANT IMPRESSION (src/impression/ApercuAvantImpression.jsx, `data-impr-apercu`) ; « Imprimer » de l'aperçu = la suite.
  { id: 'lot', nom: '« Tout imprimer »', tab: 'cat_bord', attente: 8000, ctx: '[role="dialog"]',
    ouvrir: (pg) => pg.locator('[data-colis-barre-btn="imprimer"]').filter({ visible: true }).first().click() },
  { id: 'confirmation', nom: 'confirmation avant impression', tab: 'cat_bord', attente: 8000, ctx: '[role="dialog"]',
    ouvrir: async (pg) => { await pg.locator('[data-colis-barre-btn="imprimer"]').filter({ visible: true }).first().click();
      // Premier « Imprimer » d'un vendeur : « Ton imprimante » (une seule fois, src/ImpressionSimple.jsx) — on choisit la première.
      await pg.waitForSelector('[data-impr-papier-choix], [data-impr-apercu-imprimer]', { timeout: 15000 }).catch(() => {});
      if (await pg.locator('[data-impr-papier-choix]').filter({ visible: true }).count()) { await pg.locator('[data-impr-papier-choix]').filter({ visible: true }).first().click(); await pg.waitForTimeout(900); }
      await pg.waitForSelector('[data-impr-apercu-imprimer]:not([disabled]):not([aria-disabled="true"])', { timeout: 20000 }).catch(() => {});
      if (await pg.locator('[data-impr-apercu-imprimer]').filter({ visible: true }).count()) await pg.locator('[data-impr-apercu-imprimer]').filter({ visible: true }).first().click({ timeout: 5000 }); },
    pret: (pg) => pg.evaluate(() => !!document.querySelector('.vrm-confirmation, [data-impr-apercu]')) },
];
const dialogues = (pg) => pg.evaluate(() => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"]')].filter((e) => e.getClientRects().length).length);

async function main() {
  A.srv.listen(A.PORT);
  const b = await A.lancerNavigateur();
  const ECR = (process.env.BANC_ECRANS || '').split(',').filter(Boolean);
  const SEUL = process.env.BANC_SEUL || '';
  const largeurs = [390, 1512].filter((l) => !process.env.BANC_LARGEUR || String(l) === process.env.BANC_LARGEUR);
  try {
    // ── A/B/D. Les écrans ───────────────────────────────────────────────────
    for (const largeur of largeurs) {
      if (SEUL && SEUL !== 'A') break;
      for (const sombre of [false, true]) {
        const T = `${largeur < 700 ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'}`;
        for (const [tab, nom, url] of A.ECRANS) {
          if (ECR.length && !ECR.includes(tab)) continue;
          await essaie(`${T} ${nom}`, async () => {
            const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab, url });
            await A.capture(pg, `${tab}-${largeur}-${sombre ? 'sombre' : 'clair'}`);
            A.juger(T, nom, await A.axe(pg));
            if (largeur < 700 && !sombre) {
              const p = await A.petitesCibles(pg);
              dit(p.length === 0, `${T} ${nom} · B chaque bouton offre 44 × 44 px au doigt`, `${p.length} : ` + p.slice(0, 6).join(' ║ '));
            }
            if (tab === 'journee' && !sombre) {
              const d = await pg.evaluate(() => ({ lang: document.documentElement.getAttribute('lang'), titre: document.title }));
              dit(d.lang === 'fr', `${T} D <html lang="fr">`, JSON.stringify(d));
              dit(/\S/.test(d.titre || '') && /VRM/.test(d.titre), `${T} D la page a un titre`, JSON.stringify(d));
            }
            dit(errs.length === 0, `${T} ${nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
            await ctx.close();
          });
        }
      }
    }
    // ── C. Les feuilles ─────────────────────────────────────────────────────
    for (const largeur of largeurs) {
      if (ECR.length || (SEUL && SEUL !== 'C')) break;
      for (const sombre of [false, true]) {
        const T = `${largeur < 700 ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'}`;
        for (const F of FEUILLES) {
          await essaie(`${T} feuille ${F.nom}`, async () => {
            const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: F.tab, url: F.url, attente: F.attente });
            const avant = await dialogues(pg);
            await F.ouvrir(pg);
            // (24 déc., CI du train ext 19 : « Nouvel achat » 1512 sombre jugé à 1,5 s sur un runner chargé) l'ÉTAT prêt de la feuille,
            //   au plus 15 s, pas un délai fixe (§6.5) ; sans règle `pret`, la même attente qu'avant.
            if (F.pret) { const t0 = Date.now(); while (Date.now() - t0 < 15000 && !(await F.pret(pg).catch(() => false))) await pg.waitForTimeout(250); }
            else await pg.waitForTimeout(1500);
            const ouverte = F.pret ? await F.pret(pg) : (await dialogues(pg)) > avant;
            dit(ouverte, `${T} C ${F.nom} s'ouvre`);
            await A.capture(pg, `feuille-${F.id}-${largeur}-${sombre ? 'sombre' : 'clair'}`);
            if (ouverte) A.juger(T, `feuille ${F.nom}`, await A.axe(pg, F.ctx));
            dit(errs.length === 0, `${T} feuille ${F.nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
            await ctx.close();
          });
        }
        // La feuille « ? » : le focus rendu à la fermeture (ordinateur : « ? » est un raccourci clavier).
        if (largeur < 700) continue;
        await essaie(`${T} feuille « ? »`, async () => {
          const { pg, ctx, errs } = await A.ouvrir(b, { largeur, sombre, tab: 'journee' });
          // (24 nov., main-vert, instable) Le bouton focalisé avant pouvait être REMPLACÉ par le rendu suivant de Ma journée (focus
          // perdu ⇒ « avant: false », puis Échap tombait à côté) : on attend l'app démarrée, puis que le focus TIENNE sur le bouton.
          await M.attendreDemarrage(pg);
          await pg.waitForFunction(() => {
            const c = [...document.querySelectorAll('main button:not([disabled])')].find((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible');
            if (!c) return false; if (document.activeElement !== c) { document.querySelectorAll('[data-banc-avant]').forEach((x) => x.removeAttribute('data-banc-avant')); c.setAttribute('data-banc-avant', '1'); c.focus(); return false; }
            return true;
          }, null, { timeout: 15000, polling: 300 }).catch(() => {});
          const avant = await pg.evaluate(() => { const c = document.querySelector('[data-banc-avant]'); return !!c && document.activeElement === c; });
          await pg.keyboard.press('Shift+?'); await pg.waitForTimeout(800);
          const ouverte = await pg.evaluate(() => !!document.querySelector('[data-raccourcis-clavier]'));
          dit(avant && ouverte, `${T} C la feuille des raccourcis s'ouvre (un bouton focalisé avant)`, JSON.stringify({ avant, ouverte }));
          A.juger(T, 'feuille « ? »', await A.axe(pg, '[role="dialog"]'));
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(700);
          const rendu = await pg.evaluate(() => ({ ferme: !document.querySelector('[data-raccourcis-clavier]'), retour: !!(document.activeElement && document.activeElement.hasAttribute('data-banc-avant')), actif: (document.activeElement && document.activeElement.outerHTML || '').slice(0, 100) }));
          dit(rendu.ferme && rendu.retour, `${T} C Échap ferme la feuille et rend le focus au bouton d'avant`, JSON.stringify(rendu));
          dit(errs.length === 0, `${T} feuille « ? » · aucune erreur de page`, errs.slice(0, 2).join(' | '));
          await ctx.close();
        });
      }
    }

    // ── E. L'audit WCAG du 17 nov. : contraste mesuré, 44 px, noms, clavier, la fiche ──
    const MUT = process.env.BANC_MUTATION || '';
    const saboter = async (pg) => {
      const css = {
        contraste: '@layer vrm-a11y{.vrm-main [data-ann-resume],.vrm-main [data-ann-resume] *,.vrm-achats-sources :is(.vrm-ms-hors,.vrm-ms-calcul>summary){color:#3F5468!important}}',
        focus: '@layer vrm-a11y{:focus-visible,:focus{outline:none!important;box-shadow:none!important}}',
        cibles: '@layer vrm-a11y{button.vrm-cible-44::before{content:none!important}}',
        // (14 déc.) Un champ de recherche : la pilule sans anneau ⇒ E4 rouge ; l'anneau remis AUSSI sur la zone de saisie (deux contours) ⇒ E4 rouge.
        // Couche `vrm-v3` : la première nommée, son `!important` a le dernier mot (celui de Réglages y vit).
        pilule: '@layer vrm-v3{:root:root:root:root body :is(.n-recherche,.vrm-champ-recherche,.vrm-ui-outils-champ):is(*,:focus-within){outline:none!important;box-shadow:none!important}}',
        double: '@layer vrm-v3{:root:root:root:root body :is(.n-recherche>.n-recherche-champ,.vrm-champ-recherche>.vrm-champ-recherche-saisie,.vrm-ui-outils-champ>input):focus-visible{outline:2px solid #1C1C20!important;outline-offset:1px!important}}',
      }[MUT];
      if (css) await pg.addStyleTag({ content: css });
      if (MUT === 'noms') await pg.evaluate(() => { for (const b of document.querySelectorAll('.vrm-toutes-ligne')) { b.removeAttribute('aria-label'); b.style.contentVisibility = 'hidden'; } });
    };
    // (22 déc., lot accessibilite-22dec) + Stock et Messages, et l'ordinateur en SOMBRE aussi (les 4 combinaisons).
    const ECRANS_E = [['journee', 'Ma journée'], ['ventes', 'Ventes'], ['achats', 'Achats'], ['cat_bord', 'Colis'], ['annonces', 'Annonces'], ['compta', 'Argent'], ['settings', 'Paramètres'], ['garage', 'Stock'], ['messages', 'Messages']];
    // (22 déc.) LE DESIGN SERVI AUSSI. La garde réseau des bancs (`_garde-reseau.cjs`) pose par défaut le DOM d'avant le 17 nov.
    // (`vrm_banc_dom_ancien`), celui que les sélecteurs d'hier connaissent — PAS celui que voit un vendeur. E passe maintenant sur
    // les DEUX : ✨ = le design servi (`BANC_DESIGN_V2=defaut` pour ce contexte), et axe y est jugé aussi (A ne voit que l'ancien).
    // BANC_DESIGN=ancien|servi n'en garde qu'un. Mesuré sur `main` 102877e1 : le design servi avait 9 constats que l'ancien n'a pas.
    const DESIGNS = [false, true].filter((x) => !process.env.BANC_DESIGN || process.env.BANC_DESIGN === (x ? 'servi' : 'ancien'));
    const designDe = (servi) => { if (servi) process.env.BANC_DESIGN_V2 = 'defaut'; else if (process.env.BANC_DESIGN_V2 === 'defaut' && !DESIGN_V2_ENV) delete process.env.BANC_DESIGN_V2; };
    const combosE = [];
    for (const servi of DESIGNS) for (const ls of [[390, false], [390, true], [1512, false], [1512, true]]) combosE.push([...ls, servi]);
    for (const [largeur, sombre, servi] of combosE) {
      if (SEUL && SEUL !== 'E') break;
      if (process.env.BANC_LARGEUR && String(largeur) !== process.env.BANC_LARGEUR) continue;
      const T = `${largeur < 700 ? '📱' : '🖥️'}${sombre ? '🌙' : '☀️'}${servi ? '✨' : ''}`;
      for (const [tab, nom] of ECRANS_E) {
        if (ECR.length && !ECR.includes(tab)) continue;
        await essaie(`${T} E ${nom}`, async () => {
          designDe(servi);
          const { pg, ctx } = await A.ouvrir(b, { largeur, sombre, tab });
          designDe(false);
          const pret = await M.attendreDemarrage(pg); await pg.waitForTimeout(800);
          dit(pret, `${T} E ${nom} · l'écran de démarrage s'est retiré`);
          await saboter(pg); await A.finirAnimations(pg);
          await A.capture(pg, `e-${tab}-${largeur}-${sombre ? 'sombre' : 'clair'}${servi ? '-servi' : ''}`);
          if (servi) { await pg.waitForTimeout(1500); A.juger(T, `${nom} (design servi)`, await A.axe(pg)); }
          const c = await M.contrastePixels(pg);
          dit(c.length === 0, `${T} E1 ${nom} · aucun texte sous 4,5:1 (3:1 en grand), mesuré sur les pixels`, `${c.length} : ` + c.slice(0, 5).map((x) => `${x.ratio}:1 « ${x.texte} » ${x.sel} ${x.fg} sur ${x.bg}`).join(' ║ '));
          if (largeur < 700 && !sombre) { const p = await M.cibles(pg); dit(p.length === 0, `${T} E2 ${nom} · chaque contrôle offre 44 × 44 px au doigt`, `${p.length} : ` + p.slice(0, 5).join(' ║ ')); }
          const n = await M.nomsVides(pg);
          dit(n.length === 0, `${T} E3 ${nom} · aucun contrôle sans nom (arbre de Chrome)`, `${n.length} : ` + n.slice(0, 4).join(' ║ '));
          if (largeur >= 700) {
            const seq = await M.sequenceTab(pg, 45);
            const vus = seq.filter((x) => !x.body);
            dit(vus.length && vus[0].evitement, `${T} E4 ${nom} · le premier Tab est « Aller au contenu »`, JSON.stringify(vus[0] || null));
            const iNav = vus.findIndex((x) => x.rail), iMain = vus.findIndex((x) => x.main && !x.evitement);
            dit(iNav >= 0 && (iMain < 0 || iNav < iMain), `${T} E4 ${nom} · la colonne de navigation passe avant l'écran`, `nav au ${iNav}e arrêt, écran au ${iMain}e`);
            const sugg = vus.filter((x) => x.suggestion);
            dit(sugg.length === 0, `${T} E4 ${nom} · Tab ne traverse pas les suggestions de la recherche`, `${sugg.length} arrêts : ` + sugg.slice(0, 3).map((x) => x.nom).join(' | '));
            const inv = vus.filter((x) => !x.evitement && (x.w < 2 || x.h < 2));
            dit(inv.length === 0, `${T} E4 ${nom} · aucun arrêt invisible`, inv.slice(0, 3).map((x) => `${x.w}×${x.h} ${x.tag}.${x.cls.slice(0, 40)}`).join(' | '));
            const sans = vus.filter((x) => !x.contour);
            dit(sans.length === 0, `${T} E4 ${nom} · un contour à chaque arrêt`, `${sans.length} : ` + sans.slice(0, 4).map((x) => `${x.tag}.${x.cls.slice(0, 30)} « ${x.nom} »${x.pil ? (x.pil.propre && x.pil.anneauPil ? " (deux contours : zone de saisie ET pilule)" : " (ni zone de saisie ni pilule)") : ""}`).join(' | '));
          }
          if (tab === 'settings') { const h1 = await pg.evaluate(() => document.querySelectorAll('main h1').length); dit(h1 >= 1, `${T} E ${nom} · un h1`, `${h1}`); }
          await ctx.close();
        });
      }
    }
    for (const [largeur, servi] of DESIGNS.flatMap((sv) => [[390, sv], [1512, sv]])) {
      if ((SEUL && SEUL !== 'E') || ECR.length) break;
      if (process.env.BANC_LARGEUR && String(largeur) !== process.env.BANC_LARGEUR) continue;
      await essaie(`E5 fiche ${largeur}${servi ? ' ✨' : ''}`, async () => {
        designDe(servi);
        const { pg, ctx } = await A.ouvrir(b, { largeur, tab: 'annonces' });
        designDe(false);
        await M.attendreDemarrage(pg); await pg.waitForTimeout(600);
        // (1er janv.) Comme la feuille « ? » plus haut : le bouton focalisé pouvait être REMPLACÉ par le rendu suivant d'Annonces avant même
        // l'ouverture de la fiche ; on attend que le focus TIENNE sur lui, et la précondition est jugée.
        // Un bouton VISIBLE : « Relire maintenant » est posé invisible (visibility: hidden) en tête d'Annonces ; le navigateur lui refuse le focus.
        await pg.waitForFunction(() => {
          const c = [...document.querySelectorAll('main button:not([disabled])')].find((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible');
          if (!c) return false; if (document.activeElement !== c) { document.querySelectorAll('[data-banc-avant]').forEach((x) => x.removeAttribute('data-banc-avant')); c.setAttribute('data-banc-avant', '1'); c.focus(); return false; }
          return true;
        }, null, { timeout: 15000, polling: 300 }).catch(() => {});
        const avantE5 = await pg.evaluate(() => { const c = document.querySelector('[data-banc-avant]'); return !!c && document.activeElement === c; });
        dit(avantE5, `${largeur < 700 ? '📱' : '🖥️'}${servi ? '✨' : ''} E5 un bouton focalisé avant d'ouvrir la fiche (précondition)`);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '12' })));
        // (22 déc.) La fiche du design servi attend sa feuille de style (src/natif/ecrans/Fiche.jsx, `useCssAnnoncesV4`) : on attend
        // la fiche elle-même, pas un délai fixe (à 1,5 s elle n'était pas encore là ⇒ « null »).
        await pg.waitForSelector('[data-fiche-paire]', { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(800);
        if (MUT === 'fiche') await pg.evaluate(() => { const d = document.querySelector('[data-fiche-paire]'); if (d) d.setAttribute('aria-modal', 'false'); document.body.focus(); try { document.activeElement.blur(); } catch (_) {} });
        const T = `${largeur < 700 ? '📱' : '🖥️'}${servi ? '✨' : ''}`;
        const d0 = await pg.evaluate(() => { const d = document.querySelector('[data-fiche-paire]'); return d ? { dedans: d.contains(document.activeElement) } : null; });
        dit(!!d0 && d0.dedans, `${T} E5 la fiche s'ouvre et le focus y ENTRE`, JSON.stringify(d0));
        let sorties = 0;
        for (let i = 0; i < 30; i++) { await pg.keyboard.press(i % 7 === 6 ? 'Shift+Tab' : 'Tab'); if (!(await pg.evaluate(() => { const d = document.querySelector('[data-fiche-paire]'); return !!d && d.contains(document.activeElement); }))) sorties++; }
        dit(sorties === 0, `${T} E5 30 Tab / Maj+Tab restent DANS la fiche`, `${sorties} sorties`);
        await A.capture(pg, `e-fiche-${largeur}${servi ? '-servi' : ''}`);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(700);
        const fin = await pg.evaluate(() => ({ fermee: !document.querySelector('[data-fiche-paire]'), retour: !!(document.activeElement && document.activeElement.hasAttribute('data-banc-avant')), la: !!document.querySelector('[data-banc-avant]'), actif: (document.activeElement && document.activeElement.outerHTML || '').slice(0, 120) }));
        dit(fin.fermee && fin.retour, `${T} E5 Échap ferme la fiche et rend le focus`, JSON.stringify(fin));
        await ctx.close();
      });
    }
    // ── R. Mouvement réduit PARTOUT (22 déc.) : en `prefers-reduced-motion: reduce`, PENDANT l'ouverture de l'écran puis d'une
    //    feuille (la fiche « Tout sur le N° ») et d'un message de l'île (les 9 écrans de E, chacun ouvert par son lien), aucune animation ni transition de plus de 100 ms ne tourne
    //    sur un élément visible (un échantillon toutes les 40 ms, `document.getAnimations()`). Une roue reste dessinée, immobile.
    //    BANC_MUTATION=mouvement : une animation de 2 s posée sur la carte de l'écran ⇒ R rouge.
    for (const largeur of largeurs) {
      if ((SEUL && SEUL !== 'R') || ECR.length) break;
      const T = largeur < 700 ? '📱' : '🖥️';
      await essaie(`${T} R mouvement réduit`, async () => {
        designDe(true);   // le design servi (celui que voit un vendeur)
        const { pg, ctx } = await A.ouvrir(b, { largeur, sombre: true, tab: 'annonces', attente: 200 });
        designDe(false);
        await pg.emulateMedia({ reducedMotion: 'reduce' });
        await pg.addInitScript(() => {
          window.__vrmMvt = new Set();
          const lire = () => { try { for (const a of document.getAnimations()) {
            if (a.playState !== 'running') continue;
            const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null; const el = a.effect && a.effect.target;
            if (!t || !el || !el.getClientRects || !el.getClientRects().length) continue;
            const d = t.activeDuration === Infinity ? Infinity : Number(t.activeDuration) || 0;
            if (d > 100) window.__vrmMvt.add(`${a.animationName || a.transitionProperty || 'waapi'} ${d === Infinity ? '∞' : Math.round(d) + 'ms'} @${String((el.className && (el.className.baseVal ?? el.className)) || el.tagName).slice(0, 40)}`);
          } } catch (_) {} };
          setInterval(lire, 40);
        });
        const vus = [];
        for (const [tab] of ECRANS_E) {   // chaque écran principal, ouvert par son lien (le moniteur repart à chaque page)
          await pg.goto(`http://localhost:${A.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
          await M.attendreDemarrage(pg); await pg.waitForTimeout(1200);
          vus.push(...(await pg.evaluate((t) => [...(window.__vrmMvt || [])].map((x) => t + ' · ' + x), tab)));
        }
        await pg.goto(`http://localhost:${A.PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
        await M.attendreDemarrage(pg); await pg.waitForTimeout(1200);
        // (par l'API d'animation : le filet CSS de src/design/accessibilite.css ne la touche pas — c'est le geste d'un composant qui oublie)
        if (MUT === 'mouvement') await pg.evaluate(() => { const m = document.querySelector('.vrm-main, main'); if (m) m.animate([{ transform: 'translateY(8px)' }, { transform: 'none' }], { duration: 2000 }); });
        await pg.waitForTimeout(400);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '12' })));
        await pg.waitForTimeout(1500);
        await pg.keyboard.press('Escape'); await pg.waitForTimeout(800);
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte: 'Message du banc' } })));
        await pg.waitForTimeout(1500);
        const vu = [...new Set([...vus, ...(await pg.evaluate(() => [...(window.__vrmMvt || [])].map((x) => 'annonces+fiche+île · ' + x)))])];
        // R2 le FILET : un composant qui oublie le mouvement réduit (une feuille de style sans garde : animation de 2 s sans fin,
        //    transition de 1 s) ne bouge pas plus de 100 ms — rouge sur le code d'avant le 22 déc. (aucun filet commun).
        const filet = await pg.evaluate(async () => {
          const st = document.createElement('style');
          st.textContent = '@keyframes banc-sonde{from{transform:translateX(0)}to{transform:translateX(20px)}} .banc-sonde-mvt{width:20px;height:20px;background:currentColor;animation:banc-sonde 2s linear infinite;transition:opacity 1s linear} .banc-sonde-mvt.b{opacity:.5}';
          document.head.appendChild(st);
          const d = document.createElement('div'); d.className = 'banc-sonde-mvt'; d.setAttribute('aria-hidden', 'true');
          (document.querySelector('main') || document.body).prepend(d);
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          d.classList.add('b'); await new Promise((r) => setTimeout(r, 60));
          const longs = d.getAnimations().map((a) => a.effect.getComputedTiming()).map((t) => (t.activeDuration === Infinity ? Infinity : Math.round(t.activeDuration)));
          d.remove(); st.remove();
          return longs.filter((x) => x > 100);
        });
        dit(filet.length === 0, `${T} R2 un composant sans garde ne bouge pas en mouvement réduit (filet commun)`, `durées : ${filet.join(', ')}`);
        dit(vu.length === 0, `${T} R aucune animation ni transition de plus de 100 ms en mouvement réduit (9 écrans, fiche, île)`, `${vu.length} : ` + vu.slice(0, 6).join(' ║ '));
        await ctx.close();
      });
    }
    // ── T. Un message de l'île est DIT (4.1.3) : hors de toute feuille, le texte d'un `vrm:toast` arrive dans une zone
    //    `role="status"` / `aria-live` polie de l'arbre d'accessibilité de Chrome. BANC_MUTATION=annonce : la zone tue ⇒ rouge.
    for (const largeur of largeurs) {
      if ((SEUL && SEUL !== 'T') || ECR.length) break;
      const T = largeur < 700 ? '📱' : '🖥️';
      await essaie(`${T} T message dit`, async () => {
        designDe(true);
        const { pg, ctx } = await A.ouvrir(b, { largeur, tab: 'ventes' });
        designDe(false);
        await M.attendreDemarrage(pg); await pg.waitForTimeout(800);
        if (MUT === 'annonce') await pg.evaluate(() => { for (const z of document.querySelectorAll('[aria-live],[role="status"]')) { z.setAttribute('aria-live', 'off'); z.removeAttribute('role'); } });
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:toast', { detail: { texte: 'Message du banc 4242' } })));
        await pg.waitForTimeout(1200);
        const z = await pg.evaluate(() => { const zs = [...document.querySelectorAll('[aria-live]:not([aria-live="off"]),[role="status"]:not([aria-live="off"]),[role="alert"]')]; return zs.some((x) => /Message du banc 4242/.test(x.textContent || '')); });
        const cdp = await ctx.newCDPSession(pg); const { nodes } = await cdp.send('Accessibility.getFullAXTree');
        const dansArbre = nodes.some((n) => !n.ignored && /Message du banc 4242/.test(JSON.stringify(n.name || '')) );
        dit(z && dansArbre, `${T} T le message de l'île est dans une zone annoncée (status / aria-live) et dans l'arbre de Chrome`, JSON.stringify({ z, dansArbre }));
        await ctx.close();
      });
    }
  } finally { await b.close(); A.srv.close(); }
  const { ok, ko } = A.compte();
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${A.CAPTURES}`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
