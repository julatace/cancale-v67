// ════════════════════════════════════════════════════════════════════════════
// LA CONNEXION eBAY, BELLE (9 déc., lot ebay-connexion-belle). Julien : « faisait vraiment très très brouillon » ;
// « un bel onglet de connexion », « plusieurs comptes bien clair », « particulier / professionnel clair », « un vrai
// accompagnement avec des animations, des pop-ups, comme les autres applications mais mieux ».
// Dessin v4 (src/natif/v4.jsx, v4.css ; maquettes docs/design/maquettes-validees/v4/, « Mes comptes » 30) :
//   · AccueilEbay       pas relié : le logo, UNE phrase, ce que VRM pourra (4 rangées), ce qu'il ne fera jamais (3),
//                       « Pourquoi ? », LE bouton blanc « Connecter eBay » ;
//   · RetourEbay        au retour d'eBay, une feuille : réussi = la coche qui se dessine, le compte NOMMÉ, son site et
//                       son statut LUS chez eBay (« — » sinon) ; raté = la phrase traduite, son geste, « Réessayer » ;
//   · ComptesEbay       la liste des comptes : initiales, pseudo, site · statut lus, « Par défaut », l'autorisation qui
//                       expire dite dans la rangée ; un toucher ouvre la feuille du compte (par défaut, reconnecter,
//                       déconnecter — confirmé par l'écran) ; « Ajouter un compte eBay » ; « Guide de démarrage » ;
//   · GuideEbay         l'accompagnement : 5 feuilles qui glissent (annonces, N°, politiques, automatismes, prêt),
//                       chacune « Passer », reprise plus tard ; mouvement réduit ⇒ aucun glissement.
// Rien n'est calculé ici : les règles sont dans src/ebay/connexionBelle.js ; tout texte par tr() (ecx.*).
// Aucune couleur d'accent : encre, gris, le vert seulement pour la coche « fait ». Ni orange, ni ambre (src/CLAUDE.md).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, date as dateTr } from '../i18n/index.js';
import { BoutonBlanc, Lab, DuoCases } from '../natif/v4.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { LogoSite } from '../natif/LogoSite.jsx';
import { cx } from '../natif/outils.js';
import { etatCompte, raisonConnexion } from './parametres.js';
import { MOTEURS, reglagesCompte } from './automatismes.js';
import EnDirectEbay from './EnDirectEbay.jsx';   // (24 déc., ebay-litiges) « Ventes eBay en direct » proposé dès la connexion
import './connexion-ebay.css';   // le dessin (section « La connexion eBay, belle »)
import {
  refCompte, cleType, marcheLu, initiales, compteDefaut, compteDuRetour, ETAPES, etapesDe, departDepuis, avecEtape, etapeSuivante,
  etapesReglees, reprendreVisible, nbAnnonces, annoncesReliees, politiquesLues, resumePolitiques,
} from './connexionBelle.js';

// ── Les icônes (trait 1,7, comme la v3) ──
const TRACES = {
  liste: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  publier: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  message: '<path d="M4 5h16v11H9l-5 4z"/>',
  euro: '<path d="M17 6.5A6 6 0 1 0 17 17.5"/><path d="M4 10h9M4 14h9"/>',
  etiquette: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  camion: '<path d="M2 6h11v10H2zM13 10h4l4 3v3h-8"/><circle cx="6" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
  main: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12m0-6V4.5a1.5 1.5 0 0 1 3 0V12m0-5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3 14.5a1.5 1.5 0 0 1 2.4-1.8L8 15"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  guide: '<path d="M12 3l2.2 5.3L20 9l-4.4 3.8L17 18.5 12 15.5 7 18.5l1.4-5.7L4 9l5.8-.7z"/>',
  lien: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  doc: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>',
  reglage: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  coche: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alerte: '<path d="M12 8v5M12 16.5v.01"/><circle cx="12" cy="12" r="9"/>',
  fermer: '<path d="M6 6l12 12M18 6L6 18"/>',
  cadenas: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  annonces: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M8 13h8M8 17h5"/>',
};
function Ic({ nom, taille = 20 }) {
  const t = TRACES[nom]; if (!t) return null;
  return <svg className="ecx-ic" width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: t }}/>;
}
const ICONES_ETAPE = { annonces: 'liste', vinted: 'liste', numeros: 'lien', politiques: 'doc', automatismes: 'reglage', fini: 'coche' };

// Une rangée « ce que VRM pourra / ne fera jamais » : une tuile d'icône, une phrase courte. `barre` : l'icône est barrée.
function RangeePromesse({ icone, texte, barre = false, i = 0, attrs = null }) {
  return (
    <li className={cx('ecx-promesse', barre && 'is-jamais')} style={{ '--ecx-i': i }} {...(attrs || {})}>
      <span className="ecx-tuile-ic" aria-hidden="true"><Ic nom={icone}/>{barre ? <i className="ecx-barre"/> : null}</span>
      <span className="ecx-promesse-txt">{texte}</span>
    </li>
  );
}

