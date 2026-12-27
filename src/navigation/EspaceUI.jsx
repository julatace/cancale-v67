// ── src/navigation/EspaceUI.jsx — LA TÊTE D'UN ESPACE DE SITE (23 déc. 2026, navigation « comme Boursorama ») ──────────────────────
// Julien : « dans Vinted et eBay, quand on clique dessus, on a annonces, achats, ventes, […] remplacé par les onglets » ; « pour
// revenir […] une petite flèche en haut à gauche ». La règle est dans src/navigation/espaces.js ; ici, le DESSIN seulement :
//   ⚠️⚠️ (24 déc., Julien, mécontent après essai : « je ne veux pas du petit onglet Vinted de merde » ; « en haut, SEULEMENT la flèche ‹
//     à gauche + le titre de l'écran en cours ; pas le nom Vinted, pas la pastille de l'autre site, pas les pilules d'autres sites ;
//     le ⋯ réglages/comptes peut rester ; pour aller sur eBay, revenir au niveau 1 ») : BandeauEspace NE porte PLUS le nom du site ni
//     les pilules des autres sites — seulement « ‹ » (retour au niveau 1) et le « ⋯ » de l'espace ; le filet de 2 px de la couleur du
//     site reste le SEUL repère de site. Le TITRE de l'écran (l'onglet en cours : « Annonces », « Ventes »…) est le grand titre de la
//     coque juste dessous (TeteNative, déjà = l'onglet via `titreEspace`) — jamais écrit deux fois (CLAUDE.md §7). `2026-12-24-nav-sans-bandeau` ;
//   · BandeauEspace : « ‹ » (nommé « Retour à Ma journée ») et le « ⋯ » de l'espace ; un filet de 2 px de la couleur du site (un repère,
//     jamais un aplat) ;
//   · FeuillePlusEspace : le « Plus » de l'espace (ses pages, ses réglages, les onglets retirés de SA barre, « Modifier la barre »,
//     le Menu) ;
//   · useGlisserBord : le glisser depuis le bord gauche (iPhone, app installée : aucun retour du navigateur) ramène au niveau 1.
// Mouvement : l'entrée dans un espace est une poussée latérale courte (220 ms, transform/opacity) ; mouvement réduit ⇒ un fondu.
import React from 'react';
import { tr } from '../i18n/index.js';
import { COULEUR_SITE, ongletEspace } from './espaces.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { ListeOrdonnee } from '../natif/ListeOrdonnee.jsx';
import '../onglets/ModifierBarre.css';
import './espaces.css';

export const nomSite = (site) => tr('onglets.site.' + site);

// La pastille d'un site : pleine (repère de l'espace), 10 px.
export function PointSite({ site, taille = 10 }) {
  return <span className="vrm-esp-point" aria-hidden="true" data-esp-point={site} style={{ width: taille, height: taille, background: `var(--vrm-site-${site}, ${COULEUR_SITE[site] || 'currentColor'})` }}/>;
}

