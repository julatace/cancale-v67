// ── src/natif/ecrans/PairesDorment.jsx — « PAIRES QUI DORMENT », LE PLAN (27 nov., choix de Julien) ────────────────────
// La règle : src/pairesDorment.js (plus de 21 j en ligne, rangées par l'argent qui dort = l'achat CONNU, vues et favoris
// LUS, les gestes et LA porte). Ici seulement le rendu :
//   · une ENTRÉE dans le segment « Dorment » d'Annonces (une rangée : l'argent qui dort, le nombre de paires) ;
//   · la FEUILLE du plan : en tête l'argent qui dort (« au moins » + la couverture si des achats manquent), puis une rangée
//     par paire — vignette, N°, titre, « 34 j · 12 vues · 3 favoris », l'achat (ou « — » et « Saisir l'achat »), et trois
//     boutons : Republier · Baisser à X € · Favoris. Chacun est SON toucher : l'écran appelle le chemin existant (l'atelier,
//     la baisse par la file avec SA confirmation, la page favoris du panneau). Rien ne part d'ici.
//   · la porte dit non (extension pas connectée à ce compte, en retard…) ⇒ les boutons sont ÉTEINTS, la raison est dite UNE
//     fois (en tête si tout le plan est en lecture seule, sinon sur la rangée du compte), les données restent visibles.
// (17 déc., articles-dorment — choix de Julien « Articles qui dorment ») : les quatre sites (le logo de CHAQUE rangée), le TRI
//   (« Plus anciens » par défaut : le plus longtemps en ligne d'abord · « Argent »), un 4e geste « Publier aussi » (l'atelier
//   « Publier sur un autre site », par le N°) et la SÉLECTION (« Choisir » : une case par rangée, puis une barre « Republier N ·
//   Baisser N · Publier aussi N » — chaque nombre = les cochées pour lesquelles CE geste est allumé, `selectionPlan`).
// (17 déc., retour sur les captures : « un mur de boutons ») la LISTE est propre — photo, titre, N°, site, « 120 j », une fin « … » ;
//   le toucher ouvre la FICHE de l'article (feuille au téléphone, volet de droite à l'ordinateur) : là vivent les gestes, une rangée
//   chacun, éteinte avec SA raison ; « Saisir l'achat » y est une rangée. La raison de la porte : UNE fois en tête. L'en-tête dit le
//   montant CONNU et la couverture dessous (« achat connu : 8 sur 11 »), jamais « au moins ».
// Props : plan (undefined lecture · null pas su · `planPairesDorment`) · juger(site, compte, geste, par) · euros(n) · Photo ·
//   onRepublier(l) · onBaisser(l, versC) · onFavoris(l) · onAussi(l) · onAchat(l) · texteRaison(verdict) ·
//   onSerie(geste, lignes) — la série d'une sélection (l'écran passe la porte et SES confirmations)
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Groupe } from '../Groupe.jsx';
import { Rangee, Vignette } from '../Rangee.jsx';
import { Feuille } from '../Feuille.jsx';
import { Plaque } from '../Plaque.jsx';
import { Vide } from '../Vide.jsx';
import { Actions } from '../Actions.jsx';
import { Bouton } from '../Bouton.jsx';
import { Glyphe } from '../icones.jsx';
import { gestesLignePlan, lectureSeulePlan, SEUIL_PLAN_JOURS, trierPlan, selectionPlan } from '../../pairesDorment.js';
import { Segmente } from '../Segmente.jsx';   // (17 déc., articles-dorment) le tri : Plus anciens · Argent
import { LogoSite } from '../LogoSite.jsx';   // (17 déc.) le site de chaque rangée (les quatre sites)
import { MQ_CONTENU_LARGE } from '../../coque.js';
import { ChiffreFerme, GabaritChiffre } from '../../abonnement/ChiffreFerme.jsx';
import './republierPriorite.css';

const eurosC = (euros, c) => (c == null ? '—' : euros(c / 100));
// « 34 j · 12 vues · 3 favoris » — un compteur pas lu s'écrit « — », jamais 0.
export const NOM_SITE_PDO = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };
export const texteLignePlan = (l) => [tr('pdo.jours', { n: l.jours }), l.vues == null ? tr('pdo.vues.passu') : tr('pdo.vues', { n: l.vues }),
  l.favoris == null ? tr('pdo.favoris.passu') : tr('pdo.favoris', { n: l.favoris })].join(' · ');

