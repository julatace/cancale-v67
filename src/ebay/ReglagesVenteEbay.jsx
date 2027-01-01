// ════════════════════════════════════════════════════════════════════════════
//  eBAY › RÉGLAGES DE VENTE (9 déc. 2026, lot ebay-reglages-vente) — Julien : « fais tout »
// ════════════════════════════════════════════════════════════════════════════
// Quatre groupes, chacun LU chez eBay, changé seulement sur SON toucher (la route `api/ebay.js` l'exige aussi) :
//   · Vente à l'étranger : le programme d'eBay n'existe pas pour eBay.fr (vérifié le 9 déc.) — dit, rien d'autre ;
//   · Acheteurs à risque : ses exigences OFFICIELLES d'eBay (pays, impayés) ; « pas su » ⇒ aucun bouton ;
//   · Retours : aucun / 14 / 30 j, qui paie le renvoi ⇒ « Appliquer à mes N annonces » (N lu en entier, confirmé) ;
//   · Enchères : une annonce à prix fixe ⇒ enchère, départ et réserve jamais sous le plancher (prix mini, sinon
//     ta règle générale), durée, fin à SON heure (20 h proposé), frais lus AVANT, lancement confirmé.
// §2.8 : VRM n'achète aucune étiquette, ne pose jamais « livraison gratuite ». Textes : tr() (evente.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { tr, monnaie, date as dateTr, heure as heureTr, nombre } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Segmente, Bouton, Feuille, Vignette, Plaque } from '../natif/index.js';
import { planchersAPublier, plancherEbay, majorationDe, MAJORATION_CLE } from './automatismes.js';
import { DUREES, RETOURS, APPLIQUER_PAR_APPEL, finProposee, enLocal } from './reglagesVente.js';
import ReglesExpeditionEbay from './ReglesExpeditionEbay.jsx';
import './automatismes.css';
import { symboleDevise } from './justesse.js';   // (24 déc., ebay-p0) la devise de l'annonce, jamais « € » en dur

const eur = (c) => (Number.isInteger(c) ? monnaie(c / 100, 'EUR') : '—');
const quand = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? dateTr(t, { weekday: 'short', day: 'numeric', month: 'short' }) + ' · ' + heureTr(t) : '—'; };
const trOu = (k, v, repli) => { const r = tr(k, v); return r === k ? repli : r; };
const opts = (liste, fmt, attr) => liste.map((v) => ({ cle: String(v), libelle: fmt(v), attrs: { [attr]: String(v) } }));
const nouvelUuid = () => { try { return crypto.randomUUID().replace(/-/g, '').toUpperCase(); } catch (_) { return Array.from({ length: 32 }, () => '0123456789ABCDEF'[Math.floor(Math.random() * 16)]).join(''); } };
const centimes = (s) => { const t = String(s == null ? '' : s).trim().replace(',', '.'); if (!/^\d{1,7}(\.\d{1,2})?$/.test(t)) return null; const n = Math.round(Number(t) * 100); return n > 0 ? n : null; };