// (22 déc. soir, lot ebay-fini) Les trois bénéfices montrés sur l'accueil (publier depuis Vinted, ventes et étiquettes, compta).
const BENEFICES = [['publier', 'efi.cx.b.publier'], ['etiquette', 'efi.cx.b.ventes'], ['euro', 'efi.cx.b.compta']];
// ═══ PAS RELIÉ : l'accueil ══════════════════════════════════════════════════
export function AccueilEbay({ busy = false, onConnecter, passu = false }) {
  const pourra = [['liste', 'ecx.pourra.lire'], ['publier', 'ecx.pourra.publier'], ['message', 'ecx.pourra.offres'], ['euro', 'ecx.pourra.argent']];
  const jamais = [['etiquette', 'ecx.jamais.etiquette'], ['camion', 'ecx.jamais.gratuite'], ['main', 'ecx.jamais.accepter']];
  return (
    <section className="ecx ecx-accueil" data-ebay-connexion-guidee="" data-ecx="accueil" aria-labelledby="ecx-titre">
      <div className="ecx-heros">
        <span className="ecx-logo" aria-hidden="true"><LogoSite site="ebay" taille={32}/></span>
        <h2 id="ecx-titre" className="ecx-titre">{tr('ecx.titre')}</h2>
        <p className="ecx-phrase">{tr('ecx.phrase')}</p>
      </div>
      {passu ? <p className="ecx-note" role="status" data-ebay-cx-passu="">{tr('ecx.passu')}</p> : null}
      {/* (22 déc. soir, lot ebay-fini — Julien : « l'onglet pour se connecter était vraiment pas beau ») Trois bénéfices
          visibles, chacun une icône et quatre à six mots ; le détail reste derrière « Pourquoi ? ». */}
      <ul className="ecx-liste ecx-benefices" data-ecx-benefices={BENEFICES.length}>
        {BENEFICES.map(([ic, cle], i) => <RangeePromesse key={cle} icone={ic} texte={tr(cle)} i={i} attrs={{ 'data-ecx-benefice': cle.split('.').pop() }}/>)}
      </ul>
      <div className="ecx-geste">
        <BoutonBlanc icone={busy ? <span className="ecx-roue" aria-hidden="true"/> : <Ic nom="lien" taille={19}/>} onClick={busy ? null : () => onConnecter(false)}
          attrs={{ 'data-ebay-connecter': '', 'aria-busy': busy ? 'true' : undefined }}>{tr(busy ? 'ecx.ouverture' : 'ecx.connecter')}</BoutonBlanc>
      </div>
      <p className="ecx-confiance" data-ecx-confiance=""><Ic nom="cadenas" taille={15}/><span>{tr('efi.cx.confiance')}</span></p>
      {/* (10 déc. soir, Julien : « une connexion absolument parfaite […] minimaliste ») L'écran : le logo, un titre, UNE ligne,
          UN bouton. Ce que VRM pourra et ce qu'il ne fera jamais vivent derrière « ? » (jamais un paragraphe à l'écran). */}
      <Pourquoi attrs={{ 'data-ecx-pourquoi': 'accueil' }}>
        <ul className="ecx-liste" data-ecx-pourra={pourra.length}>
          {pourra.map(([ic, cle], i) => <RangeePromesse key={cle} icone={ic} texte={tr(cle)} i={i} attrs={{ 'data-ecx-pourra-ligne': cle.split('.').pop() }}/>)}
        </ul>
        <ul className="ecx-liste" data-ecx-jamais={jamais.length}>
          {jamais.map(([ic, cle], i) => <RangeePromesse key={cle} icone={ic} texte={tr(cle)} barre i={i + pourra.length} attrs={{ 'data-ecx-jamais-ligne': cle.split('.').pop() }}/>)}
        </ul>
        <p>{tr('ecx.pourquoi.mdp')}</p><p>{tr('ecx.pourquoi.jamais')}</p><p>{tr('ecx.pourquoi.plusieurs')}</p>
      </Pourquoi>
    </section>
  );
}

// ═══ L'AVATAR D'UN COMPTE eBAY : ses initiales (eBay ne donne aucune photo de compte à VRM) ═══
function AvatarEbay({ pseudo, taille = 44 }) {
  return (
    <span className="ecx-av" style={{ '--ecx-av': taille + 'px' }} aria-hidden="true" data-ecx-av={initiales(pseudo)}>
      <b>{initiales(pseudo)}</b><i className="ecx-av-site"><LogoSite site="ebay" taille={12}/></i>
    </span>
  );
}
const nomDe = (c) => (c && c.pseudo) || tr('ecx.sansNom');
// (10 déc. soir) La date de la connexion, LUE par la route `status` (l'autorisation rangée, sinon l'ajout du compte) ; pas lue ⇒ rien.
const depuisLe = (c) => { const t = Number((c && c.jeton && c.jeton.enregistreLe) || (c && c.ajouteLe) || 0); return t > 0 ? t : null; };

