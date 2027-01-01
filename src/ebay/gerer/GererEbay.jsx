// ════════════════════════════════════════════════════════════════════════════
//  eBAY → GÉRER (23 déc. 2026, lot ebay-gestion — Julien : « lance tout », pour N'IMPORTE QUEL ARTICLE)
// ════════════════════════════════════════════════════════════════════════════
// Un écran, cinq groupes (gabarit « Ma journée » : un titre de groupe, des rangées, une phrase ≤ 8 mots, « Pourquoi ? ») :
//   Prix et offres · Ventes et envois · Messages · Compte et boutique · Analyses (Tout VRM).
// Rien n'est calculé ici : la route `gerer*` (api/_lib/ebay-gerer.js) lit chez eBay et applique les règles de
// src/ebay/gerer/regles.js. Chaque écriture est SON toucher, confirmé (`confirme: true`, journalisé par la route).
// Trois états partout : undefined = en cours · null = pas su · valeur. Aucune donnée d'acheteur affichée (pseudo compris).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante, nombre } from '../../i18n/index.js';   // (29 déc., revue) `nombre` : la virgule décimale de SA langue
import { appelerEbay } from '../../ebayRequetes.js';
import { publierEbayIci } from '../espace.js';   // (29 déc., coutures) « Publier » reste dans l'onglet eBay
import { Groupe, Rangee, Feuille, Pourquoi, Actions, Glyphe, Segmente } from '../../natif/index.js';
import { EcranCalculsFerme } from '../../abonnement/ChiffreFerme.jsx';
import { erreurEbayClaire } from '../erreursClaires.js';
import { cfgFiche, ecouterCfg, oublierCfg, lireCfgPartagee, poserCfg, VIDE, migrerAncienne } from '../../facturePro/fiche.js';
import { annulable, listePro, MOTIFS_RETOUR, PAYS_MAX, avisARepondre, IMPAYES_DELAIS, RAYON_MAX, paysNommes } from './regles.js';
import { LONGUEUR_EVALUATION } from '../../../api/_lib/ebay-crm-regle.js';
import FeuilleSaisie from './FeuilleSaisie.jsx';   // (23 déc., finitions-ebay) les saisies en feuille VRM, plus de window.prompt
import { filtrerAnnoncesGerer, PAS_GERER } from '../justesse.js';   // (24 déc., ebay-p0) le vrai nombre, une recherche, la suite
import { symboleDevise } from '../justesse.js';   // (29 déc., revue) la devise du compte
import './gerer.css';

// Les gestes de cet écran dont le journal dit le nom (les autres : leur nom d'action, tel quel).
const ACTIONS_LIBELLEES = new Set(['gererdegressif', 'gererdegressifarreter', 'gererrefusmini', 'gereroffres', 'gereroffrequestion', 'gerersuivis', 'gererpolitiqueport', 'gererrepondrepublic', 'gererrayon', 'gererremettre', 'gererrepondreavis']);
// ⚠️ (29 déc., revue) Le journal lit TOUTES les actions eBay de la route : les gestes commerciaux et les passages automatiques ont
// aussi leur nom (`ebg.action.<action>`), et une action inconnue dit « Geste eBay » — jamais le nom interne brut (« repondreoffre »).
const ACTIONS_COMMERCIALES = new Set(['expedier', 'repondreoffre', 'messageacheteur', 'repondre', 'deciderretour', 'rembourserretour', 'rembourserpartiel', 'decannulation', 'annulercommande', 'evaluer', 'impayesregler', 'gererencherefixe', 'modifierannonce', 'terminerannonce', 'agentpublie', 'corrigeraspects', 'lierproduit', 'ajouterphotos', 'photosannonce', 'auto-retour', 'auto-annulation', 'auto-enchereFixe']);
export const nomActionJournal = (a) => tr(ACTIONS_LIBELLEES.has(a) || ACTIONS_COMMERCIALES.has(a) ? 'ebg.action.' + a : 'ebg.action.autre');
// L'état d'une ligne du journal : `refuse` (écrit par la route, api/_lib/ebay-agent.js) = Refusé ; `fait` (le passage auto) = Fait.
export const etatJournal = (e) => ({ reussi: 'reussi', fait: 'reussi', echec: 'echec', refuse: 'echec', en_cours: 'en_cours', incertain: 'incertain' })[e] || 'autre';
const avecCompte = (p, compte) => ({ ...p, ...(compte && compte !== 'principal' ? { compte } : {}) });
const TIRET = '—';
export function montant(c, devise = 'EUR') {
  if (!Number.isInteger(c)) return TIRET;
  try { return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: devise || 'EUR' }).format(c / 100); } catch (_) { return (c / 100).toFixed(2); }
}
const centimesDe = (s) => { const m = /^\s*(\d{1,6})(?:[.,](\d{1,2}))?\s*$/.exec(String(s == null ? '' : s)); return m ? Number(m[1]) * 100 + Number((m[2] || '0').padEnd(2, '0')) : null; };

// Un appel de lecture ou d'écriture ; l'erreur rendue garde la phrase d'eBay et le geste en clair (point 45).
function useEbay(compte, headers) {
  return React.useCallback(async (action, corps, ecrire = false) => {
    try { return await appelerEbay(action, avecCompte(corps || {}, compte), headers, { write: ecrire }); }
    catch (e) { return { ok: false, error: (e && e.message) || tr('ebg.pasSu'), reason: e && e.reason }; }
  }, [compte, headers]);
}
// ⚠️ (29 déc., revue) Une lecture ratée dit le geste : « Réessayer » relit l'écran (le `relire` de Gérer, posé par le contexte).
const RelireGerer = React.createContext(null);
function Lecture({ etat, children }) {
  const relire = React.useContext(RelireGerer);
  if (etat === undefined) return <Rangee titre={tr('ebg.lecture')} indisponible attrs={{ 'data-ebg-etat': 'attente' }}/>;
  if (etat === null || (etat && etat.ok === false)) return <Rangee titre={(etat && etat.error) || tr('ebg.pasSu')} attrs={{ 'data-ebg-etat': 'pas-su' }}
    actions={relire ? [{ cle: 'reessayer', libelle: tr('ebrv.reessayer'), onClick: relire }] : null}/>;
  return children(etat);
}