export default function ReglagesVenteEbay({ compte = 'principal', headers, confirm, load }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const [etat, setEtat] = useState(undefined);          // undefined en cours · { ok:false } pas su · la lecture
  const [message, setMessage] = useState('');
  const [retour, setRetour] = useState('30');
  const [payePar, setPayePar] = useState('Buyer');
  const [fiche, setFiche] = useState(null);             // l'annonce choisie pour l'enchère

  const lire = useCallback(async () => {
    let r; try { r = await appelerEbay('ventelire', corpsCompte, headers); } catch (e) { r = { ok: false, error: e.message }; }
    setEtat(r);
  }, [compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setEtat(undefined); lire(); }, [lire]);

  // Le plancher que l'app recalcule (sa fiche : prix mini, sinon ta règle générale, + la majoration eBay). La route prend le plus haut.
  const plancherApp = useMemo(() => {
    if (!load) return () => null;
    try {
      const pub = planchersAPublier(load('vinted_annonce_numeros', {}) || {}, load('vinted_buyprice_by_num', {}) || {}, null, Date.now(), load('vrm_regle_prix', null));   // (31 déc.) SA règle générale aussi (elle manquait : « aucun plancher »)
      const maj = majorationDe(load(MAJORATION_CLE, null), compte);
      return (num, prixC = null) => { const p = num ? plancherEbay(pub, num, maj, prixC) : null; return p ? p.c : null; };
    } catch (_) { return () => null; }
  }, [load, compte]);

  if (etat === undefined) return <div className="eauto" data-evente="lecture"><Groupe titre={tr('evente.titre')}><Rangee titre={tr('evente.lecture')}/></Groupe></div>;
  if (!etat || !etat.ok) return (
    <div className="eauto" data-evente="panne">
      <Groupe titre={tr('evente.titre')}><Rangee titre={tr('evente.panne')} sousTitre={(etat && etat.error) || ''} sousLignes={2}/></Groupe>
      <Bouton variante="teinte" onClick={() => { setEtat(undefined); return lire(); }} attrs={{ 'data-evente-reessayer': '' }}>{tr('evente.reessayer')}</Bouton>
    </div>
  );

  const intl = etat.international || {};
  const ex = etat.exigences;
  const n = Number.isInteger(etat.nAnnonces) ? etat.nAnnonces : null;
  const annonces = Array.isArray(etat.annonces) ? etat.annonces : null;

  // ── 2. LES EXIGENCES ACHETEURS : SON toucher, confirmé, relu ──
  const changerExigences = async (voulu, cle) => {
    if (confirm && !(await confirm({ title: tr('evente.exig.conf.titre'), desc: tr('evente.exig.conf.' + cle), ok: tr('evente.conf.ok') }))) return;
    try {
      const r = await appelerEbay('venteexigences', { ...corpsCompte, exigences: voulu, confirme: true }, headers, { write: true });
      setEtat((e) => ({ ...e, exigences: r.exigences || e.exigences }));
      setMessage(tr(r.etat === 'fait' ? 'evente.exig.fait' : 'evente.exig.incertain'));
    } catch (e) { setMessage(e.message || tr('evente.erreur')); }
  };

  // ── 3. LES RETOURS : la politique, puis ses annonces par morceaux de 10, le nombre vu envoyé ──
  const appliquerRetours = async () => {
    if (n == null || !annonces) return tr('evente.ret.pasLu');
    const choix = retour === 'aucun' ? tr('evente.ret.aucun') : tr('evente.ret.jours', { n: retour }) + ' · ' + tr(payePar === 'Seller' ? 'evente.ret.moi' : 'evente.ret.acheteur');
    if (confirm && !(await confirm({ title: tr('evente.ret.conf.titre', { n: nombre(n) }), desc: tr('evente.ret.conf.desc', { choix, n: nombre(n) }), ok: tr('evente.ret.conf.ok', { n: nombre(n) }) }))) return '';
    const corps = { ...corpsCompte, retour, payePar: retour === 'aucun' ? undefined : payePar, confirme: true };
    const p = await appelerEbay('venteretour', corps, headers, { write: true });
    const ids = annonces.map((a) => a.itemId);
    let faites = 0;
    for (let i = 0; i < ids.length; i += APPLIQUER_PAR_APPEL) {
      const r = await appelerEbay('venteappliquer', { ...corps, politiqueId: p.politiqueId || '', itemIds: ids.slice(i, i + APPLIQUER_PAR_APPEL), nVu: n }, headers, { write: true, timeoutMs: 55000 });
      faites += Number(r.faites) || 0;
    }
    await lire();
    return tr('evente.ret.fait', { n: nombre(faites), total: nombre(n) });
  };

  return (
    <div className="eauto" data-evente="pret" data-evente-compte={compte}>
      {message ? <p className="eauto-message" role="status" data-evente-message="">{message}</p> : null}

      {/* 1. Vente à l'étranger : le programme d'eBay, tel qu'eBay le propose (ou non) pour CE site. */}
      <Groupe titre={tr('evente.intl.titre')} pied={tr('evente.intl.pied', { date: dateTr(Date.parse(intl.verifieLe || '2026-12-09'), { day: 'numeric', month: 'long', year: 'numeric' }) })} attrs={{ 'data-evente-groupe': 'international' }}>
        <Rangee titre={tr('evente.intl.' + (intl.etat === 'compte' ? 'compte' : intl.etat === 'absent' ? 'absent' : 'passu'))} sousTitre={tr('evente.intl.sous')} sousLignes={2}
          attrs={{ 'data-evente-intl': intl.etat || 'pas-su' }}/>
      </Groupe>

      {/* 2. Acheteurs à risque : les exigences d'eBay, jamais une liste de VRM. */}
      <Groupe titre={tr('evente.exig.titre')} pied={tr(ex ? 'evente.exig.pied' : 'evente.exig.piedPasSu')} attrs={{ 'data-evente-groupe': 'exigences' }}>
        {!ex ? <Rangee titre={tr('evente.exig.passu')} ton="ambre" attrs={{ 'data-evente-exig': 'pas-su' }}/> : <>
          <Rangee titre={tr('evente.exig.pays')} interrupteur={{ actif: ex.pays === true, onChange: (v) => changerExigences({ pays: !!v }, v ? 'paysOui' : 'paysNon'), libelle: tr('evente.exig.pays') }}
            attrs={{ 'data-evente-exig': 'pays', 'data-evente-actif': ex.pays === true ? '1' : ex.pays === false ? '0' : '' }}/>
          <Rangee titre={tr('evente.exig.impayes')} sousTitre={ex.impayes && ex.impayes.actif ? tr('evente.exig.impayesResume', { n: String(ex.impayes.nombre || '—'), p: trOu('evente.periode.' + ex.impayes.periode, {}, '—') }) : tr('evente.eteint')}
            interrupteur={{ actif: !!(ex.impayes && ex.impayes.actif), onChange: (v) => changerExigences({ impayes: v ? { actif: true, nombre: 2, periode: 'Days_360' } : { actif: false } }, v ? 'impayesOui' : 'impayesNon'), libelle: tr('evente.exig.impayes') }}
            attrs={{ 'data-evente-exig': 'impayes', 'data-evente-actif': ex.impayes && ex.impayes.actif ? '1' : '0' }}/>
        </>}
      </Groupe>

      {/* 3. Retours en un toucher. */}
      <Groupe titre={tr('evente.ret.titre')} pied={tr(etat.retours && etat.retours.politiquesActives === false ? 'evente.ret.piedSans' : 'evente.ret.pied')} attrs={{ 'data-evente-groupe': 'retours' }}>
        <div className="eauto-choix">
          <Segmente libelle={tr('evente.ret.titre')} valeur={retour} onChange={setRetour} options={opts(RETOURS, (v) => (v === 'aucun' ? tr('evente.ret.aucun') : tr('evente.ret.jours', { n: v })), 'data-evente-retour')}/>
          {retour !== 'aucun' ? <Segmente libelle={tr('evente.ret.qui')} valeur={payePar} onChange={setPayePar} options={[{ cle: 'Buyer', libelle: tr('evente.ret.acheteur'), attrs: { 'data-evente-paye': 'Buyer' } }, { cle: 'Seller', libelle: tr('evente.ret.moi'), attrs: { 'data-evente-paye': 'Seller' } }]}/> : null}
        </div>
      </Groupe>
      <div className="eauto-masse">
        <Bouton variante="teinte" large indisponible={!n} raison={n == null ? tr('evente.ret.pasLu') : n === 0 ? tr('evente.ret.aucuneAnnonce') : ''} onClick={appliquerRetours}
          attrs={{ 'data-evente-appliquer': n == null ? '' : String(n) }}>{n == null ? tr('evente.ret.appliquerPasSu') : tr('evente.ret.appliquer', { n: nombre(n) })}</Bouton>
      </div>

      {/* 3 bis. Ses règles d'expédition : lire, modifier, copier — relu chez eBay (11 déc., lot ebay-tout-dans-vrm). */}
      <ReglesExpeditionEbay compte={compte} headers={headers} confirm={confirm}/>

      {/* 4. Enchères : une annonce à prix fixe en ligne, chacune avec son N° et son plancher. */}
      <Groupe titre={tr('evente.ench.titre')} pied={annonces ? tr('evente.ench.pied') : tr('evente.ench.pasLu')} attrs={{ 'data-evente-groupe': 'encheres' }}>
        {annonces && !annonces.length ? <Rangee titre={tr('evente.ench.aucune')}/> : null}
        {(annonces || []).slice(0, 200).map((a) => {
          const pl = Math.max(a.plancherC || 0, plancherApp(a.num, a.prixC) || 0) || null;
          return (
            <Rangee key={a.itemId} titre={a.titre || a.itemId} vignette={<Vignette src={a.photo} alt="" taille={44}/>} plaque={a.num ? <Plaque numero={a.num}/> : null}
              sousTitre={!a.num ? tr('evente.ench.sansSku') : pl ? tr('evente.ench.plancher', { p: eur(pl) }) : tr('evente.ench.sansPlancher')}
              ton={!a.num || !pl ? 'ambre' : 'neutre'} valeur={eur(a.prixC)} fin="chevron"
              onClick={() => setFiche({ a, plancherC: pl, prixMiniC: Number.isInteger(a.prixMiniC) ? a.prixMiniC : null })} attrs={{ 'data-evente-annonce': a.itemId, 'data-evente-plancher-c': pl ? String(pl) : '' }}/>
          );
        })}
      </Groupe>

      {fiche ? <FeuilleEnchere fiche={fiche} corpsCompte={corpsCompte} headers={headers} confirm={confirm} onFermer={() => setFiche(null)} onFait={async (t) => { setFiche(null); setMessage(t); await lire(); }}/> : null}
    </div>
  );
}

