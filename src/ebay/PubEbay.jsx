// ════════════════════════════════════════════════════════════════════════════
//  eBAY → PROMOTION → « La pub rapporte-t-elle ? » (9 déc. 2026, lot ebay-instantane, partie 2)
// ════════════════════════════════════════════════════════════════════════════
// Par annonce sponsorisée : ventes ATTRIBUÉES (un frais de pub lu dans les versements = la preuve, commande par
// commande — api/_lib/ebay-pub.js), frais de pub, argent reçu, bénéfice après pub (prix d'achat par IDENTITÉ,
// fourni par l'app via `achatDe(itemId, sku)` ; jamais deviné). Trois états partout : `undefined` lecture · `null`
// pas su (« — » + la raison + Réessayer) · la valeur. Un total partiel montre sa couverture (« sur N ») et le
// manque NOMMÉ. Arrêter une campagne : SON toucher, confirmé, puis relu chez eBay (« arrêtée » seulement si eBay
// dit PAUSED). Tout texte par tr() (epub.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useState } from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { PRIX_PRO_CENTIMES } from '../../api/_lib/plan-offres.js';   // (24 déc., ebay-finitions2, point 42) le prix de l'offre, lu
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton, Pourquoi } from '../natif/index.js';
import { usePasLu } from './PasLuUneFois.jsx';

const eur = (v) => (v == null || !Number.isFinite(Number(v)) ? '—' : monnaie(Number(v), 'EUR'));

// Le bénéfice après pub d'UNE annonce (PUR, exécuté par l'audit) :
//   null ⇒ pas su (et pourquoi : 'aucune' vente, 'averifier' panier/remboursement, 'plusieurs' ventes d'une annonce
//   à quantité, 'achat' prix d'achat pas saisi) ; sinon recu − achat.
export function beneficeAnnonce(l, achat) {
  if (!l || !l.ventes) return { v: null, manque: 'aucune' };
  if (l.aVerifier > 0 || l.recu == null) return { v: null, manque: 'averifier' };
  if (l.sures !== 1) return { v: null, manque: 'plusieurs' };
  if (achat == null || !Number.isFinite(Number(achat))) return { v: null, manque: 'achat' };
  return { v: Math.round((l.recu - Number(achat)) * 100) / 100, manque: '' };
}

// Le total (PUR) : somme de ce qu'on connaît, la couverture à côté, le manque nommé (CLAUDE.md §5 « Les chiffres »).
export function totalPub(annonces, achatDe) {
  let ventes = 0, pub = 0, benef = 0, connues = 0, pubFermee = false;
  const manques = { achat: 0, averifier: 0, plusieurs: 0 };
  for (const l of (annonces || [])) {
    ventes += l.ventes || 0;
    if (l.pub == null && l.ventes) pubFermee = true;   // (23 déc., ebay-huit) somme fermée par le serveur (9,99 €) : jamais 0
    pub = Math.round((pub + (l.pub || 0)) * 100) / 100;
    if (!l.ventes) continue;
    const b = beneficeAnnonce(l, achatDe ? achatDe(l.listingId, l.sku) : null);
    if (b.v != null) { benef = Math.round((benef + b.v) * 100) / 100; connues += l.ventes; } else if (manques[b.manque] != null) manques[b.manque] += l.ventes;
  }
  return { ventes, pub: pubFermee ? null : pub, benefice: connues ? benef : null, connues, manques };
}