// ── La feuille d'UNE annonce : offres, refus au prix mini, prix dégressif, historique, copie, courbe ──────────────────────
function FeuilleAnnonce({ a, compte, appel, confirm, calculs, onFermer, onFait }) {
  const [hist, setHist] = React.useState(undefined);
  const [courbe, setCourbe] = React.useState(undefined);
  const [msg, setMsg] = React.useState('');
  const [p2, setP2] = React.useState('5'); const [p3, setP3] = React.useState('10');
  React.useEffect(() => { let m = true; appel('gereroffreshist', { itemId: a.itemId }).then((r) => { if (m) setHist(r && r.ok ? r.historique : r); }); return () => { m = false; }; }, [a.itemId, appel]);
  React.useEffect(() => { if (!calculs) return undefined; let m = true; appel('gerercourbe', { itemId: a.itemId }).then((r) => { if (m) setCourbe(r && r.ok ? r.courbe : r); }); return () => { m = false; }; }, [a.itemId, appel, calculs]);
  const geste = async (action, corps, conf) => {
    if (conf && !(await confirm(conf))) return;
    setMsg(tr('ebg.envoi'));
    const r = await appel(action, { ...corps, confirme: true }, true);
    // (29 déc., revue eBay) la même règle que Publier (src/ebay/parametres.js) : un avertissement d'eBay ne donne jamais le geste d'un refus.
    const bloquante = r && !r.ok && Array.isArray(r.erreurs) ? r.erreurs.find((e) => e && String(e.severite || 'Error') !== 'Warning') : null;
    const claire = bloquante ? erreurEbayClaire(bloquante) : null;
    setMsg(r && r.ok ? (r.deja ? tr('ebg.deja') : tr('ebg.fait')) : `${(r && r.error) || tr('ebg.pasSu')}${claire ? ' · ' + tr('eec.' + claire.cle + '.geste') : ''}`);
    if (r && r.ok) onFait();
  };
  const fixe = /^(FixedPriceItem|StoresFixedPrice)$/.test(a.type);
  return (
    <Feuille ouverte onFermer={onFermer} titre={a.titre || a.itemId} attrs={{ 'data-ebg-feuille': a.itemId }}>
      <div className="ebg-feuille">
        <Groupe titre={tr('ebg.g.prix')}>
          <Rangee titre={tr('ebg.prixActuel')} valeur={montant(a.prixC, a.devise)}/>
          {fixe ? <>
            <Rangee titre={tr('ebg.offres.on')} sousTitre={tr('ebg.offres.on.d')} valeur={a.offresActives === true ? tr('ebg.actuel') : ''} onClick={() => geste('gereroffres', { itemId: a.itemId, actives: true })} fin="chevron" attrs={{ 'data-ebg-geste': 'offres-on' }}/>
            <Rangee titre={tr('ebg.offres.off')} sousTitre={tr('ebg.offres.off.d')} valeur={a.offresActives === false ? tr('ebg.actuel') : ''} onClick={() => geste('gereroffres', { itemId: a.itemId, actives: false }, { title: tr('ebg.offres.off'), desc: tr('ebg.offres.off.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') })} fin="chevron" attrs={{ 'data-ebg-geste': 'offres-off' }}/>
            <Rangee titre={tr('ebg.refusMini')} sousTitre={tr('ebg.refusMini.d')} valeur={a.refuseC != null && a.offresActives !== false ? tr('ebg.actuel') : ''} onClick={() => geste('gererrefusmini', { itemId: a.itemId }, { title: tr('ebg.refusMini'), desc: tr('ebg.refusMini.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') })} fin="chevron" attrs={{ 'data-ebg-geste': 'refus-mini' }}/>
          </> : <Rangee titre={tr('ebg.pasFixe')}/>}
          <Pourquoi>{tr('ebg.prix.pourquoi')}</Pourquoi>
        </Groupe>
        {fixe && (a.quantite || 0) >= 2 ? (
          <Groupe titre={tr('ebg.g.degressif')}>
            <div className="ebg-ligne-champs">
              <label className="ebg-champ ebg-champ-court">{tr('ebg.deg.2')}<input inputMode="numeric" value={p2} onChange={(e) => setP2(e.target.value)} data-ebg-palier="2"/>%</label>
              <label className="ebg-champ ebg-champ-court">{tr('ebg.deg.3')}<input inputMode="numeric" value={p3} onChange={(e) => setP3(e.target.value)} data-ebg-palier="3"/>%</label>
            </div>
            <Actions elements={[{ cle: 'degressif', icone: <Glyphe nom='pencil'/>, libelle: tr('ebg.deg.poser'), onClick: () => geste('gererdegressif', { itemId: a.itemId, prixVuC: a.prixC, paliers: [{ min: 2, pourcent: Number(p2) }, { min: 3, pourcent: Number(p3) }] }, { title: tr('ebg.g.degressif'), desc: tr('ebg.deg.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') }) }]}/>
            <Pourquoi>{tr('ebg.deg.pourquoi')}</Pourquoi>
          </Groupe>
        ) : null}
        <Groupe titre={tr('ebg.g.hist')}>
          <Lecture etat={hist}>{(h) => h.total === 0 ? <Rangee titre={tr('ebg.hist.vide')}/> : <>
            <Rangee titre={[tr('ebg.hist.offres', { n: h.total }), tr('ebg.hist.acceptees', { n: h.acceptees }), tr('ebg.hist.refusees', { n: h.refusees })].join(' · ')} valeur={h.meilleureC != null ? montant(h.meilleureC) : TIRET} attrs={{ 'data-ebg-hist': h.total }}/>
            {h.offres.slice(0, 8).map((o) => <Rangee key={o.id} titre={montant(o.prixC, o.devise || 'EUR')} valeur={tr('ebg.etat.' + o.etat)} attrs={{ 'data-ebg-offre': o.etat }}/>)}
          </>}</Lecture>
        </Groupe>
        <Groupe titre={tr('ebg.g.copie')}>
          <Rangee titre={tr('ebg.copier')} sousTitre={tr('ebg.copier.d')} onClick={() => geste('gerercopier', { itemId: a.itemId })} fin="chevron" attrs={{ 'data-ebg-geste': 'copier' }}/>
        </Groupe>
        {calculs ? (
          <Groupe titre={tr('ebg.g.courbe')}>
            <Lecture etat={courbe}>{(c) => <div className="ebg-courbe" data-ebg-courbe={c.jours.length}>
              <div className="ebg-chiffres">
                <span><b>{c.vues.n}{c.vues.partiel ? '+' : ''}</b>{tr('ebg.vues')}</span>
                <span><b>{c.affichages.n}{c.affichages.partiel ? '+' : ''}</b>{tr('ebg.affichages')}</span>
                <span><b>{c.ventes.n}{c.ventes.partiel ? '+' : ''}</b>{tr('ebg.ventesN')}</span>
              </div>
              <svg viewBox="0 0 300 60" className="ebg-svg" role="img" aria-label={tr('ebg.g.courbe')}>
                {(() => { const L = c.jours.map((j) => j.vues || 0); const max = Math.max(1, ...L); return <polyline fill="none" stroke="currentColor" strokeWidth="2" points={L.map((v, i) => `${(i / Math.max(1, L.length - 1)) * 300},${58 - (v / max) * 54}`).join(' ')}/>; })()}
              </svg>
            </div>}</Lecture>
          </Groupe>
        ) : null}
        {msg ? <p className="ebg-msg" role="status" data-ebg-msg="">{msg}</p> : null}
      </div>
    </Feuille>
  );
}

