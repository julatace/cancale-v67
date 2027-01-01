// ── src/natif/ecrans/AnnoncesEnsemble.jsx — LA VUE D'ENSEMBLE DES ANNONCES (31 déc. 2026) ─────────────────────────────────────────
// Julien : « une vision plus globale de mes annonces sur Vinted ; trier par marque, par taille ». Trois pièces, au téléphone :
//   <BandeEnsemble>    en tête : la valeur en vente, les vues, les favoris, les sans vente, à republier, les masquées. « En ligne »,
//                      « Brouillons » et « Toutes » sont déjà dites par les pilules juste au-dessus (un nombre ne s'écrit qu'une fois,
//                      §7). Chaque chiffre OUVRE sa liste ; « Détail » ouvre la répartition.
//   <FeuilleRepartition> par marque, par taille, par compte : le nombre et la valeur ; toucher = filtrer.
//   <ListeGroupee>     la liste rangée par marque, taille, compte, prix ou ancienneté : une ligne par groupe, qui s'ouvre sur place.
// VUES PURES : tout nombre arrive calculé par SA règle (compterArticles, vuesFavorisEnLigne, valeurStockAffiche, grouperArticles) ;
// `null` = pas su ⇒ « — », une valeur partielle dit « au moins ».
import React from 'react';
import { tr, nombre } from '../../i18n/index.js';
import { FeuilleV4 } from './AnnoncesV4.jsx';
import { VignetteV4 } from '../v4.jsx';
import { AvatarCompte } from '../CompteV4.jsx';
import { Chevron } from '../../filtres/pieces.jsx';
import { parSection, comparerRangees, enLigneSeule } from '../../famillesTaille.js';
import { nomFamille, nomValeur, titreTaille } from '../../famillesTailleNoms.js';
import { GabaritChiffre } from '../../abonnement/ChiffreFerme.jsx';
import './annonces-ensemble.css';

const eur0 = (c) => { try { return nombre(Math.round(c / 100)) + ' €'; } catch (_) { return Math.round(c / 100) + ' €'; } };
export const valeurTexte = (centimes, partiel = false) => (centimes == null ? '—' : partiel ? tr('va.auMoins', { v: eur0(centimes) }) : eur0(centimes));