// La tête d'un espace : « ‹ » (retour au niveau 1) et le « ⋯ » de l'espace. ⚠️ (24 déc.) PLUS de nom de site, PLUS de pilules des
// autres sites — le titre de l'écran est le grand titre de la coque dessous (TeteNative). Pour changer de site : « ‹ » puis le site au
// niveau 1. `onPlus` : le « ⋯ » (pages de l'espace, réglages du site, Menu).
let teteDejaVue = false;
export function BandeauEspace({ site, onRetour, onPlus, plusOuvert = false, Icone, attente = false }) {
  // Monté à l'entrée dans l'espace (une clé par site) : la poussée latérale une fois, puis plus rien.
  // (26 déc., chargement à sa place) La PREMIÈRE tête de la page (l'app s'ouvre sur cet écran) n'entre pas : elle prend la place de la
  // forme d'attente, à la même place — « ‹ » et « ⋯ » ne glissent pas. `attente` : la même tête, muette, avant que l'espace soit su.
  const [sens, setSens] = React.useState(() => (attente || !teteDejaVue ? '' : 'entree'));
  React.useEffect(() => { if (!attente) teteDejaVue = true; }, [attente]);
  React.useEffect(() => { const id = setTimeout(() => setSens(''), 320); return () => clearTimeout(id); }, []);
  return (
    <div className="vrm-esp-bandeau" data-esp-bandeau={site} data-esp-sens={sens || undefined}>
      <div className="vrm-esp-ligne">
        <button type="button" className="vrm-esp-retour" onClick={onRetour} aria-label={tr('esp.retour')} data-esp-retour="">
          <svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <span className="vrm-esp-ressort"/>
        <button type="button" className="vrm-esp-plus" onClick={onPlus} aria-label={site ? tr('esp.plus', { site: nomSite(site) }) : tr('esp.menu')} aria-haspopup="dialog" aria-expanded={plusOuvert ? 'true' : 'false'} data-esp-plus="">
          {/* (26 déc., refonte du téléphone) Sur la même ligne que le « ⋯ » de l'écran : trois traits (les pages et réglages du site), jamais
              deux « ⋯ » côte à côte. */}
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
        </button>
      </div>
      <div className="vrm-esp-filet" aria-hidden="true"/>
    </div>
  );
}

// Le « Plus » d'un espace. `horsBarre` : les onglets de l'espace retirés de SA barre ; `plus` : les pages de l'espace (Comptes,
// Performances) et ses réglages. Chaque rangée ouvre sa cible ; « Modifier la barre » et « Menu » en dernier.
export function FeuillePlusEspace({ site, ouverte, onFermer, horsBarre = [], plus = [], onOuvrir, onModifier, onMenu, Icone }) {
  const rangee = (id) => {
    const o = ongletEspace(site, id); if (!o) return null;
    return <Rangee key={id} titre={tr(o.cle)} icone={Icone ? <Icone name={o.icone} size={22}/> : null} fin="chevron" onClick={() => onOuvrir(o)} attrs={{ 'data-esp-plus-entree': id }}/>;
  };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={nomSite(site)} attrs={{ 'data-esp-feuille-plus': site }}>
      {horsBarre.length ? <Groupe>{horsBarre.map(rangee)}</Groupe> : null}
      <Groupe>{plus.map(rangee)}</Groupe>
      <Groupe>
        {onModifier ? <Rangee titre={tr('esp.modifier')} icone={Icone ? <Icone name="ongletsBas" size={22}/> : null} fin="chevron" onClick={onModifier} attrs={{ 'data-esp-modifier': '' }}/> : null}
        <Rangee titre={tr('esp.menu')} icone={Icone ? <Icone name="grid" size={22}/> : null} fin="chevron" onClick={onMenu} attrs={{ 'data-esp-menu': '' }}/>
      </Groupe>
    </Feuille>
  );
}

// Le glisser depuis le bord gauche : un doigt posé à moins de 24 px du bord, tiré de plus de 72 px à l'horizontale (et moins de 48 px
// en hauteur) ⇒ `onRetour`. Pendant le geste SEULEMENT, l'écran suit un peu le doigt (un `transform` posé en ligne, le tiers du chemin,
// plafonné, retiré au lâcher : jamais un transform permanent sur la coque, il casserait les éléments fixes) ; relâché trop tôt, il revient.
// Passif : il ne bloque jamais le défilement.
export function useGlisserBord(actif, onRetour) {
  const ref = React.useRef(onRetour); ref.current = onRetour;
  React.useEffect(() => {
    if (!actif || typeof window === 'undefined') return undefined;
    let g = null;
    const racine = () => document.querySelector('.vrm-main');
    const poser = (px) => { const m = racine(); if (m) m.style.transform = px ? `translateX(${px}px)` : ''; };
    const debut = (e) => { const t = e.touches && e.touches[0]; if (!t || e.touches.length > 1 || t.clientX > 24) { g = null; return; } g = { x: t.clientX, y: t.clientY, dx: 0, ok: true }; };
    const bouge = (e) => { if (!g || !g.ok) return; const t = e.touches && e.touches[0]; if (!t) return; g.dx = t.clientX - g.x; if (Math.abs(t.clientY - g.y) > 48 || g.dx < -8) { g.ok = false; poser(0); return; } poser(Math.max(0, Math.min(96, g.dx / 3))); };
    const fin = () => { if (!g) return; const fait = g.ok && g.dx > 72; g = null; poser(0); if (fait && ref.current) ref.current(); };
    window.addEventListener('touchstart', debut, { passive: true });
    window.addEventListener('touchmove', bouge, { passive: true });
    window.addEventListener('touchend', fin, { passive: true });
    window.addEventListener('touchcancel', fin, { passive: true });
    return () => { window.removeEventListener('touchstart', debut); window.removeEventListener('touchmove', bouge); window.removeEventListener('touchend', fin); window.removeEventListener('touchcancel', fin); poser(0); };
  }, [actif]);
}

