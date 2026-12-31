// ── src/natif/ecrans/AnnoncesV4.jsx — ANNONCES AU TÉLÉPHONE, LA MAQUETTE v4 VALIDÉE (9 déc.) ─────────────────────────────────
// Julien (9 déc.) : « fais exactement ça », « enlève les textes de merde », « que le chargement ne fasse pas bouger les boutons ».
// Maquettes : 02 Annonces · 03 Filtres · 04 « ⋯ » · 24 Compte (docs : scratchpad v4-maquettes/png). Les pièces de CES feuilles :
//   <GroupeV4 lab>            une liste groupée (rayon 22, padding 0 16, filet entre les rangées), son en-tête 13 gris
//   <RangV4 ic site t val fin sw onClick>   une rangée de 54 : icône 30 (rayon 9) ou lettre du site, texte 16, valeur 15 grise, chevron
//   <IcoV4 nom>               les traits de la maquette (repub, partager, crayon, photo, check, prix, masquer, tag, graphique…)
//   <FeuilleV4>               la feuille de la maquette (#121215 ≈ fond/carte mêlés, rayon 30, titre 22/700 à gauche, rond ✕ à droite)
// VUES PURES : aucune lecture, aucune règle. Tout nombre arrive déjà calculé ; `null` = pas su (« — »), jamais un 0 inventé.
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { Feuille } from '../Feuille.jsx';
import { cx } from '../outils.js';
import { MarqueSite } from '../../plateformes/MarqueSite.jsx';   // (15 déc., rendu-sites) la marque unique
import { BlocFiltre, GrilleFiltre, RappelActifs } from '../../filtres/pieces.jsx';
import { AvatarCompte } from '../CompteV4.jsx';   // (9 déc.) la photo du compte (maquette 24 + demande de Julien)
// (10 déc., budget de vitesse) La feuille v4 (src/natif/v4-annonces.css) n'est plus importée ici : la fiche d'un article
// (Fiche.jsx) importe ce module, et la fiche est préchargée au repos sur CHAQUE écran — elle pesait 6 Ko sur l'ouverture de
// Ma journée et d'Argent. Les écrans qui la montrent d'emblée (Annonces, la Loupe, Republier) l'importent eux-mêmes ; la fiche
// la demande à son ouverture et attend qu'elle soit là pour se dessiner (`useCssAnnoncesV4`, rien ne bouge).
let promesseCss = null, cssPret = false;
export function chargerCssAnnoncesV4() {
  if (!promesseCss) promesseCss = import('../v4-annonces.css').then(() => { cssPret = true; }, () => { promesseCss = null; cssPret = true; });
  return promesseCss;
}
export function useCssAnnoncesV4() {
  const [pret, poserPret] = React.useState(() => cssPret);
  React.useEffect(() => { if (pret) return undefined; let vivant = true; chargerCssAnnoncesV4().then(() => { if (vivant) poserPret(true); }); return () => { vivant = false; }; }, [pret]);
  return pret;
}

const TRAITS = {
  repub: 'M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2M20 4v5h-5M4 20v-5h5',
  partager: 'M12 3v12M7 8l5-5 5 5M5 13v7h14v-7',
  crayon: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  photo: 'M4 7h3l2-2h6l2 2h3v12H4zM12 16a3 3 0 100-6 3 3 0 000 6z',
  check: 'M5 12l5 5 9-10',
  prix: 'M12 3v18M16 7H10a3 3 0 000 6h4a3 3 0 010 6H7',
  euro: 'M4 10h12M4 14h9M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2',   // (17 déc.) le tracé « euro » de ICON_PATHS : le prix d'achat (plus le « $ »)
  masquer: 'M3 3l18 18M10.6 6.1A10 10 0 0112 6c6 0 10 6 10 6a17 17 0 01-3 3.5M6.6 6.6A17 17 0 002 12s4 6 10 6a9 9 0 004-1',
  tag: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01',
  graphique: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
  coeur: 'M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z',
  filtre: 'M4 7h16M7 12h10M10 17h4',
  plus3: 'M5 12h.01M12 12h.01M19 12h.01',
  retour: 'M14 6l-6 6 6 6',
  fermer: 'M6 6l12 12M18 6L6 18',
  lien: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  grille: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  lignes: 'M4 6h16M4 12h16M4 18h16',
  sync: 'M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2M20 4v5h-5M4 20v-5h5',
  menu: 'M4 6h16M4 12h16M4 18h16',
  numero: 'M4 9h16M4 15h16M10 3L8 21M16 3l-2 18',
  baisse: 'M4 7l6 6 4-4 6 6M20 10v5h-5',
  alerte: 'M12 4l9 16H3zM12 10v4M12 17h.01',
  loupe: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4.5-4.5',
  doc: 'M6 3h9l4 4v14H6zM14 3v5h5',
  histoire: 'M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
};
export function IcoV4({ nom, taille = 17, className = '' }) {
  const d = TRAITS[nom]; if (!d) return null;
  return <svg className={cx('n-v4a-ico', className)} width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={d}/></svg>;
}
const Chevron = () => <svg className="n-v4a-chev" viewBox="0 0 8 14" aria-hidden="true" focusable="false"><path d="M1 1l6 6-6 6"/></svg>;
// La case d'un site (maquette 24), 30 sur la surface 2. (15 déc., rendu-sites) Plus la LETTRE (V · L · e · VC) : la marque
// unique du site (src/plateformes/MarqueSite.jsx), monochrome ; un site inconnu garde ses deux premières lettres.
export const LettreSite = ({ site }) => <span className="n-v4a-site" aria-hidden="true" data-case-site={site || undefined}>{['vinted', 'leboncoin', 'ebay', 'vestiaire'].includes(site) ? <MarqueSite site={site} taille={16}/> : String(site || '?').slice(0, 2).toUpperCase()}</span>;

