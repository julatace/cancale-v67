// ════════════════════════════════════════════════════════════════════════════
// eBAY · LES OUTILS POUR TOUS LES VENDEURS (22 déc. 2026, chantier `dropshipping-ecrans-22dec`)
// ════════════════════════════════════════════════════════════════════════════
// Une rubrique de l'onglet eBay (src/ebay/espace.js `outils`), rendue par l'app (`rendreEbay('outils')`) avec les commandes
// et les annonces lues par `lireEbayTous`. Chaque bloc REPREND sa règle, jamais recalculée ici :
//   · Niveau vendeur ......... src/ebay/protegerNiveau.js (action `niveauvendeur` + colis à poster, `limiteEnvoiEbay`) ;
//   · À surveiller ........... src/ebay/outilsPlus.js `aSurveiller` (date estimée d'eBay) + réponse « où est mon colis » ;
//   · Bénéfice par vente ..... src/ebay/beneficeVente.js (action `fraisventes` + coûts `coutslire`) ;
//   · En lot ................. n° de suivi (src/ebay/suivisLot.js, `expedier` une commande à la fois) ; stock et coûts
//                              (src/ebay/stockLot.js, `stocklot`, `coutsecrire`) — toujours SA confirmation ;
//   · Sécurité des produits .. GPSR (src/ebay/outilsPlus.js, `gpsrlire` / `gpsrecrire`) ;
//   · Déjà là ................ limites (`limites`), annonces qui dorment (`vrm:ebay-dormantes`), VeRO (section Santé) ;
//   · Dropshipping ........... l'interrupteur de la section, l'avertissement la première fois (src/ebay/DropshippingEbay.jsx).
// Trois états partout : en cours (« … ») · pas su (« — » + Réessayer) · valeur. Aucun appel réel n'est fait sans SON toucher.
// ════════════════════════════════════════════════════════════════════════════
import React, { useEffect, useMemo, useState } from 'react';
import { tr, monnaie, nombre, date as dateTr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Feuille, Interrupteur, Champ, Segmente } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { protegerNiveau } from './protegerNiveau.js';
import { jugerSuivis, lireFichierSuivis, etatPourSuivi, envoyable } from './suivisLot.js';
import { indexAnnonces, jugerStock, lireFichierStock, coutsDuFichier, envoyableStock } from './stockLot.js';
import { beneficeVente, totalBenefices } from './beneficeVente.js';
import { aSurveiller, reponseOuEstColis, manqueGpsr, ficheDeLArticle } from './outilsPlus.js';
import { FeuilleGpsr } from './FicheGpsr.jsx';
import { etatCommandeEbay } from '../../api/_lib/ebay-etat-commande.js';
import { limiteEnvoiEbay } from '../../api/_lib/ebay-a-expedier.js';
import { FAMILLES_NIV, useLu, ecrireEbay, LignePasSu, LigneEnCours, ChoixFichier, DS_VISIBLE, poserDsVisible } from './outilsCommun.jsx';
import { AvertissementDs } from './DropshippingEbay.jsx';
import './espace-ebay.css';

const eur = (v) => (v == null ? '—' : monnaie(v, 'EUR'));
const jour = (t) => (t ? dateTr(new Date(t).toISOString(), { day: 'numeric', month: 'short' }) : '—');
const moisParis = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }).slice(0, 7);
const etatDe = (o) => etatPourSuivi(o, etatCommandeEbay);
const titreCommande = (o) => (o && Array.isArray(o.lineItems) && o.lineItems[0] && o.lineItems[0].title) || (o && o.orderId) || '';
const pasSu = (x) => !x || x.ok === false;

