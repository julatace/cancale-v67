// ═══════════════════════════════════════════════════════════════════════════
// MESSAGES · VESTIAIRE — LES OFFRES REÇUES (4 nov., extension 5.319)
// ═══════════════════════════════════════════════════════════════════════════
// Les offres à trancher (la règle : src/offresVestiaire.js), une carte par
// article. Un geste (Accepter · Refuser · Contre-offre) n'existe que s'il est
// APPRIS (recette vue sur SA réponse faite à la main) et que l'extension le
// sait ; sinon « Répondre sur Vestiaire ↗ ». Accepter et Refuser demandent une
// confirmation (accepter vend l'article). Rien ne part sans son clic.
// (5 nov., chantier G) Une offre reçue qui expire dans moins de 6 h (`expireBientot`,
// échéance LUE) : son temps restant en AMBRE, une seule fois dans Messages — la
// pastille « offre 180 € » de la liste reste neutre. Les offres VINTED n'expirent pas :
// rien de tel pour elles. Vignette vide = `PhotoVide`, N° = `Numero`, liens au style du pied.
import { BoutonExtension } from './BoutonExtension.jsx';
import { BoutonAgir, issueTexte, LigneSuivi, texteRaison, GesteContreOffre, PasConnectee, useOffresAcceptees, poserOffreTranchee, LigneOffreCroisee, NOMS_SITES_OFFRE } from './agir/Agir.jsx';
import { useCroisees, enGarde } from './offresCroisees.js';   // (24 déc., proposition 108) la même offre sur deux sites   // (24 nov., lot agir-tout)   // (30 nov., 5.472) la contre-offre par la page
import { usePeutAgir, envoyerGeste } from './agir/porte.js';   // (20 nov.) « Répondre à l'offre dans l'extension »
import React from 'react';
import { GESTES_OFFRE, etatGeste, prixContre, euros, resteAvant, etiquetteOffre, expireBientot, ecartOffreVc } from './offresVestiaire.js';
import { jugerPrixMain } from './agir/gardeApp.js';   // (30 nov., 5.467) la garde du prix à la main, DITE avant (l'extension tranche) — (7 déc., n° 51) avec SON seuil
import { Bouton, Feuille, Glyphe } from './natif/index.js';
import { PhotoVide } from './composants/PhotoVide.jsx';
import { tr } from './i18n/index.js';
import { Numero } from './composants/Numero.jsx';
import { AccAvant, AccApres, AccEchec } from './ui/Accompagne.jsx';   // (14 nov.) les quatre moments du geste

// (11 nov., lot vestiaire-plus) Les textes passent par tr() (src/i18n/langues/*.js, le français mot pour mot).
const NOM = { accepter: () => tr('vcOffres.accepter'), refuser: () => tr('vcOffres.refuser'), contre: () => tr('vcOffres.contre') };

