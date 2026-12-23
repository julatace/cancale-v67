// ═══════════════════════════════════════════════════════════════════════════
// « IMPRIMER » EN UN TOUCHER — les deux feuilles (14 nov., impression-simple)
// ═══════════════════════════════════════════════════════════════════════════
// Le parcours (règles : src/impression/lotSimple.js ; moteur : App.jsx) :
//   · « Imprimer (N) » ⇒ le PDF de tous les bordereaux, chacun tamponné de SON N°,
//     au format retenu, s'ouvre tout de suite (préparé d'avance) ;
//   · le format se choisit UNE fois (`ChoixPapier`, la première fois seulement),
//     puis d'un toucher discret à côté du bouton ;
//   · APRÈS : `FeuilleImpression` — « Tout est sorti ? Oui / Il en manque », et
//     les vignettes des bordereaux : en toucher une ⇒ changer SON tampon et la
//     réimprimer seule. Rien n'est imposé avant d'imprimer.
// Règles des boutons (direction t25) : UN bouton plein par feuille, le reste en
// touches et liens ; cibles ≥ 44 px ; « actif » = enfoncé (aria-pressed).
// Tous les textes passent par tr() (5 langues, clés `impr.*`).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from './i18n/index.js';
import { nomFormatImpression } from './impression/nomFormat.js';   // (9 déc., lot thermique-imprimante) le VRAI papier
import { FORMATS_IMPRESSION } from './impression/lotSimple.js';
import { TAMPONS } from './impression/thermique.js';
import { EnvoyerAppImprimante } from './impression/ReglerImprimante.jsx';   // (9 déc., lot thermique-imprimante)
import './styles-impression.css';

// LA QUESTION DU PAPIER — une fois. Toucher un papier = le choisir (et, la première
// fois, imprimer aussitôt : `puisImprimer`, le même toucher).
// (20 déc., lot etiquetage) `enPlus` : la question « Étiquetage » de la première impression, sous les papiers (aucune étape de plus).
export function ChoixPapier({ Feuille, valeur = null, puisImprimer = false, enPlus = null, onChoisir, onFermer }) {
  return (
    <Feuille onClose={onFermer} maxWidth={460} z={9000} titre={tr('impr.papier.titre')} data-impr-papier-feuille={puisImprimer ? 'premiere' : 'changer'} data-noswipe="1">
      <p className="vrm-impr-phrase">{tr(puisImprimer ? 'impr.papier.phraseUneFois' : 'impr.papier.phrase')}</p>
      <div className="vrm-impr-papiers" role="radiogroup" aria-label={tr('impr.papier.titre')}>
        {FORMATS_IMPRESSION.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={valeur === f ? 'true' : 'false'} className="vrm-impr-papier" data-impr-papier-choix={f} data-actif={valeur === f ? '1' : undefined}
            onClick={() => onChoisir(f)}>
            {/* (14 déc., finition-vieux-ecrans — audit visuel #30) Le nom ne se redit plus dans la description (« Classique · A4 » /
                « Classique : une feuille A4… ») ; la case radio est un vrai rond de 22, à droite, centré. */}
            <span className="vrm-impr-papier-nom">{nomFormatImpression(f)}</span>
            <span className="vrm-impr-papier-dit">{tr(`impr.papier.dit.${f}`)}</span>
            <span className="vrm-impr-diode vrm-impr-radio" aria-hidden="true"/>
          </button>
        ))}
      </div>
      {enPlus}
    </Feuille>
  );
}

// UNE VIGNETTE : la vraie page du PDF produit (pdf.js, `dessiner`), jamais un dessin inventé.
function Vignette({ octets, page, dessiner, largeur = 96 }) {
  const ref = React.useRef(null);
  const [etat, setEtat] = React.useState('charge');
  React.useEffect(() => {
    let vivant = true;
    if (!octets || !ref.current || !dessiner) return undefined;
    setEtat('charge');
    dessiner(ref.current, octets, { page, largeur }).then(() => { if (vivant) setEtat('pret'); }, () => { if (vivant) setEtat('rate'); });
    return () => { vivant = false; };
  }, [octets, page, largeur, dessiner]);
  return <span className="vrm-impr-vignette-cadre" data-etat={etat}><canvas ref={ref} aria-hidden="true"/></span>;
}

