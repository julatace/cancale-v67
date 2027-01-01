// ── src/natif/StatutsChoix.jsx — LE choix du statut d'Annonces, Ventes et Achats (18 déc., maquettes à choisir) ─────────────
// Julien (17 déc.) : « j'aime pas trop le design des boutons et la configuration des boutons, par exemple pour Annonces avec
// En cours, Annulé… ». Les trois écrans avaient trois dessins (pilules qui débordent, tuiles chiffre-au-dessus, pilules
// « Toutes » + une ligne « Toutes · au moins N »). Un seul composant, trois dispositions à lui montrer :
//   'a'  un contrôle segmenté de 3 statuts au plus (les plus utiles) + un rond « ⋯ » : les autres dans une feuille ;
//        le nombre seulement sur le segment choisi (comme iOS : trois noms entiers tiennent dans 346 px) ;
//   'b'  une seule ligne de puces compactes qui défile, chaque puce avec son nombre ;
//   'c'  un titre-menu « En cours · 48 ⌄ » : tous les statuts dans une feuille, une rangée chacun.
//   ''   le dessin de l'écran (rien ne change) — la valeur par défaut tant que Julien n'a pas choisi.
// Le choix d'une maquette : `localStorage.vrm_statuts_forme` ('a' | 'b' | 'c'), ou `FORME_DEFAUT` ci-dessous (une ligne par branche).
// Rien ne change dans les filtres : les mêmes clés, le même `onChange`, les mêmes repères (`attrs`) sur chaque choix rendu.
// Props :
//   options   [{ cle, libelle, n, attrs }]  `n` : nombre (ou chaîne) déjà su ; null/undefined = pas su ⇒ rien d'écrit (jamais « 0 » faux)
//   valeur    la clé choisie
//   onChange  (cle) => …
//   libelle   le nom du groupe (lecteur d'écran, titre de la feuille)
//   ligneClasse (b) classes de la ligne des puces (Ventes, Achats : `n-cases4 vq-une-ligne`, le repère de « la ligne des statuts »)
//   principaux (a) les clés du segmenté, 3 au plus ; défaut : les 3 premières. Le statut choisi hors d'eux prend la 3e place.
//   avant     (b) un élément posé en tête de la ligne (19 déc. : la puce des sites, `BarreSitesComptes fusion`)
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Segmente } from './Segmente.jsx';
import { Feuille } from './Feuille.jsx';
import { Pilule, IconeV3 } from './v3.jsx';

// (18 déc., « lance tout ») B par défaut : une ligne, tous les statuts visibles avec leur nombre (sa demande du 13 déc. :
// « sur une seule ligne », comme Kops) ; A et C restent essayables (`vrm_statuts_forme`), 'aucune' = l'ancien dessin.
export const FORME_DEFAUT = 'b';
export function formeStatuts() {
  try { const v = localStorage.getItem('vrm_statuts_forme'); if (v === 'a' || v === 'b' || v === 'c' || v === 'aucune') return v === 'aucune' ? '' : v; } catch (_) {}
  return FORME_DEFAUT;
}

// Un zéro SU s'écrit (« Brouillons 0 » : chaque statut porte SON nombre, banc annonces-finition P1) ; « pas su » ne s'écrit pas
// (jamais un « 0 » faux).
const texteN = (n) => (n == null || n === '' ? '' : typeof n === 'number' ? nombre(n) : String(n));
const texteNCourt = texteN;

// La feuille des statuts (a : les autres ; c : tous) — une rangée par statut, le nombre à droite, une coche sur le choisi.
function FeuilleStatuts({ ouverte, onFermer, titre, options, valeur, choisir }) {
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titre} attrs={{ 'data-stc-feuille': '' }}>
      <div className="stc-liste" role="radiogroup" aria-label={titre}>
        {options.map((o) => (
          <button key={o.cle} type="button" role="radio" aria-checked={o.cle === valeur ? 'true' : 'false'} className="stc-rangee"
            onClick={() => choisir(o.cle)} {...(o.attrs || {})} aria-pressed={undefined}>
            <span className="stc-rangee-lib">{o.libelle}</span>
            <span className="stc-rangee-n">{texteN(o.n)}</span>
            <span className="stc-rangee-coche" aria-hidden="true">{o.cle === valeur ? <IconeV3 nom="coche" taille={18}/> : null}</span>
          </button>
        ))}
      </div>
    </Feuille>
  );
}

