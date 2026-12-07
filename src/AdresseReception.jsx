// ══════════════════════════════════════════════════════════════════════════════
// « TON ADRESSE VRM » dans Paramètres — LE parcours unique (8 nov. ; 10 nov. ; 19 nov.)
// ══════════════════════════════════════════════════════════════════════════════
// (19 nov., lot emails-mail) Un seul parcours dans toute l'app : « Relier ma boîte », accompagné, une étape par
// écran (src/RelierMaBoite.jsx). E-mails → Relier ma boîte le montre en page ; Paramètres → Mes e-mails → Mon
// adresse VRM le montre ICI, dans une feuille. Les réglages de l'adresse (« Adresse active », « Remplacer ») vivent
// DANS le parcours, sur les mêmes gestes de la même route (`email-rattacher?mode=adresse-unique`, POST).
// L'ancien parcours en 1 · 2 · 3 · ✓ (ParcoursAdresseVrm) est retiré : son récit est dans l'historique sécurité
// et docs/passation/2026-11-10-*.md ; sa lecture (`useAdresseVrm`) est passée dans src/RelierMaBoite.jsx.
// ══════════════════════════════════════════════════════════════════════════════
import React, { useState, useEffect, useRef } from 'react';
import { SheetShell } from './composants/SheetShell.jsx';
import { GroupeIos, RangeeIos } from './composants/Ios.jsx';
import RelierMaBoite, { useAdresseVrm, Copier, lireEssai, heure, CLE_ESSAI } from './RelierMaBoite.jsx';
import { Bouton, Glyphe, Vide, Attente, Pourquoi } from './natif/index.js';
import { etatEssai, sujetEssai, lienEssai, nouveauCodeEssai, gestesMiseEnService, ilYa } from './adresseReception.js';
import { tr } from './i18n/index.js';
import './adresse-reception.css';
import { BoutonBase } from './composants/Bouton.jsx';   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais

const Svg = ({ children, t = 18 }) => <svg viewBox="0 0 24 24" width={t} height={t} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>;
const ARROBASE = <Svg><circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/></Svg>;