// ── LE NIVEAU VENDEUR ────────────────────────────────────────────────────────────────────────────────────────────────
function BlocNiveau({ compte, headers, colis, onSection }) {
  const [lu, relire] = useLu('niveauvendeur', compte, headers);
  const p = useMemo(() => (lu && lu.ok !== false ? protegerNiveau({ niveau: lu.niveau, nonRecu: lu.nonRecu, nonConforme: lu.nonConforme, colis, limiteDe: limiteEnvoiEbay }) : null), [lu, colis]);
  return (
    <Groupe titre={tr('edso.niv.titre')} attrs={{ 'data-edso-bloc': 'niveau', 'data-n': p ? p.alertes.length : lu === undefined ? 'en-cours' : 'pas-su' }}>
      {lu === undefined ? <LigneEnCours/> : !p ? <LignePasSu onReessayer={relire}/> : !p.alertes.length
        ? <Rangee titre={tr('edso.niv.rien')} valeur={p.niveau ? tr('edso.niveau.' + p.niveau) : '—'} attrs={{ 'data-edso-niveau-sur': '' }}/>
        : p.alertes.map((a) => {
          const fam = FAMILLES_NIV.includes(a.famille) ? a.famille : 'autre';
          return (
            <Rangee key={a.sorte + a.cle} titre={tr('edso.niv.f.' + fam, { n: a.n != null ? a.n : '—' })} sousTitre={tr('edso.niv.g.' + fam)} sousLignes={2}
              valeur={a.depasse ? tr('edso.niv.depasse') : a.marge != null ? tr('edso.niv.marge', { n: Math.max(0, a.marge) }) : null} valeurForte={a.gravite === 'urgent'}
              fin={a.sorte === 'colis' ? 'chevron' : null} onClick={a.sorte === 'colis' ? () => onSection && onSection('ventes') : null}
              attrs={{ 'data-edso-alerte': a.famille, 'data-gravite': a.gravite, 'data-marge': a.marge == null ? '' : String(a.marge) }}/>
          );
        })}
    </Groupe>
  );
}