// ═══ AU RETOUR D'eBAY : la feuille ══════════════════════════════════════════
// `retour` : { statut, raison, compte, nouveau } lu dans l'adresse ; `comptes` : la route `status` (undefined en lecture).
export function RetourEbay({ retour, comptes, onReessayer, onFermer, onCommencer, guideAOuvrir = false, listings = null, headers = null }) {
  const code = raisonConnexion(retour && retour.statut, retour && retour.raison);
  const ok = code === 'connecte';
  const pseudo = (retour && retour.compte) || '';
  const lu = Array.isArray(comptes) ? compteDuRetour(comptes, pseudo) : undefined;
  const nbRetour = ((n) => (n > 0 ? n : null))(ok && lu ? nbAnnonces(Array.isArray(listings) ? listings.filter((x) => (x && (x._compte || 'principal')) === refCompte(lu)) : null) : null);   // 0 lu juste après la connexion = pas encore relu ⇒ « — »
  const titre = ok ? tr(retour.nouveau && pseudo ? 'ebay.cx.retour.ajoute' : pseudo ? 'ebay.cx.retour.relie' : 'ebay.cx.retour.relieSansNom', { compte: pseudo }) : tr('ebay.cx.err.' + code);
  const ligne = (cle, libelle, valeur) => (
    <div className="ecx-r" key={cle} data-ecx-retour-lu={cle}>
      <span>{libelle}</span>
      <b>{lu === undefined ? <span className="n-v4-os ecx-os" aria-hidden="true"/> : valeur}</b>
    </div>
  );
  return (
    <Feuille ouverte onFermer={onFermer} titre="" attrs={{ 'data-ebay-retour': code, 'data-ecx-feuille': 'retour', role: 'dialog' }}>
      <div className={cx('ecx-retour', ok ? 'is-ok' : 'is-ko')} role="status">
        <span className={cx('ecx-sceau', ok ? 'is-ok' : 'is-ko')} aria-hidden="true">
          {ok ? (
            <svg viewBox="0 0 72 72" width="72" height="72"><circle className="ecx-sceau-rond" cx="36" cy="36" r="33" fill="none" strokeWidth="2.5"/><path className="ecx-sceau-coche" d="M23 37.5l9 9 17-19" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
          ) : <Ic nom="alerte" taille={34}/>}
        </span>
        <h3 className="ecx-retour-titre">{titre}</h3>
        <p className="ecx-phrase">{ok ? tr('ecx.ok.verifie') : tr('ebay.cx.err.' + code + '.geste')}</p>
        {/* En lecture : la place gardée (squelette) ; lu : seulement ce qu'eBay a rendu (jamais « — »). */}
        {ok && pseudo && (lu === undefined || marcheLu(lu) || cleType(lu)) ? (
          <div className="ecx-rep" data-ecx-retour-compte={pseudo}>
            {lu === undefined || marcheLu(lu) ? ligne('site', tr('ecx.site'), marcheLu(lu)) : null}
            {lu === undefined || cleType(lu) ? ligne('type', tr('ecx.statut'), cleType(lu) ? tr(cleType(lu)) : '') : null}
          </div>
        ) : null}
        {/* (22 déc. soir, lot ebay-fini) Le pseudo LU et le nombre d'annonces trouvées pour CE compte (« — » tant qu'eBay
            n'a pas été relu : jamais 0 inventé). */}
        {ok && lu ? (
          <div className="ecx-rep ecx-trouve" data-ecx-retour-trouve={nbRetour == null ? '' : String(nbRetour)}>
            <div className="ecx-r"><span>{tr('efi.cx.pseudo')}</span><b className="vrm-sensible">{nomDe(lu)}</b></div>
            <div className="ecx-r"><span>{tr('efi.cx.annonces')}</span><b>{nbRetour == null ? '—' : nombre(nbRetour)}</b></div>
          </div>
        ) : null}
        {/* (24 déc., ebay-litiges) « VENTES eBAY EN DIRECT » PROPOSÉ ICI, juste après la connexion (avant : seulement dans Réglages →
            eBay) : l'état RELU chez eBay pour CE compte et SON interrupteur (src/ebay/EnDirectEbay.jsx, « fait » seulement relu).
            Serveur pas prêt (clé de signature absente) ⇒ rien n'est montré (jamais un interrupteur qui ne fait rien). */}
        {ok && lu && headers ? <div className="ecx-direct" data-ecx-direct={refCompte(lu)}><EnDirectEbay compte={refCompte(lu)} headers={headers} titre={tr('elit.direct.titre')} sansDerniers/></div> : null}
        {!ok && code === 'autre' && retour && retour.raison ? <Pourquoi><p>{tr('ebay.cx.err.detail', { detail: String(retour.raison).slice(0, 120) })}</p></Pourquoi> : null}
        <div className="ecx-geste ecx-geste-feuille">
          {ok ? (
            <BoutonBlanc onClick={guideAOuvrir ? onCommencer : onFermer} attrs={{ 'data-ecx-retour-suite': guideAOuvrir ? 'guide' : 'fermer' }}>{tr(guideAOuvrir ? 'ecx.ok.commencer' : 'ecx.ok.continuer')}</BoutonBlanc>
          ) : code !== 'cles' && code !== 'trop-de-comptes' && code !== 'un-seul-compte' && onReessayer ? (   /* (24 déc., ebay-p0) réessayer n'y changerait rien */
            <BoutonBlanc onClick={onReessayer} attrs={{ 'data-ebay-retour-reessayer': '' }}>{tr('ebay.cx.reessayer')}</BoutonBlanc>
          ) : null}
          {(ok && guideAOuvrir) || !ok ? <button type="button" className="sb-lien ecx-lien" onClick={onFermer} data-ebay-retour-fermer="">{tr(ok ? 'ecx.plusTard' : 'ecx.fermer')}</button> : null}
        </div>
      </div>
    </Feuille>
  );
}