export default function PubEbay({ compte = 'principal', headers, confirm, achatDe = null }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const [lu, setLu] = useState(undefined);
  const [envoi, setEnvoi] = useState('');
  const [message, setMessage] = useState('');
  const lire = useCallback(async () => {
    let r;
    try { r = await appelerEbay('pubrapport', corpsCompte, headers); }
    catch (e) { r = { ok: false, error: e.message || '', reason: e.reason || '' }; }
    setLu(r);
  }, [compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setLu(undefined); lire(); }, [lire]);

  const arreter = async (c) => {
    if (envoi) return;
    const ok = confirm ? await confirm({ title: tr('epub.arreter.titre', { nom: c.nom || c.id }), desc: tr('epub.arreter.desc'), ok: tr('epub.arreter.ok'), cancel: tr('epub.annuler') }) : false;
    if (!ok) return;
    setEnvoi(c.id); setMessage('');
    try {
      const r = await appelerEbay('pubarreter', { ...corpsCompte, campaignId: c.id, confirme: true }, headers, { write: true });
      setMessage(tr(r.relu ? 'epub.arrete.fait' : 'epub.arrete.envoye'));
    } catch (e) { setMessage(e.message || tr('epub.erreur')); }
    setEnvoi('');
    await lire();
  };

  const enTete = usePasLu('pub', lu !== undefined && (!lu || lu.ok !== true), (lu && lu.error) || '');   // (19 déc.) « pas lu » dit une fois en tête
  if (lu === undefined) {
    return <Groupe titre={tr('epub.titre')} attrs={{ 'data-pub-etat': 'lecture' }}><Rangee titre={tr('epub.lecture')} valeur="—"/></Groupe>;
  }
  if (!lu || lu.ok !== true) {
    const scope = lu && (lu.reason === 'scope');
    return (
      <Groupe titre={tr('epub.titre')} attrs={{ 'data-pub-etat': 'panne' }}>
        <Rangee titre={enTete ? tr('plu.voir') : tr(scope ? 'epub.scope' : 'epub.panne')} sousTitre={enTete ? '' : (lu && lu.error) || ''} sousLignes={2} valeur="—"/>
        <div style={{ padding: '8px 16px 12px' }}>
          <Bouton variante="teinte" onClick={() => { setLu(undefined); return lire(); }} attrs={{ 'data-pub-reessayer': '' }}>{tr('epub.reessayer')}</Bouton>
        </div>
      </Groupe>
    );
  }

  const annonces = Array.isArray(lu.annonces) ? lu.annonces : [];
  const campagnes = (Array.isArray(lu.campagnes) ? lu.campagnes : []).filter((c) => c.statut === 'RUNNING');
  const t = totalPub(annonces, achatDe);
  const couverture = t.ventes
    ? tr('epub.couverture', { k: t.connues, n: t.ventes })
    : '';
  const manque = [
    t.manques.achat ? tr('epub.manque.achat', { n: t.manques.achat }) : '',
    t.manques.averifier ? tr('epub.manque.averifier', { n: t.manques.averifier }) : '',
    t.manques.plusieurs ? tr('epub.manque.plusieurs', { n: t.manques.plusieurs }) : '',
  ].filter(Boolean).join(' · ');
  const pied = tr(lu.complet === false ? 'epub.pied.partiel' : 'epub.pied');

  return (
    <>
      <Groupe titre={tr('epub.titre')} pied={pied} attrs={{ 'data-pub-etat': 'lu', 'data-pub-complet': lu.complet === false ? '0' : '1' }}>
        <Rangee titre={tr('epub.ventes')} valeur={String(t.ventes)} attrs={{ 'data-pub-ventes': String(t.ventes) }}/>
        <Rangee titre={tr('epub.frais')} valeur={(lu.complet === false ? tr('epub.aumoins') + ' ' : '') + eur(t.pub)} attrs={{ 'data-pub-frais': String(t.pub) }}/>
        <Rangee titre={tr('epub.benefice')} sousTitre={[couverture, manque].filter(Boolean).join(' · ')} sousLignes={2}
          valeur={t.benefice == null ? '—' : eur(t.benefice)} valeurForte
          attrs={{ 'data-pub-benefice': t.benefice == null ? '' : String(t.benefice), 'data-pub-connues': String(t.connues) }}/>
        {lu.sansAnnonce && lu.sansAnnonce.n
          ? <Rangee titre={tr('epub.sansannonce', { n: lu.sansAnnonce.n })} valeur={eur(lu.sansAnnonce.total)} attrs={{ 'data-pub-sansannonce': String(lu.sansAnnonce.n) }}/>
          : null}
        {lu.montantsFermes ? <Rangee titre={tr('ebs.pub.fermes')} sousTitre={tr('ebs.pub.fermes.aide', { prix: monnaie(PRIX_PRO_CENTIMES / 100, 'EUR') })} sousLignes={2} valeur="—" attrs={{ 'data-pub-fermes': '1' }}/> : null}
        {lu.autreDevise ? <Rangee titre={tr('epub.autredevise', { n: lu.autreDevise })} valeur="—" attrs={{ 'data-pub-autredevise': String(lu.autreDevise) }}/> : null}
      </Groupe>

      <Groupe titre={tr('epub.parannonce')} attrs={{ 'data-pub-annonces': String(annonces.length) }}>
        {annonces.length === 0 ? <Rangee titre={tr('epub.aucune')}/> : null}
        {annonces.slice(0, 60).map((l) => {
          const b = beneficeAnnonce(l, achatDe ? achatDe(l.listingId, l.sku) : null);
          const sous = [
            l.ventes ? tr('epub.l.ventes', { n: l.ventes }) : tr('epub.l.aucune'),
            l.ventes ? tr('epub.l.pub', { m: eur(l.pub) }) : '',
            l.sponsorisee ? (l.taux != null ? tr('epub.l.taux', { t: String(l.taux).replace('.', ',') }) : '') : tr('epub.l.plus'),
            b.v == null ? (b.manque === 'achat' ? tr('epub.l.manque.achat') : b.manque === 'averifier' ? tr('epub.l.manque.averifier') : b.manque === 'plusieurs' ? tr('epub.l.manque.plusieurs') : '') : '',
          ].filter(Boolean).join(' · ');
          return (
            <Rangee key={l.listingId} titre={l.titre || tr('epub.l.annonce', { id: l.listingId })} sousTitre={sous} sousLignes={2}
              valeur={b.v == null ? '—' : eur(b.v)}
              attrs={{ 'data-pub-annonce': l.listingId, 'data-pub-benef': b.v == null ? '' : String(b.v), 'data-pub-manque': b.manque || '' }}/>
          );
        })}
      </Groupe>

      {campagnes.length ? (
        <Groupe titre={tr('epub.campagnes')} attrs={{ 'data-pub-campagnes': String(campagnes.length) }}>
          {campagnes.map((c) => (
            <Rangee key={c.id} titre={c.nom || c.id} sousTitre={c.taux != null ? tr('epub.l.taux', { t: String(c.taux).replace('.', ',') }) : ''}
              fin={<Bouton variante="teinte" chargement={envoi === c.id} indisponible={!!envoi && envoi !== c.id} onClick={() => arreter(c)} attrs={{ 'data-pub-arreter': c.id }}>{tr('epub.arreter')}</Bouton>}/>
          ))}
        </Groupe>
      ) : null}
      {message ? <p className="vrm-aide" role="status" data-pub-message="" style={{ margin: '0 16px 8px', fontSize: 13 }}>{message}</p> : null}
      <div style={{ padding: '0 16px 12px' }}><Pourquoi>{tr('epub.pourquoi')}</Pourquoi></div>
    </>
  );
}
