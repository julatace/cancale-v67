// ═══════════════════════════════════════════════════════════════════════════
// LA FEUILLE DU « ? » (10 déc., main-vert — budget de démarrage) : sortie de src/composants/AideEcran.jsx.
// ═══════════════════════════════════════════════════════════════════════════
// Le bouton « ? » de chaque écran et l'hôte `vrm:aide` (AideEcran.jsx) sont au démarrage ; la feuille, ses fiches
// (src/aideFiches.js), ses gestes, son animation et sa vidéo arrivent À LA DEMANDE, préchargés à l'intention
// (survol, appui, focus du « ? », ou `vrm:aide`). Le Suspense de AideEcran.jsx entoure la feuille : elle paraît
// d'un bloc, jamais à moitié.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { SheetShell as SheetShellBase } from './SheetShell.jsx';
import { BoutonBase } from './Bouton.jsx';
import { AIDE_ECRANS, ARTICLES_AIDE } from '../aideEcrans.js';
import { ETAPES_ECRANS } from '../aideEtapes.js';
import { fichesPour, fichesEcran, chercherAide, pourVendeur, emmener, faqAide, questionsSupport, FICHES_AIDE } from '../aideFiches.js';
import { sitesPasProposes } from '../sitesProposes.js';   // (27 déc., Julien) seuls les sites proposés
// (lot vocabulaire-article) d'abord la phrase « article » écrite en entier (PHRASES_ARTICLE), sinon pourVendeur.
import { phraseVendeur } from '../profilVendeur.js';
import { AideAnimation } from './AideAnimation.jsx';
import { AideVideo } from './AideVideo.jsx';
import { NOMS_ECRANS_AIDE } from './AideEcran.jsx';
// (20 déc., demos-anim) « Voir comment ça marche · 20 s » : la démo animée de cet écran (src/demos/), sur SON toucher.
import { demosDeAide } from '../demos/regle.js';
import { DEMOS } from '../demos/scenarios.js';
// (14 nov., idées 136 et 139) « Revoir la visite de cet écran » et « Les mots de VRM ».
import { lazySur } from '../chargementSur.js';
// (24 nov., francais-demarrage) « Revoir la visite » et le glossaire viennent de src/accueilReste/ À LA DEMANDE : ce
// module (le « ? » de chaque écran) est au démarrage, eux et leur français n'y sont plus. Ils suspendent la feuille
// ENTIÈRE (le Suspense entoure la feuille) : elle paraît d'un bloc, jamais un bouton qui pousse le reste après coup ;
// préchargés à l'intention (survol, appui, focus du « ? », ou `vrm:aide`), la feuille s'ouvre aussitôt.
const chargerAccueilReste = () => import('../accueilReste/AccueilReste.jsx');
const RevoirVisite = lazySur(() => chargerAccueilReste().then((m) => ({ default: m.RevoirVisite })));
const GlossaireListe = lazySur(() => chargerAccueilReste().then((m) => ({ default: m.GlossaireListe })));

// (19 déc., clic partout) Le contenu du « ? » dans la langue choisie : la table (src/i18n/aideContenu.js) n'est chargée qu'hors
// français ; un texte sans traduction reste en français (l'audit `audit-aide-langues` exige qu'il n'y en ait aucun).
let AIDE_LANGUES = null;
function useAideLangue() {
  const langue = useLangue();
  const [, maj] = React.useState(0);
  React.useEffect(() => {
    if (langue === 'fr' || AIDE_LANGUES) return undefined;
    let vivant = true;
    import('../i18n/aideContenu.js').then((m) => { AIDE_LANGUES = m.AIDE_TRADUITE; if (vivant) maj((n) => n + 1); }).catch(() => {});
    return () => { vivant = false; };
  }, [langue]);
  return (fr) => (langue !== 'fr' && AIDE_LANGUES && AIDE_LANGUES[langue] && AIDE_LANGUES[langue][fr]) || null;
}

const Chevron = () => (
  <svg className="vrm-aide-chevron" width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" focusable="false"><path d="M5 3l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
);

// (11 nov., lot centre-aide) Une fiche « Comment faire » : la question, 1 à 3
// étapes, « M'y emmener » (src/aideFiches.js). Dépliée, une à la fois lisible.
// (22 déc., train app 5) `tx` : la traduction de la table (src/i18n/aideContenu.js) quand elle existe, sinon le texte tel quel.
function FicheAide({ f, ouverte, avecEcran, onEmmener, Bouton, tx = (x) => x }) {
  return (
    <li>
      <details className="vrm-aide-q vrm-aide-fiche" data-aide-fiche={f.id} data-aide-fiche-avance={f.avance ? '1' : undefined} open={ouverte ? true : undefined}>
        <summary><span>{tx(f.q)}{avecEcran ? <small className="vrm-aide-fiche-ou">{NOMS_ECRANS_AIDE[f.ecran] || ''}</small> : null}</span><Chevron/></summary>
        <ol className="vrm-aide-fiche-etapes">{f.etapes.map((e) => <li key={e}>{tx(e)}</li>)}</ol>
        <div className="vrm-aide-fiche-aller"><Bouton variante="secondaire" onClick={() => onEmmener(f)} data-aide-emmener={f.id}>M’y emmener</Bouton></div>
      </details>
    </li>
  );
}