// `sommes` ('oui' · 'non' · autre : pas su) : « l'argent qui dort » est une somme ; hors de son offre, le cadenas (1er janv. 2027).
export function EntreePairesDorment({ plan, onOuvrir, euros, sommes = 'oui' }) {
  if (!plan || !plan.n) return null;
  const vu = sommes === 'oui';
  const partiel = plan.achatsConnus < plan.n;
  return (
    <Groupe attrs={{ 'data-pdo-entree': String(plan.n) }}>
      <Rangee titre={tr('pdo.titre')} sousTitre={tr('pdo.entree.sous', { n: plan.n, j: plan.seuil })}
        valeur={vu ? (plan.achatsConnus ? eurosC(euros, plan.argentC) : '—') : sommes === 'non' ? <GabaritChiffre type="eur"/> : '—'} detailValeur={vu && partiel ? tr('pdo.couverture.court', { k: plan.achatsConnus, n: plan.n }) : ''} fin="chevron" onClick={onOuvrir}
        attrs={{ 'data-pdo-ouvrir': '', 'data-pdo-argent': vu ? String(plan.argentC) : '', 'data-pdo-connus': String(plan.achatsConnus) }}/>
    </Groupe>
  );
}

const ICONE_GESTE = { republier: 'sync', baisser: 'tag', favoris: 'heart', aussi: 'link' };
// (17 déc., retour du coordinateur sur les captures : « un mur de boutons ») Une rangée PROPRE : photo, titre, N°, site, « 120 j »,
// et UNE fin (« … ») ; le toucher ouvre la fiche de l'article où vivent les gestes (un geste éteint y dit SA raison, jamais dans la
// liste). La raison de la PORTE se dit UNE fois en tête du plan (§7 : la même phrase sur chaque ligne est UNE phrase).
function LignePlan({ l, Photo, onOuvrir, choix = null, ouverte = false }) {
  return (
    <div className="n-pdo-ligne" data-pdo-ligne={l.cle} data-pdo-site={l.site} data-pdo-compte={l.compte} data-pdo-id={l.id} data-pdo-jours={String(l.jours)}
      data-pdo-achat={l.achatC == null ? '' : String(l.achatC)} data-pdo-vues={l.vues == null ? '' : String(l.vues)} data-pdo-favoris={l.favoris == null ? '' : String(l.favoris)} data-pdo-source={l.source}>
      <Rangee titre={l.titre || '—'} sousTitre={[l.vues == null ? tr('pdo.vues.passu') : tr('pdo.vues', { n: l.vues }), l.favoris == null ? tr('pdo.favoris.passu') : tr('pdo.favoris', { n: l.favoris })].join(' · ')} sousLignes={1}
        pastilleSous={<span className="n-pdo-site" data-pdo-logo={l.site}><LogoSite site={l.site} taille={14} nom={NOM_SITE_PDO[l.site] || l.site}/></span>}
        selection={choix ? { cochee: choix.cochee, onChange: choix.onChange, libelle: tr('pdo.choisir.une', { t: l.titre || l.numero || '' }), attrs: { 'data-pdo-case': l.cle } } : null}
        vignette={<Vignette src={(l.annonce && l.annonce.photo) || ''} alt="" image={Photo && l.annonce && l.annonce.photo ? Photo(l.annonce.photo) : null}/>}
        plaque={l.numero ? <Plaque numero={l.numero}/> : null}
        valeur={tr('pdo.jours', { n: l.jours })} selectionnee={ouverte}
        fin={choix ? null : <Glyphe nom="more" taille={18} className="n-pdo-plus"/>}
        onClick={choix ? () => choix.onChange(!choix.cochee) : () => onOuvrir(l.cle)}
        attrs={{ 'data-pdo-rangee': '', 'aria-haspopup': choix ? undefined : 'dialog' }}/>
    </div>
  );
}

