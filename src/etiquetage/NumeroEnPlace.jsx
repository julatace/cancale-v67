// ── LE N° SE TAPE EN PLACE (24 déc. 2026, lot etiquetage-design) ─────────────────────────────────────────────────────
// Julien : « pour changer les numéros, il faut directement cliquer dessus et tu peux directement modifier, supprimer le numéro
// et le changer. Pas besoin d'appuyer sur modifier le numéro » ; « il faut pas que ça zoome, il faut que ça reste bien fixe sur
// l'iPhone ». Toucher la plaque du N° la change en champ, AU MÊME ENDROIT : le texte est sélectionné (retaper le remplace),
// Entrée ou toucher ailleurs valide, Échap annule. Un refus (doublon, N° déjà servi, ancien « B », forme illisible) se dit
// JUSTE SOUS le champ, sans le fermer ; RIEN n'est écrit tant que ce n'est pas valide (la règle : src/etiquetage/modeles.js
// `numeroManuel`, l'écriture : numeroManuelApp.js `poserNumeroManuel` — inchangées ici, seule l'interaction change).
//   · zéro zoom : le champ fait 16 px au moins au doigt (natif.css, et ici) ; `focus({ preventScroll })` — la page ne saute pas ;
//     défilement doux SEULEMENT si le clavier cache le champ (visualViewport) ;
//   · le clavier suit le modèle : chiffres seuls (« 1, 2, 3 », « 001 ») ⇒ pavé numérique ; une série à lettres ⇒ clavier en
//     majuscules (`action.clavier`) ;
//   · offre sans numérotation (Gratuit, 9,99 €) : le toucher montre l'offre qui la débloque (`action.offre`), aucun champ.
//     (26 déc., Julien, dernier mot : « sur les numéros VRM, tu peux mettre un cadenas ») LA CASE VRM porte un petit cadenas fin, sur
//     chaque article — jamais un faux N°, même flouté ; « quand ils appuient dessus, ils voient ce qu'ils peuvent débloquer ». Un N° qu'il a DÉJÀ (posé, ou écrit par lui dans son annonce :
//     `action.sien`) reste montré — jamais caché, jamais remplacé.
// Props : a (l'article) · action { permis, clavier: 'numeric'|'text', poser(a, texte) ⇒ Promise<{ ok, numero } | { ok:false, refus }>,
//   offre(a), fait(r) } · repos (le contenu au repos : la plaque) · variante ('rangee' | 'cellule' | 'fait') · enSaisie / onSaisie
//   (état tenu par le parent quand il doit changer d'élément — la rangée est un <button>, un champ n'y entre pas).
import React from 'react';
import { flushSync, createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { cleNum } from './modeles.js';
import { cleNomOffre } from '../abonnement/offresInclus.js';
import { suivreAbonnement, abonnementPublie } from '../abonnement/etatAbonnement.js';
import { Cadenas } from '../abonnement/Cadenas.jsx';
import './etiquetage.css';

// Le clavier ne cache-t-il pas le champ ? Sinon un défilement DOUX, centré — jamais un saut.
export function garderVisible(el, attente = 320) {
  if (!el || typeof window === 'undefined') return;
  setTimeout(() => {
    try {
      const vv = window.visualViewport; const r = el.getBoundingClientRect();
      const haut = vv ? vv.offsetTop : 0, bas = vv ? vv.offsetTop + vv.height : window.innerHeight;
      if (r.bottom > bas - 12 || r.top < haut + 8) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    } catch (_) {}
  }, attente);
}

// Le message d'un refus, ≤ 8 mots (le détail long reste dans `edp.refus.*` pour les autres écrans).
export const texteRefus = (refus) => tr('edp.en.' + (['doublon', 'servi', 'archive', 'forme', 'pasSu', 'site', 'offre'].includes(refus) ? refus : 'pasSu'), { l: 'B' });

// LE CHAMP (monté seulement en saisie). Il prend le focus dès son montage — dans le toucher même (flushSync), sinon l'iPhone
// n'ouvre pas le clavier.
export function ChampNumero({ a, action, onFin, largeur = 0, variante = 'rangee' }) {
  const depart = String((a && a.numero) || '');
  const [val, setVal] = React.useState(depart);
  const [refus, setRefus] = React.useState(null);
  const [enCours, setEnCours] = React.useState(false);
  const ref = React.useRef(null), fini = React.useRef(false), refusPour = React.useRef(null), enVol = React.useRef(false);
  const idRefus = React.useId();
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    // Les lignes des listes se coupent (overflow, en !important de couche, que seul un style posé sur l'élément dépasse) : le
    // temps de la saisie, les parents de la RANGÉE laissent le champ entier visible ; tout est rendu à la fin.
    const rendus = [];
    try {
      for (let p = el.parentElement, n = 0; p && n < 6; p = p.parentElement, n++) {
        if (getComputedStyle(p).overflow !== 'visible') { rendus.push([p, p.style.getPropertyValue('overflow'), p.style.getPropertyPriority('overflow')]); p.style.setProperty('overflow', 'visible', 'important'); }
        if (p.hasAttribute('data-ad-rangee') || p.tagName === 'TD' || p.classList.contains('n-fait-case')) break;
      }
    } catch (_) {}
    try { el.focus({ preventScroll: true }); el.select(); } catch (_) {}
    garderVisible(el);
    return () => { for (const [p, v, pr] of rendus) { try { if (v) p.style.setProperty('overflow', v, pr); else p.style.removeProperty('overflow'); } catch (_) {} } };
  }, []);
  const finir = (r) => { if (fini.current) return; fini.current = true; onFin(r || null); };
  const valider = async (parSortie) => {
    if (fini.current || enVol.current) return;
    const t = String(val).trim().toUpperCase();
    if (!t || cleNum(t) === cleNum(depart)) { finir(null); return; }          // vide ou inchangé : rien n'est écrit
    if (parSortie && refusPour.current === t) { finir(null); return; }        // déjà refusé, il est parti ailleurs : on referme
    enVol.current = true; setEnCours(true);
    let r; try { r = await action.poser(a, t); } catch (_) { r = { ok: false, refus: 'pasSu' }; }
    enVol.current = false; setEnCours(false);
    if (r && r.ok) { finir(r); return; }
    if (r && r.refus === 'meme') { finir(null); return; }
    refusPour.current = t; setRefus((r && r.refus) || 'pasSu');
    if (!parSortie) { try { ref.current.select(); } catch (_) {} }
  };
  // Le refus : un PORTAIL en position fixe, JUSTE SOUS le champ (une liste coupe ses rangées) ; il suit le champ au défilement.
  const [ou, setOu] = React.useState(null);
  React.useLayoutEffect(() => {
    if (!refus) { setOu(null); return undefined; }
    let raf = 0;
    const placer = () => { const el = ref.current; if (!el) return; const b = el.getBoundingClientRect(); setOu({ top: Math.round(b.bottom + 8), left: Math.round(b.left) }); };
    const plus = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(placer); };
    placer(); window.addEventListener('scroll', plus, true); window.addEventListener('resize', plus);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', plus, true); window.removeEventListener('resize', plus); };
  }, [refus]);
  const texte = (typeof action.clavier === 'function' ? action.clavier(a) : action.clavier) === 'text';
  const largeurCh = Math.max(3, String(val).length + 1);
  return (
    <span className="n-nep" data-nep-variante={variante} data-nep-saisie="" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <input ref={ref} className="n-nep-champ" data-nep-champ="" data-ask-champ="numero-manuel" value={val} maxLength={12} enterKeyHint="done" placeholder={tr('natif.plaque.prefixe')}
        inputMode={texte ? 'text' : 'numeric'} pattern={texte ? undefined : '[0-9]*'} autoCapitalize={texte ? 'characters' : 'off'} autoComplete="off" autoCorrect="off" spellCheck={false}
        aria-label={tr('edp.en.champ', { titre: (a && a.titre) || '' })} aria-invalid={refus ? 'true' : undefined} aria-describedby={refus ? idRefus : undefined} aria-busy={enCours ? 'true' : undefined}
        style={{ width: `calc(${largeurCh}ch + 18px)`, minWidth: largeur ? Math.round(largeur) + 'px' : undefined }}
        onChange={(e) => { setVal(e.target.value.toUpperCase().replace(/\s+/g, '')); if (refus) setRefus(null); refusPour.current = null; }}
        onKeyDown={(e) => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); valider(false); } else if (e.key === 'Escape') { e.preventDefault(); finir(null); } }}
        onKeyUp={(e) => e.stopPropagation()}
        onBlur={() => { valider(true); }}/>
      {refus && ou && typeof document !== 'undefined' ? createPortal(<span className="n-nep-refus" id={idRefus} role="alert" data-nep-refus={refus} style={{ top: ou.top, left: ou.left }}>{texteRefus(refus)}</span>, document.body) : null}
    </span>
  );
}