// (19 déc., banc onglets-v3 V1 « rien ne bouge au chargement ») La case du nombre d'une puce (b) garde sa place pendant la
// lecture : la largeur vue la dernière fois (`vrm_stc_chiffres`, en caractères, par groupe et par statut), sinon 3 chiffres ;
// lue UNE fois au montage (elle ne rétrécit jamais pendant la visite : une puce qui rétrécit pousse ses voisines).
// Comme la case du nombre des pilules d'Annonces (`vrm_annonces_pilules_ch`).
const CLE_CH = 'vrm_stc_chiffres';
const lireCh = () => { try { const o = JSON.parse(localStorage.getItem(CLE_CH) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };

// Sans `avant`, la ligne EST le groupe radio (le dessin d'avant, inchangé) ; avec, les statuts ont leur groupe, `display: contents`.
const Radios = ({ avec, libelle, children }) => (avec ? <div className="stc-radios" role="radiogroup" aria-label={libelle}>{children}</div> : children);
export function StatutsChoix({ forme = formeStatuts(), options = [], valeur, onChange, libelle = '', principaux = null, className = '', attrs = null, ligneClasse = '', avant = null }) {
  const [feuille, setFeuille] = React.useState(false);
  const [chVus] = React.useState(() => (lireCh()[libelle] || {}));
  const lus = options.filter((o) => o.n !== undefined).map((o) => o.cle + ':' + texteN(o.n).length).join(',');
  React.useEffect(() => {
    if (forme !== 'b' || !lus) return;
    const tout = lireCh(); const g = { ...(tout[libelle] || {}) };
    for (const o of options) if (o.n !== undefined) g[o.cle] = texteN(o.n).length;
    const j = JSON.stringify({ ...tout, [libelle]: g }); try { if (j !== localStorage.getItem(CLE_CH)) localStorage.setItem(CLE_CH, j); } catch (_) {}
  }, [forme, libelle, lus]); // eslint-disable-line react-hooks/exhaustive-deps
  // (19 déc. soir, capture de Julien : la 1re puce coupée à gauche, seul « 5 » visible) La rangée défilante garde la puce CHOISIE
  // entière à l'écran : au montage, au changement de choix et quand les nombres changent de largeur, sans animation (rien ne bouge
  // quand elle est déjà visible).
  const defile = React.useRef(null);
  React.useLayoutEffect(() => {
    if (forme !== 'b' || !defile.current) return undefined;
    // (1er janv. 2027) Mesuré juste avant l'image, avec le titre (src/natif/Page.jsx) : une seule mise en page au lieu d'une par pose.
    const caler = () => {
    const d = defile.current; if (!d || !d.isConnected) return;
    const b = d.querySelector('[aria-checked="true"]'); if (!b) return;
    const marge = parseFloat(getComputedStyle(d).paddingLeft) || 0;
    const rd = d.getBoundingClientRect(), rb = b.getBoundingClientRect(), x = rb.left - rd.left + d.scrollLeft;
    const g = x - marge, dr = x + rb.width + marge - d.clientWidth;
    if (d.scrollLeft > g) d.scrollLeft = Math.max(0, g);
    else if (d.scrollLeft < dr) d.scrollLeft = dr;
    };
    let image = 0; try { image = requestAnimationFrame(caler); } catch (_) { caler(); }
    return () => { if (image) cancelAnimationFrame(image); };
  }, [forme, valeur, lus]);
  const choisir = (cle) => { setFeuille(false); if (cle !== valeur && onChange) onChange(cle); };
  const choisi = options.find((o) => o.cle === valeur) || options[0] || null;

  if (forme === 'a') {
    const cles = (principaux && principaux.length ? principaux : options.map((o) => o.cle)).slice(0, 3);
    let vus = options.filter((o) => cles.includes(o.cle));
    if (choisi && !vus.some((o) => o.cle === choisi.cle)) vus = [...vus.slice(0, 2), choisi];
    const autres = options.filter((o) => !vus.some((v) => v.cle === o.cle));
    return (
      <div className={'stc stc-a ' + className} data-stc="a" {...(attrs || {})}>
        <Segmente forme="capsule" className="stc-seg" libelle={libelle} valeur={valeur} onChange={choisir}
          options={vus.map((o) => ({ cle: o.cle, n: undefined, attrs: o.attrs,
            // Le nombre dans le libellé (pas le `n` du segmenté : Ventes et Achats le collaient au nom, règles d'écran d'avant).
            libelle: o.cle === valeur && texteNCourt(o.n) ? <span className="stc-seg-lib">{o.libelle}<span className="stc-seg-n">{texteNCourt(o.n)}</span></span> : o.libelle }))}/>
        {autres.length ? <Pilule rond icone={<IconeV3 nom="points" taille={20}/>} libelle={tr('stc.autres')} onClick={() => setFeuille(true)}
          className="stc-rond" attrs={{ 'data-stc-autres': String(autres.length), 'aria-haspopup': 'dialog' }}/> : null}
        <FeuilleStatuts ouverte={feuille} onFermer={() => setFeuille(false)} titre={tr('stc.autres')} options={autres} valeur={valeur} choisir={choisir}/>
      </div>
    );
  }
  if (forme === 'b') {
    return (
      <div className={'stc stc-b ' + className} data-stc="b" {...(attrs || {})}>
        {/* (19 déc., onglets-sites — audit de design §1.6) `avant` : la puce des sites (BarreSitesComptes `fusion`) EN TÊTE de la même
            ligne, hors du groupe radio (elle ouvre une feuille, ce n'est pas un statut). */}
        <div ref={defile} className={'stc-defile' + (avant ? ' stc-avec-sites' : '') + (ligneClasse ? ' ' + ligneClasse : '')} role={avant ? undefined : 'radiogroup'} aria-label={avant ? undefined : libelle}>
          {avant}
          <Radios avec={!!avant} libelle={libelle}>
          {options.map((o) => (
            <button key={o.cle} type="button" role="radio" aria-checked={o.cle === valeur ? 'true' : 'false'} className="stc-puce" data-stc-cle={o.cle}
              onClick={() => choisir(o.cle)} {...(o.attrs || {})} aria-pressed={undefined}>
              <span className="stc-puce-lib">{o.libelle}</span>
              {(() => {
                const t = texteNCourt(o.n);
                const place = 'n' in o ? (Number.isFinite(chVus[o.cle]) ? chVus[o.cle] : 3) : 0;
                return t || place ? <span className="stc-puce-n" aria-hidden={t ? undefined : 'true'} style={place ? { minWidth: place + 'ch' } : undefined}>{t}</span> : null;
              })()}
            </button>
          ))}
          </Radios>
        </div>
      </div>
    );
  }
  if (forme === 'c') {
    return (
      <div className={'stc stc-c ' + className} data-stc="c" {...(attrs || {})}>
        <button type="button" className="stc-titre" aria-haspopup="dialog" aria-label={libelle + ' : ' + (choisi ? choisi.libelle : '')}
          onClick={() => setFeuille(true)} data-stc-titre={choisi ? choisi.cle : ''}>
          <span className="stc-titre-lib">{choisi ? choisi.libelle : ''}</span>
          {choisi && texteNCourt(choisi.n) ? <span className="stc-titre-n">{texteNCourt(choisi.n)}</span> : null}
          <svg className="stc-titre-chevron" width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <FeuilleStatuts ouverte={feuille} onFermer={() => setFeuille(false)} titre={tr('stc.titre')} options={options} valeur={valeur} choisir={choisir}/>
      </div>
    );
  }
  return null;
}
