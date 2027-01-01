// ── src/natif/Mouvement.jsx — LES PIÈCES DU MOUVEMENT DES ACTIONS (29 déc. 2026, robot-anim) ─────────────────────────────
// Julien : « Je veux plus d'animation pour qu'on comprenne à toutes les actions qui sont menées par l'application ». Le style :
// ./mouvement.css (en tête : les règles). Ces pièces ne montrent QUE ce qu'on leur donne — des nombres du VRAI résultat ;
// « pas su » (null, undefined, NaN) s'écrit « — » et ne roule jamais (src/natif/mouvement.js `doitCompter`).
//   <Roule valeur={3}/>                         un compteur qui roule d'une vraie valeur à la suivante
//   <Coche taille={20}/>                         la coche d'un succès, dessinée une fois à son apparition
//   <BandeEtape etape fait total fini/>          « Lecture des ventes · 3 sur 15 » + le fil de la part faite
//   <Squelette lignes={3}/>                      la lecture en cours (des lignes grises, un reflet)
//   useEtapeGeste(geste)                         le geste EN COURS de l'accompagnement (src/accompagnement.js) : { phase, fait, total, etape }
import React from 'react';
import { tr } from '../i18n/index.js';
import { abonnerGestes, lireGestes } from '../accompagnement.js';
import './mouvement.css';

const nombre = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

// Le compteur : chaque chiffre est une colonne 0–9 qui glisse (transform seul, une transition : interruptible). Les chiffres
// sont lus par le lecteur d'écran en un seul nombre (`aria-label`), les colonnes sont muettes.
export function Roule({ valeur, format = null, className = '', attrs = {} }) {
  const n = nombre(valeur);
  const texte = n == null ? '—' : format ? String(format(n)) : String(Math.round(n));
  return (
    <span className={`mv-roule ${className}`.trim()} role="img" aria-label={texte} data-mv-roule={n == null ? '' : String(n)} {...attrs}>
      {texte.split('').map((c, i) => (/\d/.test(c)
        ? <span key={texte.length - i} className="mv-roule-c" aria-hidden="true"><span className="mv-roule-p" style={{ '--mv-d': Number(c) }}>
          {'0123456789'.split('').map((d) => <span key={d}>{d}</span>)}
        </span></span>
        : <span key={'s' + (texte.length - i)} className="mv-roule-s" aria-hidden="true">{c}</span>))}
    </span>
  );
}

// La coche : un cercle pâle et un trait qui se dessine (une @keyframes, une fois : elle naît, elle ne va et vient pas).
export function Coche({ taille = 20, dessine = true, className = '' }) {
  return (
    <svg className={`mv-coche ${className}`.trim()} width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" data-mv-coche="" {...(dessine ? { 'data-mv-dessine': '' } : {})}>
      <circle cx="12" cy="12" r="10.2"/>
      <path d="M7.4 12.4l3.1 3.1 6.1-6.6"/>
    </svg>
  );
}

// La bande d'une étape. `total` connu ⇒ « 3 sur 15 » qui roule et la part faite ; sinon un fil qui passe (en cours, combien :
// pas su). `fini` ⇒ la coche se dessine à la place du point. Rien n'est inventé : sans `etape`, la bande ne dit que le compte.
// `sansNom` : la phrase de l'étape est déjà écrite juste au-dessus (le robot des favoris) — la bande ne dit que le compte.
export function BandeEtape({ etape = '', fait = null, total = null, fini = false, sansNom = false, className = '', attrs = {} }) {
  const f = nombre(fait), m = nombre(total);
  const connu = m != null && m > 0 && f != null;
  const part = connu ? Math.max(0, Math.min(1, f / m)) : null;
  return (
    <span className={`mv-bande ${className}`.trim()} data-mv-bande="" data-mv-etat={fini ? 'fait' : 'cours'} data-mv-part={part == null ? (fini ? '1' : 'cours') : part.toFixed(3)}
      role="status" aria-live="polite" style={{ '--mv-part': fini ? 1 : part == null ? 0 : part }} {...attrs}>
      {/* (1er janv.) `sansNom` : la phrase à côté dit déjà « 1/4 envoyés » ⇒ le fil seul, le nombre ne s'écrit pas une 2e fois (§7). */}
      {sansNom ? null : fini ? <Coche taille={18}/> : <span className="mv-bande-point" aria-hidden="true"/>}
      {sansNom ? null : <span className="mv-bande-nom" data-mv-etape="">{etape || (fini ? tr('mv.fini') : tr('mv.enCours'))}</span>}
      {sansNom ? null : connu ? <span className="mv-bande-compte" data-mv-compte={`${f}/${m}`}><Roule valeur={f}/>{' '}{tr('mv.sur', { m })}</span> : <span/>}
      <span className="mv-bande-fil" aria-hidden="true"><i/></span>
    </span>
  );
}

// Le fil seul (un travail en cours dont la phrase est déjà écrite à côté : le robot « En cours : Republier · N° 12 ») — il dit
// « ça avance » sans répéter la phrase (§7 : la même phrase ne s'écrit pas deux fois).
export function FilTravail({ attrs = {} }) {
  return <div className="mv-bande mv-fil-seul" data-mv-part="cours" aria-hidden="true" {...attrs}><span className="mv-bande-fil"><i/></span></div>;
}

export function Squelette({ lignes = 3, etiquette = '' }) {
  return (
    <div className="mv-squelette" role="status" aria-label={etiquette || tr('mv.lecture')} data-mv-squelette="">
      {[...'123456'].slice(0, Math.max(1, Math.min(6, lignes))).map((c) => <span key={c} className="mv-squelette-l" aria-hidden="true"/>)}
    </div>
  );
}

// Le geste EN COURS de l'accompagnement (le magasin `accompagner`) : la bande d'un écran se branche dessus, sans rien recompter.
export function useEtapeGeste(geste) {
  const lire = React.useCallback(() => (lireGestes() || []).filter((g) => g.geste === geste).slice(-1)[0] || null, [geste]);
  const [g, setG] = React.useState(lire);
  React.useEffect(() => { setG(lire()); return abonnerGestes(() => setG(lire())); }, [lire]);
  return g;
}

export default Roule;