// ── La feuille des réglages : suivi auto, enchères, retour auto (éteint par défaut) ─────────────────────────────────────
// (24 déc., audit) l'état RÉEL des automatismes sur la rangée (« 2 allumés », « Tous éteints ») — plus un tiret sans raison.
function compteAllumes(g) {
  const x = g || {};
  return [x.suivi === true, x.encheres === true, !!(x.retour && x.retour.actif === true), !!(x.annulation && x.annulation.actif === true), !!(x.enchereFixe && x.enchereFixe.actif === true)].filter(Boolean).length;
}
function nbAllumes(g) { const n = compteAllumes(g); return n ? tr('ebg.auto.allumes', { n }) : tr('ebg.auto.eteints'); }
function FeuilleReglages({ reglages, appel, confirm, onFermer, onFait, devise = 'EUR' }) {
  const sym = symboleDevise(devise, localeCourante()) || devise;   // (29 déc., revue) la devise du compte, jamais le symbole euro en dur
  const [r, setR] = React.useState({ annulation: { actif: false }, enchereFixe: { actif: false, prix: 'reserve' }, ...reglages });
  const [max, setMax] = React.useState(reglages.retour.montantMaxC != null ? String(reglages.retour.montantMaxC / 100) : '');
  const [msg, setMsg] = React.useState('');
  const poser = (x) => setR((v) => ({ ...v, ...x }));
  const motif = (m) => setR((v) => ({ ...v, retour: { ...v.retour, motifs: v.retour.motifs.includes(m) ? v.retour.motifs.filter((y) => y !== m) : [...v.retour.motifs, m] } }));
  const enregistrer = async () => {
    const corps = { ...r, retour: { ...r.retour, montantMaxC: centimesDe(max) } };
    // (24 déc., ebay-lancement) Allumer ce qui agit chez eBay sans lui : SA confirmation d'abord (le serveur l'exige aussi).
    const allume = ['annulation', 'enchereFixe'].filter((k) => corps[k] && corps[k].actif && !(reglages[k] && reglages[k].actif));
    if (allume.length && typeof confirm === 'function' && !(await confirm({ title: tr('ebl.conf.titre'), desc: allume.map((k) => tr('ebl.conf.' + k)).join(' '), ok: tr('ebl.conf.ok'), cancel: tr('ebg.non') }))) return;
    const x = await appel('gererregler', { reglages: corps, ...(allume.length ? { confirme: true } : {}) }, true);
    setMsg(x && x.ok ? tr('ebg.fait') : (x && x.error) || tr('ebg.pasSu'));
    if (x && x.ok) onFait(x.reglages);
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ebg.reglages')} attrs={{ 'data-ebg-feuille': 'reglages' }}>
      <div className="ebg-feuille">
        <Groupe titre={tr('ebg.g.auto')}>
          <Rangee titre={tr('ebg.r.suivi')} interrupteur={{ actif: r.suivi, onChange: (v) => poser({ suivi: v }), libelle: tr('ebg.r.suivi'), attrs: { 'data-ebg-reglage': 'suivi' } }}/>
          <Rangee titre={tr('ebg.r.encheres')} interrupteur={{ actif: r.encheres, onChange: (v) => poser({ encheres: v }), libelle: tr('ebg.r.encheres'), attrs: { 'data-ebg-reglage': 'encheres' } }}/>
          <Rangee titre={tr('ebg.r.retour')} interrupteur={{ actif: r.retour.actif, onChange: (v) => setR((x) => ({ ...x, retour: { ...x.retour, actif: v } })), libelle: tr('ebg.r.retour'), attrs: { 'data-ebg-reglage': 'retour' } }}/>
          <Pourquoi>{tr('ebg.r.pourquoi')}</Pourquoi>
        </Groupe>
        {r.retour.actif ? (
          <Groupe titre={tr('ebg.g.retour')}>
            {MOTIFS_RETOUR.map((m) => <Rangee key={m} titre={tr('ebg.motif.' + m)} interrupteur={{ actif: r.retour.motifs.includes(m), onChange: () => motif(m), libelle: tr('ebg.motif.' + m), attrs: { 'data-ebg-motif': m } }}/>)}
            <label className="ebg-champ ebg-champ-large">{tr('ebg.r.max')}<input inputMode="decimal" value={max} onChange={(e) => setMax(e.target.value)} data-ebg-max=""/>{sym}</label>
          </Groupe>
        ) : null}
        {/* (24 déc., ebay-lancement) Après la vente, seul — éteints par défaut, chacun SON interrupteur et SON « Pourquoi ? ». */}
        <Groupe titre={tr('ebl.g.apres')}>
          <Rangee titre={tr('ebl.annulation')} sousTitre={tr('ebl.annulation.sous')} interrupteur={{ actif: r.annulation.actif, onChange: (v) => poser({ annulation: { actif: v } }), libelle: tr('ebl.annulation'), attrs: { 'data-ebg-reglage': 'annulation' } }}/>
          <Rangee titre={tr('ebl.enchere')} sousTitre={tr('ebl.enchere.sous')} interrupteur={{ actif: r.enchereFixe.actif, onChange: (v) => poser({ enchereFixe: { ...r.enchereFixe, actif: v } }), libelle: tr('ebl.enchere'), attrs: { 'data-ebg-reglage': 'enchereFixe' } }}/>
          {r.enchereFixe.actif ? (
            <div className="ebg-champ ebg-champ-large" data-ebg-enchere-prix={r.enchereFixe.prix}>
              <Segmente libelle={tr('ebl.enchere.prix')} valeur={r.enchereFixe.prix} onChange={(v) => poser({ enchereFixe: { ...r.enchereFixe, prix: v } })}
                options={[{ cle: 'reserve', libelle: tr('ebl.enchere.reserve') }, { cle: 'depart', libelle: tr('ebl.enchere.depart') }]}/>
            </div>
          ) : null}
          <Pourquoi>{tr('ebl.pourquoi')}</Pourquoi>
        </Groupe>
        <ImpayesEbay appel={appel} confirm={confirm}/>
        {/* (24 déc., audit) « Enregistrer » COLLÉ en bas de la feuille ; DERNIER élément de la feuille (rien ne passe dessous) ; il couvre les réglages, les impayés ont leur propre bouton (pied du groupe). */}
        <div className="ebg-barre-enreg" data-ebg-barre-enreg="">
          <Actions elements={[{ cle: 'enregistrer', icone: <Glyphe nom='check'/>, libelle: tr('ebg.enregistrer'), plein: true, onClick: enregistrer }]}/>
          {msg ? <p className="ebg-msg" role="status">{msg}</p> : null}
        </div>
      </div>
    </Feuille>
  );
}

