// ════════
//  LES FEUILLES DU PANNEAU OUVERT (31 déc., v18-a4, `badgecss`) — fichier du panneau (FICHIERS_PANNEAU), injecté à l'ouverture.
//  Mesuré le 31 déc. : 448 Ko des feuilles de vrm-badge.js n'habillaient QUE le panneau ouvert, et partaient pourtant dans
//  CHAQUE page Vinted (audit-panneau-demande A4). Les règles dont CHAQUE sélecteur ne peut toucher que l'intérieur du panneau
//  (`.carte …` descendant, `.contenu`, `.vx6`) vivent ici, telles quelles, au caractère près. Le logo, l'île, la question,
//  la pastille et la mini-carte gardent les leurs dans vrm-badge.js (visibles panneau fermé).
//  Chaque morceau N remplit, dans vrm-badge.js, la feuille vide `<style data-c9="N">` posée À SA PLACE d'origine : l'ordre de
//  la cascade est exactement celui d'avant. Une règle du panneau ouvert se corrige ici, dans son morceau.
//  Aucune lecture, aucune requête, rien posé au chargement que `VRM_BADGE_CSS`.
// ════════
(() => {
  if (globalThis.VRM_BADGE_CSS) return;
  globalThis.VRM_BADGE_CSS = Object.freeze([
/* <c9-0> */ `
  .carte.doigt .tete { padding-right: 44px; }`,
/* <c9-1> */ `
  .carte .tete .ver { color: var(--vb-sur-2); }`,
/* <c9-2> */ `
  .contenu > .ligne { border-top: 1px solid var(--vb-verre-bord); padding-top: 10px; }
  .contenu > .liens { padding: 0; overflow: hidden; }
  .contenu > .liens .lien-site.lien-vrm { background: transparent; box-shadow: none; margin: 0; }
  .contenu > .detail { padding-top: 0; padding-bottom: 0; }
  .contenu > .detail[open] { padding-bottom: 8px; }
  .contenu > .mois { padding-top: 0; }
  .contenu > .ligne.secu { margin-top: 8px; }`,
/* <c9-3> */ `
  .carte > .connexion { margin-top: 8px; }
  .carte > .connexion[hidden] { display: none; }`,
/* <c9-4> */ `
  .contenu > .t5, .contenu > .vu-sous, .contenu > .maj5, .contenu > .fermer { background: transparent !important; box-shadow: none !important; padding: 0; border-radius: 0; color: var(--vu-sur) !important; }
  .contenu > .principal { padding: 14px; }`,
/* <c9-5> */ `
  .contenu > .menu5 { padding: 4px !important; display: grid; gap: 2px; }
  .contenu > .menu5[hidden] { display: none; }`,
/* <c9-6> */ `
  .contenu > .vu-sous { padding: 2px 6px 0 !important; margin: 6px 0 0 !important; font-size: 13px; }`,
/* <c9-7> */ `
  .contenu > .gestes { padding: 10px !important; }`,
/* <c9-8> */ `
  .contenu > .gestes > .listes5 { margin-top: 0; }`,
/* <c9-9> */ `
  .contenu > .b:not(.sec) { background: var(--vu-plein); color: var(--vu-plein-encre); }
  .contenu > .b.sec { background: rgb(255 255 255/.16); color: var(--vu-sur); border: 0; }`,
/* <c9-10> */ `
  .carte[data-grand] .t5 { min-height: 52px; }`,
/* <c9-11> */ `   /* 5.410.2 : le rond VRM ne recouvre plus le coin du panneau (son × ferme) */
  .carte[data-grand] .t5 .nom { font: 700 28px/34px -apple-system, "SF Pro Display", Inter, system-ui, sans-serif; max-width: 70%; color: var(--n-encre); }
  .carte[data-grand] .fermer { position: sticky; float: right; top: 0; width: 44px; height: 44px; border-radius: 22px; background: var(--n-carte-2); color: var(--n-encre); font-size: 22px; z-index: 2; }
  .carte[data-grand] .contenu > :not(.tete):not(.fermer):not(.b):not(style) { border-radius: 12px; }
  .carte[data-grand] .contenu > .gestes { background: transparent !important; padding: 0 !important; }
  .carte[data-grand] .listes5 { background: transparent; }
  .carte[data-grand] .seg5 { position: sticky; top: 0; z-index: 1; background: var(--vu-socle); grid-template-columns: repeat(4, minmax(0,1fr)) 52px; grid-auto-flow: row; }
  .carte[data-grand] .seg5 button { font-size: 15px; }
  .carte[data-grand] .reg5 { display: flex; align-items: center; justify-content: center; }
  .carte[data-grand] .panneau { margin-top: 12px; background: var(--n-carte); border-radius: 12px; padding: 4px 0; }
  .carte[data-grand] .panneau > .lu, .carte[data-grand] .panneau > .val { padding: 10px 16px; }
  .carte[data-grand] .rangs { max-height: none !important; overflow: visible; margin: 0; padding: 0; }
  .carte[data-grand] .rangs > li + li { border-top: .5px solid var(--n-trait); }
  .carte[data-grand] .rang { min-height: 72px; padding: 8px 16px; width: 100%; text-align: left; background: transparent; border: 0; font: inherit; color: inherit; cursor: pointer; display: flex; align-items: center; gap: 12px; text-decoration: none; }
  .carte[data-grand] .rang .vig { width: 56px; height: 56px; border-radius: 10px; flex: none; object-fit: cover; background: var(--n-carte-2); }
  .carte[data-grand] .rang .ti { font: 600 17px/22px -apple-system, Inter, system-ui, sans-serif; color: var(--n-encre); }
  .carte[data-grand] .rang .me { font: 400 15px/20px -apple-system, Inter, system-ui, sans-serif; color: var(--n-encre-2); display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] .rang .px { font: 600 17px/22px -apple-system, Inter, system-ui, sans-serif; color: var(--n-encre); font-variant-numeric: tabular-nums; }
  .carte[data-grand] .rang .px.quand { font: 400 13px/18px -apple-system, Inter, system-ui, sans-serif; color: var(--n-encre-2); }
  .carte[data-grand] .rang.nonlu .ti { font-weight: 700; }`,
/* <c9-12> */ `
  .carte[data-grand] li[data-ouverte] > .rang { background: var(--n-neutre); }`,
/* <c9-13> */ `

  /* 5.409 — à l'ordinateur, le grand panneau prend la forme de l'outil de référence : les onglets en BARRE LATÉRALE à
     gauche, la liste au centre ; Messages en deux volets (liste · conversation). Au téléphone : la liste empilée. */
  @media (min-width: 1024px) {
    .carte[data-grand] .listes5 { display: grid; grid-template-columns: 210px minmax(0,1fr); gap: 16px; align-items: start; }
    .carte[data-grand] .seg5 { grid-template-columns: none; grid-auto-flow: row; grid-auto-rows: 44px; background: transparent; padding: 0; gap: 2px; top: 0; }
    .carte[data-grand] .seg5 button { justify-content: flex-start; text-align: left; padding: 0 12px; border-radius: 10px; color: var(--n-encre); display: flex; align-items: center; }
    .carte[data-grand] .seg5 button[aria-selected="true"] { background: var(--n-carte); color: var(--n-encre); box-shadow: 0 1px 2px rgb(0 0 0/.12); }
    .carte[data-grand] .panneau { margin-top: 0; }
    .carte[data-grand] .reg5 { justify-content: flex-start !important; }}`,
/* <c9-14> */ `
  .carte .lot5 .rang .me, .carte [data-rel] .rang .me, .carte [data-ag-decisions] .rang .me { white-space: normal; overflow: visible; text-overflow: clip; }`,
/* <c9-15> */ `

  .carte[data-grand] .reg5 .lib5 { display: none; }
  @media (min-width: 1024px) { .carte[data-grand] .reg5 { gap: 10px; } .carte[data-grand] .reg5 .lib5 { display: inline; } }
  @media (max-width: 760px) { .carte[data-grand] .seg5 button { font-size: 13px; padding: 0 2px; } .carte[data-grand] .seg5 { grid-template-columns: repeat(4, minmax(0,1fr)) 44px; } }
  /* Le grand panneau a ses onglets : les liens « Messages › » de la petite carte n'y sont pas redits. */
  .carte[data-grand] .contenu > .liens { display: none; }`,
/* <c9-16> */ `@media (max-width: 760px) {
    .carte[data-grand] .seg5 { display: flex; overflow-x: auto; scrollbar-width: none; }
    .carte[data-grand] .seg5 button { flex: 0 0 auto; padding: 0 12px; }
  }`,
/* <c9-17> */ `
  /* 15 déc. (revue) — le bloc Republier Leboncoin : la marge des listes de l'app, rien de collé au bord, « Reprendre » sur sa ligne. */
  .carte .conf5[data-lbc-repub] { padding: 14px 16px 16px; }
  .carte .conf5[data-lbc-repub] .lr6-cpt { margin: 2px 0 0; padding: 0; color: var(--n-encre-2); font: 500 14px/20px var(--n-police, -apple-system, Inter, system-ui, sans-serif); }
  .carte .conf5[data-lbc-repub] .lr6-coupe { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; }
  .carte .conf5[data-lbc-repub] .lr6-coupe .note5 { flex: 1 1 180px; margin: 0; }
  .carte .conf5[data-lbc-repub] .lr6-coupe .vu-btn { flex: 0 0 auto; }
  .carte .conf5[data-lbc-repub] .rangs.lr6-l { max-height: none; min-height: 0; overflow: visible; padding: 0; border: .5px solid var(--n-trait); border-radius: 12px; background: var(--n-carte-2, transparent); }
  .carte .conf5[data-lbc-repub] .rangs.lr6-l > li { display: block; padding: 12px 14px; }
  .carte .conf5[data-lbc-repub] .rangs.lr6-l .q6 { margin-top: 10px; }
  .carte .conf5[data-lbc-repub] .rangs.lr6-l .q6 .vu-btn { align-self: stretch; }
  .carte .conf5[data-ann-confirme="republier_lbc"] .pq6 { margin: 0; }
  .carte .conf5[data-ann-confirme="republier_lbc"] .outils, .carte[data-grand] .conf5[data-ann-confirme="republier_lbc"] .outils { display: flex; flex-direction: row-reverse; flex-wrap: nowrap; align-items: stretch; gap: 8px; justify-content: flex-start; }
  .carte .conf5[data-ann-confirme="republier_lbc"] .outils .vu-btn, .carte[data-grand] .conf5[data-ann-confirme="republier_lbc"] .outils .vu-btn { flex: 1 1 0; width: auto; min-width: 0; min-height: 44px; margin: 0; }`,
/* <c9-18> */ ` .carte .conf5[data-lbc-repub] [data-lbc-repub-compteur], .carte[data-grand] .conf5[data-lbc-repub] [data-lbc-repub-compteur] { padding: 0; }`,
/* <c9-19> */ `
  .carte[data-grand] .contenu { height: 100%; }
  .carte[data-grand] .contenu > .vx6 { background: transparent !important; box-shadow: none !important; padding: 0 !important; margin: 0 !important; border-radius: 0 !important; height: 100%; }
  .vx6 { display: grid; grid-template-columns: 232px minmax(0, 1fr); height: 100%; color: var(--n-encre); font: 400 15px/20px -apple-system, "SF Pro Text", Inter, system-ui, sans-serif; }
  .vx6[data-reduit] { grid-template-columns: 64px minmax(0, 1fr); }`,
/* <c9-20> */ `
  /* 30 déc. Ventes en trois groupes (maquette) : en-têtes de groupe ; « À expédier » en cartes, le reste en rangées serrées sous un seul cadre. */
  .carte[data-grand] .table6[data-groupes9] { border: 0 !important; background: transparent !important; box-shadow: none !important; }
  /* 31 déc. (audit #8) UNE grille pour l'en-tête et chaque groupe : l'en-tête garde la grille des rangées (plus de flex), chaque groupe garde toutes ses colonnes. */
  @media (min-width: 761px) { .carte[data-grand] .table6[data-groupes9] > .th6r { border: 0 !important; background: transparent !important; } }
  .carte[data-grand] .gv9-t { margin: 18px 2px 8px; font: 600 13px/18px var(--n-police); color: var(--n-encre); } .carte[data-grand] .gv9-t span { margin-left: 6px; color: var(--n-encre-2); font-weight: 500; }
  /* 31 déc. (Julien : « pourquoi il y en a deux sur la même ligne ? ») « À expédier » = UNE ligne par vente, comme En route : mêmes rangées, la date limite et le bordereau en plus (colonnes cachées ailleurs). */
  .carte[data-grand] .table6[data-groupes9] .rangs { border: 1px solid var(--n-trait); border-radius: 14px; background: var(--n-carte); overflow: hidden; }
  .carte[data-grand] .table6[data-groupes9] .rangs[data-gv9="a_expedier"] { border-color: color-mix(in srgb, var(--n-accent) 38%, var(--n-trait)); }
  .carte[data-grand] .table6[data-groupes9] .rangs:not([data-gv9="a_expedier"]) .cel6:is([data-col="limite"], [data-col="bordereau"]) { visibility: hidden; }
  .carte[data-grand] .table6[data-groupes9] .rangs { min-height: 0; } @media (max-width: 760px) { .carte[data-grand] .table6[data-groupes9] .rangs:not([data-gv9="a_expedier"]) .cel6:is([data-col="limite"], [data-col="bordereau"]) { display: none !important; } }
  /* 30 déc. (refonte « carré ») L'EN-TÊTE D'ÉTAT d'une liste : son nombre en titre, l'âge de la lecture dessous (Annonces, Favoris). */
  .carte[data-grand] .vx6 :is([data-ann-n], [data-fav6-n]) { display: block; font: 700 22px/28px var(--n-police); letter-spacing: -.015em; color: var(--n-encre); } .carte[data-grand] .vx6 :is([data-ann-n], [data-fav6-n]) .n6-lu { display: block; margin-top: 2px; font: 400 13px/18px var(--n-police); letter-spacing: 0; color: var(--n-encre-2); }`,
/* <c9-21> */ `
  @media (max-width: 760px) { .carte[data-grand] .vx6 .tete6 > .pc9 { flex: none !important; max-width: none !important; margin-right: 0 !important; overflow: hidden; }}`,
/* <c9-22> */ `
  .vx6[data-tel10] .vj6.vj6-t { display: inline-grid; grid-template-columns: auto; margin: 0 0 0 6px; padding: 4px 10px; gap: 0; } .vx6[data-tel10] .vj6-t small, .vx6[data-tel10] .side6 .vj6 { display: none; } .vx6[data-tel10] .vj6-t span { font-size: 12px; line-height: 14px; }`,
/* <c9-23> */ `
  .vx6[data-reduit] .nav6 span, .vx6[data-reduit] .grp6, .vx6[data-reduit] .marque6 b { display: none; }
  .vx6[data-reduit] .nav6 { justify-content: center; padding: 0; }`,
/* <c9-24> */ `
  .vx6 input[type=checkbox] { accent-color: var(--n-accent); }
  @media (prefers-color-scheme: dark) { .vx6 { color-scheme: dark; } }`,
/* <c9-25> */ `
  .vx6 { grid-template-rows: minmax(0, 1fr); }
  .vx6 > .side6, .vx6 > .main6 { min-height: 0; }`,
/* <c9-26> */ `
  .carte[data-grand] .corps6 .deux5 { min-height: calc(100vh - 120px); }
  .carte[data-grand] .corps6 .gauche5 .rangs .rang { min-height: 64px; }`,
/* <c9-27> */ `
  .carte[data-grand] .vx6 .geste6 .contre6 .prix6 { width: 144px; padding-left: 12px !important; padding-right: 26px !important; background-color: var(--n-fond) !important; box-shadow: inset 0 0 0 1px var(--n-trait) !important; border-radius: 12px !important; color: var(--n-encre) !important; }
  .carte[data-grand] .vx6 .geste6 .contre6 .prix6::placeholder { color: var(--n-encre-2); opacity: 1; }
  .carte[data-grand] .vx6 .geste6 .contre6 .prix6:focus { box-shadow: inset 0 0 0 1.5px var(--n-encre) !important; }`,
/* <c9-28> */ `
  .carte [data-offres-vitrine].vt6 { position: relative; display: block; max-width: 560px; margin: 0 16px 16px; padding: 16px; border-radius: 16px; background: var(--vf-carte);
    color: var(--vf-encre); box-shadow: inset 0 0 0 1px rgba(45,212,191,.55), 0 0 0 1px rgba(45,212,191,.10), 0 10px 32px rgba(45,212,191,.10); font: 15px/1.4 -apple-system, Inter, system-ui, sans-serif; }`,
/* <c9-29> */ `
  .carte button[data-offres-vitrine].vt6-l { all: unset; grid-column: 1 / -1; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 12px; width: calc(100% - 32px); max-width: 560px; min-height: 60px; margin: 0 16px 16px; padding: 10px 12px;
    border-radius: 14px; background: var(--vf-carte); color: var(--vf-encre); box-shadow: inset 0 0 0 1px rgba(45,212,191,.32); font: 15px/1.35 -apple-system, Inter, system-ui, sans-serif; transition: box-shadow 160ms ease-out, transform 90ms ease-out; }
  .carte button[data-offres-vitrine].vt6-l:hover { box-shadow: inset 0 0 0 1px rgba(45,212,191,.6), 0 0 18px rgba(45,212,191,.12); }
  .carte button[data-offres-vitrine].vt6-l:active { filter: brightness(.94); }`,
/* <c9-30> */ `
  .carte [data-offres-vitrine].vt6.of8 { --vf-fond: #0B0B0D; --vf-carte: #0B0B0D; --vf-filet: #27272B; --vf-encre: #F5F5F7; --vf-gris: #9A9AA2; --vf-vert: #5EC8CF; --vf-vert-doux: rgb(94 200 207 / .09); --vf-bord: #3A3A40; padding: 22px 24px 28px; border-radius: 10px; box-shadow: inset 0 0 0 1px var(--vf-filet); }`,
/* <c9-31> */ `
  @media (max-width: 480px) { .carte [data-offres-vitrine].vt6.of8 { padding: 14px 14px 20px; }}`,
/* <c9-32> */ `
  /* 5.805 — ANNONCES, sobre et en noir (captures de Julien, 26 déc.) */
  @media (min-width: 761px) {   /* (26 déc., 5.806) à l’ordinateur seul : au téléphone la case s’étirait et ne se voyait plus */
  .carte[data-grand] :is(.case5, .tout5, .cols5-l label) input[type="checkbox"] { appearance: none; -webkit-appearance: none; width: 20px; height: 20px; margin: 0; flex: none; border-radius: 6px; border: 1.5px solid var(--n-gris-bord, #4A4A52); background: transparent center / 14px no-repeat; cursor: pointer; }
  .carte[data-grand] :is(.case5, .tout5, .cols5-l label) input[type="checkbox"]:checked { border-color: var(--n-encre); background-color: var(--n-encre); background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 14 14'%3E%3Cpath d='M3 7.4 6 10.2 11 4.4' fill='none' stroke='%23808084' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
  }
  .carte[data-grand] .n6 .vue5 button { width: 44px; min-width: 44px; padding: 0; display: inline-grid; place-items: center; } .carte[data-grand] .n6 .vue5 button::before { content: none !important; }
  .carte[data-grand] .grille5 { grid-template-columns: repeat(auto-fill, minmax(208px, 1fr)); gap: 16px; padding: 8px 16px 16px; }
  .carte[data-grand] .grille5 li { display: grid; grid-template-columns: 44px 1fr auto 44px; grid-template-rows: 44px auto; border: 1px solid var(--n-trait); border-radius: 18px; background: var(--n-carte); overflow: hidden; }
  .carte[data-grand] .grille5 .case5, .carte[data-grand] .grille5 li[data-coche] > .case5 { position: static; grid-area: 1 / 1; background: transparent; border-radius: 0; }
  .carte[data-grand] .grille5 .num5 { position: static; grid-area: 1 / 3; background: transparent; color: var(--n-encre-2); box-shadow: none; min-width: 44px; padding: 0 6px; font-size: 13px; }
  .carte[data-grand] .grille5 .plus6 { grid-area: 1 / 4; width: 44px; height: 44px; }
  .carte[data-grand] .grille5 .carte5 { grid-area: 2 / 1 / 3 / -1; background: transparent; border-radius: 0; align-content: start; min-width: 0; padding-bottom: 14px; }
  .carte[data-grand].carte .grille5 .carte5 :is(img, .vig) { width: 100% !important; height: auto !important; max-width: none !important; aspect-ratio: 1 !important; object-fit: cover !important; border-radius: 0 !important; margin: 0 !important; }
  .carte[data-grand].carte .n6 .vue5 button::before, .carte[data-grand].carte .n6 .vue5 button::after { content: none !important; display: none !important; } .carte[data-grand].carte .vx6 .n6 .vue5.vue5 > button.vu-btn, .carte[data-grand].carte .vx6 .n6 .vue5.vue5 > button { background-image: none !important; padding: 0 !important; }
  .carte[data-grand].carte .grille5 .carte5 { border-radius: 0 !important; }`,
/* <c9-33> */ `
  .carte[data-grand] .grille5 .carte5 .ti { padding: 12px 14px 0; font: 500 15px/21px var(--n-police, system-ui); white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; min-height: 54px; box-sizing: border-box; }
  .carte[data-grand] .grille5 .carte5 .px5 { padding: 6px 14px 0; font: 600 16px/22px var(--n-police, system-ui); font-variant-numeric: tabular-nums; } .carte[data-grand] .grille5 .carte5 .me { padding: 6px 14px 0; }
  .carte[data-grand] .grille5 li[data-coche] { border-color: var(--n-encre); } .carte[data-grand] .grille5 li[data-coche]::after { border-radius: 18px; }
  .carte[data-grand] .ann6-bas { position: sticky; bottom: 0; z-index: 6; width: fit-content; max-width: calc(100% - 32px); box-sizing: border-box; margin: 12px auto; padding: 8px 10px 8px 18px; border-radius: 24px; border: 1px solid var(--n-gris-bord, var(--n-trait)); background: var(--n-carte-2); box-shadow: 0 12px 32px rgb(0 0 0 / .45); }
  .carte[data-grand] .ann6-b { min-height: 44px; border-radius: 14px; } .carte[data-grand] .ann6-pl { top: auto; bottom: calc(100% + 10px); }`,
/* <c9-34> */ `
  @media (max-width: 760px) { .carte[data-grand] .grille5 { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; padding: 8px 12px; } .carte[data-grand] .grille5 .carte5 .ti { padding: 10px 10px 0; font-size: 14px; line-height: 20px; min-height: 50px; } .carte[data-grand] .grille5 .carte5 :is(.px5, .me) { padding-left: 10px; padding-right: 10px; }}`,
/* <c9-35> */ `@media (max-width: 760px) {
    .carte[data-grand] .ann6-bas { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); width: calc(100% - 16px); max-width: none; margin: 8px; gap: 4px; padding: 6px 8px 8px; border-radius: 20px; align-items: center; }
    .carte[data-grand] .ann6-bas > .ann6-n { grid-column: 1 / 5; margin: 0 0 0 6px; order: 0; } .carte[data-grand] .ann6-bas > [data-ann-rien] { grid-column: 5 / 7; order: 0; justify-self: end; min-height: 44px; }
    .carte[data-grand] .ann6-bas > .ann6-g { display: contents; } .carte[data-grand] .ann6-bas > .ann6-g > .ann6-b, .carte[data-grand] .ann6-bas > .ann6-plus { order: 1; }
    .carte[data-grand].carte .ann6-bas > .ann6-g > .ann6-b, .carte[data-grand].carte .ann6-plus > summary { display: flex; flex-direction: column; justify-content: center; gap: 3px; width: 100%; min-width: 0; min-height: 52px; padding: 4px 0; font-size: 11px; line-height: 14px; }
    .carte[data-grand] .ann6-bas > .ann6-g > .ann6-pq { order: 2; grid-column: 1 / -1; max-width: none; text-align: center; } .carte[data-grand] .ann6-pl { left: auto; right: 0; } }`,
/* <c9-36> */ `
  .carte[data-grand] .geste6 .vu-btn:not(.vu-plein) { background: var(--n-carte-2); color: var(--n-encre); box-shadow: none; }
  .carte[data-grand] .geste6 .rg6:last-child { border-bottom: 0; }`,
/* <c9-37> */ `
  .carte[data-grand] a.vu-btn { text-decoration: none; display: inline-flex; width: auto; }`,
/* <c9-38> */ `@media (max-width: 760px) {
    .vx6, .vx6[data-reduit] { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) auto; }}`,
/* <c9-39> */ `@media (max-width: 760px) {
    .vx6[data-reduit] .nav6 span { display: inline; }}`,
/* <c9-40> */ `
  @media (max-width: 760px) {
    .vx6 { grid-template-rows: minmax(0, 1fr) auto; }}`,
/* <c9-41> */ `@media (max-width: 760px) {
    .vx6[data-plus] .plus6g { display: flex; flex-direction: column; position: fixed; left: 0; right: 0; bottom: calc(56px + env(safe-area-inset-bottom)); z-index: 41; margin: 0; padding: 8px 8px 10px; border-radius: 18px 18px 0 0; background: var(--n-carte); box-shadow: 0 -10px 40px rgb(0 0 0 / .22); }
    .vx6[data-plus] .plus6t { display: block; padding: 6px 12px 8px; font: 600 13px/18px -apple-system, Inter, system-ui, sans-serif; color: var(--n-encre-2); }
    .vx6[data-plus] .plus6g .nav6 { flex-direction: row; justify-content: flex-start; gap: 14px; width: 100%; min-height: 52px; padding: 0 12px; font: 500 17px/22px -apple-system, Inter, system-ui, sans-serif; }
    .vx6[data-plus] .plus6g .bas6 { margin: 4px 0 0; padding: 4px 0 0; border-top: .5px solid var(--n-trait); }}`,
/* <c9-42> */ `@media (max-width: 760px) {
    .carte[data-grand] input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), .carte[data-grand] select, .carte[data-grand] textarea { font-size: 16px !important; }
    /* Les menus Statut / Colonnes : une feuille du bas, un voile derrière (le toucher sur le voile la referme). */
    .carte[data-grand] details.cols5[open] > summary::before { content: ''; position: fixed; inset: 0; z-index: 40; background: rgb(0 0 0 / .32); cursor: default; }
    .carte[data-grand] details.cols5 > .cols5-l { position: fixed; left: 0; right: 0; top: auto; bottom: 0; z-index: 41; min-width: 0; max-height: 70vh; overflow-y: auto; overscroll-behavior: contain; border-radius: 18px 18px 0 0; padding: 10px 8px max(12px, env(safe-area-inset-bottom)); box-shadow: 0 -10px 40px rgb(0 0 0 / .22); }
    .carte[data-grand] details.cols5 > .cols5-l label { min-height: 52px; font-size: 17px; }}`,
/* <c9-43> */ `
  .carte[data-grand] .vx6 { font: 400 14px/20px var(--n-police); color: var(--n-encre); -webkit-font-smoothing: antialiased; }
  .carte[data-grand] .vx6 svg { stroke-width: 1.5; }
  .carte[data-grand] .main6 { background: var(--n-fond); }
  .carte[data-grand] .corps6 { background: var(--n-fond); }
  /* En-tête : « Titre · puce de compte » à gauche, ⟳ et × à droite ; blanc, un filet dessous. */
  .carte[data-grand] .tete6 { background: var(--n-carte); border-bottom: 1px solid var(--n-trait); min-height: 52px; gap: 8px; }
  .carte[data-grand] .tete6 h1 { font: 600 18px/24px var(--n-police); letter-spacing: -.2px; color: var(--n-encre); }
  .carte[data-grand] .rond6 { color: var(--n-encre-2); font-size: 18px; border-radius: 8px; }
  .carte[data-grand] .tete6 .fermer, .carte[data-grand] .tete6 .rond6.fermer { background: transparent; width: 44px; height: 44px; }
  .carte[data-grand] .rond6:hover { background: var(--n-neutre); }
  /* Les contrôles : 36 dessinés, 44 touchés. */
  .carte[data-grand] .vx6 .vu-btn, .carte[data-grand] .vx6 .imp6, .carte[data-grand] .vx6 .maj6, .carte[data-grand] .vx6 .filtre5, .carte[data-grand] .vx6 details.cols5 > summary,
  .carte[data-grand] .vx6 .fp-ins button, .carte[data-grand] .vx6 .fp-ajout, .carte[data-grand] .vx6 .fl-puce, .carte[data-grand] .vx6 .pu6,
  .carte[data-grand] .vx6 .vu-seg button, .carte[data-grand] .vx6 .seg6 button {
    box-sizing: border-box; min-height: 44px; padding: 0 12px; border: 4px solid transparent !important; border-left-width: 0 !important; border-right-width: 0 !important;
    background-clip: padding-box !important; border-radius: 8px / 12px; box-shadow: inset 0 0 0 1px var(--n-trait); background-color: var(--n-carte); color: var(--n-encre);
    font: 500 14px/20px var(--n-police); letter-spacing: 0; text-decoration: none; }
  .carte[data-grand] .vx6 .vu-btn:hover:not(:disabled), .carte[data-grand] .vx6 .imp6:hover:not(:disabled), .carte[data-grand] .vx6 .maj6:hover, .carte[data-grand] .vx6 details.cols5 > summary:hover { background-color: var(--n-carte-2); }
  .carte[data-grand] .vx6 .vu-btn.vu-plein, .carte[data-grand] .vx6 .vu-plein { background-color: var(--n-encre) !important; color: var(--n-carte) !important; box-shadow: none !important; font-weight: 600; }
  .carte[data-grand] .vx6 .vu-btn.vu-plein:hover:not(:disabled) { filter: brightness(1.12); }
  .carte[data-grand] .vx6 .vu-btn.vu-sec, .carte[data-grand] .vx6 .geste6 .vu-btn:not(.vu-plein), .carte[data-grand] .vx6 .champ6.ot6 .vu-btn { background-color: var(--n-carte); color: var(--n-encre); box-shadow: inset 0 0 0 1px var(--n-trait); }
  .carte[data-grand] .vx6 .vu-btn:active:not(:disabled) { filter: brightness(.94); }
  .carte[data-grand] .vx6 .vu-lien { min-height: 44px; padding: 0 4px; font: 500 14px/20px var(--n-police); color: var(--n-encre); text-decoration: none; }
  .carte[data-grand] .vx6 .vu-lien:hover { text-decoration: underline; text-underline-offset: 3px; }
  /* Les filtres et segments : des puces à contour, la choisie enfoncée (fond gris clair, contour d'encre). */
  .carte[data-grand] .vx6 .vu-seg, .carte[data-grand] .vx6 .seg6 { background: transparent !important; padding: 0; gap: 6px; border-radius: 0; box-shadow: none; }
  .carte[data-grand] .vx6 .vu-seg button, .carte[data-grand] .vx6 .seg6 button { color: var(--n-encre-2); padding: 0 10px; font-size: 13px; }
  .carte[data-grand] .vx6 .vu-seg button b, .carte[data-grand] .vx6 .seg6 button b { font-weight: 600; color: var(--n-encre-3); opacity: 1; margin-left: 4px; font-variant-numeric: tabular-nums; }
  .carte[data-grand] .vx6 .vu-seg button[aria-selected="true"], .carte[data-grand] .vx6 .vu-seg button[aria-pressed="true"], .carte[data-grand] .vx6 .seg6 button[aria-selected="true"], .carte[data-grand] .vx6 .seg6 button[aria-pressed="true"],
  .carte[data-grand] .vx6 .pu6[aria-pressed="true"], .carte[data-grand] .vx6 .fl-puce[aria-pressed="true"] {
    background-color: var(--n-neutre) !important; color: var(--n-encre) !important; box-shadow: inset 0 0 0 1px var(--n-encre-3) !important; }
  .carte[data-grand] .vx6 .vu-seg button[aria-selected="true"] b, .carte[data-grand] .vx6 .seg6 button[aria-pressed="true"] b, .carte[data-grand] .vx6 .seg6 button[aria-selected="true"] b { color: var(--n-encre-2); }
  .carte[data-grand] .vx6 .ven6-seg { display: flex; flex-wrap: nowrap; overflow-x: auto; scrollbar-width: none; gap: 6px; margin: 10px 16px 0; padding: 0; }
  .carte[data-grand] .vx6 .ven6-seg::-webkit-scrollbar { display: none; }
  .carte[data-grand] .vx6 .ven6-seg button { flex: 0 0 auto; }
  /* Les champs : blancs, contour fin, rayon 8, dessinés à 36. */
  .carte[data-grand] .vx6 .cherche5, .carte[data-grand] .vx6 .act5, .carte[data-grand] .vx6 .prix6, .carte[data-grand] .vx6 .geste6 select, .carte[data-grand] .vx6 .fp6 select, .carte[data-grand] .vx6 .fl-filtres select,
  .carte[data-grand] .vx6 .champ6 input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), .carte[data-grand] .vx6 .env6-libre input, .carte[data-grand] .vx6 .fp6 .cd6-l input[type=number] {
    box-sizing: border-box; min-height: 44px; padding: 0 10px; border: 4px solid transparent !important; border-left-width: 0 !important; border-right-width: 0 !important; background-clip: padding-box !important;
    border-radius: 8px / 12px; background-color: var(--n-carte); box-shadow: inset 0 0 0 1px var(--n-trait); color: var(--n-encre); font: 400 14px/20px var(--n-police); }
  .carte[data-grand] .vx6 .cherche5::placeholder { color: var(--n-encre-3); }
  .carte[data-grand] .vx6 .act5 { color: var(--n-encre-2); }
  .carte[data-grand] .vx6 .cherche5:focus, .carte[data-grand] .vx6 .act5:focus, .carte[data-grand] .vx6 .champ6 input:focus, .carte[data-grand] .vx6 .prix6:focus { outline: none; box-shadow: inset 0 0 0 1.5px var(--n-encre); }
  .carte[data-grand] .vx6 textarea { border: 1px solid var(--n-trait) !important; border-radius: 8px; background: var(--n-carte); color: var(--n-encre); box-shadow: var(--n-ombre-xs); }
  .carte[data-grand] .vx6 input[type=checkbox] { accent-color: var(--n-accent); width: 16px; height: 16px; }
  /* La barre d'outils : blanche, un filet dessous. */
  .carte[data-grand] .barre6 { background: var(--n-carte); border-bottom: 1px solid var(--n-trait); padding: 8px 16px; gap: 6px; }
  .carte[data-grand] .n6 { padding: 10px 16px 8px; font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .n6 .vue5 button { min-width: 44px; padding: 0 8px; }
  /* Les tableaux : une carte blanche à contour, rayon 12, ombre douce ; des rangées séparées d'un filet très clair. */
  .carte[data-grand] .table6, .carte[data-grand] .corps6 .table5 { margin: 0 16px; border: 1px solid var(--n-trait); border-radius: 12px; background: var(--n-carte); box-shadow: var(--n-ombre); overflow: hidden; }
  .carte[data-grand] .table6 .rangs > li + li, .carte[data-grand] .corps6 .table5 .rangs > li + li, .carte[data-grand] .rangs > li + li { border-top: 1px solid var(--n-filet); }
  .carte[data-grand] .th6r { background: var(--n-carte); border-bottom: 1px solid var(--n-trait); min-height: 44px; }
  .carte[data-grand] .th6 { font: 500 12px/16px var(--n-police); color: var(--n-encre-2); min-height: 44px; }
  .carte[data-grand] .tr6 { min-height: 56px; }
  .carte[data-grand] .table6 li[data-coche] > .tr6 { background: var(--n-carte-2); }
  .carte[data-grand] .art6 { min-height: 56px; gap: 10px; }
  .carte[data-grand] .art6 .vig, .carte[data-grand] .rang .vig, .carte[data-grand] .fl-r-l .vig, .carte[data-grand] .fl-r-l img, .carte[data-grand] .vig6 { border-radius: 10px; background: var(--n-gris-fond); box-shadow: 0 0 0 1px rgb(0 0 0/.04); }
  .carte[data-grand] .art6 .ti { font: 400 14px/18px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .art6 .st6 { font: 400 12px/16px var(--n-police); color: var(--n-encre-3); margin-top: 2px; }`,
/* <c9-44> */ `
  .carte[data-grand] .cel6 { font: 400 13px/18px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .cel6[data-col="prix"] b, .carte[data-grand] .cel6 b { font-weight: 600; }
  .carte[data-grand] .plus6 { color: var(--n-encre-2); font-size: 18px; border-radius: 8px; }
  /* Les étiquettes : pastel franches, 20 px, un liseré de la même teinte. */
  .carte[data-grand] .et6 { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 999px; font: 600 12px/1 var(--n-police); background: var(--n-gris-fond); color: var(--n-gris); box-shadow: inset 0 0 0 1px var(--n-gris-bord); }
  .carte[data-grand] .et6[data-ton="ambre"] { background: var(--n-ambre-fond); color: var(--n-ambre); box-shadow: inset 0 0 0 1px var(--n-ambre-bord); }
  .carte[data-grand] .et6[data-statut="en_vente"], .carte[data-grand] .et6[data-statut="finalisee"], .carte[data-grand] .et6[data-statut="envoye"], .carte[data-grand] .et6[data-statut="offre"] { background: var(--n-vert-fond); color: var(--n-vert); box-shadow: inset 0 0 0 1px var(--n-vert-bord); }
  .carte[data-grand] .et6[data-statut="en_route"], .carte[data-grand] .et6[data-ton="accent"] { background: var(--n-teal-fond); color: var(--n-teal); box-shadow: inset 0 0 0 1px var(--n-teal-bord); }
  /* La plaque N° : fine et discrète (20 px, 12 px, gris très clair, encre) — plus de kraft, de coin coupé ni d'œillet. */
  .carte[data-grand] .vu-n, .carte[data-grand] .plaque { height: 20px; padding: 0 6px; gap: 2px; align-items: center; border-radius: 5px; clip-path: none; background: var(--vu-kraft); color: var(--vu-kraft-encre);
    box-shadow: inset 0 0 0 1px var(--vu-kraft-bord); font: 600 12px/20px var(--n-police); vertical-align: 1px; }
  .carte[data-grand] .vu-n::before, .carte[data-grand] .plaque::before { display: none; }
  .carte[data-grand] .vu-n small, .carte[data-grand] .plaque i { font-size: 11px; font-weight: 500; color: var(--vu-kraft-doux); }
  .carte[data-grand] .vu-n.vu-grand { height: 24px; padding: 0 8px; font-size: 14px; line-height: 24px; clip-path: none; }
  .carte[data-grand] .vu-n.vu-grand small { font-size: 12px; }
  .carte[data-grand] .et5, .carte[data-grand] .st5 { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 999px; font: 600 12px/1 var(--n-police); background: var(--n-gris-fond); color: var(--n-gris); box-shadow: inset 0 0 0 1px var(--n-gris-bord); white-space: nowrap; }
  .carte[data-grand] .et5[data-etat="on"] { background: var(--n-vert-fond); color: var(--n-vert); box-shadow: inset 0 0 0 1px var(--n-vert-bord); }
  .carte[data-grand] .st5[data-statut="nouveau"] { background: var(--n-ambre-fond); color: var(--n-ambre); box-shadow: inset 0 0 0 1px var(--n-ambre-bord); }
  .carte[data-grand] .vx6 select { box-sizing: border-box; min-height: 44px; padding: 0 10px; border: 4px solid transparent !important; border-left-width: 0 !important; border-right-width: 0 !important; background-clip: padding-box !important;
    border-radius: 8px / 12px; background-color: var(--n-carte); box-shadow: inset 0 0 0 1px var(--n-trait); color: var(--n-encre); font: 400 14px/20px var(--n-police); }
  .carte[data-grand] .tr6 .plus6 { font-size: 16px; }
  .carte[data-grand] .cols5-l label b, .carte[data-grand] .cols5-l label span { font-size: inherit; }
  /* Les listes (Messagerie, Notifications, Accueil…) : la même échelle. */
  .carte[data-grand] .rang { min-height: 56px; padding: 8px 16px; gap: 10px; }
  .carte[data-grand] .rang .vig { width: 48px; height: 48px; }
  .carte[data-grand] .rang .ti { font: 500 14px/18px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .rang.nonlu .ti { font-weight: 600; }
  .carte[data-grand] .rang .me { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .rang .px { font: 600 14px/18px var(--n-police); }
  .carte[data-grand] .rang .px.quand { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .av6 { width: 36px; height: 36px; font: 600 13px/1 var(--n-police); background: var(--n-gris-fond); color: var(--n-gris); }
  .carte[data-grand] .au6-t h2 { font: 600 18px/24px var(--n-police); letter-spacing: -.2px; }
  .carte[data-grand] .au6-t p, .carte[data-grand] .note5, .carte[data-grand] .fp6 .fp-sous, .carte[data-grand] .et10-n, .carte[data-grand] .fl-note { font: 400 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .sec6 h3, .carte[data-grand] .grp5 h3, .carte[data-grand] .grp6 { font: 500 12px/16px var(--n-police); letter-spacing: 0; text-transform: none; color: var(--n-encre-2); }
  .carte[data-grand] .geste6 h3, .carte[data-grand] .fp6 h3, .carte[data-grand] .conv5-t b { font: 600 15px/20px var(--n-police); letter-spacing: -.1px; color: var(--n-encre); }
  .carte[data-grand] .rg6, .carte[data-grand] .rg5, .carte[data-grand] .champ6 { border-bottom: 1px solid var(--n-filet); border-top-color: var(--n-filet); }
  .carte[data-grand] .rg6 { min-height: 52px; }
  .carte[data-grand] .rg6 b, .carte[data-grand] .champ6 b, .carte[data-grand] .fp-vt b, .carte[data-grand] .fp-rt b { font: 500 14px/20px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .rg6 small, .carte[data-grand] .champ6 small, .carte[data-grand] .champ6 .note5 { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .rg6 .v6, .carte[data-grand] .cd6-l output { font: 600 14px/20px var(--n-police); }
  .carte[data-grand] .rg5 { font: 400 14px/20px var(--n-police); }
  .carte[data-grand] .rg5 i { font-size: 16px; color: var(--n-encre-3); }
  .carte[data-grand] .f5 { background: var(--n-carte); padding: 10px 12px; }
  .carte[data-grand] .f5 span { font: 500 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .f5 b { font: 600 14px/20px var(--n-police); }
  .carte[data-grand] .desc5, .carte[data-grand] .conv5 .bulle { font: 400 14px/20px var(--n-police); }
  .carte[data-grand] .conv5 .bulle { border-radius: 12px; background: var(--n-carte-2); border: 1px solid var(--n-filet); }
  /* Les tuiles de chiffres (Accueil, Santé, Statistiques) : cartes blanches, libellé 12, chiffre 20. */
  .carte[data-grand] .tuiles6 { gap: 8px; }
  .carte[data-grand] .tu6 { background: var(--n-carte); border: 1px solid var(--n-trait); border-radius: 12px; box-shadow: var(--n-ombre); padding: 12px; }
  .carte[data-grand] .tu6 span { font: 500 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .tu6 b { font: 600 20px/28px var(--n-police); letter-spacing: -.2px; margin-top: 2px; }
  .carte[data-grand] .ag5-t { background: var(--n-carte); border-color: var(--n-trait); }
  .carte[data-grand] .ag5-t b { font: 600 18px/24px var(--n-police); }
  /* Les blocs posés (Accueil, gestes, offres) : des surfaces blanches à contour, jamais des fonds gris lourds. */
  .carte[data-grand] .geste6, .carte[data-grand] .conf5 { background: var(--n-carte); border: 1px solid var(--n-trait); border-radius: 12px; box-shadow: var(--n-ombre); }
  .carte[data-grand] .conf5 { font: 500 14px/20px var(--n-police); }
  .carte[data-grand] .fav6-file { background: var(--n-ambre-fond); box-shadow: inset 0 0 0 1px var(--n-ambre-bord); border-radius: 12px; }
  .carte[data-grand] .fav6-file > span { font: 600 14px/20px var(--n-police); }
  .carte[data-grand] .fav6-bas, .carte[data-grand] .ven6-conf { background: var(--n-carte); border: 1px solid var(--n-trait); border-radius: 12px; box-shadow: 0 4px 16px rgb(16 24 40/.08); }
  .carte[data-grand] .fav6-bas-t { font: 600 14px/20px var(--n-police); }
  .carte[data-grand] .fav6-bas-t small { font: 400 12px/16px var(--n-police); }
  .carte[data-grand] .ext6 { margin: 8px 16px 0; }
  .carte[data-grand] .ext6 > * { background: var(--n-carte) !important; border: 1px solid var(--n-trait); border-radius: 12px !important; box-shadow: var(--n-ombre) !important; color: var(--n-encre) !important; }
  .carte[data-grand] .ext6 > :not(.champ6) { padding: 12px 14px !important; }
  .carte[data-grand] .ext6 .principal .p-t { font: 600 14px/20px var(--n-police); }
  .carte[data-grand] .ext6 .principal .p-t .p-n { font-size: 15px; }
  .carte[data-grand] .ext6 .principal .p-l2 { font: 500 13px/18px var(--n-police); }
  .carte[data-grand] .ext6 .vu-bandeau { background: var(--n-carte-2); color: var(--n-encre); border: 1px solid var(--n-trait); }
  /* L'onglet de travail : UNE ligne discrète « ● Onglet de travail actif · Voir » (le chemin reste dit à l'ordinateur). */
  .carte[data-grand] .ext6 > .champ6.ot6 { display: flex; flex-direction: row; align-items: center; gap: 8px; min-height: 44px; padding: 0 4px 0 12px; border: 1px solid var(--n-trait); border-radius: 8px !important; box-shadow: none !important; background: var(--n-carte) !important; }
  .carte[data-grand] .champ6.ot6 { justify-content: flex-start; gap: 8px; }
  .carte[data-grand] .champ6.ot6 > span { flex: 0 1 auto; flex-direction: row; align-items: baseline; gap: 6px; min-width: 0; overflow: hidden; }
  .carte[data-grand] .champ6.ot6::before { content: ''; flex: none; width: 6px; height: 6px; border-radius: 3px; background: var(--n-accent); }
  .carte[data-grand] .champ6.ot6[data-onglet-travail="repos"]::before { background: var(--n-encre-3); }
  .carte[data-grand] .champ6.ot6 b { font: 500 13px/18px var(--n-police); color: var(--n-encre); white-space: nowrap; }
  .carte[data-grand] .champ6.ot6 .note5 { font: 400 12px/16px var(--n-police); color: var(--n-encre-3); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .carte[data-grand] .champ6.ot6 .vu-btn { min-height: 44px; padding: 0 10px; border: 0 !important; box-shadow: none !important; background: transparent !important; font: 500 13px/18px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .champ6.ot6 .vu-btn:hover { text-decoration: underline; text-underline-offset: 3px; }
  /* Seule dans son bloc, la ligne fait partie de la tête : blanche sous le titre, un filet dessous, « · Voir » à la suite. */
  .carte[data-grand] .ext6:has(> .champ6.ot6:only-child) { margin: 0; }
  .carte[data-grand] .ext6 > .champ6.ot6:only-child { min-height: 44px; padding: 0 8px 0 16px; border: 0; border-bottom: 1px solid var(--n-trait); border-radius: 0 !important; background: var(--n-carte) !important; justify-content: flex-start; }
  .carte[data-grand] .champ6.ot6 > span { flex: 0 1 auto; }
  .carte[data-grand] .champ6.ot6 .vu-btn { padding: 0 8px 0 0; }
  .carte[data-grand] .champ6.ot6 .vu-btn::before { content: '·'; margin-right: 6px; color: var(--n-encre-3); }
  /* Le parcours en étapes (favoris) : des pastilles numérotées et leur nom ; au téléphone, une barre de progression fine
     de 4 segments, et « Étape 1 sur 4 · Sélection » dit dessous — jamais un libellé coupé. */
  .carte[data-grand] .et10 { gap: 6px; margin: 0 0 4px; }
  .carte[data-grand] .et10 li { padding: 6px 0; border-bottom: 2px solid var(--n-trait); font: 500 13px/18px var(--n-police); color: var(--n-encre-2); gap: 6px; }
  .carte[data-grand] .et10 li span { overflow: visible; text-overflow: clip; white-space: nowrap; }
  .carte[data-grand] .et10 li i { width: 20px; height: 20px; font: 600 11px/1 var(--n-police); background: var(--n-carte); box-shadow: inset 0 0 0 1px var(--n-trait); color: var(--n-encre-2); }
  .carte[data-grand] .et10 li[aria-current="step"] { color: var(--n-encre); border-bottom-color: var(--n-accent); }
  .carte[data-grand] .et10 li[aria-current="step"] i { background: var(--n-encre); box-shadow: none; color: var(--n-carte); }
  .carte[data-grand] .et10 li[data-fait] { border-bottom-color: var(--n-accent); }
  .carte[data-grand] .et10 li[data-fait] i { background: var(--n-accent); box-shadow: none; color: #FFFFFF; }
  @media (max-width: 560px) {
    .carte[data-grand] .et10 { gap: 4px; margin: 2px 0 8px; }
    .carte[data-grand] .et10 li, .carte[data-grand] .et10 li:not([aria-current]), .carte[data-grand] .et10 li[aria-current] { flex: 1 1 0; height: 4px; min-height: 0; padding: 0; border: 0; border-radius: 2px; background: var(--n-trait); font-size: 0; }
    .carte[data-grand] .et10 li i, .carte[data-grand] .et10 li span { display: none !important; }
    .carte[data-grand] .et10 li[aria-current="step"], .carte[data-grand] .et10 li[data-fait] { background: var(--n-accent); }
    .carte[data-grand] .et10-n { margin: 0 0 8px; font: 500 12px/16px var(--n-police); color: var(--n-encre-2); }
  }
  .carte[data-grand] .etapes5 li { font: 500 12px/16px var(--n-police); border-top-width: 2px; }
  /* Les rangées de la feuille (sélection, récapitulatif) : vignette 40, titre 14, méta 12 ; « Retirer » = un ✕ discret. */
  .carte[data-grand] .fl-r-l { background: var(--n-carte); border: 1px solid var(--n-trait); border-radius: 12px; padding: 0 4px 0 12px; box-shadow: var(--n-ombre); }
  .carte[data-grand] .fl-r-l > li { grid-template-columns: 40px minmax(0, 1fr) auto; gap: 0 10px; min-height: 56px; padding: 8px 0; }
  .carte[data-grand] .fl-r-l > li + li { border-top: 1px solid var(--n-filet); }
  .carte[data-grand] .fl-r-l .vig, .carte[data-grand] .fl-r-l img { width: 40px; height: 40px; }
  .carte[data-grand] .fl-ti { font: 400 14px/18px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .fl-me, .carte[data-grand] .fl-mini, .carte[data-grand] .fl-px s { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .fl-px { font: 600 14px/18px var(--n-police); }
  .carte[data-grand] .fl-etat { font: 500 12px/16px var(--n-police); }
  .carte[data-grand] .fl-duree { font: 500 13px/18px var(--n-police); }
  .carte[data-grand] .et10-sel [data-fav-etape-retirer] { width: 44px; min-width: 44px; height: 44px; min-height: 44px; padding: 0; justify-content: center; border-radius: 8px; color: var(--n-encre-3); font-size: 0; }
  .carte[data-grand] .et10-sel [data-fav-etape-retirer]::before { content: '✕'; font: 400 14px/1 var(--n-police); }
  .carte[data-grand] .et10-sel [data-fav-etape-retirer]:hover { background: var(--n-neutre); color: var(--n-encre); text-decoration: none; }
  .carte[data-grand] .et10-r li { padding: 10px 0; border-bottom: 1px solid var(--n-filet); font: 400 14px/20px var(--n-police); }
  .carte[data-grand] .et10-r li span { font-size: 13px; color: var(--n-encre-2); }
  .carte[data-grand] .et10-qui { font: 500 14px/20px var(--n-police); }
  /* « 5 favoris seront sautés » : une ligne à chevron, jamais un lien brut entre parenthèses. */
  .carte[data-grand] .et10-sautes { margin-top: 4px; border-top: 1px solid var(--n-filet); }
  .carte[data-grand] .et10-sautes summary { list-style: none; justify-content: space-between; gap: 8px; font: 400 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .et10-sautes summary::-webkit-details-marker { display: none; }
  .carte[data-grand] .et10-sautes summary::after { content: ''; flex: none; width: 6px; height: 6px; margin-right: 6px; border-right: 1.5px solid currentColor; border-bottom: 1.5px solid currentColor; transform: rotate(45deg) translateY(-2px); opacity: .7; }
  .carte[data-grand] .et10-sautes[open] summary::after { transform: rotate(225deg); }
  .carte[data-grand] .et10-sautes ul { margin: 0 0 6px; padding: 0 0 0 2px; list-style: none; font-size: 13px; color: var(--n-encre-2); }
  .carte[data-grand] .et10-sautes li b { color: var(--n-encre); font-weight: 600; margin-right: 4px; }
  /* Le pied des feuilles et des parcours : collant, un filet dessus, les boutons à la même hauteur ; « Annuler » à
     contour, le plein compact à côté. */
  .carte[data-grand] .et10-pied, .carte[data-grand] .fav6-reg .pied6 { position: sticky; bottom: calc(-1 * max(12px, env(safe-area-inset-bottom))); z-index: 2; display: flex; gap: 8px; justify-content: flex-end; align-items: center; margin: 12px -16px 0; padding: 8px 16px max(8px, env(safe-area-inset-bottom)); background: var(--n-carte); border-top: 1px solid var(--n-trait); }
  .carte[data-grand] .et10-pied .vu-btn, .carte[data-grand] .fav6-reg .pied6 .vu-btn { flex: 0 0 auto; width: auto; min-width: 104px; min-height: 44px; height: 44px; margin: 0; padding: 0 16px; border-radius: 8px / 12px; }
  .carte[data-grand] .et10-pied .vu-plein { flex: 0 0 auto; }
  @media (max-width: 560px) { .carte[data-grand] .et10-pied .vu-btn { flex: 1 1 0; min-width: 0; } }
  /* Les feuilles : une poignée, le titre et le × alignés sur une ligne, un fond blanc. */
  .carte[data-grand] .fav6-voile { background: rgb(16 24 40/.36); }
  .carte[data-grand] .fav6-feuille { background: var(--n-carte); border-radius: 14px; padding: 0 0 12px; box-shadow: 0 20px 50px rgb(16 24 40/.22); }
  .carte[data-grand] .fe6-h { position: sticky; top: 0; z-index: 3; display: flex; align-items: center; gap: 8px; min-height: 52px; padding: 4px 4px 0 16px; background: var(--n-carte); }
  .carte[data-grand] .fe6-h b { flex: 1 1 auto; min-width: 0; font: 600 16px/22px var(--n-police); letter-spacing: -.1px; color: var(--n-encre); }
  .carte[data-grand] .fe6-h .fav6-x { position: static; top: auto; right: auto; color: var(--n-encre-2); font-size: 20px; }
  .carte[data-grand] .fav6-feuille .fl-recap { padding: 0 16px; }
  .carte[data-grand] .fav6-feuille .fav6-reg { padding: 0 16px; }
  .carte[data-grand] .fav6-reg h3 { font: 600 16px/22px var(--n-police); margin: 4px 0 10px; }
  @media (max-width: 760px) {
    .carte[data-grand] .fav6-feuille { border-radius: 14px 14px 0 0; padding-top: 10px; }
    .carte[data-grand] .fav6-feuille::before { content: ''; position: sticky; top: 0; z-index: 4; display: block; width: 36px; height: 4px; margin: 0 auto -4px; border-radius: 2px; background: var(--n-trait); }
  }
  /* La barre latérale (ordinateur) : 14 px, l'onglet actif sur voile vert sapin pâle. */
  .carte[data-grand] .side6 { background: var(--n-carte); border-right: 1px solid var(--n-trait); }
  .carte[data-grand] .nav6 { font: 500 14px/20px var(--n-police); min-height: 44px; color: var(--n-encre); border-radius: 8px; }
  .carte[data-grand] .nav6[aria-current="page"] { background: var(--n-teinte); color: var(--n-accent); font-weight: 600; }
  /* (29 déc., revue #2) « Mis à jour » sur l'ordinateur : l'âge en petit gris, puis UN rond ⟳ de 40 px — plus une boîte de 234 px. */
  @media (min-width: 761px) {
    .carte[data-grand] .vx6 .tete6 .maj6 { padding: 0 0 0 6px; border: 0 !important; box-shadow: none !important; background: transparent !important; color: var(--n-encre-2); font: 400 13px/18px var(--n-police); gap: 10px; }
    .carte[data-grand] .vx6 .tete6 .maj6:hover { background: transparent !important; color: var(--n-encre); }
    .carte[data-grand] .vx6 .tete6 .maj6 svg { width: 16px; height: 16px; box-sizing: content-box; padding: 11px; border: .5px solid var(--n-trait); border-radius: 50%; background: var(--n-carte); color: var(--n-encre); }
    .carte[data-grand] .vx6 .tete6 .maj6:hover svg { background: var(--n-carte-2); }
  }
  .carte[data-grand] .marque6 { font: 700 15px/20px var(--n-police); }
  .carte[data-grand] .cols5-l { background: var(--n-carte); border: 1px solid var(--n-trait); border-radius: 10px; box-shadow: 0 8px 24px rgb(16 24 40/.12); }
  .carte[data-grand] .cols5-l label { font: 400 14px/20px var(--n-police); }
  @media (max-width: 760px) {
    .carte[data-grand] .tete6 { padding: max(6px, env(safe-area-inset-top)) 4px 0 16px; min-height: 0; }
    .carte[data-grand] .tete6 h1 { font: 700 20px/26px var(--n-police); letter-spacing: -.3px; }
    .carte[data-grand] .tete6 .maj6 { margin: -10px 0 -2px -10px; padding: 0 10px; border: 0 !important; box-shadow: none !important; background: transparent !important; font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
    .carte[data-grand] .tete6 .maj6 svg { width: 13px; height: 13px; }
    .carte[data-grand] .barre6 { padding: 8px 12px; }
    .carte[data-grand] .table6, .carte[data-grand] .corps6 .table5 { margin: 0 12px; }
    .carte[data-grand] .ext6 { margin: 8px 12px 0; }
    .carte[data-grand] .ext6 > .champ6.ot6 { min-height: 40px; }
    .carte[data-grand] .champ6.ot6 .note5 { display: none; }
    .carte[data-grand] .vx6 .ven6-seg { margin: 8px 12px 0; }
    .carte[data-grand] .tr6 { padding-top: 4px; }
    .carte[data-grand] .tr6 .art6 .ti, .carte[data-grand] .fav6-table .art6 .ti { font: 400 14px/18px var(--n-police); padding-top: 1px; }
    .carte[data-grand] .tr6 .cels6, .carte[data-grand] .fav6-table .tr6 .cels6 { padding: 2px 8px 10px 60px; }
    .carte[data-grand] .tr6 .cels6 .cel6, .carte[data-grand] .fav6-table .cel6 { font: 400 12px/18px var(--n-police); color: var(--n-encre-2); }
    .carte[data-grand] .tr6 .cels6 .cel6 b { font: 600 14px/18px var(--n-police); color: var(--n-encre); }
    .carte[data-grand] .tr6 .cels6 .cel6[data-col="statut"] .et6, .carte[data-grand] .fav6-table .cel6 .et6 { height: 20px; padding: 0 8px; font-size: 12px; line-height: 1; }
    .carte[data-grand] .tr6 .cels6 .cel6[data-col="vues"] .lc5, .carte[data-grand] .tr6 .cels6 .cel6[data-col="favoris"] .lc5, .carte[data-grand] .tr6 .cels6 .cel6[data-col="mini"] .lc5,
    .carte[data-grand] .tr6 .cels6 .cel6[data-col="achat"] .lc5, .carte[data-grand] .tr6 .cels6 .cel6[data-col="place"] .lc5 { font-size: 12px; }
    .carte[data-grand] .side6 { border-top: 1px solid var(--n-trait); border-right: 0; background: var(--n-carte); }
    .carte[data-grand] .side6 > .nav6, .carte[data-grand] .side6 .plusb6 { font: 500 10.5px/12px var(--n-police); color: var(--n-encre-2); }
    .carte[data-grand] .side6 > .nav6[aria-current="page"], .carte[data-grand] .side6 .plusb6[aria-current="page"], .carte[data-grand] .side6 .plusb6[aria-expanded="true"] { color: var(--n-accent); font-weight: 600; background: transparent; }
    .carte[data-grand] .side6 > .nav6 svg, .carte[data-grand] .side6 .plusb6 svg { width: 20px; height: 20px; }
    .carte[data-grand] .vx6[data-plus] .plus6g { border-radius: 14px 14px 0 0; }
    .carte[data-grand] .vx6[data-plus] .plus6g .nav6 { font: 500 15px/20px var(--n-police); min-height: 48px; }
    .carte[data-grand] .vx6[data-plus] .plus6t { font: 500 12px/16px var(--n-police); }
    .carte[data-grand] details.cols5 > .cols5-l { border-radius: 14px 14px 0 0; border: 0; }
    .carte[data-grand] details.cols5 > .cols5-l label { min-height: 48px; font-size: 15px; }
    .carte[data-grand] .tuiles6 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .carte[data-grand] .geste6 { margin: 8px 12px; padding: 12px; }
    .carte[data-grand] .rang { padding: 8px 12px; }
    .carte[data-grand] .sec6 { padding: 10px 16px 4px; }
    .carte[data-grand] .au6-t { padding: 12px 16px; }
    .carte[data-grand] .pied6 { padding: 10px 16px; }
  }
  /* ══ fin 5.427 ══ */
  /* ══ 10 déc. soir — L'IPHONE (paquet Orion, data-tel10) : « comme d'hab », juste un dessin propre — noir v4, de l'espace,
     un grand titre, les zones sûres, rien de serré. La page LIT ; les séries longues se font depuis l'ordinateur. ══ */
  @media (max-width: 760px) {
    .carte[data-grand] .vx6[data-tel10] .tete6 { padding: max(12px, env(safe-area-inset-top)) 6px 2px 20px; }
    .carte[data-grand] .vx6[data-tel10] .tete6 h1 { font: 700 28px/34px var(--n-police); letter-spacing: -.5px; }
    .carte[data-grand] .vx6[data-tel10] .corps6 { padding-bottom: 28px; }
    .carte[data-grand] .vx6[data-tel10] .sec6 { padding: 18px 20px 4px; }
    .carte[data-grand] .vx6[data-tel10] .acc6 > .ac { margin: 12px 20px 4px; }
    .carte[data-grand] .vx6[data-tel10] .tuiles6 { gap: 12px; }
    .carte[data-grand] .vx6[data-tel10] .tu6 { border-radius: 18px; padding: 14px 16px; }
    .carte[data-grand] .vx6[data-tel10] .geste6 { margin: 12px 20px; padding: 16px; border-radius: 18px; }
    .carte[data-grand] .vx6[data-tel10] .side6 { padding-bottom: max(8px, env(safe-area-inset-bottom)); }
  }`,
/* <c9-45> */ `
  .carte[data-grand] .tel10-fav .n6 { padding: 18px 24px 8px !important; }`,
/* <c9-46> */ `
  /* Articles au téléphone : aucun geste EN MASSE (republier, baisser, masquer… en série) — ni le choix d'action, ni les cases. */
  .vx6[data-tel10] [data-ann-action], .vx6[data-tel10] .ann6-bas, .vx6[data-tel10] .case5:has(input[data-ann-sel]), .vx6[data-tel10] .case5:has(input[data-ann-tout]) { display: none !important; }
  /* ══ 5.460 — PAS CONNECTÉ : le grand panneau FLOUTÉ (inert), la connexion en feuille DEDANS ══
     (Julien, 27 nov. : « le gros panneau directement […] avec les données floutées […] Et on se connecte ici »). */
  .carte[data-hors-ligne] > .contenu { filter: blur(6px) saturate(.85); opacity: .92; pointer-events: none; user-select: none; -webkit-user-select: none; }`,
/* <c9-47> */ `
  .carte[data-hors-ligne] > .connexion { position: absolute; z-index: 5; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(400px, calc(100% - 32px)); max-height: calc(100% - 32px); overflow: auto; overscroll-behavior: contain; margin: 0 !important; padding: 18px 18px 14px !important; border-radius: 16px !important; background: var(--n-carte, #FFFFFF) !important; color: var(--n-encre, #16181D); border: 1px solid var(--n-trait, #E4E4E7) !important; box-shadow: 0 12px 40px rgb(0 0 0 / .22) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; font-size: 14px; line-height: 1.45; }
  .carte[data-hors-ligne] > .connexion[hidden] { display: none; }
  .carte[data-hors-ligne] .cx .lab { color: var(--n-encre-2); }
  .carte[data-hors-ligne] .cx input { font-size: 16px; }`,
/* <c9-48> */ `
  @media (max-width: 760px) { .carte[data-hors-ligne] > .connexion { top: auto; bottom: max(16px, env(safe-area-inset-bottom)); transform: translateX(-50%); max-height: calc(100% - 150px); } }
  @media (prefers-reduced-motion: reduce) { .carte[data-hors-ligne] > .connexion { transition: none; } }
  /* ══ fin 5.460 ══ */
  /* ══ 5.465 — FAVORIS : le visuel et le côté pratique (Julien : « les boutons sont nuls », « rien de plus simple »,
     « on doit juste voir ce qui a été envoyé point barre ») ═══════════════════════════════════════════════════════════════
     Une liste : photo, personne, article, prix → offre (−% puis le prix qui part), l'état ; UNE action par rangée, à droite
     (« Envoyer ») ; une phrase en tête, le reste sous « Pourquoi ? » ; « Envoyés aujourd'hui » sous la liste ; la progression
     d'un envoi en une ligne ; la confirmation dit qui reçoit quoi. Présentation seule : aucune règle d'envoi ne change. */
  .carte[data-grand] .fav6 .lot5[data-lots="0"] { display: none; }
  .carte[data-grand] .fav6-barre { gap: 8px; }
  .carte[data-grand] .fav6-barre .reg6 { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border-radius: 10px; font: 500 14px/20px var(--n-police); }
  .carte[data-grand] .fav6-barre .reg6 svg { flex: none; color: var(--n-encre-2); }
  .carte[data-grand] .fav6-barre .reg6 + .reg6 { margin-left: 0; }
  .carte[data-grand] .fav6 .ag6-int { min-height: 56px; padding: 8px 0; }
  /* 5.782 (ext-qualite) : « Ne plaisent pas », « Publiée deux fois », « Exporter mes annonces » — jetons --n-* seulement. */
  .carte .q6b { margin: 12px 16px 0; padding: 0 14px; border: 1px solid var(--n-trait); border-radius: 12px; background: var(--n-carte); }
  .carte .q6b > summary { list-style: none; display: flex; align-items: center; gap: 8px; min-height: 48px; cursor: pointer; font: 600 15px/20px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre); }
  .carte .q6b > summary::-webkit-details-marker { display: none; }
  .carte .q6b > summary b { margin-left: auto; font-weight: 600; color: var(--n-encre-2); }
  .carte .q6b .q6r { display: flex; align-items: center; gap: 10px; min-height: 52px; border-top: 1px solid var(--n-trait); }
  .carte .q6b .q6r .vig { width: 36px; height: 48px; border-radius: 8px; object-fit: cover; flex: none; background: var(--n-carte-2, rgba(127,127,127,.15)); }
  .carte .q6b .q6t { display: grid; min-width: 0; flex: 1 1 auto; }
  .carte .q6b .q6t b { font: 600 14px/19px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .carte .q6b .q6t small { font: 400 12px/16px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); }
  .carte .q6b .q6g { flex: none; min-height: 44px; padding: 0 10px; border: 0; background: none; font: 600 13px/1 var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .carte .q6b .q6n { margin: 8px 0 10px; font: 400 13px/18px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); }
  .carte .q6x { margin: 12px 16px 0; display: grid; gap: 8px; }
  .carte .q6x .q6x-b { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .carte .q6x .vu-btn { min-height: 44px; }
  .carte .q6x progress { width: 100%; height: 6px; accent-color: var(--n-encre); }
  .carte[data-grand] .pq6 { margin: 14px 16px 0; }
  .carte[data-grand] .pq6 > summary { list-style: none; display: flex; align-items: center; gap: 10px; min-height: 44px; cursor: pointer; font: 600 15px/20px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .pq6 > summary::-webkit-details-marker { display: none; }
  .carte[data-grand] .pq6 > summary > span:first-child { flex: 0 1 auto; min-width: 0; }
  .carte[data-grand] .pq6 .pq6-l { flex: none; display: inline-flex; align-items: center; min-height: 44px; padding: 0 4px; font: 500 13px/18px var(--n-police); color: var(--n-encre-2); text-decoration: underline; text-underline-offset: 3px; text-decoration-color: var(--n-trait); }
  .carte[data-grand] .pq6[open] .pq6-l { color: var(--n-encre); }
  .carte[data-grand] .fcl6 .pq6 { margin: 4px 0 0; }   /* 5.472 : « Pourquoi ? » sous le classement, aligné sur les rangées */
  .carte[data-grand] .pq6 > summary:focus-visible { outline: 2px solid var(--n-encre); outline-offset: 2px; border-radius: 8px; }
  .carte[data-grand] .pq6-c { margin: 4px 0 4px; padding: 12px 14px; border-radius: 12px; background: var(--n-carte); border: 1px solid var(--n-trait); }
  .carte[data-grand] .pq6-c .note5 { margin: 0 0 6px; padding: 0; font: 400 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .pq6-t { display: block; margin: 8px 0 4px; font: 600 13px/18px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .pq6 .sur6 { margin: 0; padding-left: 18px; font: 400 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .pq6 .sur6 li { margin: 2px 0; }
  .carte[data-grand] .fav6 .n6 { padding: 6px 16px 8px; }
  .carte[data-grand] .fav6-table .rangs > li > .tr6 { grid-template-columns: 44px minmax(220px, 1fr) minmax(0, max-content) 132px; }
  .carte[data-grand] .fav6-table .cel6 > .tr6 { display: flex; flex-wrap: wrap; gap: 8px; min-height: 0; margin: 4px 0 0; padding: 0; background: none; }
  .carte[data-grand] .fav6-table .cel6 > .tr6 .vu-btn { width: auto; min-height: 44px; height: 44px; margin: 0; padding: 0 14px; border-radius: 10px; font: 600 13px/18px var(--n-police); }
  .carte[data-grand] .fav6-table .th6r { grid-template-columns: 44px minmax(220px, 1fr) minmax(0, max-content) 132px; }
  .carte[data-grand] .fav6-table .act6 { display: flex; align-items: center; justify-content: flex-end; min-width: 0; padding-right: 8px; }
  .carte[data-grand] .fav6-table .un6 { display: inline-flex; align-items: center; justify-content: center; gap: 6px; width: auto; min-width: 0; min-height: 44px; height: 44px; margin: 0; padding: 0 14px; border-radius: 10px; font: 600 14px/20px var(--n-police); white-space: nowrap; }
  .carte[data-grand] .fav6-table .un6:not(.vu-plein) { background: var(--n-carte) !important; color: var(--n-encre) !important; border: 0 !important; box-shadow: inset 0 0 0 1px var(--n-trait), 0 1px 2px rgb(16 24 40/.06) !important; }
  .carte[data-grand] .fav6-table .un6:not(.vu-plein):hover { box-shadow: inset 0 0 0 1px var(--n-encre-2) !important; }
  .carte[data-grand] .fav6-table .un6 svg { flex: none; }
  /* 12 déc. : le bloc des lots au style du tableau (vignette 48 px, bouton comme « Envoyer »), « Ventes ailleurs » aligné */
  .carte[data-grand] .lot5 .un6 { display: inline-flex; align-items: center; justify-content: center; flex: none; width: auto; min-height: 44px; height: 44px; margin: 0; padding: 0 14px; border-radius: 10px; font: 600 14px/20px var(--n-police); white-space: nowrap; background: var(--n-carte) !important; color: var(--n-encre) !important; border: 0 !important; box-shadow: inset 0 0 0 1px var(--n-trait), 0 1px 2px rgb(16 24 40/.06) !important; }
  .carte[data-grand] .lot5 .un6:hover { box-shadow: inset 0 0 0 1px var(--n-encre-2) !important; }
  .carte[data-grand].carte .vx6 .corps6 .lot5 .rang button.vu-btn.un6, .carte[data-grand] .lot5 .rang button.vu-btn.un6 { background-color: var(--n-carte) !important; box-shadow: inset 0 0 0 1px color-mix(in srgb, currentColor 22%, transparent) !important; color: var(--n-encre) !important; }
  .carte[data-grand] .lot5 .rang .vig { width: 48px; height: 48px; flex: none; object-fit: cover; overflow: hidden; }
  .carte[data-grand] .lot5-t .lot5-pq { margin: 0; flex: 1 1 auto; min-width: 0; }
  .carte[data-grand] .lot5 .rang .mil { flex: 1 1 auto; min-width: 0; }
  .carte[data-grand] .lot5 .rang span.vig { border-radius: 10px; background: var(--n-carte-2); }
  .carte[data-grand] .fav6 > .pq5 { margin: 12px 16px 0; }
  .carte span.vig > img { display: block; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; }
  .carte[data-grand] .fav6 .ok6 { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 16px; background: var(--n-vert-fond); color: var(--n-vert); flex: none; }
  .carte[data-grand] .fav6-table .cel6[data-col="etat"] .et6 { white-space: nowrap; }
  .carte[data-grand] .fav6-table .cel6 .of6 { white-space: nowrap; }
  .carte[data-grand] .fav6-table .of6 .pc6 { display: inline-block; padding: 0 5px; border-radius: 5px; background: var(--n-carte-2); color: var(--n-encre); font: 600 11.5px/16px var(--n-police); font-variant-numeric: tabular-nums; }
  .carte[data-grand] .fav6-table .of6 .ov6 { font-variant-numeric: tabular-nums; }
  .carte[data-grand] .fav6-table .of6 .mi6 { color: var(--n-ambre, #8A4B00); }
  .carte[data-grand] .fav6 .pr6 { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; margin: 8px 0 0; font: 600 13px/18px var(--n-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte[data-grand] .fav6 .pr6 .pr6-e { color: var(--n-vert); }
  .carte[data-grand] .fav6 .pr6 .pr6-c { color: var(--n-teal); }
  .carte[data-grand] .fav6 .pr6 i { font-style: normal; color: var(--n-trait); }
  .carte[data-grand] .fav6-envoi { padding: 14px 16px; border: 1px solid var(--n-trait); border-radius: 12px; background: var(--n-carte); }
  .carte[data-grand] .fav6-envoi .principal { margin: 0; padding: 0; background: transparent; box-shadow: none; border: 0; }
  .carte[data-grand] .fav6-envoi [data-fav-arreter] { width: auto; min-height: 44px; margin: 10px 0 0; padding: 0 16px; border-radius: 10px; background: var(--n-carte); color: var(--n-encre); border: 1px solid var(--n-trait); box-shadow: none; font: 600 14px/20px var(--n-police); }
  .carte[data-grand] .env6 { margin: 20px 16px 0; }
  .carte[data-grand] .env6 h3 { display: flex; align-items: baseline; gap: 8px; margin: 0 0 8px; font: 600 15px/20px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .env6 h3 b { font: 600 13px/18px var(--n-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte[data-grand] .env6 ul { margin: 0; padding: 0; list-style: none; border-radius: 12px; background: var(--n-carte); border: 1px solid var(--n-trait); overflow: hidden; }
  .carte[data-grand] .env6 li { display: grid; grid-template-columns: 48px 40px minmax(0, 1fr) auto 32px; align-items: center; gap: 10px; min-height: 56px; padding: 8px 12px; }
  .carte[data-grand] .env6 li + li { border-top: 1px solid var(--n-filet, var(--n-trait)); }
  .carte[data-grand] .env6 .h6 { font: 600 13px/18px var(--n-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte[data-grand] .env6 .vig { width: 40px; height: 40px; border-radius: 8px; }
  .carte[data-grand] .env6 .ev6 { display: flex; flex-direction: column; min-width: 0; }
  .carte[data-grand] .env6 .ev6 b { font: 600 14px/18px var(--n-police); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] .env6 .ev6 small { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] .env6 .eo6 { font: 500 13px/18px var(--n-police); color: var(--n-encre); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .carte[data-grand] .et10-f[data-fav-vue="recap"][data-fav-etape="4"] > .et10, .carte[data-grand] .et10-f[data-fav-vue="recap"][data-fav-etape="4"] > .et10-n { display: none; }
  .carte[data-grand] .c6-l { max-height: min(300px, 38vh); overflow-y: auto; overscroll-behavior: contain; margin: 12px 0 14px; padding: 0; list-style: none; border: 1px solid var(--n-trait); border-radius: 12px; }
  .carte[data-grand] .c6-l li { display: flex; align-items: center; gap: 10px; min-height: 56px; padding: 8px 12px; }
  .carte[data-grand] .c6-l li + li { border-top: 1px solid var(--n-filet, var(--n-trait)); }
  .carte[data-grand] .c6-l li > :first-child { flex: none; width: 40px; height: 40px; border-radius: 8px; }
  .carte[data-grand] .c6-m { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; }
  .carte[data-grand] .c6-m b { font: 600 14px/18px var(--n-police); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] .c6-m small { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] .c6-p { flex: none; font: 600 14px/18px var(--n-police); color: var(--n-encre); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .carte[data-grand] .c6-p s { font-weight: 400; color: var(--n-encre-2); }
  @media (min-width: 761px) { .carte[data-grand] .fav6 .n6 .tout6 { display: none; } }
  @media (max-width: 760px) {
    .carte[data-grand] .fav6-barre { display: grid; grid-template-columns: minmax(0, 1fr) 44px 44px; gap: 8px; }
    .carte[data-grand] .fav6-barre .cherche5 { grid-column: 1; grid-row: 1; min-width: 0; width: 100%; }
    .carte[data-grand] .fav6-barre .reg6 { grid-row: 1; width: 44px; padding: 0; justify-content: center; }
    .carte[data-grand] .fav6-barre .reg6 .t6 { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
    .carte[data-grand] .fav6-barre .seg6 { grid-column: 1 / -1; grid-row: 2; }
    .carte[data-grand] .pq6 { margin: 6px 12px 0; }
    .carte[data-grand] .pq6 > summary { font-size: 14px; }
    .carte[data-grand] .fav6 .n6 { padding: 0 12px 4px; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 { grid-template-columns: 40px minmax(0, 1fr) auto; gap: 0 6px; padding: 6px 0 0; align-items: start; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 > .case5 { width: 40px; height: 44px; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 > .act6 { grid-column: 3; grid-row: 1; align-self: start; padding: 2px 10px 0 0; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 .cels6 { grid-column: 2 / 4; grid-row: 2; padding: 2px 10px 8px 60px; gap: 0; }
    .carte[data-grand] .fav6-table .art6 .ti { -webkit-line-clamp: 2; display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 .cels6::before { order: 3; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 .cels6 .cel6[data-col="acheteur"] { order: 1; color: var(--n-encre); font-weight: 500; font-size: 13px; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 .cels6 .cel6[data-col="date"] { order: 2; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 .cels6 .cel6[data-col="prix"] { order: 4; flex: 0 0 100%; flex-wrap: wrap; gap: 6px; }
    .carte[data-grand] .fav6-table .rangs > li > .tr6 .cels6 .cel6[data-col="etat"] { order: 5; flex: 0 0 100%; flex-wrap: wrap; gap: 2px 6px; margin-top: 2px; white-space: normal; }
    .carte[data-grand] .fav6-table .cel6 .of6 { margin: 0; }
    .carte[data-grand] .fav6-table .un6 { padding: 0 12px; }
    .carte[data-grand] .fav6-envoi { margin: 8px 12px 0; padding: 12px 14px; }
    .carte[data-grand] .env6 { margin: 16px 12px 0; }
    .carte[data-grand] .env6 li { grid-template-columns: 44px 40px minmax(0, 1fr) 32px; }
    .carte[data-grand] .env6 .eo6 { grid-column: 3; grid-row: 2; margin-top: -6px; font-size: 12px; color: var(--n-encre-2); }
    .carte[data-grand] .env6 .ok6 { grid-column: 4; grid-row: 1 / span 2; }
    .carte[data-grand] .env6 .h6 { grid-row: 1 / span 2; }
    .carte[data-grand] .env6 .vig { grid-row: 1 / span 2; }
  }
  /* ══ fin 5.465 ══ */
  /* ══ 5.478 — LE PANNEAU REFAIT (Julien, 1er déc. : « beaucoup plus intuitif et simple ») ════════════════════════════
     Les couleurs de l'app (gris foncé par défaut, vrm-ui.js CSS_COULEURS_APP) ; QUATRE formes de contrôle, nettes :
     le plein (UN par écran, l'encre de l'app), la touche (aplat carte-2, sans contour), le lien, l'interrupteur.
     44 px dessinés, rayon 12, appui = enfoncé (scale .97, 90 ms), focus = anneau visible. Aucune couleur d'accent
     ajoutée, aucun ambre. */
  .carte[data-grand] .vx6 .vu-btn, .carte[data-grand] .vx6 .imp6, .carte[data-grand] .vx6 .maj6 {
    min-height: 44px; padding: 0 16px; border: 0 !important; border-radius: 12px; background-clip: border-box !important;
    background-color: var(--n-carte-2); box-shadow: none; color: var(--n-encre); font: 600 14px/20px var(--n-police);
    transition: transform 90ms ease-out, background-color 120ms ease-out; -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
  .carte[data-grand] .vx6 .vu-btn:hover:not(:disabled), .carte[data-grand] .vx6 .imp6:hover:not(:disabled), .carte[data-grand] .vx6 .maj6:hover { background-color: var(--n-gris-bord, var(--n-trait)); }
  .carte[data-grand] .vx6 .vu-btn:active:not(:disabled), .carte[data-grand] .vx6 .imp6:active:not(:disabled), .carte[data-grand] .vx6 .maj6:active,
  .carte[data-grand] .vx6 .vu-seg button:active, .carte[data-grand] .vx6 .seg6 button:active, .carte[data-grand] .vx6 .sw7:active { filter: brightness(.94); }`,
/* <c9-49> */ `
  .carte[data-grand] .vx6 .seg6 button[data-robot] { min-width: 64px; min-height: 44px; }`,
/* <c9-50> */ `
  .carte[data-grand] .vx6 .vu-btn.vu-plein, .carte[data-grand] .vx6 .vu-plein { background-color: var(--vu-plein, var(--n-encre)) !important; color: var(--vu-plein-encre, var(--n-carte)) !important; box-shadow: none !important; }
  .carte[data-grand] .vx6 .vu-btn.vu-plein { border-radius: 22px; padding: 0 20px; }
  .carte[data-grand] .vx6 .vu-btn.vu-plein:hover:not(:disabled) { filter: none; background-color: var(--n-encre-2) !important; }
  .carte[data-grand] .vx6 .vu-btn:disabled, .carte[data-grand] .vx6 .imp6:disabled { opacity: .45; cursor: default; }
  .carte[data-grand] .vx6 :is(button, a, summary, input, select, textarea):focus-visible { outline: 2px solid var(--n-encre); outline-offset: 2px; }
  .carte[data-grand] .vx6 .vu-lien { min-height: 44px; padding: 0 6px; font: 600 14px/20px var(--n-police); color: var(--n-encre); text-decoration: underline; text-decoration-color: var(--n-encre-3); text-underline-offset: 4px; }
  .carte[data-grand] .vx6 .vu-seg, .carte[data-grand] .vx6 .seg6 { gap: 2px !important; padding: 2px !important; border-radius: 12px !important; background: var(--n-carte-2) !important; }
  .carte[data-grand] .vx6 .vu-seg button, .carte[data-grand] .vx6 .seg6 button { min-height: 44px; border: 0 !important; border-radius: 10px; background-color: transparent; box-shadow: none; color: var(--n-encre-2); font: 600 13px/18px var(--n-police); transition: transform 90ms ease-out; }
  .carte[data-grand] .vx6 .vu-seg button[aria-pressed="true"], .carte[data-grand] .vx6 .vu-seg button[aria-selected="true"], .carte[data-grand] .vx6 .seg6 button[aria-pressed="true"], .carte[data-grand] .vx6 .seg6 button[aria-selected="true"] {
    background-color: var(--n-carte) !important; color: var(--n-encre) !important; box-shadow: 0 1px 2px rgb(0 0 0 / .25) !important; }
  /* L'interrupteur : la forme de l'app (51 × 31 dans une cible de 44). Allumé = l'encre ; éteint = le creux. */
  .carte[data-grand] .sw7 { -webkit-appearance: none; appearance: none; flex: none; position: relative; width: 51px !important; height: 31px !important; margin: 6px 0; padding: 0; border: 0; border-radius: 16px;
    background: var(--n-gris-bord, var(--n-trait)); cursor: pointer; transition: background-color 160ms ease-out, transform 90ms ease-out; }
  .carte[data-grand] .sw7::after { content: ''; position: absolute; top: 2px; left: 2px; width: 27px; height: 27px; border-radius: 50%; background: #FFFFFF; box-shadow: 0 1px 3px rgb(0 0 0 / .3); transition: transform 180ms cubic-bezier(.23, 1, .32, 1); }
  .carte[data-grand] .sw7:checked, .carte[data-grand] .sw7[aria-checked="true"] { background: var(--n-accent); }
  .carte[data-grand] .sw7:checked::after, .carte[data-grand] .sw7[aria-checked="true"]::after { transform: translateX(20px); background: #FFFFFF; }
  .carte[data-grand] .sw7.sw7-b { box-sizing: content-box; width: 51px !important; height: 31px !important; margin: 0; border: 7px solid transparent !important; background-clip: padding-box !important; border-radius: 23px; }
  .carte[data-grand] .sw7-l { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; cursor: pointer; }
  .carte[data-grand] .sw7-l > span { min-width: 0; display: flex; flex-direction: column; }
  /* « Pourquoi ? » : un lien qui déplie ; le texte d'explication n'est plus jamais posé en clair. */
  .carte[data-grand] .pq7 { margin: 4px 0 0; }
  .carte[data-grand] .pq7 > summary { display: inline-flex; align-items: center; min-height: 44px; padding: 0 2px; list-style: none; cursor: pointer; font: 600 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .pq7 > summary::-webkit-details-marker { display: none; }
  .carte[data-grand] .pq7 > summary::after { content: '›'; margin-left: 6px; transition: transform 160ms ease-out; }
  .carte[data-grand] .pq7[open] > summary::after { transform: rotate(90deg); }
  .carte[data-grand] .pq7-c { padding: 0 0 8px; font: 400 13px/19px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .pq7-c p { margin: 0 0 6px; }
  /* 5.574 (7 déc., Julien : « pour le téléphone trop de texte ») : au téléphone, la description coupée (« … ») d'une automatisation
     dans la liste se tait (elle est entière en tête de sa page), la seconde ligne des messages aux favoris aussi (au survol, dans « Messages »). */
  @media (max-width: 760px) { .carte[data-grand] .ag6-t .ag6-msg, .carte[data-grand] .ag6-t small.ag6-msg, .carte[data-grand] [data-messages-nonlus] .lu-q { display: none !important; }  }
  .carte[data-grand] .un7 { margin: 0 0 4px; }
  /* Une fourchette « au hasard » : la phrase en titre, deux curseurs nommés dessous. */
  .carte[data-grand] .cd7-l { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 6px; }
  .carte[data-grand] .cd7-l label { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .carte[data-grand] .cd7-l small { font: 500 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .cd7-l input[type=range] { width: 100%; min-height: 44px; accent-color: var(--n-encre); }
  /* L'entrée de l'IA : une rangée entière qui se touche. */
  .carte[data-grand] .ia7 { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; text-decoration: none; color: var(--n-encre); border-top: 1px solid var(--n-trait); }
  .carte[data-grand] .ia7 > span:first-child { display: flex; flex-direction: column; min-width: 0; }
  .carte[data-grand] .ia7-o { flex: none; font: 600 13px/18px var(--n-police); color: var(--n-encre-2); white-space: nowrap; }
  .carte[data-grand] .ia7:active { background: var(--n-carte-2); }
  /* Les versions du message : repliées sous une ligne. */
  .carte[data-grand] .mess7 { margin: 8px 0 0; border-top: 1px solid var(--n-trait); }
  .carte[data-grand] .mess7 > summary { display: flex; align-items: center; justify-content: space-between; min-height: 52px; list-style: none; cursor: pointer; color: var(--n-encre); }
  .carte[data-grand] .mess7 > summary::-webkit-details-marker { display: none; }
  .carte[data-grand] .mess7 > summary span { color: var(--n-encre-2); font: 400 13px/18px var(--n-police); }
  .carte[data-grand] .mess7 > summary span::after { content: ' ›'; }
  /* Les republications à finir : UNE ligne et UN bouton. */
  /* 21 déc. (Julien : « les messages dans l'extension… c'est horrible ») : une vraie messagerie — rangées à avatar, pseudo +
     heure, dernière phrase, diode des non lus, vignette ; le fil en bulles ; aucune capsule, cibles de 44 px. */
  .carte .msg8 .gauche5 > .msg8-plus { display: flex; align-items: center; justify-content: center; width: calc(100% - 24px); min-height: 44px; margin: 12px; }
  .carte .msg8 .gauche5 .rangs { background: transparent !important; box-shadow: none !important; padding: 4px 8px !important; margin: 0 !important; }
  .carte .msg8 .gauche5 .rangs > li { background: transparent !important; border: 0 !important; margin: 0 !important; }
  .carte .msg8 .gauche5 .rangs > li + li > .rang::before { content: ''; position: absolute; left: 64px; right: 12px; top: 0; height: 1px; background: var(--n-trait); opacity: .7; }
  .carte .msg8 .rang.msg8-r { position: relative; display: grid !important; grid-template-columns: 44px minmax(0, 1fr) auto; align-items: center; gap: 12px; width: 100%; min-height: 72px !important; padding: 10px 12px !important; border-radius: 12px !important; background: transparent !important; box-shadow: none !important; border: 0 !important; text-align: left; cursor: pointer; }
  .carte .msg8 .rang.msg8-r:hover { background: color-mix(in srgb, var(--n-encre) 5%, transparent) !important; }
  .carte .msg8 .rang.msg8-r[aria-pressed="true"] { background: color-mix(in srgb, var(--n-encre) 9%, transparent) !important; }
  .carte .msg8 .rang.msg8-r[aria-pressed="true"]::after { content: ''; position: absolute; left: 3px; top: 50%; width: 6px; height: 6px; margin-top: -3px; border-radius: 50%; background: var(--n-encre); }
  .carte .msg8 .msg8-r .av6 { width: 44px !important; height: 44px !important; border-radius: 50% !important; font: 650 16px/1 var(--n-police, -apple-system, Inter, system-ui, sans-serif) !important; background: var(--n-carte-2) !important; color: var(--n-encre-2) !important; }
  .carte .msg8 .msg8-r .mil { display: flex !important; flex-direction: column; gap: 3px; min-width: 0; }
  .carte .msg8 .msg8-l1, .carte .msg8 .msg8-l2 { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .carte .msg8 .msg8-r .ti { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 600 15px/20px var(--n-police, -apple-system, Inter, system-ui, sans-serif) !important; color: var(--n-encre) !important; }
  .carte .msg8 .msg8-h { flex: none; font: 500 12.5px/16px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte .msg8 .msg8-r .me { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 400 14px/19px var(--n-police, -apple-system, Inter, system-ui, sans-serif) !important; color: var(--n-encre-2) !important; }
  .carte .msg8 .msg8-r.nonlu .ti { font-weight: 700 !important; }
  .carte .msg8 .msg8-r.nonlu .me { color: var(--n-encre) !important; font-weight: 500 !important; }
  .carte .msg8 .msg8-r.nonlu .msg8-h { color: var(--n-encre); font-weight: 650; }
  .carte .msg8 .msg8-r .pt5 { flex: none; width: 8px !important; height: 8px !important; margin: 0 !important; border-radius: 50%; background: var(--n-encre) !important; }
  .carte .msg8 .msg8-r .vig6 { width: 44px !important; height: 44px !important; border-radius: 10px !important; margin: 0 !important; object-fit: cover; background: var(--n-carte-2); }
  .carte .msg8 .lu { padding: 8px 12px 4px !important; font: 500 12.5px/16px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); }
  .carte .msg8 .outils5 { padding: 8px 12px 0 !important; }
  .carte .msg8 .cherche5 { width: 100%; min-height: 44px; border-radius: 12px !important; padding: 0 14px 0 38px !important; background-color: var(--n-carte-2) !important; box-shadow: none !important; border: 0 !important;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%238A8A93' stroke-width='2' stroke-linecap='round'%3E%3Ccircle cx='11' cy='11' r='7'/%3E%3Cpath d='m20 20-3.5-3.5'/%3E%3C/svg%3E") !important; background-repeat: no-repeat !important; background-position: 12px 50% !important; background-size: 18px 18px !important; font: 400 15px/20px var(--n-police, -apple-system, Inter, system-ui, sans-serif) !important; }
  .carte .msg8 .volet5 { padding: 0 !important; display: flex; flex-direction: column; }
  @media (max-width: 760px) { .carte .msg8 > .volet5:has(> .vide5) { display: none; } }   /* au téléphone, la liste seule : rien à lire dessous tant qu'une conversation n'est pas touchée */
  .carte .msg8 .msg8-f { padding: 0 !important; display: flex; flex-direction: column; gap: 12px; }
  .carte .msg8 .msg8-t { display: flex !important; align-items: center; gap: 12px; margin: 0 !important; padding: 14px 20px; border-bottom: 1px solid var(--n-trait); }
  .carte .msg8 .msg8-t .av6 { width: 40px !important; height: 40px !important; border-radius: 50% !important; }
  .carte .msg8 .msg8-tq { display: flex; flex-direction: column; min-width: 0; flex: 1 1 auto; }
  .carte .msg8 .msg8-tq b { font: 650 16px/21px var(--n-police, -apple-system, Inter, system-ui, sans-serif) !important; color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte .msg8 .msg8-tq span { font: 500 12.5px/16px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); }
  .carte .msg8 .msg8-f > :not(.msg8-t) { margin-left: 20px !important; margin-right: 20px !important; }
  .carte .msg8 .msg8-f .bulle { align-self: flex-start; max-width: min(78%, 520px); padding: 10px 14px !important; border-radius: 18px 18px 18px 6px !important; background: var(--n-carte-2) !important; color: var(--n-encre) !important; border: 0 !important; box-shadow: none !important; font: 400 15px/21px var(--n-police, -apple-system, Inter, system-ui, sans-serif) !important; max-height: none !important; }
  .carte .msg8 .msg8-f .fil5 { gap: 6px; max-height: 420px; }
  .carte .msg8 .msg8-f .bulle.moi { align-self: flex-end; border-radius: 18px 18px 6px 18px !important; background: var(--n-encre) !important; color: var(--n-fond) !important; }
  .carte .msg8 .msg8-f .bulle.moi small { color: color-mix(in srgb, var(--n-fond) 70%, transparent) !important; }
  .carte .msg8 .msg8-fil { display: flex; flex-direction: column; gap: 6px; max-height: 380px; overflow-y: auto; padding: 0; }
  .carte .msg8 .msg8-f .bulle small { display: block; margin: 4px 0 0 !important; font: 500 11.5px/14px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); }
  .carte .msg8 .msg8-art { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border-radius: 12px; background: var(--n-carte-2); }
  .carte .msg8 .msg8-art img, .carte .msg8 .msg8-art i { width: 48px; height: 48px; border-radius: 10px; object-fit: cover; flex: none; background: var(--n-trait); }
  .carte .msg8 .msg8-art span { display: flex; flex-direction: column; min-width: 0; }
  .carte .msg8 .msg8-art b { font: 600 14px/19px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte .msg8 .msg8-art small { font: 600 13px/18px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte .msg8 .msg8-of { align-self: flex-start; display: flex; flex-direction: column; gap: 2px; min-width: 160px; padding: 12px 16px; border-radius: 16px 16px 16px 6px; background: var(--n-carte); box-shadow: inset 0 0 0 1px var(--n-trait); color: var(--n-encre); }
  .carte .msg8 .msg8-of.moi { align-self: flex-end; border-radius: 16px 16px 6px 16px; }
  .carte .msg8 .msg8-of b { font: 700 20px/26px var(--n-police, -apple-system, Inter, system-ui, sans-serif); font-variant-numeric: tabular-nums; }
  .carte .msg8 .msg8-of small { font: 500 12px/16px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); }
  .carte .msg8 .msg8-of span { font: 600 13px/18px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre); }
  .carte .msg8 .msg8-offres:empty { display: none; }
  .carte .msg8 .msg8-offres .geste6 { margin: 0 !important; border-radius: 12px !important; background: var(--n-carte) !important; box-shadow: inset 0 0 0 1px var(--n-trait) !important; }
  .carte .msg8 .msg8-f .rep5 { margin-top: auto; padding-top: 12px; border-top: 1px solid var(--n-trait); }
  .carte .msg8 .msg8-f .rep5 textarea { border-radius: 12px !important; background: var(--n-carte-2) !important; border: 0 !important; box-shadow: inset 0 0 0 1px var(--n-trait) !important; min-height: 72px; font: 400 15px/21px var(--n-police, -apple-system, Inter, system-ui, sans-serif) !important; }
  .carte .msg8 .msg8-f .ge5 { padding-bottom: 16px; }
  @media (max-width: 1023px) { .carte .msg8 .conv5-sous .msg8-f > :not(.msg8-t) { margin-left: 0 !important; margin-right: 0 !important; } .carte .msg8 .conv5-sous .msg8-t { padding: 12px 0; } }
  /* 21 déc. : « Cet article n’est plus en ligne » — l'article nommé (photo, titre, compte), « Reprendre » et « Non, laisser ». */
  .carte .rs8 { margin: 12px 16px; padding: 14px 16px !important; border-radius: 12px; background: var(--n-carte) !important; box-shadow: inset 0 0 0 1px var(--n-trait); display: flex; flex-direction: column; gap: 12px; }
  .carte .rs8-h { display: flex; flex-direction: column; gap: 2px; }
  .carte .rs8-h b { font: 650 15px/20px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre); }
  .carte .rs8-h small { font: 500 13px/18px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); }
  .carte .rs8-a { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: center; gap: 12px; padding-top: 12px; border-top: 1px solid var(--n-trait); }
  .carte .rs8-ph { width: 48px; height: 48px; border-radius: 10px; overflow: hidden; background: var(--n-carte-2); display: grid; place-items: center; }
  .carte .rs8-ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .carte .rs8-ph i { font: 650 18px/1 var(--n-police, -apple-system, Inter, system-ui, sans-serif); font-style: normal; color: var(--n-encre-2); }
  .carte .rs8-t { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .carte .rs8-t b { font: 600 14px/19px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte .rs8-t small { font: 500 12.5px/17px var(--n-police, -apple-system, Inter, system-ui, sans-serif); color: var(--n-encre-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte .rs8-g { display: flex; gap: 8px; }
  .carte .rs8-g .vu-btn { width: auto; flex: none; min-height: 44px; padding: 0 16px; border-radius: 12px !important; }
  @media (max-width: 560px) { .carte .rs8-a { grid-template-columns: 48px minmax(0, 1fr); } .carte .rs8-g { grid-column: 1 / -1; } .carte .rs8-g .vu-btn { flex: 1 1 0; } }
  /* 21 déc. — conseils de design (relevé @matteocourquin, docs/passation/2026-12-21-ext-offres.md) ; les règles de VRM gagnent.
     Mouvement : entrée en ease-out (jamais linéaire), 150–250 ms, sortie plus courte ; un bouton s'enfonce (scale .97) à
     l'appui ; les rangées d'une liste entrent décalées de 30 ms à la PREMIÈRE ouverture seulement (geste fréquent = sans
     animation) ; un fil ouvert entre depuis le bas (8 px) ; mouvement réduit ⇒ rien ne bouge.
     Vitesse perçue : rien sous 300 ms, puis un squelette À LA FORME du fil (jamais un tourniquet seul).
     Typographie : titres d'article sur 2 lignes au plus, texte courant équilibré, chiffres en tabular-nums seulement. */
  .carte .vu-btn, .carte .rs8-g .vu-btn, .carte .msg8 .rang.msg8-r { transition: transform 160ms cubic-bezier(.23, 1, .32, 1), background-color 160ms ease-out, opacity 160ms ease-out, color 160ms ease-out; }
  .carte .vu-btn:active:not(:disabled), .carte .msg8 .rang.msg8-r:active { filter: brightness(.94); }
  .carte .msg8[data-msg8-entree] .gauche5 .rangs > li { animation: msg8-entre 220ms cubic-bezier(.23, 1, .32, 1) both; animation-delay: calc(var(--i, 0) * 30ms); }
  .carte .msg8 .msg8-f[data-msg8-ouvre] { animation: msg8-fil 220ms cubic-bezier(.23, 1, .32, 1) both; }
  .carte .rs8[data-rs8-sort] { animation: rs8-sort var(--m-court, 160ms) var(--m-sortie, ease-out) both; }`,
/* <c9-51> */ `
  .carte .msg8 .msg8-sq { display: flex; flex-direction: column; gap: 6px; }
  .carte .msg8 .msg8-sq i { display: block; height: 38px; border-radius: 18px 18px 18px 6px; background: var(--n-carte-2); animation: msg8-sq 1.2s ease-in-out infinite; }
  .carte .msg8 .msg8-sq i:nth-child(1) { width: 58%; }
  .carte .msg8 .msg8-sq i:nth-child(2) { width: 42%; align-self: flex-end; border-radius: 18px 18px 6px 18px; animation-delay: .15s; }
  .carte .msg8 .msg8-sq i:nth-child(3) { width: 66%; animation-delay: .3s; }`,
/* <c9-52> */ `
  .carte .msg8 .msg8-art b, .carte .rs8-t b { white-space: normal !important; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; }
  .carte .msg8 .msg8-f .bulle, .carte .rs8-h small { text-wrap: pretty; }
  .carte .rs8-h b, .carte .msg8 .msg8-tq b { text-wrap: balance; letter-spacing: -.01em; }
  @media (prefers-reduced-motion: reduce) {
    .carte .vu-btn:active:not(:disabled), .carte .msg8 .rang.msg8-r:active { transform: none; }
    .carte .msg8[data-msg8-entree] .gauche5 .rangs > li, .carte .msg8 .msg8-f[data-msg8-ouvre], .carte .rs8[data-rs8-sort], .carte .msg8 .msg8-sq i { animation: none; }
  }`,
/* <c9-53> */ `
  /* Le choix du compte : la puce de l'en-tête ouvre la liste de TOUS ses comptes ; les autres sont en lecture seule. */
  .carte[data-grand] .tete6 { position: relative; }
  .carte[data-grand] .cpt7 { position: absolute; z-index: 30; top: calc(100% - 4px); left: 56px; width: min(340px, calc(100% - 32px)); max-height: 60vh; overflow: auto; padding: 6px; border-radius: 14px; background: var(--n-carte); box-shadow: 0 0 0 1px var(--n-trait), 0 18px 40px -12px rgb(0 0 0 / .55); transform-origin: top left; animation: cpt7-in 160ms cubic-bezier(.23, 1, .32, 1); }`,
/* <c9-54> */ `
  .carte[data-grand] .voile7 { position: fixed; inset: 0; z-index: 29; }
  .carte[data-grand] .cpt7-gt { display: block; padding: 8px 10px 4px; font: 600 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .cpt7-r { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 52px; padding: 4px 10px; border: 0; border-radius: 10px; background: transparent; color: var(--n-encre); text-align: left; cursor: pointer; }
  .carte[data-grand] .cpt7-r:hover, .carte[data-grand] .cpt7-r[aria-selected="true"] { background: var(--n-carte-2); }
  .carte[data-grand] .cpt7-r > i { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; background: var(--n-encre); color: var(--n-fond); font: 700 12px/1 var(--n-police); font-style: normal; }
  .carte[data-grand] .cpt7-r[data-ici="non"] > i { background: var(--n-gris-bord, var(--n-trait)); color: var(--n-encre); }
  .carte[data-grand] .cpt7-r > span { display: flex; flex-direction: column; min-width: 0; }
  .carte[data-grand] .cpt7-r b { font: 600 14px/18px var(--n-police); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] .cpt7-r small { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .lect7 { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 12px; margin: 12px 16px; padding: 12px 14px; border-radius: 12px; background: var(--n-carte-2); }
  .carte[data-grand] .lect7 > span:first-child { display: flex; flex-direction: column; min-width: 0; }
  .carte[data-grand] .lect7 b { font: 600 14px/20px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .lect7 small { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .lect7-a { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; }
  .carte[data-grand] .lect7-a a.vu-btn { display: inline-flex; align-items: center; text-decoration: none; background-color: var(--n-carte); }
  .carte[data-grand] [data-compte-vu-liste] .sec6, .carte[data-grand] .corps6 > .ia7 { margin: 0 16px; }
  /* La feuille d'offre, comme celle de Vinted : l'article, un grand prix en euros, un bouton qui part. */
  .carte[data-grand] .ov7 { display: flex; flex-direction: column; gap: 12px; padding: 16px !important; border-radius: 16px; background: var(--n-carte); box-shadow: 0 0 0 1px var(--n-trait); }
  .carte[data-grand] .ov7-t { display: flex; align-items: center; justify-content: space-between; }
  .carte[data-grand] .ov7-t b { font: 700 17px/22px var(--n-police); color: var(--n-encre); }
  .carte[data-grand] .ov7-x { width: 44px; height: 44px; margin: -10px -10px -10px 0; border: 0; border-radius: 22px; background: transparent; color: var(--n-encre-2); font-size: 22px; cursor: pointer; }
  .carte[data-grand] .ov7-x:active { background: var(--n-carte-2); }
  .carte[data-grand] .ov7-art { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .carte[data-grand] .ov7-art img { flex: none; width: 48px; height: 48px; border-radius: 10px; object-fit: cover; background: var(--n-carte-2); }
  .carte[data-grand] .ov7-art span { display: flex; flex-direction: column; min-width: 0; }
  .carte[data-grand] .ov7-art b { font: 600 14px/18px var(--n-police); color: var(--n-encre); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] .ov7-art small { font: 400 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .ov7-champ { display: flex; flex-direction: column; gap: 6px; }
  .carte[data-grand] .ov7-champ > span:first-child { font: 600 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte[data-grand] .ov7-p { display: flex; align-items: center; gap: 8px; min-height: 64px; padding: 0 16px; border-radius: 12px; background: var(--n-carte-2); }
  .carte[data-grand] .ov7-p:focus-within { box-shadow: inset 0 0 0 2px var(--n-encre); }
  .carte[data-grand] .vx6 .ov7-p input.prix6, .carte[data-grand] .ov7-p input { flex: 1; min-width: 0; min-height: 60px; padding: 0 !important; border: 0 !important; background: transparent !important; box-shadow: none !important; color: var(--n-encre); font: 700 22px/28px var(--n-police) !important; font-variant-numeric: tabular-nums; outline: none; }
  .carte[data-grand] .ov7-p i { font: 700 22px/28px var(--n-police); font-style: normal; color: var(--n-encre-2); }
  .carte[data-grand] .vx6 .ov7-env { width: 100%; min-height: 48px; border-radius: 24px; font-size: 15px; }
  .carte[data-grand] .ov7-garde p { margin: 0 0 8px; font: 500 13px/19px var(--n-police); color: var(--n-encre); }
  /* Relecture 1 (ui-review) : marges des replis, la confirmation sur une ligne, l'enregistrement à droite, les chiffres d'Accueil. */
  .carte[data-grand] .au6-d > .mess7, .carte[data-grand] .au6-d > .pq7 { margin-left: 24px; margin-right: 24px; }
  .carte[data-grand] .conf5 .outils { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px; }
  .carte[data-grand] .conf5 .outils .vu-btn { flex: 0 0 auto; }
  .carte[data-grand] .par5 .outils { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
  .carte[data-grand] .par5 .outils .vu-btn { flex: 0 0 auto; width: auto; }
  .carte[data-grand] .par5 .vu-btn.vu-plein { background-color: var(--n-carte-2) !important; color: var(--n-encre) !important; }
  .carte[data-grand] .pied6 { flex-wrap: wrap; }
  .carte[data-grand] .tu6 b { font: 700 22px/28px var(--n-police); letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
  @media (max-width: 760px) { .carte[data-grand] .au6-d > .mess7, .carte[data-grand] .au6-d > .pq7 { margin-left: 16px; margin-right: 16px; } }
  /* ── Maquette A « Compagnon » (1er déc., choix provisoire) : latérale un cran plus sombre, le plein en PERLE (UN par écran),
     la plaque N° en métal gravé, des étiquettes d'état en pilule, des cases nettes ; « Envoyer » d'une rangée au survol
     à l'ordinateur (la rangée porte son état ; le geste principal est « Envoyer à N » en bas). Couleurs : les jetons de l'app. */
  .carte[data-grand] .side6 { background: var(--n-laterale, var(--n-carte)) !important; }
  .carte[data-grand] .vx6 .vu-btn.vu-plein, .carte[data-grand] .vx6 .vu-plein { background-color: var(--n-perle-2, var(--vu-plein, var(--n-encre))) !important; background-image: linear-gradient(180deg, var(--n-perle-1, var(--vu-plein, var(--n-encre))), var(--n-perle-2, var(--vu-plein, var(--n-encre)))) !important;
    color: var(--n-sur-perle, var(--vu-plein-encre, var(--n-carte))) !important; box-shadow: inset 0 1px 0 rgb(255 255 255 / .55), inset 0 -1px 0 rgb(0 0 0 / .12), 0 6px 18px rgb(0 0 0 / .28) !important; border-radius: 999px; font-weight: 650; }
  .carte[data-grand] .vx6 .vu-btn.vu-plein:hover:not(:disabled) { background-image: linear-gradient(180deg, var(--n-perle-2, var(--vu-plein, var(--n-encre))), var(--n-perle-2, var(--vu-plein, var(--n-encre)))) !important; }
  .carte[data-grand] .par5 .vu-btn.vu-plein { background-image: none !important; box-shadow: none !important; }
  .carte[data-grand] .plaque { height: 22px; padding: 2px 7px 0; border-radius: 5px; clip-path: none; color: #1E2227 !important; background: linear-gradient(180deg, #E9ECEF 0%, #BAC1C8 55%, #A7AFB7 100%) !important;
    box-shadow: inset 0 1px 0 rgb(255 255 255 / .85), inset 0 -1px 0 rgb(0 0 0 / .25), 0 1px 2px rgb(0 0 0 / .4) !important; text-shadow: 0 1px 0 rgb(255 255 255 / .55); font: 700 12px/20px var(--n-police); }
  .carte[data-grand] .plaque::before { display: none; }
  /* 5.817 (Julien, 27 déc., photo : « N 29 / ° 0 ») Un N° ne se coupe JAMAIS : sur une ligne, à sa largeur, dans toutes les listes. */
  .carte .plaque, .carte .plaque * { white-space: nowrap !important; overflow-wrap: normal !important; word-break: keep-all !important; }
  .carte .plaque { flex: none !important; width: max-content; min-width: max-content !important; }
  .carte[data-grand] .plaque * { color: #1E2227 !important; opacity: .78; text-shadow: none; }
  .carte[data-grand] .et6 { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 999px; font: 600 12px/1 var(--n-police); white-space: nowrap; background: var(--n-carte-2); color: var(--n-encre); }
  .carte[data-grand] .et6[data-statut="nouveau"], .carte[data-grand] .et6[data-statut="a_expedier"] { background: transparent; box-shadow: inset 0 0 0 1px var(--n-encre-3); }
  .carte[data-grand] .vx6 input[type=checkbox]:not(.sw7) { accent-color: var(--n-accent); }
  @media (max-width: 760px) { .carte[data-grand] .fav6-table .rangs > li > .tr6 { grid-template-columns: 44px minmax(0, 1fr) auto !important; } .carte[data-grand] .fav6-table .rangs > li > .tr6 > .case5, .carte[data-grand] .fav6-table .case5 input { width: 44px !important; min-width: 44px; } }
  @media (hover: hover) and (pointer: fine) and (min-width: 761px) {
    .carte[data-grand] .fav6-table .act6 .un6:not(.vu-plein) { opacity: 0; transition: opacity 120ms ease-out; }
    .carte[data-grand] .fav6-table li:hover .act6 .un6, .carte[data-grand] .fav6-table .act6 .un6:focus-visible { opacity: 1; }
  }
  /* 5.478 (Julien : « Favoris à la place de Notifications ») : au téléphone, la barre du bas = Accueil · Favoris · Commandes ·
     Messagerie · Plus ; Articles passe dans « Plus ». À l'ordinateur, Favoris en tête de la plateforme (maquette A). */
  @media (max-width: 760px) { .carte[data-grand] .side6 .nav6.ordi7 { display: none !important; } }
  @media (min-width: 761px) { .carte[data-grand] .side6 .nav6.tel7 { display: none !important; } }
  /* Relecture 2 : la page d'un autre compte et la puce au téléphone. */
  .carte[data-grand] [data-compte-vu-liste] .rangs { padding: 4px 0; min-height: 0; }
  .carte[data-grand] [data-compte-vu-liste] .rang { display: flex; align-items: center; gap: 12px; min-height: 52px; padding: 0 16px; }
  .carte[data-grand] [data-compte-vu-liste] .rang .mil { flex: 1; min-width: 0; display: flex; flex-direction: column; }
  .carte[data-grand] [data-compte-vu-liste] .rang .ti { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .carte[data-grand] [data-compte-vu-liste] .rang .px { flex: none; }
  @media (max-width: 760px) { .carte[data-grand] .compte7 .lect7-p { display: none; }  }
  /* Relecture 2 : la feuille d'offre ouverte est LE geste de l'écran — « Envoyer » de la réponse redevient une touche. */
  .carte[data-grand] .vx6:has(.ov7) .vu-btn.vu-plein[data-rep-envoyer] { background-image: none !important; background-color: var(--n-carte-2) !important; color: var(--n-encre) !important; box-shadow: none !important; }
  @media (prefers-reduced-motion: reduce) { .carte[data-grand] .vx6 *, .carte[data-grand] .sw7, .carte[data-grand] .sw7::after { transition: none !important; } .carte[data-grand] .vx6 *:active { transform: none !important; } }
  /* ══ fin 5.478 ══ */
  /* ══ 5.744 (ongletachats) — l'onglet Achats : un groupe par compte (tuile, rayon 12), rangées de lecture, aucune pilule,
     aucune couleur d'état (le point relais en gras : le seul geste à faire, aller chercher le colis). ══ */
  .carte[data-grand] .ac9-p { display: flex; flex-direction: column; gap: 12px; padding: 12px 16px 24px; }`,
/* <c9-55> */ ` .carte[data-grand] .ac9-p { gap: 14px; }`,
/* <c9-56> */ `
  .carte[data-grand] .ir9 .sw7.sw7-b[aria-checked="true"] { background-color: var(--ir-t) !important; } .carte[data-grand] .ir9 .sw7.sw7-b[aria-checked="true"]::after, .carte[data-grand] .ir9 .sw7.sw7-b[aria-checked="true"]::before { background: #FFFFFF; }`,
/* <c9-57> */ ` .carte .msg8-f .offre6.offre6.offre6 { flex-direction: column !important; align-items: stretch !important; } .carte .msg8-f .offre6.offre6 > .outils { flex-wrap: wrap; }`,
/* <c9-58> */ `
  .carte .fa11 .ag6-int[aria-checked="true"] .ag6-i { background: var(--n-accent) !important; }`,
/* <c9-59> */ `
  /* 5.814 (Julien, 27 déc. : « c'est tout serré ») : la réponse tient sur deux lignes, ses boutons côte à côte ; la place va au fil. */
  .carte[data-grand] .msg8 .volet5 .rep5 { padding-top: 12px !important; gap: 8px !important; } .carte[data-grand] .msg8 .volet5 .rep5 textarea { min-height: 60px !important; height: 60px; margin: 0 !important; }
  .carte[data-grand] .msg8 .volet5 .rep5 .ge5 { display: flex !important; flex-direction: row; flex-wrap: wrap; gap: 8px; margin: 0 !important; } .carte[data-grand] .msg8 .volet5 .rep5 .ge5 > * { width: auto !important; margin: 0 !important; flex: 0 0 auto !important; } .carte[data-grand] .msg8 .volet5 .rep5 .ge5 > [data-rep-envoyer] { flex: 1 1 160px !important; }`,
/* <c9-60> */ `
  .carte .fa14-seg { display: flex; flex-wrap: wrap; justify-self: start; gap: 8px; padding: 0 !important; background: transparent !important; border: 0 !important; } .carte .fa14-seg button { flex: none; min-height: 36px; padding: 0 14px !important; border: 1px solid color-mix(in srgb, var(--n-encre) 16%, transparent) !important; border-radius: 8px !important; background: transparent !important; color: var(--n-encre-2) !important; font: 500 13.5px/18px var(--n-police, system-ui) !important; box-shadow: none !important; } .carte .fa14-seg button[aria-pressed="true"] { border-color: var(--vrm-vif, #5EC8CF) !important; color: var(--n-encre) !important; background: color-mix(in srgb, var(--vrm-vif, #5EC8CF) 12%, transparent) !important; }`,
/* <c9-61> */ ` .carte .fa14-pct input { width: 84px; }`,
/* <c9-62> */ ` .carte .fa14 input { box-sizing: border-box; min-height: 44px; padding: 0 12px; border: 1px solid color-mix(in srgb, var(--n-encre) 16%, transparent); border-radius: 8px; background: transparent; color: var(--n-encre); font: 400 14px/20px var(--n-police, system-ui); }`,
/* <c9-63> */ ` .carte .fa14-p .vu-btn { width: auto !important; flex: none; }`,
/* <c9-64> */ `
  .carte .fa18-c > [data-fa18-ia] { display: grid; gap: 4px; align-content: start; width: 100%; min-height: 104px; margin: 0; padding: 14px; border: 0; border-radius: 7px; background: transparent; color: var(--n-encre); text-align: left; cursor: pointer; } .carte .fa18-c > [data-fa18-ia]:disabled { cursor: default; opacity: 1; }`,
/* <c9-65> */ ` .carte .fa18-c > .fa18-in { position: absolute; right: 10px; bottom: 10px; width: auto !important; min-height: 44px; margin: 0 !important; }`,
/* <c9-66> */ ` .carte .fa18-a .vu-btn, .carte .fa18-k .vu-btn, .carte .fa18-eb .vu-btn { width: auto !important; flex: none; min-height: 44px; margin: 0 !important; }`,
/* <c9-67> */ ` .carte .fa18-g button { display: grid; place-items: center; flex: none; width: 44px; height: 44px; margin: 0; padding: 0; border: 1px solid color-mix(in srgb, var(--n-encre) 14%, transparent); border-radius: 8px; background: transparent; color: var(--n-encre-2); cursor: pointer; } .carte .fa18-g button:disabled { opacity: .45; cursor: default; } @media (hover: hover) { .carte .fa18-g button:not(:disabled):hover { color: var(--n-encre); border-color: color-mix(in srgb, var(--n-encre) 32%, transparent); } }
  .carte .fa16-l li[data-vol] [data-fa18-un] { opacity: 1; color: var(--vrm-vif, #5EC8CF); }`,
/* <c9-68> */ ` .carte .fa18-ed textarea { width: 100%; box-sizing: border-box; min-height: 84px; margin: 0; padding: 11px 13px; border: 1px solid color-mix(in srgb, var(--n-encre) 22%, transparent); border-radius: 8px; background: transparent; color: var(--n-encre); font: 400 14px/21px var(--n-police, system-ui); resize: vertical; }`,
/* <c9-69> */ `
  /* 5.814 (vidéo de Julien, 27 déc. : « ça va pas du tout ») : allumer demande dans une FENÊTRE au centre ; rien ne se décale dessous, elle ne reste jamais sous un autre réglage. */
  .carte[data-grand] .conf5[data-bm-confirme], .carte[data-grand] .conf5[data-ra-confirme], .carte[data-grand] .ag6-conf[data-ag-confirme] { position: fixed !important; inset: 0 !important; z-index: 60; width: min(440px, calc(100% - 48px)) !important; height: fit-content; max-height: calc(100% - 48px); overflow: auto; margin: auto !important; box-sizing: border-box; display: grid !important; gap: 12px; padding: 22px !important; border: 1px solid color-mix(in srgb, var(--n-encre) 16%, transparent) !important; border-radius: 12px !important; background: var(--n-carte) !important; box-shadow: 0 0 0 200vmax rgb(0 0 0 / .62) !important; }
  .carte[data-grand] .conf5[data-bm-confirme]::before, .carte[data-grand] .conf5[data-ra-confirme]::before, .carte[data-grand] .ag6-conf[data-ag-confirme]::before { content: ''; position: fixed; inset: -100vmax; z-index: -1; }
  .carte[data-grand] .conf5[data-bm-confirme] p, .carte[data-grand] .conf5[data-ra-confirme] p, .carte[data-grand] .ag6-conf[data-ag-confirme] p { margin: 0; font: 400 14.5px/21px var(--n-police, system-ui); } .carte[data-grand] .conf5[data-bm-confirme] p:first-child, .carte[data-grand] .conf5[data-ra-confirme] p:first-child { font: 600 16px/22px var(--n-police, system-ui); }
  .carte[data-grand] .conf5[data-bm-confirme] .outils, .carte[data-grand] .conf5[data-ra-confirme] .outils, .carte[data-grand] .ag6-conf[data-ag-confirme] .ag6-b { display: flex !important; flex-direction: row-reverse; flex-wrap: nowrap; gap: 8px; margin: 6px 0 0 !important; } .carte[data-grand] .conf5[data-bm-confirme] .vu-btn, .carte[data-grand] .conf5[data-ra-confirme] .vu-btn, .carte[data-grand] .ag6-conf[data-ag-confirme] .vu-btn { flex: 1 1 0 !important; width: auto !important; min-height: 44px; margin: 0 !important; }`,
/* <c9-70> */ `
  .carte[data-grand] .acc6 { max-width: none; } .carte[data-grand] .aa9-tu { margin: 12px 16px 16px; gap: 12px; }`,
/* <c9-71> */ `@media (max-width: 760px) {
    .carte[data-grand] .ac9-seg.ac9-seg { display: flex !important; overflow-x: auto; scrollbar-width: none; } .carte[data-grand] .ac9-seg.ac9-seg > button { flex: 0 0 auto !important; min-width: 0 !important; padding: 0 12px !important; } .carte[data-grand] .aa9-tu { margin: 12px; }}`,
/* <c9-72> */ `
  @media (max-width: 760px) { .carte[data-grand] .ac9-p { padding: 10px 12px 20px; }}`,
/* <c9-73> */ `
  .carte .msg8 .msg8-art.msg8-art { border: 1px solid var(--ro-f, color-mix(in srgb, var(--n-encre) 9%, transparent)); background: transparent; border-radius: 8px; } .carte .msg8 .msg8-art > span { flex: 1 1 auto; } .carte .msg8 .msg8-art > em { flex: none; font: 600 18px/24px var(--n-police, system-ui); font-variant-numeric: tabular-nums; color: var(--n-encre); }
  .carte .msg8 .msg8-m { display: flex; flex-direction: column; gap: 12px; min-width: 0; } .carte .msg8 .msg8-m > :empty { display: none; } .carte .msg8 .msg8-m > .ah9 { margin: 0; } .carte .msg8 .msg8-t .conv5-note { margin: 0 !important; flex: none; }
  .carte .msg8 .msg8-f .rep5 .ge5 { display: flex; flex-wrap: wrap; gap: 8px; }
  .carte .msg8 .or9.or9 > .outils { max-width: none; }
  /* Une messagerie : les deux colonnes défilent chacune, la réponse reste en bas sans défiler. */
  @media (min-width: 1024px) {
    .carte[data-grand] .vx6[data-page="messages"] .corps6.corps6.corps6 { overflow: hidden !important; display: flex !important; flex-direction: column !important; padding-bottom: 0 !important; }
    .carte[data-grand] .vx6[data-page="messages"] .corps6 > * { flex: none; } .carte[data-grand] .vx6[data-page="messages"] .corps6 :has(.msg8) { flex: 1 1 0 !important; min-height: 0 !important; height: auto !important; display: flex !important; flex-direction: column !important; align-items: stretch !important; } .carte[data-grand] .vx6[data-page="messages"] .panneau > * { flex: none; }
    .carte[data-grand] .vx6[data-page="messages"] .deux5.msg8.msg8 { flex: 1 1 0; min-height: 0 !important; grid-template-rows: minmax(0, 1fr); } .carte[data-grand] .vx6[data-page="messages"] .msg8 > .gauche5 { overflow-y: auto; overscroll-behavior: contain; }
    .carte[data-grand] .vx6[data-page="messages"] .msg8 > .volet5 { min-height: 0; overflow: hidden; } .carte[data-grand] .msg8 > .volet5 > .msg8-f { flex: 1 1 0; min-height: 0; } .carte[data-grand] .msg8 > .volet5 .msg8-f > * { flex: none; }
    .carte[data-grand] .msg8 > .volet5 .msg8-f > .msg8-m { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; } .carte[data-grand] .msg8 > .volet5 .msg8-m > * { flex: none; } .carte[data-grand] .msg8 > .volet5 .msg8-m .msg8-fil { max-height: none; }
  }
  /* (26 déc.) LA COLONNE COMPLÈTE : elle défile, ses groupes ont un titre ; à la souris les lignes se resserrent (44 px au doigt). */
  .vx6 .side6 { scrollbar-width: thin; scrollbar-color: var(--ro-3, transparent) transparent; }`,
/* <c9-74> */ `
  .vx6[data-reduit] .nav6 :is(.cad9, .n9) { display: none; }`,
/* <c9-75> */ `   /* (27 déc.) au téléphone, le nombre sur l'icône : rien ne se décale */
  @media (max-width: 760px) { .vx6[data-plus] .plus6g { max-height: calc(100dvh - 130px); overflow-y: auto; } .vx6[data-plus] .plus6g > :not(.bas6) { flex: none; } .vx6[data-plus] .plus6g .grp6 { display: block !important; padding: 14px 12px 4px; } }`,
/* <c9-76> */ `
  .carte[data-grand].carte[data-grand] .num5 { position: relative; inset: auto; display: inline-flex; align-items: center; justify-content: center; gap: 3px; box-sizing: border-box; width: auto; min-width: 72px; min-height: 36px; margin: 0; padding: 0 8px; border: 1px solid var(--ro-f2, color-mix(in srgb, var(--n-encre) 17%, transparent)); border-radius: 6px; background: transparent; box-shadow: none; color: var(--n-encre); font: 600 13.5px/18px var(--n-police); font-variant-numeric: tabular-nums; text-decoration: none; }
  .carte[data-grand].carte[data-grand] .num5 i { font-style: normal; font-weight: 400; font-size: 12px; color: var(--n-encre-2); opacity: 1; } .carte[data-grand] :is(a, button).num5 { cursor: pointer; } .carte[data-grand].carte[data-grand] :is(a, button).num5:hover { border-color: var(--vif, #5EC8CF); }
  .carte[data-grand] .grille5 li:has(.num5) { grid-template-rows: 48px auto; } .carte[data-grand] .grille5 .num5 { align-self: center; }`,
/* <c9-77> */ `
  @media (pointer: coarse) { .carte[data-grand].carte[data-grand] :is(.num5, .pl9) { min-height: 44px; } }`,
/* <c9-78> */ `@media (max-width: 760px) { .carte[data-grand].carte[data-grand] .num5 { min-height: 44px; } }`,
/* <c9-79> */ `
  .carte .msg8 .tc6-seg.tc6-seg { flex-wrap: nowrap !important; gap: 14px !important; overflow-x: auto; scrollbar-width: none; padding-inline: 14px !important; } .carte .msg8 .tc6-seg.tc6-seg > button { flex: none; padding-inline: 0 !important; font-size: 13px !important; white-space: nowrap; } .carte .msg8 .tc6-seg.tc6-seg > button b { margin-left: 2px !important; }
  .carte .msg8 .msg8-f .rep5 textarea { min-height: 48px !important; }
  @media (min-width: 1024px) {
    .carte[data-grand] .msg8 .volet5 .rep5 { display: grid !important; grid-template-columns: minmax(0, 1fr) auto; gap: 8px !important; align-items: end; padding-bottom: 12px; } .carte[data-grand] .msg8 .volet5 .rep5 > * { grid-column: 1 / -1; } .carte[data-grand] .msg8 .volet5 .rep5 > textarea { grid-column: 1; height: 48px; min-height: 48px !important; padding: 12px 14px !important; resize: vertical; margin: 0 !important; }
    .carte[data-grand] .msg8 .volet5 .rep5 > .rp18 { grid-column: 1 / -1; grid-row: 1; margin: 0; } .carte[data-grand] .msg8 .volet5 .rep5:has(> .rp18) > textarea, .carte[data-grand] .msg8 .volet5 .rep5:has(> .rp18) [data-rep-envoyer] { grid-row: 2; }   /* v18 : la réponse proposée au-dessus, la case et « Envoyer » côte à côte dessous */
    .carte[data-grand] .msg8 .volet5 .rep5 > .ge5 { display: contents !important; } .carte[data-grand] .msg8 .volet5 .rep5 [data-rep-envoyer] { grid-column: 2; grid-row: 1; align-self: stretch; width: auto !important; min-width: 120px; height: auto; min-height: 48px; margin: 0 !important; flex: none !important; }
    .carte[data-grand] .msg8 .volet5 .rep5 .rl17 { grid-column: 1 / -1; display: flex; gap: 8px; } .carte[data-grand] .msg8 .volet5 .rep5 .rl17 > .vu-btn { width: auto !important; margin: 0 !important; padding: 0 14px !important; flex: none !important; }
    .carte[data-grand] .msg8 .volet5 .msg8-offres .geste6 { padding: 0 !important; } .carte[data-grand] .msg8 .volet5 .msg8-offres .or9.or9 { display: grid !important; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 8px 16px !important; padding: 12px 52px 12px 16px !important; }
    .carte[data-grand] .msg8 .volet5 .msg8-offres .or9.or9 > .or9-p { top: 50%; right: 4px; margin-top: -22px; } .carte[data-grand] .msg8 .volet5 .msg8-offres .or9.or9 > .or9-i { padding: 0 !important; } .carte[data-grand] .msg8 .volet5 .msg8-offres .or9.or9 > .outils { display: flex !important; flex-wrap: wrap; justify-content: flex-end; margin: 0 !important; } .carte[data-grand] .msg8 .volet5 .msg8-offres .or9.or9 > .outils > .vu-btn { width: auto !important; }
    .carte[data-grand] .msg8 .volet5 .msg8-offres .or9.or9 > .outils:has(.conf5, .contre6:not([hidden])) { grid-column: 1 / -1; justify-content: flex-start; } .carte[data-grand] .msg8 .volet5 .msg8-offres .or9.or9 .contre6 { width: 100%; max-width: 420px; }
    .carte[data-grand] .msg8 .volet5 .msg8-m { justify-content: flex-start; } .carte[data-grand] .msg8 .volet5 .msg8-m > .fil5 { padding-top: 4px; }
  }`,
/* <c9-80> */ ` .carte .offre6.offre6.offre6 > .outils > .contre6[hidden] { display: none !important; }
  @media (max-width: 1023px) {
    .carte[data-grand] .msg8[data-conv17] > .gauche5 { display: none !important; } .carte[data-grand] .msg8[data-conv17] > .volet5 { display: block !important; border: 0 !important; padding: 0 !important; } .carte[data-grand] .msg8[data-conv17] { display: block !important; }
    .carte[data-grand] .panneau:has(> .msg8[data-conv17]) > :is(.om17, .ir9, .vb9) { display: none !important; }
    .carte[data-grand] .msg17-r { display: grid; place-items: center; flex: none; width: 44px; height: 44px; margin: 0 -8px 0 -12px; border: 0; background: transparent; color: var(--n-encre); font: 400 28px/1 var(--n-police, system-ui); cursor: pointer; }
    .carte[data-grand] .msg8[data-conv17] .msg8-t { position: sticky; top: 0; z-index: 3; padding: 8px 16px !important; background: var(--n-fond, #0A0A0C); }
    .carte[data-grand] .msg8[data-conv17] .msg8-fil { max-height: none !important; }
  }`,
/* <c9-81> */ `
  @media (max-width: 760px) { .carte .msg8 .tc6-seg.tc6-seg { gap: 8px !important; } .carte .msg8 .tc6-seg.tc6-seg > button { padding-inline: 12px !important; } }`,
/* <c9-82> */ `
  /* 29 déc. (<msg-fil-regle>, Julien : « je ne vois pas du tout la conversation ») — UNE MESSAGERIE : le fil a toujours sa place (l'en-tête et la
     réponse sont fixes, tout le reste défile DANS le fil, jamais écrasé à 0) ; les filtres passent à la ligne au lieu d'être coupés ;
     l'auteur de la dernière phrase sur la rangée ; « VRM » et l'heure sous un message envoyé par VRM ; les étapes de Vinted en petites lignes. */
  .carte .msg8 .tc6-seg.tc6-seg, .vx6.vx6:not([data-tel10], [data-page="annonces"]) .msg8 .gauche5 > .tc6-seg.tc6-seg { flex-wrap: wrap !important; overflow-x: visible; height: auto !important; min-height: 0 !important; align-content: flex-start; gap: 0 12px !important; padding: 0 10px !important; } .carte .msg8 .tc6-seg.tc6-seg > button { font-size: 12.5px !important; }
  .carte .msg8 .mf-de { font-weight: 600; color: var(--n-encre); }
  .carte .msg8 .msg8-f .bulle .mf-h { display: flex; align-items: center; gap: 6px; }
  .carte .msg8 .msg8-f .bulle.moi .mf-h { justify-content: flex-end; }
  .carte .msg8 .mf-vrm { padding: 0 5px; border: 1px solid currentColor; border-radius: 4px; font: 700 10.5px/14px var(--n-police, system-ui); letter-spacing: .04em; }
  .carte .msg8 .msg17-s { gap: 0; padding: 2px 8px; border: 0; font-size: 12px; line-height: 16px; } .carte .msg8 .msg17-s b { font-weight: 600; color: var(--n-encre-2); }
  .carte .msg8 [data-fil-neuf] { animation: mf-arrive 260ms cubic-bezier(.23, 1, .32, 1) both; }`,
/* <c9-83> */ `
  @media (prefers-reduced-motion: reduce) { .carte .msg8 [data-fil-neuf] { animation: none; } }`,
/* <c9-84> */ `
  .vx6:not([data-tel10]) .fav6-table .ph6 { display: flex !important; align-items: center; gap: 0 8px; }`,
/* <c9-85> */ `
  .vx6[data-page="favoris"] .fav6-table .cel6[data-col="acheteur"] { display: flex; flex-wrap: wrap; align-items: center; gap: 0 4px; min-width: 0; }`,
/* <c9-86> */ `
  @media (min-width: 1024px) {   /* sur Messages : l'IA tient en une bande — à gauche son état et ses gestes, à droite ce qu'elle fait */
    .carte[data-grand] .vx6[data-page="messages"] .ir9:has(> .ia29) { display: grid !important; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); align-content: start; }
    .carte[data-grand] .vx6[data-page="messages"] .ir9:has(> .ia29) > * { grid-column: 1; min-width: 0; } .carte[data-grand] .vx6[data-page="messages"] .ir9 > .ia29 { grid-column: 2; grid-row: 1 / span 4; align-self: stretch; align-content: center; border-top: 0; border-left: 1px solid var(--ir-f, color-mix(in srgb, var(--n-encre) 12%, transparent)); padding: 6px 14px; }
    .carte[data-grand] .vx6[data-page="messages"] .ir9 .ir9-l, .carte[data-grand] .vx6[data-page="messages"] .ir9 .sr18 { min-height: 48px; padding-top: 4px; padding-bottom: 4px; }
  }
  @layer vrm-ordi { @media (min-width: 761px) { .vx6.vx6.vx6.vx6:not([data-tel10]) .table6[data-groupes9] { border: 0 !important; border-radius: 0 !important; overflow: visible !important; } .vx6.vx6.vx6.vx6:not([data-tel10]) .table6[data-groupes9] > .th6r { border-bottom: 0 !important; }
    .vx6.vx6.vx6.vx6:not([data-tel10]) .table6[data-groupes9] .rangs:not([data-gv9="a_expedier"]) { border: 1px solid var(--ro-f) !important; border-radius: 12px !important; overflow: hidden; } .vx6.vx6.vx6.vx6:not([data-tel10]) .table6[data-groupes9] .rangs > li:last-child { border-bottom: 0 !important; }
    .vx6.vx6.vx6.vx6:not([data-tel10]) .table6[data-groupes9] .rangs[data-gv9="a_expedier"] { border: 1px solid color-mix(in srgb, var(--n-accent) 40%, var(--ro-f)) !important; border-radius: 12px !important; overflow: hidden; }   /* un cadre pour le groupe, comme les autres (chaque ligne avait le sien, collé au suivant) */ } }
  @layer vrm-ordi { .vx6.vx6:not([data-tel10], [data-page="annonces"]) .msg8 .gauche5 > .tc6-seg.tc6-seg { gap: 0 12px !important; padding: 0 10px !important; } }   /* la couche de l'ordinateur pose 20 px : quatre filtres n'y tenaient pas */
  @media (min-width: 1024px) {
    .carte[data-grand] .msg8 > .volet5 .msg8-f > .msg8-m.msg8-m { min-height: 200px; }
    .carte[data-grand] .msg8 > .volet5 > .msg8-f { position: relative; } .carte[data-grand] .msg8 > .volet5 .msg8-t { padding-right: 300px; min-height: 68px; box-sizing: border-box; }
    .carte[data-grand] .msg8 .volet5 .rep5 .rl17.rl17 { position: absolute; top: 12px; right: 20px; display: flex; gap: 8px; }   /* « Ouvrir sur Vinted », « Mes modèles » : en haut à droite, la réponse reste courte */
  }`,
/* <c9-87> */ `
  .carte :is(.ux-ph, .tu17-fh h2) em { font-style: normal; color: var(--t17) !important; font-variant-numeric: tabular-nums; }`,
/* <c9-88> */ `
  .carte[data-grand] .tu17 .sw7.sw7-b { flex: none; } .carte[data-grand] :is(.tu17, .tu17-f) .sw7.sw7-b[aria-checked="true"] { background-color: var(--t17) !important; }
  .carte[data-grand] :is(.tu17, .tu17-f) .sw7.sw7-b[aria-checked="true"]::after { background: #FFFFFF; } .carte[data-grand] .tu17 .sw7.sw7-b::after { transition: transform 220ms cubic-bezier(.23, 1, .32, 1); }`,
/* <c9-89> */ ` .carte .tu17-f .au6-d.volet5 { padding: 0 !important; } .carte .tu17-f .tu17-fc[data-auto-groupe-page] { margin: 0 !important; border: 0 !important; border-radius: 0 !important; overflow: visible !important; }`,
/* <c9-90> */ `
  .carte .p17-l { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; } .carte .fa14 .p17-l input { width: 84px; }`,
/* <c9-91> */ `
  .carte[data-grand] .ac9-p > .vb9.vb9 { padding: 0 0 4px !important; margin: 0 !important; } .carte[data-grand] .vx6 .panneau:has(> .ac9-p) { padding-top: 14px; }`,
/* <c9-92> */ ` .vx6[data-reduit] .marque6 { flex-direction: column; gap: 6px; padding-inline: 0 !important; } .vx6[data-reduit] .plan9 { margin: 0; padding: 0 3px; font-size: 8.5px; line-height: 15px; min-height: 16px; letter-spacing: .02em; }`,
/* <c9-93> */ `   /* (28 déc.) en clair, #E5484D sur blanc = 3,9:1 ; le rouge du clair (#BF2A21) passe 4,5:1 */
  .carte[data-grand] .barre6 > .cre9.cre9 { flex: 0 0 auto !important; width: auto !important; margin-left: auto !important; gap: 8px; padding: 0 16px !important; border-radius: 8px !important; white-space: nowrap; }`,
/* <c9-94> */ ` 
  .carte .of8-voile [data-offres-vitrine].of8 .of8-o.of8-o { box-shadow: inset 0 0 0 1px var(--vf-filet) !important; } .carte .of8-voile [data-offres-vitrine].of8 .of8-o.of8-o.of8-choisie { box-shadow: inset 0 0 0 1px var(--vif, #5EC8CF) !important; } .carte .of8-voile [data-offres-vitrine].of8 .of8-b.of8-bp { background: #F4F5F7 !important; color: #0B0D10 !important; }
  /* ══ 28 déc. (v18-stable) <appui-fixe-regle> Julien : « quand j'appuie sur les boutons, ils se déplacent, de gauche à droite,
     de haut en bas ». Un appui ne change plus la GÉOMÉTRIE (plus de scale/translate sur :active, un léger assombrissement à la place) ;
     les nombres gardent leur largeur (chiffres tabulaires) ; « Mis à jour … » / « Mise à jour… » garde sa place ; une barre de
     défilement qui apparaît ne pousse rien (gouttière réservée). */
  .carte .maj6, .carte .tu6 b, .carte [data-n], .carte .side6 .nav6 b { font-variant-numeric: tabular-nums; }
  .carte[data-grand] .tete6 .maj6 > span { display: inline-block; min-width: 21ch; text-align: left; }
  .carte[data-grand] .corps6, .carte[data-grand] .side6 { scrollbar-gutter: stable; }
  /* Au téléphone, l'en-tête a des places FIXES (mesuré : sur « Messages », le titre plus long poussait « × » à la 2e ligne et
     « Mis à jour » de 52 px à droite — tout sautait d'un onglet à l'autre) : « × » toujours en haut à droite, ligne 1 = titre et
     compte (chacun sa part, coupés par « … » au besoin), ligne 2 = « Mis à jour », aide, recherche. */
  @media (max-width: 760px) {
    .carte[data-grand] .vx6[data-page] .tete6 { position: relative; }
    .carte[data-grand] .vx6[data-page] .tete6 > .fermer { position: absolute; top: max(6px, env(safe-area-inset-top)); right: 4px; margin: 0; }
    .carte[data-grand] .vx6[data-page] .tete6 > .esp6 { order: 4; flex: 1 0 100%; height: 0; }
    .carte[data-grand] .vx6[data-page] .tete6 > h1 { min-width: 0; max-width: 62%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    /* le compte prend la place qui reste à côté du titre (base 0 : il ne passe jamais à la ligne), jamais plus que son contenu */
    .carte[data-grand] .vx6[data-page] .tete6 > .pc9 { flex: 1 1 0; min-width: 0; max-width: max-content; margin-right: 48px; }
  }
  /* ══ 29 déc. (<serie-visuel>) — LA SÉRIE « REPUBLIER » EN UNE CARTE : photo, frise qui se remplit, segments, compte à rebours,
     file en vignettes, « Faites ». Jetons du panneau seulement (teal = en route / fait ; ambre = rien ; vert = rien) ; mouvements
     courts en ease-out fort, transform et opacity seulement ; mouvement réduit = fondus. */
  .carte .rq9-suivi.sr18 { --sr-e: cubic-bezier(.23, 1, .32, 1); --sr-t: var(--vrm-vif, #5EC8CF); --sr-tf: color-mix(in srgb, var(--sr-t) 14%, transparent); --sr-tx: color-mix(in srgb, var(--sr-t) 52%, var(--n-encre)); --sr-sur: #0B0B0D; --sr-g: color-mix(in srgb, var(--n-encre) 7%, transparent); display: grid; gap: 14px; max-width: 880px; }
  .carte[data-grand] .vx6 .geste6.sr18 { margin: 16px auto 16px 16px; }
  /* 30 déc. (2e jet) — UNE composition pour tous les états : en-tête, barre, rangée héros, avis, file, détail. Aucun vide mort. */
  .carte .sr18-carte { position: relative; display: grid; gap: 16px; padding: 18px 20px 6px; border-radius: 20px; background: var(--n-carte); border: 1px solid var(--n-trait); box-shadow: var(--n-ombre, none); box-sizing: border-box; min-width: 0; }
  .carte .sr18-neuf.sr18-carte { animation: sr18-entre 320ms var(--sr-e) both; }`,
/* <c9-95> */ `
  .carte .sr18-haut { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 10px 12px; }
  .carte .sr18-haut .sr18-seg, .carte .sr18-haut .sr18-q { grid-column: 1 / -1; }
  .carte .sr30-t { margin: 0; display: flex; align-items: baseline; gap: 10px; min-width: 0; font: 700 16px/22px var(--n-police); color: var(--n-encre); letter-spacing: -.01em; }
  .carte .rq9-suivi.sr18 .rq9-sur { font: 600 13px/18px var(--n-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte .sr30-ctl { position: relative; display: inline-flex; align-items: center; gap: 6px; min-height: 44px; margin: -8px -6px; padding: 0 12px 0 10px; border: 0; background: transparent; color: var(--n-encre-2); font: 500 13px/1 var(--n-police); cursor: pointer; }
  .carte .sr30-ctl::before { content: ''; position: absolute; inset: 4px 0; border-radius: 10px; box-shadow: inset 0 0 0 1px var(--n-trait); }
  .carte .sr30-ctl svg { width: 14px; height: 14px; fill: currentColor; }
  @media (hover: hover) { .carte .sr30-ctl:hover { color: var(--n-encre); } .carte .sr30-ctl:hover::before { background: var(--sr-g); } }
  .carte .sr30-ctl:active { filter: brightness(.93); }
  .carte .sr18-seg { display: flex; gap: 4px; height: 6px; }
  .carte .sr18-seg i { position: relative; flex: 1 1 0; border-radius: 999px; background: var(--n-neutre, var(--n-trait)); overflow: hidden; }
  .carte .sr18-seg i[data-k="fait"] { background: var(--sr-t); }
  .carte .sr18-seg i.sr18-neuf { animation: sr30-seg 520ms var(--sr-e) both; transform-origin: left center; }`,
/* <c9-96> */ `
  .carte .sr18-seg i[data-k="verif"] { background: color-mix(in srgb, var(--sr-t) 42%, transparent); }
  .carte .sr18-seg i[data-k="arret"] { background: transparent; box-shadow: inset 0 0 0 1.5px var(--n-encre-3, var(--n-encre-2)); }
  .carte .sr18-seg i[data-k="pause"], .carte .sr18-seg i[data-k="prevue"] { background: color-mix(in srgb, var(--sr-t) 30%, var(--n-neutre, var(--n-trait))); }
  .carte .sr18-seg i[data-k="cours"]::after, .carte .sr18-frise li[data-etat="cours"]::after { content: ''; position: absolute; inset: 0; background: var(--sr-t); transform-origin: left center; transform: scaleX(.08); animation: sr18-remplit 2.4s cubic-bezier(.65, 0, .35, 1) infinite; }`,
/* <c9-97> */ `
  /* la rangée héros : la photo, le nom et SA pastille, UNE phrase, ce qui est fait ; le geste à droite (dessous sur téléphone) */
  .carte .sr30-hero { display: grid; grid-template-columns: 68px minmax(0, 1fr) auto; align-items: center; gap: 4px 16px; min-width: 0; }
  .carte .sr30-sans { grid-template-columns: 68px minmax(0, 1fr); }
  .carte .sr30-hero:not(:has(.sr30-ph)) { grid-template-columns: minmax(0, 1fr) auto; }
  .carte .sr30-ph { position: relative; display: block; width: 68px; height: 68px; }
  .carte .sr18-img { display: grid; place-items: center; width: 100%; height: 100%; border-radius: 16px; object-fit: cover; background: var(--n-carte-2); box-shadow: inset 0 0 0 1px var(--n-trait); box-sizing: border-box; font: 600 24px/1 var(--n-police); color: var(--n-encre-2); }
  .carte .sr30-sceau { display: grid; place-items: center; border-radius: 34px; background: var(--sr-tf); color: var(--sr-tx); }
  .carte .sr30-sceau svg { width: 30px; height: 30px; }
  .carte .sr18-neuf .sr30-sceau { animation: sr18-saut 420ms var(--sr-e) 80ms both; }
  .carte .sr30-tx { display: grid; gap: 3px; min-width: 0; }
  .carte .sr30-tx p { margin: 0; min-width: 0; }
  .carte .sr30-l1 { display: flex; align-items: center; gap: 10px; }
  .carte .sr30-nom { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 600 16px/22px var(--n-police); color: var(--n-encre); }
  .carte .sr30-pill { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 22px; padding: 0 9px; border-radius: 999px; background: var(--sr-g); color: var(--n-encre); font: 600 12px/1 var(--n-police); white-space: nowrap; }
  .carte .sr30-pill svg { width: 12px; height: 12px; margin-left: -2px; }
  .carte .sr30-pill:is([data-k="cours"], [data-k="fait"], [data-k="prevue"], [data-k="verif"]) { background: var(--sr-tf); color: var(--sr-tx); }
  .carte .sr30-phr { display: flex; align-items: center; gap: 8px; font: 500 14px/20px var(--n-police); color: var(--n-encre); font-variant-numeric: tabular-nums; }
  .carte .sr30-phr[data-sr18-issue="arret"] { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .carte .sr30-fait { font: 400 13px/18px var(--n-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
  .carte .sr30-fait b { font-weight: 600; color: var(--n-encre); }
  .carte .sr30-act { display: flex; gap: 8px; }
  .carte .sr30-act .vu-btn { width: auto; flex: none; min-width: 140px; min-height: 44px; padding: 0 22px; border-radius: 12px; }
  .carte .vu-btn .sr30-tourne { display: inline-block; vertical-align: -2px; margin-right: 8px; }
  .carte .vu-btn[data-reprise-vol] { transform: scale(.98); }
  .carte .sr18-pouls, .carte .sr18-coeur { flex: none; width: 8px; height: 8px; border-radius: 4px; background: var(--sr-t); animation: sr18-pouls 1.8s ease-in-out infinite; }
  .carte .sr18-coeur { animation-duration: 2.2s; }`,
/* <c9-98> */ `
  .carte .sr18-horloge { flex: none; position: relative; width: 16px; height: 16px; border-radius: 8px; box-shadow: inset 0 0 0 1.5px var(--n-encre-2); }
  .carte .sr18-horloge::after { content: ''; position: absolute; left: 7.25px; top: 3px; width: 1.5px; height: 5.5px; border-radius: 1px; background: var(--n-encre-2); transform-origin: 50% 100%; animation: sr18-tourne 6s linear infinite; }`,
/* <c9-99> */ `
  /* l'étape en cours, compacte, sous la rangée héros (en cours seulement) */
  .carte .sr18-frise { list-style: none; margin: 0; padding: 10px 6px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); border-radius: 14px; background: var(--sr-g); }
  .carte .sr18-frise li { position: relative; display: grid; justify-items: center; align-content: start; gap: 4px; padding: 0 4px; text-align: center; min-width: 0; }
  .carte .sr18-frise li:not(:first-child)::before, .carte .sr18-frise li[data-etat="cours"]:not(:first-child)::after { content: ''; position: absolute; top: 10px; left: calc(-50% + 14px); right: calc(50% + 14px); height: 2px; border-radius: 1px; background: var(--n-trait); }
  .carte .sr18-frise li[data-etat="faite"]:not(:first-child)::before { background: var(--sr-t); }
  .carte .sr18-frise li[data-etat="cours"]:first-child::after { display: none; }
  .carte .sr18-frise li[data-etat="cours"]:not(:first-child)::after { inset: auto; top: 10px; left: calc(-50% + 14px); right: calc(50% + 14px); height: 2px; }
  .carte .sr18-pt { position: relative; z-index: 1; width: 22px; height: 22px; border-radius: 11px; box-sizing: border-box; border: 2px solid var(--n-gris-bord, var(--n-trait)); background: var(--n-carte); display: grid; place-items: center; color: var(--sr-sur); }
  .carte .sr18-pt svg { width: 12px; height: 12px; }
  .carte .sr18-frise li[data-etat="faite"] .sr18-pt { background: var(--sr-t); border-color: var(--sr-t); }
  .carte .sr18-frise li.sr18-neuf .sr18-pt { animation: sr18-saut 360ms var(--sr-e) both; }`,
/* <c9-100> */ `
  .carte .sr18-frise li[data-etat="cours"] .sr18-pt { border-color: var(--sr-t); box-shadow: 0 0 0 4px var(--sr-tf); }
  .carte .sr18-frise li[data-etat="cours"] .sr18-pt::after { content: ''; width: 6px; height: 6px; border-radius: 3px; background: var(--sr-t); animation: sr18-pouls 1.8s ease-in-out infinite; }
  .carte .sr18-frise li b { font: 600 12px/16px var(--n-police); color: var(--n-encre); overflow-wrap: anywhere; }
  .carte .sr18-frise li[data-etat="attente"] b { color: var(--n-encre-2); font-weight: 500; }
  .carte .sr18-frise li small { font: 400 12px/16px var(--n-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte .sr18-frise li[data-etat="cours"] small { color: var(--sr-tx); font-weight: 600; }
  /* l'avis calme : une icône, une phrase — jamais un mur de texte */
  .carte .sr30-avis { margin: 0; display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-radius: 12px; background: var(--sr-tf); color: var(--n-encre); font: 500 13px/18px var(--n-police); }
  .carte .sr30-avis svg { flex: none; width: 18px; height: 18px; fill: none; stroke: var(--sr-tx); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .carte .sr30-rp { display: flex; align-items: center; gap: 8px; margin: 0; font-size: 13px; line-height: 1.4; color: var(--n-encre-2); animation: vrm-entree 200ms ease both; }
  .carte .sr30-rp[data-sr30-reprise-retour="ko"] { color: var(--n-encre); font-weight: 600; }
  .carte .sr30-tourne { flex: none; width: 14px; height: 14px; border-radius: 50%; border: 2px solid currentColor; border-right-color: transparent; animation: pz8-tourne .8s linear infinite; }
  /* « Arrêter » demande d'abord */
  .carte .sr18-q { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 12px; padding: 12px 12px 12px 16px; border-radius: 12px; box-shadow: inset 0 0 0 1px var(--n-trait); animation: sr18-fondu 200ms ease-out both; }
  .carte .sr18-q p { margin: 0; flex: 1 1 220px; font: 500 14px/20px var(--n-police); color: var(--n-encre); }
  .carte .sr18-qb { display: flex; gap: 8px; }
  .carte .rq9-suivi.sr18 .sr18-qb .vu-btn, .carte[data-grand] .vx6 .geste6.sr18 .sr18-qb .vu-btn { min-height: 44px; padding: 0 18px; border-radius: 10px; background-color: color-mix(in srgb, var(--n-encre) 9%, transparent) !important; box-shadow: none !important; color: var(--n-encre) !important; font: 500 14px/20px var(--n-police); width: auto; flex: none; }
  .carte .rq9-suivi.sr18 .sr18-qb [data-sr18-arret-oui], .carte[data-grand] .vx6 .geste6.sr18 .sr18-qb [data-sr18-arret-oui] { font-weight: 600; background-color: color-mix(in srgb, var(--n-encre) 16%, transparent) !important; }
  .carte .rq9-suivi.sr18 .sr18-qb .vu-btn:active { filter: brightness(.93); }
  /* la file : les photos en couleur, un badge au coin, l'article de la rangée héros cerclé ; une touche le montre */
  .carte .sr30-file { display: flex; gap: 6px; margin: 0 -8px; padding: 6px 8px 2px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 8px; scrollbar-width: none; }
  .carte .sr30-file::-webkit-scrollbar { display: none; }
  .carte .sr30-det[open] ~ .sr30-file, .carte .sr18-carte:has(> .sr30-det[open]) > .sr30-file { display: none; }
  .carte .sr30-v { flex: none; scroll-snap-align: start; display: grid; justify-items: center; gap: 2px; width: 72px; min-height: 44px; padding: 4px 0 6px; border: 0; border-radius: 14px; background: transparent; color: inherit; font: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
  @media (hover: hover) { .carte .sr30-v:hover { background: var(--sr-g); } }
  .carte .sr30-v:focus-visible { outline: 2px solid var(--sr-t); outline-offset: 0; }
  .carte .sr30-v:active .sr18-fph { filter: brightness(.93); }
  .carte .sr18-fph { position: relative; display: block; width: 52px; height: 52px; transition: transform 120ms var(--sr-e); }
  .carte .sr18-mini { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 11px; object-fit: cover; background: var(--n-carte-2); box-shadow: inset 0 0 0 1px var(--n-trait); box-sizing: border-box; font: 600 15px/1 var(--n-police); color: var(--n-encre-2); }
  .carte .sr30-v .sr18-mini { width: 52px; height: 52px; border-radius: 14px; }
  .carte .sr30-v:is([data-k="attente"], [data-k="prochaine"]) .sr18-mini { opacity: .82; }
  .carte .sr30-v.is-hero .sr18-fph::after { content: ''; position: absolute; inset: -4px; border-radius: 18px; box-shadow: 0 0 0 2px var(--sr-t); pointer-events: none; }
  .carte .sr30-v > b { margin-top: 4px; font: 600 12px/16px var(--n-police); color: var(--n-encre); font-variant-numeric: tabular-nums; white-space: nowrap; }
  .carte .sr30-v > small { font: 500 11px/14px var(--n-police); color: var(--n-encre-2); text-align: center; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .carte .sr30-v.is-hero > small, .carte .sr30-v[data-k="arret"] > small { color: var(--n-encre); font-weight: 600; }
  .carte .sr30-b { position: absolute; right: -5px; bottom: -5px; width: 20px; height: 20px; border-radius: 10px; display: grid; place-items: center; box-sizing: border-box; background: var(--n-carte); color: var(--n-encre-2); box-shadow: 0 0 0 2px var(--n-carte), inset 0 0 0 1.5px var(--n-trait); font: 700 12px/1 var(--n-police); font-style: normal; }
  .carte .sr30-b svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 2.6; stroke-linecap: round; stroke-linejoin: round; }
  .carte .sr30-b[data-b="ok"] { background: var(--sr-t); color: var(--sr-sur); box-shadow: 0 0 0 2px var(--n-carte); }
  .carte .sr30-b[data-b="ok"].sr18-neuf { animation: sr18-saut 360ms var(--sr-e) both; }
  .carte .sr30-b:is([data-b="prevue"], [data-b="verif"]) { color: var(--sr-tx); box-shadow: 0 0 0 2px var(--n-carte), inset 0 0 0 1.5px var(--sr-t); }
  .carte .sr30-b:is([data-b="prevue"], [data-b="verif"]) svg { width: 14px; height: 14px; stroke-width: 2.2; }
  .carte .sr30-b[data-b="pause"] { color: var(--n-encre); }
  .carte .sr30-b[data-b="arret"] { background: var(--n-encre); color: var(--n-carte); box-shadow: 0 0 0 2px var(--n-carte); }
  .carte .sr30-b:is([data-b="attente"], [data-b="cours"]) { right: -2px; bottom: -2px; width: 10px; height: 10px; background: color-mix(in srgb, var(--n-encre-2) 70%, var(--n-carte)); box-shadow: 0 0 0 2.5px var(--n-carte); }
  .carte .sr30-b[data-b="cours"] { background: var(--sr-t); animation: sr18-pouls 1.8s ease-in-out infinite; }
  /* le détail : une rangée de bas de carte ; ouvert, ses rangées REMPLACENT la file (jamais les deux) */
  .carte .sr30-det { margin: -4px -20px 0; min-width: 0; border-top: 1px solid var(--n-filet, var(--n-trait)); }
  .carte .sr30-s { list-style: none; display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 20px; cursor: pointer; font: 500 14px/20px var(--n-police); color: var(--n-encre-2); -webkit-tap-highlight-color: transparent; }
  .carte .sr30-s::-webkit-details-marker { display: none; }
  .carte .sr30-s::marker { content: ''; }
  .carte .sr30-s svg { flex: none; width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .carte .sr30-s .sr30-chev { margin-left: auto; transition: transform 200ms var(--sr-e); }
  @media (hover: hover) { .carte .sr30-s:hover { color: var(--n-encre); } }
  .carte .sr30-s:focus-visible { outline: 2px solid var(--sr-t); outline-offset: -2px; border-radius: 0 0 20px 20px; }
  .carte .sr30-plus-f, .carte .sr30-det[open] .sr30-plus-o { display: none; }
  .carte .sr30-det[open] .sr30-plus-f { display: inline; }
  .carte .sr30-det[open] .sr30-chev { transform: rotate(180deg); }
  .carte .sr30-rangs { display: grid; padding: 0 20px 8px; animation: sr18-fondu 200ms ease-out both; }
  .carte .sr18-f { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 10px 0; border-top: 1px solid var(--n-filet, var(--n-trait)); }
  .carte .sr30-rangs .sr30-r:first-child { border-top: 0; }
  .carte .sr18-ft { display: grid; gap: 2px; min-width: 0; }
  .carte .sr18-ft > b { font: 600 14px/20px var(--n-police); color: var(--n-encre); overflow-wrap: anywhere; }
  .carte .sr18-ft > small { font: 400 13px/18px var(--n-police); color: var(--n-encre-2); }
  .carte .sr18-fl { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; }
  .carte .sr18-ok { font: 600 13px/18px var(--n-police); color: var(--sr-tx); }
  .carte .sr30-r .sr18-ok:is([data-k="verif"], [data-k="cours"]) { color: var(--n-encre); }
  .carte .sr30-r .sr18-ok:is([data-k="attente"], [data-k="prochaine"], [data-k="prevue"], [data-k="arret"], [data-k="pause"]) { color: var(--n-encre-2); }
  .carte .sr18-px { font: 500 13px/18px var(--n-police); color: var(--n-encre-2); font-variant-numeric: tabular-nums; }
  .carte .sr18-px b { color: var(--n-encre); font-weight: 600; }
  .carte .sr18-fg { display: flex; gap: 8px; }
  .carte .rq9-suivi.sr18 .sr18-voir { color: var(--n-encre-2); border-radius: 12px; }
  .carte .rq9-suivi.sr18 .sr18-voir svg { width: 20px; height: 20px; }
  @media (hover: hover) { .carte .rq9-suivi.sr18 .sr18-voir:hover { background: var(--n-carte-2); color: var(--n-encre); } }
  .carte .rq9-suivi.sr18 .sr18-voir:active { filter: brightness(.93); }
  @media (max-width: 520px) {
    .carte .sr18-carte { padding: 16px 16px 4px; gap: 14px; }
    .carte .sr30-hero, .carte .sr30-sans { grid-template-columns: 60px minmax(0, 1fr); column-gap: 14px; align-items: start; }
    .carte .sr30-ph { width: 60px; height: 60px; }
    .carte .sr30-l1 { flex-wrap: wrap; row-gap: 4px; }
    .carte .sr30-nom { flex: 1 1 100%; }
    .carte .sr30-act { grid-column: 1 / -1; margin-top: 10px; }
    .carte .sr30-act .vu-btn { flex: 1 1 0; min-width: 0; }
    .carte .sr30-det { margin: -2px -16px 0; }
    .carte .sr30-s { padding: 0 16px; }
    .carte .sr30-rangs { padding: 0 16px 8px; }
    .carte .sr30-file { margin: 0 -16px; padding: 6px 16px 2px; scroll-padding: 0 16px; }
    .carte[data-grand] .vx6 .geste6.sr18 { margin: 12px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .carte .rq9-suivi.sr18 *, .carte .rq9-suivi.sr18 *::before, .carte .rq9-suivi.sr18 *::after { animation: none !important; transition: none !important; }
    .carte .rq9-suivi.sr18 .sr18-neuf, .carte .rq9-suivi.sr18 .sr18-neuf .sr18-pt, .carte .rq9-suivi.sr18 .sr18-neuf .sr30-sceau { animation: sr18-fondu 200ms ease-out both !important; }
    .carte .sr18-seg i[data-k="cours"]::after, .carte .sr18-frise li[data-etat="cours"]:not(:first-child)::after { transform: scaleX(.5); opacity: 1; }
    .carte .sr30-tourne { animation: pz8-tourne 2.4s linear infinite !important; }
  }
`,
/* <c9-101> */ `/* (26 déc., 5.806 — maquette VALIDÉE par Julien, docs/design/maquette-2026-12-26) LE GRAND PANNEAU À L'ORDINATEUR : filets fins, onglets soulignés,
   tableaux sans cadre, un seul bouton blanc. Une couche : ses « !important » passent avant tout le reste. Le téléphone ne change pas ;
   Annonces et Republication, déjà validées, gardent leur dessin. */
@layer vrm-ordi { @media (min-width: 761px) {
  /* (26 déc., Julien : « le tour des boutons en bleu quand on appuie dessus ») la couleur de la petite barre : le TOUR d'un bouton pendant qu'on
     l'appuie, l'onglet et le choix où l'on est. Au repos : neutre. Un geste sans retour (supprimer, arrêter) garde sa couleur. */
  .vx6 :is(button, .vu-btn, summary, label.vc9-bt, a.vu-btn):not(:disabled, .vu-arret, [data-danger], .sw7):active { outline: 2px solid var(--vif) !important; outline-offset: -2px !important; }
  .vx6 :is(button, .vu-btn, summary, a, input, select, textarea):focus-visible { outline: 2px solid var(--vif) !important; outline-offset: -2px !important; }
  .vx6 .nav6[aria-current="page"] { box-shadow: inset 2px 0 0 0 var(--vif) !important; } .vx6 .nav6[aria-current="page"] .ico6 { color: var(--vif) !important; }
  .vx6 :is(.vu-seg, .seg6, .rqv-s, .rq9-grp) > button:is([aria-pressed="true"], [aria-selected="true"], [data-actif]) { box-shadow: inset 0 0 0 1px var(--vif) !important; color: var(--vif) !important; }
  .vx6.vx6.vx6.vx6.vx6 :is(.fo9 :is(textarea, select).fo9-c, .rt9 textarea) { border: 1px solid var(--ro-f2) !important; border-radius: 6px !important; background-color: var(--ro-1) !important; } .vx6.vx6.vx6.vx6.vx6 .fo9 :is(textarea, select).fo9-c:focus { border-color: var(--vif) !important; }
  .vx6.vx6:not([data-tel10], [data-page="annonces"]) :is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg) button:is([aria-pressed="true"], [aria-selected="true"]) { border-bottom-color: var(--vif) !important; color: var(--vif) !important; box-shadow: none !important; }
  .vx6 [data-automatisations] { margin-top: 12px; }}}`,
/* <c9-102> */ `@layer vrm-ordi {@media (min-width: 761px) {
  .vx6 { --ro-t: var(--n-encre); --ro-t2: var(--n-encre-2); --ro-t3: var(--n-encre-2); --ro-f: color-mix(in srgb, var(--n-encre) 9%, transparent); --ro-f2: color-mix(in srgb, var(--n-encre) 17%, transparent); --ro-1: color-mix(in srgb, var(--n-encre) 4%, transparent); --ro-2: color-mix(in srgb, var(--n-encre) 7%, transparent); --ro-3: color-mix(in srgb, var(--n-encre) 11%, transparent); }
  .vx6:not([data-tel10]) .nav6 { border-radius: 11px !important; min-height: 44px !important; height: 44px !important; margin: 0 !important; border-block: 4px solid transparent !important; background-clip: padding-box !important; font: 500 13.5px/20px var(--n-police) !important; color: var(--ro-t2) !important; background-color: transparent !important; background-image: none !important; }
  /* (26 déc.) Annonces : recherche, Statut, Colonnes et vue en contour fin ; le tableau dans le même cadre que l'Accueil (rayon 10). */
  .vx6[data-page="annonces"]:not([data-tel10]) :is(.cherche5, details.cols5 > summary, .barre6 details > summary) { min-height: 40px !important; border: 1px solid var(--ro-f2) !important; border-radius: 8px !important; background: transparent !important; box-shadow: none !important; font: 500 13.5px/20px var(--n-police) !important; }
  .vx6[data-page="annonces"]:not([data-tel10]) .cherche5:focus { border-color: var(--vif) !important; } .vx6[data-page="annonces"]:not([data-tel10]) :is(details.cols5, .barre6 details) > summary:hover { background: var(--ro-2) !important; }
  .vx6[data-page="annonces"]:not([data-tel10]) .vue5 { gap: 0 !important; padding: 0 !important; border: 1px solid var(--ro-f2) !important; border-radius: 8px !important; background: transparent !important; box-shadow: none !important; overflow: hidden; } .vx6[data-page="annonces"]:not([data-tel10]) .vue5 > button { height: 38px !important; min-height: 38px !important; border: 0 !important; border-radius: 0 !important; background: transparent !important; } .vx6[data-page="annonces"]:not([data-tel10]) .vue5 > button + button { border-left: 1px solid var(--ro-f2) !important; } .vx6[data-page="annonces"]:not([data-tel10]) .vue5 > button[aria-pressed="true"] { background: var(--ro-2) !important; box-shadow: none !important; color: var(--vif) !important; }
  .vx6[data-page="annonces"]:not([data-tel10]) .table6 { background: transparent !important; border: 1px solid var(--ro-f) !important; border-radius: 10px !important; box-shadow: none !important; } .vx6[data-page="annonces"]:not([data-tel10]) .table6 :is(.tr6, .rangs, li) { background-color: transparent !important; box-shadow: none !important; } .vx6[data-page="annonces"]:not([data-tel10]) .table6 :is(.th6r, .rangs > li:not(:last-child)) { border-bottom: 1px solid var(--ro-f) !important; border-radius: 0 !important; } .vx6[data-page="annonces"]:not([data-tel10]) .table6 .rangs > li:hover { background-color: var(--ro-1) !important; }
  .vx6[data-page="annonces"]:not([data-tel10]) .grille5 li { border-radius: 10px !important; background: transparent !important; border-color: var(--ro-f) !important; }
  .vx6[data-page="annonces"]:not([data-tel10]) .th6r .cels6 > [data-ann-tri="date"] { justify-content: flex-start !important; }
  .vx6[data-page="ventes"]:not([data-tel10]) .table6[data-ventes] { margin-inline: 16px !important; border: 1px solid var(--ro-f) !important; border-radius: 10px !important; } .vx6[data-page="ventes"]:not([data-tel10]) .table6[data-ventes] .rangs > li:last-child { border-bottom: 0 !important; }
  .vx6[data-page="ventes"]:not([data-tel10]) .table6[data-ventes][data-sans-limite] .tr6.tr6 { --g6: 76px 96px 160px 200px 124px !important; }
  /* (26 déc.) À la souris, les lignes de la colonne se resserrent (44 px au doigt) ; le reste de son dessin est au-dessus, hors de la couche. */
  /* (27 déc., banc extension-sobre S2b) Un écran large touché AU DOIGT (tablette, ordinateur tactile) : chaque commande revient à 44 px. */
  @media (min-width: 761px) and (pointer: coarse) { .vx6.vx6:not([data-tel10]) :is(button, summary, select, a[href], input:not([type=hidden]):not([type=checkbox]):not([type=radio])) { min-height: 44px !important; } }
  @media (min-width: 761px) and (pointer: fine) { .vx6.vx6:not([data-tel10]) .nav6 { min-height: 32px !important; height: 32px !important; border-block-width: 1px !important; border-radius: 8px !important; } .vx6 .side6 { gap: 0 !important; } .vx6 .side6 { padding-block: 10px !important; } .vx6 .side6 .marque6 { padding: 0 10px 4px !important; } .vx6 .side6 .grp6 { padding: 12px 12px 2px !important; }
    .vx6 .side6[data-suite] { -webkit-mask-image: linear-gradient(to bottom, #000 calc(100% - 56px), transparent); mask-image: linear-gradient(to bottom, #000 calc(100% - 56px), transparent); } .carte .vx6 .side6 .bas6 { flex: none; margin-top: 0 !important; padding-top: 0 !important; border-top: 0 !important; } }
  .vx6:not([data-tel10]) .nav6:hover { background-color: var(--ro-1) !important; color: var(--ro-t) !important; }
  .vx6:not([data-tel10]) .nav6[aria-current="page"] { background-color: var(--ro-3) !important; color: var(--ro-t) !important; }
  .vx6:not([data-tel10]) .tete6 { border-bottom: 1px solid var(--ro-f) !important; }
  .vx6:not([data-tel10]) .tete6 h1 { font: 600 17px/24px var(--n-police) !important; letter-spacing: -.01em !important; }
  /* (29 déc., revue #2) l'ordinateur : l'âge en gris, puis UN rond ⟳ (la boîte de 234 px s'en va). */
  @media (min-width: 761px) { .vx6:not([data-tel10]) .tete6 .maj6 { border: 0 !important; background: transparent !important; color: var(--n-encre-2); font: 400 13px/18px var(--n-police) !important; padding: 0 0 0 6px; gap: 10px; }
    .vx6:not([data-tel10]) .tete6 .maj6:hover { background: transparent !important; color: var(--n-encre); }
    .vx6:not([data-tel10]) .tete6 .maj6 svg { width: 16px; height: 16px; box-sizing: content-box; padding: 11px; border: 1px solid var(--ro-f2, var(--n-trait)); border-radius: 50%; background: var(--n-carte); color: var(--n-encre); }
    .vx6:not([data-tel10]) .tete6 .maj6:hover svg { background: var(--ro-2, var(--n-carte-2)); } }
  .vx6:not([data-tel10]) .champ6.ot6 { background: transparent !important; border-bottom: 1px solid var(--ro-f) !important; }
  /* (28 déc.) Cloud est un onglet d'Annonces : même marge, sinon la rangée d'onglets glissait de 8 px au toucher. */
  .vx6:not([data-tel10], [data-page="annonces"], [data-page="cloud"]) .corps6 { padding-inline: 8px !important; }
  :host([data-taches]) .vx6:not([data-tel10]) .corps6 { padding-bottom: 132px !important; }   /* 26 déc. : « Tâches » (vrm-taches.js) est posé en bas à droite */

  .vx6:not([data-tel10], [data-page="annonces"]) .vu-btn:not(.vu-plein) { border: 1px solid var(--ro-f2) !important; border-radius: 8px !important; background: transparent !important; box-shadow: none !important; color: var(--ro-t) !important; font: 500 13.5px/20px var(--n-police) !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .vu-btn:not(.vu-plein):hover { background: var(--ro-2) !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .vu-btn.vu-plein { border-radius: 8px !important; font: 600 13.5px/20px var(--n-police) !important; }
  .vx6:not([data-tel10]) .champ6.ot6 .vu-btn { border: 0 !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) :is(.cherche5, .prix6, details.cols5 > summary) { border: 1px solid var(--ro-f2) !important; border-radius: 8px !important; background-color: transparent !important; box-shadow: none !important; }

  /* Les onglets d'une page : des mots soulignés, sur un filet. */
  .vx6:not([data-tel10], [data-page="annonces"]) :is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg) { background: transparent !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; padding: 0 !important; gap: 20px !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .panneau > .ven6-seg.ven6-seg { margin: 0 0 14px !important; padding: 0 16px !important; border-bottom: 1px solid var(--ro-f) !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .gauche5 > .tc6-seg.tc6-seg { padding: 0 16px !important; border-bottom: 1px solid var(--ro-f) !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) :is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg) button { flex: 0 0 auto !important; width: auto !important; min-width: 0 !important; padding: 0 !important; background: transparent !important; border: 0 !important; border-bottom: 2px solid transparent !important; border-radius: 0 !important; box-shadow: none !important; color: var(--ro-t2) !important; font: 500 13.5px/20px var(--n-police) !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) :is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg) button::before, .vx6:not([data-tel10], [data-page="annonces"]) :is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg) button::after { content: none !important; display: none !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) :is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg) button:is([aria-pressed="true"], [aria-selected="true"]) { color: var(--ro-t) !important; border-bottom-color: var(--ro-t) !important; }

  /* Ventes : une seule barre — recherche, statut, et le bouton blanc à droite. */
  .vx6[data-page="ventes"]:not([data-tel10]) .barre5.barre6 { display: flex !important; flex-wrap: wrap !important; align-items: center !important; gap: 8px !important; padding: 0 16px 14px !important; }
  .vx6[data-page="ventes"]:not([data-tel10]) .barre5.barre6 > .impn6 { order: 9 !important; flex: 0 0 auto !important; width: auto !important; margin: 0 0 0 auto !important; padding: 0 16px !important; }
  .vx6[data-page="ventes"]:not([data-tel10]) .barre5.barre6 > .cherche5 { flex: 0 1 360px !important; width: 360px !important; margin: 0 !important; }

  .vx6:not([data-tel10]) .imp6 { border: 1px solid var(--ro-f2) !important; border-radius: 8px !important; background: transparent !important; padding: 0 8px !important; gap: 5px !important; min-width: 0 !important; font: 500 12.5px/18px var(--n-police) !important; }
  .vx6:not([data-tel10]) .imp6:hover { background: var(--ro-2) !important; }

  /* Tableaux et cartes : un filet, aucun aplat. */
  .vx6:not([data-tel10], [data-page="annonces"]) .table6 { background: transparent !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .table6 :is(.tr6, .rangs, li) { background-color: transparent !important; box-shadow: none !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .table6 :is(.th6r, .rangs > li) { border-bottom: 1px solid var(--ro-f) !important; border-radius: 0 !important; }
  /* un seul trait entre deux lignes : celui du bas (le trait du haut d'avant restait, deux traits collés) */
  .vx6:not([data-tel10]) .table6 .rangs > li + li { border-top: 0 !important; } .vx6:not([data-tel10]) .msg8 .gauche5 .rangs > li + li > .rang::before { content: none !important; display: none !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .table6 .rangs > li:hover { background-color: var(--ro-1) !important; }
  .vx6:not([data-tel10]) .geste6:not(.rq9) { background: transparent !important; border: 1px solid var(--ro-f) !important; border-radius: 12px !important; box-shadow: none !important; }
  .vx6:not([data-tel10]) .tu6 { background: transparent !important; border: 1px solid var(--ro-f) !important; box-shadow: none !important; }
  .vx6:not([data-tel10]) .tu6:hover { background: var(--ro-1) !important; }

  .vx6:not([data-tel10]) :is(.case5, .tout5, .cols5-l label) input[type="checkbox"]:not(:checked) { border-color: color-mix(in srgb, var(--n-encre) 38%, transparent) !important; }
  .vx6[data-page="favoris"]:not([data-tel10]) .fav6-table .tr6 { --g6: 150px minmax(170px, 240px) 120px 180px !important; }
  .vx6[data-page="ventes"]:not([data-tel10]) .table6[data-ventes] .tr6 { --g6: 72px 88px 132px 120px 184px 116px !important; }

  .vx6:not([data-tel10]) .tuiles6 .tu6 { border-radius: 12px !important; padding: 14px 16px !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) :is(.ven6-seg, .fav6-barre > .seg6, .tc6-seg, .ac9-seg) { display: flex !important; justify-content: flex-start !important; width: auto !important; flex: 0 1 auto !important; }
  .vx6:not([data-tel10], [data-page="annonces"]) .fav6-barre > .cherche5 { margin-left: auto !important; }
  .vx6:not([data-tel10]) .ac9-seg button b { margin-left: 6px !important; }
  .vx6:not([data-tel10]) .ac9-p > .ac9-seg.ac9-seg { margin: -12px -8px 4px !important; padding: 0 8px !important; border-bottom: 1px solid var(--ro-f) !important; }
  .vx6:not([data-tel10]) .ac9-g { background: transparent !important; border: 1px solid var(--ro-f) !important; margin: 0 !important; }

  /* Messages : la conversation choisie, des rangées à filet. */
  .vx6:not([data-tel10]) .msg8 .gauche5 { border-right: 1px solid var(--ro-f) !important; }
  .vx6:not([data-tel10]) .msg8 .gauche5 .rangs > li { margin: 0 !important; border-bottom: 1px solid var(--ro-f) !important; border-radius: 0 !important; }

  /* Paramètres : des groupes à filet. */

  /* Une page de réglage : une colonne lisible, son titre, ses réglages à côté de leur nom. */
  .vx6:not([data-tel10]) [data-par-sous] { max-width: 760px !important; }
  .vx6:not([data-tel10]) [data-par-sous] > .au6-haut, .vx6:not([data-tel10]) .au6-haut { padding: 0 !important; }
  .vx6:not([data-tel10]) .par6-retour { padding-inline: 0 !important; border: 0 !important; background: transparent !important; color: var(--ro-t2) !important; font: 500 13px/20px var(--n-police) !important; }
  .vx6:not([data-tel10]) .par6-retour:hover { color: var(--ro-t) !important; }
  .vx6:not([data-tel10]) :is([data-par-sous], [data-auto-groupe-page]) textarea, .vx6:not([data-tel10]) :is([data-par-sous], [data-auto-groupe-page]) :is(input[type="text"], input[type="number"], input[type="search"], input:not([type]), select) { border: 1px solid var(--ro-f2) !important; border-radius: 8px !important; background-color: transparent !important; box-shadow: none !important; color: var(--ro-t) !important; }

  /* Une automatisation : la liste à gauche, à filet ; la choisie en clair ; le réglage à droite. */
  .vx6:not([data-tel10]) [data-auto-groupe-page] .gauche5 { border-right: 1px solid var(--ro-f) !important; }
  .vx6:not([data-tel10]) [data-auto-groupe-page] .au6-t { border-bottom: 1px solid var(--ro-f) !important; }
  .vx6:not([data-tel10]) [data-auto-groupe-page] .au6-d :is(.sec6, .detail, details) { background: transparent !important; box-shadow: none !important; }
  .vx6:not([data-tel10]) .au6-haut { padding-inline: 8px !important; }
  .vx6:not([data-tel10]) [data-par-sous] .au6-haut { padding-inline: 0 !important; }
  .vx6:not([data-tel10]) [data-auto-groupe-page] { margin: 0 8px 14px !important; border: 1px solid var(--ro-f) !important; border-radius: 14px !important; overflow: hidden !important; }
  .vx6:not([data-tel10]) .tu17-f [data-auto-groupe-page] { margin: 0 !important; border: 0 !important; border-radius: 0 !important; overflow: visible !important; }   /* la feuille des automatisations : pas de cadre dans le cadre */
  .vx6:not([data-tel10]) [data-auto-groupe-page] .volet5 .champ6 > :is(textarea, select), .vx6:not([data-tel10]) [data-par-sous] .champ6 > textarea { max-width: none !important; width: 100% !important; }
  .vx6:not([data-tel10]) [data-par-sous] .champ6 .cd6-l, .vx6:not([data-tel10]) [data-par-sous] .champ6 > div:has(input[type="range"]) { max-width: none !important; }
}
  /* La surbrillance « Nouveau » lumineuse, la même que l'app (Julien, 24 et 26 déc.) ; le compteur d'onglet en rouge, comme l'app. */
  .vx6 { --nv9: #6ED6D6; }
  :host([data-theme="clair"]) .vx6 { --nv9: #0D6A6B; }
  @media (prefers-color-scheme: light) { :host([data-theme="auto"]) .vx6 { --nv9: #0D6A6B; } }
  .vx6.vx6.vx6.vx6 li[data-nouveau], .vx6.vx6.vx6.vx6 .offre6[data-nouveau] { background: linear-gradient(color-mix(in srgb, var(--nv9) 12%, transparent), color-mix(in srgb, var(--nv9) 12%, transparent)) !important; box-shadow: inset 3px 0 0 var(--nv9), inset 16px 0 18px -14px color-mix(in srgb, var(--nv9) 55%, transparent) !important; }
  .vx6.vx6.vx6.vx6 li[data-nouveau] > :first-child { background: transparent !important; box-shadow: none !important; }
  .vx6.vx6 .cc11[data-nouveau], .vx6.vx6 .cc11-u[data-nouveau] { box-shadow: inset 0 0 0 1.5px var(--nv9), 0 0 16px -4px color-mix(in srgb, var(--nv9) 60%, transparent) !important; }
  .vx6 .nv8 { background: var(--nv9) !important; color: var(--n-fond) !important; border-radius: 999px !important; box-shadow: 0 0 10px 1px color-mix(in srgb, var(--nv9) 55%, transparent) !important; }
  .vx6 .nv8::before { content: none !important; }
  .vx6 .nv8n { background: #FF3B30 !important; color: #FFFFFF !important; }}`,
/* <c9-103> */ `@layer vrm-ordi {
  .carte[data-grand] .cpt7-r > .cpt9-v { display: grid !important; place-items: center !important; }}`,
/* <c9-104> */ `@layer vrm-ordi {
  .vx6 [data-par-sous] .grp5 > .rg5 { width: calc(100% + 32px) !important; box-sizing: border-box !important; margin: 0 -16px !important; padding: 12px 16px !important; min-height: 48px !important; border: 0 !important; border-top: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent) !important; border-radius: 0 !important; background: transparent !important; }}`,
/* <c9-105> */ `@layer vrm-ordi {
  /* Une automatisation : chaque bloc de réglages dans son cadre. */
  .vx6 [data-auto-groupe-page] .au6-d .sec6 { margin: 14px 16px !important; padding: 0 16px !important; border: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent) !important; border-radius: 14px !important; background: transparent !important; box-shadow: none !important; }
  .vx6 [data-auto-groupe-page] .au6-d .sec6 > h3 { margin: 0 !important; padding: 14px 0 6px !important; font: 600 15px/22px var(--n-police) !important; color: var(--n-encre) !important; }
  .vx6 [data-auto-groupe-page] .au6-d .sec6 > :is(.rg6, .champ6) { margin: 0 !important; padding: 12px 0 !important; border: 0 !important; border-top: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent) !important; }
  .vx6 [data-auto-groupe-page] .au6-d .sec6 > h3 + :is(.rg6, .champ6) { border-top: 0 !important; }
  .vx6 [data-auto-groupe-page] .au6-d :is(.mess7, .pq7, .pq6) { margin: 0 16px 14px !important; padding: 0 16px !important; border: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent) !important; border-radius: 14px !important; background: transparent !important; }
  .vx6 [data-auto-groupe-page] .au6-d .sec6 :is(.mess7, .pq7, .pq6) { margin: 0 !important; padding: 0 !important; border: 0 !important; }
  .vx6 [data-auto-groupe-page] .au6-d [data-bm-detail] > :is(.champ6, .rg6) { margin: 14px 16px !important; padding: 14px 16px !important; border: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent) !important; border-radius: 14px !important; }
  .vx6 [data-auto-groupe-page] .au6-d :is([data-rp-detail], [data-rr-detail]) { padding: 0 !important; }
  .vx6 [data-auto-groupe-page] .au6-d :is([data-rp-detail], [data-rr-detail], [data-bm-detail]) > .note5 { margin: 14px 16px !important; padding: 14px 16px !important; border: 1px solid color-mix(in srgb, var(--n-encre) 9%, transparent) !important; border-radius: 14px !important; }}`,
/* <c9-106> */ `@layer vrm-ordi {
  .vx6 .aa9 :is(.ac9-st, .ac9-h, h4, h3) { padding-left: 0 !important; margin-left: 0 !important; }}`,
/* <c9-107> */ `
  /* (1er janv. 2027) Les sous-pages ont la MÊME tête que les pages (titre et compte, puis « Mis à jour ») : l'ancienne tête à une ligne
     laissait la pastille du compte et celle du jour écraser le titre. 16 px : le plus long des titres tient en entier à 390. */
  @media (max-width: 760px) { .carte[data-grand] .vx6[data-sous9] .tete6.tete6 > h1 { font-size: 16px !important; letter-spacing: -.01em; } }`,
/* <c9-108> */ `
  /* (1er janv. 2027) la carte « Avec … » de l'Accueil est aussi large que les autres. */
  .carte .mz > button[data-offres-vitrine].vt6-l { width: 100%; max-width: none; margin: 0; }`,
/* <c9-109> */ `
  @layer vrm-ordi { @media (min-width: 761px) {
    .vx6:not([data-tel10]) .fav6-table .ph6 { display: block !important; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 400 13.5px/20px var(--n-police) !important; color: var(--ro-t2) !important; }
    .vx6:not([data-tel10]) .fav6-table .ph6 > :is(b, span) { color: var(--ro-t); }
    .vx6:not([data-tel10]) .fav6-table .ph6 > b { font-weight: 600; }
    .vx6:not([data-tel10]) .fav6-table .ti6, .vx6:not([data-tel10]) .fav6-table .cel6[data-col="acheteur"] { display: none !important; }
    .vx6:not([data-tel10]) .fav6-table .art6 { min-width: 0 !important; }
    .vx6:not([data-tel10]) .fav6-table .art6 .ti { display: flex !important; align-items: center !important; gap: 8px !important; min-width: 0 !important; }
    .vx6:not([data-tel10]) .fav6-table .art6 .vig { width: 40px !important; height: 40px !important; flex: none !important; border-radius: 7px !important; }
    .vx6[data-page="favoris"]:not([data-tel10]) .table6.fav6-table { border: 1px solid var(--ro-f) !important; border-radius: 12px !important; overflow: visible !important; margin-inline: 8px !important; }
    .vx6[data-page="favoris"]:not([data-tel10]) .table6.fav6-table .rangs > li:last-child { border-bottom: 0 !important; }
    .vx6[data-page="favoris"]:not([data-tel10]) .fav6-table :is(.th6r, .rangs > li > .tr6) { --g6: 128px 168px 104px !important; grid-template-columns: 44px minmax(0, 1fr) max-content 44px !important; gap: 0 8px !important; min-height: 60px !important; }
    .vx6[data-page="favoris"]:not([data-tel10]) .fav6-table .th6r { min-height: 42px !important; }
    .vx6[data-page="favoris"]:not([data-tel10]) .fav6-table .cels6 { grid-template-columns: var(--g6) !important; gap: 0 28px !important; }
    .vx6:not([data-tel10]) .fav6-table .cels6 > :is([data-col="prix"], [data-fav6-tri="prix"]) { order: 1; }
    .vx6:not([data-tel10]) .fav6-table .cels6 > :is([data-col="etat"], [data-fav6-tri="etat"]) { order: 2; }
    .vx6:not([data-tel10]) .fav6-table .cels6 > :is([data-col="date"], [data-fav6-tri="date"]) { order: 3; color: var(--ro-t2) !important; }
    .vx6:not([data-tel10]) .fav6-table .ttl6 { display: flex !important; gap: 18px; min-width: 0; }
    .vx6:not([data-tel10]) .fav6-table .act6 { display: flex !important; align-items: center !important; justify-content: flex-end !important; gap: 4px !important; padding-right: 8px !important; }
    .vx6:not([data-tel10]) .fav6-table .act6 .ok6 { display: none !important; }
    .vx6:not([data-tel10]) .mn6 { display: block !important; position: relative; }
    .vx6:not([data-tel10]) .mn6 > summary { width: 32px; height: 32px; display: grid; place-items: center; border-radius: 7px; color: var(--ro-t2); cursor: pointer; list-style: none; position: relative; }
    .vx6:not([data-tel10]) .mn6 > summary::after { content: ""; position: absolute; inset: -6px; }}}`,
/* <c9-110> */ `@layer vrm-ordi {@media (min-width: 761px) {
    .vx6:not([data-tel10]) .mn6 > summary:hover, .vx6:not([data-tel10]) .mn6[open] > summary { background: var(--ro-3); color: var(--ro-t); }
    .vx6:not([data-tel10]) .mn6-l { position: absolute; right: 0; top: 38px; z-index: 12; min-width: 180px; padding: 4px; display: grid; border: 1px solid var(--ro-f2); border-radius: 10px; background: var(--n-carte-2, var(--n-carte)); box-shadow: 0 16px 48px rgb(0 0 0 / .4); }
    .vx6:not([data-tel10]) .mn6-l > :is(a, button) { display: flex !important; align-items: center !important; justify-content: flex-start !important; width: 100% !important; min-height: 44px !important; margin: 0 !important; padding: 0 12px !important; border: 0 !important; border-radius: 7px !important; background: transparent !important; color: var(--ro-t) !important; font: 400 13.5px/20px var(--n-police) !important; text-decoration: none !important; }
    .vx6:not([data-tel10]) .mn6-l > :is(a, button):hover { background: var(--ro-3) !important; }
    .vx6:not([data-tel10]) .fav6-barre .per6 { display: inline-flex !important; align-items: center; gap: 6px; min-height: 44px; box-sizing: border-box; padding: 0 6px 0 12px; border: 1px solid var(--ro-f2); border-radius: 8px; font: 400 13px/18px var(--n-police); color: var(--ro-t2); white-space: nowrap; }
    .vx6:not([data-tel10]) .per6 select { min-height: 40px; margin: 0 !important; padding: 0 4px !important; border: 0 !important; border-radius: 6px !important; background: transparent !important; box-shadow: none !important; color: var(--ro-t); font: 500 13px/18px var(--n-police); }
    .vx6:not([data-tel10]) :is(.per6, .mo6) select option { background: var(--n-carte); color: var(--n-encre); }
    .vx6:not([data-tel10]) .fav6-bas:not(.ven6-bas) { position: sticky !important; bottom: 16px !important; z-index: 8 !important; width: fit-content !important; max-width: calc(100% - 32px) !important; margin: 16px auto 0 !important; padding: 8px 8px 8px 18px !important; border: 1px solid var(--ro-f2) !important; border-radius: 14px !important; background: var(--n-carte-2, var(--n-carte)) !important; box-shadow: 0 16px 48px rgb(0 0 0 / .45) !important; }
    .vx6:not([data-tel10]) .fav6-bas:not(.ven6-bas) .fav6-bas-t { flex: 0 1 auto !important; margin-right: 10px; }
    .vx6:not([data-tel10]) .fav6-bas:not(.ven6-bas) [data-fav-tout] { order: 3; border-color: transparent !important; }
    .vx6:not([data-tel10]) .fav6-bas .bas-t { display: none !important; } .vx6:not([data-tel10]) .fav6-bas .bas-o { display: inline !important; }
    .vx6[data-page="favoris"]:not([data-tel10]) .fav6-barre > .cherche5 { margin-left: 20px !important; }
    @media (max-width: 1359px) {
      .vx6[data-page="favoris"]:not([data-tel10]) .fav6-table :is(.th6r, .rangs > li > .tr6) { --g6: 112px 148px 92px !important; }
      .vx6[data-page="favoris"]:not([data-tel10]) .fav6-table .cels6 { gap: 0 14px !important; }
      .vx6[data-page="annonces"]:not([data-tel10]) .ann6-bas { gap: 4px !important; }
      .vx6[data-page="annonces"]:not([data-tel10]) .ann6-bas .ann6-b { padding-inline: 10px !important; gap: 6px !important; }
    }
    /* « Continuer avec N ? » : une petite fenêtre au centre. */
    .vx6 .qo6 { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; background: rgb(0 0 0 / .6); }
    .vx6 .qo6-c { width: min(420px, calc(100vw - 48px)); box-sizing: border-box; padding: 20px; border: 1px solid var(--ro-f2); border-radius: 14px; background: var(--n-carte); color: var(--ro-t); }
    .vx6 .qo6-c > b { font: 600 15px/20px var(--n-police); } .vx6 .qo6-c > p { margin: 6px 0 18px; font: 400 13.5px/20px var(--n-police); color: var(--ro-t2); }
    .vx6 .qo6-p { display: flex; justify-content: flex-end; gap: 8px; } .vx6 .qo6-p .vu-btn { width: auto !important; flex: none !important; margin: 0 !important; min-height: 44px; padding: 0 16px; }
    /* Le tiroir. */
    .carte[data-grand] .vx6 .geste6.mo6.mo6 { position: fixed; inset: 12px; overflow: hidden; border-radius: 14px !important; z-index: 40; margin: 0 !important; padding: 0 !important; border: 0 !important; background: rgb(0 0 0 / .5) !important; box-shadow: none !important; }
    .vx6 .mo6-t { position: absolute; top: 0; right: 0; bottom: 0; width: min(580px, 56vw); box-sizing: border-box; display: flex; flex-direction: column; background: var(--n-fond); border-left: 1px solid var(--ro-f2); animation: mo6-entre .22s cubic-bezier(.2, .8, .2, 1); }
    .vx6 .mo6-h { flex: none; display: flex; align-items: center; gap: 10px; height: 60px; padding: 0 12px 0 24px; border-bottom: 1px solid var(--ro-f); } .vx6 .mo6-h h3 { margin: 0 !important; padding: 0 !important; font: 600 15px/20px var(--n-police) !important; color: var(--ro-t) !important; }
    .vx6 .mo6-x { margin-left: auto; width: 44px; height: 44px; border: 0; border-radius: 8px; background: transparent; color: var(--ro-t2); font: 400 22px/1 var(--n-police); cursor: pointer; } .vx6 .mo6-x:hover { background: var(--ro-3); color: var(--ro-t); }
    .vx6 .mo6-b { flex: 1 1 0; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 18px 24px 24px; scrollbar-width: thin; }
    .vx6 .mo6-b h4 { margin: 0; font: 600 13.5px/20px var(--n-police); color: var(--ro-t); } .vx6 .mo6-b hr { height: 0; margin: 18px 0; border: 0; border-top: 1px solid var(--ro-f); }
    .vx6 .mo6-p { margin: 0; font: 400 13.5px/20px var(--n-police); color: var(--ro-t2); }
    .vx6 .mo6-f { flex: none; display: flex; align-items: center; justify-content: flex-end; gap: 8px; padding: 12px 24px; border-top: 1px solid var(--ro-f); } .vx6 .mo6-m { flex: 1 1 auto; min-width: 0; font: 400 13px/18px var(--n-police); color: var(--ro-t2); }
    .vx6 .mo6-f .vu-btn { width: auto !important; flex: none !important; min-width: 104px; min-height: 44px; border-radius: 8px !important; font: 600 13.5px/20px var(--n-police) !important; } .vx6 .mo6-f .vu-btn:not(.vu-plein) { border: 1px solid var(--ro-f2) !important; background: transparent !important; box-shadow: none !important; color: var(--ro-t) !important; } .vx6 .mo6-f .vu-btn:disabled { opacity: .45; }
    .vx6[data-page="annonces"]:has(.mo6) :is(li[data-coche], li:has(input[data-ann-sel]:checked), .carte5:has(input[data-ann-sel]:checked)) { outline: 2px solid var(--ro-t) !important; outline-offset: -2px !important; border-radius: 10px !important; }
    .vx6[data-page="annonces"]:has(.mo6) .ann6-bas { visibility: hidden; }}}`,
/* <c9-111> */ `@layer vrm-ordi {@media (min-width: 761px) {
    @media (prefers-reduced-motion: reduce) { .vx6 .mo6-t { animation: none; } }
  } }
  /* (31 déc.) les rangées qui ouvrent l'écran E-mails de l'app (data-mails-app) */
  .vx6 a.nav6, .carte a.vu-btn[data-mails-app] { text-decoration: none; } .vx6 .nav6 > .app9 { flex: none; margin-left: auto; opacity: .55; } .vx6[data-reduit] .nav6 > .app9 { display: none; }
  .carte a.vu-btn[data-mails-app] { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 44px; }`
  ]);
})();