// LA PLAQUE QUI SE TOUCHE (au repos) ou LE CHAMP (en saisie). L'état vit ici, sauf si le parent le tient (`enSaisie`/`onSaisie`).
export default function NumeroEnPlace({ a, action, repos, variante = 'rangee', enSaisie, onSaisie, attrs = null }) {
  const [saisieIci, setSaisieIci] = React.useState(false);
  const tenu = typeof onSaisie === 'function' && enSaisie !== undefined;
  const saisie = tenu ? !!enSaisie : saisieIci;
  const poser = tenu ? onSaisie : setSaisieIci;
  const boite = React.useRef(null), largeur = React.useRef(0);
  React.useSyncExternalStore(suivreAbonnement, abonnementPublie, abonnementPublie);   // l'offre arrive après la liste : la case suit
  if (!action) return repos || null;
  if (saisie) {
    return <ChampNumero a={a} action={action} variante={variante} largeur={largeur.current}
      onFin={(r) => { poser(false); if (r && r.ok && typeof action.fait === 'function') action.fait(r, a); }}/>;
  }
  const vide = !a.numero;
  const ouvrir = (e) => {
    e.stopPropagation(); e.preventDefault();
    if (!action.permis) { if (typeof action.offre === 'function') action.offre(a); return; }
    try { largeur.current = boite.current ? boite.current.getBoundingClientRect().width : 0; } catch (_) { largeur.current = 0; }
    flushSync(() => poser(true));   // le champ se monte ET prend le focus pendant le toucher (clavier de l'iPhone)
  };
  const ferme = !action.permis;
  const sien = ferme && vide && typeof action.sien === 'function' ? String(action.sien(a) || '') : '';
  if (ferme && vide) {
    return (
      <span ref={boite} role="button" tabIndex={0} className="n-nep n-ar-emplacement n-nep-vrm" data-nep-variante={variante} data-ar-emplacement={sien ? 'sien' : 'offre'}
        aria-label={sien ? tr('natif.plaque.prefixe') + sien : tr('edp.num.avecOffre', { nom: tr(cleNomOffre('pro')) })} aria-haspopup="dialog"
        onClick={ouvrir} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') ouvrir(e); }} {...(attrs || {})}>
        <span className="n-v3-n n-ar-etiq n-nep-case" data-num-vrm={sien ? 'sien' : 'cadenas'} data-num-sien={sien || undefined} aria-hidden="true">{sien || <Cadenas/>}</span>
      </span>
    );
  }
  return (
    <span ref={boite} role="button" tabIndex={0} className="n-nep n-ar-emplacement" data-nep-variante={variante} data-ar-emplacement={vide ? 'vide' : 'n'}
      /* (24 déc., finitions-offres) WCAG 2.5.3 « label in name » : le nom accessible CONTIENT le texte visible. La plaque
         affiche « N°5 » (natif.plaque.prefixe + le numéro) — le nom accessible commence donc par ce même texte, sinon
         axe lève label-content-name-mismatch sur la cellule N° (banc accessibilité 1512). */
      aria-label={vide ? tr('edp.num.vide') + ' · ' + tr('edp.en.toucher') : tr('natif.plaque.prefixe') + a.numero + ' · ' + tr('edp.en.toucher')}
      onClick={ouvrir} onPointerDown={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') ouvrir(e); }} {...(attrs || {})}>{repos}</span>
  );
}