export function GroupeV4({ lab = '', attrs = null, className = '', children }) {
  const enfants = React.Children.toArray(children).filter(Boolean);
  if (!enfants.length) return null;
  return <>
    {lab ? <p className="n-v4a-lab">{lab}</p> : null}
    {/* (10 déc., accessibilite 390 : aria-required-children) pas de role="list" : ses rangées sont souvent des BOUTONS, qu'une liste
        ARIA n'admet pas ; le groupe se lit par son en-tête et ses rangées. */}
    <div className={cx('n-v4a-g', className)} {...(attrs || {})}>{enfants}</div>
  </>;
}

// UNE RANGÉE. `fin` : 'chev' (défaut quand elle se touche) · 'ok' (la coche du choix) · 'none' · un élément. `sw` : un interrupteur
// (true/false) ; `desactive` : visible, éteinte, la raison au survol et au lecteur d'écran.
export function RangV4({ ic = null, site = null, av = null, t, val = null, fin, sw, onClick = null, desactive = false, raison = '', attrs = null }) {
  const aSw = sw !== undefined;
  const finR = aSw ? <span className={cx('n-v4a-sw', sw && 'on')} aria-hidden="true"/> : fin === 'ok' ? <IcoV4 nom="check" taille={20} className="n-v4a-ok"/>
    : fin === 'none' ? null : fin && typeof fin === 'object' ? fin : (onClick || fin === 'chev') ? <Chevron/> : null;
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} className={cx('n-v4a-r', desactive && 'is-eteint')} role={onClick && aSw ? 'switch' : undefined}
      aria-checked={aSw ? (sw ? 'true' : 'false') : undefined} aria-disabled={desactive ? 'true' : undefined} title={desactive && raison ? raison : undefined}
      onClick={onClick && !desactive ? onClick : undefined} {...(attrs || {})}>
      {ic ? <span className="n-v4a-ic"><IcoV4 nom={ic}/></span> : null}
      {av || (site ? <LettreSite site={site}/> : null)}
      <span className="n-v4a-t">{t}</span>
      {val != null && val !== '' ? <span className="n-v4a-val">{val}</span> : null}
      {finR}
    </Tag>
  );
}

// LA FEUILLE de la maquette : la feuille native (poignée, voile, retour, Échap), son en-tête redessiné ; `droite` remplace le ✕
// (« Effacer » des Filtres).
export function FeuilleV4({ ouverte, onFermer, titre, droite = null, pied = null, attrs = null, className = '', children }) {
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={titre} className={cx('n-v4a-feuille', className)} droite={droite} pied={pied} attrs={attrs}>
      {children}
    </Feuille>
  );
}

