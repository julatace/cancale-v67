// ── LA CONTRE-OFFRE DES TROIS SITES, À LA DEMANDE (1er déc., extension-1dec, ext. 5.472) ──────────────────────────
// Sortie de src/agir/Agir.jsx (monté au démarrage) pour que ses phrases (`contre.*`) partent dans le français différé
// (scripts/_francais-differe.cjs, budget de audit-francais-differe : 80 Ko compressés) : Agir.jsx garde `GesteContreOffre`,
// qui charge ce module (`lazySur`) au premier rendu d'une offre. Même composant, même porte, mêmes gardes.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton, Feuille } from '../natif/index.js';
import { suiviTermine } from './suivi.js';
import { usePeutAgir } from './porte.js';
import { prixContreOffre } from '../messages/contreOffre.js';
import { gardePrixRegle } from '../gardePrix.js';
import { BoutonAgir, IssueOuSuivi, eur } from './Agir.jsx';

// ── (30 nov., ext. 5.472 — Julien : « c'est à l'extension d'aller appuyer, elle doit tout faire ») LA CONTRE-OFFRE, trois sites ──
// UN composant pour Vinted, Leboncoin et Vestiaire : SON chiffre (saisi, ou le prix suggéré par son prix mini), jugé AVANT
// tout envoi (`prixContreOffre` : au-dessus de l'offre, pas au-dessus du prix affiché) ; la garde du prix à la main
// (`gardePrixRegle` : sous le plancher, chute, ×10 / ÷10) ⇒ une feuille qui DIT le chiffre et part avec SA confirmation du
// prix exact (`confirmeC`) ; sans plancher connu ⇒ sa case « je le veux quand même » puis la feuille. Ensuite l'extension
// fait tout (ouvre la page, tape le prix, touche le vrai bouton, VOIT la contre-offre partie) ; la ligne de suivi dit l'issue
// RÉELLE. `appris` : false ⇒ bouton éteint, le geste à faire une fois à la main (Leboncoin, Vestiaire : rien n'est deviné).
// `envoyer(prixC, confirmeC)` ⇒ le résultat de `envoyerGeste` (la porte, geste `contre` à capacité).
const CLES_SUIVI_CONTRE = { 'agir.suivi.pris': 'contre.suivi.pris', 'agir.suivi.fait': 'contre.suivi.fait', 'agir.suivi.incertain': 'contre.suivi.incertain' };
const ATTENTE_CONTRE = { leboncoin: 'agir.lbc.offre.suivi.attente', vestiaire: 'vcAo.suivi.attente' };   // « En file : pas encore parti vers {le bon site} »
export default function GesteContreOffre({ site, compte, offre, affiche = null, plancher = null, appris = true, suggere = null, envoyer, decrit = '', cles = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [saisi, setSaisi] = React.useState('');
  const [force, setForce] = React.useState(false);
  const [feuille, setFeuille] = React.useState(null);   // { prixC, garde, sans }
  const [issue, setIssue] = React.useState(null);
  const [enCours, setEnCours] = React.useState(false);
  const surVue = React.useCallback((v) => { if (v === undefined || v === null) return; setEnCours(!suiviTermine(v)); }, []);
  const v = usePeutAgir(site, compte, 'contre', 'file');
  const pl = plancher && Number.isInteger(plancher.c) ? plancher : null;
  const afficheC = Number(affiche) > 0 ? Math.round(Number(affiche) * 100) : null;
  const juger = (prixC) => gardePrixRegle({ prixC, actuelC: afficheC, plancher: pl, mode: 'main' });
  const partir = async (prixC, confirmeC) => {
    if (enCours) return;
    setFeuille(null); setOuvert(false); setSaisi(''); setForce(false); setEnCours(true);
    const r = await envoyer(prixC, confirmeC);
    setIssue(r); if (!r || !r.ok) setEnCours(false);
  };
  // Un prix prêt : la garde dit s'il faut SA confirmation du chiffre (feuille), sinon il part d'un toucher.
  const proposer = (prixC, sans = false) => { const g = juger(prixC); if (sans || (!g.ok && g.aConfirmer)) setFeuille({ prixC, garde: g, sans }); else if (g.ok) partir(prixC, null); };
  const eurC = (c) => eur(c / 100);
  if (appris === false) {
    return (
      <div className="vrm-mp-contre-autre" data-contre-site={site} data-contre-appris="non">
        <Bouton variante="texte" indisponible raison={tr('contre.pasAppris.' + site)} attrs={{ 'data-contre-ouvrir': '', 'data-contre-raison': 'pas-appris' }}>{tr('contre.bouton')}</Bouton>
      </div>
    );
  }
  const j = ouvert ? prixContreOffre({ saisi, offre, affiche, plancher: pl }) : null;
  const bloque = !j || !j.ok || ((j.sous || j.sansPlancher) && !force);   // sous son plancher (ou sans plancher) : SA case d'abord, puis la feuille
  return (
    <div className="vrm-mp-contre-autre" data-contre-site={site} data-contre-appris={appris === true ? 'oui' : 'passu'}>
      {!ouvert && suggere != null ? <BoutonAgir site={site} compte={compte} geste="contre" par="file" decrit={decrit} variante="texte" className="vrm-mp-contre" onClick={enCours ? undefined : () => proposer(Math.round(Number(suggere) * 100))} attrs={{ 'data-agir-contre': String(suggere), 'data-contre-suggere': String(suggere) }}>{tr('agir.offre.contre', { prix: eur(suggere) })}</BoutonAgir> : null}
      {!ouvert ? <BoutonAgir site={site} compte={compte} geste="contre" par="file" decrit={decrit} variante="texte" className="vrm-mp-autre-prix" onClick={enCours ? undefined : () => setOuvert(true)} attrs={{ 'data-contre-ouvrir': '', 'data-agir-autre-prix': '' }}>{suggere != null ? tr('mparf.contre.autre') : tr('contre.bouton')}</BoutonAgir> : null}
      {ouvert && v.ok ? (
        <div className="vrm-mp-contre-saisie" data-agir-contre-autre={j.code} data-agir-plancher={pl ? String(pl.c) : ''}>
          <label className="vrm-mp-contre-champ">
            <span className="vrm-sr">{tr('contre.champ')}</span>
            <input type="text" inputMode="decimal" autoComplete="off" value={saisi} placeholder={tr('contre.champ')} onChange={(e) => { setSaisi(e.target.value.slice(0, 12)); setForce(false); }} data-agir-contre-saisi="" data-contre-saisi=""/>
            <span aria-hidden="true">€</span>
          </label>
          <small className="vrm-mp-contre-regle" data-agir-contre-code={j.code}>{tr('mparf.contre.' + j.code, { plancher: pl ? eurC(pl.c) : '', de: tr('mparf.contre.de.' + ((pl && pl.de) || 'aucun')), offre: eur(offre), affiche: affiche != null ? eur(affiche) : '' })}</small>
          {j.ok && (j.sous || j.sansPlancher) ? <label className="vrm-mp-contre-forcer"><input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} data-agir-contre-forcer=""/><span>{tr(j.sous ? 'mparf.contre.forcer' : 'mparf.contre.forcerSans')}</span></label> : null}
          <span className="vrm-mp-contre-l">
            <Bouton variante="texte" onClick={() => { setOuvert(false); setSaisi(''); setForce(false); }} attrs={{ 'data-agir-contre-annuler': '' }}>{tr('contre.annuler')}</Bouton>
            <BoutonAgir site={site} compte={compte} geste="contre" par="file" variante="teinte" className="vrm-mp-contre-envoyer" onClick={bloque ? undefined : () => proposer(Math.round(j.prix * 100), j.sansPlancher === true)}
              attrs={{ 'data-agir-contre-envoyer': j.ok ? String(j.prix) : '', 'data-contre-envoyer': j.ok ? String(Math.round(j.prix * 100)) : '', 'aria-disabled': bloque ? 'true' : undefined }}>{j.ok ? tr('contre.envoyer', { prix: eur(j.prix) }) : tr('mparf.contre.proposer')}</BoutonAgir>
          </span>
        </div>) : null}
      <IssueOuSuivi issue={issue} onVue={surVue} cles={cles || (ATTENTE_CONTRE[site] ? { ...CLES_SUIVI_CONTRE, 'agir.suivi.attente': ATTENTE_CONTRE[site] } : CLES_SUIVI_CONTRE)}/>
      {feuille ? <Feuille ouverte titre={tr('contre.feuilleTitre', { prix: eurC(feuille.prixC) })} onFermer={() => setFeuille(null)}
        pied={<Bouton variante="plein" onClick={() => partir(feuille.prixC, !feuille.garde.ok && feuille.garde.aConfirmer ? feuille.prixC : null)} attrs={{ 'data-contre-confirmer': String(feuille.prixC), 'data-agir-contre-confirmer': String(feuille.prixC / 100), ...(!feuille.garde.ok ? { 'data-contre-garde': String(feuille.prixC) } : {}) }}>{tr('contre.feuilleOui', { prix: eurC(feuille.prixC) })}</Bouton>}>
        <p className="vrm-agir-feuille-p" data-contre-prix={String(feuille.prixC)}>{tr('contre.acheteurPeut')}</p>
        {!feuille.garde.ok ? <p className="vrm-agir-feuille-p" data-contre-garde-raison={feuille.garde.raisons.join(' ')}>{feuille.garde.raisons.includes('plancher') && feuille.garde.plancherC ? tr('contre.sousPlancher', { plancher: eurC(feuille.garde.plancherC) }) : feuille.garde.raisons.includes('frappe') ? tr('contre.frappe', { prix: eurC(feuille.prixC) }) : tr('contre.chute', { n: feuille.garde.chutePct != null ? feuille.garde.chutePct : '—' })}</p> : null}
        {feuille.sans ? <p className="vrm-agir-feuille-p" data-contre-sans-plancher="">{tr('contre.sansPlancher')}</p> : null}
        <p className="vrm-agir-feuille-p" data-contre-fait-par={site}>{tr('contre.faitPar.' + site)}</p>
      </Feuille> : null}
    </div>
  );
}
