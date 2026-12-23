// ══════════════════════════════════════════════════════════════════════════════
//  « EN PRÉPARATION · N » — l'accueil du studio (17 déc. 2026, lot studio-suite)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « je ne peux même pas retrouver mes annonces en cours de création, donc les photos auxquelles j'attribue
// un numéro ». En tête de l'accueil du studio (l'écran « Studio » vide, là où il revient après « Plus tard » ou en fermant
// l'appareil) : les articles créés et pas encore postés — la photo, le N° (celui de la fiche, jamais un autre), le nombre de
// photos, ce qui manque (la règle du robot, src/publier/pretRobot.js). Toucher une rangée ⇒ là où il s'était arrêté (la fiche,
// sur ce qui manque ; « Prête » ⇒ « Où vendre »). La règle : src/atelier/enPreparation.js. Aucune invitation à écrire un N°.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Glyphe } from '../natif/icones.jsx';
import { articlesEnPreparation, portesDe } from './enPreparation.js';

const MAX_RANGEES = 5;
// Le nom de la rangée : SON titre, sinon marque + modèle saisis ; rien de connu ⇒ « Article sans titre » (jamais deviné).
const nomDe = (f) => { const t = String((f && f.titre) || '').trim() || [f && f.marque, f && f.modele].map((x) => String(x || '').trim()).filter(Boolean).join(' ');
  return t ? t.slice(0, 40) : tr('stu.prep.sansTitre'); };

// `vigLocales` : { [cléN°]: dataURL } — la 1re photo des articles de CETTE séance (aucune lecture à attendre) ;
// `onReprendre(article)` ; `onToutVoir()` : « Mes articles ».
export default function EnPreparation({ M, vigLocales = null, onReprendre, onToutVoir = null }) {
  const cle = M.cleNum || ((v) => String(v == null ? '' : v).trim().toUpperCase());
  const [tic, setTic] = React.useState(0);
  React.useEffect(() => { const f = () => setTic((n) => n + 1); window.addEventListener('vrm:en-attente', f); return () => window.removeEventListener('vrm:en-attente', f); }, []);
  const liste = React.useMemo(() => {
    // La valeur EN ATTENTE de `save` d'abord (`chargerPublie`) : l'article créé à l'instant est là, sans attendre l'écriture.
    const lire = typeof M.chargerPublie === 'function' ? M.chargerPublie : M.load;
    try { return articlesEnPreparation(lire('vrm_fiches_neuves', {}) || {}, { portes: portesDe(lire, cle), cle }); } catch (_) { return []; }
  }, [M, tic]); // eslint-disable-line react-hooks/exhaustive-deps
  const montres = liste.slice(0, MAX_RANGEES);
  const [vig, setVig] = React.useState({});
  const cleVig = montres.map((x) => x.fiche.numero).join(',');
  React.useEffect(() => {
    if (!montres.length) return undefined;
    let vivant = true;
    const nums = montres.map((x) => x.fiche.numero);
    const lire = typeof M.lireVignettesArticles === 'function' ? Promise.resolve(M.lireVignettesArticles(nums))
      : M.STUDIO_BASE ? import('../enAttente/vignettes.js').then((m) => m.lireVignettesStudio(M.STUDIO_BASE, cle, nums)) : Promise.resolve(null);
    lire.then((x) => { if (vivant && x) setVig(x); }, () => {});
    return () => { vivant = false; };
  }, [cleVig]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!liste.length) return null;
  return (
    <section className="stu-prep" aria-labelledby="stu-prep-t" data-stu-prep={String(liste.length)}>
      <h3 id="stu-prep-t" className="stu-prep-titre">{tr('stu.prep.titre', { n: liste.length })}</h3>
      <div className="atv-carte atv-liste stu-prep-liste">
        {montres.map((x) => {
          const k = cle(x.fiche.numero);
          const u = (vigLocales && vigLocales[k]) || vig[k] || '';
          const etat = x.prete ? tr('ea.pret.prete') : tr('ea.pret.manque', { l: tr('ea.pret.champ.' + x.manque) });
          return (
            <button key={x.fiche.id} type="button" className="atv-ligne atv-ligne-bouton stu-prep-ligne" onClick={() => onReprendre(x)}
              data-stu-prep-ligne={x.fiche.numero} data-stu-prep-manque={x.prete ? 'pret' : x.manque}>
              <span className="atv-vig">{u ? <img src={u} alt="" draggable="false"/> : <Glyphe nom="image" taille={16}/>}</span>
              <span className="atv-ligne-txt"><b><span className="atv-num">{x.fiche.numero}</span>{' ' + nomDe(x.fiche)}</b>
                <small>{tr('atv.nPhotos', { n: x.n }) + ' · ' + etat}</small></span>
              <Glyphe nom="chevron" taille={16}/>
            </button>);
        })}
      </div>
      {liste.length > MAX_RANGEES && onToutVoir ? <button type="button" className="atv-lien stu-prep-tout" onClick={onToutVoir} data-stu-prep-tout="">{tr('stu.prep.tout', { n: liste.length })}</button> : null}
    </section>);
}