// ── LA FEUILLE D'UNE ENCHÈRE ────────────────────────────────────────────────
function FeuilleEnchere({ fiche, corpsCompte, headers, confirm, onFermer, onFait }) {
  const { a, plancherC, prixMiniC = null } = fiche;
  const [duree, setDuree] = useState('7');
  // (23 déc., lot idees-dix) Deux façons : départ AU plancher (sans réserve), ou départ BAS avec la réserve = SON prix mini
  // (l'article rare qui attire les enchères, jamais vendu sous son prix mini). Sans prix mini : le départ bas est éteint, dit.
  const miniC = Number.isInteger(prixMiniC) && prixMiniC > 0 ? Math.max(prixMiniC, plancherC || 0) : null;
  const [facon, setFacon] = useState('plancher');
  const [depart, setDepart] = useState(plancherC ? String(Math.ceil(plancherC / 100)) : '');
  const [reserve, setReserve] = useState('');
  const choisirFacon = (v) => {
    if (v === 'bas' && !miniC) return;
    setFrais(null); setFacon(v);
    if (v === 'bas' && miniC) { setReserve(String(Math.ceil(miniC / 100))); setDepart('1'); }
    else { setReserve(''); setDepart(plancherC ? String(Math.ceil(plancherC / 100)) : ''); }
  };
  const [fin, setFin] = useState(() => enLocal(finProposee(7, Date.now())));
  const [frais, setFrais] = useState(null);           // null pas vus · { ko } · la réponse
  const [uuid] = useState(nouvelUuid);
  const dC = centimes(depart), rC = reserve.trim() ? centimes(reserve) : null;
  // La même règle que la route, dite AVANT : sous le plancher ⇒ le bouton reste éteint, avec la raison.
  const raison = !a.num ? tr('evente.ench.sansSku') : !plancherC ? tr('evente.ench.sansPlancher')
    : dC == null ? tr('evente.ench.departIllisible')
    : dC < plancherC && !miniC ? tr('evente.ench.sousPlancher', { p: eur(plancherC) })
    : dC < plancherC && (rC == null || rC < miniC) ? tr('evente.ench.reserveMini', { p: eur(miniC) })
    : reserve.trim() && rC == null ? tr('evente.ench.reserveIllisible') : rC != null && rC < plancherC ? tr('evente.ench.reserveSous', { p: eur(plancherC) })
    : rC != null && rC <= dC ? tr('evente.ench.reserveBasse') : '';
  const corps = { ...corpsCompte, itemId: a.itemId, duree: Number(duree), depart, reserve: reserve.trim(), fin: fin ? new Date(fin).toISOString() : '', plancherC: plancherC || undefined };
  const changer = (f) => (v) => { setFrais(null); f(v); };
  const voirFrais = async () => {
    try { const r = await appelerEbay('encherefrais', corps, headers); setFrais(r); return ''; }
    catch (e) { setFrais({ ko: e.message || tr('evente.erreur') }); return ''; }
  };
  const lancer = async () => {
    if (confirm && !(await confirm({ title: tr('evente.ench.conf.titre'), desc: tr('evente.ench.conf.desc', { depart: eur(dC), reserve: rC != null ? eur(rC) : tr('evente.ench.sansReserve'), fin: quand(frais.fin), frais: eur(frais.frais.totalC) }), ok: tr('evente.ench.conf.ok') }))) return '';
    const r = await appelerEbay('encherelancer', { ...corps, confirme: true, fraisVusC: frais.frais.totalC, uuid }, headers, { write: true, timeoutMs: 55000 });
    await onFait(tr('evente.ench.fait', { fin: quand(r.fin) }));
    return '';
  };
  return (
    <Feuille onFermer={onFermer} titre={tr('evente.ench.feuille')} attrs={{ 'data-evente-feuille': a.itemId }}>
      <Groupe pied={plancherC ? tr('evente.ench.plancherPied', { p: eur(plancherC) }) : tr('evente.ench.sansPlancher')}>
        <Rangee titre={a.titre || a.itemId} plaque={a.num ? <Plaque numero={a.num}/> : null} valeur={eur(a.prixC)} vignette={<Vignette src={a.photo} alt="" taille={44}/>}/>
      </Groupe>
      <div className="eauto-choix" data-evente-champs="" data-evente-facon={facon} data-evente-mini-c={miniC ? String(miniC) : ''}>
        <Segmente libelle={tr('evente.ench.facon')} valeur={facon} onChange={choisirFacon}
          options={[{ cle: 'plancher', libelle: tr('evente.ench.facon.plancher') }, ...(miniC ? [{ cle: 'bas', libelle: tr('evente.ench.facon.bas') }] : [])]}/>
        {facon === 'bas' && miniC ? <p className="eauto-message" data-evente-facon-dit="">{tr('evente.ench.facon.dit', { p: eur(miniC) })}</p> : null}
        {!miniC ? <p className="eauto-message" data-evente-sans-mini="">{tr('evente.ench.facon.sansMini')}</p> : null}
        <label className="eauto-champ"><span>{tr('evente.ench.depart', { devise: symboleDevise((a && a.devise) || 'EUR') })}</span><input value={depart} onChange={(e) => changer(setDepart)(e.target.value)} inputMode="decimal" placeholder={plancherC ? String(plancherC / 100) : ''} data-evente-depart=""/></label>
        <label className="eauto-champ"><span>{tr('evente.ench.reserve', { devise: symboleDevise((a && a.devise) || 'EUR') })}</span><input value={reserve} onChange={(e) => changer(setReserve)(e.target.value)} inputMode="decimal" placeholder={tr('evente.ench.facultatif')} data-evente-reserve=""/></label>
        {reserve.trim() ? <p className="eauto-message" data-evente-reserve-frais="">{tr('evente.ench.reservePayante')}</p> : null}
        <Segmente libelle={tr('evente.ench.duree')} valeur={duree} onChange={(v) => { setFrais(null); setDuree(v); setFin(enLocal(finProposee(Number(v), Date.now()))); }} options={opts(DUREES, (v) => tr('evente.ench.jours', { n: String(v) }), 'data-evente-duree')}/>
        <label className="eauto-champ"><span>{tr('evente.ench.fin')}</span><input type="datetime-local" value={fin} onChange={(e) => changer(setFin)(e.target.value)} data-evente-fin=""/></label>
      </div>
      {frais && !frais.ko ? (
        <Groupe titre={tr('evente.ench.frais')} pied={tr('evente.ench.debut', { quand: frais.debut ? quand(frais.debut) : tr('evente.ench.maintenant') })} attrs={{ 'data-evente-frais': String(frais.frais.totalC) }}>
          {frais.frais.lignes.map((l) => <Rangee key={l.nom} titre={trOu('evente.fee.' + l.nom, {}, l.nom)} valeur={eur(l.c)} attrs={{ 'data-evente-fee': l.nom }}/>)}
          <Rangee titre={tr('evente.ench.total')} valeur={eur(frais.frais.totalC)} valeurForte/>
        </Groupe>
      ) : frais && frais.ko ? <p className="eauto-message" role="status" data-evente-frais-ko="">{frais.ko}</p> : null}
      <div className="eauto-pied-feuille">
        {!frais || frais.ko
          ? <Bouton variante="teinte" large indisponible={!!raison} raison={raison} onClick={voirFrais} attrs={{ 'data-evente-voir-frais': '' }}>{tr('evente.ench.voirFrais')}</Bouton>
          : <Bouton variante="plein" indisponible={!!raison} raison={raison} onClick={lancer} attrs={{ 'data-evente-lancer': '' }}>{tr('evente.ench.lancer')}</Bouton>}
      </div>
    </Feuille>
  );
}