// ── À SURVEILLER : la date estimée par eBay ──────────────────────────────────────────────────────────────────────────
function BlocSurveiller({ compte, headers, commandes, confirm }) {
  const liste = useMemo(() => aSurveiller(commandes, { etatDe }), [commandes]);
  const [ouverte, setOuverte] = useState(null);
  return (
    <Groupe titre={tr('edso.sur.titre')} attrs={{ 'data-edso-bloc': 'surveiller', 'data-n': liste ? liste.length : 'pas-su' }}>
      {liste === null ? <LignePasSu/> : !liste.length ? <Rangee titre={tr('edso.sur.rien')} attrs={{ 'data-edso-sur-vide': '' }}/>
        : liste.slice(0, 30).map((x) => (
          <Rangee key={x.orderId} titre={titreCommande(x.o)} sousTitre={tr('edso.sur.e.' + x.etat)} valeur={jour(x.max)} valeurForte={x.etat === 'depassee' || x.etat === 'pas-envoyee'}
            fin="chevron" onClick={() => setOuverte(x)} attrs={{ 'data-edso-surveiller': x.orderId, 'data-etat': x.etat }}/>
        ))}
      {ouverte ? <FeuilleOuEstColis compte={compte} headers={headers} x={ouverte} confirm={confirm} onFermer={() => setOuverte(null)}/> : null}
    </Groupe>
  );
}
const lireReglageRR = () => { try { const v = localStorage.getItem('vrm_reponses_rapides'); return v ? JSON.parse(v) : null; } catch (_) { return null; } };
function FeuilleOuEstColis({ compte, headers, x, confirm, onFermer }) {
  const o = x.o;
  const [cmd] = useLu('commande', compte, headers, { orderId: x.orderId });
  const f = cmd && cmd.ok !== false && Array.isArray(cmd.fulfillments) ? cmd.fulfillments[0] : null;
  const suivi = f ? String(f.shipmentTrackingNumber || '') : '';
  const pseudo = (o && o.buyer && o.buyer.username) || '';
  const prete = useMemo(() => reponseOuEstColis({
    reglage: lireReglageRR(), vars: { pseudo, article: titreCommande(o) }, defaut: tr('edso.sur.defaut'),
    ligneSuivi: suivi ? tr('edso.sur.ligneSuivi', { n: suivi, t: String((f && f.shippingCarrierCode) || '') }) : '',
    ligneDate: x.max ? tr('edso.sur.ligneDate', { date: jour(x.max) }) : '',
  }), [o, pseudo, suivi, f, x.max]);
  const [texte, setTexte] = useState('');
  useEffect(() => { if (prete && !texte) setTexte(prete.texte); }, [prete]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [issue, setIssue] = useState('');
  return (
    <Feuille titre={tr('edso.sur.reponse')} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'ou-est' }}>
      <Groupe titre={titreCommande(o)}>
        <Rangee titre={tr('edso.sur.promise')} valeur={jour(x.max)}/>
        <Rangee titre={tr('edso.sur.suivi')} valeur={cmd === undefined ? '…' : suivi || '—'} attrs={{ 'data-edso-suivi': suivi || '—' }}/>
      </Groupe>
      <label className="edso-texte"><span className="n-champ-libelle">{tr('edso.sur.message')}</span>
        <textarea value={texte} onChange={(e) => setTexte(e.target.value)} rows={5} maxLength={2000} data-edso-reponse={prete && prete.sienne ? 'sienne' : 'defaut'}/></label>
      <div className="edso-actions">
        <Bouton variante="teinte" onClick={async () => { try { await navigator.clipboard.writeText(texte); setIssue(tr('edso.copie')); } catch (_) { setIssue(tr('edso.copieKo')); } }} attrs={{ 'data-edso-copier': '' }}>{tr('edso.copier')}</Bouton>
        <Bouton variante="plein" indisponible={!texte.trim()} onClick={async () => {
          if (!(await confirm({ title: tr('edso.sur.envoyerQ', { pseudo: pseudo || tr('edso.acheteur') }), desc: texte, ok: tr('edso.sur.envoyer'), cancel: tr('edso.annuler') }))) return;
          const r = await ecrireEbay('messageacheteur', { orderId: x.orderId, subject: tr('edso.sur.objet'), body: texte, confirme: true }, compte, headers);
          setIssue(r && r.ok !== false ? tr('edso.sur.envoye') : (r && r.error) || tr('edso.refus'));
        }} attrs={{ 'data-edso-envoyer': '' }}>{tr('edso.sur.envoyer')}</Bouton>
      </div>
      {issue ? <p className="edso-issue" role="status">{issue}</p> : null}
      <Pourquoi>{tr('edso.sur.pourquoi')}</Pourquoi>
    </Feuille>
  );
}

