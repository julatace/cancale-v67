// ── LE « + » : UNE FEUILLE D'ACTIONS (1er déc., lot rafale-plus) ──────────────────────────────────────────────────────────
// Julien : « Je n'aime pas trop le bouton + pour publier. Enlève-le de Ma journée. Fusionne tout avec le bouton + du milieu,
// mais fais un truc plus beau. » Le « + » du milieu de la barre (téléphone) et « Nouveau » en tête de la barre latérale
// (ordinateur) ouvrent CETTE feuille : de grandes tuiles d'icônes, la plus utilisée d'abord (Photos = l'appareil en rafale, en grand),
// puis Depuis mes photos (la galerie s'ouvre du geste), Publier (le geste qu'avait Ma journée : `vrm:publier-ailleurs`), Scanner,
// Relier ; dessous « Mes N° en attente · N » (le dossier En attente, ouvert au-dessus de l'écran courant). La feuille se ferme, PUIS le geste
// part (jamais deux feuilles l'une sur l'autre). Entrée en cascade courte (15 ms par tuile, 120 ms au plus) ; mouvement réduit :
// la feuille seule, en fondu. Les gestes sont fournis par la coque (src/App.jsx `HoteNouveau`) : rien n'est décidé ici.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { FermeAuRetourUi, retourDisponible } from '../ui/retour.jsx';
import { focusables, mouvementReduit, portailNatif, useDernier, useEntree } from '../natif/outils.js';
import { signalerNouveau } from './preparer.js';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Glyphe } from '../natif/icones.jsx';
import { compterEnAttente } from './EnAttente.jsx';
import './en-attente.css';

// ── (4 déc., bouton-plus — Julien choisit « A · Île du milieu » sur la maquette) ───────────────────────────────────────────
// Au TÉLÉPHONE (le « + » est dans la barre du bas), le « + » ouvre une ÎLE juste au-dessus de la barre : « Nouveau », puis une
// grille 3 × 2 de ronds + libellés courts — Photos (la perle, la 1re), Mes photos, Publier, Scanner, Relier, En attente (son
// nombre). Le « + » devient « × » (src/natif/BarreOnglets.jsx, `centre.ouvert`), la page derrière s'assombrit (pas la barre).
// Elle sort de la pilule sur un RESSORT (CSS `linear()`, repli cubic-bezier), les ronds en cascade (28 ms) ; mouvement réduit :
// un fondu seul. Elle se ferme par le « × » (toute la barre, sous une couche transparente), le voile, le geste retour
// (FermeAuRetour), Échap. Portail natif (comme les feuilles). Mêmes six gestes que la feuille : rien d'inventé.
// À l'ORDINATEUR (« Nouveau » de la barre latérale, aucun « + » en bas), la feuille d'avant reste, telle quelle.
const DUREE_SORTIE_ILE = 260;
// Le « + » de la barre du bas, s'il est montré (sinon : la feuille).
function plusDeLaBarre() {
  try {
    const nav = document.querySelector('nav[data-n-onglets]:not([hidden])');
    const p = nav && nav.querySelector('[data-nav-plus]');
    if (!p) return null;
    const r = p.getBoundingClientRect(), n = nav.getBoundingClientRect();
    if (r.width < 1 || r.height < 1 || n.top >= window.innerHeight) return null;
    return { plus: r, barre: n };
  } catch (_) { return null; }
}
function geometrie() {
  const g = plusDeLaBarre(); if (!g) return null;
  const h = window.innerHeight || 0;
  return { haut: Math.max(0, Math.round(g.barre.top)), bas: Math.max(0, Math.round(h - g.barre.top)), x: Math.round(g.plus.left + g.plus.width / 2) };
}