// ── (24 déc., ebay-lancement) LES IMPAYÉS : le réglage d'eBay lui-même (lu chez eBay ; changé sur SON toucher, relu) ────────
function ImpayesEbay({ appel, confirm }) {
  const [lu, setLu] = React.useState(undefined);          // undefined en cours · null pas su · { actif, delai, remettre }
  const [v, setV] = React.useState(null);
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { let m = true; appel('impayeslire', {}).then((x) => { if (!m) return; const i = x && x.ok ? x.impayes || null : null; setLu(i); if (i) setV({ actif: i.actif === true, delai: IMPAYES_DELAIS.includes(i.delai) ? i.delai : 7, remettre: i.remettre === true }); }); return () => { m = false; }; }, [appel]);
  const change = !!(lu && v && (v.actif !== (lu.actif === true) || (v.actif && (v.delai !== lu.delai || v.remettre !== (lu.remettre === true)))));
  const appliquer = async () => {
    if (typeof confirm === 'function' && !(await confirm({ title: tr('ebl.imp.titre'), desc: tr('ebl.imp.conf'), ok: tr('ebl.imp.appliquer'), cancel: tr('ebg.non') }))) return;
    const x = await appel('impayesregler', { impayes: v, confirme: true }, true);
    setMsg(x && x.ok ? tr('ebg.fait') : (x && x.error) || tr('ebg.pasSu'));
    if (x && x.impayes) setLu(x.impayes);
  };
  return (
    <Groupe titre={tr('ebl.imp.titre')} pied={tr('ebl.imp.apart')} attrs={{ 'data-ebg-impayes': lu === undefined ? 'attente' : lu === null ? 'pas-su' : 'lu' }}>
      {lu === undefined ? <Rangee titre={tr('ebg.lecture')} indisponible/> : lu === null ? <Rangee titre={tr('ebl.imp.passu')} attrs={{ 'data-ebg-etat': 'pas-su' }}/> : (<>
        <Rangee titre={tr('ebl.imp.auto')} interrupteur={{ actif: v.actif, onChange: (x) => setV((y) => ({ ...y, actif: x })), libelle: tr('ebl.imp.auto'), attrs: { 'data-ebg-reglage': 'impayes' } }}/>
        {v.actif ? (<>
          <div className="ebg-champ ebg-champ-large"><Segmente libelle={tr('ebl.imp.delai')} valeur={String(v.delai)} onChange={(d) => setV((y) => ({ ...y, delai: Number(d) }))} options={IMPAYES_DELAIS.map((d) => ({ cle: String(d), libelle: tr('ebl.imp.jours', { n: d }) }))}/></div>
          <Rangee titre={tr('ebl.imp.remettre')} interrupteur={{ actif: v.remettre, onChange: (x) => setV((y) => ({ ...y, remettre: x })), libelle: tr('ebl.imp.remettre'), attrs: { 'data-ebg-reglage': 'impayesRemettre' } }}/>
        </>) : null}
        {change ? <Actions elements={[{ cle: 'impayes', icone: <Glyphe nom='check'/>, libelle: tr('ebl.imp.appliquer'), onClick: appliquer }]}/> : null}
      </>)}
      <Pourquoi>{tr('ebl.imp.pourquoi')}</Pourquoi>
      {msg ? <p className="ebg-msg" role="status">{msg}</p> : null}
    </Groupe>
  );
}