// ── LE BÉNÉFICE PAR VENTE ────────────────────────────────────────────────────────────────────────────────────────────
function BlocBenefice({ compte, headers, commandes }) {
  const [mois, setMois] = useState(moisParis());
  const [frais, relireF] = useLu('fraisventes', compte, headers, { mois });
  const [couts, relireC] = useLu('coutslire', compte, headers, { tout: true });
  const [tout, setTout] = useState(false);
  const lignes = useMemo(() => {
    if (pasSu(frais) || pasSu(couts) || !Array.isArray(commandes)) return null;
    const parId = new Map(commandes.filter((o) => o && o.orderId).map((o) => [String(o.orderId), o]));
    return (frais.lignes || []).filter((f) => f && f.orderId).map((f) => ({ ...beneficeVente(f, parId.get(String(f.orderId)) || null, couts.articles || {}), titre: titreCommande(parId.get(String(f.orderId))) || f.orderId }));
  }, [frais, couts, commandes]);
  const t = lignes ? totalBenefices(lignes) : null;
  const m0 = moisParis(), mPrec = moisParis(Date.now() - 32 * 86400000);
  return (
    <Groupe titre={tr('edso.ben.titre')} attrs={{ 'data-edso-bloc': 'benefice', 'data-n': lignes ? lignes.length : 'pas-su' }}>
      <div className="edso-segment"><Segmente libelle={tr('edso.ben.mois')} valeur={mois} onChange={setMois} options={[{ valeur: m0, libelle: tr('edso.ben.ceMois') }, { valeur: mPrec, libelle: tr('edso.ben.moisPrec') }]}/></div>
      {frais === undefined || couts === undefined ? <LigneEnCours/> : !lignes ? <LignePasSu onReessayer={() => { relireF(); relireC(); }}/> : <>
        <Rangee titre={tr(t.partiel ? 'edso.ben.totalPartiel' : t.total === 1 ? 'edso.ben.total1' : 'edso.ben.total', { n: t.connues, total: t.total })} valeur={eur(t.benefice)} valeurForte
          attrs={{ 'data-edso-total': t.benefice == null ? '—' : String(t.benefice), 'data-connues': t.connues, 'data-sur': t.total }}/>
        {!lignes.length ? <Rangee titre={tr('edso.ben.aucune')}/> : (tout ? lignes : lignes.slice(0, 8)).map((l) => (
          <Rangee key={l.orderId} titre={l.titre} sousTitre={l.benefice != null ? tr('edso.ben.detail', { recu: eur(l.recu), cout: eur(l.cout), port: eur(l.port) }) : tr('edso.ben.r.' + (l.raison || 'frais'))}
            valeur={eur(l.benefice)} attrs={{ 'data-edso-benef': l.orderId, 'data-benef': l.benefice == null ? '—' : String(l.benefice), 'data-raison': l.raison || '' }}/>
        ))}
        {lignes.length > 8 ? <Rangee titre={tr(tout ? 'edso.moins' : 'edso.toutVoir', { n: lignes.length })} fin="chevron" onClick={() => setTout((v) => !v)}/> : null}
      </>}
    </Groupe>
  );
}