// ── (4 déc., A4 — Julien ne comprenait pas l'écran : « du texte sur Apps Script, pas de bouton d'essai ») ──────────
// Paramètres → Mon adresse VRM : UN écran simple — ton adresse · « Copier » · « Faire l'essai » · l'état de l'essai
// (« Reçu ✓ » / « En attente » / « Pas reçu : quoi faire »). Pas prête : LA chose qui manque, nommée. Le parcours pas à pas
// (« Relier ma boîte » : Gmail, Outlook…) reste à un toucher dessous — rien n'est retiré. La même route, les mêmes preuves
// (`etatEssai` : « Reçu » se PROUVE par le code de l'objet rangé à l'arrivée, jamais par un clic).
const ATTENDU_MS = 5000;
export function AdresseVrmSimple({ headers, proprio = false, onParcours }) {
  const { d, lire, luA, manuel, maintenant, setMaintenant } = useAdresseVrm(headers);
  const pret = !!(d && d.pret);
  const adresse = pret ? String(d.adresse || '') : '';
  const [essai, setEssai] = useState(null);
  useEffect(() => { if (adresse) setEssai(lireEssai(adresse)); }, [adresse]);
  const e = etatEssai(d, essai, maintenant);
  // En direct pendant l'attente (page visible), comme le parcours.
  useEffect(() => {
    if (e.etat !== 'attente') return undefined;
    const t = setInterval(() => { if (document.visibilityState === 'visible') lire(); else setMaintenant(Date.now()); }, ATTENDU_MS);
    return () => clearInterval(t);
  }, [e.etat, lire, setMaintenant]);
  const code = essai && e.etat !== 'trop-long' ? essai.code : null;   // trop long ⇒ un code neuf pour le prochain essai
  const [prochain, setProchain] = useState(() => nouveauCodeEssai());
  const codeEssai = code || prochain;
  const lancer = () => {
    if (!adresse) return;
    const x = { adresse, code: codeEssai, depuis: Date.now() };
    try { localStorage.setItem(CLE_ESSAI, JSON.stringify(x)); } catch (_) { /* navigation privée : l'essai vit le temps de la page */ }
    setEssai(x); setMaintenant(Date.now()); setProchain(nouveauCodeEssai());
  };
  const etat = d === undefined ? 'lecture' : d === null ? 'pas-su' : !d.pret ? 'pas-prete' : d.actif === false ? 'off' : 'active';
  if (d === undefined) return <div className="vrm-ar-simple" data-adresse-simple="" data-etat={etat} role="status" aria-label={tr('relier.lecture')}><Attente forme="texte" n={3}/></div>;
  if (d === null) {
    return <div className="vrm-ar-simple" data-adresse-simple="" data-etat={etat}>
      <Vide icone={<Glyphe nom="mail" taille={40}/>} phrase={tr('relier.passu')} action={<Bouton onClick={() => lire(true)} chargement={manuel}>{tr('commun.reessayer')}</Bouton>}/>
    </div>;
  }
  if (!pret) {
    // LA chose qui manque : la première étape « à faire » que le serveur dit (propriétaire), sinon l'ouverture elle-même.
    // Sinon ce que la route nomme (`manque` : 'domaine' | 'cloisonnement', api/email-rattacher.js), sinon l'ouverture elle-même.
    const g = (d.proprio === true || proprio) ? gestesMiseEnService(d.miseEnService).find((x) => x.etat === 'a-faire') : null;
    const m = ['domaine', 'cloisonnement'].includes(d.manque) ? d.manque : '';
    const quoi = g ? g.titre : m ? tr('adr.simple.manque.' + m) : '';
    return <div className="vrm-ar-simple" data-adresse-simple="" data-etat={etat} data-manque={g ? g.id : m || 'ouverture'}>
      <Vide icone={<Glyphe nom="mail" taille={40}/>} phrase={tr('adr.simple.ferme')} detail={quoi ? tr('adr.simple.manque', { quoi }) : tr('adr.simple.manqueOuverture')}/>
      {g ? <p className="vrm-ar-simple-note" data-manque-detail="">{g.detail}</p> : null}
    </div>;
  }
  const ton = e.etat === 'recu' ? 'ok' : e.etat === 'trop-long' ? 'geste' : 'attente';
  const phrase = e.etat === 'recu' ? tr('adr.simple.recu', { quand: ilYa(e.at, maintenant) })
    : e.etat === 'attente' ? tr('adr.simple.attente')
    : e.etat === 'trop-long' ? tr('adr.simple.pasRecu')
    : e.etat === 'passu' ? tr('relier.essai.passu')
    : tr('adr.simple.jamais');
  return (
    <div className="vrm-ar-simple" data-adresse-simple="" data-etat={etat} data-essai-etat={e.etat}>
      <section className="vrm-ar-simple-carte">
        <p className="vrm-ar-simple-sur">{tr('adr.simple.tonAdresse')}</p>
        <p className="vrm-ar-simple-adresse" data-adresse-reception={adresse} translate="no">{adresse}</p>
        {d.actif === false ? <p className="vrm-ar-simple-note" data-adresse-off="">{tr('relier.adresse.off')}</p> : null}
        <div className="vrm-ar-simple-gestes">
          <Copier texte={adresse} libelle={tr('adr.simple.copier')} attrs={{ 'data-copier-adresse': '' }}/>
          <Bouton variante="plein" large onClick={() => { lancer(); try { window.location.href = lienEssai(adresse, codeEssai); } catch (_) { /* aucune messagerie : l'adresse se copie */ } }}
            attrs={{ 'data-faire-essai': codeEssai, 'data-lien-essai': lienEssai(adresse, codeEssai) }}>{tr(e.etat === 'attente' || e.etat === 'trop-long' ? 'adr.simple.refaire' : 'adr.simple.essai')}</Bouton>
        </div>
      </section>
      <div className="vrm-ar-simple-etat" role="status" aria-live="polite" data-essai-etat={e.etat}>
        <span className="vrm-ar-simple-ic" data-ton={ton} aria-hidden="true"><Glyphe nom={e.etat === 'recu' ? 'check' : e.etat === 'trop-long' ? 'alert' : 'clock'} taille={20}/></span>
        <span className="vrm-ar-simple-txt"><b>{phrase}</b>{e.etat === 'attente' && luA ? <span>{tr('relier.verifieA', { heure: heure(luA) })}</span> : null}</span>
        {e.etat === 'attente' || e.etat === 'passu' ? <Bouton variante="texte" chargement={manuel} onClick={() => lire(true)} attrs={{ 'data-essai-verifier': '' }}>{tr('relier.essai.verifier')}</Bouton> : null}
      </div>
      {e.etat === 'trop-long' ? <p className="vrm-ar-simple-note" data-pas-recu="">{tr('adr.simple.pasRecuQuoi')}</p> : null}
      <Bouton variante={e.etat === 'trop-long' ? 'teinte' : 'texte'} large={e.etat === 'trop-long'} onClick={onParcours} attrs={{ 'data-ouvrir-parcours': '' }}>{tr('adr.simple.parcours')}</Bouton>
      <Pourquoi attrs={{ 'data-adresse-pourquoi': '' }}>{tr('adr.simple.pourquoi')}</Pourquoi>
    </div>
  );
}

