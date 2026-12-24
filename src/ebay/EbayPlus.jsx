// ════════════════════════════════════════════════════════════════════════════
//  eBAY PLUS — trois blocs de l'espace eBay (9 déc. 2026, lot ebay-plus ; Julien : « fais tout »)
// ════════════════════════════════════════════════════════════════════════════
//  <VentesReussiesEbay modele pointure/> : vendues · médiane · fourchette · délai, 90 jours — des FAITS, jamais un prix
//    proposé ni posé (CLAUDE.md §3 : « prix conseillé à la mise en ligne » REFUSÉ le 11 oct.). Accès restreint chez
//    eBay ⇒ le lien vers la Recherche produit (Terapeak) de Seller Hub, recherche pré-remplie, et pourquoi.
//  <AbsenceEbay/> : compte avec boutique ⇒ l'interrupteur (SON toucher), date de retour, message, annonces masquées ;
//    l'état RELU chez eBay ; sans boutique ⇒ « Time away » de Seller Hub.
//  <CodePromoEbay/> : code PUBLIC seulement, fin obligatoire, % ou montant ; « Vérifier » montre le chiffre (incluses,
//    prix le plus bas, exclues et pourquoi) AVANT « Poser » ; jamais sous le plancher (jugé par le serveur) ; aucune
//    livraison gratuite ; arrêt en un toucher.
//  <EbayPlus/> : les trois, pour l'espace eBay. Props communes : compte ('principal' ou sa clé), headers (fonction).
//  Tout texte par tr() (eplus.*). Règles pures : src/ebay/ebayPlus.js.
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useId, useState } from 'react';
import { tr, monnaie, date as dateTr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton, Feuille, Faits, Fait, Champ, Segmente, Pourquoi, TIRET } from '../natif/index.js';
import { etatVentes, etatAbsence, etatCodes, codeArretable, direReconnecte, oublierReconnecte, codePropre, codeValide, demandeCodeApp, RAISONS_EXCLUE } from './ebayPlus.js';

const corpsDe = (compte) => (compte && compte !== 'principal' ? { compte } : {});
const eur = (v) => (v == null || !Number.isFinite(Number(v)) ? TIRET : monnaie(Number(v), 'EUR'));
const jour = (iso) => (iso && Number.isFinite(Date.parse(iso)) ? dateTr(Date.parse(iso), { day: 'numeric', month: 'short' }) : TIRET);
const ouvrir = (url) => { try { window.open(url, '_blank', 'noopener,noreferrer'); } catch (_) {} };
async function lireAction(action, corps, headers) {
  try { return await appelerEbay(action, corps, headers); }
  catch (e) { return { erreur: e.message || tr('eplus.panne'), reason: e.reason || '' }; }
}

// « Reconnecte eBay » : dit UNE fois sur la page (le premier bloc qui le constate).
function Reconnecte({ id, actif }) {
  useEffect(() => () => oublierReconnecte(id), [id]);
  if (!actif || !direReconnecte(id)) return <Rangee titre={TIRET} sousTitre={tr('eplus.scope.court')} attrs={{ 'data-eplus-scope': 'tu' }}/>;
  return <Rangee titre={tr('eplus.scope.titre')} sousTitre={tr('eplus.scope.sous')} sousLignes={2} attrs={{ 'data-eplus-scope': 'dit' }}/>;
}