// ── EN LOT : n° de suivi, stock et coûts ─────────────────────────────────────────────────────────────────────────────
function FeuilleSuivisLot({ compte, headers, commandes, confirm, onFermer }) {
  const [carriers] = useLu('transporteurs', compte, headers);
  const [pris, relirePris] = useLu('suivispris', compte, headers);
  const [lu, setLu] = useState(null);
  const [envoi, setEnvoi] = useState(null);
  const ctx = useMemo(() => ({
    commandes: Array.isArray(commandes) ? new Map(commandes.filter((o) => o && o.orderId).map((o) => [String(o.orderId), { etat: etatDe(o), suivis: [] }])) : null,
    transporteurs: carriers && carriers.ok !== false && Array.isArray(carriers.carriers) ? new Set(carriers.carriers.map((c) => c.code)) : null,
    dejaEnvoyes: pris && pris.ok !== false ? new Map(Object.entries(pris.n || {})) : null,
  }), [commandes, carriers, pris]);
  const j = useMemo(() => (lu && !lu.manque.length ? jugerSuivis(lu.lignes, ctx) : null), [lu, ctx]);
  const prets = j ? j.lignes.filter((l) => envoyable(l.verdict)) : [];
  const envoyer = async () => {
    if (!(await confirm({ title: tr('edso.lot.suivi.q', { n: prets.length }), desc: tr('edso.lot.suivi.qd'), ok: tr('edso.lot.envoyer'), cancel: tr('edso.annuler') }))) return;
    const faits = [], refus = [];
    for (let i = 0; i < prets.length; i++) {
      setEnvoi({ en: i + 1, total: prets.length });
      const l = prets[i];
      const r = await ecrireEbay('expedier', { orderId: l.orderId, trackingNumber: l.numero, shippingCarrierCode: l.transporteur, confirme: true }, compte, headers);
      if (r && r.ok !== false) faits.push(l.orderId);
      else { refus.push({ orderId: l.orderId, texte: (r && r.error) || tr('edso.refus') }); if (r && r.reason === 'incertain') break; }
    }
    setEnvoi({ faits, refus }); relirePris();
  };
  return (
    <Feuille titre={tr('edso.lot.suivi')} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'suivis' }}>
      <p className="edso-phrase">{tr('edso.lot.suivi.phrase')}</p>
      <div className="edso-actions"><ChoixFichier onTexte={(t) => { setEnvoi(null); setLu(lireFichierSuivis(t)); }}/></div>
      {lu && lu.manque.length ? <Rangee titre={tr('edso.lot.manque', { liste: lu.manque.map((m) => tr('edso.col.' + m)).join(', ') })} attrs={{ 'data-edso-manque': lu.manque.join(',') }}/> : null}
      {j ? <Groupe titre={tr('edso.lot.lu', { n: j.lignes.length })} attrs={{ 'data-edso-suivis-prets': j.prets, 'data-edso-suivis-refuses': j.refuses }}>
        <Rangee titre={tr('edso.lot.prets')} valeur={nombre(j.prets)} valeurForte/>
        {j.lignes.filter((l) => !envoyable(l.verdict) && l.verdict !== 'vide').slice(0, 50).map((l) => (
          <Rangee key={l._ligne + l.orderId} titre={tr('edso.lot.ligne', { n: l._ligne, cmd: l.orderId || '—' })} sousTitre={tr('edso.lot.v.' + l.verdict)} attrs={{ 'data-edso-verdict': l.verdict }}/>
        ))}
        {j.sansJournal ? <Rangee titre={tr('edso.lot.sansJournal')} valeur="—"/> : null}
      </Groupe> : null}
      {envoi && envoi.faits ? <Rangee titre={tr('edso.lot.bilan', { n: envoi.faits.length, r: envoi.refus.length })} attrs={{ 'data-edso-bilan': envoi.faits.length + '/' + envoi.refus.length }}/> : null}
      {envoi && envoi.refus ? envoi.refus.map((r) => <Rangee key={r.orderId} titre={r.orderId} sousTitre={r.texte} sousLignes={2}/>) : null}
      {j && prets.length && !(envoi && envoi.faits) ? <div className="edso-actions"><Bouton variante="plein" chargement={!!(envoi && envoi.en)} onClick={envoyer} attrs={{ 'data-edso-envoyer-suivis': prets.length }}>{envoi && envoi.en ? tr('edso.lot.en', { n: envoi.en, total: envoi.total }) : tr('edso.lot.envoyerN', { n: prets.length })}</Bouton></div> : null}
    </Feuille>
  );
}
function FeuilleStockLot({ compte, headers, annonces, confirm, onFermer }) {
  const [rup] = useLu('rupture', compte, headers);
  const [lu, setLu] = useState(null);
  const [bilan, setBilan] = useState(null);
  const index = useMemo(() => indexAnnonces(annonces || []), [annonces]);
  const j = useMemo(() => (lu && !lu.manque.length ? jugerStock(lu.lignes, { index, rupture: rup && rup.ok !== false ? rup.rupture : null }) : null), [lu, index, rup]);
  const c = useMemo(() => (lu ? coutsDuFichier(lu.lignes) : null), [lu]);
  const nCouts = c ? Object.keys(c.couts).length : 0;
  const envoyer = async () => {
    const n = j ? j.aEnvoyer.length : 0;
    if (!(await confirm({ title: tr('edso.lot.stock.q', { n, c: nCouts }), desc: tr('edso.lot.stock.qd'), ok: tr('edso.lot.envoyer'), cancel: tr('edso.annuler') }))) return;
    const out = { faits: 0, refus: [], couts: null };
    let reste = j.aEnvoyer;
    while (reste.length) {
      const r = await ecrireEbay('stocklot', { lignes: reste, confirme: true }, compte, headers);
      if (!r || !Array.isArray(r.faits)) { out.refus.push({ cle: '—', texte: (r && r.error) || tr('edso.refus') }); break; }
      out.faits += r.faits.length; out.refus.push(...(r.refuses || []).map((x) => ({ cle: x.sku || x.itemId, texte: tr('edso.lot.r.' + (['rupture-eteinte', 'rupture-pas-su'].includes(x.raison) ? x.raison : 'refus')) })));
      if (r.ok === false) { out.refus.push({ cle: '—', texte: r.error || tr('edso.refus') }); break; }
      reste = Array.isArray(r.reste) ? r.reste : [];
    }
    if (nCouts) { const w = await ecrireEbay('coutsecrire', { modifs: c.couts }, compte, headers); out.couts = w && w.ok !== false ? nCouts : 0; }
    setBilan(out);
  };
  return (
    <Feuille titre={tr('edso.lot.stock')} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'stock' }}>
      <p className="edso-phrase">{tr('edso.lot.stock.phrase')}</p>
      <div className="edso-actions"><ChoixFichier onTexte={(t) => { setBilan(null); setLu(lireFichierStock(t)); }}/></div>
      <Rangee titre={tr('edso.lot.rupture')} valeur={rup === undefined ? '…' : pasSu(rup) || rup.rupture == null ? '—' : tr(rup.rupture ? 'edso.oui' : 'edso.non')} attrs={{ 'data-edso-rupture': rup && rup.ok !== false ? String(rup.rupture) : 'pas-su' }}/>
      {lu && lu.manque.length ? <Rangee titre={tr('edso.lot.manque', { liste: lu.manque.map((m) => tr('edso.col.' + m)).join(', ') })}/> : null}
      {j ? <Groupe titre={tr('edso.lot.lu', { n: j.lignes.length })} attrs={{ 'data-edso-stock-envoi': j.aEnvoyer.length, 'data-edso-couts': nCouts }}>
        <Rangee titre={tr('edso.lot.aChanger')} valeur={nombre(j.aEnvoyer.length)} valeurForte/>
        <Rangee titre={tr('edso.lot.coutsLus')} valeur={nombre(nCouts)}/>
        {j.lignes.filter((l) => !envoyableStock(l.verdict) && l.verdict !== 'inchange' && l.verdict !== 'vide').slice(0, 50).map((l, k) => (
          <Rangee key={k} titre={l.sku || l.itemId} sousTitre={tr('edso.lot.s.' + l.verdict)} attrs={{ 'data-edso-verdict-stock': l.verdict }}/>
        ))}
      </Groupe> : null}
      {bilan ? <Rangee titre={tr('edso.lot.stock.bilan', { n: bilan.faits, r: bilan.refus.length, c: bilan.couts == null ? 0 : bilan.couts })} attrs={{ 'data-edso-bilan-stock': bilan.faits }}/> : null}
      {bilan ? bilan.refus.slice(0, 30).map((r, k) => <Rangee key={k} titre={r.cle} sousTitre={r.texte}/>) : null}
      {j && (j.aEnvoyer.length || nCouts) && !bilan ? <div className="edso-actions"><Bouton variante="plein" onClick={envoyer} attrs={{ 'data-edso-envoyer-stock': j.aEnvoyer.length }}>{tr('edso.lot.envoyerN', { n: j.aEnvoyer.length + nCouts })}</Bouton></div> : null}
    </Feuille>
  );
}