// ── (30 nov., ext. 5.467 `vcaccepteroffre` — Julien : « fait pareil pour vestiaire ») ACCEPTER / REFUSER PAR LA PAGE ──
// Les chiffres d'abord : l'offre, « −N % » sous le prix affiché, SON mini (atteint ou « N € sous ton mini »). « Accepter »
// ouvre UNE feuille : « Accepter vend l'article à N € », sous le plancher le chiffre exact à confirmer, ce que VRM va faire.
// Puis la file (`envoyerGeste`, geste `accepter` ⇒ capacité `vcaccepteroffre` : une extension plus ancienne ⇒ bouton éteint
// avec la raison), et la ligne de suivi jusqu'à l'issue RÉELLE (fait seulement vu à l'écran de Vestiaire). Une offre
// expirée ou déjà tranchée n'arrive jamais ici (`offresVestiaire` : `aTrancher`). Affichage et dépôt seulement.
// Les phrases du suivi dites pour Vestiaire (les mêmes états que `phraseSuivi`, jamais « Vinted »).
const CLES_SUIVI_VC = Object.fromEntries(['attente', 'attend', 'pris', 'fait', 'refuse', 'refuseSans', 'incertain', 'perimee', 'annulee', 'passu'].map((k) => ['agir.suivi.' + k, 'vcAo.suivi.' + k]));
function PucesOffreVc({ o, plancher }) {
  const ecart = ecartOffreVc(o);
  const p = plancher && Number.isInteger(plancher.c) ? plancher : null;
  const sous = p && o.offre != null && o.offre < p.c;
  if (ecart == null && !p) return null;
  return (
    <div className="vrm-mp-offre-puces" data-vc-offre-puces="">
      {ecart != null ? <span className="vrm-mp-puce" data-vc-offre-ecart={String(ecart)} aria-label={tr('agir.offre.ecart.aria', { n: ecart })}>{tr('agir.offre.ecart', { n: ecart })}</span> : null}
      {p ? (sous
        ? <span className="vrm-mp-puce" data-offre-niveau="sous-minimum" data-vc-offre-mini={String(p.c)}>{tr('mpro.offre.sousMini', { m: euros(p.c - o.offre) })}</span>
        : <span className="vrm-mp-puce" data-offre-niveau="minimum-atteint" data-vc-offre-mini={String(p.c)}><Glyphe nom="check" taille={13}/>{tr('mpro.offre.miniAtteint', { m: euros(p.c) })}</span>) : null}
    </div>
  );
}
function GestesAccepterVc({ o, plancher, compte }) {
  const [feuille, setFeuille] = React.useState('');   // '' · 'accepter' · 'refuser'
  const [issue, setIssue] = React.useState(null);
  const [vue, setVue] = React.useState(undefined);
  const [enCours, setEnCours] = React.useState(false);
  const prixC = Number.isInteger(o.offre) ? o.offre : null;
  const garde = prixC != null ? jugerPrixMain({ prixC, actuelC: Number.isInteger(o.initial) ? o.initial : null, plancher }) : null;
  const aConfirmer = !!(garde && !garde.ok && garde.aConfirmer === true);
  // (24 déc., proposition 108) La même offre en attente sur Vinted (même N°) : dit ; l'une acceptée ici ⇒ celle-ci en garde, et
  // celle-ci acceptée (relue « fait ») met l'autre en garde (`poserOffreTranchee`).
  const dernierRef = React.useRef('');
  const autresSites = useCroisees('vc:' + String(o.id));
  const accepteeDe = useOffresAcceptees();
  const gardeSite = enGarde(autresSites, accepteeDe);
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; setVue(v); if (['fait', 'refuse', 'incertain', 'perimee', 'annulee'].includes(v.etat)) setEnCours(false); if (v.etat === 'fait' && dernierRef.current) poserOffreTranchee(String(o.id), dernierRef.current); }, [o.id]);
  const partir = async (geste, plus = {}) => {
    if (enCours) return;
    dernierRef.current = geste === 'accepter' || geste === 'refuser' ? geste : '';
    setFeuille(''); setEnCours(true); setVue(undefined);
    const args = Object.assign({ nego: String(o.id), geste }, prixC != null ? { vuC: prixC } : {}, geste === 'accepter' && aConfirmer ? { confirmeC: prixC } : {}, plus);
    const r = await envoyerGeste({ site: 'vestiaire', compte, geste: 'accepter', distGeste: 'offre', args, confirme: geste === 'accepter' });
    setIssue(r); if (!r.ok) setEnCours(false);
  };
  // Le seul « non » qui se rattrape d'un second toucher : VRM n'a pas pu vérifier ses autres sites (il l'a fait, lui).
  const avis = vue && vue.etat === 'refuse' && vue.code === 'avis';
  // Éteints : la raison UNE fois (sous la paire), pas sous chaque bouton (CLAUDE.md §7 : une phrase répétée est une phrase).
  const porte = usePeutAgir('vestiaire', compte, 'accepter', 'file');
  const idRaison = 'vrm-vc-ao-' + String(o.id);
  const base = { site: 'vestiaire', compte, geste: 'accepter', par: 'file', decrit: porte.ok ? '' : idRaison };
  return (
    <div className="vrm-agir-offre vrm-mp-gestes" data-vc-offre-ui={o.id}>
      <div className="vrm-mp-gestes-l">
        <BoutonAgir {...base} variante="teinte" className="vrm-mp-refuser" onClick={enCours ? undefined : () => setFeuille('refuser')} attrs={{ 'data-vc-offre-refuser': o.id }}>{tr('agir.offre.refuser')}</BoutonAgir>
        <BoutonAgir {...base} variante="plein" className="vrm-mp-accepter" icone={<Glyphe nom="check" taille={17}/>} bloque={!!gardeSite} onClick={enCours || prixC == null || gardeSite ? undefined : () => setFeuille('accepter')}
          attrs={{ 'data-vc-offre-accepter': prixC == null ? '' : String(prixC), ...(enCours ? { 'aria-busy': 'true', 'data-agir-en-cours': '' } : {}) }}>{tr('agir.offre.accepter', { prix: euros(prixC) })}</BoutonAgir>
      </div>
      <LigneOffreCroisee autres={autresSites} garde={gardeSite}/>
      {!porte.ok ? <p className="vrm-agir-issue" id={idRaison} data-vc-offre-raison={porte.raison || ''}><PasConnectee verdict={porte}/></p> : null}
      {issue ? (issue.ok && issue.id ? <LigneSuivi id={issue.id} onVue={surVue} cles={CLES_SUIVI_VC}/> : <p className="vrm-agir-issue" role="status" data-agir-issue={issue.raison || 'non'}>{issueTexte(issue)}</p>) : null}
      {avis && !enCours ? <Bouton variante="texte" onClick={() => partir('accepter', { avisVu: true })} attrs={{ 'data-vc-offre-avis-vu': o.id }}>{tr('vcAo.verifie', { prix: euros(prixC) })}</Bouton> : null}
      {feuille === 'accepter' ? <Feuille ouverte titre={tr('agir.offre.accepter', { prix: euros(prixC) })} onFermer={() => setFeuille('')}
        pied={<Bouton variante="plein" onClick={() => partir('accepter')} attrs={{ 'data-vc-offre-oui': 'accepter', ...(aConfirmer ? { 'data-vc-offre-garde': String(prixC) } : {}) }}>{aConfirmer ? tr('agir.offre.ouiA', { prix: euros(prixC) }) : tr('agir.offre.confirmerOui')}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-vc-offre-vend={String(prixC)}><b>{tr('agir.offre.vend.art', { prix: euros(prixC) })}</b></p>
        {aConfirmer ? <p className="vrm-agir-feuille-p" data-vc-offre-garde-raison={garde.raisons.join(' ')}>{garde.raisons.includes('plancher') && garde.plancherC ? tr('agir.offre.sousPlancher', { plancher: euros(garde.plancherC) }) : tr('agir.offre.chute', { n: garde.chutePct != null ? garde.chutePct : '—' })}</p> : null}
        {autresSites && autresSites.length ? <p className="vrm-agir-feuille-p" data-agir-croisee={autresSites.map((a) => a.site).join(',')}><b>{tr('ofc.confirmer', { sites: [...new Set(autresSites.map((a) => NOMS_SITES_OFFRE[a.site] || a.site))].join(', ') })}</b></p> : null}
        <p className="vrm-agir-feuille-p" data-vc-offre-fait-par="">{tr('vcAo.faitPar')}</p>
      </Feuille> : null}
      {feuille === 'refuser' ? <Feuille ouverte titre={tr('vcAo.refuserTitre')} onFermer={() => setFeuille('')}
        pied={<Bouton variante="plein" onClick={() => partir('refuser')} attrs={{ 'data-vc-offre-oui': 'refuser' }}>{tr('vcAo.refuserOui')}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-vc-offre-fait-par="refuser">{tr('vcAo.faitParRefus')}</p>
      </Feuille> : null}
    </div>
  );
}

function CarteOffre({ o, recettes, cap, numDe, envoyer, Photo, maintenant, plancherDe, apprisContre = null }) {
  const [res, setRes] = React.useState(null);
  const num = numDe ? numDe(o.produit) : '';
  const etats = Object.fromEntries(GESTES_OFFRE.map((g) => [g, etatGeste(recettes, g, cap)]));
  const prets = GESTES_OFFRE.filter((g) => etats[g].etat === 'pret');
  const lien = o.lien || 'https://fr.vestiairecollective.com/';
  const bientot = expireBientot(o, maintenant);
  const agirOk = usePeutAgir('vestiaire', o.compte || '', 'offre', 'file').ok;
  const plancher = plancherDe ? plancherDe(o.produit) : null;
  // (30 nov., 5.472 `vccontreoffre`) La contre-offre par la PAGE : SON prix, l'offre VUE (`vuC`), SA confirmation sous la garde.
  const contrer = (c, confirmeC) => envoyerGeste({ site: 'vestiaire', compte: o.compte || '', geste: 'contre', distGeste: 'offre', num: num || '',
    args: Object.assign({ nego: String(o.id), geste: 'contre', prix: c / 100 }, Number.isInteger(o.offre) ? { vuC: o.offre } : {}, confirmeC ? { confirmeC } : {}) });
  return (
    <li className="vrm-of-carte" data-vc-offre={o.id} data-vc-offre-produit={o.produit} data-vc-offre-prets={prets.join(',')} data-vc-offre-bientot={bientot ? '1' : undefined}>
      <div className="vrm-of-tete">
        {o.photo && Photo ? <Photo src={o.photo} className="vrm-of-photo" alt=""/> : <PhotoVide className="vrm-of-photo" taille={52}/>}
        <span className="vrm-of-centre">
          <span className="vrm-of-nom">{num ? <Numero n={num} taille="petit" className="vrm-of-num"/> : null}<span className="vrm-of-titre-article">{o.titre || tr('journee.vcOffre.article')}</span></span>
          <span className="vrm-of-sous">
            <span className="vrm-of-bloc">{tr('vcOffres.prix', { prix: euros(o.initial) })}</span>
            {o.net != null ? <> · <span className="vrm-of-bloc">{tr('vcOffres.tuTouches', { prix: euros(o.net) })}</span></> : null}
          </span>
          {/* Le temps restant LU, sur sa ligne : en ambre (et dit « expire dans ») sous 6 h. */}
          {o.expire != null ? <span className={'vrm-of-reste' + (bientot ? ' is-bientot' : '')} data-vc-offre-reste="">{bientot ? tr('vcOffres.expireDans', { reste: resteAvant(o.expire, maintenant) }) : tr('vcOffres.resteT', { reste: resteAvant(o.expire, maintenant) })}</span> : null}
        </span>
        <span className="vrm-of-prix" data-vc-offre-cents={o.offre == null ? '' : String(o.offre)}>{euros(o.offre)}</span>
      </div>
      {/* (20 nov., décision de Julien) Accepter, refuser, contre-offre : dans le panneau de l'extension, sur CETTE négociation. */}
      {/* (24 nov., lot agir-tout) DEPUIS VRM quand l'extension a CE compte Vestiaire dans un onglet (la file ; recette APPRISE
          de SON propre geste, sinon l'extension refuse et le dit) ; sinon le panneau, gardé. */}
      <PucesOffreVc o={o} plancher={plancher}/>
      {agirOk ? (
        <div className="vrm-of-gestes" data-vc-offre-app={o.id}>
          {/* (30 nov., 5.467) Accepter / Refuser : par la PAGE de Vestiaire (l'extension touche le vrai bouton, le voit fait). */}
          <GestesAccepterVc o={o} plancher={plancher} compte={o.compte || ''}/>
          {/* (30 nov., 5.472) La contre-offre : par la PAGE aussi (champ et bouton appris de SA contre-offre à la main). */}
          {Number.isInteger(o.offre) ? <GesteContreOffre site="vestiaire" compte={o.compte || ''} offre={o.offre / 100} affiche={Number.isInteger(o.initial) ? o.initial / 100 : null} plancher={plancher} appris={apprisContre} envoyer={contrer}/> : null}
        </div>
      ) : <div className="vrm-of-gestes" data-vc-offre-panneau={o.id}><BoutonExtension className="vrm-of-btn" action="offres" site="vestiaire" compte={o.compte || '*'} ids={[String(o.id)]}/></div>}
      {res ? <div className="vrm-of-resultat" data-vc-offre-resultat={res.ton}>{res.ton === 'ok' ? <AccApres geste="offre.vestiaire" texte={res.texte} ensuite={null}/> : <AccEchec geste="offre.vestiaire" erreur={res.ton === 'muet' ? { sansReponse: true, raison: res.texte } : res.texte}/>}</div> : null}
    </li>
  );
}

export default function OffresVestiaire({ etat, recettes, cap, numDe, envoyer, Photo, plancherDe = null, apprisContre = null }) {
  // Le temps restant reste vrai écran ouvert : relu chaque minute (rien n'est relu sur le réseau).
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60000); return () => clearInterval(t); }, []);
  if (!etat || etat.etat !== 'lu') return null;
  const A = etat.aTrancher, W = etat.enAttente;
  if (!A.length && !W.length) return null;
  return (
    <section className="vrm-of" data-vc-offres={A.length} data-vc-offres-attente={W.length}>
      {A.length > 0 && <>
        <h3 className="vrm-of-titre">{tr('vcOffres.offresRecues')}<span className="vrm-of-n">{A.length}</span></h3>
        <AccAvant geste="offre.vestiaire"/>
        <ul className="vrm-of-liste">{A.map((o) => <CarteOffre key={o.id} o={o} recettes={recettes} cap={cap} numDe={numDe} envoyer={envoyer} Photo={Photo} maintenant={maintenant} plancherDe={plancherDe} apprisContre={apprisContre}/>)}</ul>
      </>}
      {W.length > 0 && (<>
        <h3 className="vrm-of-titre vrm-of-titre-second">{tr('vcOffres.offresEnvoyees')}<span className="vrm-of-n">{W.length}</span></h3>
        <ul className="vrm-of-attente" data-vc-offres-envoyees={W.length}>
          {W.slice(0, 6).map((o) => (
            <li key={o.id} className="vrm-of-ligne" data-vc-offre-envoyee={o.id}>
              <span className="vrm-of-ligne-nom">{(numDe && numDe(o.produit)) ? `N°${numDe(o.produit)} · ` : ''}{o.titre || tr('journee.vcOffre.article')}</span>
              <span className="vrm-of-ligne-etat">{euros(o.dernierCents)}{o.expire != null ? ' · ' + tr('vcOffres.resteT', { reste: resteAvant(o.expire, maintenant) }) : ''}</span>
            </li>
          ))}
        </ul>
      </>)}
    </section>
  );
}