// ── La feuille « port par pays » (24) : un tarif national + 5 pays au plus, jamais 0 (l'acheteur paie le port, §2.8) ────
function FeuillePort({ appel, confirm, onFermer, devise = 'EUR' }) {
  const sym = symboleDevise(devise, localeCourante()) || devise;   // (29 déc., revue) la devise du compte, jamais le symbole euro en dur
  const [services, setServices] = React.useState(undefined);
  const [nom, setNom] = React.useState('VRM');
  const [nat, setNat] = React.useState({ service: '', prix: '' });
  const [pays, setPays] = React.useState([]);
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { let m = true; appel('gererpolitiques', { services: true }).then((r) => { if (m) setServices(r && r.ok ? r.services || null : null); }); return () => { m = false; }; }, [appel]);
  const nationaux = (services || []).filter((s) => !s.international), inter = (services || []).filter((s) => s.international);
  const creer = async () => {
    const corps = { nom, national: { service: nat.service, prix: centimesDe(nat.prix) }, pays: pays.map((p) => ({ code: p.code.toUpperCase(), service: p.service, prix: centimesDe(p.prix) })) };
    if (!(await confirm({ title: tr('ebg.port'), desc: tr('ebg.port.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') }))) return;
    const r = await appel('gererpolitiqueport', { ...corps, confirme: true }, true);
    setMsg(r && r.ok ? tr('ebg.fait') : (r && r.error) || tr('ebg.pasSu'));
  };
  const choix = (l, v, f) => <select value={v} onChange={(e) => f(e.target.value)} className="ebg-select"><option value="">{tr('ebg.service')}</option>{l.map((s) => <option key={s.code} value={s.code}>{s.nom || s.code}</option>)}</select>;
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ebg.port')} attrs={{ 'data-ebg-feuille': 'port' }}>
      <div className="ebg-feuille">
        <Lecture etat={services === undefined ? undefined : services === null ? null : { ok: true }}>{() => <>
          <Groupe titre={tr('ebg.port.national')}>
            <label className="ebg-champ ebg-champ-large">{tr('ebg.port.nom')}<input value={nom} onChange={(e) => setNom(e.target.value)} maxLength={64}/></label>
            <div className="ebg-ligne-champs">{choix(nationaux, nat.service, (v) => setNat({ ...nat, service: v }))}<label className="ebg-champ"><input inputMode="decimal" value={nat.prix} onChange={(e) => setNat({ ...nat, prix: e.target.value })} placeholder="0,00" data-ebg-port="national"/>{sym}</label></div>
          </Groupe>
          <Groupe titre={tr('ebg.port.pays')}>
            {pays.map((p, i) => <div key={p.id} className="ebg-ligne-champs">
              <label className="ebg-champ"><select className="ebg-select" value={p.code} onChange={(e) => setPays(pays.map((x, j) => (j === i ? { ...x, code: e.target.value } : x)))} aria-label={tr('ebf2.port.pays')} data-ebg-pays-choix=""><option value="">{tr('ebf2.port.pays')}</option>{paysNommes(localeCourante()).filter((c) => c.code === p.code || !pays.some((x) => x.code === c.code)).map((c) => <option key={c.code} value={c.code}>{c.nom}</option>)}</select></label>
              {choix(inter, p.service, (v) => setPays(pays.map((x, j) => (j === i ? { ...x, service: v } : x))))}
              <label className="ebg-champ"><input inputMode="decimal" value={p.prix} onChange={(e) => setPays(pays.map((x, j) => (j === i ? { ...x, prix: e.target.value } : x)))} placeholder="0,00"/>{sym}</label>
            </div>)}
            {pays.length < PAYS_MAX ? <Rangee titre={tr('ebg.port.ajouter')} onClick={() => setPays([...pays, { id: 'pays-' + Date.now() + '-' + pays.length, code: '', service: '', prix: '' }])} fin="chevron" attrs={{ 'data-ebg-geste': 'pays-ajouter' }}/> : null}
            <Pourquoi>{tr('ebg.port.pourquoi')}</Pourquoi>
          </Groupe>
          <Actions elements={[{ cle: 'port', icone: <Glyphe nom='plus'/>, libelle: tr('ebg.port.creer'), plein: true, onClick: creer }]}/>
        </>}</Lecture>
        {msg ? <p className="ebg-msg" role="status">{msg}</p> : null}
      </div>
    </Feuille>
  );
}

// La fiche « Ma facture » (src/facturePro/fiche.js, la MÊME lecture partagée que Factures) : undefined · null · objet.
function useFiche(deps) {
  const [cfg, setCfg] = React.useState(cfgFiche());
  React.useEffect(() => {
    ecouterCfg(setCfg);
    if (deps && (cfgFiche() === undefined || cfgFiche() === null)) lireCfgPartagee(deps).then((d) => poserCfg(d === null || d === undefined ? null : { ...VIDE, ...migrerAncienne(d) })).catch(() => poserCfg(null));
    return () => { oublierCfg(setCfg); };
  }, [deps]);
  return deps ? cfg : null;
}

