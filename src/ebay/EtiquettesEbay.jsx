// ════════════════════════════════════════════════════════════════════════════
//  eBAY › ÉTIQUETTES (22 déc. soir, lot ebay-fini) — l'écran qui manquait à la route `etiq*` (lot ebay-poli)
// ════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « elle peut acheter, mais si le vendeur a renseigné qu'il voulait l'acheter ».
//   · Page « Étiquettes » (Paramètres → eBay) : le réglage « Acheter mes étiquettes depuis VRM », ÉTEINT par défaut,
//     allumé seulement après SA confirmation ; l'adresse de départ ; le colis (poids, taille). Rien n'est rempli à sa place.
//   · Feuille `AchatEtiquetteEbay` (une commande à envoyer) : « Voir les prix » (devis d'eBay, rien acheté) → SON tarif →
//     « Acheter et imprimer · prix exact » confirmé → PDF relu chez eBay et imprimé. Le serveur refait chaque garde
//     (prix vu = prix du devis, double achat, achat incertain) : api/_lib/ebay-etiquette-achat.js.
//   · Doc officielle (lue le 22 déc. 2026) : l'API Logistics est « Limited Release », réservée aux applications approuvées
//     par eBay (https://developer.ebay.com/develop/api/sell/logistics_api). Tant qu'eBay n'a pas ouvert ce droit à VRM, un
//     refus est dit en une phrase et le toucher « Sur eBay » ouvre la page d'expédition de CETTE commande.
// §2.8 tenu : livraison gérée par eBay ⇒ rien à acheter (dit) ; jamais « livraison gratuite ». Textes : tr() (efi.etq.*).
// ════════════════════════════════════════════════════════════════════════════
import React, { useCallback, useEffect, useState } from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Groupe, Rangee, Bouton, Feuille, Champ, Segmente } from '../natif/index.js';
import './automatismes.css';

export const DOC_LOGISTICS = 'https://developer.ebay.com/develop/api/sell/logistics_api';
const PAYS = ['FR', 'DE', 'IT', 'ES', 'GB', 'BE'];
const eur = (c, dev = 'EUR') => (Number.isInteger(c) ? monnaie(c / 100, dev || 'EUR') : '—');
const pageExpedition = (domaine, orderId) => `https://${domaine || 'www.ebay.fr'}/sh/ord/details?orderid=${encodeURIComponent(String(orderId || ''))}`;