// La fiche d'un article : en tête l'article (photo, N°, site, jours, vues, favoris, achat), puis UNE liste de gestes — une rangée
// par geste (icône + verbe), éteinte avec SA raison quand le plancher ou la porte dit non ; « Saisir l'achat » est une rangée.
export function DetailPlan({ l, juger, euros, Photo, onRepublier, onBaisser, onFavoris, onAussi, onAchat, texteRaison = () => '', apres = () => {} }) {
  if (!l) return null;
  const gs = gestesLignePlan(l, juger);
  const porteNon = gs.find((g) => g.verdict);
  const geste = (g) => (g.k === 'republier' ? () => onRepublier && onRepublier(l) : g.k === 'baisser' ? () => onBaisser && onBaisser(l, g.versC)
    : g.k === 'aussi' ? () => onAussi && onAussi(l) : () => onFavoris && onFavoris(l));
  const libelle = (g) => (g.k === 'republier' ? tr('pdo.republier') : g.k === 'baisser' ? (g.versC != null ? tr('pdo.baisserA', { m: eurosC(euros, g.versC) }) : tr('pdo.baisser'))
    : g.k === 'aussi' ? tr('pdo.aussi') : tr('pdo.favorisOffre.long'));
  const raison = (g) => (g.ok ? '' : g.verdict ? tr('pdo.raison.porte') : g.raison ? tr('pdo.raison.' + g.raison) : '');
  return (
    <div className="n-pdo-detail" data-pdo-detail={l.cle}>
      <Groupe>
        <Rangee titre={l.titre || '—'} sousTitre={texteLignePlan(l)} sousLignes={2} lignes={2}
          pastilleSous={<span className="n-pdo-site"><LogoSite site={l.site} taille={14} nom={NOM_SITE_PDO[l.site] || l.site}/></span>}
          vignette={<Vignette taille={64} src={(l.annonce && l.annonce.photo) || ''} alt="" image={Photo && l.annonce && l.annonce.photo ? Photo(l.annonce.photo) : null}/>}
          plaque={l.numero ? <Plaque numero={l.numero}/> : null}
          valeur={<span className="n-pdo-achat" data-pdo-achat={l.achatC != null ? 'connu' : 'inconnu'}>{l.achatC != null ? tr('pdo.detail.achatN', { m: eurosC(euros, l.achatC) }) : tr('pdo.detail.achatInconnu')}</span>}/>
      </Groupe>
      {porteNon ? <p className="n-pdo-raison" role="status" data-pdo-lecture={porteNon.verdict.raison}><Glyphe nom="lock" taille={14}/><span>{texteRaison(porteNon.verdict)}</span></p> : null}
      <Groupe titre={tr('pdo.detail.gestes')} attrs={{ 'data-pdo-gestes': String(gs.length) }}>
        {gs.map((g) => {
          // LA PORTE (peutAgir, par `juger`) éteint d'avance : bouton visible, éteint, SA raison ; rien n'est envoyé.
          const faire = () => { apres(); geste(g)(); };
          const porte = { onClick: g.ok ? faire : undefined, indisponible: !g.ok, raison: raison(g) };
          return <Rangee key={g.k} titre={libelle(g)} icone={<Glyphe nom={ICONE_GESTE[g.k] || 'link'} taille={20}/>} fin={g.ok ? 'chevron' : null}
            {...porte}
            attrs={{ 'data-pdo-geste': g.k, 'data-pdo-ok': g.ok ? '1' : '0', 'data-pdo-raison': g.ok ? undefined : (g.raison || (g.verdict && g.verdict.raison) || ''),
              'data-pdo-vers': g.versC == null ? undefined : String(g.versC), ...(g.verdict ? { 'data-agir': 'lecture', 'data-agir-raison': g.verdict.raison || '' } : {}) }}/>;
        })}
      </Groupe>
      {l.achatC == null && onAchat ? (
        <Groupe>
          <Rangee titre={tr('pdo.saisirAchat')} icone={<Glyphe nom="pencil" taille={20}/>} fin="chevron" onClick={() => { apres(); onAchat(l); }} attrs={{ 'data-pdo-saisir': l.cle }}/>
        </Groupe>) : null}
    </div>
  );
}

// À l'ordinateur (≥ 1024) : la liste à gauche, la fiche à droite (les volets de l'app) ; au téléphone : la fiche dans une feuille.
function useLarge() {
  const q = MQ_CONTENU_LARGE;   // (17 déc., train) la règle de src/coque.js, pas un seuil en dur
  const lire = () => (typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(q).matches : false);
  const [oui, setOui] = React.useState(lire);
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const m = window.matchMedia(q); const f = () => setOui(m.matches);
    m.addEventListener ? m.addEventListener('change', f) : m.addListener(f);
    return () => { m.removeEventListener ? m.removeEventListener('change', f) : m.removeListener(f); };
  }, []);
  return oui;
}