// ═══ L'AUTORISATION D'UN COMPTE, dans sa rangée ═══
// 'ok' / 'relie-sans-date' : rien à lire de plus (l'attribut seul le dit) ; sinon UNE ligne et « Reconnecter ».
function etatAutorisation(c) {
  const e = etatCompte(c);
  const j = c && c.jeton;
  if (e === 'relie') return { e: 'ok', texte: '', detail: tr('ecx.jeton.jusquau', { date: dateTr(j.expireLe) }) };
  if (e === 'relie-sans-date') return { e: 'sans-date', texte: '', detail: tr('ebay.cx.jeton.relie') };
  if (e === 'pas-su') return { e: 'passu', texte: tr('ebay.cx.jeton.passu'), detail: tr('ebay.cx.jeton.passu') };
  const cle = e === 'bientot' ? 'ebay.cx.jeton.bientot' : e === 'expire' ? 'ebay.cx.jeton.expire' : 'ebay.cx.jeton.plusRelie';
  const n = j && j.joursRestants != null ? Math.max(0, j.joursRestants) : 0;
  const t = tr(cle, { n, date: j ? dateTr(j.expireLe) : '' });
  // « Bientôt » : la rangée dit le délai court, la feuille dit la date (le libellé « Autorisation » est déjà à gauche).
  if (e === 'bientot' && j) return { e, texte: tr('ecx.jeton.court', { n }), detail: tr('ecx.jeton.jusquau', { date: dateTr(j.expireLe) }), agir: true };
  return { e, texte: t, detail: t, agir: true };
}