function IleNouveau({ ouverte, onFermer, actions, nAttente, onEnAttente, choisir, choisirFichiers }) {
  const idTitre = React.useId();
  const ref = React.useRef(null), avant = React.useRef(null);
  const refFermer = useDernier(onFermer);
  const fermer = React.useCallback(() => { const f = refFermer.current; if (f) f(); }, [refFermer]);
  const [monte, setMonte] = React.useState(ouverte);
  const [etat, setEtat] = React.useState(ouverte ? 'entree' : 'sortie');
  const [geo, setGeo] = React.useState(() => geometrie());
  React.useEffect(() => {
    if (ouverte) {
      setGeo(geometrie()); setMonte(true); setEtat('entree');
      return undefined;
    }
    setEtat('sortie');
    const t = setTimeout(() => setMonte(false), mouvementReduit() ? 0 : DUREE_SORTIE_ILE);
    return () => clearTimeout(t);
  }, [ouverte]);
  useEntree(ouverte, { etat, setEtat });   // (8 déc.) l'entrée jamais à mi-chemin (src/natif/outils.js)
  // La barre bouge (rotation, clavier) : l'île suit.
  React.useEffect(() => {
    if (!monte) return undefined;
    const f = () => { const g = geometrie(); if (g) setGeo(g); else fermer(); };
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, [monte, fermer]);
  // Le focus entre dans l'île et revient d'où il venait.
  React.useEffect(() => {
    if (!monte || !ouverte) return undefined;
    avant.current = document.activeElement;
    const el = ref.current; if (el) { try { el.focus({ preventScroll: true }); } catch (_) {} }
    return () => { const a = avant.current; avant.current = null; if (a && a.isConnected && typeof a.focus === 'function') { try { a.focus({ preventScroll: true }); } catch (_) {} } };
  }, [monte, ouverte]);
  const clavier = (e) => {
    if (e.key === 'Escape' && !retourDisponible()) { e.stopPropagation(); fermer(); return; }
    if (e.key !== 'Tab') return;
    const f = focusables(ref.current); if (!f.length) { e.preventDefault(); return; }
    const premier = f[0], dernier = f[f.length - 1], ici = document.activeElement;
    if (e.shiftKey && (ici === premier || ici === ref.current)) { e.preventDefault(); dernier.focus(); }
    else if (!e.shiftKey && ici === dernier) { e.preventDefault(); premier.focus(); }
  };
  if (!monte) return null;
  const cible = portailNatif(); if (!cible) return null;
  const g = geo || { haut: 0, bas: 0, x: 0 };
  const cases = actions.map((a) => ({ ...a, court: a.court || a.libelle }));
  // (12 déc., parametres-propres) « Mes N° en attente · Aucun » ouvrait une page vide : la case se tait quand il n'y en a AUCUN (0 lu ; pas su ⇒ montrée).
  if (onEnAttente && nAttente !== 0) cases.push({ cle: 'en-attente', court: tr('nv.court.enAttente'), libelle: tr('nv.enAttente'), sous: nAttente ? tr('nv.enAttenteSous') : tr('nv.enAttenteVide'), icone: <Glyphe nom="box" taille={24}/>, enAttente: true });
  const ouvre = ouverte ? etat : 'sortie';
  return createPortal(
    <div className="nv-ile-couche" data-n-feuille-couche="" data-n-etat={ouvre} data-nv-ile=""
      style={{ '--nv-bas': g.bas + 'px', '--nv-origine': g.x + 'px' }}>
      {ouverte ? <FermeAuRetourUi fermer={fermer}/> : null}
      <div className="n-voile nv-ile-voile" onClick={fermer} aria-hidden="true"/>
      {/* La barre reste nette ; une couche transparente la couvre : le « × » (et la barre entière) referme. */}
      <div className="nv-ile-barre" onClick={fermer} aria-hidden="true" data-nv-ile-barre=""/>
      <div ref={ref} className="nv-ile" role="dialog" aria-modal="true" aria-labelledby={idTitre} tabIndex={-1} onKeyDown={clavier}
        data-nv-feuille={String(cases.length)}>
        <div className="nv-ile-tete">
          <h2 className="nv-ile-titre" id={idTitre}>{tr('nv.titre')}</h2>
          <button type="button" className="n-lu-seul nv-ile-fermer" onClick={fermer} data-nv-ile-fermer="">{tr('nv.ile.fermer')}</button>
        </div>
        <div className="nv-ile-grille" role="list">
          {cases.map((a, i) => {
            const nom = a.sous ? `${a.libelle} — ${a.sous}` : a.libelle;
            const dedans = <>
              <span className="nv-case-disque" aria-hidden="true">{a.icone}{a.enAttente && nAttente ? <span className="nv-case-nombre">{nAttente}</span> : null}</span>
              <span className="nv-case-libelle" aria-hidden="true">{a.court}</span>
            </>;
            const cls = a.principal ? 'nv-case is-principal' : 'nv-case';
            return (
              <div key={a.cle} role="listitem" className="nv-ile-place">
                {a.fichiers ? (
                  <label className={cls} style={{ '--i': i }} data-nv-action={a.cle} {...(a.attrs || {})}>
                    {dedans}
                    <input type="file" accept="image/*" multiple className="nv-fichier" aria-label={nom} onChange={choisirFichiers(a)} data-nv-fichiers=""/>
                  </label>
                ) : a.enAttente ? (
                  <button type="button" className={cls} style={{ '--i': i }} aria-label={nAttente ? `${nom} · ${nAttente}` : nom} data-nv-action="en-attente"
                    data-nv-en-attente={nAttente == null ? '' : String(nAttente)} onClick={() => { onFermer(); setTimeout(onEnAttente, 0); }}>{dedans}</button>
                ) : (
                  <button type="button" className={cls} style={{ '--i': i }} aria-label={nom} onClick={choisir(a)} data-nv-action={a.cle} {...(a.attrs || {})}>{dedans}</button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    cible,
  );
}

// actions : [{ cle, libelle, sous, icone, onChoisir, principal, fichiers }]
//   fichiers : vrai ⇒ la tuile EST le choix de photos (une entrée fichier, plusieurs d'un coup) : la galerie s'ouvre au toucher
//              même sur iPhone (le choix part du geste) ; `onChoisir(liste)` reçoit les photos choisies.
// load : la lecture de l'app ⇒ « Mes N° en attente · N » (la même règle que la rangée du dossier) ; onEnAttente : l'ouvre.
export default function Nouveau({ ouverte, onFermer, actions = [], load = null, onEnAttente = null }) {
  const choisir = (a) => () => { onFermer(); setTimeout(() => { try { a.onChoisir(); } catch (_) {} }, 0); };
  const choisirFichiers = (a) => (e) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; if (!l.length) return; onFermer(); setTimeout(() => { try { a.onChoisir(l); } catch (_) {} }, 0); };
  let nAttente = null; try { nAttente = load && ouverte ? compterEnAttente(load) : null; } catch (_) { nAttente = null; }
  // L'île ou la feuille : décidé à l'ouverture (le « + » de la barre du bas est-il montré ?), gardé jusqu'à la sortie.
  const forme = React.useRef(null), avant = React.useRef(false);
  if (ouverte && !avant.current) forme.current = plusDeLaBarre() ? 'ile' : 'feuille';
  avant.current = ouverte;
  React.useEffect(() => { signalerNouveau(ouverte); }, [ouverte]);
  React.useEffect(() => () => signalerNouveau(false), []);
  if (forme.current === 'ile') return <IleNouveau ouverte={ouverte} onFermer={onFermer} actions={actions} nAttente={nAttente} onEnAttente={onEnAttente} choisir={choisir} choisirFichiers={choisirFichiers}/>;
  // ⚠️ (10 déc., v4 — Julien : « Fais un meilleur design pour le plus, quand on ajoute des photos ») LA FEUILLE v4 : en haut, LE
  // geste du « + » — « Photos », un seul plein blanc de 54 —, dessous « Depuis mes photos » (la galerie, plusieurs d'un coup) sur la
  // surface ; puis une liste groupée v4 (Publier, Scanner, Relier, Mes N° en attente). Les mêmes actions, les mêmes repères
  // (`data-nv-action`), rien d'inventé ; entrée en cascade ≤ 120 ms, mouvement réduit : la feuille seule.
  const principal = actions.filter((a) => a.principal);
  const fichiers = actions.filter((a) => !a.principal && a.fichiers);
  const autres = actions.filter((a) => !a.principal && !a.fichiers);
  const nom = (a) => (a.sous ? `${a.libelle} — ${a.sous}` : a.libelle);
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('nv.titre')} className="nv-feuille nv-v4" attrs={{ 'data-nv-feuille': String(actions.length), 'data-nv-v4': '' }}>
      <div className="nv-v4-haut" role="list">
        {principal.map((a, i) => (
          <div key={a.cle} role="listitem" className="nv-v4-place" style={{ '--i': i }}>
            <button type="button" className="nv-v4-plein" onClick={choisir(a)} aria-label={nom(a)} data-nv-action={a.cle} {...(a.attrs || {})}>
              <span className="nv-v4-ic" aria-hidden="true">{a.icone}</span><span className="nv-v4-mot" aria-hidden="true">{a.libelle}</span>
            </button>
            {a.sous ? <p className="nv-v4-sous" aria-hidden="true">{a.sous}</p> : null}
          </div>
        ))}
        {fichiers.map((a, i) => (
          <div key={a.cle} role="listitem" className="nv-v4-place" style={{ '--i': principal.length + i }}>
            <label className="nv-v4-second" data-nv-action={a.cle} {...(a.attrs || {})}>
              <span className="nv-v4-ic" aria-hidden="true">{a.icone}</span><span className="nv-v4-mot" aria-hidden="true">{a.libelle}</span>
              <input type="file" accept="image/*" multiple className="nv-fichier" aria-label={nom(a)} onChange={choisirFichiers(a)} data-nv-fichiers=""/>
            </label>
          </div>
        ))}
      </div>
      <Groupe className="nv-v4-liste" attrs={{ 'data-nv-en-attente': nAttente == null ? '' : String(nAttente) }}>
        {autres.map((a) => (
          <Rangee key={a.cle} titre={a.libelle} sousTitre={a.sous || ''} icone={a.icone} fin="chevron" onClick={choisir(a)} attrs={{ 'data-nv-action': a.cle, ...(a.attrs || {}) }}/>
        ))}
        {onEnAttente && nAttente !== 0 ? (
          <Rangee titre={tr('nv.enAttente')} sousTitre={nAttente ? tr('nv.enAttenteSous') : tr('nv.enAttenteVide')} icone={<Glyphe nom="box" taille={22}/>}
            valeur={nAttente ? String(nAttente) : null} fin="chevron" onClick={() => { onFermer(); setTimeout(onEnAttente, 0); }} attrs={{ 'data-nv-action': 'en-attente' }}/>
        ) : null}
      </Groupe>
    </Feuille>
  );
}