// « Modifier la barre » (une barre : le niveau 1 ou un espace ; CET appareil : téléphone et ordinateur séparés), comme l'écran
// « Modifier » d'avant (src/onglets/ModifierBarre.jsx, 9 déc.) : l'APERÇU de la barre, « Dans la barre » (poignée ≡ à glisser,
// − pour retirer ; jamais moins de 3), « À ajouter » (+ ; barre pleine à 5 : le dernier laisse sa place, comme sur iPhone),
// « Rétablir » quand elle diffère du défaut. Chaque geste est posé tout de suite (le nuage du compte suit, `vrm_barres`).
// Un onglet retiré reste joignable : le « Plus » de l'espace, le Menu, la recherche, les liens.
export function FeuilleModifierBarre({ ouverte, onFermer, titre, appareil, ids, catalogue, libelle, icone, onPoser, onRetablir, perso, min = 3, max = 5 }) {
  const hors = catalogue.filter((id) => !ids.includes(id));
  const element = (id) => ({ cle: id, nom: libelle(id), icone: icone(id) });
  const retirer = (id) => { if (ids.length <= min) return; onPoser(ids.filter((x) => x !== id)); };
  const ajouter = (id) => { onPoser(ids.length >= max ? [...ids.slice(0, max - 1), id] : [...ids, id]); };
  const deplacer = (de, vers) => { const l = ids.slice(); const [x] = l.splice(de, 1); l.splice(vers, 0, x); onPoser(l); };
  const libelles = { retirer: (n) => tr('esp.mod.retirer', { nom: n }), ajouter: (n) => tr('esp.mod.ajouter', { nom: n }), deplacer: (n) => tr('esp.mod.deplacer', { nom: n }),
    monter: tr('esp.mod.monterCourt'), descendre: tr('esp.mod.descendreCourt') };
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titre || tr('esp.mod.titre')} detente="pleine" attrs={{ 'data-esp-modifier-feuille': appareil === 'ordi' ? 'ordi' : 'tel' }}>
      <div className="n-onglets-apercu" role="img" aria-label={tr('esp.mod.apercu', { liste: ids.map(libelle).join(', ') })} data-esp-mb-apercu={ids.join(',')} style={{ '--n-onglets-n': ids.length }}>
        {ids.map((id) => <span key={id} className="n-onglets-apercu-place"><span className="n-onglets-apercu-icone" aria-hidden="true">{icone(id)}</span><span className="n-onglets-apercu-libelle">{libelle(id)}</span></span>)}
      </div>
      <Groupe titre={tr('esp.mod.dans')} pied={tr(appareil === 'ordi' ? 'esp.mod.appareil.ordi' : 'esp.mod.appareil.tel') + ' · ' + tr('esp.mod.min') + ' · ' + tr('esp.mod.max')}/>
      <ListeOrdonnee mode="montrees" elements={ids.map(element)} onBasculer={retirer} onDeplacer={deplacer} libelles={libelles}
        attrs={{ 'data-mb-barre': ids.join(',') }} attrsElement={(x) => ({ 'data-mb-dans': x.cle, 'data-mb-seul': ids.length <= min ? '' : undefined })}/>
      {hors.length ? <Groupe titre={tr('esp.mod.hors')} pied={ids.length >= max ? tr('esp.mod.plein') : undefined}/> : null}
      {hors.length ? <ListeOrdonnee mode="ajout" elements={hors.map(element)} onBasculer={ajouter} libelles={libelles} attrsElement={(x) => ({ 'data-mb-hors': x.cle })}/> : null}
      {perso ? <Groupe><Rangee titre={tr('esp.mod.retablir')} onClick={onRetablir} attrs={{ 'data-mb-retablir': '' }}/></Groupe> : null}
    </Feuille>
  );
}