// ═══ PLUSIEURS COMPTES : la liste ════════════════════════════════════════════
export function ComptesEbay({ comptes, busy = false, defaut = null, depart = null, deconnexion = {}, onAjouter, onReconnecter, onDeconnecter, onDefaut, onGuide }) {
  const liste = Array.isArray(comptes) ? comptes : [];
  const plusieurs = liste.length >= 2;
  const [ouvert, setOuvert] = React.useState(null);   // la réf du compte dont la feuille est ouverte
  const cOuvert = ouvert != null ? liste.find((c) => refCompte(c) === ouvert) : null;
  const reglees = etapesReglees(depart);
  return (
    <div className="ecx ecx-comptes" data-ecx="comptes">
      <Lab>{plusieurs ? tr('ecx.comptes.n', { n: liste.length }) : tr('ecx.comptes.un')}</Lab>
      <div className="ecx-liste ecx-liste-comptes" role="list" data-ebay-comptes={liste.length}>
        {liste.map((c, i) => {
          const ref = refCompte(c); const a = etatAutorisation(c); const dec = deconnexion[ref];
          return (
            <div key={ref} role="listitem" className={cx('ecx-compte', a.agir && 'is-agir')} style={{ '--ecx-i': i }} data-ebay-compte-ligne={ref} data-ecx-defaut={plusieurs && defaut === ref ? '1' : undefined}>
              <button type="button" className="ecx-compte-corps" onClick={() => setOuvert(ref)} data-ecx-compte-ouvrir={ref} aria-label={tr('ecx.compte.ouvrir', { compte: nomDe(c) })}>
                <AvatarEbay pseudo={c.pseudo}/>
                <span className="ecx-compte-textes">
                  <span className="ecx-compte-nom">
                    <span className="ecx-compte-pseudo vrm-sensible">{nomDe(c)}</span>
                    {plusieurs && defaut === ref ? <span className="ecx-etiq" data-ecx-etiq="defaut">{tr('ecx.defaut')}</span> : null}
                  </span>
                  <span className="ecx-compte-sous" data-ebay-jeton={a.agir || a.e === 'passu' ? undefined : a.e}>
                    {/* (11 déc., coordinateur) seulement ce qui est CONNU : un site ou un statut pas lu n'écrit rien (plus de « — · — »). */}
                    {[marcheLu(c) ? <span key="s" data-ebay-compte-site={c.site}>{marcheLu(c)}</span> : null,
                      cleType(c) ? <span key="t" data-ebay-compte-type={c.type}>{tr(cleType(c))}</span> : null,
                      depuisLe(c) ? <span key="d" data-ecx-depuis={String(depuisLe(c))}>{tr('ecx.depuis', { date: dateTr(depuisLe(c)) })}</span> : null]
                      .filter(Boolean).map((x, j) => j ? [<span key={'p' + j} aria-hidden="true"> · </span>, x] : x)}
                  </span>
                  {a.agir || a.e === 'passu' ? <span className="ecx-compte-alerte" data-ebay-jeton={a.e}>{a.texte}</span> : null}
                  {dec && dec !== '…' ? <span className="ecx-compte-alerte" role="status">{dec}</span> : null}
                </span>
                <span className="ecx-gt" aria-hidden="true">›</span>
              </button>
              {a.agir ? <button type="button" className="sb-touche ecx-touche" disabled={busy} onClick={() => onReconnecter(c)} data-ebay-reconnecter="">{tr('ebay.cx.reconnecter')}</button> : null}
            </div>
          );
        })}
        <div role="listitem" className="ecx-compte ecx-compte-ajout" style={{ '--ecx-i': liste.length }}>
          <button type="button" className="ecx-compte-corps" onClick={() => { if (!busy) onAjouter(); }} data-ebay-connecter-autre="" aria-busy={busy ? 'true' : undefined}>
            <span className="ecx-av ecx-av-plus" aria-hidden="true">{busy ? <span className="ecx-roue"/> : <Ic nom="plus"/>}</span>
            <span className="ecx-compte-textes"><span className="ecx-compte-nom">{tr(busy ? 'ecx.ouverture' : 'ecx.ajouter')}</span></span>
            <span className="ecx-gt" aria-hidden="true">›</span>
          </button>
        </div>
        {reprendreVisible(depart) && onGuide ? (
          <div role="listitem" className="ecx-compte" style={{ '--ecx-i': liste.length + 1 }}>
            <button type="button" className="ecx-compte-corps" onClick={onGuide} data-ecx-guide-reprendre={reglees}>
              <span className="ecx-av ecx-av-plus" aria-hidden="true"><Ic nom="guide"/></span>
              <span className="ecx-compte-textes"><span className="ecx-compte-nom">{tr('ecx.guide.ligne')}</span></span>
              <span className="ecx-valeur">{tr('ecx.guide.sur', { n: reglees, total: ETAPES.length - 1 })}</span>
              <span className="ecx-gt" aria-hidden="true">›</span>
            </button>
          </div>
        ) : null}
      </div>
      {cOuvert ? (
        <FeuilleCompte compte={cOuvert} plusieurs={plusieurs} estDefaut={defaut === refCompte(cOuvert)} busy={busy} enCours={deconnexion[refCompte(cOuvert)] === '…'}
          onFermer={() => setOuvert(null)} onDefaut={() => onDefaut(refCompte(cOuvert))}
          onReconnecter={() => onReconnecter(cOuvert)} onDeconnecter={async () => { const fait = await onDeconnecter(cOuvert); if (fait) setOuvert(null); }}/>
      ) : null}
    </div>
  );
}

// ═══ LA FEUILLE D'UN COMPTE ═══
function FeuilleCompte({ compte, plusieurs, estDefaut, busy, enCours, onFermer, onDefaut, onReconnecter, onDeconnecter }) {
  const a = etatAutorisation(compte);
  return (
    <Feuille ouverte onFermer={onFermer} titre="" attrs={{ 'data-ecx-feuille': 'compte', 'data-ecx-compte': refCompte(compte) }}>
      <div className="ecx-fiche">
        <AvatarEbay pseudo={compte.pseudo} taille={64}/>
        <h3 className="ecx-retour-titre vrm-sensible">{nomDe(compte)}</h3>
        <p className="ecx-phrase">{tr('ecx.fiche.phrase')}</p>
        <div className="ecx-rep">
          {/* (11 déc.) Seulement ce qui est LU : un site ou un statut pas rendu par eBay n'a pas de ligne (jamais « — »). */}
          {marcheLu(compte) ? <div className="ecx-r" data-ecx-fiche="site"><span>{tr('ecx.site')}</span><b>{marcheLu(compte)}</b></div> : null}
          {cleType(compte) ? <div className="ecx-r" data-ecx-fiche="type"><span>{tr('ecx.statut')}</span><b>{tr(cleType(compte))}</b></div> : null}
          <div className="ecx-r" data-ecx-fiche="jeton"><span>{tr('ecx.autorisation')}</span><b className="ecx-r-long">{a.detail}</b></div>
        </div>
        <Pourquoi attrs={{ 'data-ecx-pourquoi': 'compte' }}><p>{tr('ecx.fiche.pourquoi')}</p><p>{tr('ecx.fiche.pourquoi.defaut')}</p></Pourquoi>
        <div className="ecx-actions">
          {plusieurs ? <button type="button" className="sb-touche ecx-touche" aria-pressed={estDefaut ? 'true' : 'false'} disabled={estDefaut} onClick={onDefaut} data-ecx-choisir-defaut="">{tr(estDefaut ? 'ecx.defaut.est' : 'ecx.defaut.choisir')}</button> : null}
          <button type="button" className="sb-touche ecx-touche" disabled={busy} onClick={onReconnecter} data-ecx-reconnecter="">{tr('ebay.cx.reconnecter')}</button>
          <button type="button" className="sb-lien ecx-lien" disabled={enCours} onClick={onDeconnecter} data-ebay-deconnecter={refCompte(compte)}>{tr(enCours ? 'ecx.deconnexion' : 'ecx.deconnecter')}</button>
        </div>
      </div>
    </Feuille>
  );
}