// ── 1. VENTES RÉUSSIES ───────────────────────────────────────────────────────
export function VentesReussiesEbay({ compte = 'principal', headers, modele = '', pointure = '' }) {
  const id = useId();
  const [m, setM] = useState(modele || '');
  const [p, setP] = useState(pointure || '');
  const [lu, setLu] = useState(modele ? undefined : 'rien');
  const chercher = useCallback(async (mm, pp) => {
    if (String(mm || '').trim().length < 2) return;
    setLu(undefined);
    setLu(await lireAction('ventesreussies', { ...corpsDe(compte), modele: mm, pointure: pp }, headers));
  }, [compte, headers]);
  useEffect(() => { if (modele) { setM(modele); setP(pointure || ''); chercher(modele, pointure); } }, [modele, pointure, chercher]);
  const etat = lu === 'rien' ? 'rien' : etatVentes(lu);
  const f = lu && lu.faits;
  const lien = lu && lu.lien;
  return (
    <div className="eplus" data-eplus-ventes={etat}>
      <Groupe titre={tr('eplus.ventes.titre')} pied={etat === 'faits' || etat === 'aucune' ? tr('eplus.ventes.pied', { q: (f && f.q) || '' }) : ''}>
        <Champ libelle={tr('eplus.ventes.modele')} valeur={m} onChange={setM} placeholder={tr('eplus.ventes.modele.exemple')} attrs={{ 'data-eplus-modele': '', maxLength: 80 }}/>
        <Champ libelle={tr('eplus.ventes.pointure')} valeur={p} onChange={setP} inputMode="decimal" attrs={{ 'data-eplus-pointure': '', maxLength: 12 }}/>
        <Rangee titre={tr('eplus.ventes.chercher')} onClick={() => chercher(m, p)} indisponible={m.trim().length < 2 || etat === 'lecture'}
          raison={m.trim().length < 2 ? tr('eplus.ventes.modele.manque') : ''} attrs={{ 'data-eplus-chercher': '' }}/>
      </Groupe>
      {etat === 'lecture' ? <Groupe><Rangee titre={tr('eplus.lecture')}/></Groupe> : null}
      {etat === 'faits' || etat === 'aucune' ? (
        <Faits colonnes={2}>
          <Fait libelle={tr('eplus.ventes.vendues')} valeur={String(f.n)} attrs={{ 'data-eplus-n': String(f.n) }}/>
          <Fait libelle={tr('eplus.ventes.mediane')} valeur={f.mediane == null ? TIRET : eur(f.mediane)} attrs={{ 'data-eplus-mediane': f.mediane == null ? '' : String(f.mediane) }}/>
          <Fait libelle={tr('eplus.ventes.fourchette')} valeur={f.min == null ? TIRET : `${eur(f.min)} – ${eur(f.max)}`} attrs={{ 'data-eplus-fourchette': f.min == null ? '' : `${f.min}-${f.max}` }}/>
          <Fait libelle={tr('eplus.ventes.delai')} valeur={f.delaiJours == null ? TIRET : tr('eplus.ventes.jours', { n: f.delaiJours })}
            detail={f.delaiJours == null ? tr('eplus.ventes.delai.passu') : ''} attrs={{ 'data-eplus-delai': f.delaiJours == null ? '' : String(f.delaiJours) }}/>
        </Faits>
      ) : null}
      {etat === 'restreint' ? (
        <Groupe attrs={{ 'data-eplus-restreint': '' }}>
          <Rangee titre={tr('eplus.ventes.terapeak')} sousTitre={tr('eplus.ventes.restreint')} sousLignes={2} onClick={() => ouvrir(lien)} attrs={{ 'data-eplus-lien': lien || '' }}/>
        </Groupe>
      ) : null}
      {etat === 'restreint' ? <Pourquoi>{tr('eplus.ventes.restreint.pourquoi')}</Pourquoi> : null}
      {etat === 'panne' ? (
        <Groupe>
          <Rangee titre={TIRET} sousTitre={(lu && lu.erreur) || tr('eplus.panne')} sousLignes={2}/>
          <Rangee titre={tr('eplus.reessayer')} onClick={() => chercher(m, p)} attrs={{ 'data-eplus-reessayer': '' }}/>
        </Groupe>
      ) : null}
      {etat === 'scope' ? <Groupe><Reconnecte id={id} actif/></Groupe> : null}
      {etat === 'faits' || etat === 'aucune' ? <Pourquoi>{tr('eplus.ventes.pourquoi')}</Pourquoi> : null}
    </div>
  );
}