// Paramètres → Mes e-mails → Mon adresse VRM : l'écran simple ; « Relier ma boîte, pas à pas » ouvre LE parcours dans la feuille.
export function FeuilleAdresseReception({ headers, onFermer, FermeAuRetour, proprio = false, onBoite }) {
  const [etat, setEtat] = useState('lecture');
  const [parcours, setParcours] = useState(false);
  return (
    <SheetShell onClose={onFermer} FermeAuRetour={FermeAuRetour} titre={tr('relier.feuille.titre')} maxWidth={560} z={9000} className="vrm-ar-feuille" data-feuille-adresse-reception="" data-etat={etat} data-vue={parcours ? 'parcours' : 'simple'}>
      <ObservateurEtat onEtat={setEtat} cle={parcours ? 'p' : 's'}>
        {parcours
          ? <RelierMaBoite headers={headers} proprio={proprio} onBoite={onBoite ? () => { onFermer && onFermer(); onBoite(); } : undefined}/>
          : <AdresseVrmSimple headers={headers} proprio={proprio} onParcours={() => setParcours(true)}/>}
      </ObservateurEtat>
      <div className="vrm-pv-feuille-pied"><BoutonBase variante="secondaire" className="vrm-ar-termine" onClick={onFermer} data-termine="">{tr('relier.feuille.termine')}</BoutonBase></div>
    </SheetShell>
  );
}
// Recopie l'état du parcours sur la feuille (`data-etat`, lu par les bancs).
function ObservateurEtat({ onEtat, children, cle = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const n = ref.current && ref.current.querySelector('[data-parcours-adresse], [data-adresse-simple]');
    if (!n) return undefined;
    const maj = () => onEtat(n.getAttribute('data-etat') || 'lecture');
    maj();
    const o = new MutationObserver(maj); o.observe(n, { attributes: true, attributeFilter: ['data-etat'] });
    return () => o.disconnect();
  }, [onEtat, cle]);
  return <div ref={ref}>{children}</div>;
}

// L'ancienne entrée (une rangée qui ouvre la feuille), gardée pour qui l'importe.
export default function CarteAdresseReception({ headers, FermeAuRetour, proprio = false, onBoite, titre = '', detail = '' }) {
  const [ouvert, setOuvert] = useState(false);
  return (
    <>
      <GroupeIos className="vrm-ar-entree" data-adresse-reception-entree="">
        <RangeeIos icone={ARROBASE} titre={titre || tr('relier.adresse.titre')} detail={detail || tr('relier.feuille.detail')} onClick={() => setOuvert(true)} data-ouvrir-adresse-reception=""/>
      </GroupeIos>
      {ouvert ? <FeuilleAdresseReception headers={headers} FermeAuRetour={FermeAuRetour} proprio={proprio} onBoite={onBoite} onFermer={() => setOuvert(false)}/> : null}
    </>
  );
}
