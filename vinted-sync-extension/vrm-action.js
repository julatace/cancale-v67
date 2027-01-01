// ════════════════════════════════════════════════════════════════════════════
//  L'ÉCRAN « ACTION EN COURS » SUR VINTED (5.406, 17 nov.)
//
//  Julien : « je veux que quand on fait une action sur vinted l'extension prenne tout
//  le site et qu'on puisse pas faire, vinted autour est flouté ».
//  Pendant que VRM agit VRAIMENT sur vinted.fr (messages aux favoris, republication,
//  baisse de prix — l'état `vrmActionEnCours` que le service worker pose et rafraîchit),
//  un écran plein recouvre la page : Vinted flouté derrière (repli : un voile opaque),
//  les clics et les touches n'atteignent pas Vinted. Il dit ce qui se passe (« Envoi des
//  messages aux favoris · 3 sur 15 »), l'article en cours (photo, étiquette N°), le pas
//  suivant et son compte à rebours ; « Tout arrêter » (arrête TOUT de suite, et le dit) ;
//  « Réduire » (l'action continue, une pastille reste).
//  ⚠️ Ce que cet écran ne fait JAMAIS :
//   · rien ne se tape ni ne se clique à la place de Julien (aucun événement fabriqué) ;
//   · il ne lit rien de la page, sauf la PRÉSENCE d'une vérification ou d'un message de
//     Vinted (captcha, alerte) — et alors il se met de côté et le dit : jamais caché ;
//   · il ne bloque aucune lecture de l'extension (il ne fait que dessiner un état) ;
//   · shadow root FERMÉE : la page ne le lit pas, il n'abîme pas la page ;
//   · il n'apparaît que pendant une action vraie et fraîche (état rafraîchi < 3 min, compte
//     de l'onglet = compte qui agit, vérifié par le service worker) ; à la fin, un ✓ et il
//     s'efface ; « réduire les animations » ⇒ aucun mouvement.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (window.top !== window) return;
  if (document.getElementById('vrm-action')) return;
  const vivant = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  if (!vivant()) return;
  const U = globalThis.VRM_UI;
  if (!U) return;
  const T = U.T, esc = U.esc;
  // 5.642 (12 déc., Julien : « comme Vinted ») : le même écran dessine l'envoi aux j'aime sur vestiairecollective.com ;
  //    son état est rangé à part (`vrmActionVc`, posé par le fond), jamais celui de Vinted.
  const SUR_VC = /(^|\.)vestiairecollective\.com$/i.test(location.hostname);
  const CLE_ACTION = SUR_VC ? 'vrmActionVc' : 'vrmActionEnCours';

  const hote = document.createElement('div');
  hote.id = 'vrm-action';
  // 29 déc. (« aucun bouton ne marche », mesuré sur 5.818.2) : même z-index que le panneau, raccroché APRÈS lui, l'écran plein couvrait
  //    le panneau entier (le logo compris) pendant toute la série. Il passe juste SOUS le panneau (comme vrm-travail, 2147483645).