// LA FEUILLE D'APRÈS. `etat` : { res, voie, etape: 'question'|'manque', manque: Set, corrige }.
export function FeuilleImpression({ Feuille, Bouton, etat, dessiner, occupe = false, pretManque = false, pretUn = false, versPng = null, dpi = null, telephone = false,
  onOuvrir, onOui, onManque, onBasculer, onReimprimerManque, onAnnulerManque, onCorriger, onTampon, onReimprimerUn, onDeplacer, onFermer }) {
  if (!etat || !etat.res) return null;
  const { res, voie, etape } = etat;
  const lignes = (res.plages || []).map((p) => { const it = (res.items || []).find((x) => String(x.cle) === String(p.cle)) || {}; return { cle: String(p.cle), num: it.numero || '', titre: it.title || '', page: (p.debut | 0) + 1, tampon: it.tamponVu || '', retour: !!(p.retour || it.retour) }; });
  const n = lignes.length, manque = etat.manque || new Set(), k = manque.size;
  // (16 nov., lot impression-retours) « N bordereaux dans le PDF · dont N retours » : un retour n'est jamais confondu.
  const nRetours = lignes.filter((l) => l.retour).length;
  const ouvert = voie && voie !== 'bouton';
  const corrige = etat.corrige ? lignes.find((l) => l.cle === etat.corrige) : null;
  const absents = etat.absents || [];
  const entiers = (res.entiers || []).length;
  const phrase = etape === 'manque' ? tr('impr.manque.phrase') : ouvert ? tr(`impr.voie.${voie}`) : tr('impr.voie.bouton');
  return (
    <Feuille onClose={onFermer} maxWidth={620} z={9000} titre={tr('impr.feuille.titre', { n }) + (nRetours ? ' · ' + tr('impr.retour.dont', { n: nRetours }) : '')} data-impr-feuille={etape} data-impr-voie={voie || 'bouton'} data-impr-n={n} data-impr-retours={nRetours} data-noswipe="1" className="vrm-impr-feuille">
      <p className="vrm-impr-phrase" data-impr-phrase="" data-acc-apres={etape === 'manque' ? undefined : 'colis.imprimer'}>{phrase}</p>
      {/* (9 déc., lot thermique-imprimante) Téléphone + thermique : une image par étiquette pour l'app de l'imprimante, à côté d'AirPrint. */}
      {telephone && versPng && res.mode === 'thermique' && etape !== 'manque' ? <EnvoyerAppImprimante octets={res.unitBytes || res.bytes} dpi={dpi} versPng={versPng}/> : null}
      {res.planche ? <p className="vrm-impr-sous" data-planche-resultat={`${res.planche.etiquettes}/${res.planche.feuilles}/${res.planche.echelle}`}>{tr('cp.planche.resultat', { etiquettes: res.planche.etiquettes, feuilles: res.planche.feuilles, echelle: res.planche.echelle })}</p> : null}
      {entiers ? <p className="vrm-impr-sous" data-impr-entiers={entiers}>{tr('impr.entiers', { n: entiers })}</p> : null}
      {absents.length ? <div className="vrm-impr-absents" data-impr-absents={absents.length}>
        <b>{tr('impr.absents', { n: absents.length })}</b>
        {absents.map((a) => <span key={a.cle} className="vrm-impr-absent" data-impr-absent={a.cle} data-impr-absent-raison={a.raison}>{a.num ? <b>N°{a.num}</b> : null} {a.titre} — {tr(`impr.raison.${a.raison}`)}</span>)}
      </div> : null}
      <div className="vrm-impr-vignettes" role="list">
        {lignes.map((l) => {
          const coche = manque.has(l.cle);
          return (
            <button key={l.cle} type="button" role="listitem" className={'vrm-impr-vignette' + (l.retour ? ' is-retour' : '')} data-impr-vignette={l.cle} data-impr-vignette-num={l.num} data-impr-vignette-retour={l.retour ? '1' : '0'} aria-pressed={etape === 'manque' ? (coche ? 'true' : 'false') : undefined}
              aria-label={etape === 'manque' ? tr('impr.manque.aria', { qui: l.num ? `N°${l.num}` : l.titre }) : l.retour ? `${tr('impr.retour.section')} · ${l.num ? `N°${l.num}` : l.titre}` : tr('impr.corriger.aria', { qui: l.num ? `N°${l.num}` : l.titre })}
              disabled={occupe} onClick={() => (etape === 'manque' ? onBasculer(l.cle) : l.retour ? null : onCorriger(l.cle))}>
              <Vignette octets={res.unitBytes} page={l.page} dessiner={dessiner}/>
              {l.retour ? <span className="vrm-impr-vignette-retour" data-retour-mot="">{tr('impr.retour.mot')}</span> : null}
              <span className="vrm-impr-vignette-num">{l.num ? `N°${l.num}` : tr('impr.sansNum')}</span>
              {etape === 'manque' ? <span className="vrm-impr-diode" aria-hidden="true"/> : null}
            </button>);
        })}
      </div>
      {etape === 'question' && !corrige ? <p className="vrm-impr-sous">{tr('impr.corriger.phrase')}</p> : null}
      {corrige && etape === 'question' ? <section className="vrm-impr-corrige" data-impr-corrige={corrige.cle} aria-label={tr('impr.corriger.titre', { qui: corrige.num ? `N°${corrige.num}` : corrige.titre })}>
        <h3>{tr('impr.corriger.titre', { qui: corrige.num ? `N°${corrige.num}` : corrige.titre })}</h3>
        <div className="vrm-impr-tampons" role="radiogroup" aria-label={tr('impr.corriger.titre', { qui: corrige.num ? `N°${corrige.num}` : corrige.titre })}>
          {TAMPONS.map((t) => <button key={t} type="button" role="radio" className="vrm-impr-touche" data-impr-tampon-choix={t} aria-checked={(etat.tamponCorrige || '') === t ? 'true' : 'false'} disabled={occupe} onClick={() => onTampon(corrige.cle, t)}>{tr(`impression.tampon.${t}`)}</button>)}
        </div>
        <div className="vrm-impr-pied">
          <button type="button" className="vrm-impr-lien" data-impr-deplacer={corrige.cle} disabled={occupe} onClick={() => onDeplacer(corrige.cle)}>{tr('impr.deplacer')}</button>
          <Bouton variante="primaire" icone="printer" data-impr-reimprimer-un={corrige.cle} data-impr-pret={pretUn ? '1' : '0'} occupe={occupe} disabled={!etat.tamponCorrige} onClick={() => onReimprimerUn(corrige.cle)}>{tr('impr.reimprimerUn')}</Bouton>
        </div>
      </section> : null}
      {!corrige ? <div className="vrm-impr-pied">
        {etape === 'manque' ? <>
          <button type="button" className="vrm-impr-lien" data-impr-annuler-manque="" onClick={onAnnulerManque}>{tr('impr.annuler')}</button>
          <Bouton variante="primaire" icone="printer" data-impr-reimprimer={k} data-impr-pret={pretManque ? '1' : '0'} occupe={occupe} disabled={!k} onClick={onReimprimerManque}>{tr('impr.reimprimer', { n: k })}</Bouton>
        </> : !ouvert ? <>
          <Bouton variante="primaire" icone="printer" data-impr-ouvrir="" href={res.url} target="_blank" rel="noopener" onClick={onOuvrir}>{tr('impr.ouvrir')}</Bouton>
        </> : <>
          <span className="vrm-impr-question" data-impr-question="">{tr('impr.question')}</span>
          <button type="button" className="vrm-impr-touche" data-impr-manque="" onClick={onManque}>{tr('impr.manque')}</button>
          <Bouton variante="primaire" icone="check" data-impr-oui="" onClick={onOui}>{tr('impr.oui')}</Bouton>
        </>}
      </div> : null}
    </Feuille>
  );
}
