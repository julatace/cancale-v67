// ── src/GuideVentesEmail.jsx — « Recevoir tes ventes Vestiaire et Leboncoin par e-mail » (eBay : connexion directe, 2 janv.) (10 déc.) ─────────────────
// Julien : « je veux déjà que tu puisses lire le mail de la vente » — encore faut-il que l'e-mail ARRIVE : mesuré le 10 déc.,
// aucun e-mail Vestiaire ni Leboncoin n'est jamais arrivé (la règle iCloud ne vise que « vinted »). Ce guide dit les gestes
// exacts (iCloud, Gmail), en mots simples, avec SON adresse VRM à copier, et l'état de chaque site, PROUVÉ par ce que le serveur
// a reçu : « Aucun e-mail Vestiaire reçu pour l'instant » → « 1er e-mail reçu le 12 déc. ✓ ».
//   · l'état : la ligne `email_sites_vus` (écrite UNE fois par site par api/email-inbound.js, d'un expéditeur exact, signé ou
//     relayé) ; un site absent ⇒ le plus ancien e-mail de ce site dans le journal de réception (projeté, une ligne) ; une
//     lecture ratée ⇒ « — » (pas su ≠ « aucun ») ;
//   · `ProposerGuideVentesEmail` : la rangée proposée dans les espaces Vestiaire / Leboncoin / eBay tant qu'AUCUN e-mail de
//     ce site n'est arrivé — une fois : touchée ou fermée, elle ne revient plus (sur cet appareil).
import React from 'react';
import { tr, localeCourante } from './i18n/index.js';
import { Feuille } from './natif/Feuille.jsx';
import { Segmente } from './natif/Segmente.jsx';
import { ListeGroupee, LigneListe } from './natif/v3.jsx';
import { LogoSite } from './natif/LogoSite.jsx';
import { useAdresseVrm, Copier } from './RelierMaBoite.jsx';
import { lireTout, sbAuth } from './App.jsx';
import './natif/ventes-lisibles.css';   // .n-vem-logo et .n-gve-* (le guide s'ouvre aussi hors de Ventes)
import { NOM_SITE, SITES_VENTE_PAR_EMAIL } from '../api/_lib/ventes-email-sites.js';