hote.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483646;display:none;pointer-events:none;';
  const ombre = hote.attachShadow({ mode: 'closed' });
  ombre.innerHTML = `<style>
  .voile { position: fixed; inset: 0; pointer-events: auto; display: grid; place-items: center; padding: 16px;
    /* 5.542 (Julien, 4 déc. : « le flou moche », « le panneau bleu horrible autour ») : un voile NOIR net, aucun flou, aucun bleu */
    background: rgb(0 0 0 / .86); -webkit-backdrop-filter: none; backdrop-filter: none;
    overscroll-behavior: contain; }
  /* 5.407 : l'entrée calme se joue UNE fois par action (classe .anim posée au premier dessin du lot) ;
     chaque pas suivant change le texte et la barre SUR PLACE — jamais un fondu rejoué. */
  .anim .voile { animation: vu-in .22s cubic-bezier(.32,.72,0,1); }
  .anim .boite { animation: vu-boite .2s cubic-bezier(.32,.72,0,1); }
  @media (prefers-reduced-transparency: reduce) { .voile { background: #000000; } }
  .boite { width: min(620px, 100%); max-height: calc(100vh - 32px); overflow: auto; overscroll-behavior: contain; padding: 24px; display: grid; gap: 18px; border-radius: 28px; }
  @keyframes vu-boite { from { opacity: 0; transform: scale(.98); } to { opacity: 1; transform: none; } }
  .h { display: flex; align-items: center; gap: 10px; font: 600 14px/1.3 var(--vu-police); color: var(--vu-sur-2); }
  .h .vu-point { color: var(--vu-sur-2); }
  .corps { display: grid; grid-template-columns: 160px minmax(0, 1fr); gap: 20px; align-items: center; }
  .photo { position: relative; width: 160px; height: 160px; }
  .photo img, .photo .ph { width: 160px; height: 160px; border-radius: 20px; object-fit: cover; display: block; background: var(--vu-socle); box-shadow: 0 10px 24px -12px rgb(0 0 0/.6); }
  .photo .etq { position: absolute; left: -6px; bottom: 10px; filter: drop-shadow(0 2px 4px rgb(0 0 0/.35)); }
  .droite { min-width: 0; display: grid; gap: 8px; }
  .titre { font: 700 26px/1.15 var(--vu-police); letter-spacing: -.025em; color: var(--vu-sur); }
  .compteur { font: 800 44px/1 var(--vu-police); letter-spacing: -.03em; color: var(--vu-sur); font-feature-settings: "tnum" 1; font-variant-numeric: tabular-nums; }
  .droite .vu-barre { height: 8px; margin-top: 4px; }
  .ti { font: 500 14px/1.35 var(--vu-police); color: var(--vu-sur-2); display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
  .suite { font: 500 15px/1.4 var(--vu-police); color: var(--vu-sur-2); font-feature-settings: "tnum" 1; font-variant-numeric: tabular-nums; }
  .suite b { color: var(--vu-sur); font-size: 17px; }
  .suite .garde { display: block; margin-top: 6px; color: var(--vu-sur); font-weight: 600; }
  .suiv { display: grid; gap: 8px; padding-top: 14px; border-top: 1px solid rgb(255 255 255/.16); }
  .suiv-t { font: 600 13px/1.3 var(--vu-police); color: var(--vu-sur-2); }
  .suiv-l { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .mini { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .mini img, .mini .ph { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; flex: none; background: var(--vu-socle); }
  .mini .mt { font: 500 13px/1.3 var(--vu-police); color: var(--vu-sur-2); overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .dit { font: 500 13px/1.4 var(--vu-police); color: var(--vu-sur-2); }
  .gestes { display: grid; grid-template-columns: 1fr auto; gap: 10px; }
  .gestes.seul { grid-template-columns: 1fr; }
  .gestes.trois { grid-template-columns: 1fr auto auto; }   /* 5.564 (revue, défaut 12) : trois boutons sur UNE rangée */
  .gestes .vu-btn { min-height: 56px; border-radius: 16px; }
  .gestes .vu-plein { font-size: 18px; }
  .gestes .vu-sec { padding: 0 22px; font-size: 16px; }
  @media (max-width: 560px) {
    .voile { padding: 0; place-items: stretch; }
    .boite { width: 100%; max-height: none; min-height: 100%; border-radius: 0; border: 0; padding: max(20px, env(safe-area-inset-top)) 20px max(20px, env(safe-area-inset-bottom)); align-content: center; }
    .corps { grid-template-columns: 1fr; justify-items: center; text-align: center; }
    .droite { justify-items: center; width: 100%; }
    .droite .vu-barre { width: 100%; }
    .titre { font-size: 24px; }
    .gestes, .gestes.trois { grid-template-columns: 1fr; }
  }
  .fini { display: grid; justify-items: center; gap: 10px; text-align: center; }
  .coche { width: 56px; height: 56px; border-radius: 999px; display: grid; place-items: center; background: rgb(255 255 255/.16); color: var(--vu-sur); font: 700 28px/1 var(--vu-police); }
  .pastille { position: fixed; left: 16px; bottom: 20px; pointer-events: auto; width: max-content; display: flex; align-items: center; gap: 10px;
    min-height: 52px; padding: 4px 4px 4px 16px; border-radius: 999px; max-width: calc(100vw - 96px); font: 600 14px/1.2 var(--vu-police); }
  .anim .pastille { animation: vu-in .2s ease; }
  .pastille .t { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--vu-sur); }
  .pastille .vu-btn { min-height: 44px; width: auto; padding: 0 16px; font-size: 14px; border-radius: 999px; flex: none; }
  .cote { position: fixed; left: 16px; right: 16px; top: 16px; margin: 0 auto; max-width: 520px; pointer-events: auto; padding: 12px 14px; display: flex; gap: 10px; align-items: center; }
  .cote .t { flex: 1; font: 600 14px/1.35 var(--vu-police); color: var(--vu-sur); }
  .carte-verif { display: grid; gap: 8px; max-width: 440px; padding: 16px; }
  .carte-verif .cv-t { display: flex; gap: 10px; align-items: center; }
  .carte-verif .cv-n { font: 500 14px/1.4 var(--vu-police); color: var(--vu-sur-2); font-variant-numeric: tabular-nums; }
  .carte-verif .vu-btn { margin-top: 4px; }
  @keyframes vu-in { from { opacity: 0; } to { opacity: 1; } }
  .sort { animation: vu-out .5s ease forwards; pointer-events: none !important; }   /* 29 déc. : un voile qui s'efface ne prend plus aucun clic */
  .sort * { pointer-events: none !important; }
  @keyframes vu-out { 0%, 60% { opacity: 1; } 100% { opacity: 0; } }
  /* 5.408 : la chaîne de la paire en cours (coffre › brouillon › supprimée › en ligne). */
  .chaine { list-style: none; margin: 4px 0 0; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 14px; font: 600 14px/1.3 var(--vu-police); color: var(--vu-sur-2); font-feature-settings: "tnum" 1; font-variant-numeric: tabular-nums; }
  .chaine li { display: inline-flex; align-items: center; gap: 6px; }
  .chaine li + li::before { content: '›'; margin-right: 8px; opacity: .5; }
  .chaine .pu { width: 20px; height: 20px; border-radius: 999px; display: inline-grid; place-items: center; font: 800 12px/1 var(--vu-police); box-shadow: inset 0 0 0 2px currentColor; opacity: .55; }
  .chaine [data-etat="faite"] { color: var(--vu-sur); }
  .chaine [data-etat="faite"] .pu { opacity: 1; box-shadow: none; background: var(--vu-sur); color: rgb(8 20 38); }
  .chaine [data-etat="encours"] { color: var(--vu-sur); }
  .chaine [data-etat="encours"] .pu { opacity: 1; animation: vu-pouls 1.4s ease-in-out infinite; }
  @keyframes vu-pouls { 0%, 100% { opacity: 1; } 50% { opacity: .3; } }
  @media (max-width: 560px) { .chaine { justify-content: center; } }
  /* 5.750 (\`publierfrise\`) : le dépôt champ par champ — calme : chaque ligne entre une fois (15 ms d'écart), le champ en cours respire ;
     rayon 12, aucune pilule, ni orange ni rouge (« refusé » = l'encre + « ! », la raison dessous). */
  .depot { margin-top: 10px; padding: 12px 14px; border-radius: 12px; background: rgb(255 255 255 / .06); box-shadow: inset 0 0 0 1px rgb(255 255 255 / .1); text-align: left; }
  .depot .dt { font: 600 13px/1.3 var(--vu-police); color: var(--vu-sur-2); margin-bottom: 8px; }
  .depot .dl { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 14px; font: 600 14px/1.3 var(--vu-police); color: var(--vu-sur-2); }
  .depot .dl li, .depot .dr li, .depot .dv { display: flex; align-items: center; gap: 8px; min-width: 0; animation: vu-entre-d 220ms cubic-bezier(.23, 1, .32, 1) both; animation-delay: calc(var(--i, 0) * 15ms); }
  .depot .pu { flex: none; width: 20px; height: 20px; border-radius: 10px; display: inline-grid; place-items: center; font: 800 12px/1 var(--vu-police); box-shadow: inset 0 0 0 2px currentColor; opacity: .55; }
  .depot [data-etat="faite"] { color: var(--vu-sur); }
  .depot [data-etat="faite"] .pu, .depot [data-depot-valider="fait"] .pu { opacity: 1; box-shadow: none; background: var(--vu-sur); color: rgb(8 20 38); }
  .depot [data-etat="encours"] { color: var(--vu-sur); }
  .depot [data-etat="encours"] .pu, .depot [data-depot-valider="cours"] .pu { opacity: 1; animation: vu-pouls 1.4s ease-in-out infinite; }
  .depot .dr { list-style: none; margin: 10px 0 0; padding: 10px 0 0; border-top: 1px solid rgb(255 255 255 / .12); display: grid; gap: 6px; font: 600 14px/1.3 var(--vu-police); color: var(--vu-sur); }
  .depot .dr .pu, .depot [data-depot-valider="refus"] .pu { opacity: 1; }
  .depot .dv { margin-top: 10px; padding-top: 10px; border-top: 1px solid rgb(255 255 255 / .12); font: 600 14px/1.3 var(--vu-police); color: var(--vu-sur); align-items: flex-start; }
  .depot .dv > span:last-child { display: grid; gap: 2px; }
  .depot .dv small { font: 500 13px/1.35 var(--vu-police); color: var(--vu-sur-2); }
  @keyframes vu-entre-d { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: none; } }
  @media (max-width: 560px) { .depot .dl { grid-template-columns: minmax(0, 1fr); } }
  @media (prefers-reduced-motion: reduce) { .depot .dl li, .depot .dr li, .depot .dv, .depot .pu { animation: none !important; } }
  /* 5.423 : la frise d'une modification (preuve par preuve), le temps, et le bilan Avant | Après. */
  .modif { display: grid; gap: 10px; width: 100%; margin-top: 6px; }
  .modif .vu-frise { color: var(--vu-sur-2); }
  [data-action-bilan] .boite { width: min(680px, 100%); }
  [data-action-bilan] .titre { font-size: 22px; }
  [data-action-bilan] .vu-bl { max-height: min(56vh, 520px); overflow: auto; overscroll-behavior: contain; }
  @media (max-width: 560px) { [data-action-bilan] .boite { align-content: start; } [data-action-bilan] .vu-bl { max-height: none; } }
  @media (prefers-reduced-motion: reduce) { .anim .voile, .anim .boite, .anim .pastille, .sort, .chaine .pu { animation: none; } }
  /* 5.427 — « 2ᵉ jet » : l'écran plein à la même échelle que le panneau (titre 20, compteur 28, texte 13–14),
     la photo 96 px à ombre douce, la plaque N° fine, le plein à l'encre compact (rayon 8), le secondaire à contour.
     Présentation seule : rien ne change de ce qui part ni de « Tout arrêter ». */
  .h { font: 500 13px/1.3 var(--vu-police); }
  .photo, .photo img, .photo .ph { width: 96px; height: 96px; }
  .photo img, .photo .ph { border-radius: 12px; box-shadow: 0 1px 2px rgb(16 24 40/.06), 0 2px 6px rgb(16 24 40/.06), inset 0 0 0 1px var(--vu-filet); }
  .photo .etq { left: -4px; bottom: 6px; filter: none; }
  .titre, [data-action-bilan] .titre { font: 600 20px/1.25 var(--vu-police); letter-spacing: -.01em; }
  .compteur { font: 700 28px/1.1 var(--vu-police); letter-spacing: -.02em; }
  .ti { font: 400 13px/1.35 var(--vu-police); }
  .suite { font: 400 13px/1.4 var(--vu-police); }
  .suite b { font-size: 14px; font-weight: 600; }
  .suiv-t, .dit, .mini .mt { font-size: 12px; font-weight: 400; }
  .mini img, .mini .ph { width: 40px; height: 40px; border-radius: 8px; }
  .gestes .vu-btn { min-height: 44px; border-radius: 8px; font: 600 14px/1.2 var(--vu-police); }
  .gestes .vu-plein { font-size: 14px; box-shadow: none; }
  .gestes .vu-sec { padding: 0 16px; font-size: 14px; font-weight: 500; background: var(--vu-plaque); color: var(--vu-encre); box-shadow: inset 0 0 0 1px var(--vu-filet); }
  .gestes .vu-btn:focus-visible { box-shadow: 0 0 0 2px var(--vu-plaque), 0 0 0 4px var(--vu-sur-2); }
  .coche { width: 44px; height: 44px; font-size: 20px; }
  .pastille { font: 500 13px/1.2 var(--vu-police); }
  .pastille .vu-btn { border-radius: 8px; font-size: 13px; }
  .chaine { font: 500 12px/1.3 var(--vu-police); }
  /* ══ 5.440 (Julien, 23 nov. : « plus belle et plus compréhensible ») — LA FENÊTRE DES MESSAGES AUX FAVORIS ══
     À qui on écrit (l'article, sa photo — jamais le pseudo de l'acheteur), l'étape en mots simples, « 2 envoyés · 1 sauté ·
     2 restants », chaque ligne avec son état, « Pause » (le plein, à l'encre) et « Tout arrêter » (secondaire), « Réduire »
     discret. Vert = fait, ambre = à regarder, gris = en attente ; aucun bleu, aucun titre en capitales. */
  .fav .boite, .boite.fav { width: min(560px, 100%); gap: 16px; padding: 20px; border-radius: 16px; }
  .fav-h { display: flex; align-items: center; gap: 10px; min-height: 44px; }
  .fav-h .t { flex: 1; min-width: 0; font: 600 15px/1.3 var(--vu-police); color: var(--vu-sur); }
  .fav-h .vu-lien { min-height: 44px; padding: 0 4px; background: none; border: 0; font: 500 13px/1 var(--vu-police); color: var(--vu-sur-2); cursor: pointer; text-decoration: none; }
  .fav-h .vu-lien:hover { color: var(--vu-sur); text-decoration: underline; text-underline-offset: 3px; }
  .fav-cours { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 14px; align-items: center; padding: 12px; border-radius: 12px; background: var(--vu-plaque-2); box-shadow: inset 0 0 0 1px var(--vu-filet); }
  .fav-cours .photo, .fav-cours .photo img, .fav-cours .photo .ph { width: 72px; height: 72px; }
  .fav-cours.sans-photo { grid-template-columns: minmax(0, 1fr); }
  .fav-cours .photo img, .fav-cours .photo .ph { border-radius: 10px; }
  .fav-qui { font: 500 12px/1.3 var(--vu-police); color: var(--vu-sur-2); }
  .fav-ti { font: 600 15px/1.3 var(--vu-police); color: var(--vu-sur); overflow: hidden; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
  .fav-etape { margin-top: 4px; display: flex; align-items: center; gap: 8px; font: 500 13px/1.35 var(--vu-police); color: var(--vu-sur); font-variant-numeric: tabular-nums; }
  .fav-etape .pu { width: 8px; height: 8px; border-radius: 999px; flex: none; background: var(--vu-barre); animation: vu-pouls 1.4s ease-in-out infinite; }
  .fav-etape[data-fav-etape="confirmation"] .pu { animation: none; }
  .fav-etape[data-fav-etape="attente"] .pu { background: var(--vu-socle); animation: none; box-shadow: inset 0 0 0 1.5px var(--vu-sur-2); }
  .fav-prog { display: grid; gap: 8px; }
  .fav-chiffres { display: flex; flex-wrap: wrap; gap: 4px 14px; font: 500 13px/1.3 var(--vu-police); color: var(--vu-sur-2); font-variant-numeric: tabular-nums; }
  .fav-chiffres b { font: 700 20px/1.1 var(--vu-police); color: var(--vu-sur); letter-spacing: -.01em; margin-right: 4px; }
  .fav-prog .vu-barre { height: 6px; }
  .fav-liste { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; max-height: min(34vh, 300px); overflow: auto; overscroll-behavior: contain; border-top: 1px solid var(--vu-filet); padding-top: 8px; }
  .fav-l { display: grid; grid-template-columns: 36px minmax(0, 1fr) auto; gap: 10px; align-items: center; min-height: 48px; padding: 4px 2px; }
  .fav-l img, .fav-l .ph { width: 36px; height: 36px; border-radius: 8px; object-fit: cover; display: block; background: var(--vu-socle); }
  .fav-l .lw { display: block; min-width: 0; overflow: hidden; }
  .fav-l .lt { display: block; min-width: 0; font: 400 13px/1.3 var(--vu-police); color: var(--vu-sur); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .fav-l .lr { display: block; font: 400 12px/1.3 var(--vu-police); color: var(--vu-sur-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .fav-e { display: inline-flex; align-items: center; gap: 5px; height: 24px; padding: 0 9px; border-radius: 999px; font: 600 12px/1 var(--vu-police); white-space: nowrap; background: var(--vu-socle); color: var(--vu-sur-2); }
  .fav-e[data-e="envoye"] { background: var(--vu-chg); color: var(--vu-chg-encre); }
  .fav-e[data-e="saute"], .fav-e[data-e="pas"], .fav-e[data-e="verifier"] { background: var(--vu-ambre-fond); color: var(--vu-ambre); }
  .fav-e[data-e="cours"] { background: var(--vu-plein); color: var(--vu-plein-encre); }
  .fav-l[data-e="cours"] .lt { font-weight: 600; }
  .fav .gestes { grid-template-columns: 1fr 1fr; }
  .fav .gestes.seul { grid-template-columns: 1fr; }
  .vu-lu-seul { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .fav-fin-t { font: 700 20px/1.25 var(--vu-police); letter-spacing: -.01em; color: var(--vu-sur); }
  @media (max-width: 560px) { .fav .boite, .boite.fav { width: 100%; min-height: 100%; border-radius: 0; align-content: start; padding: max(16px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom)); } .fav .gestes { grid-template-columns: 1fr; } .fav-liste { max-height: none; } }
  @media (prefers-reduced-motion: reduce) { .fav-etape .pu { animation: none; } }
  .fav-l[data-pop] .fav-e { animation: fav-pop 520ms cubic-bezier(.34, 1.4, .64, 1) both; }
  @keyframes fav-pop { 0% { transform: scale(.6); opacity: 0; } 60% { transform: scale(1.12); opacity: 1; } 100% { transform: none; } }
  @keyframes fav-fondu { from { opacity: 0; } to { opacity: 1; } }
  @media (prefers-reduced-motion: reduce) { .fav-l[data-pop] .fav-e { animation: fav-fondu 200ms ease both; } }
  /* ══ 5.473 (Julien, 1er déc. : « c'est quoi la pause […] améliore encore le design ») — les couleurs de l'app (neutres, aucun
     vert ni orange), la pause dite en clair (une phrase, l'heure, le compte à rebours, « Pourquoi ? »), des pastilles d'état
     lisibles sans couleur (✓ Envoyé · En cours à l'encre · En attente au contour · En pause en pointillé · Pas envoyé en gras),
     un article répété en UNE rangée « ×3 ». */
  .fav-pause { display: grid; grid-template-columns: 40px minmax(0, 1fr); gap: 4px 12px; align-items: center; padding: 12px 14px; border-radius: 12px; background: var(--vu-plaque-2); box-shadow: inset 0 0 0 1px var(--vu-filet); }
  .fav-pause .fp-i { width: 40px; height: 40px; border-radius: 999px; display: grid; place-items: center; background: var(--vu-socle); color: var(--vu-sur); }
  .fav-pause .fp-t { display: grid; gap: 2px; min-width: 0; }
  .fav-pause .fp-t b { font: 650 15px/1.3 var(--vu-police); color: var(--vu-sur); }
  .fav-pause .fp-s { font: 500 13px/1.35 var(--vu-police); color: var(--vu-sur-2); font-variant-numeric: tabular-nums; }
  .fav-pause { grid-template-columns: 40px minmax(0, 1fr) auto; cursor: help; }
  .fav-pause:focus-visible { outline: none; box-shadow: inset 0 0 0 1px var(--vu-filet), 0 0 0 2px var(--vu-sur-2); }
  .fav-pause .fp-s { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
  .fav-pause .fp-s .fp-h { color: var(--vu-sur); font-weight: 600; }
  .fav-pause .fp-s i { font-style: normal; opacity: .6; }
  .fav-pause .fp-c { align-self: center; display: inline-flex; align-items: center; height: 24px; padding: 0 9px; border-radius: 999px; font: 650 12px/1 var(--vu-police); font-variant-numeric: tabular-nums; color: var(--vu-sur); box-shadow: inset 0 0 0 1px var(--vu-filet); }
  .fav-pause .fp-pq { grid-column: 1 / -1; }
  .fav-pause .fp-pq summary { list-style: none; display: inline-flex; align-items: center; min-height: 44px; padding: 0 2px; cursor: pointer; font: 600 13px/1 var(--vu-police); color: var(--vu-sur); text-decoration: underline; text-underline-offset: 3px; }
  .fav-pause .fp-pq summary::-webkit-details-marker { display: none; }
  .fav-pause .fp-pq summary:focus-visible { outline: none; box-shadow: 0 0 0 2px var(--vu-sur-2); border-radius: 6px; }
  .fav-pause .fp-pq p { margin: 0 0 6px; font: 400 13px/1.45 var(--vu-police); color: var(--vu-sur-2); }
  .fav-chiffres .fc-p b { margin-right: 6px; }
  .fav-l .lt { display: flex; align-items: center; gap: 4px; } .fav-l .ltt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .fav-l .fx { flex: none; display: inline-block; margin-left: 4px; padding: 0 6px; border-radius: 6px; background: var(--vu-socle); color: var(--vu-sur); font: 700 12px/18px var(--vu-police); vertical-align: 1px; }
  .fav-e { height: 26px; padding: 0 10px; background: transparent; color: var(--vu-sur-2); box-shadow: inset 0 0 0 1px var(--vu-filet); }
  .fav-e[data-e="envoye"] { background: var(--vu-socle); color: var(--vu-sur); box-shadow: none; }
  .fav-e[data-e="cours"] { background: var(--vu-plein); color: var(--vu-plein-encre); box-shadow: none; }
  .fav-e[data-e="pause"] { box-shadow: none; outline: 1px dashed var(--vu-sur-2); outline-offset: -1px; }
  .fav-e[data-e="saute"], .fav-e[data-e="pas"], .fav-e[data-e="verifier"] { background: var(--vu-ambre-fond); color: var(--vu-sur); font-weight: 700; box-shadow: none; }
  .fav-etape[data-fav-etape^="pause"] .pu { background: transparent; animation: none; box-shadow: inset 0 0 0 1.5px var(--vu-sur-2); }
  .fav .gestes .vu-btn svg { flex: none; }
  .fav .gestes.seul { grid-template-columns: 1fr; }
  /* ══ 5.551 (Julien, 5 déc. : « les visuels de l'animation où les actions sont faites, c'est pas ouf ») ══════════════════
     L'écran plein prend le GRIS DE L'APP quel que soit le réglage du système (fond #0B0B0D, plaques #17171A, touches #202024,
     filets #26262B) : jamais la carte blanche ni le bouton noir. Aucun plein : « Tout arrêter » est une touche grise bien
     marquée. La progression se lit en SEGMENTS (un par article, ≤ 30), l'état de chaque ligne a SA forme (en attente : un
     rond vide ; en cours : un anneau qui tourne ; envoyé : ✓ ; à vérifier / pas envoyé : « ! »). Rendu seulement : aucune
     garde, aucun plafond, aucune file ne change. « Réduire les animations » : rien ne bouge. */
  .boite.vu-coque { background: var(--n-fond, #0B0B0D); border: 1px solid var(--n-bord, #26262B); box-shadow: 0 30px 60px -24px rgb(0 0 0 / .7); }
  .vu-btn.vu-arret { background: var(--n-carte-2, #202024); color: var(--n-encre, #F5F5F7); box-shadow: inset 0 0 0 1px var(--n-bord, #26262B); font-weight: 650; }
  .vu-btn.vu-arret:active:not(:disabled) { background: var(--n-bord, #26262B); }
  .gestes .vu-sec, .pastille .vu-sec { background: var(--n-carte, #17171A); color: var(--n-encre, #F5F5F7); box-shadow: inset 0 0 0 1px var(--n-trait, #26262B); }
  .photo img, .photo .ph, .fav-cours .photo img, .fav-cours .photo .ph { background: var(--n-carte, #17171A); box-shadow: inset 0 0 0 1px var(--n-trait, #26262B); }
  .segs { display: flex; gap: 3px; height: 8px; margin-top: 4px; }
  .segs i { flex: 1; min-width: 2px; border-radius: 999px; background: var(--n-carte-2, #202024); }
  .segs i[data-s="fait"] { background: var(--n-encre, #F5F5F7); }
  .segs i[data-s="cours"] { background: linear-gradient(90deg, var(--n-encre, #F5F5F7) 0 40%, var(--n-carte-2, #202024) 40%); background-size: 250% 100%; animation: vu-seg 1.4s linear infinite; }
  @keyframes vu-seg { from { background-position: 100% 0; } to { background-position: 0 0; } }
  .droite .vu-segs { width: 100%; justify-self: stretch; }
  .segs ~ .vu-barre { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); margin: 0; }
  .droite, .fav-prog { position: relative; }
  .file { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
  .file li { display: grid; grid-template-columns: 44px minmax(0, 1fr) auto; gap: 12px; align-items: center; min-height: 52px; }
  .file img, .file .ph { width: 44px; height: 44px; border-radius: 10px; object-fit: cover; display: block; background: var(--n-carte, #17171A); }
  .file .mt { min-width: 0; font: 500 14px/1.3 var(--vu-police); color: var(--vu-sur); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .fav-e, .etat { display: inline-flex; align-items: center; gap: 6px; height: 26px; padding: 0 10px; border-radius: 999px; font: 600 12px/1 var(--vu-police); white-space: nowrap;
    background: transparent; color: var(--n-encre-2, #8E8E95); box-shadow: inset 0 0 0 1px var(--n-bord, #26262B); }
  .fav-e::before, .etat::before { content: ''; flex: none; width: 10px; height: 10px; border-radius: 999px; box-shadow: inset 0 0 0 1.5px currentColor; }
  .fav-e[data-e="cours"], .etat[data-e="cours"] { background: var(--n-encre, #F5F5F7); color: var(--n-fond, #0B0B0D); box-shadow: none; }
  .fav-e[data-e="cours"]::before, .etat[data-e="cours"]::before { box-shadow: none; border: 2px solid currentColor; border-right-color: transparent; width: 8px; height: 8px; animation: vu-tourne .8s linear infinite; }
  @keyframes vu-tourne { to { transform: rotate(360deg); } }
  .fav-e[data-e="envoye"] { background: var(--n-carte-2, #202024); color: var(--n-encre, #F5F5F7); box-shadow: none; }
  .fav-e[data-e="envoye"]::before { display: none; }
  .fav-e[data-e="verifier"], .fav-e[data-e="pas"], .fav-e[data-e="saute"], .fav-e[data-e="pause"] { background: rgb(244 244 245 / .10); color: var(--n-encre, #F5F5F7); box-shadow: inset 0 0 0 1px rgb(244 244 245 / .24); }
  .fav-e[data-e="verifier"]::before, .fav-e[data-e="pas"]::before, .fav-e[data-e="saute"]::before { content: '!'; box-shadow: none; width: auto; height: auto; font: 800 12px/1 var(--vu-police); }
  /* 5.554 (Julien, 5 déc. : « ! Sauté » pour un acheteur déjà contacté) : « Déjà contacté » est un fait calme, pas une alerte —
     la pastille neutre (contour fin, une bulle de conversation), jamais le « ! » ni le fond d'alerte. */
  .fav-e[data-e="deja"] { background: transparent; color: var(--n-encre-2, #8E8E95); box-shadow: inset 0 0 0 1px var(--n-bord, #26262B); font-weight: 500; }
  .fav-e[data-e="deja"]::before { content: ''; width: 11px; height: 9px; border-radius: 3px 3px 3px 1px; box-shadow: inset 0 0 0 1.5px currentColor; }
  .fav-e[data-e="annule"]::before { content: '×'; box-shadow: none; width: auto; height: auto; font: 700 13px/1 var(--vu-police); }
  .fav-l[data-e="cours"] { background: var(--n-carte, #17171A); border-radius: 12px; padding-inline: 8px; }
  /* 5.583 (Julien, 8 déc. : « sobre, pas de texte ») : l'état d'une ligne est UNE icône (le mot reste pour le lecteur d'écran et
     au survol) ; « Envoyé » est la coche FORTE avec son heure, « Déjà contacté » la coche GRISE discrète ; ⟳ à vérifier, ⏸ en
     pause, ✕ pas parti. Toucher la ligne montre la raison (une ligne). */
  .fav-e .lab { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
  .fav-e { min-width: 26px; justify-content: center; padding: 0 8px; }
  .fav-e[data-e="envoye"]::before { display: inline; content: '✓'; box-shadow: none; width: auto; height: auto; font: 800 13px/1 var(--vu-police); }
  .fav-e[data-e="envoye"] .h { font: 600 12px/1 var(--vu-police); font-variant-numeric: tabular-nums; }
  .fav-e[data-e="deja"] { box-shadow: none; background: rgb(244 244 245 / .06); padding: 0; width: 26px; }
  .fav-e[data-e="deja"]::before { content: '✓'; width: auto; height: auto; border-radius: 0; box-shadow: none; font: 600 12px/1 var(--vu-police); opacity: .7; }
  .fav-e[data-e="verifier"]::before { content: '⟳'; font: 700 13px/1 var(--vu-police); }
  .fav-e[data-e="pas"]::before { content: '✕'; font: 700 11px/1 var(--vu-police); }
  .fav-e[data-e="saute"]::before { content: '↷'; font: 700 12px/1 var(--vu-police); }
  .fav-e[data-e="pause"]::before { content: '⏸'; box-shadow: none; width: auto; height: auto; font: 600 11px/1 var(--vu-police); }
  .fav-e[data-e="attente"] { box-shadow: none; padding: 0; width: 26px; }
  .fav-l { cursor: pointer; }
  .fav-l .lr { display: none; }
  .fav-l[data-ouvert] .lr { display: block; }
  .fc-fin { display: inline-flex; align-items: center; gap: 4px; color: var(--n-encre-2, #8E8E95); font-variant-numeric: tabular-nums; }
  @media (prefers-reduced-motion: reduce) { .segs i[data-s="cours"], .fav-e[data-e="cours"]::before, .etat[data-e="cours"]::before { animation: none; } }
  /* ══ 29 déc. (<serie-visuel>) — L'ONGLET DE TRAVAIL d'une REPUBLICATION, comme la carte de la série du panneau : segments
     teal (le fait se remplit, l'en cours se remplit en boucle), le point « en direct » qui bat doucement, la photo dans un
     anneau teal, « Pause après celle-ci » devant, « Tout arrêter » en lien discret (même geste, même garde délibérée).
     Présentation seule ; les favoris (.fav) gardent leur dessin. */
  .boite:not(.fav):has([data-action-quoi="republier"]) { --sr-t: var(--vrm-vif, #5EC8CF); }
  .boite:not(.fav):has([data-action-quoi="republier"]) .h .vu-point { background: var(--sr-t); box-shadow: 0 0 0 3px color-mix(in srgb, var(--sr-t) 22%, transparent); animation: sr18-pouls 2s ease-in-out infinite; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .vu-segs { height: 6px; gap: 4px; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .vu-segs i { position: relative; overflow: hidden; border-radius: 3px; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .vu-segs i[data-s="fait"] { background: var(--sr-t); }
  .boite:not(.fav):has([data-action-quoi="republier"]) .vu-segs i[data-s="cours"] { background: var(--n-carte-2, #202024); animation: none; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .vu-segs i[data-s="cours"]::after { content: ''; position: absolute; inset: 0; background: var(--sr-t); transform-origin: left center; animation: sr18-remplit 2.4s cubic-bezier(.65, 0, .35, 1) infinite; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .photo::after { content: ''; position: absolute; inset: -5px; border-radius: 16px; box-shadow: 0 0 0 2px color-mix(in srgb, var(--sr-t) 55%, transparent); pointer-events: none; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .gestes { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .gestes [data-pause-apres] { order: -1; flex: 1 1 200px; background: var(--n-encre, #F5F5F7) !important; color: var(--n-carte, #0B0B0D) !important; box-shadow: none !important; font-weight: 600; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .gestes [data-reduire] { flex: 0 0 auto; }
  .boite:not(.fav):has([data-action-quoi="republier"]) .gestes .vu-arret { order: 2; flex: 0 0 auto; min-width: 44px; padding: 0 8px; background: transparent !important; box-shadow: none !important; color: var(--n-encre-2, #A0A0A8) !important; font-weight: 500; }
  @media (hover: hover) { .boite:not(.fav):has([data-action-quoi="republier"]) .gestes .vu-arret:hover { color: var(--vu-encre, #F5F5F7); text-decoration: underline; text-underline-offset: 3px; } }
  .boite:not(.fav):has([data-action-quoi="republier"]) .gestes .vu-btn:active { filter: brightness(.93); }
  @keyframes sr18-pouls { 0%, 100% { opacity: 1; transform: scale(1); } 15% { transform: scale(1.35); } 30% { transform: scale(1); } 45% { opacity: .55; transform: scale(1.2); } 60% { transform: scale(1); } }
  @keyframes sr18-remplit { 0% { transform: scaleX(.08); opacity: 1; } 80% { transform: scaleX(1); opacity: 1; } 100% { transform: scaleX(1); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .boite:not(.fav):has([data-action-quoi="republier"]) .h .vu-point, .boite:not(.fav):has([data-action-quoi="republier"]) .vu-segs i[data-s="cours"]::after { animation: none; } .boite:not(.fav):has([data-action-quoi="republier"]) .vu-segs i[data-s="cours"]::after { transform: scaleX(.5); } }
  /* ══ 30 déc. (Julien : « montrez-moi toutes les animations des favoris… on comprend rien de ce qui est fait ») — <fv30> ══
     L'ENVOI EN COURS, LISIBLE : l'article (photo, N°, titre), À QUI (initiale + pseudo), l'offre FAITE (prix → offre, lue), le message
     qui s'écrit (trois points) puis la bulle du message PARTI ET RELU avec ✓, le prochain envoi et sa barre qui se vide (délai au hasard),
     « Aujourd'hui · N envoyés · M sautés ». Présentation seule : chaque chose dite vient de la file ou du registre (jamais un texte prévu).
     Une couleur : le teal ; mouvement réduit ⇒ des fondus seulement. */
  .fv30 { --fv-t: #5BC6CC; display: grid; gap: 12px; grid-template-columns: minmax(0, 1fr) !important; align-items: stretch !important; }
  .fv30[data-entre] { animation: fv30-entre 420ms cubic-bezier(.23, 1, .32, 1) both; }
  @keyframes fv30-entre { from { opacity: 0; transform: translateY(12px) scale(.985); } to { opacity: 1; transform: none; } }
  .fv30-a { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 14px; align-items: center; }
  .fv30-a.sans-photo { grid-template-columns: minmax(0, 1fr); }
  .fv30-qui { margin-top: 4px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 8px; font: 500 13px/1.35 var(--vu-police); color: var(--vu-sur-2); font-variant-numeric: tabular-nums; }
  .fv30-av { flex: none; width: 22px; height: 22px; border-radius: 999px; display: inline-grid; place-items: center; background: color-mix(in srgb, var(--fv-t) 22%, transparent); color: var(--vu-sur); font: 700 11px/1 var(--vu-police); text-transform: uppercase; }
  .fv30-qui b { color: var(--vu-sur); font-weight: 600; }
  .fv30-px s { opacity: .6; } .fv30-px .fv30-o { color: var(--fv-t); font-weight: 700; } .fv30-px small { font: inherit; opacity: .8; }
  .fv30-px[data-entre] .fv30-o { display: inline-block; animation: fv30-pop 520ms cubic-bezier(.34, 1.4, .64, 1) both; }
  .fv30-fil { display: grid; gap: 6px; min-height: 0; }
  .fv30-bulle { justify-self: end; max-width: min(88%, 420px); padding: 10px 13px; border-radius: 16px 16px 5px 16px; background: color-mix(in srgb, var(--fv-t) 17%, var(--vu-socle)); color: var(--vu-sur); font: 400 14px/1.42 var(--vu-police); white-space: pre-wrap; overflow-wrap: anywhere; box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--fv-t) 30%, transparent); transform-origin: right bottom; }
  .fv30-bulle[data-entre] { animation: fv30-bulle 360ms cubic-bezier(.23, 1, .32, 1) both; }
  @keyframes fv30-bulle { from { opacity: 0; transform: translateY(6px) scale(.92); } to { opacity: 1; transform: none; } }
  .fv30-points { display: inline-flex; gap: 5px; align-items: center; height: 20px; padding: 0 3px; }
  .fv30-points i { width: 7px; height: 7px; border-radius: 999px; background: currentColor; opacity: .3; animation: fv30-point 1.2s ease-in-out infinite; }
  .fv30-points i:nth-child(2) { animation-delay: .16s; } .fv30-points i:nth-child(3) { animation-delay: .32s; }
  @keyframes fv30-point { 0%, 60%, 100% { opacity: .3; transform: none; } 30% { opacity: 1; transform: translateY(-3px); } }
  .fv30-ok { justify-self: end; display: inline-flex; align-items: center; gap: 6px; font: 600 12px/1.2 var(--vu-police); color: var(--fv-t); font-variant-numeric: tabular-nums; }
  .fv30-ok svg path { stroke-dasharray: 22; stroke-dashoffset: 0; } .fv30-ok[data-entre] svg path { animation: fv30-coche 480ms 120ms cubic-bezier(.65, 0, .35, 1) both; }
  .fv30-ok[data-entre] { animation: fv30-fondu 260ms ease both; }
  @keyframes fv30-coche { from { stroke-dashoffset: 22; } to { stroke-dashoffset: 0; } }
  .fv30-ecrit { justify-self: end; font: 500 12px/1.2 var(--vu-police); color: var(--vu-sur-2); }
  .fv30-compte { display: grid; gap: 6px; }
  .fv30-saute { display: flex; align-items: center; gap: 6px; font: 500 13px/1.3 var(--vu-police); color: var(--vu-sur-2); }
  .fv30-saute b { color: var(--vu-sur); font-weight: 600; }
  .fv30-saute[data-entre] { animation: fv30-bulle .32s cubic-bezier(.2,.8,.2,1) both; }
  .fav-l[data-e="deja"] .lr, .fav-l[data-e="saute"] .lr, .fav-l[data-e="pas"] .lr { display: block; }
  .fv30-compte .fv30-l { display: flex; justify-content: space-between; gap: 10px; font: 500 13px/1.3 var(--vu-police); color: var(--vu-sur); font-variant-numeric: tabular-nums; }
  .fv30-compte .fv30-l small { font: 500 12px/1.3 var(--vu-police); color: var(--vu-sur-2); }
  .fv30-barre { height: 4px; border-radius: 999px; background: color-mix(in srgb, var(--vu-sur) 10%, transparent); overflow: hidden; }
  .fv30-barre i { display: block; height: 100%; width: 100%; border-radius: inherit; background: var(--fv-t); transform-origin: left center; transition: transform 1s linear; }
  .fav-chiffres .fc-p b[data-tic] { display: inline-block; animation: fv30-tic 460ms cubic-bezier(.23, 1, .32, 1) both; color: var(--fv-t); }
  @keyframes fv30-tic { 0% { transform: translateY(45%); opacity: 0; } 100% { transform: none; opacity: 1; } }
  @keyframes fv30-pop { 0% { transform: scale(.7); opacity: 0; } 60% { transform: scale(1.1); opacity: 1; } 100% { transform: none; } }
  @keyframes fv30-fondu { from { opacity: 0; } to { opacity: 1; } }
  .fv30-jour { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font: 500 12px/1.3 var(--vu-police); color: var(--vu-sur-2); font-variant-numeric: tabular-nums; }
  .fv30-jour b { color: var(--vu-sur); font-weight: 650; }
  .fav-l .fv30-qq { color: var(--vu-sur); } .fav-l .fv30-lm { display: block; font: 400 12px/1.35 var(--vu-police); color: var(--vu-sur-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .fav-l .fv30-lm::before { content: '“'; } .fav-l .fv30-lm::after { content: '”'; }
  @media (prefers-reduced-motion: reduce) {
    .fv30[data-entre], .fv30-bulle[data-entre], .fv30-saute[data-entre], .fv30-px[data-entre] .fv30-o, .fv30-ok[data-entre], .fav-chiffres .fc-p b[data-tic] { animation: fv30-fondu 200ms ease both; }
    .fv30-ok[data-entre] svg path { animation: none; } .fv30-points i { animation: none; opacity: .7; } .fv30-barre i { transition: none; }
  }
</style><div class="vu-racine" data-racine data-theme="sombre"></div>`;
  U.monter(ombre);
  const racine = ombre.querySelector('[data-racine]');
  const poser = (html) => { const d = new DOMParser().parseFromString('<body>' + html + '</body>', 'text/html'); racine.replaceChildren(...Array.from(d.body.childNodes)); };
  // …et toujours AVANT le panneau dans la page (#vrm-badge) : à égalité, jamais par-dessus lui.
  const accrocher = () => { try { if (!hote.isConnected) (document.documentElement || document.body).appendChild(hote); const b = document.getElementById('vrm-badge'); if (b && b !== hote && (hote.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_PRECEDING)) b.before(hote); } catch (_) {} };
  accrocher();

  let arretA = 0, action = null, reduit = false, pauseOuverte = '', num = '', numPour = '', minuteur = null, finA = 0, arretDemande = false, vintedParle = '';
  // 5.407 (Julien : « l'affichage qui bloque de l'extension disparaît 1 s ») : UNE action = UN lot
  // (`lot` : sorte, compte, début) ; l'écran reste posé du « Confirmer l'envoi » à la fin, l'arrêt ou
  // « Réduire ». Ce qui le faisait tomber, et ce qui le tient maintenant :
  //  · un état « pas su » (service worker endormi ou qui se réveille : pas de réponse) éteignait
  //    l'écran ⇒ « pas su » ne vaut pas « fini » : l'état se relit dans chrome.storage.local ;
  //  · un état qui dit « rien » sans fin (compte relu un instant) ⇒ il faut deux lectures à 1,5 s
  //    d'écart pour l'éteindre ;
  //  · chaque pas redessinait tout et rejouait le fondu ⇒ mise à jour SUR PLACE, fondu une fois ;
  //  · la page de Vinted change de route (SPA) ou réécrit le document ⇒ le MÊME hôte se raccroche ;
  //  · rechargement complet ⇒ content.js pose un voile bloquant au tout début (document_start,
  //    sessionStorage `vrm_action_gel`), retiré quand cet écran a pris la place.
  // Seule mise de côté permise : une vérification (captcha) ou une alerte de Vinted, DITE en clair
  // (bandeau), tenue au moins 3 s — jamais un éclair.
  let vue = '', lotVu = '', nulA = 0, asideA = 0, alerteDepuis = 0;
  let iframeVue = false;   // 5.410.5 : une vérification VUE sur la page pendant l'arrêt en cours
  const lotDe = (a) => (a ? `${a.sorte || ''}:${a.uid || ''}:${a.debut || ''}` : '');
  // Rechargée PENDANT ce lot : l'entrée calme ne se rejoue pas (le lot est déjà « vu »).
  let lotAvant = ''; try { lotAvant = String(sessionStorage.getItem('vrm_action_gel') || '').split('|').slice(1).join('|'); } catch (_) {}
  const GEL = 'vrm_action_gel';
  const gel = (on) => {
    try { if (on) sessionStorage.setItem(GEL, Date.now() + '|' + lotVu); else sessionStorage.removeItem(GEL); } catch (_) {}
    // Le voile posé par content.js au rechargement s'en va dès que CET écran a décidé (posé, ou rien à montrer).
    try { const g = document.getElementById('vrm-action-gel'); if (g) g.remove(); } catch (_) {}
  };
  // ── Vinted parle (vérification, captcha, alerte) : l'écran se met de côté ───────────────
  // On regarde seulement la PRÉSENCE de ces éléments (jamais leur texte).
  // (21 nov., 5.410.6) Une vérification n'est VRAIE que si elle est AFFICHÉE : visible, assez grande pour être faite
  // (vinted.fr porte en permanence un cadre reCAPTCHA invisible, qui faisait dire « fais la vérification » à tort).
  function vrmVerifVisible(sel) {
    try {
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect();
        if (r.width < 120 || r.height < 60) continue;
        if (r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) continue;
        const s = getComputedStyle(el);
        if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.1) continue;
        if (el.closest && el.closest('[data-vrm-hote], #vrm-action-gel')) continue;
        return el;
      }
    } catch (_) {}
    return null;
  }
  const SEL_VERIF = 'iframe[src*="captcha-delivery"], iframe[src*="datadome"], #datadome-captcha, iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare"]';
  const SEL_ALERTE = '[role="alertdialog"], [data-testid*="error" i][role="alert"], [data-testid*="toast" i][role="alert"]';
  function vintedDit() {
    try {
      if (vrmVerifVisible(SEL_VERIF)) { alerteDepuis = 0; return 'verification'; }
      const a = document.querySelector(SEL_ALERTE);
      // Une alerte doit TENIR 800 ms (un message bref de Vinted ne fait pas sauter l'écran).
      if (a && a.getClientRects().length && !hote.contains(a)) { if (!alerteDepuis) alerteDepuis = Date.now(); return Date.now() - alerteDepuis >= 800 ? 'alerte' : (vintedParle === 'alerte' ? 'alerte' : ''); }
    } catch (_) {}
    alerteDepuis = 0;
    return '';
  }
  // ── Le défilement verrouillé (Julien : « le pavé tactile permet de descendre dans Vinted ») ──
  // html et body en `overflow: hidden` (valeurs d'avant gardées, position gardée) pendant l'écran
  // plein ; rendus EXACTEMENT à la fin, sur « Réduire », « Tout arrêter » et pendant une vérification.
  let verrou = null;
  function verrouiller() {
    const h = document.documentElement, b = document.body;
    if (!verrou) {
      verrou = { x: window.scrollX, y: window.scrollY, h: h.style.getPropertyValue('overflow'), hp: h.style.getPropertyPriority('overflow'), b: null, bp: '' };
    }
    try { if (h.style.getPropertyValue('overflow') !== 'hidden') h.style.setProperty('overflow', 'hidden', 'important'); } catch (_) {}
    if (b && verrou.b === null) { verrou.b = b.style.getPropertyValue('overflow'); verrou.bp = b.style.getPropertyPriority('overflow'); }
    try { if (b && b.style.getPropertyValue('overflow') !== 'hidden') b.style.setProperty('overflow', 'hidden', 'important'); } catch (_) {}
  }
  function deverrouiller() {
    if (!verrou) return;
    const v = verrou; verrou = null;
    const remettre = (el, val, pr) => { try { if (!el) return; if (val) el.style.setProperty('overflow', val, pr || ''); else el.style.removeProperty('overflow'); } catch (_) {} };
    remettre(document.documentElement, v.h, v.hp);
    if (v.b !== null) remettre(document.body, v.b, v.bp);
    try { window.scrollTo(v.x, v.y); } catch (_) {}
  }
  // 5.410.3 : pendant le FORMULAIRE (republication « comme Bleam »), pas de « Réduire » : Vinted reste verrouillé jusqu'à la fin ou « Tout arrêter ».
  // 5.423 : le bilan (après) et l'écran fermé par « Fermer » ne retiennent plus ni le clavier ni le défilement de Vinted.
  const plein = () => !!(action && action.actif && (!reduit || action.formulaire) && !vintedParle && !(action.verification) && vue !== 'bilan' && vue !== 'ferme');
  // Ce qui défile DANS l'écran (sa boîte, quand elle déborde) défile ; rien n'atteint la page.
  const dansBoite = (ev) => { try { const p = ev.composedPath(); if (!p.includes(hote)) return null; return p.find((el) => el && el.classList && el.classList.contains('boite')) || null; } catch (_) { return null; } };
  const TOUCHES_DEFIL = [' ', 'Spacebar', 'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'];
  // 5.579 (`panneaulibre`) : le panneau VRM (vrm-badge.js) garde son clavier et sa molette — seul Vinted est retenu.
  function dansPanneauVrm(ev) { try { const p = ev.composedPath(); return ['vrm-badge', 'vrm-taches'].some((i) => { const b = document.getElementById(i); return !!b && p.includes(b); }); } catch (_) { return false; } }
  const bouclier = (ev) => {
    if (!plein()) return;
    if (dansPanneauVrm(ev)) return;
    if (ev.type === 'wheel' || ev.type === 'touchmove') {
      const b = dansBoite(ev);
      if (b && b.scrollHeight > b.clientHeight + 1) return;   // la boîte défile seule (overscroll contenu)
      if (ev.cancelable) ev.preventDefault();
      return;
    }
    let dedans = false; try { dedans = ev.composedPath().includes(hote); } catch (_) {}
    if (dedans) {
      // Dans l'écran : les touches servent ses boutons, jamais à faire défiler la page.
      const cible = (() => { try { return ev.composedPath()[0]; } catch (_) { return null; } })();
      if (TOUCHES_DEFIL.includes(ev.key) && !(cible && cible.tagName === 'BUTTON' && (ev.key === ' ' || ev.key === 'Spacebar'))) ev.preventDefault();
      return;
    }
    ev.stopImmediatePropagation(); ev.preventDefault();
  };
  for (const t of ['keydown', 'keypress', 'keyup', 'wheel', 'touchmove']) window.addEventListener(t, bouclier, { capture: true, passive: false });
  // Un script de la page qui fait défiler pendant l'écran : remis où il était.
  window.addEventListener('scroll', () => { if (plein() && verrou && (window.scrollY !== verrou.y || window.scrollX !== verrou.x)) { try { window.scrollTo(verrou.x, verrou.y); } catch (_) {} } }, { capture: true, passive: true });

  const NOMS = { favoris: 'a_favoris', republier: 'a_republier', baisse: 'a_baisse', offres: 'a_offres', apresvente: 'a_apresvente', supprimer: 'a_supprimer', masquer: 'm3_a_masquer', deposer: 'a_deposer' };   // 5.410.4 · 5.423 · 5.429 : le dépôt des brouillons préparés
  const QUOI = { ouverture: 'q_ouverture', sorte: 'q_sorte', heure: 'q_heure', jour: 'q_jour', rythme: 'q_rythme', 'autre-compte': 'q_autre', serie: 'q_serie', rodage: 'q_rodage', espace: 'q_espace', calme: 'q_calme' };
  function compte(a) { return a.total > 0 ? T('f_sur', { n: Number(a.fait) || 0, total: Number(a.total) }) : T('a_faites', { n: Number(a.fait) || 0 }); }
  const vinted = (u) => u && (/^https:\/\/[\w.-]*vinted\.net\//.test(String(u)) || (SUR_VC && /^https:\/\/images\.vestiairecollective\.com\//.test(String(u))));
  const photoHtml = (it, n) => `${vinted(it.photo) ? `<img src="${esc(it.photo)}" alt="" referrerpolicy="no-referrer" decoding="async">` : '<span class="ph" aria-hidden="true"></span>'}${n ? `<div class="etq">${n}</div>` : ''}`;
  // 5.551 : la progression en segments (un par article, ≤ 30), le fait plein, celui en cours animé — rendu seulement.
  const segsHtml = (a) => (U.segs ? U.segs(a.fait, a.total) : '');   // 5.551 : la progression en segments (vrm-ui.js)
  const suiteHtml = (a) => {
    const prochain = Number(a.prochain) > Date.now() ? Number(a.prochain) : 0;
    // 5.642 (Julien : « informer que VRM publiera ensuite le brouillon », « pas laisser aller sur Vinted en attendant ») :
    //    le brouillon attend SA mise en ligne — l'heure dite, le compte à rebours, l'écran reste.
    // 30 déc. (Julien : « il faut bien que VRM dise attention à ne rien toucher, VRM s'en occupe ») : dit sous l'heure, calme.
    if (a.attente === 'publication' && Number(a.prochain) > 0) return `<b data-action-pub="${Number(a.prochain)}">${esc(T('a_pub_attente', { h: hm(Number(a.prochain)) }))}</b>`
      + (prochain ? ` · <span data-action-dans="${prochain}" data-dans-cle="a_pub_dans">${esc(T('a_pub_dans', { dans: U.duree(prochain - Date.now()) }))}</span>` : ` · ${esc(T('a_pub_maintenant'))}`)
      + `<span class="garde" data-action-garde>${esc(T('a_touche_rien'))}</span>`;
    return a.enCours ? esc(T('a_en_cours')) : prochain ? `<b data-action-dans="${prochain}">${esc(T('a_ensuite', { dans: U.duree(prochain - Date.now()) }))}</b>${QUOI[a.quoi] ? ' · ' + esc(T(QUOI[a.quoi], { n: Number(a.limite) > 0 ? Number(a.limite) : 15 })) : ''}` : esc(T('a_en_cours'));
  };
  const suivantsHtml = (a) => {
    const suivants = Array.isArray(a.suivants) ? a.suivants.slice(0, 3) : [];
    // 5.551 : « Ensuite » en LIGNES (photo, titre, état « En attente ») au lieu de trois vignettes muettes.
    return suivants.length ? `<div class="suiv-t">${esc(T('a_suivants'))}</div><ol class="file">${suivants.map((x) => `<li title="${esc(x.titre || '')}">${vinted(x.photo) ? `<img src="${esc(x.photo)}" alt="" referrerpolicy="no-referrer" decoding="async">` : '<span class="ph"></span>'}<span class="mt">${esc(x.titre || '')}</span><span class="etat" data-e="attente">${esc(T('fa_l_attente'))}</span></li>`).join('')}</ol>` : '';
  };
  // 5.408 (`repubetapes`) : l'étape de LA paire en cours, telle que le service worker l'a annoncée
  // (coffre › brouillon › supprimée › en ligne). Rendue au premier dessin ET tenue à jour sur place (majPlein).
  // 5.423 (`modifavantapres`) : une modification d'annonce (republier, prix, masquer) a SA frise — chaque étape cochée sur SA
  //    preuve (vrm-ui.js `<frise-modif-regle>`), l'étape en cours animée sobrement, le temps écoulé et l'estimation.
  const M = U.MODIF || null;
  const modifDe = (a) => (M && a && a.modif && M.ETAPES[a.modif.sorte] && a.item && String(a.modif.id || '') === String(a.item.id || '') ? a.modif : null);
  const tempsTxt = (a, m) => {
    const ecoule = Math.max(0, Date.now() - Number(m.debut || Date.now()));
    const est = Number(m.estimeMs) > 0 ? Number(m.estimeMs) : 0;
    const apres = Math.max(0, (Number(a.total) || 0) - (Number(a.fait) || 0) - 1);
    return est ? T('m3_ecoule', { e: U.duree(ecoule), r: U.duree(Math.max(0, est - ecoule) + apres * est) }) : T('m3_ecoule_seul', { e: U.duree(ecoule) });
  };
  // ══ 5.433 (`pauseapres`, `reessai`) : « Pause après celle-ci » à côté de « Tout arrêter » — l'action en cours finit jusqu'à
  //    sa dernière preuve, puis la file de VRM passe en pause (« Reprendre » dans le panneau). L'état se lit dans
  //    chrome.storage.local (`vrmFile.pause`), jamais deviné. Et la phrase d'un nouvel essai (page pas prête).
  let filePause = '', pauseEnVol = false;
  const lireFilePause = () => { if (SUR_VC) { filePause = ''; return; } try { chrome.storage.local.get('vrmFile', (g) => { void chrome.runtime.lastError; const p = g && g.vrmFile && g.vrmFile.v === 1 ? String(g.vrmFile.pause || '') : ''; if (p !== filePause) { filePause = p; pauseEnVol = false; racine.removeAttribute('data-hb'); if (vue === 'plein') lotVu = ''; if (action) rendre(); } }); } catch (_) {} };
  try { chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch.vrmFile) lireFilePause(); }); } catch (_) {}
  // 29 déc. (<serie-reste>) : la série de l'atelier, relue dans chrome.storage.local (le bilan ne dit « terminée » que si rien ne reste).
  let atelier7 = null;
  const lireAtelier7 = () => { try { chrome.storage.local.get('vrmAtelierRepub', (g) => { void chrome.runtime.lastError; atelier7 = (g && g.vrmAtelierRepub) || null; }); } catch (_) {} };
  lireAtelier7();
  try { chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch.vrmAtelierRepub) { atelier7 = ch.vrmAtelierRepub.newValue || null; try { rendre(); } catch (_) {} } }); } catch (_) {}
  // <repub-une-voix> 30 déc. : carte vue (`data-serie-visible`) ⇒ la page se tait ; sinon, série vivante ⇒ UNE pastille (`U.serieVoix`).
  const carteSerieVue = () => { const b = document.getElementById('vrm-badge'), v = document.getElementById('vrm-travail') || document.getElementById('vrm-travail-gel'); return !!((b && b.hasAttribute('data-serie-visible')) || (v && !v.hidden && v.hasAttribute('data-serie-vue'))); };   // 31 déc. : le voile qui dit déjà la série ⇒ pas la même phrase dans une pastille
  const serieDeA = (a) => !!(atelier7 && Array.isArray(atelier7.ids) && a && a.sorte === 'republier' && !a.formulaire && a.item && atelier7.ids.map(String).includes(String(a.item.id || '')));
  const voixSerie = () => (U.serieVoix && atelier7 ? U.serieVoix(atelier7) : null);
  const serieTexte = (v) => T('sv_pastille', { f: v.f, n: v.n, p: v.phrase });
  try { const ob = new MutationObserver(() => { try { rendre(); } catch (_) {} }); const brancherOb = () => { const b = document.getElementById('vrm-badge'); if (b) { ob.observe(b, { attributes: true, attributeFilter: ['data-serie-visible'] }); return true; } return false; };
    if (!brancherOb()) { const t = setInterval(() => { if (brancherOb()) clearInterval(t); }, 1000); setTimeout(() => clearInterval(t), 60000); } } catch (_) {}
  const pauseBoutonHtml = () => (filePause ? '' : `<button class="vu-btn vu-sec" data-pause-apres${pauseEnVol ? ' disabled' : ''}>${esc(T('q7_pause_apres'))}</button>`);
  const pauseDitHtml = () => (filePause === 'apres' ? `<div class="dit" role="status" data-pause-dit="apres">${esc(T('q7_pause_attente'))}</div>` : filePause === 'oui' ? `<div class="dit" role="status" data-pause-dit="oui">${esc(T('q7_pause_oui'))}</div>` : '');
  // (une modification d'annonce dit la phrase dans SA frise : jamais deux fois)
  const essaiHtml = (a) => { if (modifDe(a)) return ''; const e = a && a.essai; return e && M && M.essaiTxt && Date.now() - Number(e.at || 0) < 10 * 60000 ? `<div class="dit" role="status" data-action-essai="${esc(String(e.quoi || ''))}">${esc(M.essaiTxt(e))}</div>` : ''; };
  const modifHtml = (a) => { const m = modifDe(a); return m ? `<div class="modif" data-modif="${esc(m.sorte)}">${M.friseHtml(m)}<div class="vu-sous" data-modif-temps>${esc(tempsTxt(a, m))}</div></div>` : ''; };
  // L'après : le bilan de la série (avant | après, « Voir sur Vinted » ; ce qui s'est arrêté, en ambre, avec « Reprendre »).
  // Une modification AUTOMATIQUE (baisse par règle, cycle de vie) ne pose pas de bilan à fermer sur Vinted (le panneau et le journal le disent).
  const bilanVu = (a) => !!(M && a && a.modif && a.modif.fin && !a.modif.auto && Array.isArray(a.bilan) && a.bilan.length && !(a.actif && a.enCours));
  let fermeDebut = '', repriseModif = '';
  try { fermeDebut = String(sessionStorage.getItem('vrm_modif_ferme') || ''); } catch (_) {}
  // 29 déc. (Julien : « le bouton fermer ne marche pas ») : le bilan fermé est reconnu par SA clé — le début de l'annonce, sinon
  //    le lot (sorte, compte, début de l'action). Avant : sans `modif.debut`, la clé valait 0 et « Fermer » le rouvrait aussitôt.
  const cleBilan = (a) => String((a && a.modif && Number(a.modif.debut)) || lotDe(a) || '');
  // 5.750 (`publierfrise`) : le DÉPÔT d'une fiche — chaque champ que VRM remplit dans le formulaire de Vinted (en cours, fait),
  //    ce qui reste pour lui (« Vérifie la catégorie »), puis « Valider » (en cours, validé, ou refusé avec SA raison et le geste).
  //    Rendu seulement de l'état posé par le service worker sur SES preuves (`poserDepotAction`) : rien n'est deviné ici.
  const CHAMPS_DEPOT = ['photos', 'categorie', 'titre', 'description', 'marque', 'taille', 'couleurs', 'colis', 'etat', 'prix'];
  const depotDe = (a) => (a && a.sorte === 'deposer' && a.depot && a.item && String(a.depot.id || '') === String(a.item.id || '') ? a.depot : null);
  const depotHtml = (a) => {
    const d = depotDe(a); if (!d) return '';
    const ch = d.champs || {};
    const vus = CHAMPS_DEPOT.filter((k) => ch[k]);
    const lignes = vus.map((k, i) => `<li data-depot-champ="${k}" data-etat="${ch[k] === 'fait' ? 'faite' : 'encours'}" style="--i:${Math.min(i, 8)}"><span class="pu" aria-hidden="true">${ch[k] === 'fait' ? '✓' : ''}</span>${esc(T('d_c_' + k))}</li>`).join('');
    const reste = (d.reste || []).map((x) => `<li data-depot-reste><span class="pu" aria-hidden="true">!</span>${esc(T('d_reste', { quoi: x }))}</li>`).join('');
    const v = d.valider === 'cours' ? `<div class="dv" data-depot-valider="cours"><span class="pu" aria-hidden="true"></span>${esc(T('d_valider_cours'))}</div>`
      : d.valider === 'fait' ? `<div class="dv" data-depot-valider="fait"><span class="pu" aria-hidden="true">✓</span>${esc(T('d_valider_fait'))}</div>`
      : d.valider === 'refus' ? `<div class="dv" data-depot-valider="refus"><span class="pu" aria-hidden="true">!</span><span><b>${esc(T('d_valider_refus'))}</b>${d.raison ? `<small>${esc(d.raison)}</small>` : ''}<small>${esc(T('d_valider_geste'))}</small></span></div>` : '';
    return `<div class="depot" data-depot="${esc(String(d.id))}" data-depot-n="${vus.length}" data-depot-reste-n="${(d.reste || []).length}"><div class="dt">${esc(T('d_titre'))}</div><ol class="dl" aria-label="${esc(T('d_titre'))}">${lignes}</ol>${reste ? `<ul class="dr">${reste}</ul>` : ''}${v}</div>`;
  };
  // <etape-repub-une> : l'étape en cours par la règle commune (vrm-ui.js `etapeRepub`) — les preuves de la paire de l'atelier et
  //    de la frise d'abord, sinon l'étape annoncée ; la carte du panneau et la boîte Tâches lisent la même.
  const etapeUne = (a, rp) => { const it = (a && a.item) || {}, id = String(it.id || '');
    const pa = atelier7 && atelier7.paires && atelier7.paires[id] && atelier7.paires[id].preuves ? atelier7.paires[id].preuves : {};
    const mo = a && a.modif && String(a.modif.id || '') === id ? a.modif : null;
    const pr = Object.assign({}, pa, (mo && mo.preuves) || {});
    return U.etapeRepub ? U.etapeRepub({ preuves: pr, modif: !!mo, repub: rp, id }).i : Math.max(0, Math.min(4, Number(rp && rp.fait) || 0)); };
  // 29 déc. (<repub-dans-panneau>) : la ligne de la pastille — N°, place dans la série, étape PROUVÉE suivante, compte à rebours.
  let agrandiRepub = false;
  function pastilleRepubTexte(a) {
    const it = a.item || {}, n = String(it.num || (numPour === String(it.id || '') ? num : '') || '');
    const rp = a.repub && String(a.repub.id || it.id || '') === String(it.id || '') ? a.repub : null;
    const fait = etapeUne(a, rp), du = rp && Number(rp.du) > Date.now() ? Number(rp.du) : 0;
    const k = ['coffre', 'brouillon', 'supprimee', 'enligne'][Math.min(3, fait)];
    const etape = k === 'enligne' && du ? T('r_enligne_dans', { dans: U.duree(du - Date.now()) }) : T('m3_e_' + k);
    // 30 déc. (Julien : « quand c'est en brouillon et que ça va bientôt être mis en ligne, il faut bien que VRM dise attention à ne
    //    rien toucher ») : l'article nommé, le compte à rebours, et « ne touche à rien, VRM s'en occupe ».
    if (k === 'enligne' && du) { const ti = String(it.titre || '').replace(/\s+/g, ' ').trim(); return [n ? 'N° ' + n : '', ti.length > 28 ? ti.slice(0, 27) + '…' : ti, etape, T('a_touche_rien_court')].filter(Boolean).join(' · '); }
    return [n ? 'N° ' + n : '', T(NOMS[a.sorte] || 'a_republier') + ' ' + compte(a), etape].filter(Boolean).join(' · ');
  }
  setInterval(() => { if ((vue === 'pastille-serie' && carteSerieVue()) || (vue === 'serie-tue' && !carteSerieVue() && (voixSerie() || {}).vivante)) { rendre(); return; } if (vue === 'pastille-serie') { const v = voixSerie(), el = racine.querySelector('[data-action-serie] .t'); if (v && el) { const t = serieTexte(v); if (el.textContent !== t) el.textContent = t; } return; } if (vue !== 'pastille-repub' || !action) return; const el = racine.querySelector('[data-action-repub-pastille] .t'); if (el) { const t = pastilleRepubTexte(action); if (el.textContent !== t) el.textContent = t; } }, 1000);
  const chaineHtml = (a) => {
    if (depotDe(a)) return depotHtml(a);
    if (modifDe(a)) return modifHtml(a);
    const it = a.item || {};
    const rp = a.sorte === 'republier' && a.repub && String(a.repub.id || '') === String(it.id || '') ? a.repub : null;
    if (!rp) return '';
    const fait = etapeUne(a, rp); const du = Number(rp.du) > Date.now() ? Number(rp.du) : 0;
    return `<ol class="chaine" aria-label="${esc(T('r_etapes'))}" data-action-chaine="${fait}">${['coffre', 'brouillon', 'supprimee', 'enligne'].map((k, i) => {
      const etat = i < fait ? 'faite' : i === fait ? 'encours' : 'attente';
      const nom = k === 'enligne' && du ? T('r_enligne_dans', { dans: U.duree(du - Date.now()) }) : k === 'coffre' && i === fait && rp.photos && rp.photos.total > 0 ? `${T('r_coffre')} · ${T('r_photos', { fait: Math.min(rp.photos.fait + 1, rp.photos.total), total: rp.photos.total })}` : T('r_' + k);
      return `<li data-etape="${k}" data-etat="${etat}"${k === 'enligne' && du ? ` data-action-enligne="${du}"` : ''}><span class="pu" aria-hidden="true">${etat === 'faite' ? '✓' : ''}</span>${esc(nom)}</li>`; }).join('')}</ol>`;
  };
  const numDe = (it) => (num && numPour === String(it.id || '') ? U.etiquette(num, true) : (it.num ? U.etiquette(it.num, true) : ''));
  // 5.423 : le temps écoulé de la modification en cours, chaque seconde (rien d'autre n'est redessiné).
  setInterval(() => { if (vue !== 'plein' || !action) return; const m = modifDe(action), tp = racine.querySelector('[data-modif-temps]'); if (m && tp) { const t = tempsTxt(action, m); if (tp.textContent !== t) tp.textContent = t; } }, 1000);
  // 5.455.4 (Julien, 27 nov. : « le chronomètre ne marche pas ») : UNE horloge, toujours là, qui avance CHAQUE compte à rebours
  //    affiché (`data-action-dans`), quel que soit le dessin qui l'a posé (vue complète, mise à jour sur place `majPlein`, étape
  //    des favoris). Avant : un minuteur attaché à UN élément, perdu dès qu'une mise à jour sur place le remplaçait.
  let horlogeRelue = 0;
  function tourHorloge() {
    let l = []; try { l = [...racine.querySelectorAll('[data-action-dans]')]; } catch (_) { l = []; }
    let echu = 0;
    for (const el of l) { const t = Number(el.getAttribute('data-action-dans')); if (!(t > 0)) continue; if (t <= Date.now()) { echu = Math.max(echu, t); continue; } const x = T(el.getAttribute('data-dans-cle') || 'a_ensuite', { dans: U.duree(t - Date.now()) }); if (el.textContent !== x) el.textContent = x; }
    // 5.473 : le compte à rebours de la reprise d'une pause (Vinted, plafond) ; à l'heure, « reprise… » et l'état est relu.
    let lr = []; try { lr = [...racine.querySelectorAll('[data-action-reprise]')]; } catch (_) { lr = []; }
    for (const el of lr) { const t = Number(el.getAttribute('data-action-reprise')); if (!(t > 0)) continue; if (t <= Date.now()) { echu = Math.max(echu, t); const x = T('fp_reprise'); if (el.textContent !== x) el.textContent = x; continue; } const x = T('fp_dans', { dans: U.duree(t - Date.now()) }); if (el.textContent !== x) el.textContent = x; }
    // 30 déc. <fv30> : la barre du prochain envoi se vide jusqu'à son heure (le délai tiré au hasard par le fond, jamais inventé ici).
    try { for (const el of racine.querySelectorAll('[data-fv30-a]')) { const fin = Number(el.getAttribute('data-fv30-a')), de = Number(el.getAttribute('data-fv30-de')); const i = el.querySelector('i'); if (i && fin > de) i.style.transform = `scaleX(${Math.max(0, Math.min(1, (fin - Date.now()) / (fin - de))).toFixed(4)})`; } } catch (_) {}
    if (echu && echu !== horlogeRelue) { horlogeRelue = echu; lire(); }
  }
  function minuter() { if (minuteur == null) minuteur = setInterval(tourHorloge, 1000); tourHorloge(); }
  // Un pas de plus (le compteur, la barre, l'article, la suite) : SUR PLACE, rien n'est démonté.
  function majPlein(a) {
    const it = a.item || {};
    const c = racine.querySelector('[data-action-fait]');
    if (c) { const t = compte(a); if (c.textContent !== t) c.textContent = t; c.setAttribute('data-action-fait', String(Number(a.fait) || 0)); c.setAttribute('data-action-total', String(Number(a.total) || 0)); }
    const br = racine.querySelector('.droite .vu-barre');
    if (br) { const pc = a.total > 0 ? Math.max(0, Math.min(100, 100 * (Number(a.fait) || 0) / Number(a.total))) : 0; br.setAttribute('aria-valuenow', String(Math.round(pc))); const i = br.querySelector('i'); if (i) i.style.width = pc + '%'; }
    { const sg = racine.querySelector('.droite .vu-segs'), h = segsHtml(a); if (sg && h && sg.outerHTML !== h) { const d = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html'); sg.replaceWith(d.body.firstElementChild); } }
    const ph = racine.querySelector('[data-action-item]');
    const cleItem = String(it.id || '') + '|' + (numDe(it) ? 'n' : '');
    if (ph && ph.getAttribute('data-cle') !== cleItem) { const d = new DOMParser().parseFromString('<body>' + photoHtml(it, numDe(it)) + '</body>', 'text/html'); ph.replaceChildren(...Array.from(d.body.childNodes)); ph.setAttribute('data-action-item', String(it.id || '')); ph.setAttribute('data-cle', cleItem); }
    const ti = racine.querySelector('[data-action-ti]');
    if (ti) { const t = it.titre || ''; if (ti.textContent !== t) ti.textContent = t; ti.hidden = !t; }
    const su = racine.querySelector('[data-action-suite]');
    if (su) { const h = suiteHtml(a); if (su.getAttribute('data-h') !== h) { const d = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html'); su.replaceChildren(...Array.from(d.body.childNodes)); su.setAttribute('data-h', h); } }
    // 5.750 : la liste du dépôt, sur place (remplacée seulement si un champ change d'état).
    if (depotDe(a)) {
      const h = depotHtml(a), cur = racine.querySelector('.depot');
      if (!cur || cur.getAttribute('data-h') !== h) { const dd = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html'); const el = dd.body.firstElementChild; el.setAttribute('data-h', h); if (cur) cur.replaceWith(el); else if (su) su.after(el); }
    }
    // 5.423 : la frise de la modification, sur place (remplacée seulement si une étape change ; le temps, chaque seconde).
    if (modifDe(a)) {
      const m = modifDe(a), h = M.friseHtml(m), fr = racine.querySelector('.modif .vu-frise');
      if (!fr || fr.outerHTML !== h) { const d = new DOMParser().parseFromString('<body>' + modifHtml(a) + '</body>', 'text/html'); const el = d.body.firstElementChild; const cur = racine.querySelector('.modif'); if (cur) cur.replaceWith(el); else if (su) su.after(el); }
      const tp = racine.querySelector('[data-modif-temps]'); if (tp) tp.textContent = tempsTxt(a, m);
    } else
    // 5.408 : la chaîne des étapes suit la paire en cours, sur place (remplacée seulement si elle change).
    { const h = chaineHtml(a), ch = racine.querySelector('.chaine'), cur = ch ? ch.outerHTML : '';
      if (h !== cur) { if (!h) { if (ch) ch.remove(); } else { const d = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html'); const el = d.body.firstElementChild;
        if (ch) ch.replaceWith(el); else if (su) su.after(el); } } }
    const sv = racine.querySelector('[data-action-suiv]');
    if (sv) { const h = suivantsHtml(a); if (sv.getAttribute('data-h') !== h) { const d = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html'); sv.replaceChildren(...Array.from(d.body.childNodes)); sv.setAttribute('data-h', h); sv.setAttribute('data-action-suivants', String((a.suivants || []).slice(0, 3).length)); sv.hidden = !h; } }
    { const ez = racine.querySelector('[data-essai-zone]'); if (ez) { const h = essaiHtml(a); if (ez.getAttribute('data-h') !== h) { const d = new DOMParser().parseFromString('<body>' + h + '</body>', 'text/html'); ez.replaceChildren(...Array.from(d.body.childNodes)); ez.setAttribute('data-h', h); } } }   // 5.433 : la phrase d'un nouvel essai, sur place
    const ar = racine.querySelector('[data-arreter]');
    if (ar) { const t = arretDemande ? T('c_arret_en_cours') : T('c_tout_arreter'); if (ar.textContent !== t) ar.textContent = t; }
    minuter();
  }
  // ══ 5.440 — LA FENÊTRE DES MESSAGES AUX FAVORIS (lignes de la file + étape en mots simples) ═════════════════════════
  const favLignes = (a) => (a && a.sorte === 'favoris' && Array.isArray(a.lignes) && a.lignes.length ? a.lignes.slice(0, 15) : null);
  const ETAPES_FAV = { autorisation: 'fa_e_preparation', cloche: 'fa_e_cloche', conversation: 'fa_e_conversation', verification: 'fa_e_verification', historique: 'fa_e_verification', attente_offre: 'fa_e_offre', offre: 'fa_e_offre', ecriture: 'fa_e_ecriture', envoi: 'fa_e_envoi', confirmation: 'fa_e_envoye' };
  const RAISONS_FAV = ['meme_acheteur', 'annonce_indisponible', 'article_vendu', 'favori_trop_ancien', 'notification_pas_trouvee', 'conversation_deja_contactee', 'conversation_existante', 'offre_sous_plancher', 'conversation_refusee', 'filtre', 'element_introuvable', 'identite_non_confirmee', 'fil_non_relu', 'destinataire_different', 'article_different', 'variable_manquante', 'onglet_vinted', 'compte_vinted_different', 'compte_vinted_absent', 'pause_vinted', 'vinted_robot', 'texte_refuse', 'telephone_a_verifier', 'texte_interdit', 'offre_refusee', 'offre_prix_inconnu', 'quota_extension', 'tout_arrete', 'autorisation_expiree', 'creation_non_confirmee', 'reponse_inconnue', 'offre_incertaine', 'offre_apres_message', 'historique_non_verifie', 'vrm_attend', 'offre_sans_plancher', 'vrm_muet', 'exclu', 'sous_prix_mini', 'offre_garde_prix'];
  // 5.554 (Julien, 5 déc.) : un favori SAUTÉ parce que la conversation avec CET acheteur existait déjà (raison posée par le
  //    fond, lue de la conversation ou du registre « jamais deux fois » — jamais du titre) se dit « Déjà contacté » : un fait,
  //    pas un saut. Compté à part (« 1 déjà contacté »), jamais dans « sauté ».
  const RAISONS_DEJA_FAV = ['conversation_deja_contactee', 'conversation_existante'];
  const dejaFav = (x) => !!x && (x.etat === 'saute' || x.etat === 'pas') && RAISONS_DEJA_FAV.includes(String(x.r || ''));
  const pl = (n, un, plusieurs) => T(Number(n) === 1 ? un : plusieurs, { n: Number(n) || 0 });
  function favCompte(l) {
    const c = { envoye: 0, deja: 0, saute: 0, pas: 0, verifier: 0, annule: 0, reste: 0 };
    for (const x of l) { if (x.etat === 'envoye') c.envoye++; else if (dejaFav(x)) c.deja++; else if (x.etat === 'saute') c.saute++; else if (x.etat === 'pas') c.pas++; else if (x.etat === 'verifier') c.verifier++; else if (x.etat === 'annule') c.annule++; else c.reste++; }
    return c;
  }
  const ATTENTES_FAV = { tout_arrete: 'fa_e_att_tout_arrete', reseau: 'fa_e_att_reseau', autre_compte: 'fa_e_att_autre_compte', onglet: 'fa_e_att_onglet', vrm: 'fa_e_att_vrm', garde: 'fa_e_att_garde', vrm_attend: 'fa_r_vrm_attend' };
  // ══ 5.473 (Julien, 1er déc. : « c'est quoi la pause ») — LA PAUSE DITE EN CLAIR ══════════════════════════════════════
  //  Une attente qui retient la file a UNE cause, telle que le fond l'a posée (jamais devinée) : Vinted a refusé (429/403 :
  //  `pauseVintedJusqua` + `pauseVintedCause`), un plafond (l'heure de TA cadence, 15/h au plus ; les actions de l'heure ; le
  //  jour : `quoi`), ou TA pause (« Pause » de la file). Visible : UNE phrase (≤ 8 mots) et « Rien n'est perdu · reprise
  //  seule à 10:15 · dans 13 min » (compte à rebours vivant) ; le détail sous « Pourquoi ? ». Pendant une pause qu'il n'a
  //  pas posée, aucun bouton « Pause » n'est montré (il semblait l'avoir causée).
  const hm = (t) => { try { return new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  const PLAFONDS_FAV = { sorte: 'fp_h_sorte', heure: 'fp_h_heure', jour: 'fp_h_jour' };
  function pauseDe(a) {
    if (!a || a.sorte !== 'favoris') return null;
    if (a.attente === 'pause') { const c = a.pauseVintedCause && typeof a.pauseVintedCause === 'object' ? a.pauseVintedCause : {}; return { k: 'vinted', j: Number(a.pauseVintedJusqua) || 0, statut: Number(c.statut) || 0, quoi: String(c.quoi || ''), minutes: Number(c.minutes) || 0, req: c.req && c.req.c ? `${String(c.req.m || '')} ${String(c.req.h || '')} ${String(c.req.c || '')}`.trim() : '' }; }
    if (filePause === 'oui') return { k: 'toi', j: 0 };
    if (!a.enCours && Number(a.prochain) > Date.now() && PLAFONDS_FAV[String(a.quoi || '')]) return { k: String(a.quoi), j: Number(a.prochain) };
    return null;
  }
  function favPauseHtml(a) {
    const p = pauseDe(a);
    if (!p) return '';
    // ⚠️ 5.554 (Julien, 5 déc. : « le texte c'est trop long », puis « même pas de texte explicatif ») : la pause se dit en
    //    DONNÉES seulement — « ⏸ Pause Vinted · 429 », « Reprise 11:36 · dans 13 min » ; la cause, la requête refusée et le
    //    palier passent dans l'infobulle (`title`, lue aussi par le lecteur d'écran), plus aucun « Pourquoi ? » visible.
    const titre = p.k === 'vinted' ? T('fp_t_vinted') : p.k === 'toi' ? T('fp_t_toi') : T('fp_t_' + p.k, { n: Number(a && a.limite) > 0 ? Number(a.limite) : 15 });   // 5.564 : SA limite
    const vivant = p.j > Date.now();
    const sous = p.k === 'toi' ? '' : vivant ? T('fp_s_h', { h: hm(p.j) }) : T('fp_reprise');
    const pq = [];
    if (p.k === 'vinted') {
      const code = p.statut === 429 ? T('fp_code_429') : p.statut === 403 ? T('fp_code_403') : '';
      pq.push(T(p.quoi === 'favoripage' ? 'fp_pq_page' : p.quoi === 'favori' ? 'fp_pq_envoi' : 'fp_pq_autre', { code: code || T('fp_code_inconnu') }));   // 5.476 : refusé à la PAGE pendant un favori
      if (p.req) pq.push(T('fp_pq_req', { r: p.req }));   // 5.475 : QUELLE demande Vinted a refusée (forme, jamais un identifiant)
      pq.push(T('fp_pq_palier', { m: p.minutes || 15 }));
    } else if (p.k === 'toi') pq.push(T('fp_pq_toi'));
    else pq.push(T('fp_pq_' + p.k));
    pq.push(T('fp_pq_rien_perdu'));
    const info = pq.join(' ');
    const code = p.k === 'vinted' ? (p.statut > 0 ? String(p.statut) : '?') : '';
    return `<div class="fav-pause" role="status" tabindex="0" title="${esc(info)}" aria-label="${esc([titre, code, sous].filter(Boolean).join(' · ') + '. ' + info)}" data-fav-pause-info="${esc(info)}" data-fav-pause="${esc(p.k)}"${p.k === 'vinted' ? ` data-fav-pause-cause="${p.statut}" data-fav-pause-quoi="${esc(p.quoi)}"${p.req ? ` data-fav-pause-req="${esc(p.req)}"` : ''}` : ''}${p.j ? ` data-fav-pause-jusqua="${p.j}"` : ''}>`
      + `<span class="fp-i" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/></svg></span>`
      + `<div class="fp-t" aria-hidden="true"><b data-fav-pause-titre>${esc(titre)}</b>${sous ? `<span class="fp-s"><span class="fp-h">${esc(sous)}</span>${vivant ? `<i>·</i><span data-action-reprise="${p.j}">${esc(T('fp_dans', { dans: U.duree(p.j - Date.now()) }))}</span>` : ''}</span>` : ''}</div>`
      + (code ? `<span class="fp-c" aria-hidden="true" data-fav-pause-code="${esc(code)}">${esc(code)}</span>` : '') + '</div>';
  }
  function favEtapeHtml(a) {
    // 5.450 : Vinted a demandé une pause (429) ⇒ jamais « En attente du prochain favori ».
    // 5.473 : la ligne dit seulement « En pause · rien ne part » ; la cause et l'heure sont dans le bloc de la pause (`favPauseHtml`).
    if (a.attente === 'pause' || pauseDe(a)) return `<div class="fav-etape" role="status" data-fav-etape="${a.attente === 'pause' ? 'pause-vinted' : 'pause-' + esc(pauseDe(a).k)}"><span class="pu" aria-hidden="true"></span><span>${esc(T('fp_l_pause'))}</span></div>`;
    // 5.453.1 (Julien, 25 nov. : « il n'y a plus personne », sans un mot) : une file RETENUE par une garde le dit, avec le geste
    //    à faire — jamais « En attente du prochain favori » pendant qu'elle ne peut pas partir.
    if (ATTENTES_FAV[String(a.attente || '')] && !a.enCours) return `<div class="fav-etape" role="status" data-fav-etape="retenue" data-fav-attente="${esc(String(a.attente))}"><span class="pu" aria-hidden="true"></span><span>${esc(T(ATTENTES_FAV[String(a.attente)]))}</span></div>`;
    const cours = Number(a.prochain) > Date.now() && !a.enCours ? Number(a.prochain) : 0;
    if (cours) return `<div class="fav-etape" role="status" data-fav-etape="attente"><span class="pu" aria-hidden="true"></span><span data-action-dans="${cours}">${esc(T('a_ensuite', { dans: U.duree(cours - Date.now()) }))}</span></div>`;
    const k = ETAPES_FAV[String(a.etapeFav || '')] || (a.enCours ? 'fa_e_preparation' : 'fa_e_attente');
    const nom = String(a.etapeFav || (a.enCours ? 'autorisation' : 'attente'));
    return `<div class="fav-etape" role="status" data-fav-etape="${esc(nom)}"><span class="pu" aria-hidden="true"></span><span>${esc(T(k))}</span></div>`;
  }
  // 5.473 : les lignes d'un MÊME article dans le même état (trois acheteurs d'une même paire) en UNE rangée « ×3 », avec
  //    « avec offre » quand une offre est partie ; pendant une pause, ce qui attend porte « En pause » (jamais « En attente »).
  function favGroupes(l, enPause) {
    const out = [], par = new Map();
    for (const x of l) {
      let e = dejaFav(x) ? 'deja' : ['envoye', 'saute', 'pas', 'verifier', 'cours', 'attente', 'annule'].includes(x.etat) ? x.etat : 'attente';
      if (enPause && e === 'attente') e = 'pause';
      const k = String(x.id || '') + '|' + e + '|' + String(x.r || '');
      const g = par.get(k);
      if (g && x.id) { g.n++; if (x.offre) g.offre++; continue; }
      const n = { x, e, n: 1, offre: x.offre ? 1 : 0 }; out.push(n); if (x.id) par.set(k, n);
    }
    return out;
  }
  const favOuverts = new Set();   // 5.583 : les lignes touchées (la raison montrée), gardées d'un rendu à l'autre
  // 29 déc. (<fv29>) : la ligne qui devient « envoyé » fait sauter sa pastille UNE fois (mouvement réduit : un fondu de 200 ms).
  const favEtatsVus = new Map(), favPop = new Map();
  function favLigneHtml(g) {
    const x = g.x, e = g.e, idL = String(x.id || ''), avant = favEtatsVus.get(idL);
    if (avant && avant !== 'envoye' && e === 'envoye') favPop.set(idL, Date.now() + 900);
    favEtatsVus.set(idL, e);
    const pop = Number(favPop.get(idL)) > Date.now();
    const raison = e === 'deja' ? T('fa_l_deja') : x.r && RAISONS_FAV.includes(x.r) && !['envoye', 'cours', 'attente', 'pause'].includes(e) ? T('fa_r_' + x.r) : '';
    // 30 déc. <fv30> : seul ⇒ À QUI et l'offre FAITE (« camille.b · offre 57 € ») ; le message relu sous la ligne.
    const seul = g.n === 1, quiL = seul && x.pseudo ? String(x.pseudo) : '', pxL = seul && Number(x.px) > 0 ? T('fv30_offre') + ' ' + fv30Euros(x.px) : '';
    const sous = [g.n > 1 ? T('fp_personnes', { n: g.n }) : '', pxL || (g.offre ? T(g.offre === g.n ? 'fp_avec_offre' : 'fp_avec_offre_n', { n: g.offre }) : ''), raison].filter(Boolean).join(' · ');
    const msgL = seul && e === 'envoye' && typeof x.msg === 'string' && x.msg.trim() ? x.msg : '';
    const lab = T(e === 'pause' ? 'fp_l_pause' : 'fa_l_' + e);
    return `<li class="fav-l" data-e="${e}" data-fav-ligne="${esc(x.id || '')}" data-fav-n="${g.n}"${favOuverts.has(String(x.id || '')) ? ' data-ouvert' : ''}${pop ? ' data-pop' : ''}>${vinted(x.photo) ? `<img src="${esc(x.photo)}" alt="" referrerpolicy="no-referrer" decoding="async" loading="lazy">` : '<span class="ph" aria-hidden="true"></span>'}`
      + `<span class="lw"><span class="lt"><span class="ltt">${esc(x.titre || T('fa_article'))}</span>${g.n > 1 ? ` <span class="fx" data-fav-fois="${g.n}">×${g.n}</span>` : ''}</span>${sous || quiL ? `<span class="lr"${raison ? ` data-fav-raison="${esc(x.r)}"` : ''}>${quiL ? `<span class="fv30-qq" data-fv30-qui-l="${esc(quiL)}">${esc(quiL)}</span>${sous ? ' · ' : ''}` : ''}${esc(sous)}</span>` : ''}${msgL ? `<span class="fv30-lm" data-fv30-msg-l>${esc(msgL)}</span>` : ''}</span>`
      + `<span class="fav-e" data-e="${e}" title="${esc(lab)}" aria-label="${esc(lab)}" role="img">${e === 'envoye' && Number(x.at) > 0 ? `<span class="h" aria-hidden="true">${esc(hm(Number(x.at)))}</span>` : ''}<span class="lab">${esc(lab)}</span></span></li>`;
  }
  // ⚠️ 5.517 (Julien, 3 déc., capture : une vignette grise vide et « Article » pendant l'arrêt) : l'article montré est celui que le
  //    fond a posé (`a.item`) s'il est CONNU (titre ou photo) ; sinon celui de la rangée en cours, puis de la première qui attend
  //    (même file, même identifiant). Rien de connu ⇒ ni vignette vide ni « Article » : seule l'étape est dite.
  function favArticle(a, l) {
    const it = a.item || {};
    if (it.titre || vinted(it.photo)) return it;
    const x = (l || []).find((y) => y.etat === 'cours' && (y.titre || vinted(y.photo))) || (l || []).find((y) => (y.etat === 'attente' || !y.etat) && (y.titre || vinted(y.photo)));
    return x ? { id: String(x.id || ''), titre: String(x.titre || ''), photo: vinted(x.photo) ? x.photo : '' } : { id: String(it.id || '') };
  }
  // La fin, dite selon SA cause (jamais « terminé » pour un arrêt).
  const finTitreFav = (a) => { const r = String((a.fin && a.fin.raison) || 'fini'); return r === 'fini' ? 'fa_fin' : r === 'arret' || r === 'tout_arrete' ? 'fa_fin_arret' : r === 'travail_ferme' ? 'fa_fin_onglet' : 'fa_fin_interrompu'; };
  // 5.583 (Julien, 8 déc. : « l'envoi automatique mieux ») : le reste et l'heure de fin ESTIMÉE (publiés par le fond), en chiffres.
  function finEstHtml(a) {
    const n = Number(a && a.reste), t = Number(a && a.finEstimee);
    if (!(n > 0) || !(t > Date.now() - 60000)) return '';
    const lab = T('fa_reste_fin', { n, h: hm(t) });
    return `<span class="fc-fin" data-fav-reste="${n}" data-fav-fin-estimee="${t}" title="${esc(lab)}" aria-label="${esc(lab)}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg><span aria-hidden="true">${n} · ~${esc(hm(t))}</span></span>`;
  }
  function favHtml(a, fin) {
    const l = favLignes(a), c = favCompte(l), it = favArticle(a, l), total = l.length, enPause = !fin && !!pauseDe(a);
    const faits = c.envoye + c.deja + c.saute + c.pas + c.verifier, pc = total ? 100 * faits / total : 0;
    const arret = fin && a.fin && a.fin.raison !== 'fini';
    // 5.440.1 (Julien, 23 nov. : « 1 sauté » ici, « 1 refusé » / « 1 pas envoyé » au panneau pour le MÊME favori, « 2 non envoyés »
    //    pour deux favoris qui attendent) : UN mot par état, le même partout — envoyé · pas envoyé · sauté · à vérifier · en attente.
    const nb = (n, un, plus) => `<span><b>${n}</b>${esc(pl(n, un, plus).replace(/^\d+\s*/, ''))}</span>`;
    // 30 déc. <fv30> : le compteur « envoyés » monte d'un cran quand un favori de plus est relu (une fois) ; « Aujourd'hui » sous les chiffres.
    const tic = fv30Vus.envoye >= 0 && c.envoye > fv30Vus.envoye; fv30Vus.envoye = c.envoye;
    const j = a.jour && typeof a.jour === 'object' ? a.jour : null;
    const jourH = j ? `<div class="fv30-jour" data-fv30-jour-envoyes="${Number(j.envoyes) || 0}" data-fv30-jour-sautes="${Number(j.sautes) || 0}" data-fv30-jour-deja="${Number(j.deja) || 0}"><span>${esc(T('fv30_jour'))}</span><span><b>${Number(j.envoyes) || 0}</b> ${esc(pl(j.envoyes, 'fa_envoye_1', 'fa_envoye_n').replace(/^\d+\s*/, ''))}</span><span aria-hidden="true">·</span><span><b>${Number(j.sautes) || 0}</b> ${esc(pl(j.sautes, 'fa_saute_1', 'fa_saute_n').replace(/^\d+\s*/, ''))}</span>${Number(j.deja) > 0 ? `<span aria-hidden="true">·</span><span><b>${Number(j.deja)}</b> ${esc(pl(j.deja, 'fa_deja_1', 'fa_deja_n').replace(/^\d+\s*/, ''))}</span>` : ''}</div>` : '';
    // 5.473 : « 3 sur 6 envoyés » (une fois), puis seulement ce qui n'est pas zéro — jamais « 0 pas envoyés », jamais « en attente »
    //    (c'est le reste de « sur 6 »). Les marques `data-fav-*` gardent tous les nombres.
    const chiffres = `<div class="fav-chiffres" data-fav-envoyes="${c.envoye}" data-fav-pas="${c.pas}" data-fav-sautes="${c.saute}" data-fav-deja="${c.deja}" data-fav-restants="${c.reste}" data-fav-annules="${c.annule}" data-fav-verifier="${c.verifier}"><span class="fc-p"><b${tic ? ' data-tic' : ''}>${c.envoye}</b> ${esc(T('fp_sur_envoyes', { t: total }))}</span>${c.pas ? nb(c.pas, 'fa_pas_1', 'fa_pas_n') : ''}${c.deja ? `<span class="fc-deja" data-fav-deja-n="${c.deja}">${nb(c.deja, 'fa_deja_1', 'fa_deja_n').replace(/^<span>|<\/span>$/g, '')}</span>` : ''}${c.saute ? nb(c.saute, 'fa_saute_1', 'fa_saute_n') : ''}${c.verifier ? nb(c.verifier, 'fa_verif_1', 'fa_verif_n') : ''}${c.annule ? nb(c.annule, 'fa_annule_1', 'fa_annule_n') : ''}</div>`;
    const tete = `<div class="fav-h"><span class="vu-point"${fin ? (arret ? ' data-k="arrete"' : '') : ''}></span><span class="t">${esc(T('f_titre'))}</span>${fin ? '' : `<button class="vu-lien" data-reduire>${esc(T('a_reduire'))}</button>`}</div>`;
    const liste = `<ol class="fav-liste" aria-label="${esc(T('fa_liste'))}" data-fav-lignes="${total}">${favGroupes(l, enPause).map(favLigneHtml).join('')}</ol>`;
    if (fin) {
      return `<div class="voile fav" data-action-fav-fin="${esc((a.fin && a.fin.raison) || 'fini')}" role="dialog" aria-modal="true" aria-label="${esc(T('f_titre'))}"><div class="boite vu-coque vu-sur-coque fav">${tete}`
        + `<div class="fav-fin-t" role="status"${a.fin && /^(local_saute|locaux_suite)$/.test(String(a.fin.code || "")) ? ` title="${esc(U.raisonFileFav(a.fin))}"` : ''}>${esc(T(finTitreFav(a)))}</div>${a.fin && /^(local_saute|locaux_suite)$/.test(String(a.fin.code || "")) ? `<span class="vu-lu-seul" data-fav-fin-raison="${esc(a.fin.code)}">${esc(U.raisonFileFav(a.fin))}</span>` : ''}<div class="fav-prog">${chiffres}${jourH}</div>${liste}`
        + `<div class="gestes seul"><button class="vu-btn vu-arret" data-fav-fermer>${esc(T('m3_fermer'))}</button></div></div></div>`;
    }
    // 5.473 : UN plein au plus — « Reprendre » quand C'EST SA pause ; sinon « Mettre en pause » et « Tout arrêter », secondaires.
    //    Pendant une pause qu'il n'a pas posée (Vinted, plafond), pas de « Pause » : seulement « Tout arrêter ».
    const p0 = pauseDe(a), parAutre = !!p0 && p0.k !== 'toi';
    // ⚠️ 5.520 (Julien, 3 déc. : « pas de bouton redémarrer ») : plus jamais d'attente « Tout arrêter » — le fond FINIT l'envoi,
    //    et son « Envoyer » suivant part toujours. Plus de « Reprendre l’envoi » (5.517).
    const gestes = filePause === 'oui' ? `<button class="vu-btn vu-plein" data-fav-reprendre>${esc(T('a_reprendre'))}</button>`
      : parAutre || SUR_VC ? '' : `<button class="vu-btn vu-sec" data-pause-apres${pauseEnVol || filePause === 'apres' ? ' disabled' : ''}><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/></svg>${esc(filePause === 'apres' ? T('fa_pause_apres') : T('fp_mettre_pause'))}</button>`;
    return `<div class="voile fav" data-action-plein data-action-fav data-lot="${esc(lotDe(a))}" role="dialog" aria-modal="true" aria-label="${esc(T('f_titre'))}"><div class="boite vu-coque vu-sur-coque fav">${tete}`
      + favCoursHtml(a, it)
      + `${favPauseHtml(a)}<div class="fav-prog">${chiffres}${jourH}${finEstHtml(a)}${total && U.segs ? U.segs(total - (Number(c.reste) || 0), total) : ''}${total ? U.barre(pc) : ''}</div>${liste}`
      + `<div data-essai-zone>${essaiHtml(a)}</div>`
      + `<div class="gestes${gestes ? '' : ' seul'}">${gestes}<button class="vu-btn vu-sec" data-arreter>${esc(arretDemande ? T('c_arret_en_cours') : T('c_tout_arreter'))}</button></div>`
      + `</div></div>`;   // 5.554 (« même pas de texte explicatif ») : plus de phrase « La page Vinted est bloquée… » en pied
  }
  // L'article en cours : la vignette et le titre seulement s'ils sont connus (5.517).
  // 30 déc. <fv30> : et À QUI (initiale + pseudo, par SA notification), l'offre FAITE (lue au registre : prix → offre), le message qui
  //    s'écrit (trois points, étapes « écriture » / « envoi »), puis la bulle du message PARTI ET RELU (« confirmation » : son texte tel
  //    qu'il est parti) avec ✓ ; entre deux favoris, le prochain envoi et sa barre. Une entrée glisse UNE fois par favori (sa notification).
  const fv30Vus = { cle: '', bulle: '', offre: '', envoye: -1, saute: '' }, fv30Attente = new Map();
  const fv30Euros = (v) => { const n = Number(v); if (!(n > 0)) return ''; try { return n.toLocaleString(U.locale ? U.locale() : undefined, { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); } catch (_) { return n + ' €'; } };
  function fv30Ligne(a, it) {
    const n = String(it.n || ''); if (!n) return null;
    const items = Array.isArray(a.lignes) ? a.lignes : [];
    return items.find((x) => x && x.n === n) || null;
  }
  function favCoursHtml(a, it) {
    const n = numDe(it), ph = vinted(it.photo) || n, cle = String(it.n || it.id || '');
    const entre = !!cle && cle !== fv30Vus.cle; if (entre) { fv30Vus.cle = cle; fv30Vus.bulle = ''; fv30Vus.offre = ''; }
    const lg = fv30Ligne(a, it) || (Array.isArray(a.lignes) ? a.lignes.find((x) => x && x.etat === 'cours' && String(x.id) === String(it.id || '')) : null) || {};
    const qui = String(it.pseudo || lg.pseudo || '').trim();
    const prix = Number(it.prix || lg.prix) || 0, px = Number(lg.px) || 0;
    const pct = prix > 0 && px > 0 && px < prix ? Math.round(100 * (prix - px) / prix) : 0;
    const kOffre = px ? cle + ':' + px : ''; const offreNeuve = !!kOffre && kOffre !== fv30Vus.offre; if (offreNeuve) fv30Vus.offre = kOffre;
    const prixH = px && prix ? `<span class="fv30-px"${offreNeuve ? ' data-entre' : ''} data-fv30-prix="${prix}" data-fv30-offre="${px}"><s>${esc(fv30Euros(prix))}</s> → <span class="fv30-o">${esc(fv30Euros(px))}</span>${pct ? ` <small>(−${pct} %)</small>` : ''}</span>` : px ? `<span class="fv30-px" data-fv30-offre="${px}">${esc(T('fv30_offre'))} <span class="fv30-o">${esc(fv30Euros(px))}</span></span>` : prix ? `<span class="fv30-px" data-fv30-prix="${prix}">${esc(fv30Euros(prix))}</span>` : '';
    const quiH = qui || prixH ? `<div class="fv30-qui" data-fv30-qui="${esc(qui)}">${qui ? `<span class="fv30-av" aria-hidden="true">${esc(qui.charAt(0))}</span><span>${esc(T('fv30_pour', { q: '\u0001' })).replace('\u0001', `<b>${esc(qui)}</b>`)}</span>` : ''}${qui && prixH ? '<span aria-hidden="true">·</span>' : ''}${prixH}</div>` : '';
    // Le fil : ce qui s'écrit, puis ce qui est PARTI (relu). Rien d'autre (jamais un texte prévu).
    const etape = String(a.etapeFav || ''), relu = lg.etat === 'envoye' && typeof lg.msg === 'string' && lg.msg.trim();
    let fil = '';
    if (relu) {
      const kB = cle + ':ok'; const bNeuve = kB !== fv30Vus.bulle; if (bNeuve) fv30Vus.bulle = kB;
      fil = `<div class="fv30-fil" data-fv30-fil="relu"><div class="fv30-bulle"${bNeuve ? ' data-entre' : ''} data-fv30-bulle>${esc(lg.msg)}</div><span class="fv30-ok"${bNeuve ? ' data-entre' : ''} role="status"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>${esc(T('fv30_relu'))}${Number(lg.at) > 0 ? ' · ' + esc(hm(Number(lg.at))) : ''}</span></div>`;
    } else if (a.enCours && (etape === 'ecriture' || etape === 'envoi')) {
      const kB = cle + ':ecrit'; const bNeuve = kB !== fv30Vus.bulle; if (bNeuve) fv30Vus.bulle = kB;
      fil = `<div class="fv30-fil" data-fv30-fil="ecrit"><div class="fv30-bulle"${bNeuve ? ' data-entre' : ''} aria-hidden="true"><span class="fv30-points"><i></i><i></i><i></i></span></div><span class="fv30-ecrit" role="status">${esc(qui ? T('fv30_ecrit', { q: qui }) : T('fv30_ecrit_anon'))}</span></div>`;
    }
    // Entre deux favoris : le prochain envoi, sa barre (le délai tiré au hasard par le fond).
    const cours = Number(a.prochain) > Date.now() && !a.enCours && !pauseDe(a) && !ATTENTES_FAV[String(a.attente || '')] ? Number(a.prochain) : 0;
    let compte = '';
    if (cours) {
      if (!fv30Attente.has(cours)) { fv30Attente.clear(); fv30Attente.set(cours, Date.now()); }
      const de = fv30Attente.get(cours), f = cours > de ? Math.max(0, Math.min(1, (cours - Date.now()) / (cours - de))) : 0;
      compte = `<div class="fv30-compte" data-fv30-prochain="${cours}"><div class="fv30-l"><span data-action-dans="${cours}" data-dans-cle="fv30_prochain">${esc(T('fv30_prochain', { dans: U.duree(cours - Date.now()) }))}</span><small>${esc(T('fv30_hasard'))}</small></div><div class="fv30-barre" data-fv30-a="${cours}" data-fv30-de="${de}" aria-hidden="true"><i style="transform:scaleX(${f.toFixed(4)})"></i></div></div>`;
    }
    const etapeH = cours ? '' : favEtapeHtml(a);
    // Le favori SAUTÉ dit pourquoi, sur la carte (la raison du fond, jamais devinée) ; aucune bulle pour lui.
    const eL = lg && lg.etat ? (dejaFav(lg) ? 'deja' : String(lg.etat)) : '';
    const sauteH = !a.enCours && ['deja', 'saute', 'pas'].includes(eL) ? `<div class="fv30-saute" data-fv30-saute="${esc(eL)}"${cle + ':s' !== fv30Vus.saute ? ' data-entre' : ''} role="status"><span aria-hidden="true">${eL === 'pas' ? '✕' : '↷'}</span><b>${esc(T(eL === 'deja' ? 'fa_l_saute' : 'fa_l_' + eL))}</b>${eL === 'deja' ? ` · ${esc(T('fa_l_deja'))}` : lg.r && RAISONS_FAV.includes(lg.r) ? ` · ${esc(T('fa_r_' + lg.r))}` : ''}</div>` : '';
    if (sauteH) fv30Vus.saute = cle + ':s';
    return `<div class="fav-cours fv30${ph ? '' : ' sans-photo'}" data-action-item="${esc(it.id || '')}" data-fv30-cle="${esc(cle)}"${entre ? ' data-entre' : ''}><div class="fv30-a${ph ? '' : ' sans-photo'}">${ph ? `<div class="photo">${photoHtml(it, n)}</div>` : ''}<div style="min-width:0">${it.titre ? `<div class="fav-ti" data-action-ti>${esc(it.titre)}</div>` : ''}${quiH}${etapeH}</div></div>${fil}${sauteH}${compte}</div>`;
  }
  let favFerme = ''; try { favFerme = String(sessionStorage.getItem('vrm_fav_ferme') || ''); } catch (_) {}
  function rendreFav(a, fin) {
    const lot = lotDe(a);
    if (fin && favFerme === lot) { vue = 'ferme'; hote.style.display = 'none'; poser(''); deverrouiller(); gel(false); return; }
    const h = favHtml(a, fin);
    if (fin) { deverrouiller(); gel(false); } else { verrouiller(); gel(true); }
    const neuf = lot !== lotVu;
    const v = fin ? 'favfin' : 'plein';
    if (vue === v && racine.getAttribute('data-hf') === h) { minuter(); return; }
    // Ce qui avait le focus (un bouton de la fenêtre) le garde après la mise à jour.
    let focus = ''; try { const f = ombre.activeElement; focus = f ? ['data-pause-apres', 'data-arreter', 'data-reduire', 'data-fav-reprendre', 'data-fav-fermer'].find((k) => f.hasAttribute(k)) || '' : ''; } catch (_) {}
    const entree = neuf && lot !== lotAvant && !fin;
    racine.classList.toggle('anim', entree);
    if (entree) setTimeout(() => racine.classList.remove('anim'), 450);
    lotVu = lot; vue = v; poser(h); racine.setAttribute('data-hf', h);
    try { const b = racine.querySelector(focus ? `[${focus}]` : (fin ? '[data-fav-fermer]' : '[data-pause-apres], [data-fav-reprendre], [data-reduire]')); if (b && (focus || !racine.contains(ombre.activeElement))) b.focus({ preventScroll: true }); else if (!b && !focus) focusSansArret(); } catch (_) {}
    minuter();
    brancher();
    racine.querySelectorAll('.fav-l[data-fav-ligne]').forEach((li) => li.addEventListener('click', () => { const id = li.getAttribute('data-fav-ligne') || ''; if (favOuverts.has(id)) { favOuverts.delete(id); li.removeAttribute('data-ouvert'); } else { favOuverts.add(id); li.setAttribute('data-ouvert', ''); } }));
    const fe = racine.querySelector('[data-fav-fermer]');
    if (fe) fe.addEventListener('click', () => { favFerme = lot; try { sessionStorage.setItem('vrm_fav_ferme', lot); } catch (_) {} action = null; finA = 0; reduit = false; rendre(); });
    const rp = racine.querySelector('[data-fav-reprendre]');
    if (rp) rp.addEventListener('click', () => { rp.disabled = true; try { chrome.runtime.sendMessage({ from: 'vrm-action', action: 'fileGeste', quoi: 'reprendre' }, () => { void chrome.runtime.lastError; lireFilePause(); racine.removeAttribute('data-hf'); rendre(); }); } catch (_) { rp.disabled = false; } });
  }
  function rendre() {
    accrocher();
    const a = action;
    if ((!a || serieDeA(a)) && !(a && (vintedParle || a.verification || a.robot)) && !agrandiRepub) {
      const v = voixSerie();
      if (v && (a ? serieDeA(a) : v.vivante)) {
        clearInterval(minuteur); minuteur = null; deverrouiller(); gel(false); hote.removeAttribute('data-cote-bas');
        if (carteSerieVue() || !v.vivante) { vue = 'serie-tue'; hote.style.display = 'none'; poser(''); return; }
        hote.style.display = 'block';
        const t = serieTexte(v);
        if (vue === 'pastille-serie') { const el = racine.querySelector('[data-action-serie] .t'); if (el && el.textContent !== t) el.textContent = t; if (el) { racine.querySelector('[data-action-serie]').setAttribute('data-k', v.k); return; } }
        vue = 'pastille-serie';
        poser(`<div class="pastille vu-coque" role="status" data-action-pastille data-action-repub-pastille data-action-serie data-k="${esc(v.k)}"><span class="vu-point"${v.mot === 'pause' || v.mot === 'arret' ? ' data-k="geste"' : ''}></span><span class="t">${esc(t)}</span></div>`);
        return;
      }
    }
    // 5.410.5 : une vérification VUE sur la page pendant cet arrêt (sinon c'est un refus d'une requête, rien à faire ici).
    if (vintedParle === 'verification') iframeVue = true; else if (!a || !a.robot) iframeVue = false;
    if (!a) { hote.removeAttribute('data-cote-bas'); clearInterval(minuteur); minuteur = null; vue = ''; hote.style.display = 'none'; poser(''); deverrouiller(); gel(false); return; }
    hote.style.display = 'block';
    const lot = lotDe(a), neuf = lot !== lotVu;
    const nom = T(NOMS[a.sorte] || 'a_favoris');
    // Vinted parle, ou demande une vérification : l'écran se met de côté et le DIT (bandeau tenu ≥ 3 s).
    // 5.407 : après un arrêt « vérification » (la file en PAUSE, `a.robot`), une carte calme : ce qui est
    // parti, ce qui attend ; puis, vérification FAITE (plus de captcha dans la page ET Vinted a répondu
    // normalement depuis), « Vérification faite · Reprendre » — la MÊME file reprend sur SON toucher.
    if (vintedParle || a.verification || (vue === 'cote' && a.actif && Date.now() - asideA < 3000)) {
      deverrouiller(); gel(false);
      const quoi = vintedParle || (a.verification ? 'verification' : (racine.querySelector('[data-action-cote]') || { getAttribute: () => 'verification' }).getAttribute('data-action-cote'));
      let html;
      if (a.robot && quoi !== 'alerte') {
        const fait = Number(a.fait) || 0, total = Number(a.total) || 0, reste = Math.max(0, total - fait - (Number(a.pas) || 0));
        const faite = !vintedParle && verifFaite;
        // 5.410.5 : « fais-la sur la page » SEULEMENT quand une vérification est VRAIMENT affichée (iframe vue). Un refus
        // anti-robot d'une REQUÊTE (403 captcha, rien sur la page) ne demande aucun geste impossible : « le message n'est
        // pas parti, on attend » ; « Reprendre » reste SON toucher, quand Vinted a répondu normalement depuis.
        const sorteV = vintedParle === 'verification' ? 'page' : iframeVue ? 'faite' : 'refus';
        const phraseV = sorteV === 'page' ? T('a_verif_page') : sorteV === 'faite' ? (faite ? T('a_verif_faite_q') : T('a_verif_faite')) : T('a_refus_robot');
        html = `<div class="cote carte-verif vu-coque" role="status" data-action-cote="verification" data-action-robot="${faite ? 'faite' : 'attente'}" data-action-verif="${sorteV}"><div class="cv-t"><span class="vu-point" data-k="geste"></span><span class="t">${esc(phraseV)}</span></div>`
          + `<div class="cv-n">${esc(T('a_verif_compte', { n: fait, total, reste }))}</div>`
          // ⚠️ 5.520 (Julien, 3 déc. : « pas de bouton redémarrer ») : plus de « Reprendre » à toucher — la vérification faite, le
          //    fond reprend la MÊME file seul (`repriseVerifSeule`) ; la fenêtre le lui demande aussitôt (`reprendreSeul`).
          + (faite ? `<div class="cv-n" data-action-reprise-seule>${esc(T('a_doucement'))}</div>` : '') + '</div>';
      } else {
        const phrase = quoi === 'alerte' ? T('a_vinted_dit') : vintedParle === 'verification' ? T('a_verif_page') : T('a_verif');
        html = `<div class="cote vu-coque" role="status" data-action-cote="${esc(quoi)}"><span class="vu-point" data-k="geste"></span><span class="t">${esc(phrase)}</span></div>`;
      }
      if (vue !== 'cote') asideA = Date.now();
      if (vue !== 'cote' || racine.getAttribute('data-h') !== html) { vue = 'cote'; poser(html); racine.setAttribute('data-h', html); brancherReprise(); }
      // 5.410.5 : le bas de cette carte, pour que la pastille du panneau VRM (vrm-badge.js) se pose dessous, jamais dessus.
      try { const cc = racine.querySelector('.cote'); if (cc) hote.setAttribute('data-cote-bas', String(Math.round(cc.getBoundingClientRect().bottom))); } catch (_) {}
      if (vintedParle || a.verification) asideA = Date.now();
      else setTimeout(() => { if (vue === 'cote' && !vintedParle) rendre(); }, 3100 - (Date.now() - asideA));
      if (a.robot) suivreVerif();
      return;
    }
    racine.removeAttribute('data-h');
    hote.removeAttribute('data-cote-bas');   // 5.410.5 : plus de bandeau en haut
    hote.removeAttribute('data-pause-note');   // 5.583 : posé seulement pendant la petite note de pause (lu par le banc)
    // 5.423 (`modifavantapres`) : l'APRÈS — le bilan de la série reste jusqu'à SON « Fermer » (ou la prochaine annonce).
    if (bilanVu(a)) {
      if (fermeDebut && cleBilan(a) === fermeDebut) { clearInterval(minuteur); minuteur = null; vue = 'ferme'; hote.style.display = 'none'; poser(''); deverrouiller(); gel(false); return; }
      // 29 déc. (<repub-dans-panneau>) : le bilan d'une republication est dans le panneau ; sur la page, une pastille et « Fermer ».
      if (a.sorte === 'republier' && !a.formulaire && !agrandiRepub) {
        clearInterval(minuteur); minuteur = null; deverrouiller(); gel(false);
        const B = (a.bilan || []).filter((x) => x && x.sorte === 'republier'), ok = B.filter((x) => x.ok).length, ko = B.length - ok;
        const t = (ko ? T('m3_bilan', { ok, ko }) : T('m3_bilan_ok', { ok })) + (atelier7 && U.resteSerie && U.resteSerie(atelier7) && U.resteSerie(atelier7).reste > 0 ? ' · ' + T('m3_serie_reste', { f: U.resteSerie(atelier7).faites, n: U.resteSerie(atelier7).n, r: U.resteSerie(atelier7).reste }) : '');
        if (vue === 'pastille-bilan' && racine.querySelector('.pastille .t') && racine.querySelector('.pastille .t').textContent === t) return;
        vue = 'pastille-bilan';
        poser(`<div class="pastille vu-coque" role="status" data-action-pastille data-action-repub-bilan="${ok}:${ko}"><span class="vu-point"${ko ? ' data-k="arrete"' : ''}></span><span class="t">${esc(t)}</span><button class="vu-btn vu-sec" data-agrandir data-agrandir-repub>${esc(T('a_agrandir'))}</button><button class="vu-btn vu-sec" data-modif-fermer>${esc(T('m3_fermer'))}</button></div>`);
        brancher();
        const f = racine.querySelector('[data-modif-fermer]');
        if (f) f.addEventListener('click', () => { fermeDebut = cleBilan(a); try { sessionStorage.setItem('vrm_modif_ferme', fermeDebut); } catch (_) {} rendre(); });
        return;
      }
      rendreBilan(a);
      return;
    }
    if (!a.actif && favLignes(a)) { clearInterval(minuteur); minuteur = null; finA = 0; rendreFav(a, true); return; }   // 5.440 : le bilan des favoris reste jusqu'à « Fermer »
    if (!a.actif) {
      // La fin : un ✓ (ou « Arrêté »), puis l'écran s'efface ; tout est rendu à la page.
      clearInterval(minuteur); minuteur = null;
      deverrouiller(); gel(false);
      const arret = a.fin && a.fin.raison === 'arret';
      vue = 'fin';
      poser(`<div class="voile sort" data-action-fin="${esc((a.fin && a.fin.raison) || 'fini')}"><div class="boite vu-coque fini" role="status"><div class="coche" aria-hidden="true">${arret ? '■' : '✓'}</div><div class="quoi">${esc(arret ? T('a_arrete') : T('a_fini'))}</div><div class="suite">${esc(nom)} · ${esc(compte(a))}</div></div></div>`);
      return;
    }
    // <pause-note-regle> 5.583 (Julien, 8 déc. : l'écran noir pendant « Pause Vinted · 403 ») : pendant une pause posée par Vinted
    //   (429/403, `attente: 'pause'`) RIEN ne part ⇒ la page lui est RENDUE : une petite note (« ⏸ Pause Vinted · 403 · Reprise
    //   15:11 »), jamais l'écran plein qui couvre sa boîte. « Agrandir » la rouvre pour CETTE pause seulement.
    const pauseVinted = a.attente === 'pause' ? 'p' + String(Number(a.pauseVintedJusqua) || 0) : '';
    if (pauseVinted && pauseOuverte !== pauseVinted) {
      deverrouiller(); gel(false);
      const c = a.pauseVintedCause && typeof a.pauseVintedCause === 'object' ? a.pauseVintedCause : {};
      const j = Number(a.pauseVintedJusqua) || 0;
      const t = [T('fp_t_vinted'), Number(c.statut) > 0 ? String(Number(c.statut)) : '', j > Date.now() ? T('fp_s_h', { h: hm(j) }) : T('fp_reprise')].filter(Boolean).join(' · ');
      hote.setAttribute('data-pause-note', String(Number(c.statut) || 0));
      if (vue === 'note-pause' && !neuf) { const el = racine.querySelector('.pastille .t'); if (el && el.textContent !== t) el.textContent = t; return; }
      vue = 'note-pause'; lotVu = lot; hote.setAttribute('data-pause-note', String(Number(c.statut) || 0));
      poser(`<div class="pastille vu-coque" role="status" data-action-pastille data-action-pause-note="${esc(String(Number(c.statut) || 0))}"><span aria-hidden="true">⏸</span><span class="t">${esc(t)}</span><button class="vu-btn vu-arret" data-agrandir data-pause-ouvrir="${esc(pauseVinted)}">${esc(T('a_agrandir'))}</button></div>`);
      brancher();
      return;
    }
    // </pause-note-regle>
    if (reduit) {
      deverrouiller(); gel(false);
      const t = `${nom} · ${compte(a)}`;
      if (vue === 'pastille' && !neuf) { const el = racine.querySelector('.pastille .t'); if (el && el.textContent !== t) el.textContent = t; return; }
      vue = 'pastille'; lotVu = lot;
      poser(`<div class="pastille vu-coque" role="status" data-action-pastille><span class="vu-point"></span><span class="t">${esc(t)}</span><button class="vu-btn vu-arret" data-agrandir>${esc(T('a_agrandir'))}</button></div>`);
      brancher();
      return;
    }
    if (favLignes(a)) { rendreFav(a, false); return; }   // 5.440 : la fenêtre des messages aux favoris
    // 29 déc. (<repub-dans-panneau>, Julien : « ça doit être dans l'extension, pas hors ») : une republication par les requêtes de
    //    la page (rien n'est tapé dans la page) ne couvre plus la page de Vinted : une PETITE pastille dit où elle en est
    //    (« N°242 · Republication 2 sur 5 · en ligne dans 46 s ») ; le compte rendu entier est dans le panneau VRM.
    //    « Agrandir » (SON toucher) rouvre l'écran plein. Le formulaire (réserve, la page est remplie) garde l'écran plein.
    if (a.sorte === 'republier' && !a.formulaire && !agrandiRepub) {
      deverrouiller(); gel(false);
      const t = pastilleRepubTexte(a);
      if (vue === 'pastille-repub' && !neuf) { const el = racine.querySelector('.pastille .t'); if (el && el.textContent !== t) el.textContent = t; return; }
      vue = 'pastille-repub'; lotVu = lot;
      poser(`<div class="pastille vu-coque" role="status" data-action-pastille data-action-repub-pastille><span class="vu-point"></span><span class="t">${esc(t)}</span><button class="vu-btn vu-sec" data-agrandir data-agrandir-repub>${esc(T('a_agrandir'))}</button></div>`);
      brancher();
      return;
    }
    verrouiller();
    if (vue === 'plein' && !neuf) { gel(true); majPlein(a); return; }
    // Le premier dessin de l'écran plein pour ce lot (ou au retour d'un bandeau / d'une pastille).
    const it = a.item || {};
    const titre = a.sorte === 'favoris' ? T('f_titre') : nom;
    const pc = a.total > 0 ? 100 * (Number(a.fait) || 0) / Number(a.total) : 0;
    const sv = suivantsHtml(a), sh = suiteHtml(a);
    const entree = neuf && lot !== lotAvant;
    racine.classList.toggle('anim', entree);
    if (entree) setTimeout(() => racine.classList.remove('anim'), 450);
    lotVu = lot; vue = 'plein'; if (modifDe(a)) lotModif = lot;
    poser(`<div class="voile" data-action-plein data-lot="${esc(lot)}" role="dialog" aria-modal="true" aria-label="${esc(titre)}"><div class="boite vu-coque vu-sur-coque">
        <div class="h"><span class="vu-point"></span><span>VRM · ${esc(T('a_en_direct'))}</span></div>
        <div class="corps">
          <div class="photo" data-action-item="${esc(it.id || '')}" data-cle="${esc(String(it.id || '') + '|' + (numDe(it) ? 'n' : ''))}">${photoHtml(it, numDe(it))}</div>
          <div class="droite">
            <div class="titre" data-action-quoi="${esc(a.sorte)}">${esc(titre)}</div>
            <div class="compteur n" data-action-fait="${Number(a.fait) || 0}" data-action-total="${Number(a.total) || 0}">${esc(compte(a))}</div>
            ${segsHtml(a)}${a.total > 0 ? U.barre(pc) : ''}
            <div class="ti" data-action-ti${it.titre ? '' : ' hidden'}>${esc(it.titre || '')}</div>
            <div class="suite" role="status" data-action-suite data-h="${esc(sh)}">${sh}</div>
            ${chaineHtml(a)}
          </div>
        </div>
        <div class="suiv" data-action-suiv data-action-suivants="${(a.suivants || []).slice(0, 3).length}" data-h="${esc(sv)}"${sv ? '' : ' hidden'}>${sv}</div>
        <div data-essai-zone>${essaiHtml(a)}</div>
        ${pauseDitHtml()}
        <div class="gestes${a.formulaire ? ' seul' : pauseBoutonHtml() ? ' trois' : ''}" data-action-formulaire="${a.formulaire ? '1' : ''}" title="${esc(T(a.formulaire ? 'a_bloque_form' : 'a_bloque'))}"><button class="vu-btn vu-arret" data-arreter>${esc(arretDemande ? T('c_arret_en_cours') : T('c_tout_arreter'))}</button>${pauseBoutonHtml()}${a.formulaire ? '' : `<button class="vu-btn vu-sec" data-reduire>${esc(T('a_reduire'))}</button>`}</div>
      </div></div>`);
    gel(true);
    // 29 déc. (<geste-delibere>) : le focus va à « Réduire » (ou « Pause »), JAMAIS à « Tout arrêter » — avant, Entrée ou Espace,
    //    n'importe quand, arrêtait tout (« j'ai rien arrêté »).
    focusSansArret();
    minuter();
    brancher();
  }
  // 5.423 : le bilan (après une annonce, ou à la fin / à l'arrêt de la série) — Avant | Après, « Voir sur Vinted », et ce qui
  //    s'est arrêté (l'étape en ambre, la phrase, « Reprendre » sur SON toucher). Vinted n'est plus verrouillé : c'est fini ici.
  function rendreBilan(a) {
    clearInterval(minuteur); minuteur = null;
    deverrouiller(); gel(false);
    const arret = !a.actif && a.fin && a.fin.raison === 'arret';
    const encore = a.actif === true && (Number(a.total) || 0) > (Number(a.fait) || 0);
    const nom = T(NOMS[a.sorte] || 'a_republier');
    const b = a.bilan.filter((x) => x && x.sorte === a.sorte);
    const rs = a.sorte === 'republier' && U.resteSerie ? U.resteSerie(atelier7) : null;   // 29 déc. (<serie-reste>) : la série réelle
    const h = `<div class="voile" data-action-bilan="${esc(lotDe(a))}" data-fin="${arret ? 'arret' : encore ? 'suite' : 'fini'}" role="dialog" aria-modal="true" aria-label="${esc(nom)}"><div class="boite vu-coque vu-sur-coque">
        <div class="h"><span class="vu-point"${arret ? ' data-k="arrete"' : ''}></span><span>VRM · ${esc(nom)} · ${esc(compte(a))}</span></div>
        <div class="titre" data-titre-bilan="${rs && (rs.reste > 0 || rs.echecs > 0) ? 'serie' : arret ? 'arret' : encore ? 'suite' : 'fini'}">${esc(rs && (rs.reste > 0 || rs.echecs > 0) ? T('m3_serie_reste', { f: rs.faites, n: rs.n, r: rs.reste }) + (rs.echecs ? ' · ' + T('m3_serie_echec', { k: rs.echecs }) : '') : arret ? T('a_arrete') : encore ? T('m3_suivi', { i: Number(a.fait) || 0, n: Number(a.total) || 0 }) : T(a.sorte === 'republier' ? 'm3_suivi_fin_republier' : 'm3_suivi_fin'))}</div>
        ${M.bilanHtml(b, { domaine: location.hostname })}
        ${repriseModif ? `<div class="dit" role="status" data-modif-reprise-ko>${esc(repriseModif)}</div>` : ''}
        ${encore ? pauseDitHtml() : ''}
        <div class="gestes${encore ? (pauseBoutonHtml() ? ' trois' : '') : ' seul'}">${encore ? `<button class="vu-btn vu-arret" data-arreter>${esc(arretDemande ? T('c_arret_en_cours') : T('c_tout_arreter'))}</button>${pauseBoutonHtml()}<button class="vu-btn vu-sec" data-modif-fermer>${esc(T('m3_fermer'))}</button>` : `<button class="vu-btn vu-arret" data-modif-fermer>${esc(T('m3_fermer'))}</button>`}</div>
      </div></div>`;
    if (vue === 'bilan' && racine.getAttribute('data-hb') === h) return;
    vue = 'bilan'; poser(h); racine.setAttribute('data-hb', h);
    brancher();
    const f = racine.querySelector('[data-modif-fermer]');
    if (f) f.addEventListener('click', () => { fermeDebut = cleBilan(a); try { sessionStorage.setItem('vrm_modif_ferme', fermeDebut); } catch (_) {} repriseModif = ''; rendre(); });
    racine.querySelectorAll('[data-modif-reprendre]').forEach((x) => x.addEventListener('click', () => {
      x.disabled = true; repriseModif = '';
      try {
        chrome.runtime.sendMessage({ from: 'vrm-action', action: 'reprendreModif', id: x.getAttribute('data-modif-reprendre'), confirme: true }, (r) => {
          void chrome.runtime.lastError;
          if (!(r && r.ok)) { repriseModif = (r && r.raison) || T('m3_a_reprendre'); x.disabled = false; racine.removeAttribute('data-hb'); rendre(); }
          lire();
        });
      } catch (_) { x.disabled = false; }
    }));
    try { const btn = racine.querySelector('[data-modif-fermer]'); if (btn && !racine.contains(ombre.activeElement)) btn.focus({ preventScroll: true }); } catch (_) {}
  }
  // La vérification est-elle FAITE ? Plus de captcha dans la page, et une réponse normale de Vinted
  // rangée par l'extension APRÈS l'arrêt (`vrmFlux.vinted.okAt`). Lu toutes les 1,5 s ; 5.520 : faite ⇒ la reprise part seule.
  let verifFaite = false, suiviVerif = null, repriseErreur = '';
  function suivreVerif() {
    if (suiviVerif) return;
    suiviVerif = setInterval(() => {
      if (!action || !action.robot) { clearInterval(suiviVerif); suiviVerif = null; verifFaite = false; iframeVue = false; return; }
      let capte = false; try { capte = !!vrmVerifVisible(SEL_VERIF); } catch (_) {}
      try {
        chrome.storage.local.get('vrmFlux', (g) => {
          void chrome.runtime.lastError;
          const ok = Number(g && g.vrmFlux && g.vrmFlux.vinted && g.vrmFlux.vinted.okAt) || 0;
          const f = !capte && ok > Number(action && action.robotAt || 0);
          if (f !== verifFaite) { verifFaite = f; rendre(); if (f) reprendreSeul(); }
        });
      } catch (_) {}
    }, 1500);
  }
  // 5.520 : la vérification faite (plus de captcha dans la page, Vinted a répondu normalement depuis) ⇒ la reprise est demandée
  //    au fond TOUT SEUL, une fois par vérification ; un refus (Vinted pas encore relu) n'affiche rien : le fond réessaie à chaque
  //    tour, sur sa propre preuve. Aucun bouton.
  let repriseSeuleA = 0;
  function reprendreSeul() {
    const at = Number(action && action.robotAt) || 0;
    if (!at || repriseSeuleA === at) return;
    repriseSeuleA = at;
    let capte = false; try { capte = !!vrmVerifVisible(SEL_VERIF); } catch (_) {}
    if (capte) { repriseSeuleA = 0; return; }
    try { chrome.runtime.sendMessage({ from: 'vrm-action', action: 'reprendre', captcha: false }, (r) => { void chrome.runtime.lastError; if (r && r.ok) { verifFaite = false; lire(); } else repriseSeuleA = 0; }); } catch (_) { repriseSeuleA = 0; }
  }
  function brancherReprise() {}
  // Le focus d'un écran neuf : un bouton sans risque, sinon l'écran lui-même (le clavier reste dans l'écran).
  function focusSansArret() {
    try {
      if (racine.contains(ombre.activeElement)) return;
      const b = racine.querySelector('[data-reduire], [data-pause-apres], [data-modif-fermer]');
      if (b) { b.focus({ preventScroll: true }); return; }
      if (!racine.hasAttribute('tabindex')) racine.setAttribute('tabindex', '-1');
      racine.focus({ preventScroll: true });
    } catch (_) {}
  }
  function brancher() {
    // <geste-delibere> · <arret-net-regle> : SON appui voulu ⇒ « Arrêt en cours » tout de suite ; « Arrêté » seulement quand c'est rangé.
    racine.querySelectorAll('[data-arreter]').forEach((b) => { if (U && U.boutonArret) U.boutonArret(b, {
      cours: (x) => { arretDemande = true; arretA = Date.now(); for (const y of racine.querySelectorAll('[data-arreter]')) { y.disabled = true; y.textContent = T('c_arret_en_cours'); } if (x && x.isConnected) x.textContent = T('c_arret_en_cours'); },
      fini: () => { arretDemande = false; action = Object.assign({}, action || {}, { actif: false, fin: { at: Date.now(), raison: 'arret' } }); finA = Date.now(); rendre(); setTimeout(lire, 1800); },
      rate: () => { arretDemande = false; arretA = 0; racine.removeAttribute('data-hb'); vue = ''; rendre(); },
    }); });
    racine.querySelectorAll('[data-pause-apres]').forEach((b) => b.addEventListener('click', () => {
      if (pauseEnVol) return;
      pauseEnVol = true; b.disabled = true;
      try { chrome.runtime.sendMessage({ from: 'vrm-action', action: 'fileGeste', quoi: 'pause' }, (r) => { void chrome.runtime.lastError; if (!(r && r.ok)) pauseEnVol = false; lireFilePause(); racine.removeAttribute('data-hb'); rendre(); }); } catch (_) { pauseEnVol = false; }
    }));
    const r = racine.querySelector('[data-reduire]'); if (r) r.addEventListener('click', () => { reduit = true; rendre(); });
    const g = racine.querySelector('[data-agrandir]'); if (g) g.addEventListener('click', () => { if (g.hasAttribute('data-agrandir-repub')) agrandiRepub = true; reduit = false; vue = ''; pauseOuverte = g.getAttribute('data-pause-ouvrir') || pauseOuverte; rendre(); });
  }
  // Le N° de l'article en cours : la règle des numéros de la page (le compte de l'onglet seul).
  function chercherNum(id) {
    if (SUR_VC) return;   // 5.642 : la règle des N° de cette fonction est celle de Vinted
    if (!id || numPour === id) return;
    numPour = id; num = '';
    try { chrome.runtime.sendMessage({ action: 'numeros', items: [id] }, (r) => { void chrome.runtime.lastError; const v = r && r.ok && r.items && r.items[id]; num = v ? String(v.numero || v.num || v) : ''; if (num && !/^[\w-]{1,12}$/.test(num)) num = ''; if (action) rendre(); }); } catch (_) {}
  }
  const FRAIS_MS = 3 * 60000, MUET_MS = 60000;
  // Ce que dit un état (réponse du fond, ou relu dans chrome.storage.local quand le fond ne répond pas).
  let lotModif = '';
  function appliquer(a, sur) {
    const avant = action;
    // 5.423 : le bilan d'une modification de CE lot (vu dans cet onglet) prend la place, même après « Tout arrêter » ;
    //    il reste affiché jusqu'à « Fermer » ou jusqu'à la prochaine annonce qui démarre.
    if (a && a.modif && a.modif.fin && Array.isArray(a.bilan) && a.bilan.length && !(a.actif && a.enCours) && lotModif && lotDe(a) === lotModif) { action = a; finA = 0; nulA = 0; rendre(); return; }
    if (vue === 'bilan' && action && !(a && a.actif && a.enCours)) return;
    if (vue === 'favfin' && action && !(a && a.actif)) return;   // 5.440 : le bilan des favoris reste jusqu'à « Fermer »
    if (a && a.actif && a.enCours && a.modif && fermeDebut && cleBilan(a) !== fermeDebut) fermeDebut = '';
    // « Tout arrêter » vient d'être touché : un état lu AVANT l'arrêt ne rallume pas l'écran.
    if (a && a.actif && Date.now() - arretA < 5000) return;
    if (a && a.actif) { action = a; finA = 0; nulA = 0; }
    else if (a && !a.actif && avant && avant.actif && a.fin) { action = a; finA = Date.now(); nulA = 0; }   // la fin, une fois
    else if (finA && Date.now() - finA < 1600) { /* le ✓ reste un instant */ }
    else if (avant && avant.actif && !(a && a.fin)) {
      // « Rien » sans fin pendant une action : il faut le relire à 1,5 s pour éteindre (jamais sur une seule lecture).
      if (!nulA) { nulA = Date.now(); setTimeout(lire, 1600); return; }
      if (Date.now() - nulA < 1400) return;
      action = null; reduit = false; nulA = 0; agrandiRepub = false;
    } else { action = null; reduit = false; }
    if (action && action.item && action.item.id) chercherNum(String(action.item.id));
    rendre();
    if (finA) setTimeout(() => { if (finA && Date.now() - finA >= 1500) { finA = 0; action = null; reduit = false; lotVu = ''; rendre(); } }, 1700);
  }
  // Le fond ne répond pas (endormi, en réveil) : « pas su » ≠ « fini » — l'état de CE lot se relit
  // dans chrome.storage.local (même compte que celui que le fond a vérifié), sinon rien ne change.
  function relireLocal() {
    if (!action) return;
    try {
      chrome.storage.local.get(CLE_ACTION, (g) => {
        void chrome.runtime.lastError;
        const a = g && g[CLE_ACTION];
        if (!a || a.v !== 1 || String(a.uid) !== String(action.uid)) return;
        // 5.583 : la règle du fond (`actionVivante`) : un geste « en cours » sans pouls depuis 60 s est mort ; sinon 3 min.
        // 5.642 : le brouillon qui attend SA mise en ligne vit jusqu'à l'heure prévue (+5 min), comme au fond.
        const frais = a.attente === 'publication' && Number(a.prochain) > 0 ? Date.now() < Number(a.prochain) + 5 * 60000 : Date.now() - Number(a.maj || 0) < (a.enCours === true ? MUET_MS : FRAIS_MS);
        appliquer(Object.assign({}, a, { actif: a.actif === true && frais }), true);
      });
    } catch (_) {}
  }
  function lire() {
    if (!vivant()) { action = null; rendre(); return; }
    try {
      chrome.runtime.sendMessage({ from: 'vrm-action', action: 'etat' }, (r) => {
        const err = (() => { try { return chrome.runtime.lastError; } catch (_) { return null; } })();
        if (err || !r || r.ok !== true) { relireLocal(); return; }
        appliquer(r.action || null, false);
      });
    } catch (_) { relireLocal(); }
  }
  try { chrome.storage.onChanged.addListener((ch, zone) => { if (zone === 'local' && ch[CLE_ACTION]) lire(); }); } catch (_) {}
  // Vinted qui parle se regarde en continu (la présence seulement) ; le document réécrit par Vinted
  // (route SPA, hydratation) ⇒ le MÊME hôte se raccroche, le verrou se repose.
  try {
    const mo = new MutationObserver(() => {
      if (!hote.isConnected) accrocher();
      if (!action) return;
      if (plein() && document.body && verrou && document.body.style.getPropertyValue('overflow') !== 'hidden') verrouiller();
      if (!vintedMinut) vintedMinut = setTimeout(() => { vintedMinut = null; if (!action) return; const v = vintedDit(); if (v !== vintedParle) { vintedParle = v; rendre(); } }, 200);   // (27 déc.) un regard par 200 ms au plus : une animation de la page forçait un calcul à chaque image
    });
    let vintedMinut = null;
    mo.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  } catch (_) {}
  // Une nouvelle route de Vinted (pushState, retour) : rien n'est redessiné, l'hôte reste.
  let url = location.href;
  // (29 déc., revue vitesse) onglet masqué : rien à redessiner, le minuteur ne regarde pas (repris dès qu'il revient au premier plan).
  const routeVue = () => { if (location.href !== url) { url = location.href; accrocher(); if (plein()) verrouiller(); } };
  setInterval(() => { if (document.hidden) return; routeVue(); }, 250);
  try { document.addEventListener('visibilitychange', () => { if (!document.hidden) routeVue(); }); } catch (_) {}
  window.addEventListener('popstate', () => { accrocher(); if (plein()) verrouiller(); });
  setInterval(() => { if (action && action.actif) lire(); if (plein()) gel(true); }, 15000);   // un état qui n'est plus rafraîchi s'éteint (fond mort)
  // Le voile de content.js (rechargement pendant une action) ne survit jamais seul : 4 s au plus sans confirmation.
  setTimeout(() => { if (vue !== 'plein') gel(false); }, 4000);
  lire(); lireFilePause();
  globalThis.__vrmActionLire = lire;
  // 5.565 (revue des pastilles) : une action VRM tourne-t-elle sur CET onglet (lecture seule) ? La pastille de vérification
  //    de vrm-badge.js ne parle que dans ce cas (une vérification de sa navigation ordinaire ne concerne pas VRM).
  globalThis.__vrmActionActive = () => !!(action && action.actif === true);
})();