// `cases` : [{ cle, lib, v (texte | null), ferme (une somme hors de son offre : le cadenas), actif, onClick, attrs }] — six au plus, deux rangées de trois, hauteur FIXE (rien ne saute).
// `bas` (facultatif) : une ligne sur toute la largeur, sous les cases — { icone, lib, v, actif, onClick, attrs } (« En vérification »).
export function BandeEnsemble({ cases = [], onDetail = null, attente = false, bas = null }) {
  return (
    <div className="ens-bande" data-ens-bande="" aria-busy={attente ? 'true' : undefined} role="group" aria-label={tr('va.ensemble')}>
      <div className="ens-cases">
        {cases.map((c) => <button key={c.cle} type="button" className="ens-case" aria-pressed={c.actif ? 'true' : 'false'} onClick={c.onClick} disabled={attente || undefined} data-ens={c.cle} data-ens-v={c.ferme ? 'ferme' : c.v == null ? '' : String(c.v)} {...(c.attrs || {})}>
          <span className="ens-v" data-ens-long={!attente && typeof c.v === 'string' && c.v.length > 9 ? '' : undefined}>{attente ? '' : c.ferme ? <GabaritChiffre type="eur"/> : c.v == null ? '—' : c.v}</span><span className="ens-lib">{c.lib}</span></button>)}
      </div>
      {onDetail ? <button type="button" className="ens-detail" onClick={onDetail} disabled={attente || undefined} aria-haspopup="dialog" data-ens-detail="">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 20V11M12 20V4M19 20v-6"/></svg><span>{tr('va.detail')}</span></button> : null}
      {bas ? <button type="button" className="ens-case ens-bas" aria-pressed={bas.actif ? 'true' : 'false'} onClick={bas.onClick} disabled={attente || undefined} data-ens={bas.cle} {...(bas.attrs || {})}>
        {bas.icone}<span className="ens-lib">{bas.lib}</span><span className="ens-v">{attente ? '' : bas.v == null ? '—' : bas.v}</span></button> : null}
    </div>
  );
}

// Le nom d'un groupe : la valeur LUE, sinon ce qui manque (« Sans marque lue »), sinon la tranche.
export function nomGroupe(g) {
  if (g.non) return tr('va.sans.' + g.par);
  if (g.par === 'taille') { const v = nomValeur(g), f = nomFamille(g.sec); return g.multi && v !== f ? v + ' · ' + f : v; }   // « 38 · Vêtements » : jamais deux « 38 » sans dire de quoi
  if (g.libelle) return g.libelle;
  if (!g.bornes) return '—';
  const [a, b] = g.bornes;
  if (g.par === 'prix') return b === Infinity ? tr('va.prix.plus', { a }) : a === 0 ? tr('va.prix.moins', { b }) : tr('va.prix.entre', { a, b });
  return b === Infinity ? tr('va.age.plus', { a }) : a === 0 ? tr('va.age.moins', { b }) : tr('va.age.entre', { a, b });
}
const sousGroupe = (g) => [tr('v4a.f.n', { n: g.n }), g.nEnLigne ? valeurTexte(g.valeur, g.nSansPrix > 0 && g.valeur != null) : ''].filter(Boolean).join(' · ');

function Barres({ groupes: l, onChoisir, max = 6, cle }) {
  const [tout, setTout] = React.useState(false);
  const haut = Math.max(1, ...l.map((g) => g.n));
  const vus = tout ? l : l.slice(0, max);
  return (<>
      <div className="ens-barres">
        {vus.map((g) => <button key={g.cle} type="button" className="ens-barre" onClick={() => onChoisir(g)} data-ens-rep-cle={g.cle} data-ens-rep-n={String(g.n)} data-ens-non={g.non ? '1' : undefined}>
          {cle === 'compte' && !g.non ? <AvatarCompte compte={{ uid: g.compte, login: g.libelle, site: g.site }} taille={24} site={false}/> : null}
          <span className="ens-barre-t">{g.par === 'taille' && !g.non ? nomValeur(g) : nomGroupe(g)}</span>
          <span className="ens-barre-n">{nombre(g.n)}</span>
          <span className="ens-barre-v">{g.sansSomme ? '' : valeurTexte(g.valeur)}</span>
          <span className="ens-barre-f" aria-hidden="true"><i style={{ width: Math.max(1.5, (g.n / haut) * 100) + '%' }}/></span>
        </button>)}
      </div>
      {l.length > max ? <button type="button" className="flt-lien" aria-expanded={tout ? 'true' : 'false'} onClick={() => setTout((v) => !v)} data-ens-tout={cle}><span>{tout ? tr('v4a.f.moins') : tr('v4a.f.voirTout', { n: nombre(l.length) })}</span><Chevron ouvert={tout}/></button> : null}
  </>);
}
function Repartition({ titre, groupes, onChoisir, max = 6, cle }) {
  const l = Array.isArray(groupes) ? groupes : [];
  if (!l.some((g) => !g.non)) return null;
  return (
    <section className="ens-rep" data-ens-rep={cle} aria-label={titre}>
      <h3 className="flt-titre">{titre}</h3>
      <Barres groupes={l} onChoisir={onChoisir} max={max} cle={cle}/>
    </section>
  );
}
// Des tailles en colonnes (la hauteur dit le nombre) ; toucher = filtrer. Une famille par bloc (src/famillesTaille.js), dans son ordre ; les
// livres, jeux, déco… : leurs catégories en barres, jamais une taille. Une seule famille ⇒ un seul bloc, sans nom de famille.
function Colonnes({ groupes, onChoisir }) {
  const haut = Math.max(1, ...groupes.map((g) => g.n));
  return <div className="ens-cols" data-ens-defile={groupes.length > 11 ? '1' : undefined}>
    {groupes.map((g) => <button key={g.cle} type="button" className="ens-col" onClick={() => onChoisir(g)} aria-label={nomGroupe(g) + ' · ' + sousGroupe(g)} data-ens-rep-cle={g.cle} data-ens-rep-n={String(g.n)}>
      <span className="ens-col-n" aria-hidden="true">{nombre(g.n)}</span><span className="ens-col-b" aria-hidden="true"><i style={{ height: Math.max(3, (g.n / haut) * 100) + '%' }}/></span><span className="ens-col-t" aria-hidden="true">{String(nomValeur(g)).split('/')[0].trim()}</span></button>)}
  </div>;
}
function Tailles({ groupes, onChoisir, nonLues = 0 }) {
  const l = Array.isArray(groupes) ? groupes : [], non = l.find((g) => g.non) || null, S = parSection(l.slice().sort(comparerRangees));
  if (!S.length) return null;
  return (
    <section className="ens-rep" data-ens-rep="taille" aria-label={titreTaille(S.map((s) => s.sec))}>
      <h3 className="flt-titre">{titreTaille(S.map((s) => s.sec))}</h3>
      {S.map((s) => { const tailles = s.l.filter((g) => !enLigneSeule(g)), cats = s.l.filter(enLigneSeule), n = s.l.reduce((t, g) => t + g.n, 0);
        return <div key={s.sec} className="ens-fam" data-ens-fam={s.sec} data-ens-fam-n={String(n)}>
          {S.length > 1 ? <p className="ens-fam-t"><span>{nomFamille(s.sec)}</span><b>{nombre(n)}</b></p> : null}
          {tailles.length ? <Colonnes groupes={tailles} onChoisir={onChoisir}/> : null}
          {cats.length ? <Barres groupes={cats} onChoisir={onChoisir} cle={'cat-' + s.sec}/> : null}
          {s.sec === 'chaussures' && nonLues ? <p className="flt-note" data-ens-non-lues={String(nonLues)}>{tr('va.fam.nonLues', { n: nonLues })}</p> : null}
        </div>; })}
      {non ? <button type="button" className="flt-lien" onClick={() => onChoisir(non)} data-ens-rep-cle={non.cle} data-ens-non="1"><span>{tr('va.sans.taille') + ' · ' + nombre(non.n)}</span></button> : null}
    </section>
  );
}

export function FeuilleRepartition({ ouverte, onFermer, repartition = null, onChoisir, haut = null, note = '' }) {
  const R = repartition || {};
  return (
    <FeuilleV4 ouverte={ouverte} onFermer={onFermer} titre={tr('va.repartition')} className="flt-feuille" attrs={{ 'data-ens-feuille': '' }}>
      {ouverte && repartition ? <div className="ens-corps">
        {note ? <p className="flt-note ens-note">{note}</p> : null}
        {haut ? <div className="ens-haut" data-ens-haut="">{haut}</div> : null}
        <Repartition cle="marque" titre={tr('v4a.f.marque')} groupes={R.marque} onChoisir={onChoisir}/>
        <Tailles groupes={R.taille} nonLues={R.nonLues} onChoisir={onChoisir}/>
        <Repartition cle="etat" titre={tr('va.par.etat')} groupes={R.etat} onChoisir={onChoisir}/>
        {(R.compte || []).length > 1 ? <Repartition cle="compte" titre={tr('v4a.compte')} groupes={R.compte} onChoisir={onChoisir}/> : null}
        <Repartition cle="prix" titre={tr('v4a.prix')} groupes={R.prix} onChoisir={onChoisir}/>
        <Repartition cle="anciennete" titre={tr('v4a.anciennete')} groupes={R.anciennete} onChoisir={onChoisir}/>
      </div> : null}
    </FeuilleV4>
  );
}

// LA LISTE RANGÉE : une ligne par groupe (photo, nom, « 26 annonces · 1 420 € »), qui s'ouvre sur place. Fermées à l'arrivée : c'est
// la vue d'ensemble ; un seul groupe ⇒ ouvert. `rendre(articles, groupe)` : la même liste ou grille que l'écran, virtualisée.
export function ListeGroupee({ groupes, rendre, cleVue = '' }) {
  const [ouverts, setOuverts] = React.useState(() => new Set());
  React.useEffect(() => { setOuverts(new Set()); }, [cleVue]);
  const seul = groupes.length === 1;
  const estOuvert = (g) => seul || ouverts.has(g.cle);
  const tous = groupes.length > 0 && groupes.every(estOuvert);
  const basculer = (k) => setOuverts((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  return (
    <div className="ens-groupes" data-ens-groupes={String(groupes.length)}>
      {groupes.length > 1 ? <div className="ens-groupes-tete"><span className="flt-note">{tr('va.groupes', { n: groupes.length })}</span>
        <button type="button" className="flt-lien" onClick={() => setOuverts(tous ? new Set() : new Set(groupes.map((g) => g.cle)))} data-ens-deplier={tous ? 'fermer' : 'ouvrir'}><span>{tous ? tr('va.toutFermer') : tr('va.toutOuvrir')}</span></button></div> : null}
      {groupes.map((g) => { const o = estOuvert(g); const photo = (g.articles.find((a) => a.photo) || {}).photo || '';
        return <section key={g.cle} className="ens-groupe" data-ens-groupe={g.cle} data-ens-groupe-n={String(g.n)} data-ens-groupe-v={g.valeur == null ? '' : String(g.valeur)}>
          <button type="button" className="ens-groupe-t" aria-expanded={o ? 'true' : 'false'} onClick={() => basculer(g.cle)}>
            {g.par === 'compte' && !g.non ? <AvatarCompte compte={{ uid: g.compte, login: g.libelle, site: g.site }} taille={40} site={false}/> : <VignetteV4 src={photo} taille={40} rayon={10}/>}
            <span className="ens-groupe-x"><span className="ens-groupe-nom">{nomGroupe(g)}</span><span className="ens-groupe-s">{sousGroupe(g)}</span></span>
            <Chevron ouvert={o}/>
          </button>
          {o ? <div className="ens-groupe-c">{rendre(g.articles, g)}</div> : null}
        </section>; })}
    </div>
  );
}