// `vend` / `mode` : le profil du vendeur (src/profilVendeur.js) — les mots et les
// fiches suivent ; `ficheOuverte` / `requete` : ouverte depuis la loupe.
export function AideEcranFeuille({ cle, onClose, onSignaler, Feuille = SheetShellBase, Bouton = BoutonBase, vend = 'sneakers', mode = 'complet', ficheOuverte = null, requete = '' }) {
  const a = AIDE_ECRANS[cle];
  const traduit = useAideLangue();
  // Le texte de l'aide : sa traduction si la langue n'est pas le français, sinon la phrase « article » du vendeur.
  const texteAide = (fr) => traduit(fr) || pourVendeur(phraseVendeur(fr, vend), vend);
  const txFiche = (fr) => traduit(fr) || fr;   // une fiche : sa traduction si la table l'a (déjà « article », src/aideFiches.js `fichesPour`)
  const [etape, setEtape] = React.useState(-1);
  const [q, setQ] = React.useState(requete || '');
  const fiches = React.useMemo(() => fichesPour({ vend, mode, fermes: sitesPasProposes() }), [vend, mode]);
  const trouvees = React.useMemo(() => (q.trim() ? chercherAide(fiches, q) : null), [fiches, q]);
  React.useEffect(() => { if (!ficheOuverte) return; try { const el = document.querySelector(`[data-aide-fiche="${ficheOuverte}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); } catch (_) {} }, [ficheOuverte]);
  if (!a) return null;
  const article = ARTICLES_AIDE[a.article] ? (traduit(ARTICLES_AIDE[a.article]) || ARTICLES_AIDE[a.article]) : '';
  const etapes = (Array.isArray(ETAPES_ECRANS[cle]) ? ETAPES_ECRANS[cle] : []).map(texteAide);
  // L'écran : ses fiches ; la fiche demandée par la loupe passe en tête.
  let liste = trouvees || fichesEcran(fiches, cle);
  if (!trouvees && ficheOuverte && !liste.some((f) => f.id === ficheOuverte)) { const f = fiches.find((x) => x.id === ficheOuverte); if (f) liste = [f, ...liste]; }
  const allerA = (f) => { onClose && onClose(); emmener(f); };
  return (
    <Feuille onClose={onClose} titre={NOMS_ECRANS_AIDE[cle] ? tr('aideF.ecran.' + cle) : tr('aideF.aide')} sousTitre={etapes.length ? tr('aideF.gestes') : tr('aideF.questions')} z={10400} maxWidth={520} data-aide-feuille={cle}>
      {/* (13 nov., lot 49) LA vidéo de l'écran (30 s, la vraie app) : demandée seulement au toucher de « Regarder ». */}
      <AideVideo cle={cle}/>
      {/* (11 nov.) L'animation de l'écran : une scène par geste, le geste en cours s'allume dessous. */}
      <AideAnimation cle={cle} onEtape={setEtape}/>
      {/* (10 nov., lot J) EN TÊTE : les 3 à 5 gestes de cet écran (sans vidéo), texte de scripts/aide-contenu.cjs. */}
      {etapes.length ? (
        <ol className="vrm-aide-etapes" data-aide-etapes={etapes.length}>
          {etapes.map((e, i) => <li key={e} data-aide-etape={i + 1} data-aide-etape-actif={etape === i ? '1' : undefined} aria-current={etape === i ? 'step' : undefined}><span className="vrm-aide-etape-n" aria-hidden="true">{i + 1}</span><span>{e}</span></li>)}
        </ol>
      ) : null}
      {demosDeAide(cle).length ? (
        <div className="vrm-aide-demos" data-aide-demos="">
          {demosDeAide(cle).map((id) => (
            <Bouton key={id} variante="secondaire" data-aide-demo={id} onClick={() => { onClose && onClose(); try { window.dispatchEvent(new CustomEvent('vrm:demo', { detail: id })); } catch (_) {} }}>
              {tr('demo.voirQuoi', { quoi: tr('demo.titre.' + id), n: Math.round(DEMOS[id].duree / 1000) })}
            </Bouton>
          ))}
        </div>
      ) : null}
      {/* (14 nov., idée 136) « Revoir la visite de cet écran » : sur SON geste, la feuille se ferme d'abord. */}
      <RevoirVisite cle={cle} onAvant={onClose}/>
      {/* (11 nov.) « Comment faire… ? » : toutes les fiches, sans IA (src/aideFiches.js). */}
      <label className="vrm-aide-cherche" data-aide-cherche="">
        <svg width="17" height="17" viewBox="0 0 17 17" aria-hidden="true" focusable="false"><circle cx="7.3" cy="7.3" r="5.6" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="M11.6 11.6l3.8 3.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('td.commentFaire')} aria-label={tr('td.commentFaireChercheAide')} enterKeyHint="search" autoComplete="off" spellCheck={false} data-aide-champ=""/>
      </label>
      <h3 className="vrm-aide-tete" data-aide-liste={trouvees ? 'recherche' : 'ecran'}>{trouvees ? (trouvees.length ? (trouvees.some((f) => f.approx) ? tr('aideF.approche') : tr('aideF.commentFaire')) : tr('aideF.rien')) : tr('aideF.commentFaire')}</h3>
      {liste.length ? (
        <ul className="vrm-aide-groupe" data-aide-fiches={liste.length}>
          {liste.map((f, i) => <FicheAide key={f.id} f={f} ouverte={f.id === ficheOuverte || (trouvees && i === 0)} avecEcran={!!trouvees && f.ecran !== cle} onEmmener={allerA} Bouton={Bouton} tx={txFiche}/>)}
        </ul>
      ) : <p className="vrm-aide-rien" data-aide-rien="">{tr('aideF.autreMot')}</p>}
      {/* (12 nov.) Les 10 questions les plus probables d'un nouveau client, dans chaque « ? ». */}
      {!trouvees ? <>
        <h3 className="vrm-aide-tete">{tr('aideF.plusPosees')}</h3>
        <ul className="vrm-aide-groupe" data-aide-faq={faqAide(fiches).length}>
          {faqAide(fiches).map((f) => <FicheAide key={'faq-' + f.id} f={f} ouverte={false} avecEcran={false} onEmmener={allerA} Bouton={Bouton} tx={txFiche}/>)}
        </ul>
        {/* (22 déc., lancement-secours) Les 20 questions du support : les 10 suivantes, repliées sous UNE rangée. */}
        <ul className="vrm-aide-groupe">
          <li>
            <details className="vrm-aide-q" data-aide-support={questionsSupport(fiches).length}>
              <summary><span>{tr('aideF.vingt')}</span><Chevron/></summary>
              <ul className="vrm-aide-groupe vrm-aide-sous">
                {questionsSupport(fiches).slice(faqAide(fiches).length).map((f) => <FicheAide key={'sup-' + f.id} f={f} ouverte={false} avecEcran={false} onEmmener={allerA} Bouton={Bouton} tx={txFiche}/>)}
              </ul>
            </details>
          </li>
        </ul>
      </> : null}
      <GlossaireListe groupe/>
      <h3 className="vrm-aide-tete">{tr('aideF.questions')}</h3>
      <ul className="vrm-aide-groupe" data-aide-questions={a.questions.length}>
        {a.questions.map(([qq, r], i) => (
          <li key={qq}>
            <details className="vrm-aide-q" data-aide-question={i}>
              <summary><span>{texteAide(qq)}</span><Chevron/></summary>
              <p>{texteAide(r)}</p>
            </details>
          </li>
        ))}
      </ul>
      <ul className="vrm-aide-groupe vrm-aide-liens">
        {article ? <li><a href={`/aide/${a.article}`} target="_blank" rel="noopener" data-aide-article={a.article}><span>{article}</span><Chevron/></a></li> : null}
        <li><a href="/aide/questions" target="_blank" rel="noopener" data-aide-questions-public=""><span>{tr('aideF.vingtPublic')}</span><Chevron/></a></li>
        <li><a href="/aide" target="_blank" rel="noopener" data-aide-centre=""><span>{tr('aideF.centre')}</span><Chevron/></a></li>
      </ul>
      <div className="vrm-aide-signaler">
        <p>{tr('aideF.marchePas')}</p>
        <Bouton variante="secondaire" plein onClick={onSignaler} data-aide-signaler="">{tr('aideF.signaler')}</Bouton>
        {/* (1er déc., lot aide-question) « Une question ? » ⇒ « Écrire à VRM » (la feuille de la coque, src/composants/UneQuestion.jsx). */}
        <Bouton variante="secondaire" plein onClick={() => { onClose && onClose(); try { window.dispatchEvent(new CustomEvent('vrm:question', { detail: { ecrire: true, ecran: cle } })); } catch (_) {} }} data-aide-ecrire="">{tr('question.ecrire')}</Bouton>
      </div>
    </Feuille>
  );
}

// (10 déc.) L'aide ouverte d'ailleurs (`vrm:aide`, hôte CentreAide d'AideEcran.jsx) : la fiche demandée désigne son écran
// (src/aideFiches.js, lu ici, hors du démarrage). Fiche inconnue et écran sans aide ⇒ rien ne s'ouvre (la feuille se referme).
export function AideCentreFeuille({ demande, onClose, ...p }) {
  const fi = demande && demande.fiche ? FICHES_AIDE.find((x) => x.id === demande.fiche) : null;
  const cle = fi ? fi.ecran : (demande && AIDE_ECRANS[demande.ecran] ? demande.ecran : null);
  React.useEffect(() => { if (!cle && onClose) onClose(); }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!cle) return null;
  return <AideEcranFeuille key={cle + (fi ? fi.id : '')} cle={cle} ficheOuverte={fi ? fi.id : null} onClose={onClose} {...p}/>;
}

export default AideEcranFeuille;