// ═══ L'ACCOMPAGNEMENT ══════════════════════════════════════════════════════
// `depart` : l'état synchronisé (connexionBelle.js) ; `onDepart(nouveau)` le range. Les lectures viennent de l'écran :
// `listings` (les annonces lues, `_compte`), `comptes`, `onImporter()` (la relecture d'eBay, Promise), `lirePolitiques()`
// et `lireAutomatismes()` (Promise d'un objet, ou null = pas su), `onAnnonces()`, `onAutomatismes()`.
// (24 déc., ebay-p0) `activerPolitiques()` : SON toucher confirmé active les règles de vente chez eBay (`politiquesactiver`) — rend la réponse.
export function GuideEbay({ depart, onDepart, onFermer, comptes, listings, syncing = false, onImporter, lirePolitiques, lireAutomatismes, onAnnonces, onAutomatismes, activerPolitiques = null, vintedRelie = false, onImporterVinted = null }) {
  const L = etapesDe(vintedRelie === true && !!onImporterVinted);   // (24 déc., point 31) l'étape Vinted, seulement Vinted relié
  const [etape, setEtape] = React.useState(() => etapeSuivante(depart, L));
  const [activation, setActivation] = React.useState(null);   // null · 'confirmer' · 'envoi' · { etat } · { erreur }
  const [sens, setSens] = React.useState(1);
  const [lu, setLu] = React.useState(false);
  const [pol, setPol] = React.useState(undefined);
  const [auto, setAuto] = React.useState(undefined);
  const i = L.indexOf(etape);
  React.useEffect(() => {
    let stop = false;
    if (etape === 'politiques' && pol === undefined && lirePolitiques) Promise.resolve(lirePolitiques()).then((v) => { if (!stop) setPol(v === undefined ? null : v); }, () => { if (!stop) setPol(null); });
    if (etape === 'automatismes' && auto === undefined && lireAutomatismes) Promise.resolve(lireAutomatismes()).then((v) => { if (!stop) setAuto(v === undefined ? null : v); }, () => { if (!stop) setAuto(null); });
    return () => { stop = true; };
  }, [etape]);   // eslint-disable-line react-hooks/exhaustive-deps
  const aller = (k, d = 1) => { setSens(d); setEtape(k); };
  const regler = (etat) => {
    const n = avecEtape(depart, etape, etat);
    onDepart(n);
    aller(L[Math.min(L.length - 1, i + 1)]);
  };
  const terminer = () => { onDepart(avecEtape(depart, 'fini')); onFermer(); };
  const d = departDepuis(depart);

  // Le corps de chaque étape (ce qui est LU ; « — » sinon).
  let corps = null; let principal = null;
  if (etape === 'annonces') {
    const parCompte = (Array.isArray(comptes) ? comptes : []).filter((c) => c.relie === true).map((c) => {
      const ref = refCompte(c);
      const l = Array.isArray(listings) ? listings.filter((x) => (x && (x._compte || 'principal')) === ref) : null;
      return { c, n: nbAnnonces(l) };
    });
    corps = (
      <div className="ecx-rep" data-ecx-annonces={parCompte.map((x) => (x.n == null ? '' : x.n)).join(',')}>
        {parCompte.map(({ c, n }) => (
          <div className="ecx-r ecx-r-compte" key={refCompte(c)}><span className="ecx-r-gauche"><AvatarEbay pseudo={c.pseudo} taille={28}/><span className="vrm-sensible">{nomDe(c)}</span></span>
            <b>{syncing && !lu ? <span className="n-v4-os ecx-os" aria-hidden="true"/> : n == null ? '—' : tr('ecx.annonces.n', { n })}</b></div>
        ))}
      </div>
    );
    principal = lu
      ? <BoutonBlanc onClick={() => regler('fait')} attrs={{ 'data-ecx-suivant': 'annonces' }}>{tr('ecx.suivant')}</BoutonBlanc>
      : <BoutonBlanc icone={syncing ? <span className="ecx-roue" aria-hidden="true"/> : <Ic nom="liste" taille={19}/>} onClick={syncing ? null : async () => { try { await onImporter(); } catch (_) { /* la relecture dit son échec à l'écran */ } setLu(true); }} attrs={{ 'data-ecx-importer': '' }}>{tr(syncing ? 'ecx.annonces.lecture' : 'ecx.annonces.lire')}</BoutonBlanc>;
  } else if (etape === 'vinted') {
    corps = <p className="ecx-note" data-ecx-vinted="">{tr('ebf2.ecx.vinted.note')}</p>;
    principal = <BoutonBlanc icone={<Ic nom="liste" taille={19}/>} onClick={() => { onDepart(avecEtape(depart, 'vinted', 'fait')); onImporterVinted(); }} attrs={{ 'data-ecx-importer-vinted': '' }}>{tr('ebf2.ecx.vinted.bouton')}</BoutonBlanc>;
  } else if (etape === 'numeros') {
    const r = annoncesReliees(listings);
    corps = <DuoCases attrs={{ 'data-ecx-numeros': r ? r.relies + '/' + r.total : '' }} cases={[
      { cle: 'relies', valeur: r ? nombre(r.relies) : null, libelle: tr('ecx.numeros.relies') },
      { cle: 'sans', valeur: r ? nombre(r.total - r.relies) : null, libelle: tr('ecx.numeros.sans') },
    ]}/>;
    // (24 déc., ebay-finitions2, point 32) Des annonces sans SKU « VRM-n° » : VRM le pose lui-même (« Relier » dans Annonces).
    if (r && r.total > r.relies && onAnnonces) corps = <>{corps}<button type="button" className="sb-lien ecx-lien" onClick={() => { onFermer(); onAnnonces(); }} data-ecx-relier="">{tr('ebf2.ecx.relier')}</button></>;
    principal = <BoutonBlanc onClick={() => regler('fait')} attrs={{ 'data-ecx-suivant': 'numeros' }}>{tr('ecx.suivant')}</BoutonBlanc>;
  } else if (etape === 'politiques') {
    const p = pol === undefined ? undefined : politiquesLues(pol);
    const val = (k) => { if (p === undefined) return <span className="n-v4-os ecx-os" aria-hidden="true"/>; const r = p ? resumePolitiques(p[k]) : null; return r == null ? '—' : r === '' ? tr('ecx.politiques.aucune') : r; };
    corps = (
      <>
        <div className="ecx-rep" data-ecx-politiques={p === undefined ? 'lecture' : p ? 'lu' : 'passu'}>
          {['paiement', 'retour', 'expedition'].map((pol) => <div className="ecx-r" key={pol} data-ecx-pol={pol}><span>{tr('ecx.politiques.' + pol)}</span><b className="ecx-r-long">{val(pol)}</b></div>)}
        </div>
        {p && p.activees === false ? <p className="ecx-note" data-ecx-pol-inactives="">{tr('ecx.politiques.inactives')}</p> : null}
        {/* (24 déc., ebay-p0) Les ACTIVER en un toucher, confirmé (eBay peut mettre 24 h) — jamais au montage, jamais seul. */}
        {p && p.activees === false && activerPolitiques ? (
          activation === 'confirmer' ? (
            <div className="ecx-note" data-ecx-pol-activer="confirmer">
              <p>{tr('ebp0.pol.conf')}</p>
              <BoutonBlanc onClick={async () => { setActivation('envoi'); let r = null; try { r = await activerPolitiques(); } catch (_) { r = null; }
                if (r && r.ok) { setActivation({ etat: r.etat || 'demande' }); setPol(undefined); setTimeout(() => { if (lirePolitiques) Promise.resolve(lirePolitiques()).then((v) => setPol(v === undefined ? null : v), () => setPol(null)); }, 0); }
                else setActivation({ erreur: (r && r.error) || tr('ebp0.pol.passu') }); }} attrs={{ 'data-ecx-pol-oui': '' }}>{tr('ebp0.pol.oui')}</BoutonBlanc>
              <button type="button" className="sb-lien ecx-lien" onClick={() => setActivation(null)} data-ecx-pol-non="">{tr('ecx.fermer')}</button>
            </div>
          ) : activation === 'envoi' ? <p className="ecx-note" data-ecx-pol-activer="envoi">{tr('ebp0.pol.envoi')}</p>
            : activation && activation.erreur ? <p className="ecx-note" data-ecx-pol-activer="erreur">{activation.erreur}</p>
            : <BoutonBlanc onClick={() => setActivation('confirmer')} attrs={{ 'data-ecx-pol-activer': 'bouton' }}>{tr('ebp0.pol.activer')}</BoutonBlanc>
        ) : null}
        {activation && activation.etat ? <p className="ecx-note" data-ecx-pol-activer={activation.etat}>{tr(activation.etat === 'demande' ? 'ebp0.pol.demande' : 'ebp0.pol.fait')}</p> : null}
      </>
    );
    principal = <BoutonBlanc onClick={() => regler('fait')} attrs={{ 'data-ecx-suivant': 'politiques' }}>{tr('ecx.suivant')}</BoutonBlanc>;
  } else if (etape === 'automatismes') {
    const r = auto === undefined ? undefined : auto && auto.reglages !== undefined ? reglagesCompte(auto.reglages) : null;
    const allumes = r ? MOTEURS.filter((m) => r[m].actif).length : null;
    corps = (
      <div className="ecx-rep" data-ecx-auto={r === undefined ? 'lecture' : r ? String(allumes) : 'passu'}>
        {['baisse', 'offres', 'paliers', 'relance'].map((m) => (
          <div className="ecx-r" key={m} data-ecx-moteur={m}><span>{tr('eauto.' + m + '.titre')}</span>
            <b>{r === undefined ? <span className="n-v4-os ecx-os" aria-hidden="true"/> : r ? tr(r[m].actif ? 'ecx.auto.allume' : 'ecx.auto.eteint') : '—'}</b></div>
        ))}
      </div>
    );
    principal = <BoutonBlanc onClick={() => { onDepart(avecEtape(depart, 'automatismes', 'fait')); onAutomatismes(); }} attrs={{ 'data-ecx-auto-choisir': '' }}>{tr('ecx.auto.choisir')}</BoutonBlanc>;
  } else {
    const faites = L.filter((k) => k !== 'fini');
    corps = (
      <ul className="ecx-recap" data-ecx-recap={faites.map((etape) => d.etapes[etape] || '').join(',')}>
        {faites.map((etape) => (
          <li key={etape} className={cx('ecx-recap-l', d.etapes[etape] === 'fait' && 'is-fait')}>
            <span className="ecx-recap-ic" aria-hidden="true">{d.etapes[etape] === 'fait' ? <Ic nom="coche" taille={16}/> : null}</span>
            <span>{tr('ecx.etape.' + etape + '.titre')}</span>
            <b>{tr(d.etapes[etape] === 'fait' ? 'ecx.recap.fait' : 'ecx.recap.passe')}</b>
          </li>
        ))}
      </ul>
    );
    principal = <BoutonBlanc onClick={terminer} attrs={{ 'data-ecx-terminer': '' }}>{tr('ecx.terminer')}</BoutonBlanc>;
  }

  return (
    <Feuille ouverte onFermer={onFermer} titre="" attrs={{ 'data-ecx-feuille': 'guide', 'data-ecx-etape': etape, 'aria-label': tr('ecx.guide.titre') }}>
      <div className="ecx-guide">
        <div className="ecx-progres" role="progressbar" aria-valuemin={1} aria-valuemax={L.length} aria-valuenow={i + 1} aria-label={tr('ecx.guide.etape', { n: i + 1, total: L.length })}>
          {L.map((etp, j) => <i key={etp} className={cx(j < i && 'is-passe', j === i && 'is-ici')}/>)}
        </div>
        <div key={etape} className={cx('ecx-pas', sens < 0 && 'is-retour')} data-ecx-pas={etape}>
          <span className={cx('ecx-pas-ic', etape === 'fini' && 'is-fini')} aria-hidden="true">
            {etape === 'fini'
              ? <svg viewBox="0 0 72 72" width="44" height="44"><path className="ecx-sceau-coche" d="M20 37.5l11 11 21-23" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg>
              : <Ic nom={ICONES_ETAPE[etape]} taille={28}/>}
          </span>
          <h3 className="ecx-retour-titre">{tr('ecx.etape.' + etape + '.titre')}</h3>
          <p className="ecx-phrase">{tr('ecx.etape.' + etape + '.phrase')}</p>
          {corps}
          {etape !== 'fini' ? <Pourquoi attrs={{ 'data-ecx-pourquoi': etape }}><p>{tr('ecx.etape.' + etape + '.pourquoi')}</p></Pourquoi> : null}
          <div className="ecx-geste ecx-geste-feuille">
            {principal}
            <div className="ecx-liens">
              {i > 0 ? <button type="button" className="sb-lien ecx-lien" onClick={() => aller(L[i - 1], -1)} data-ecx-precedent="">{tr('ecx.precedent')}</button> : <span/>}
              {etape === 'numeros' && onAnnonces ? <button type="button" className="sb-lien ecx-lien" onClick={() => { onFermer(); onAnnonces(); }} data-ecx-voir-annonces="">{tr('ecx.numeros.voir')}</button> : null}
              {etape !== 'fini' ? <button type="button" className="sb-lien ecx-lien" onClick={() => regler('passe')} data-ecx-passer={etape}>{tr('ecx.passer')}</button> : <span/>}
            </div>
          </div>
        </div>
      </div>
    </Feuille>
  );
}

export { compteDefaut };