// ── 2. MODE ABSENCE ──────────────────────────────────────────────────────────
const demain = () => { const d = new Date(Date.now() + 7 * 86400000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function AbsenceEbay({ compte = 'principal', headers }) {
  const id = useId();
  const [lu, setLu] = useState(undefined);
  const [feuille, setFeuille] = useState(false);
  const [retour, setRetour] = useState(demain());
  const [message, setMessage] = useState('');
  const [masquer, setMasquer] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [dit, setDit] = useState('');
  const lire = useCallback(async () => { setLu(await lireAction('absencelire', corpsDe(compte), headers)); }, [compte, headers]);
  useEffect(() => { setLu(undefined); lire(); }, [lire]);
  const regler = async (actif) => {
    if (envoi) return;
    setEnvoi(true); setDit('');
    try {
      const r = await appelerEbay('absenceregler', { ...corpsDe(compte), actif, confirme: true, ...(actif ? { retour: new Date(retour + 'T12:00:00').toISOString(), message, masquer } : {}) }, headers, { write: true });
      setLu(r); setDit(tr(actif ? 'eplus.absence.fait.on' : 'eplus.absence.fait.off')); setFeuille(false);
    } catch (e) { setDit(e.message || tr('eplus.panne')); await lire(); }
    setEnvoi(false);
  };
  const etat = etatAbsence(lu);
  const sous = {
    lecture: tr('eplus.lecture'), panne: (lu && lu.erreur) || tr('eplus.panne'),
    actif: lu && lu.retour ? tr('eplus.absence.actif', { date: jour(lu.retour) }) : tr('eplus.absence.actif.sans'),
    eteint: tr('eplus.absence.eteint'),
  }[etat];
  return (
    <div className="eplus" data-eplus-absence={etat}>
      <Groupe titre={tr('eplus.absence.titre')} pied={etat === 'seller-hub' ? <Pourquoi attrs={{ 'data-eplus-absence-pourquoi': '' }}>{tr('ebp23.abs.pourquoi')}</Pourquoi> : dit}>
        {etat === 'seller-hub' ? (<>
          {/* (23 déc., ebay-parite) eBay a retiré l'appel (30 sept. 2022) : l'absence se règle dans Seller Hub ; VRM, lui, part en
              vacances partout (délai d'envoi eBay allongé, Vinted, Leboncoin…) depuis Réglages → Mode vacances. */}
          <Rangee titre={tr('eplus.absence.timeaway')} sousTitre={tr('ebp23.abs.sellerHub')} sousLignes={2} fin="chevron" onClick={() => ouvrir(lu.lien)} attrs={{ 'data-eplus-lien': lu.lien || '' }}/>
          <Rangee titre={tr('ebp23.abs.vrm')} sousTitre={tr('ebp23.abs.vrmSous')} sousLignes={2} fin="chevron"
            onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&section=vacances' })); } catch (_) {} }} attrs={{ 'data-eplus-vers-vacances': '' }}/>
        </>) : etat === 'sans-boutique' ? (
          <Rangee titre={tr('eplus.absence.timeaway')} sousTitre={tr('eplus.absence.sans')} sousLignes={2} onClick={() => ouvrir(lu.lien)} attrs={{ 'data-eplus-lien': lu.lien || '' }}/>
        ) : etat === 'scope' ? <Reconnecte id={id} actif/> : (
          <Rangee titre={tr('eplus.absence.lib')} sousTitre={sous} sousLignes={2}
            indisponible={!(etat === 'actif' || etat === 'eteint') || envoi} raison={envoi ? tr('eplus.envoi') : (etat === 'actif' || etat === 'eteint') ? '' : sous}
            interrupteur={{ actif: etat === 'actif', onChange: (v) => (v ? setFeuille(true) : regler(false)), attrs: { 'data-eplus-interrupteur': etat === 'actif' ? '1' : '0' } }}/>
        )}
        {etat === 'actif' && lu.masquer ? <Rangee titre={tr('eplus.absence.masquees')}/> : null}
        {etat === 'panne' ? <Rangee titre={tr('eplus.reessayer')} onClick={() => { setLu(undefined); lire(); }} attrs={{ 'data-eplus-reessayer': '' }}/> : null}
      </Groupe>
      <Feuille ouverte={feuille} onFermer={() => setFeuille(false)} titre={tr('eplus.absence.feuille')}
        pied={<Bouton variante="plein" chargement={envoi} indisponible={!retour} onClick={() => regler(true)} attrs={{ 'data-eplus-activer': '' }}>{tr('eplus.absence.activer')}</Bouton>}>
        <Groupe>
          <Champ libelle={tr('eplus.absence.retour')} valeur={retour} onChange={setRetour} attrs={{ type: 'date', 'data-eplus-retour': '' }}/>
          <Champ libelle={tr('eplus.absence.message')} valeur={message} onChange={(v) => setMessage(String(v).slice(0, 300))} placeholder={tr('eplus.absence.message.exemple')} attrs={{ 'data-eplus-message': '', maxLength: 300 }}/>
          <Rangee titre={tr('eplus.absence.masquer')} interrupteur={{ actif: masquer, onChange: (v) => setMasquer(!!v), attrs: { 'data-eplus-masquer': masquer ? '1' : '0' } }}/>
        </Groupe>
        <Pourquoi>{tr('eplus.absence.pourquoi')}</Pourquoi>
      </Feuille>
    </div>
  );
}

// ── 3. CODE PROMO PUBLIC ─────────────────────────────────────────────────────
export function CodePromoEbay({ compte = 'principal', headers }) {
  const id = useId();
  const [lu, setLu] = useState(undefined);
  const [feuille, setFeuille] = useState(false);
  const [annonces, setAnnonces] = useState(undefined);
  const [code, setCode] = useState('');
  const [type, setType] = useState('pct');
  const [valeur, setValeur] = useState('10');
  const [fin, setFin] = useState('');
  const [apercu, setApercu] = useState(null);
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [dit, setDit] = useState('');
  const lire = useCallback(async () => { setLu(await lireAction('codeslire', corpsDe(compte), headers)); }, [compte, headers]);
  useEffect(() => { setLu(undefined); lire(); }, [lire]);
  const ouvrirFeuille = async () => {
    setFeuille(true); setApercu(null); setErreur(''); setAnnonces(undefined);
    const r = await lireAction('autolire', { ...corpsDe(compte), annonces: true }, headers);
    setAnnonces(r && Array.isArray(r.annonces) ? r.annonces : null);
  };
  const demande = () => demandeCodeApp({ code, type, valeur, finJour: fin, listingIds: (annonces || []).map((a) => a.itemId) });
  const pret = codeValide(codePropre(code)) && !!fin && Array.isArray(annonces) && annonces.length > 0 && String(valeur).trim() !== '';
  const verifier = async () => {
    setErreur(''); setApercu(null);
    try { const r = await appelerEbay('codeverifier', { ...corpsDe(compte), ...demande() }, headers); setApercu(r.apercu || null); }
    catch (e) { setErreur(e.message || tr('eplus.panne')); }
  };
  const poser = async () => {
    if (envoi) return;
    setEnvoi(true); setErreur('');
    try {
      await appelerEbay('codecreer', { ...corpsDe(compte), ...demande(), confirme: true }, headers, { write: true });
      setFeuille(false); setDit(tr('eplus.code.fait', { code: codePropre(code) }));
    } catch (e) { setErreur(e.message || tr('eplus.panne')); }
    setEnvoi(false);
    await lire();
  };
  const arreter = async (c) => {
    setDit('');
    try { await appelerEbay('codearreter', { ...corpsDe(compte), id: c.id, confirme: true }, headers, { write: true }); setDit(tr('eplus.code.arrete', { code: c.code || c.nom })); }
    catch (e) { setDit(e.message || tr('eplus.panne')); }
    await lire();
  };
  const etat = etatCodes(lu);
  const actifs = etat === 'codes' ? lu.codes.filter(codeArretable) : [];
  const remiseTexte = apercu ? (apercu.remise.type === 'pct' ? `−${apercu.remise.valeur} %` : `−${eur(apercu.remise.valeur)}`) : '';
  return (
    <div className="eplus" data-eplus-codes={etat}>
      <Groupe titre={tr('eplus.code.titre')} pied={dit || tr('eplus.code.pied')}>
        {etat === 'lecture' ? <Rangee titre={tr('eplus.lecture')}/> : null}
        {etat === 'scope' ? <Reconnecte id={id} actif/> : null}
        {etat === 'panne' ? <Rangee titre={TIRET} sousTitre={(lu && lu.erreur) || tr('eplus.panne')} sousLignes={2}/> : null}
        {etat === 'panne' ? <Rangee titre={tr('eplus.reessayer')} onClick={() => { setLu(undefined); lire(); }} attrs={{ 'data-eplus-reessayer': '' }}/> : null}
        {etat === 'aucun' || (etat === 'codes' && !actifs.length) ? <Rangee titre={tr('eplus.code.aucun')}/> : null}
        {actifs.map((c) => (
          <Rangee key={c.id} titre={c.code || c.nom} sousTitre={tr('eplus.code.ligne', { etat: tr(/^RUNNING$/i.test(c.etat) ? 'eplus.code.etat.encours' : 'eplus.code.etat.prevu'), fin: jour(c.fin) })}
            fin={<Bouton taille="compact" onClick={() => arreter(c)} attrs={{ 'data-eplus-arreter': c.id }}>{tr('eplus.code.arreter')}</Bouton>}
            attrs={{ 'data-eplus-code': c.id }}/>
        ))}
        {etat === 'codes' || etat === 'aucun' ? <Rangee titre={tr('eplus.code.nouveau')} onClick={ouvrirFeuille} attrs={{ 'data-eplus-nouveau': '' }}/> : null}
      </Groupe>
      <Feuille ouverte={feuille} onFermer={() => setFeuille(false)} titre={tr('eplus.code.feuille')}
        pied={apercu && apercu.incluses > 0
          ? <Bouton variante="plein" chargement={envoi} onClick={poser} attrs={{ 'data-eplus-poser': '' }}>{tr('eplus.code.poser', { remise: remiseTexte, n: apercu.incluses })}</Bouton>
          : <Bouton variante="plein" indisponible={!pret} raison={!pret ? tr('eplus.code.manque') : ''} onClick={verifier} attrs={{ 'data-eplus-verifier': '' }}>{tr('eplus.code.verifier')}</Bouton>}>
        <Groupe pied={tr('eplus.code.public')}>
          <Champ libelle={tr('eplus.code.code')} valeur={code} onChange={(v) => { setCode(codePropre(v)); setApercu(null); }} placeholder={tr('td.hiver10')} attrs={{ 'data-eplus-champ-code': '', maxLength: 15 }}/>
          <Segmente libelle={tr('eplus.code.type')} valeur={type} onChange={(v) => { setType(v); setApercu(null); }}
            options={[{ cle: 'pct', libelle: tr('eplus.code.pct') }, { cle: 'montant', libelle: tr('eplus.code.montant') }]}/>
          <Champ libelle={tr('eplus.code.valeur')} valeur={valeur} onChange={(v) => { setValeur(v); setApercu(null); }} inputMode="decimal" suffixe={type === 'pct' ? '%' : '€'} attrs={{ 'data-eplus-valeur': '' }}/>
          <Champ libelle={tr('eplus.code.fin')} valeur={fin} onChange={(v) => { setFin(v); setApercu(null); }} attrs={{ type: 'date', required: true, 'data-eplus-fin': '' }}/>
          <Rangee titre={tr('eplus.code.annonces')} valeur={annonces === undefined ? '…' : annonces === null ? TIRET : String(annonces.length)}
            sousTitre={annonces === null ? tr('eplus.code.annonces.passu') : ''} attrs={{ 'data-eplus-annonces': annonces === undefined ? 'lecture' : annonces === null ? 'passu' : String(annonces.length) }}/>
        </Groupe>
        {erreur ? <Groupe><Rangee titre={TIRET} sousTitre={erreur} sousLignes={3} attrs={{ 'data-eplus-erreur': '' }}/></Groupe> : null}
        {apercu ? (
          <Groupe titre={tr('eplus.code.apercu')} attrs={{ 'data-eplus-apercu': String(apercu.incluses) }}>
            <Rangee titre={tr('eplus.code.incluses')} valeur={String(apercu.incluses)}/>
            <Rangee titre={tr('eplus.code.plusbas')} valeur={eur(apercu.plusBas)} attrs={{ 'data-eplus-plusbas': apercu.plusBas == null ? '' : String(apercu.plusBas) }}/>
            <Rangee titre={tr('eplus.code.finle')} valeur={jour(apercu.fin)}/>
            {apercu.exclues.map((x) => (
              <Rangee key={x.itemId} titre={x.titre || x.itemId} sousTitre={tr('eplus.exclue.' + (RAISONS_EXCLUE.includes(x.raison) ? x.raison : 'sans-plancher'))} attrs={{ 'data-eplus-exclue': x.raison }}/>
            ))}
            {apercu.nExclues > apercu.exclues.length ? <Rangee titre={tr('eplus.code.autres', { n: apercu.nExclues - apercu.exclues.length })}/> : null}
          </Groupe>
        ) : null}
        <Pourquoi>{tr('eplus.code.pourquoi')}</Pourquoi>
      </Feuille>
    </div>
  );
}

// Les trois, pour l'espace eBay.
export default function EbayPlus({ compte = 'principal', headers, modele = '', pointure = '' }) {
  return (
    <div className="eplus-tout" data-eplus="">
      <VentesReussiesEbay compte={compte} headers={headers} modele={modele} pointure={pointure}/>
      <CodePromoEbay compte={compte} headers={headers}/>
      <AbsenceEbay compte={compte} headers={headers}/>
    </div>
  );
}
