// ── src/natif/ecrans/FeuilleFiltres.jsx — LA FEUILLE « FILTRES » D'ANNONCES AU TÉLÉPHONE (9 déc. ; refaite le 31 déc. 2026) ──────────
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { cx } from '../outils.js';
import { titreTaille } from '../../famillesTailleNoms.js';
import { BlocFiltre, GrilleFiltre, RappelActifs } from '../../filtres/pieces.jsx';
import { FeuilleV4, GroupeV4, RangV4 } from './AnnoncesV4.jsx';

// ── 03 FILTRES ── Site (pilules) · État › · Compte › · Trier par › · Ancienneté › · Photo en double ⊙ · « Voir N annonces ».
// Chaque choix s'applique TOUT DE SUITE (la liste derrière bouge sous la feuille) ; le bouton ferme. « Effacer » remet tout au défaut.
// `sous` : la feuille de choix d'une rangée (État, Trier par, Ancienneté) — une liste à coche, le choix ferme et revient ici.
export function FeuilleFiltres({ ouverte, onFermer, sites = [], site = 'tous', onSite, etat, etats = [], onEtat, compte = '', onCompte, tri, tris = [], onTri,
  anciennete, anciennetes = [], onAnciennete, photo = null, onPhoto, n, onEffacer, facettes = null, actifs = [], favoris = null, regroupe = '', onRegroupe = null, sectionsTaille = null }) {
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
        <GrilleFiltre simple colonnes={etats.length === 4 ? 2 : 3} choisis={[etat]} onToucher={onEtat} libelle={tr('v4a.etat')} options={etats.map((o) => ({ cle: o.cle, libelle: o.libelle, n: o.n != null ? o.n : null, attrs: { 'data-ad-v4-choix-cle': o.cle } }))}/>
      </BlocFiltre>
      {/* (31 déc.) « Avec favoris », « Sans favoris » : la rangée au-dessus de la liste porte le rangement et le tri, ils sont ici. */}
      {favoris && favoris.length ? <BlocFiltre titre={tr('va.favoris')} attrs={{ 'data-af-section': 'favoris' }}>
        <GrilleFiltre colonnes={2} choisis={favoris.filter((p) => p.presse).map((p) => p.cle)} onToucher={(k) => { const p = favoris.find((x) => x.cle === k); if (p) p.onClick(); }} libelle={tr('va.favoris')}
          options={favoris.map((p) => ({ cle: p.cle, libelle: p.lib, n: p.n, attrs: { 'data-ad-puce': p.cle, 'data-ad-puce-n': String(p.n) } }))}/>
      </BlocFiltre> : null}
      {facettes}
      <BlocFiltre titre={tr('v4a.anciennete')} attrs={{ 'data-af-section': 'anciennete', 'data-ad-v4-r': 'anciennete' }}>
        <GrilleFiltre simple colonnes={3} choisis={[anciennete]} onToucher={onAnciennete} libelle={tr('v4a.anciennete')} options={anciennetes.map((o) => ({ cle: o.cle, libelle: o.libelle, n: o.n != null ? o.n : null, attrs: { 'data-ad-v4-choix-cle': o.cle } }))}/>
      </BlocFiltre>
      {onRegroupe ? <BlocFiltre titre={tr('va.regrouper')} attrs={{ 'data-af-section': 'regrouper' }}><ChoixRegroupe sections={sectionsTaille} valeur={regroupe} onChoix={onRegroupe}/></BlocFiltre> : null}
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
export const ChoixRegroupe = ({ valeur = '', onChoix, sections = null }) => <GrilleFiltre simple colonnes={3} choisis={[valeur]} onToucher={onChoix} libelle={tr('va.regrouper')}
  options={['', 'marque', 'taille', 'compte', 'prix', 'anciennete'].map((k) => ({ cle: k, libelle: k === 'taille' && sections ? titreTaille(sections) : tr('va.par.' + (k || 'rien')), attrs: { 'data-ens-regrouper': k || 'rien' } }))}/>;