export default function EtiquettesEbay({ compte = 'principal', headers, confirm, domaine = 'www.ebay.fr' }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const [etat, setEtat] = useState(undefined);        // undefined en cours · { ok:false } pas su · la lecture
  const [depart, setDepart] = useState(null);
  const [colis, setColis] = useState(null);
  const [message, setMessage] = useState('');
  const poser = (r) => { setEtat(r); if (r && r.ok && r.reglage) { setDepart({ ...r.reglage.depart }); setColis({ ...r.reglage.colis }); } };
  const lire = useCallback(async () => {
    let r; try { r = await appelerEbay('etiqlire', corpsCompte, headers); } catch (e) { r = { ok: false, error: e.message }; }
    poser(r);
  }, [compte, headers]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setEtat(undefined); lire(); }, [lire]);

  if (etat === undefined) return <div className="eauto" data-efi-etq="lecture"><Groupe titre={tr('efi.etq.titre')}><Rangee titre={tr('evente.lecture')}/></Groupe></div>;
  // (29 déc., reglages-vinted) Une réponse « ok » sans réglage (route d'une autre version) est un « pas su », jamais un écran en erreur.
  if (!etat || !etat.ok || !etat.reglage) return (
    <div className="eauto" data-efi-etq="panne">
      <Groupe titre={tr('efi.etq.titre')}><Rangee titre={tr('efi.etq.passu')} sousTitre={(etat && etat.error) || ''} sousLignes={2}/></Groupe>
      <Bouton variante="teinte" onClick={() => { setEtat(undefined); return lire(); }} attrs={{ 'data-efi-etq-reessayer': '' }}>{tr('evente.reessayer')}</Bouton>
    </div>
  );
  const r = etat.reglage;
  const manques = etat.manques || [];
  const regler = async (corps) => {
    try { const x = await appelerEbay('etiqregler', { ...corpsCompte, ...corps }, headers, { write: true }); poser(x); setMessage(''); return true; }
    catch (e) { setMessage(e.message || tr('eauto.erreur')); return false; }
  };
  const basculer = async (v) => {
    if (v && confirm) {
      const ok = await confirm({ title: tr('efi.etq.conf.titre'), desc: tr('efi.etq.conf.desc'), ok: tr('efi.etq.conf.ok') });
      if (!ok) return;
    }
    await regler({ actif: !!v });
  };
  const nbre = (v) => { const t = String(v == null ? '' : v).replace(',', '.').trim(); const n = Number(t); return t && Number.isFinite(n) && n > 0 ? n : null; };
  const changeD = (k) => (v) => setDepart((d) => ({ ...d, [k]: v }));
  const changeC = (k) => (v) => setColis((c) => ({ ...c, [k]: v }));
  const enregistrer = async () => {
    const ok = await regler({ depart, colis: { kg: nbre(colis.kg), longueur: nbre(colis.longueur), largeur: nbre(colis.largeur), hauteur: nbre(colis.hauteur) } });
    return ok ? tr('efi.etq.enregistre') : '';
  };
  const d = depart || {}, c = colis || {};
  return (
    <div className="eauto" data-efi-etq="pret" data-efi-etq-actif={r.actif ? '1' : '0'} data-efi-etq-manques={manques.join(',')}>
      <Groupe titre={tr('efi.etq.titre')} pied={tr('efi.etq.pied')}>
        <Rangee titre={tr('efi.etq.lib')} sousTitre={tr(r.actif ? 'efi.etq.sous.actif' : 'efi.etq.sous.eteint')}
          interrupteur={{ actif: r.actif, onChange: basculer, libelle: tr('efi.etq.lib'), attrs: { 'data-efi-etq-interrupteur': '' } }}/>
        <Rangee titre={tr('efi.etq.reserve')} sousTitre={tr('efi.etq.reserveSous')} sousLignes={2} href={DOC_LOGISTICS} fin="chevron" attrs={{ 'data-efi-etq-doc': '' }}/>
      </Groupe>
      <Groupe titre={tr('efi.etq.depart')} pied={manques.includes('adresse') ? tr('efi.etq.manque.adresse') : ''} attrs={{ 'data-efi-etq-depart': '' }}>
        <div className="efi-champs">
          <Champ libelle={tr('efi.etq.nom')} valeur={d.nom || ''} onChange={changeD('nom')} attrs={{ autoComplete: 'name', maxLength: 80, 'data-efi-etq-champ': 'nom' }}/>
          <Champ libelle={tr('efi.etq.ligne1')} valeur={d.ligne1 || ''} onChange={changeD('ligne1')} attrs={{ autoComplete: 'address-line1', maxLength: 120, 'data-efi-etq-champ': 'ligne1' }}/>
          <Champ libelle={tr('efi.etq.ligne2')} valeur={d.ligne2 || ''} onChange={changeD('ligne2')} attrs={{ autoComplete: 'address-line2', maxLength: 120 }}/>
          <Champ libelle={tr('efi.etq.cp')} valeur={d.codePostal || ''} onChange={changeD('codePostal')} inputMode="numeric" attrs={{ autoComplete: 'postal-code', maxLength: 12, 'data-efi-etq-champ': 'cp' }}/>
          <Champ libelle={tr('efi.etq.ville')} valeur={d.ville || ''} onChange={changeD('ville')} attrs={{ autoComplete: 'address-level2', maxLength: 80, 'data-efi-etq-champ': 'ville' }}/>
          <Champ libelle={tr('efi.etq.tel')} valeur={d.tel || ''} onChange={changeD('tel')} inputMode="tel" attrs={{ autoComplete: 'tel', maxLength: 30 }}/>
        </div>
        <div className="efi-segment">
          <Segmente libelle={tr('efi.etq.pays')} valeur={d.pays || null} onChange={changeD('pays')}
            options={PAYS.map((p) => ({ cle: p, libelle: p, attrs: { 'data-efi-etq-pays': p } }))}/>
        </div>
      </Groupe>
      <Groupe titre={tr('efi.etq.colis')} pied={manques.includes('colis') ? tr('efi.etq.manque.colis') : tr('efi.etq.colisPied')} attrs={{ 'data-efi-etq-colis': '' }}>
        <div className="efi-champs efi-champs-4">
          <Champ libelle={tr('efi.etq.kg')} valeur={c.kg == null ? '' : String(c.kg)} onChange={changeC('kg')} inputMode="decimal" suffixe="kg" attrs={{ 'data-efi-etq-champ': 'kg' }}/>
          <Champ libelle={tr('efi.etq.longueur')} valeur={c.longueur == null ? '' : String(c.longueur)} onChange={changeC('longueur')} inputMode="decimal" suffixe="cm"/>
          <Champ libelle={tr('efi.etq.largeur')} valeur={c.largeur == null ? '' : String(c.largeur)} onChange={changeC('largeur')} inputMode="decimal" suffixe="cm"/>
          <Champ libelle={tr('efi.etq.hauteur')} valeur={c.hauteur == null ? '' : String(c.hauteur)} onChange={changeC('hauteur')} inputMode="decimal" suffixe="cm"/>
        </div>
      </Groupe>
      <div className="efi-pied-actions">
        <Bouton variante="teinte" onClick={enregistrer} attrs={{ 'data-efi-etq-enregistrer': '' }}>{tr('efi.etq.enregistrer')}</Bouton>
      </div>
      <div className="efi-pied-actions">
        <Bouton variante="texte" onClick={() => { try { window.open(`https://${domaine}/sh/ord/?filter=status:AWAITING_SHIPMENT`, '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-efi-etq-surebay': '' }}>{tr('efi.etq.surEbay')}</Bouton>
      </div>
      {message ? <p className="eauto-message" role="status" data-efi-etq-message="">{message}</p> : null}
    </div>
  );
}

// ── LA FEUILLE D'UNE COMMANDE : voir les prix → choisir → « Acheter et imprimer » ─────────────────────────
// `imprimer(orderId)` : l'écran imprime le PDF rangé `ebay_achat_label_{n°}` (la même voie que les autres bordereaux).
export function AchatEtiquetteEbay({ orderId, compte = 'principal', headers, confirm, domaine = 'www.ebay.fr', onFermer, imprimer = null, onReglages = null }) {
  const corpsCompte = compte && compte !== 'principal' ? { compte } : {};
  const [devis, setDevis] = useState(null);        // null rien demandé · { tarifs, expire }
  const [choix, setChoix] = useState('');
  const [message, setMessage] = useState('');
  const [raison, setRaison] = useState('');
  const voir = async () => {
    setMessage(''); setRaison('');
    try { const r = await appelerEbay('etiqdevis', { ...corpsCompte, orderId }, headers); setDevis(r); setChoix((r.tarifs[0] && r.tarifs[0].rateId) || ''); return ''; }
    catch (e) { setRaison(e.reason || ''); setMessage(e.message || tr('eauto.erreur')); return ''; }
  };
  const t = devis && Array.isArray(devis.tarifs) ? devis.tarifs.find((x) => x.rateId === choix) || null : null;
  const acheter = async () => {
    if (!t) return '';
    const ok = confirm ? await confirm({ title: tr('efi.etq.achat.conf', { prix: eur(t.prixC, t.devise) }), desc: tr('efi.etq.achat.confDesc', { transporteur: t.transporteur || t.service }), ok: tr('efi.etq.achat.ok') }) : false;
    if (!ok) return '';
    try {
      const r = await appelerEbay('etiqacheter', { ...corpsCompte, orderId, rateId: t.rateId, prixVuC: t.prixC, confirme: true }, headers, { write: true });
      const f = (r.faits || [])[0] || {};
      if (f.ok) { try { window.dispatchEvent(new Event('vrm:ebay-maj')); } catch (_) {} }
      if (f.ok && f.pdf && imprimer) await imprimer(orderId);
      if (onFermer) onFermer();
      return tr(f.pdf ? 'efi.etq.achat.fait' : 'efi.etq.achat.faitSansPdf');
    } catch (e) { setRaison(e.reason || ''); setMessage(e.message || tr('eauto.erreur')); return ''; }
  };
  // (1er janv.) Achat incertain : le vendeur regarde chez eBay, puis le dit — sinon la commande restait bloquée. « Elle n'existe pas » ⇒
  // un nouveau prix ; « Elle existe » ⇒ jamais rachetée, elle s'imprime chez eBay.
  const verifier = async (existe) => {
    try { await appelerEbay('etiqverifie', { ...corpsCompte, orderId, existe, confirme: true }, headers, { write: true }); }
    catch (e) { setRaison(e.reason || ''); setMessage(e.message || tr('eauto.erreur')); return ''; }
    if (existe) { setDevis(null); setRaison('deja-ailleurs'); setMessage(tr('efi.etq.verif.noteExiste')); return ''; }
    setDevis(null); return voir();
  };
  const aVerifier = ['incertain', 'deja-ailleurs'].includes(raison);   // plus rien à acheter ici : ni prix, ni bouton
  const versEbay = ['droit-logistics', 'gere', 'destinataire-absent', 'refus-ebay', 'incertain', 'deja-ailleurs'].includes(raison);
  const reglages = ['reglage-eteint', 'adresse', 'colis'].includes(raison);
  return (
    <Feuille onFermer={onFermer} titre={tr('efi.etq.achat.titre')} attrs={{ 'data-efi-achat': orderId }}>
      {aVerifier ? null : (
        <Groupe titre={tr('efi.etq.achat.commande', { n: orderId })}>
        {!devis ? <Rangee titre={tr('efi.etq.achat.voir')} sousTitre={tr('efi.etq.achat.voirSous')} fin="chevron" onClick={voir} attrs={{ 'data-efi-achat-voir': '' }}/> : null}
        {devis && devis.tarifs.map((x) => (
          <Rangee key={x.rateId} titre={x.transporteur || x.service} sousTitre={x.transporteur ? x.service : ''} valeur={eur(x.prixC, x.devise)}
            selectionnee={x.rateId === choix} onClick={() => setChoix(x.rateId)} attrs={{ 'data-efi-achat-tarif': x.rateId, 'aria-pressed': x.rateId === choix ? 'true' : 'false' }}/>
        ))}
        </Groupe>
      )}
      {message ? <p className="eauto-message" role="status" data-efi-achat-message={raison}>{message}</p> : null}
      {raison === 'incertain' ? (
        <Groupe titre={tr('efi.etq.verif.titre')} attrs={{ 'data-efi-verif': orderId }}>
          <Rangee titre={tr('efi.etq.verif.existe')} sousTitre={tr('efi.etq.verif.existeSous')} onClick={() => verifier(true)} attrs={{ 'data-efi-verif-existe': '1' }}/>
          <Rangee titre={tr('efi.etq.verif.absente')} sousTitre={tr('efi.etq.verif.absenteSous')} onClick={() => verifier(false)} attrs={{ 'data-efi-verif-existe': '0' }}/>
        </Groupe>
      ) : null}
      {devis && t && !aVerifier ? (
        <div className="efi-pied-actions">
          <Bouton variante="plein" onClick={acheter} attrs={{ 'data-efi-achat-acheter': String(t.prixC) }}>{tr('efi.etq.achat.bouton', { prix: eur(t.prixC, t.devise) })}</Bouton>
        </div>
      ) : null}
      {reglages && onReglages ? <div className="efi-pied-actions"><Bouton variante="teinte" onClick={onReglages} attrs={{ 'data-efi-achat-reglages': '' }}>{tr('efi.etq.achat.reglages')}</Bouton></div> : null}
      {versEbay || !devis ? (
        <div className="efi-pied-actions">
          <Bouton variante="texte" onClick={() => { try { window.open(pageExpedition(domaine, orderId), '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-efi-achat-surebay': '' }}>{tr(aVerifier ? 'efi.etq.verif.ouvrir' : 'efi.etq.achat.surEbay')}</Bouton>
        </div>
      ) : null}
    </Feuille>
  );
}

// ── DANS LA FICHE D'UNE VENTE eBAY À ENVOYER (Ventes) : une rangée « Étiquette eBay » qui ouvre la feuille. ──────
// Seulement quand la commande n'a pas encore d'étiquette rangée (`aDeja`) : jamais une seconde.
export function RangeeEtiquetteEbay({ orderId, compte = 'principal', headers, confirm, domaine = 'www.ebay.fr', aDeja = false }) {
  const [ouverte, setOuverte] = useState(false);
  if (aDeja || !/^\d{2}-\d{5}-\d{5}$/.test(String(orderId || ''))) return null;
  return (
    <>
      <Groupe nu>
        <Rangee titre={tr('efi.etq.achat.titre')} sousTitre={tr('efi.etq.achat.voirSous')} fin="chevron" onClick={() => setOuverte(true)} attrs={{ 'data-efi-achat-ouvrir': orderId }}/>
      </Groupe>
      {ouverte ? <AchatEtiquetteEbay orderId={orderId} compte={compte} headers={headers} confirm={confirm} domaine={domaine} onFermer={() => setOuverte(false)}
        onReglages={() => { setOuverte(false); try { window.dispatchEvent(new Event('vrm:ebay-etiquettes')); } catch (_) {} }}/> : null}
    </>
  );
}