// L'ARC de « Publier aussi sur… » (23 déc.) : à la validation de la double publication (`vrm:publication-lancee`, émis par la feuille de
// l'agent « publier-deux-sites » avec la vignette de départ `sourceRect`), une pastille part de la vignette et suit un arc jusqu'à la
// cible du site, 750 ms, transform/opacity seulement ; un nouvel envoi interrompt le précédent ; mouvement réduit, ou départ/arrivée
// inconnus ⇒ un fondu sur place. Rien n'est écrit : c'est un repère.
// ⚠️ (24 déc.) Les pilules d'autre site (`data-esp-autre-site`) de la tête ont été retirées : la cible est désormais l'onglet du site au
// niveau 1 (`data-n1-site`) quand il est visible, sinon le fondu sur place. Le sélecteur garde `data-esp-autre-site` par tolérance (il ne
// matche plus rien ici).
export function useArcPublication() {
  React.useEffect(() => {
    let courant = null;
    const f = (e) => {
      const d = (e && e.detail) || {};
      const s = d.sourceRect;
      const sites = d.sites && typeof d.sites === 'object' ? Object.keys(d.sites).filter((k) => d.sites[k]) : [];
      const cible = sites.map((x) => document.querySelector(`[data-esp-autre-site="${x}"], [data-n1-site="${x}"], [data-lat-pli="${x}"]`)).find((x) => x && x.getClientRects().length) || null;
      if (courant) { try { courant.anim.cancel(); courant.el.remove(); } catch (_) {} courant = null; }
      if (!s || !cible) return;
      const t = cible.getBoundingClientRect();
      const el = document.createElement('div');
      el.className = 'vrm-esp-arc'; el.setAttribute('aria-hidden', 'true'); el.setAttribute('data-esp-arc', sites.join(','));
      const taille = Math.max(16, Math.min(56, Math.round(Math.min(s.width, s.height))));
      el.style.cssText = `position:fixed;left:${s.x + s.width / 2 - taille / 2}px;top:${s.y + s.height / 2 - taille / 2}px;width:${taille}px;height:${taille}px;border-radius:50%;z-index:2147483000;pointer-events:none;background:var(--vrm-site-${sites[0] || 'ebay'});`;
      document.body.appendChild(el);
      const dx = t.x + t.width / 2 - (s.x + s.width / 2), dy = t.y + t.height / 2 - (s.y + s.height / 2);
      const reduit = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const images = reduit
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }]
        : [{ transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - Math.max(80, Math.abs(dx) * 0.35)}px) scale(.7)`, opacity: 1, offset: 0.5 },
          { transform: `translate(${dx}px, ${dy}px) scale(.25)`, opacity: 0.2 }];
      const anim = el.animate(images, { duration: reduit ? 400 : 750, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'forwards' });
      courant = { el, anim };
      anim.onfinish = () => { try { el.remove(); } catch (_) {} if (courant && courant.el === el) courant = null; };
    };
    window.addEventListener('vrm:publication-lancee', f);
    return () => { window.removeEventListener('vrm:publication-lancee', f); if (courant) try { courant.el.remove(); } catch (_) {} };
  }, []);
}