// ── GPSR ─ (la fiche : src/ebay/FicheGpsr.jsx, partagée avec le récapitulatif de publication)
function BlocGpsr({ compte, headers }) {
  const [lu, relire, poser] = useLu('gpsrlire', compte, headers);
  const [ouverte, setOuverte] = useState(null);
  const def = lu && lu.ok !== false ? ficheDeLArticle(lu, '') : undefined;
  const manque = def ? manqueGpsr(def) : null;
  return (
    <Groupe titre={tr('edso.gpsr.titre')} attrs={{ 'data-edso-bloc': 'gpsr', 'data-etat': lu === undefined ? 'en-cours' : pasSu(lu) ? 'pas-su' : !def ? 'absente' : manque.length ? 'incomplete' : 'complete' }}>
      {lu === undefined ? <LigneEnCours/> : pasSu(lu) ? <LignePasSu onReessayer={relire}/> : <>
        <Rangee titre={def ? def.nom : tr('edso.gpsr.aucune')} sousTitre={!def ? tr('edso.gpsr.aucuneSous') : manque.length ? tr('edso.gpsr.manqueN', { n: manque.length }) : tr('edso.gpsr.prete')}
          valeur={def ? tr(manque.length ? 'edso.gpsr.aCompleter' : 'edso.gpsr.ok') : tr('edso.gpsr.creer')} valeurForte={!def || manque.length > 0} fin="chevron" onClick={() => setOuverte(def || 'neuve')} attrs={{ 'data-edso-gpsr': def ? def.id : 'aucune' }}/>
        {(lu.fiches || []).filter((x) => x && (!def || x.id !== def.id)).map((x) => <Rangee key={x.id} titre={x.nom} valeur={tr(manqueGpsr(x).length ? 'edso.gpsr.aCompleter' : 'edso.gpsr.ok')} fin="chevron" onClick={() => setOuverte(x)}/>)}
        {def ? <Rangee titre={tr('edso.gpsr.autre')} fin="chevron" onClick={() => setOuverte('neuve')} attrs={{ 'data-edso-gpsr-autre': '' }}/> : null}
      </>}
      {ouverte ? <FeuilleGpsr compte={compte} headers={headers} fiche={ouverte === 'neuve' ? null : ouverte} onRangee={poser} onFermer={() => setOuverte(null)}/> : null}
    </Groupe>
  );
}

