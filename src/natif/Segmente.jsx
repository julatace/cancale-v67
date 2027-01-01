// ── src/natif/Segmente.jsx — le contrôle segmenté (2 à 5 choix, UN choisi) ───────────────
// Props :
//   options   [{ cle, libelle, n, attrs }]   `n` : un compte discret à côté du libellé (« À envoyer 3 ») — pas une pastille ;
//             `attrs` (19 nov., ajout) : des data-* posés sur le choix (les bancs d'un écran le désignent par eux)
//   valeur    la `cle` choisie
//   onChange  (cle) => …
//   libelle   le nom du groupe pour le lecteur d'écran (« Filtrer les ventes »)
//   enAttente (8 déc., cases-fixes-2) vrai tant que les comptes des choix ne sont pas sus : les libellés ne sont pas PEINTS
//             (le rail reste, sa place est tenue) — un compte qui arrivait après décalait son libellé de 9 px sous le doigt.
//             Au plus `ATTENTE_SEGMENTE_MS`, puis montrés tels quels.
// Clavier : ← → changent le choix (Début / Fin vont aux extrémités) ; Tab entre et sort du groupe.
// Le curseur glisse (transform seulement) ; mouvement réduit ⇒ il se pose.
// Exemple :
//   <Segmente libelle="Filtrer les ventes" valeur={filtre} onChange={setFiltre}
//             options={[{ cle: 'envoyer', libelle: 'À envoyer', n: 3 }, { cle: 'route', libelle: 'En route' }, { cle: 'finies', libelle: 'Finies' }]}/>
import React from 'react';
import { cx } from './outils.js';
import { nombre } from '../i18n/index.js';   // (28 nov., boutons-donnees) « 1 025 », jamais « 1025 »