// ── L'ÉCRAN ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
// `depsFacture` : de quoi lire la fiche « Ma facture » (DEPS_FACTURE de l'app).
export default function GererEbay({ compte = 'principal', headers, confirm, calculs = false, depsFacture = null, domaine = 'www.ebay.fr', devise = 'EUR' }) {
  const appel = useEbay(compte, headers);
  const facture = useFiche(depsFacture);
  const [annonces, setAnnonces] = React.useState(undefined);
  const [reglages, setReglages] = React.useState(undefined);
  const [politiques, setPolitiques] = React.useState(undefined);
  const [boutique, setBoutique] = React.useState(undefined);
  const [journal, setJournal] = React.useState(undefined);
  const [copies, setCopies] = React.useState(undefined);
  const [avis, setAvis] = React.useState(undefined);
  const [identite, setIdentite] = React.useState(undefined);
  const [temps, setTemps] = React.useState(undefined);
  const [ouverte, setOuverte] = React.useState(null);
  const [q, setQ] = React.useState('');            // (24 déc., ebay-p0) recherche par N° ou par titre
  const [montrees, setMontrees] = React.useState(PAS_GERER);
  const [feuille, setFeuille] = React.useState('');
  const [saisie, setSaisie] = React.useState(null);   // { sorte: 'avis', a } · { sorte: 'rayon', quoi, r }
  const [msg, setMsg] = React.useState('');
  const [tour, setTour] = React.useState(0);
  const relire = () => setTour((t) => t + 1);

  React.useEffect(() => {
    let m = true;
    const lire = (action, set, f = (r) => r) => appel(action, {}).then((r) => { if (m) set(r && r.ok ? f(r) : r || null); });
    lire('gererannonces', setAnnonces); lire('gererreglages', setReglages, (r) => r.reglages);
    lire('gererpolitiques', setPolitiques, (r) => r.politiques); lire('gererboutique', setBoutique, (r) => ({ boutique: r.boutique }));
    lire('gererjournal', setJournal, (r) => r.journal); lire('gerercopies', setCopies, (r) => r.copies);
    lire('gereravis', setAvis, (r) => r.avis); lire('gererpro', setIdentite, (r) => r.identite);
    if (calculs) lire('gerertempsreponse', setTemps);
    return () => { m = false; };
  }, [appel, calculs, tour]);

  const geste = async (action, corps, conf) => {
    if (conf && !(await confirm(conf))) return;
    setMsg(tr('ebg.envoi'));
    const r = await appel(action, { ...corps, confirme: true }, true);
    setMsg(r && r.ok ? (r.deja ? tr('ebg.deja') : action === 'gerersuivis' ? tr('ebg.suivis.n', { n: (r.envoyes || []).length }) : tr('ebg.fait')) : (r && r.error) || tr('ebg.pasSu'));
    if (r && r.ok) relire();
  };
  // (23 déc., finitions-ebay) Répondre à un avis, nommer un rayon : une feuille VRM (FeuilleSaisie), puis SA confirmation.
  const repondreAvis = (a) => setSaisie({ sorte: 'avis', a });
  const rayon = (quoi, r) => setSaisie({ sorte: 'rayon', quoi, r: r || null });
  const saisieValidee = (texte) => {
    const s = saisie; setSaisie(null);
    if (!s) return;
    if (s.sorte === 'avis') geste('gererrepondreavis', { feedbackId: s.a.id, texte }, { title: tr('ebg.avis.repondre'), desc: tr('ebg.avis.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') });
    else geste('gererrayon', { quoi: s.quoi, rayonId: s.r ? s.r.id : null, nom: texte });
  };
  const pro = listePro({ facture: facture ? { siret: facture.siret, forme: facture.forme, regimeTva: facture.tva_regime, tva: facture.tva, email: facture.email } : facture, identite });
  const toutes = annonces && annonces.ok ? annonces.annonces : [];
  // (24 déc., ebay-p0) La liste FILTRÉE (N° par le SKU `VRM-{n°}`, ou mots du titre) puis montrée par pas de 50, « Voir la suite » ;
  // le nombre dit est celui de la liste lue (avant : 50 montrées sous « les 200 premières »).
  const trouvees = filtrerAnnoncesGerer(toutes, q);
  const liste = trouvees.slice(0, montrees);
  const encheres = annonces && annonces.ok ? annonces.encheresFin : [];
  const finEnchere = new Map((encheres || []).map((x) => [x.itemId, x]));
  const aRepondre = Array.isArray(avis) ? avisARepondre(avis) : null;

  return (
    <RelireGerer.Provider value={relire}>
    <div className="ebg" data-ebg-ecran="" data-ebg-compte={compte}>
      <Groupe titre={tr('ebg.g.annonces')} attrs={{ 'data-ebg-groupe': 'prix' }}>
        {toutes.length > PAS_GERER || q ? (
          <div className="ebg-recherche" data-ebg-recherche={q ? String(trouvees.length) : ''}>
            <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setMontrees(PAS_GERER); }} placeholder={tr('ebp0.gerer.chercher')} aria-label={tr('ebp0.gerer.chercher')} enterKeyHint="search" autoComplete="off"/>
          </div>
        ) : null}
        {annonces && annonces.ok ? <p className="ebg-note" data-ebg-compte-annonces={liste.length + '/' + trouvees.length}>{tr('ebp0.gerer.compte', { vues: liste.length, n: trouvees.length })}</p> : null}
        <Lecture etat={annonces}>{() => liste.length ? liste.map((a) => (
          // (24 déc., audit) l'enchère qui finit est dite SUR sa rangée (« Fin dans 30 min · 3 enchères »), une seule fois, ici :
          // ce n'est ni une vente ni un envoi.
          <Rangee key={a.itemId} titre={a.titre || a.itemId} sousTitre={[finEnchere.has(a.itemId) ? tr('ebg.enchereFin', { n: finEnchere.get(a.itemId).minutes }) : '', a.encheres != null ? tr('ebg.encheresN', { n: a.encheres }) : (a.quantite != null ? tr('ebg.quantite', { n: a.quantite }) : '')].filter(Boolean).join(' · ')}
            valeur={montant(a.prixC, a.devise)} fin="chevron" onClick={() => setOuverte(a)} attrs={{ 'data-ebg-annonce': a.itemId, 'data-ebg-enchere': finEnchere.has(a.itemId) ? a.itemId : undefined }}/>
        )) : <><Rangee titre={tr(q ? 'ebp0.gerer.rien' : 'ebg.annonces.vide')}/>{q ? null : <Rangee titre={tr('ebf2.publier')} fin="chevron" onClick={() => { publierEbayIci(); }} attrs={{ 'data-ebg-vide-publier': '' }}/>}</>}</Lecture>
        {trouvees.length > liste.length ? <Rangee titre={tr('ebp0.gerer.suite', { n: Math.min(PAS_GERER, trouvees.length - liste.length) })} fin="chevron" onClick={() => setMontrees((m) => m + PAS_GERER)} attrs={{ 'data-ebg-suite': String(trouvees.length - liste.length) }}/> : null}
        {(encheres || []).filter((x) => !liste.some((a) => a.itemId === x.itemId)).map((x) => <Rangee key={x.itemId} titre={x.titre} sousTitre={[tr('ebg.enchereFin', { n: x.minutes }), x.encheres != null ? tr('ebg.encheresN', { n: x.encheres }) : ''].filter(Boolean).join(' · ')} attrs={{ 'data-ebg-enchere': x.itemId }}/>)}
        {annonces && annonces.ok && !annonces.complet ? <p className="ebg-note">{tr('ebg.annonces.partiel')}</p> : null}
        <Pourquoi>{tr('ebg.annonces.pourquoi')}</Pourquoi>
      </Groupe>

      <Groupe titre={tr('ebg.g.ventes')} attrs={{ 'data-ebg-groupe': 'ventes' }}>
        <Rangee titre={tr('ebg.suivis')} sousTitre={tr('ebg.suivis.d')} fin="chevron" onClick={() => geste('gerersuivis', {}, { title: tr('ebg.suivis'), desc: tr('ebg.suivis.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') })} attrs={{ 'data-ebg-geste': 'suivis' }}/>
        <Rangee titre={tr('ebg.reglages')} valeur={reglages && !reglages.error ? nbAllumes(reglages) : TIRET} fin="chevron" onClick={() => reglages && !reglages.error && setFeuille('reglages')} indisponible={!reglages || !!reglages.error} attrs={{ 'data-ebg-geste': 'reglages', 'data-ebg-auto-allumes': reglages && !reglages.error ? String(compteAllumes(reglages)) : 'pas-su' }}/>
        <Rangee titre={tr('ebg.port')} fin="chevron" onClick={() => setFeuille('port')} attrs={{ 'data-ebg-geste': 'port' }}/>
        <Lecture etat={politiques}>{(p) => <>
          {['expedition', 'paiement', 'retour'].map((pol) => <Rangee key={pol} titre={tr('ebg.pol.' + pol)} valeur={Array.isArray(p[pol]) ? tr('ebg.pol.n', { n: p[pol].length }) : TIRET} sousTitre={Array.isArray(p[pol]) ? p[pol].map((x) => x.nom).slice(0, 3).join(' · ') : ''} attrs={{ 'data-ebg-politique': pol }}/>)}
        </>}</Lecture>
        <Pourquoi>{tr('ebg.ventes.pourquoi')}</Pourquoi>
      </Groupe>

      <Groupe titre={tr('ebg.g.messages')} attrs={{ 'data-ebg-groupe': 'messages' }}>
        <Lecture etat={avis === undefined ? undefined : aRepondre === null ? avis : { ok: true }}>{() => aRepondre.length ? aRepondre.slice(0, 10).map((a) => (
          <Rangee key={a.id} titre={a.texte || a.titre} sousTitre={tr('ebg.avis.' + a.type)} fin="chevron" onClick={() => repondreAvis(a)} attrs={{ 'data-ebg-avis': a.type }}/>
        )) : <Rangee titre={tr('ebg.avis.aucun')} attrs={{ 'data-ebg-avis': '0' }}/>}</Lecture>
        <Rangee titre={tr('ebg.bloques')} href={`https://${domaine}/bmgt/BuyerBlock`} fin="chevron" attrs={{ 'data-ebg-lien': 'bloques' }}/>
        <Rangee titre={tr('ebg.revision')} href={`https://${domaine}/fdbk/feedback_revision_request`} fin="chevron" attrs={{ 'data-ebg-lien': 'revision' }}/>
        <Pourquoi>{tr('ebg.messages.pourquoi')}</Pourquoi>
      </Groupe>

      <Groupe titre={tr('ebg.g.compte')} attrs={{ 'data-ebg-groupe': 'compte' }}>
        <Lecture etat={boutique}>{(b) => b.boutique ? <>
          <Rangee titre={b.boutique.nom || tr('ebg.boutique')} href={b.boutique.url || ''} fin="chevron" attrs={{ 'data-ebg-boutique': '1' }}/>
          {b.boutique.rayons.map((r) => <Rangee key={r.id} titre={'\u2003'.repeat(r.niveau) + r.nom} fin="chevron" onClick={() => rayon('renommer', r)} attrs={{ 'data-ebg-rayon': r.id }}/>)}
          <Rangee titre={tr('ebg.rayon.ajouter')} fin="chevron" onClick={() => rayon('ajouter')} attrs={{ 'data-ebg-geste': 'rayon-ajouter' }}/>
        </> : <><Rangee titre={tr('ebg.boutique.aucune')} attrs={{ 'data-ebg-boutique': '0' }}/><Pourquoi attrs={{ 'data-ebg-pourquoi': 'boutique' }}>{tr('ebf2.boutique.pourquoi')}</Pourquoi></>}</Lecture>{/* (29 déc., revue) l'explication de 17 mots sous « Pourquoi ? » */}
        <Rangee titre={tr('ebg.pro')} valeur={pro.manque ? tr('ebg.pro.manque', { n: pro.manque }) : pro.pasSu ? TIRET : tr('ebg.pro.ok')} attrs={{ 'data-ebg-pro': pro.manque }}/>
        {pro.lignes.filter((l) => l.etat !== 'ok').map((l) => <Rangee key={l.cle} titre={tr('ebg.pro.' + l.cle)} valeur={l.etat === 'manque' ? tr('ebg.manque') : TIRET} attrs={{ 'data-ebg-pro-ligne': l.cle, 'data-ebg-pro-etat': l.etat }}/>)}
        <Lecture etat={copies}>{(c) => c.map((x) => <Rangee key={x.itemId} titre={x.titre || x.itemId} sousTitre={tr('ebg.copie')} valeur={montant(x.prixC)} fin="chevron"
          onClick={() => geste('gererremettre', { itemId: x.itemId }, { title: tr('ebg.remettre'), desc: tr('ebg.remettre.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') })} attrs={{ 'data-ebg-copie': x.itemId }}/>)}</Lecture>
        {/* (24 déc., ebay-lancement) Ce qu'eBay ne donne à aucun outil : la page exacte, d'un toucher. */}
        <Rangee titre={tr('ebl.lien.releves')} sousTitre={tr('ebl.lien.surEbay')} href={`https://${domaine}/sh/fin`} fin="chevron" attrs={{ 'data-ebg-lien': 'releves' }}/>
        <Rangee titre={tr('ebl.lien.brouillons')} sousTitre={tr('ebl.lien.surEbay')} href={`https://${domaine}/sh/lst/drafts`} fin="chevron" attrs={{ 'data-ebg-lien': 'brouillons' }}/>
        <Pourquoi>{tr('ebg.compte.pourquoi')}</Pourquoi>
      </Groupe>

      <Groupe titre={tr('ebg.g.journal')} attrs={{ 'data-ebg-groupe': 'journal' }}>
        <Lecture etat={journal}>{(j) => j.length ? j.slice(0, 15).map((e) => {
          const inv = annulable(e);
          return <Rangee key={e.id} titre={nomActionJournal(e.action)} sousTitre={e.entityId ? tr('ebg.journal.ref', { ref: e.entityId }) : ''}
            valeur={tr('ebg.j.' + etatJournal(e.etat))}
            actions={inv ? [{ cle: 'annuler', libelle: tr('ebg.annuler'), onClick: () => geste(inv.action, inv.corps, { title: tr('ebg.annuler'), desc: tr('ebg.annuler.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') }) }] : null}
            attrs={{ 'data-ebg-journal': e.action, 'data-ebg-annulable': inv ? '1' : '0' }}/>;
        }) : <Rangee titre={tr('ebg.journal.vide')}/>}</Lecture>
        <Pourquoi>{tr('ebg.journal.pourquoi')}</Pourquoi>
      </Groupe>

      <Groupe titre={tr('ebg.g.analyses')} attrs={{ 'data-ebg-groupe': 'analyses' }}>
        {!calculs ? <EcranCalculsFerme ecran="ebay-gerer"/> : <Lecture etat={temps}>{(t) => t.temps ? <>
          <Rangee titre={tr('ebg.temps')} valeur={t.temps.medianeH == null ? TIRET : tr('ebg.heures', { n: nombre(Number(t.temps.medianeH), { maximumFractionDigits: 1 }) })} attrs={{ 'data-ebg-temps': t.temps.medianeH == null ? '' : String(t.temps.medianeH) }}/>
          <Rangee titre={tr('ebg.temps.sous24')} valeur={`${t.temps.sous24h} / ${t.temps.n}`}/>
          <Rangee titre={tr('ebg.temps.attente')} valeur={String(t.temps.sansReponse24h)}/>
          {!t.complet ? <p className="ebg-note">{tr('ebg.temps.partiel')}</p> : null}
        </> : <Rangee titre={tr('ebg.pasSu')}/>}</Lecture>}
        <Pourquoi>{tr('ebg.analyses.pourquoi')}</Pourquoi>
      </Groupe>

      {msg ? <p className="ebg-msg" role="status" data-ebg-msg="">{msg}</p> : null}
      {ouverte ? <FeuilleAnnonce a={ouverte} compte={compte} appel={appel} confirm={confirm} calculs={calculs} onFermer={() => setOuverte(null)} onFait={relire}/> : null}
      {feuille === 'reglages' && reglages && !reglages.error ? <FeuilleReglages devise={devise} reglages={reglages} appel={appel} confirm={confirm} onFermer={() => setFeuille('')} onFait={(r) => { setReglages(r); }}/> : null}
      {feuille === 'port' ? <FeuillePort devise={devise} appel={appel} confirm={confirm} onFermer={() => setFeuille('')}/> : null}
      {saisie && saisie.sorte === 'avis' ? <FeuilleSaisie titre={tr('ebg.avis.repondre')} libelle={tr('efin.avis.libelle', { max: LONGUEUR_EVALUATION })} max={LONGUEUR_EVALUATION} multiligne
        libelleOk={tr('efin.avis.envoyer')} icone="send" onValider={saisieValidee} onFermer={() => setSaisie(null)} attrs={{ 'data-efin-saisie-sorte': 'avis' }}/> : null}
      {saisie && saisie.sorte === 'rayon' ? <FeuilleSaisie titre={tr(saisie.quoi === 'ajouter' ? 'ebg.rayon.ajouter' : 'ebg.rayon.renommer')} libelle={tr('efin.rayon.libelle', { max: RAYON_MAX })}
        depart={saisie.r ? saisie.r.nom : ''} max={RAYON_MAX} libelleOk={tr('efin.rayon.enregistrer')} icone="tag" onValider={saisieValidee} onFermer={() => setSaisie(null)} attrs={{ 'data-efin-saisie-sorte': 'rayon' }}/> : null}
    </div>
    </RelireGerer.Provider>
  );
}
