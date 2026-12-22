// ── src/ebay/EtiquetteRetourEbay.jsx — « DONNER L'ÉTIQUETTE DE RETOUR » D'UN RETOUR eBAY (22 déc., ebay-plus-22dec) ──
// Le serveur : api/_lib/ebay-retour-etiquette.js (action `etiquetteretour`, Post-Order `add_shipping_label`). Il donne à
// eBay le transporteur et le n° de suivi de l'étiquette qu'il s'est procurée LUI-MÊME : VRM n'en achète jamais (§2.8).
// Proposé seulement quand eBay l'attend (retour accepté, pas encore de suivi de retour). SON toucher, puis SA
// confirmation ; « fait » seulement relu chez eBay, sinon « envoyé, pas encore vu » ; l'échec dit la raison du serveur.
import React, { useState } from 'react';
import { tr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { Bouton } from '../natif/index.js';
import { issueDe } from './GestesApresVenteEbay.jsx';

// Les mêmes listes que le serveur (recopiées ; scripts/audit-ebay-retour-etiquette.cjs vérifie qu'elles sont égales).
export const TRANSPORTEURS_RETOUR_APP = Object.freeze(['COLISSIMO', 'CHRONOPOST', 'LA_POSTE', 'MONDIAL_RELAY', 'DHL', 'UPS', 'DPD', 'GLS', 'FEDEX', 'OTHER']);
const ATTEND = /^(RETURN_ACCEPTED|AWAITING_ITEM|RETURN_LABEL_REQUESTED|RETURN_LABEL_PENDING|READY_FOR_SHIPPING|ITEM_READY_TO_SHIP)$/;
export const retourAttendEtiquetteApp = (r) => !!r && !r.suiviRetour && !r.rembourse && ATTEND.test(String(r.etat || '').toUpperCase());

export default function EtiquetteRetourEbay({ compte = 'principal', retour, headers, confirm }) {
  const [ouvert, setOuvert] = useState(false);
  const [transporteur, setTransporteur] = useState('COLISSIMO');
  const [suivi, setSuivi] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [issue, setIssue] = useState(null);
  if (!retourAttendEtiquetteApp(retour)) return null;
  if (issue) return <span role="status" data-eret-issue={issue.etat}>{issue.texte}</span>;
  if (!ouvert) return <Bouton variante="texte" icone={null} attrs={{ 'data-geste': 'retour-etiquette', 'data-eret-ouvrir': retour.returnId }} onClick={() => setOuvert(true)}>{tr('eret.ouvrir')}</Bouton>;
  const propre = suivi.replace(/\s+/g, '');
  const lisible = /^[A-Za-z0-9]{6,40}$/.test(propre);
  const envoyer = async () => {
    const ok = await confirm({ title: tr('eret.c.titre'), desc: tr('eret.c.desc', { transporteur: tr('eret.t.' + transporteur), suivi: propre, titre: retour.titre || retour.itemId || '' }), ok: tr('eret.c.ok'), cancel: tr('etv.non') });
    if (!ok) return;
    setOccupe(true);
    try {
      const j = await appelerEbay('etiquetteretour', { ...(compte && compte !== 'principal' ? { compte } : {}), returnId: retour.returnId, transporteur, suivi: propre, confirme: true }, headers, { write: true });
      setIssue({ etat: j.fait ? 'fait' : 'envoye', texte: j.fait ? tr('eret.fait') : tr('etv.envoye') });
    } catch (e) { setIssue({ etat: e && e.reason === 'incertain' ? 'incertain' : 'erreur', texte: e && e.reason && ['suivi-invalide', 'transporteur', 'route-absente'].includes(e.reason) ? tr('eret.r.' + e.reason) : issueDe(e) }); }
    finally { setOccupe(false); }
  };
  return (
    <span className="ss-ret-gestes ss-ret-gestes-motif" data-eret-form={retour.returnId}>
      <span className="n-champ-ligne">
        <select className="n-champ-saisie" aria-label={tr('eret.transporteur')} value={transporteur} onChange={(e) => setTransporteur(e.target.value)} data-eret-transporteur="" style={{ minHeight: 44 }}>
          {TRANSPORTEURS_RETOUR_APP.map((t) => <option key={t} value={t}>{tr('eret.t.' + t)}</option>)}
        </select>
      </span>
      <span className="n-champ-ligne">
        <input className="n-champ-saisie" aria-label={tr('eret.suivi')} placeholder={tr('eret.suivi')} value={suivi} maxLength={48} autoCapitalize="characters" onChange={(e) => setSuivi(e.target.value)} data-eret-suivi="" style={{ minHeight: 44 }}/>
      </span>
      <Bouton variante="teinte" indisponible={occupe || !lisible} raison={lisible ? '' : tr('eret.suiviRaison')} attrs={{ 'data-geste': 'retour-etiquette-envoyer' }} onClick={envoyer}>{tr('eret.envoyer')}</Bouton>
      <span className="n-pied" style={{ fontSize: 12 }}>{tr('eret.jamaisAchetee')}</span>
    </span>
  );
}