import { etatSitesEmail, MOT_REGLE, FILTRE_GMAIL, CLE_PROPOSE } from './guideVentesEmailEtat.js';
export { etatSitesEmail, MOT_REGLE, FILTRE_GMAIL, CLE_PROPOSE };
const _memo = { at: 0, vol: null, val: undefined };
const lireEtat = (garde = 60000) => {
  if (_memo.val !== undefined && Date.now() - _memo.at < garde) return Promise.resolve(_memo.val);
  if (_memo.vol) return _memo.vol;
  _memo.vol = etatSitesEmail((q) => lireTout(q, { strict: true }).catch(() => null)).then((v) => { _memo.val = v; _memo.at = Date.now(); _memo.vol = null; return v; });
  return _memo.vol;
};
export function useEtatSitesEmail() {
  const [e, setE] = React.useState(undefined);
  React.useEffect(() => { let mort = false; lireEtat().then((v) => { if (!mort) setE(v); }); return () => { mort = true; }; }, []);
  return e;
}
const jour = (t) => { try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
// Le nom du site est le titre de la rangée : la phrase ne le répète pas (une ligne à 390 px).
export const texteEtat = (site, v) => (v === undefined ? tr('gve.lecture') : v === null ? tr('gve.pasSu') : v > 0 ? tr('gve.recu', { date: jour(v) }) : tr('gve.aucunCourt'));

export function GuideVentesEmail({ onFermer, ouverte = true, onAdresseVrm = null }) {
  const etat = useEtatSitesEmail();
  const { d, lire: relireAdresse } = useAdresseVrm(sbAuth);
  const adresse = d && d.pret ? String(d.adresse || '') : '';
  const [boite, setBoite] = React.useState('icloud');
  const etapes = boite === 'icloud'
    ? [tr('gve.icloud.1'), tr('gve.icloud.2', { mot: MOT_REGLE.vestiaire }), tr('gve.icloud.3', { mot1: MOT_REGLE.leboncoin })]
    : [tr('gve.gmail.1'), tr('gve.gmail.2'), tr('gve.gmail.3')];
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('gve.titre')} detente="pleine" attrs={{ 'data-guide-ventes-email': '' }}>
      <ListeGroupee titre={tr('gve.etat')} attrs={{ 'data-gve-etat': '' }}>
        {SITES_VENTE_PAR_EMAIL.map((s) => (
          <LigneListe key={s} image={<span className="n-vem-logo"><LogoSite site={s} taille={22} nom={NOM_SITE[s]}/></span>} titre={NOM_SITE[s]}
            sous={texteEtat(s, etat === undefined ? undefined : etat[s])} valeur={etat && etat[s] > 0 ? '✓' : null}
            attrs={{ 'data-gve-site': s, 'data-gve-recu': etat === undefined ? 'lecture' : etat[s] === null ? 'pas-su' : etat[s] > 0 ? 'oui' : 'non' }}/>
        ))}
      </ListeGroupee>
      <div className="n-v4-col n-gve-bloc">
        <p className="n-v4-lab">{tr('gve.adresse')}</p>
        {/* (13 déc., constat 33) Trois états, jamais confondus (§5 « pas su ne vaut pas non ») : en lecture · PAS LUE (lecture
            ratée ⇒ « Réessayer ») · ABSENTE (⇒ le bouton qui ouvre « Mon adresse VRM » quand l'écran sait l'ouvrir). */}
        <p className="n-gve-adresse" data-gve-adresse={adresse ? '' : d === undefined ? 'lecture' : d === null ? 'pas-lue' : 'absente'}>{adresse || (d === undefined ? tr('gve.lecture') : d === null ? tr('gve.pasLue') : tr('gve.sansAdresse'))}</p>
        {adresse ? <Copier texte={adresse} libelle={tr('relier.copierAdresse')} attrs={{ 'data-gve-copier': 'adresse' }}/> : null}
        {!adresse && d === null ? <button type="button" className="sb-touche" data-gve-reessayer="" onClick={() => relireAdresse(true)}>{tr('commun.reessayer')}</button> : null}
        {!adresse && d && !d.pret && onAdresseVrm ? <button type="button" className="sb-touche" data-gve-creer="" onClick={onAdresseVrm}>{tr('gve.creerAdresse')}</button> : null}
      </div>
      <div className="n-v4-col n-gve-bloc">
        <Segmente libelle={tr('gve.boite')} valeur={boite} onChange={setBoite} options={[{ cle: 'icloud', libelle: 'iCloud' }, { cle: 'gmail', libelle: 'Gmail' }]}/>
      </div>
      <div className="n-v4-col"><p className="n-v4-lab">{tr('gve.etapes')}</p></div>
      {/* Trois lignes courtes par messagerie (10 déc. : « trop d'écriture ») — chacune en entier, jamais coupée par « … ». */}
      <ol className="n-gve-etapes" data-gve-etapes={boite}>
        {etapes.map((t, i) => <li key={boite + i} className="n-gve-etape" data-gve-etape={String(i + 1)}><span className="n-gve-n" aria-hidden="true">{i + 1}</span><span>{t}</span></li>)}
      </ol>
      {boite === 'gmail' ? <div className="n-v4-col n-gve-bloc"><Copier texte={FILTRE_GMAIL} libelle={tr('gve.copierFiltre')} attrs={{ 'data-gve-copier': 'filtre' }}/></div> : null}
      <div className="n-v4-col"><p className="n-v4-lab">{tr('gve.ensuite')}</p></div>
    </Feuille>
  );
}
export default GuideVentesEmail;

// La rangée proposée dans un espace (Vestiaire, Leboncoin, eBay) : seulement si AUCUN e-mail de ce site n'est arrivé (pas su ⇒
// rien), et une fois (touchée ou fermée ⇒ plus jamais sur cet appareil).
const lirePropose = () => { try { return JSON.parse(localStorage.getItem(CLE_PROPOSE) || '{}') || {}; } catch (_) { return {}; } };
const poserPropose = (site) => { try { localStorage.setItem(CLE_PROPOSE, JSON.stringify({ ...lirePropose(), [site]: Date.now() })); } catch (_) {} };
export function ProposerGuideVentesEmail({ site }) {
  const etat = useEtatSitesEmail();
  const [vu, setVu] = React.useState(() => !!lirePropose()[site]);
  const [ouverte, setOuverte] = React.useState(false);
  if (!SITES_VENTE_PAR_EMAIL.includes(site)) return null;
  const montrer = !vu && etat && etat[site] === 0;
  return (
    <>
      {montrer ? (
        <div className="n-gve-propose" data-gve-propose={site}>
          <ListeGroupee>
            <LigneListe image={<span className="n-vem-logo"><LogoSite site={site} taille={22} nom={NOM_SITE[site]}/></span>} titre={tr('gve.propose', { site: NOM_SITE[site] })}
              sous={tr('gve.aucunCourt')} fin="chevron" onClick={() => { poserPropose(site); setVu(true); setOuverte(true); }} attrs={{ 'data-gve-ouvrir': site }}/>
          </ListeGroupee>
          <button type="button" className="sb-lien n-gve-plus-tard" onClick={() => { poserPropose(site); setVu(true); }} data-gve-fermer={site}>{tr('gve.plusTard')}</button>
        </div>
      ) : null}
      {ouverte ? <GuideVentesEmail ouverte onFermer={() => setOuverte(false)}/> : null}
    </>
  );
}