export function PlanPairesDorment({ plan, juger, euros, Photo = null, onRepublier, onBaisser, onFavoris, onAussi, onAchat, onSerie, texteRaison = () => '', triInitial = 'jours', sommes = 'oui' }) {
  const argentVu = sommes === 'oui';
  const [tri, setTri] = React.useState(triInitial === 'argent' ? 'argent' : 'jours');
  const [choisir, setChoisir] = React.useState(false);
  const [cochees, setCochees] = React.useState(() => new Set());
  const [ouvert, setOuvert] = React.useState('');
  const large = useLarge();
  if (plan === undefined) return <div className="n-pdo" data-pdo="lecture" aria-busy="true"><p className="n-rp-note">{tr('pdo.lecture')}</p></div>;
  if (plan === null) return <div className="n-pdo" data-pdo="passu"><Vide phrase={tr('pdo.passu')}/></div>;
  if (!plan.n) return <div className="n-pdo" data-pdo="vide" data-pdo-sans-date={String(plan.sansDate)}><Vide phrase={tr('pdo.vide', { j: plan.seuil || SEUIL_PLAN_JOURS })}/></div>;
  const verdictTete = lectureSeulePlan(plan.lignes, juger);
  // Les raisons de la porte, UNE fois chacune (par compte), en tête — jamais répétées sous chaque rangée.
  const raisons = [];
  if (!verdictTete) {
    const vu = new Set();
    for (const l of plan.lignes) {
      const v = gestesLignePlan(l, juger).find((g) => g.verdict);
      const t = v ? texteRaison(v.verdict) : '';
      if (t && !vu.has(t)) { vu.add(t); raisons.push({ t, r: v.verdict.raison || '' }); }
    }
  }
  const lignes = trierPlan(plan.lignes, tri);
  const sel = choisir ? selectionPlan(plan.lignes, cochees, juger) : null;
  const basculer = (cle, oui) => setCochees((s) => { const n = new Set(s); if (oui) n.add(cle); else n.delete(cle); return n; });
  const tout = choisir && cochees.size === plan.lignes.length;
  const serie = (k) => { if (!sel || !sel.par[k].length || !onSerie) return; onSerie(k, sel.par[k]); };
  const ic = (n) => <Glyphe nom={n} taille={20}/>;
  const ligneOuverte = ouvert ? plan.lignes.find((l) => l.cle === ouvert) || null : null;
  const propsDetail = { juger, euros, Photo, onRepublier, onBaisser, onFavoris, onAussi, onAchat, texteRaison };
  const liste = (
    <div className="n-pdo-gauche">
      <div className="n-pdo-tete" data-pdo-tete="">
        <span className="n-pdo-tete-lib">{tr('pdo.argent')}</span>
        <span className="n-pdo-tete-m" data-pdo-total="">{argentVu ? (plan.achatsConnus ? eurosC(euros, plan.argentC) : '—') : sommes === 'non' ? <ChiffreFerme nomAcces={tr('pdo.argent')}/> : '—'}</span>
        <span className="n-pdo-tete-sous" data-pdo-couverture="">{tr('pdo.couverture', { k: plan.achatsConnus, n: plan.n })}</span>
      </div>
      <div className="n-pdo-outils" data-pdo-outils="">
        <Segmente libelle={tr('pdo.tri.libelle')} valeur={tri} onChange={(v) => setTri(v === 'argent' ? 'argent' : 'jours')}
          options={[{ cle: 'jours', libelle: tr('pdo.tri.jours'), attrs: { 'data-pdo-tri-choix': 'jours' } }, { cle: 'argent', libelle: tr('pdo.tri.argent'), attrs: { 'data-pdo-tri-choix': 'argent' } }]}/>
        <Bouton variante="texte" onClick={() => { setChoisir((c) => !c); setCochees(new Set()); }} attrs={{ 'data-pdo-choisir-bouton': choisir ? '1' : '0', 'aria-pressed': choisir ? 'true' : 'false' }}>
          {choisir ? tr('pdo.choisir.fin') : tr('pdo.choisir')}</Bouton>
      </div>
      {choisir ? (
        <div className="n-pdo-tout">
          <Bouton variante="texte" onClick={() => setCochees(tout ? new Set() : new Set(plan.lignes.map((l) => l.cle)))} attrs={{ 'data-pdo-tout': tout ? '1' : '0' }}>
            {tout ? tr('pdo.choisir.aucun') : tr('pdo.choisir.tout')}</Bouton>
          <span className="n-pdo-tout-n" data-pdo-coches={String(cochees.size)}>{tr('pdo.choisir.n', { n: cochees.size })}</span>
        </div>) : null}
      {verdictTete ? <p className="n-pdo-raison n-pdo-raison-tete" id="pdo-lecture-seule" role="status" data-pdo-lecture={verdictTete.raison}><Glyphe nom="lock" taille={16}/><span><b>{tr('agir.badge')}</b> {texteRaison(verdictTete)}</span></p> : null}
      {raisons.map((x) => <p key={x.t} className="n-pdo-raison n-pdo-raison-tete" role="status" data-pdo-lecture={x.r}><Glyphe nom="lock" taille={14}/><span>{x.t}</span></p>)}
      <div className="n-rp-liste n-pdo-liste">
        {lignes.map((l) => <LignePlan key={l.cle} l={l} Photo={Photo} onOuvrir={setOuvert} ouverte={large && ouvert === l.cle}
          choix={choisir ? { cochee: cochees.has(l.cle), onChange: (oui) => basculer(l.cle, oui) } : null}/>)}
      </div>
      {plan.sansDate ? <p className="n-rp-note" data-pdo-sans-date={String(plan.sansDate)}>{tr('pdo.sansDate', { n: plan.sansDate })}</p> : null}
      {sel && sel.n ? (
        <div className="n-pdo-serie" role="region" aria-label={tr('pdo.choisir.n', { n: sel.n })} data-pdo-serie={String(sel.n)}>
          <Actions className="n-pdo-serie-actions" elements={['republier', 'baisser', 'aussi'].map((k) => ({
            cle: k, icone: ic(ICONE_GESTE[k]), libelle: tr(k === 'aussi' ? 'pdo.serie.aussi.court' : 'pdo.serie.' + k, { n: sel.par[k].length }), onClick: sel.par[k].length ? () => serie(k) : undefined,
            indisponible: !sel.par[k].length, raison: '',
            attrs: { 'aria-label': tr('pdo.serie.' + k, { n: sel.par[k].length }), 'data-pdo-serie-geste': k, 'data-pdo-serie-ok': String(sel.par[k].length), 'data-pdo-serie-eteintes': String(sel.eteintes[k]), title: sel.par[k].length ? undefined : tr('pdo.serie.aucune') } }))}/>
        </div>) : null}
    </div>
  );
  return (
    <div className="n-pdo" data-pdo="lu" data-pdo-n={String(plan.n)} data-pdo-argent={argentVu ? String(plan.argentC) : ''} data-pdo-connus={String(plan.achatsConnus)} data-pdo-tri={tri} data-pdo-choisir={choisir ? '1' : '0'}
      data-pdo-lecture-seule={verdictTete ? verdictTete.raison : undefined} data-pdo-volets={large ? '2' : '1'}>
      {liste}
      {large ? (
        <aside className="n-pdo-droite" aria-label={ligneOuverte ? ligneOuverte.titre || '' : tr('pdo.detail.vide')}>
          {ligneOuverte ? <DetailPlan l={ligneOuverte} {...propsDetail}/> : <Vide phrase={tr('pdo.detail.vide')}/>}
        </aside>
      ) : (
        <Feuille ouverte={!!ligneOuverte} onFermer={() => setOuvert('')} titre={ligneOuverte && ligneOuverte.numero ? tr('pdo.detail.titreN', { n: ligneOuverte.numero }) : tr('pdo.detail.titre')} attrs={{ 'data-pdo-fiche': ouvert || '' }}>
          {ligneOuverte ? <DetailPlan l={ligneOuverte} {...propsDetail} apres={() => setOuvert('')}/> : null}
        </Feuille>
      )}
    </div>
  );
}

export function FeuillePairesDorment({ ouverte, onFermer, ...props }) {
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('pdo.titre')} detente="pleine" className="n-pdo-feuille" attrs={{ 'data-pdo-feuille': '' }}>
      <PlanPairesDorment {...props}/>
    </Feuille>
  );
}
export default PlanPairesDorment;
