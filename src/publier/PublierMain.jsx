// « Tout pour publier à la main » + l'accompagnement pas à pas (22 déc., annonce-complete). La règle : src/publier/publierMain.js.
// Pour qui publie lui-même sur Vinted (téléphone, app Vinted, sans extension) : les photos (dans l'ordre, la couverture
// d'abord, marquées par SA fiche), un « Copier » par texte, chaque valeur telle qu'il faut la choisir dans Vinted, « Copier tout ».
// La première fois, une étape à la fois (« Suivant ») ; ensuite la liste entière.
import React from 'react';
import { Feuille, Bouton, Glyphe, Pourquoi } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { etapesVinted, texteToutCopier, nomPhotos, CLE_ACCOMPAGNEMENT, premiereFois, noterAccVu } from './publierMain.js';
import '../enAttente/fiche-guidee.css';

async function copier(t) { try { await navigator.clipboard.writeText(t); return true; } catch (_) { return false; } }

export default function PublierMain({ M, fiche, numero, photos = [], ouverte = true, onFermer }) {
  const etapes = React.useMemo(() => etapesVinted(fiche, photos.length), [fiche, photos.length]);
  const [guide] = React.useState(() => { try { return premiereFois(M && M.load ? M.load(CLE_ACCOMPAGNEMENT, null) : null); } catch (_) { return true; } });
  const [ici, setIci] = React.useState(0);
  const [copie, setCopie] = React.useState('');
  const [sortie, setSortie] = React.useState('');
  const vue = (e) => (e.cle === 'envoi' && e.valeur ? tr('apm.colis.' + e.valeur) : e.valeur);
  const fini = () => { try { if (M && M.save) M.save(CLE_ACCOMPAGNEMENT, noterAccVu(M.load(CLE_ACCOMPAGNEMENT, null))); } catch (_) {} };
  React.useEffect(() => { if (!guide) return; if (ici >= etapes.length - 1) fini(); }, [ici]); // eslint-disable-line react-hooks/exhaustive-deps
  const faireCopie = async (cle, t) => { const ok = await copier(t); setCopie(ok ? cle : ''); };
  const sortirPhotos = async () => {
    if (!photos.length) return;
    try { const { sortirPhotosMarquees } = await import('../enAttente/photos.js'); const r = await sortirPhotosMarquees(M, photos, numero, nomPhotos(numero)); const x = r.sortie;
      setSortie(x === 'sansMarque' ? tr('ea.sortie.sansMarque') : x === 'partage' || x === 'telecharge' ? tr('ea.photosSorties', { n: photos.length }) : x === 'pretes' ? tr('ea.photosTouche') : x === 'annule' ? '' : tr('ea.photosPasSorties'));
    } catch (_) { setSortie(tr('ea.photosPasSorties')); }
  };
  const visibles = guide ? etapes.slice(0, ici + 1) : etapes;
  const tout = texteToutCopier(etapes.map((e) => ({ ...e, valeur: vue(e) })), (k) => tr('apm.e.' + k));
  return (
    <Feuille ouverte={ouverte} onFermer={() => { fini(); if (onFermer) onFermer(); }} titre={tr('apm.titre')} detente="pleine" attrs={{ 'data-pm': '', 'data-pm-guide': guide ? '1' : '0' }}
      pied={<div className="na-pied">{guide && ici < etapes.length - 1
        ? <Bouton variante="plein" large icone={<Glyphe nom="chevron" taille={18}/>} onClick={() => setIci((i) => Math.min(etapes.length - 1, i + 1))} attrs={{ 'data-pm-suivant': String(ici) }}>{tr('apm.suivant')}</Bouton>
        : <Bouton variante="plein" large icone={<Glyphe nom={copie === 'tout' ? 'check' : 'link'} taille={18}/>} onClick={() => faireCopie('tout', tout)} attrs={{ 'data-pm-copier': 'tout' }}>{tr(copie === 'tout' ? 'apm.copie' : 'apm.copierTout')}</Bouton>}</div>}>
      <p className="na-note pm-phrase">{tr(guide ? 'apm.phraseGuide' : 'apm.phrase')}</p>
      <ol className="pm-etapes" data-pm-ordre={etapes.map((e) => e.cle).join(',')}>
        {visibles.map((e, i) => (
          <li key={e.cle} className={'na-carte pm-etape' + (guide && i === ici ? ' is-ici' : '')} data-pm-etape={e.cle} data-pm-vide={e.valeur ? undefined : ''}>
            <p className="pm-tete"><span className="pm-n">{i + 1}</span><span className="pm-nom">{tr('apm.e.' + e.cle)}</span></p>
            {e.cle === 'photos'
              ? <button type="button" className="na-prop-modifier" onClick={sortirPhotos} disabled={!photos.length} data-pm-photos={String(photos.length)}><Glyphe nom="save" taille={16}/><span>{tr('apm.photos', { n: photos.length })}</span></button>
              : <p className={'pm-valeur' + (e.cle === 'description' ? ' pm-long' : '')} data-pm-valeur={e.cle}>{vue(e) || tr('apm.aRemplir')}</p>}
            {/* (29 déc., revue) l'aide d'une étape : sous l'étape EN COURS du mode guidé seulement (§7, une phrase par bloc) */}
            {guide && i === ici ? <p className="pm-pq">{tr('apm.pq.' + e.cle)}</p> : null}
            {e.cle === 'photos' && sortie ? <p className="pm-pq" role="status" data-pm-sortie="">{sortie}</p> : null}
            {e.copie && e.valeur ? <button type="button" className="na-prop-modifier" onClick={() => faireCopie(e.cle, e.valeur)} data-pm-copier={e.cle}><Glyphe nom={copie === e.cle ? 'check' : 'link'} taille={16}/><span>{tr(copie === e.cle ? 'apm.copie' : 'apm.copier')}</span></button> : null}
            {e.cle === 'description' && e.mots ? <button type="button" className="na-prop-modifier" onClick={() => faireCopie('motsCles', e.mots)} data-pm-copier="motsCles"><Glyphe nom={copie === 'motsCles' ? 'check' : 'link'} taille={16}/><span>{tr(copie === 'motsCles' ? 'apm.copie' : 'apm.copierMots')}</span></button> : null}
          </li>))}
      </ol>
      <Pourquoi attrs={{ 'data-pm-pourquoi': '' }}>{tr('apm.pourquoi')}</Pourquoi>
    </Feuille>
  );
}