// ── DÉJÀ LÀ : limites, annonces qui dorment, VeRO ────────────────────────────────────────────────────────────────────
function BlocLies({ compte, headers, annonces, onSection }) {
  const [lim, relire] = useLu('limites', compte, headers);
  const n = Array.isArray(annonces) ? annonces.length : null;
  const valLim = lim === undefined ? '…' : pasSu(lim) ? '—' : lim.quantite != null ? tr('edso.lim.val', { n: nombre(lim.quantite) }) : '—';
  return (
    <Groupe titre={tr('edso.lies.titre')} attrs={{ 'data-edso-bloc': 'lies' }}>
      <Rangee titre={tr('edso.lim.titre')} sousTitre={lim && lim.ok !== false ? tr('edso.lim.sous', { n: n == null ? '—' : nombre(n), m: lim.montant != null ? monnaie(lim.montant, lim.devise || 'EUR') : '—' }) : ''}
        valeur={valLim} fin={pasSu(lim) && lim !== undefined ? 'chevron' : null} onClick={pasSu(lim) && lim !== undefined ? relire : null}
        attrs={{ 'data-edso-limites': lim && lim.ok !== false && lim.quantite != null ? String(lim.quantite) : '—', 'data-en-ligne': n == null ? '—' : String(n) }}/>
      <Rangee titre={tr('edso.dorm.titre')} fin="chevron" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:ebay-dormantes', { detail: { vue: 'dormantes' } })); } catch (_) {} }} attrs={{ 'data-edso-lie': 'dormantes' }}/>
      <Rangee titre={tr('edso.vero.titre')} fin="chevron" onClick={() => onSection && onSection('sante')} attrs={{ 'data-edso-lie': 'sante' }}/>
    </Groupe>
  );
}