// ── 03 FILTRES ── Site (pilules) · État › · Compte › · Trier par › · Ancienneté › · Photo en double ⊙ · « Voir N annonces ».
// Chaque choix s'applique TOUT DE SUITE (la liste derrière bouge sous la feuille) ; le bouton ferme. « Effacer » remet tout au défaut.
// `sous` : la feuille de choix d'une rangée (État, Trier par, Ancienneté) — une liste à coche, le choix ferme et revient ici.
export function FeuilleFiltres({ ouverte, onFermer, sites = [], site = 'tous', onSite, etat, etats = [], onEtat, compte = '', onCompte, tri, tris = [], onTri,
  anciennete, anciennetes = [], onAnciennete, photo = null, onPhoto, n, onEffacer, facettes = null, actifs = [], regroupe = '', onRegroupe = null }) {
  // (17 déc., annonces-filtres) `facettes` : les sections Plateforme · Compte · Marque · Taille · Couleur (src/natif/ecrans/AnnoncesFacettes.jsx,
  // chargées à l'ouverture), à choix multiples — elles remplacent les pilules « Site » et la rangée « Compte › ». « Voir N annonces »
  // reste collé en bas de la feuille (la liste des marques peut être longue).
  const [sous, setSous] = React.useState('');
  React.useEffect(() => { if (!ouverte) setSous(''); }, [ouverte]);
  const lib = (l, v) => (l.find((o) => o.cle === v) || {}).libelle || '';
  const voir = <button type="button" className="n-v4a-plein" onClick={onFermer} data-ad-v4-voir={n == null ? '' : String(n)}>
    <span className="n-v4a-plein-txt">{n == null ? tr('v4a.voirAttente') : tr('v4a.voir', { n })}</span>
  </button>;
  const choix = sous === 'tri' ? { titre: tr('v4a.trierPar'), l: tris, v: tri, f: onTri } : null;
  return <>
    <FeuilleV4 ouverte={ouverte && !sous} onFermer={onFermer} titre={tr('v4a.filtres')} className="flt-feuille" attrs={{ 'data-ad-v4-filtres': '' }}
      droite={<button type="button" className="n-v4a-lien" onClick={onEffacer} data-ad-v4-effacer="">{tr('v4a.effacer')}</button>}
      pied={facettes ? voir : null}>
      {/* (31 déc., Julien : « ces filtres ne sont vraiment pas beaux du tout ») De haut en bas : ce qui est posé (chacun sa croix), l'état,
          puis les sections aux cases ÉGALES, l'ancienneté, enfin le tri et le regroupement. Les choix courts se touchent en place. */}
      <RappelActifs items={actifs}/>
      <BlocFiltre titre={tr('v4a.etat')} attrs={{ 'data-af-section': 'etat', 'data-ad-v4-r': 'etat' }}>
        <GrilleFiltre simple colonnes={3} choisis={[etat]} onToucher={onEtat} libelle={tr('v4a.etat')} options={etats.map((o) => ({ cle: o.cle, libelle: o.libelle, n: o.n != null ? o.n : null, attrs: { 'data-ad-v4-choix-cle': o.cle } }))}/>
      </BlocFiltre>
      {facettes}
      <BlocFiltre titre={tr('v4a.anciennete')} attrs={{ 'data-af-section': 'anciennete', 'data-ad-v4-r': 'anciennete' }}>
        <GrilleFiltre simple colonnes={3} choisis={[anciennete]} onToucher={onAnciennete} libelle={tr('v4a.anciennete')} options={anciennetes.map((o) => ({ cle: o.cle, libelle: o.libelle, n: o.n != null ? o.n : null, attrs: { 'data-ad-v4-choix-cle': o.cle } }))}/>
      </BlocFiltre>
      {onRegroupe ? <BlocFiltre titre={tr('va.regrouper')} attrs={{ 'data-af-section': 'regrouper' }}><ChoixRegroupe valeur={regroupe} onChoix={onRegroupe}/></BlocFiltre> : null}
      {!facettes && sites.length > 1 ? <>
        <p className="n-v4a-lab">{tr('v4a.site')}</p>
        {/* (10 déc.) Les repères de la barre Plateformes (`data-fsc`, lus par les bancs : scripts/bancs/_fsc.cjs) : le même choix retenu. */}
        <div className="n-v4a-pilules" role="radiogroup" aria-label={tr('v4a.site')} data-fsc="annonces" data-fp-choix={site === 'tous' ? 'toutes' : site}
          data-fsc-options={['toutes', ...sites.map((s) => s.cle)].map((c) => c + ':').join('|')}>
          {[{ cle: 'tous', libelle: tr('v4a.tous') }, ...sites].map((s) => <button key={s.cle} type="button" role="radio" aria-checked={site === s.cle ? 'true' : 'false'} disabled={!!s.pasLu}
            className={cx('n-v4a-pilule', site === s.cle && 'on')} onClick={() => onSite(s.cle)} data-ad-v4-site={s.cle}
            data-fsc-site={s.cle === 'tous' ? undefined : s.cle} data-fsc-choix={s.cle === 'tous' ? 'toutes' : undefined}>{s.libelle}</button>)}
        </div>
      </> : null}
      <GroupeV4 attrs={{ 'data-ad-v4-rangees': '' }}>
        {onCompte && !facettes ? <RangV4 t={tr('v4a.compte')} val={compte || tr('v4a.tous')} onClick={onCompte} attrs={{ 'data-ad-v4-r': 'compte', 'data-fsc-ouvrir': 'comptes' }}/> : null}
        <RangV4 t={tr('v4a.trierPar')} val={lib(tris, tri)} onClick={() => setSous('tri')} attrs={{ 'data-ad-v4-r': 'tri' }}/>
        <RangV4 t={tr('v4a.photoDouble')} sw={!!photo} desactive={!onPhoto} onClick={onPhoto ? () => onPhoto(!photo) : () => {}} attrs={{ 'data-ad-v4-r': 'photo' }}/>
      </GroupeV4>
      {!facettes ? voir : null}
    </FeuilleV4>
    <FeuilleV4 ouverte={ouverte && !!choix} onFermer={() => setSous('')} titre={choix ? choix.titre : ''} attrs={{ 'data-ad-v4-choix': sous || undefined }}>
      {choix ? <GroupeV4>{choix.l.map((o) => <RangV4 key={o.cle} t={o.libelle} val={o.n != null ? nombre(o.n) : null} fin={choix.v === o.cle ? 'ok' : 'none'}
        onClick={() => { choix.f(o.cle); setSous(''); }} attrs={{ 'data-ad-v4-choix-cle': o.cle }}/>)}</GroupeV4> : null}
    </FeuilleV4>
  </>;
}