// (24 nov., main-vert) Un `radio` dit son état par `aria-checked` : un `aria-pressed` venu des anciens appelants (attrs) est
// INTERDIT sur ce rôle (axe aria-allowed-attr, critique) — il est retiré ici, une fois pour tous les appelants.
const sansPresse = (a) => { if (!a) return {}; const { 'aria-pressed': _p, ...reste } = a; return reste; };
// (8 déc., v3 validée par Julien) `forme` : 'capsule' (défaut : le segmenté de la v3, rond cerclé, l'actif plein d'encre) ou
// 'pilules' (une rangée de pilules qui défile, comme les filtres de Ventes et Jour / Mois d'Aujourd'hui dans la v3). src/natif/v3.css.
export const ATTENTE_SEGMENTE_MS = 20000;   // (8 déc.) rien n'est bloqué (le rail est là, invisible) : une lecture lente (téléphone chargé) ne fait plus sauter les libellés
// (27 déc., Julien : « tu dois être fixe ») LA PLACE D'UN NOMBRE QUI SE LIT ENCORE. `retenir` sur un choix : sa case tient le nombre de chiffres vu
// la dernière fois sur cet appareil tant que `pret` est faux (2 si jamais vu ; aucune place si c'était zéro) — un « 48 » qui arrive ne pousse
// plus les pilules suivantes. Le même souvenir que StatutsChoix (`vrm_stc_chiffres`, par groupe et par choix), lu une fois au montage.
const CLE_CH = 'vrm_stc_chiffres';
const lireCh = () => { try { const o = JSON.parse(localStorage.getItem(CLE_CH) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };
// (1er janv.) La place a la largeur EXACTE des chiffres qui viendront : ils sont dessinés (`::before`, invisibles, src/natif/natif.css), pas comptés en `ch`
// (le « 0 » d'un `ch` n'est pas celui des chiffres à largeur égale : 2 px par nombre, 4 px de glissement sur « Terminées »). Au-delà de 999, le séparateur compris.
const chiffresPlace = (n) => (n > 4 ? '0'.repeat(n - 4) + '\u202f000' : '0'.repeat(n));
const texteCompte = (n) => (n ? String(typeof n === 'number' ? nombre(n) : n) : '');
// (1er janv. 2027, tournée des écrans) DES COLONNES ÉGALES COUPENT UN LIBELLÉ LONG (« À remettre 260 », « Ce week-end » passé sur « 3 jours » à
// 390 px). On mesure : un libellé plus large que sa colonne ⇒ chaque choix prend SA largeur (`data-n-seg-serre`, src/natif/ecrans-justes.css) ;
// encore trop ⇒ « 2 », les choix passent à la ligne. Rien ne change quand tout tient.
const deborde = (el) => [...el.querySelectorAll('.n-segmente-choix')].some((b) => {
  const r = b.getBoundingClientRect(); if (!r.width) return false;
  const t = document.createRange(); t.selectNodeContents(b); const c = t.getBoundingClientRect();
  return b.scrollWidth > b.clientWidth + 1 || c.left < r.left - 1 || c.right > r.right + 1 || [...b.querySelectorAll('.n-segmente-libelle')].some((l) => l.scrollWidth > l.clientWidth + 1);
});
function useSerre(ref, forme, textes) {
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el || forme !== 'capsule') return undefined;
    let large = -1;
    const juger = () => {
      if (el.clientWidth === large) return;
      large = el.clientWidth; delete el.dataset.nSegSerre;
      if (!large || getComputedStyle(el).display !== 'grid' || !deborde(el)) return;
      el.dataset.nSegSerre = '1';
      if (el.scrollWidth > el.clientWidth + 1 || deborde(el)) el.dataset.nSegSerre = '2';
    };
    juger();
    let la = true;
    // (la police arrive après le premier dessin : un libellé qui tenait peut ne plus tenir)
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => { if (la && ref.current) { large = -1; juger(); } });
    if (typeof ResizeObserver === 'undefined') return () => { la = false; };
    const o = new ResizeObserver(juger); o.observe(el); return () => { la = false; o.disconnect(); };
  }, [ref, forme, textes]);
}
export function Segmente({ options = [], valeur, onChange, libelle = '', className = '', forme = 'capsule', enAttente = false }) {
  const ref = React.useRef(null);
  useSerre(ref, forme, options.map((o) => (typeof o.libelle === 'string' ? o.libelle : o.cle) + ':' + texteCompte(o.n)).join('|'));
  const retient = options.some((o) => o.retenir);
  const [chVus] = React.useState(() => (retient ? lireCh()[libelle] || {} : {}));
  const lus = retient ? options.filter((o) => o.retenir && o.pret).map((o) => o.cle + ':' + texteCompte(o.n).length).join(',') : '';
  React.useEffect(() => {
    if (!lus) return;
    const tout = lireCh(), g = { ...(tout[libelle] || {}) }; for (const x of lus.split(',')) { const k = x.lastIndexOf(':'); g[x.slice(0, k)] = Number(x.slice(k + 1)); }
    const j = JSON.stringify({ ...tout, [libelle]: g }); try { if (j !== localStorage.getItem(CLE_CH)) localStorage.setItem(CLE_CH, j); } catch (_) {}
  }, [libelle, lus]);
  const placeRetenue = (o) => (o.retenir && !o.pret && !o.n ? (Number.isFinite(chVus[o.cle]) ? Math.min(6, chVus[o.cle]) : 2) : 0);
  const [assezAttendu, setAssezAttendu] = React.useState(false);
  React.useEffect(() => { if (!enAttente || assezAttendu) return undefined; const t = setTimeout(() => setAssezAttendu(true), ATTENTE_SEGMENTE_MS); return () => clearTimeout(t); }, [enAttente, assezAttendu]);
  const cache = !!enAttente && !assezAttendu;
  const idGroupe = React.useId();
  const i = Math.max(0, options.findIndex((o) => o.cle === valeur));
  // (12 déc., parametres-propres) `valeur === null` (strict) : RIEN n'est choisi (ex. le format d'impression jamais posé) ⇒
  // aucun choix coché, le curseur caché ; le premier reste atteignable au clavier. `undefined` garde l'ancien comportement.
  const aucun = valeur === null && !options.some((o) => o.cle === null);
  const choisir = (k) => { const o = options[k]; if (o && o.cle !== valeur && onChange) onChange(o.cle); };
  const clavier = (e) => {
    let k = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') k = (i + 1) % options.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') k = (i - 1 + options.length) % options.length;
    else if (e.key === 'Home') k = 0;
    else if (e.key === 'End') k = options.length - 1;
    if (k < 0) return;
    e.preventDefault();
    choisir(k);
    const b = ref.current && ref.current.querySelectorAll('[role="radio"]')[k];
    if (b) b.focus();
    // (28 nov., boutons-donnees-2) L'écran qui change de vue peut REMONTER le segmenté : le focus posé ci-dessus partait avec
    // l'ancien nœud (banc accessibilite-constats F12 : choix fait, focus perdu sur <body>). On le repose sur le choix retenu
    // du groupe rendu.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      // (un écran qui change de vue peut changer l'arbre : `useId` change aussi ; le groupe se retrouve alors par son nom)
      const g = document.querySelector(`[data-n-seg-id="${CSS.escape(idGroupe)}"]`)
        || (libelle ? [...document.querySelectorAll('.n-segmente[role="radiogroup"]')].find((x) => x.getAttribute('aria-label') === libelle) : null);
      if (!g || g.contains(document.activeElement)) return;
      const c = g.querySelector('[role="radio"][aria-checked="true"]'); if (c) c.focus();
    }));
  };
  return (
    <div
      ref={ref}
      className={cx('n-segmente', className)}
      role="radiogroup"
      data-n-seg-id={idGroupe}
      aria-label={libelle || undefined}
      onKeyDown={clavier}
      data-n-seg-n={options.length >= 4 ? String(options.length) : undefined}
      data-v3-forme={forme === 'pilules' ? 'pilules' : 'capsule'}
      data-n-rangee-pilules={forme === 'pilules' ? '' : undefined}
      data-n-seg-attente={cache ? '' : undefined}
      data-n-seg-aucun={aucun ? '' : undefined}
      aria-busy={cache ? 'true' : undefined}
      style={{ '--n-seg-n': options.length || 1, '--n-seg-i': i }}
    >
      <span className="n-segmente-curseur" aria-hidden="true"/>
      {options.map((o, k) => (
        <button
          key={o.cle}
          type="button"
          role="radio"
          className="n-segmente-choix"
          aria-checked={k === i && !aucun ? 'true' : 'false'}
          tabIndex={k === i ? 0 : -1}
          onClick={() => choisir(k)}
          // (22 déc., accessibilite-22dec) En attente, les libellés ne sont pas peints (`visibility: hidden`, natif.css) : ils sortent
          // aussi de l'arbre d'accessibilité — le choix garde son NOM (axe « button-name », Messages au téléphone pendant la lecture).
          aria-label={cache && typeof o.libelle === 'string' ? o.libelle : undefined}
          {...sansPresse(o.attrs)}
        >
          <span className="n-segmente-libelle" title={typeof o.libelle === 'string' ? o.libelle : undefined}>{o.libelle}</span>
          {/* (26 nov.) Un espace avant le compte : le nom lu est « À envoyer 3 », jamais « À envoyer3 » (test controles-finitions-interface). */}
          {/* (9 déc., v4 « tailles fixes ») `place` : la case du nombre est TOUJOURS là (3 chiffres réservés), vide tant qu'il n'est pas su ou nul —
              la pilule a la même largeur du premier rendu à la fin (banc onglets-v3 V1). */}
          {o.n ? <>{' '}<span className={o.place ? 'n-segmente-n n-segmente-n-place' : 'n-segmente-n'}>{typeof o.n === 'number' ? nombre(o.n) : o.n}</span></>
            : placeRetenue(o) ? <>{' '}<span className="n-segmente-n" data-n-seg-place={chiffresPlace(placeRetenue(o))} aria-hidden="true"/></>
            : o.place ? <>{' '}<span className="n-segmente-n n-segmente-n-place" aria-hidden="true"/></> : null}
        </button>
      ))}
    </div>
  );
}

// Un choix en TUILE dans un groupe radio (`role="radiogroup"` posé par le parent) : l'aperçu en enfant, coché ou non.
// (24 nov., style-graphite) Les tuiles de style de Paramètres → Apparence passent par lui, jamais par un <button> brut.
export function TuileRadio({ choisi = false, onChoisir, className = '', attrs = null, children }) {
  return <button type="button" role="radio" aria-checked={choisi} className={cx(className)} onClick={onChoisir} {...(attrs || {})}>{children}</button>;
}
export default Segmente;