// ── LA SECTION DROPSHIPPING : l'interrupteur, l'avertissement la première fois ───────────────────────────────────────
function BlocDropshipping({ compte, headers, onSection }) {
  const [ds, relire, poser] = useLu('dslire', compte, headers);
  const [avert, setAvert] = useState(false);
  const actif = ds && ds.ok !== false ? ds.actif === true : null;
  useEffect(() => { if (actif != null) poserDsVisible(actif || (ds.fournisseurs || []).length > 0); }, [actif]);   // eslint-disable-line react-hooks/exhaustive-deps
  const basculer = async (v) => {
    if (v && !(ds && ds.avertiLe)) { setAvert(true); return; }
    const r = await ecrireEbay('dsecrire', { op: 'actif', actif: !!v, avertiVu: true }, compte, headers);
    if (r && r.ok !== false) { poser(r); poserDsVisible(!!v); }
  };
  return (
    <Groupe titre={tr('edso.ds.titre')} attrs={{ 'data-edso-bloc': 'dropshipping', 'data-actif': actif == null ? 'pas-su' : String(actif) }}>
      {ds === undefined ? <LigneEnCours/> : actif == null ? <LignePasSu onReessayer={relire}/> : <>
        <Rangee titre={tr('edso.ds.section')} sousTitre={tr('edso.ds.sous')} interrupteur={<Interrupteur actif={actif} libelle={tr('edso.ds.section')} onChange={basculer} attrs={{ 'data-edso-ds-interrupteur': '' }}/>}/>
        {actif ? <Rangee titre={tr('edso.ds.ouvrir')} fin="chevron" onClick={() => onSection && onSection('dropshipping')} attrs={{ 'data-edso-ds-ouvrir': '' }}/> : null}
      </>}
      {avert ? <AvertissementDs onFermer={() => setAvert(false)} onAccepter={async () => {
        const r = await ecrireEbay('dsecrire', { op: 'actif', actif: true, avertiVu: true }, compte, headers);
        if (r && r.ok !== false) { poser(r); poserDsVisible(true); setAvert(false); }
      }}/> : null}
    </Groupe>
  );
}

export default function OutilsEbay({ compte = 'principal', headers, commandes = null, colis = null, lireAnnonces = null, onSection, confirm }) {
  const [annonces, setAnnonces] = useState(undefined);
  useEffect(() => { let stop = false; if (!lireAnnonces) { setAnnonces(null); return undefined; }
    Promise.resolve(lireAnnonces()).then((lu) => { if (stop) return; setAnnonces(lu && Array.isArray(lu.items) && !(lu.illisibles || []).some((c) => (c && c.ref) === compte) ? lu.items.filter((x) => x && (x._compte || 'principal') === compte) : null); }, () => { if (!stop) setAnnonces(null); });
    return () => { stop = true; }; }, [compte, !!lireAnnonces]);   // eslint-disable-line react-hooks/exhaustive-deps -- une lecture par compte, pas à chaque rendu de l'app
  const [feuille, setFeuille] = useState(null);
  const conf = confirm || (async () => true);
  return (
    <div className="edso" data-edso="outils" data-ds-visible={DS_VISIBLE() ? '1' : '0'}>
      <BlocNiveau compte={compte} headers={headers} colis={colis} onSection={onSection}/>
      <BlocSurveiller compte={compte} headers={headers} commandes={commandes} confirm={conf}/>
      <BlocBenefice compte={compte} headers={headers} commandes={commandes}/>
      <Groupe titre={tr('edso.lot.titre')} attrs={{ 'data-edso-bloc': 'lot' }}>
        <Rangee titre={tr('edso.lot.suivi')} sousTitre={tr('edso.lot.suivi.sous')} fin="chevron" onClick={() => setFeuille('suivis')} attrs={{ 'data-edso-ouvrir': 'suivis' }}/>
        <Rangee titre={tr('edso.lot.stock')} sousTitre={tr('edso.lot.stock.sous')} fin="chevron" onClick={() => setFeuille('stock')} attrs={{ 'data-edso-ouvrir': 'stock' }}/>
      </Groupe>
      <BlocGpsr compte={compte} headers={headers}/>
      <BlocLies compte={compte} headers={headers} annonces={annonces} onSection={onSection}/>
      <BlocDropshipping compte={compte} headers={headers} onSection={onSection}/>
      {feuille === 'suivis' ? <FeuilleSuivisLot compte={compte} headers={headers} commandes={commandes} confirm={conf} onFermer={() => setFeuille(null)}/> : null}
      {feuille === 'stock' ? <FeuilleStockLot compte={compte} headers={headers} annonces={annonces} confirm={conf} onFermer={() => setFeuille(null)}/> : null}
    </div>
  );
}