// « Regrouper par » (31 déc.) : rien, marque, taille, compte, prix, ancienneté — la même grille dans Filtres et dans la feuille du tri.
export const ChoixRegroupe = ({ valeur = '', onChoix }) => <GrilleFiltre simple colonnes={3} choisis={[valeur]} onToucher={onChoix} libelle={tr('va.regrouper')}
  options={['', 'marque', 'taille', 'compte', 'prix', 'anciennete'].map((k) => ({ cle: k, libelle: tr('va.par.' + (k || 'rien')), attrs: { 'data-ens-regrouper': k || 'rien' } }))}/>;

// ── 24 COMPTE ── « Tous les comptes » ✓, puis chaque compte : lettre du site, pseudo, son nombre (gris).
export function FeuilleCompte({ ouverte, onFermer, comptes = [], valeur = '', onChoisir }) {
  return (
    <FeuilleV4 ouverte={ouverte} onFermer={onFermer} titre={tr('v4a.compte')} attrs={{ 'data-ad-v4-compte': '', 'data-fsc-feuille': 'comptes' }}>
      <GroupeV4>
        <RangV4 t={tr('v4a.tousComptes')} fin={!valeur ? 'ok' : 'none'} onClick={() => onChoisir('')} attrs={{ 'data-ad-v4-compte-choix': '', 'data-fsc-choix': 'tous' }}/>
        {comptes.map((c) => <RangV4 key={c.cle} av={<AvatarCompte compte={{ uid: c.uid, login: c.login || c.libelle, site: c.site }} taille={28}/>} t={c.libelle} val={c.n != null ? nombre(c.n) : null} fin={valeur === c.cle ? 'ok' : 'none'}
          onClick={() => onChoisir(c.cle)} attrs={{ 'data-ad-v4-compte-choix': c.cle, 'data-fsc-compte': c.cle }}/>)}
      </GroupeV4>
    </FeuilleV4>
  );
}

// ── 04 « ⋯ » ── `haut` et `bas` : [{ cle, ic, t, val, onClick, desactive, raison }] ; `outils` : le troisième groupe (Affichage,
// Rafraîchir, Menu — ce que la barre du haut portait avant, gardé à deux touchers).
// (20 déc., Julien : « il y a beaucoup de choses […] tu pourrais le diviser, mieux le trier ») `groupes` : [{ cle, lab, items }] —
// chaque groupe porte SON titre court (« Créer », « Plusieurs annonces », « À régler », « Plus ») ; un groupe vide se tait.
// `haut`/`bas`/`outils` restent acceptés (trois groupes sans titre) pour qui les passe encore.
export function FeuillePlus({ ouverte, onFermer, groupes = null, haut = [], bas = [], outils = [] }) {
  const rang = (x) => <RangV4 key={x.cle} ic={x.ic} t={x.t} val={x.val} fin={x.fin} desactive={!!x.desactive} raison={x.raison || ''}
    onClick={x.onClick ? () => { onFermer(); x.onClick(); } : null} attrs={{ 'data-ad-v4-plus': x.cle, ...(x.attrs || {}) }}/>;
  const gs = Array.isArray(groupes) ? groupes : [{ cle: 'haut', items: haut }, { cle: 'bas', items: bas }, { cle: 'outils', items: outils }];
  return (
    <FeuilleV4 ouverte={ouverte} onFermer={onFermer} titre={tr('egalite.titre')} attrs={{ 'data-ad-v4-plus-feuille': '' }}>
      {gs.map((g) => <GroupeV4 key={g.cle} lab={g.lab || ''} attrs={{ 'data-ad-v4-plus-groupe': g.cle }}>{(g.items || []).filter(Boolean).map(rang)}</GroupeV4>)}
    </FeuilleV4>
  );
}
