// ════════════════════════════════════════════════════════════════════════════
//  eBAY : CE QUI SE FAISAIT ENCORE SUR eBay, FAIT D'ICI (11 déc. 2026, lot ebay-tout-dans-vrm)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « qu'il n'y ait rien à faire sur la vraie app eBay ». Le serveur : api/_lib/ebay-tout.js.
//   · ReclamationsEbay   : « objet non reçu » — envoyer le suivi DÉJÀ enregistré sur la commande (jamais tapé),
//                          rembourser (le montant affiché, relu par eBay avant l'envoi) ;
//   · RetourRecuEbay     : « l'article retourné est arrivé » ;
//   · AnnulerCommandeEbay: annuler une commande payée pas encore expédiée (rupture, demande, adresse).
// Chaque geste : SON toucher + SA confirmation ; « fait » seulement si eBay le montre à la relecture, sinon
// « envoyé, pas encore vu chez eBay » ; un échec dit l'état réel (la raison du serveur). Composants v4 standard
// (Groupe, Rangee, Bouton) : aucun dessin propre. Tout texte par tr() (etv.*).
// ════════════════════════════════════════════════════════════════════════════
import { usePublierReclamations } from '../ventes/cartesRetours.js';
import React, { useEffect, useState } from 'react';
import { tr, monnaie, date as dateTr } from '../i18n/index.js';
import { appelerEbay } from '../ebayRequetes.js';
import { formaterMontantEbay } from '../montantsEbay.js';
import { useLectureEbay } from './AttenteEbay.jsx';
import { Groupe, Rangee, Bouton } from '../natif/index.js';

const corpsCompte = (compte) => (compte && compte !== 'principal' ? { compte } : {});
// Un montant d'eBay ({ value, currency }) : euros seulement ; une autre devise est NOMMÉE, jamais convertie.
const somme = (m) => (m && m.currency === 'EUR' && Number.isFinite(Number(m.value)) ? monnaie(Number(m.value), 'EUR') : m && m.currency ? formaterMontantEbay(m.value, m.currency) : '—');
const jour = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? dateTr(t, { day: 'numeric', month: 'short' }) : ''; };
// L'issue d'un geste, dite : fait (relu chez eBay) · envoyé (pas encore relu) · raison du refus.
const RAISONS = new Set(['confirmation', 'invalide', 'pas-relue', 'pas-relu', 'close', 'sans-suivi', 'plusieurs-suivis', 'suivi-pas-su', 'suivi-change', 'montant-inconnu', 'montant-change', 'incertain', 'signature', 'scope', 'refus', 'etat', 'pas-su', 'deja', 'pas-payee', 'expediee', 'refus-ebay', 'eligibilite-pas-sue', 'jeton', 'regle-changee', 'offert-interdit', 'offert-confirmation', 'calcule', 'service-inconnu', 'nom', 'delai', 'prix', 'service', 'rien', 'changements', 'illisible']);
export const issueDe = (e) => (e && RAISONS.has(e.reason) ? tr('etv.r.' + e.reason) : (e && e.message) || tr('etv.r.pas-su'));

function useGeste(compte, headers, confirm) {
  const [etats, setEtats] = useState({});
  const [occupe, setOccupe] = useState(false);
  const agir = async (k, action, corps, dialogue) => {
    if (!(await confirm(dialogue))) return null;
    setOccupe(true);
    try {
      const j = await appelerEbay(action, { ...corpsCompte(compte), ...corps, confirme: true }, headers, { write: true });
      setEtats((s) => ({ ...s, [k]: { etat: j.fait === true ? 'fait' : 'envoye' } }));
      return j;
    } catch (e) { setEtats((s) => ({ ...s, [k]: { etat: e && e.reason === 'incertain' ? 'incertain' : 'erreur', texte: issueDe(e) } })); return null; }
    finally { setOccupe(false); }
  };
  return { etats, occupe, agir };
}
const texteIssue = (x, fait) => (!x ? '' : x.etat === 'fait' ? fait : x.etat === 'envoye' ? tr('etv.envoye') : x.texte || tr('etv.r.pas-su'));

// ── « Objet non reçu » ─────────────────────────────────────────────────────────────────────
export function ReclamationsEbay({ compte = 'principal', headers, confirm, relire = 0, actualiserIci = true }) {
  const [l, setL] = useState(undefined), [raison, setRaison] = useState('');
  const { etats, occupe, agir } = useGeste(compte, headers, confirm);
  // (27 déc.) Relire garde ce qui est lu à l'écran (le groupe disparaissait puis revenait, tout glissait dessous).
  const [lecture, setLecture] = useState(true);
  useLectureEbay('reclamations', lecture);
  usePublierReclamations(Array.isArray(l) ? l.length : 0);
  const charger = async () => {
    setLecture(true);
    try { const j = await appelerEbay('reclamations', corpsCompte(compte), headers); setL(Array.isArray(j.reclamations) ? j.reclamations : null); setRaison(''); }
    catch (e) { setL(null); setRaison(issueDe(e)); }
    finally { setLecture(false); }
  };
  useEffect(() => { charger(); }, [compte, relire]);
  if (Array.isArray(l) && !l.length) return null;
  return (
    <Groupe titre={tr('etv.rec.titre')} action={actualiserIci ? <Bouton variante="texte" onClick={charger} chargement={lecture}>{tr('etv.actualiser')}</Bouton> : null}
      attrs={{ 'data-etv-reclamations': l === undefined ? 'en-cours' : l === null ? 'pas-su' : String(l.length) }}>
      {l === undefined && <Rangee titre={tr('etv.lecture')}/>}
      {l === null && <Rangee titre={tr('etv.rec.passu')} sousTitre={raison} sousLignes={2} attrs={{ 'data-pas-su': 'reclamations' }}/>}
      {(l || []).map((x) => {
        const kS = 's:' + x.id, kR = 'r:' + x.id, s = x.suivi, iS = etats[kS], iR = etats[kR];
        const suiviTxt = s && typeof s === 'object' ? tr('etv.rec.suivi', { t: s.transporteur, n: s.numero }) : s === 'aucun' ? tr('etv.rec.sansSuivi') : s === 'plusieurs' ? tr('etv.rec.plusieurs') : tr('etv.rec.suiviPasSu');
        const sous = [x.montant ? tr('etv.rec.montant', { m: somme(x.montant) }) : '', x.limite ? tr('etv.rec.avant', { d: jour(x.limite) }) : ''].filter(Boolean).join(' · ');
        const fin = texteIssue(iS, tr('etv.rec.suiviFait')) || texteIssue(iR, tr('etv.rec.rembFait'));
        return (
          <Rangee key={x.id} titre={tr('etv.rec.commande', { id: x.orderId || x.id })} sousTitre={sous} sousLignes={2} lignes={2} note={suiviTxt}
            attrs={{ 'data-etv-reclamation': x.id, 'data-etv-suivi': s && typeof s === 'object' ? 'un' : String(s), 'data-etv-issue': (iS || iR || {}).etat || '' }}
            pied={fin ? <span role="status" data-etv-dit="">{fin}</span> : <span className="ss-ret-gestes">
              {s && typeof s === 'object' && <Bouton variante="teinte" indisponible={occupe} attrs={{ 'data-etv-geste': 'suivi' }}
                onClick={() => agir(kS, 'reclamationsuivi', { inquiryId: x.id, orderId: x.orderId, numeroVu: s.numero }, { title: tr('etv.rec.cs.titre'), desc: tr('etv.rec.cs.desc', { t: s.transporteur, n: s.numero }), ok: tr('etv.rec.cs.ok'), cancel: tr('etv.non') })}>{tr('etv.rec.envoyerSuivi')}</Bouton>}
              {x.montant && <Bouton variante="texte" indisponible={occupe} attrs={{ 'data-etv-geste': 'rembourser' }}
                onClick={() => agir(kR, 'reclamationrembourser', { inquiryId: x.id, montantVu: x.montant.value, devise: x.montant.currency }, { title: tr('etv.rec.cr.titre', { m: somme(x.montant) }), desc: tr('etv.rec.cr.desc'), ok: tr('etv.rec.cr.ok', { m: somme(x.montant) }), cancel: tr('etv.non'), irreversible: true })}>{tr('etv.rec.rembourser', { m: somme(x.montant) })}</Bouton>}
            </span>}/>
        );
      })}
    </Groupe>
  );
}

// ── L'état d'un retour, en mots ───────────────────────────────────────────────────────────
// Jamais le code d'eBay à l'écran (« ITEM_SHIPPED ») : un état connu se dit en mots simples, un état inconnu ne se dit pas.
const ETATS_RETOUR = [
  [/^(ITEM_SHIPPED|ITEM_IN_TRANSIT)$/, 'envoye'], [/^ITEM_DELIVERED$/, 'arrive'],
  [/^(RETURN_ACCEPTED|AWAITING_ITEM|ITEM_READY_TO_SHIP|READY_FOR_SHIPPING|RETURN_LABEL_REQUESTED|RETURN_LABEL_PENDING)$/, 'attendu'],
  [/RECEIVED/, 'recu'], [/ESCALAT/, 'ebay'], [/REFUND_(INITIATED|PENDING)|PARTIAL_REFUND/, 'remb'],
];
export const etatRetourMots = (etat) => { const e = String(etat || '').toUpperCase(); const t = ETATS_RETOUR.find(([re]) => re.test(e)); return t ? tr('etv.etat.' + t[1]) : ''; };

// ── Le retour est arrivé ───────────────────────────────────────────────────────────────────
export const retourARecevoir = (r) => { const e = String((r && r.etat) || '').toUpperCase(); return !!e && e !== 'RETURN_REQUESTED' && !/CLOSED|REFUND_ISSUED|RECEIVED/.test(e) && !(r && r.rembourse); };
export function RetourRecuEbay({ compte = 'principal', retour, headers, confirm }) {
  const { etats, occupe, agir } = useGeste(compte, headers, confirm);
  if (!retourARecevoir(retour)) return null;
  const i = etats[retour.returnId];
  if (i) return <span role="status" data-etv-dit="" data-etv-issue={i.etat}>{texteIssue(i, tr('etv.ret.fait'))}</span>;
  return <Bouton variante="teinte" indisponible={occupe} attrs={{ 'data-etv-geste': 'recu', 'data-etv-retour': retour.returnId }}
    onClick={() => agir(retour.returnId, 'retourrecu', { returnId: retour.returnId }, { title: tr('etv.ret.c.titre'), desc: tr('etv.ret.c.desc'), ok: tr('etv.ret.c.ok'), cancel: tr('etv.non') })}>{tr('etv.ret.recu')}</Bouton>;
}

// ── Annuler une commande payée, pas encore expédiée ─────────────────────────────────────────
const MOTIFS = ['OUT_OF_STOCK_OR_CANNOT_FULFILL', 'BUYER_ASKED_CANCEL', 'ADDRESS_ISSUES'];
export function AnnulerCommandeEbay({ compte = 'principal', orderId, headers, confirm, onAnnulee = null }) {
  const [ouvert, setOuvert] = useState(false), [v, setV] = useState(undefined), [motif, setMotif] = useState('');
  const { etats, occupe, agir } = useGeste(compte, headers, confirm);
  useEffect(() => {
    if (!ouvert || v !== undefined) return;
    appelerEbay('annulerverif', { ...corpsCompte(compte), orderId }, headers).then((j) => setV(j), (e) => setV({ ko: issueDe(e) }));
  }, [ouvert]);
  const i = etats[orderId];
  return (
    <Groupe titre={tr('etv.ann.titre')} attrs={{ 'data-etv-annuler': orderId, 'data-etv-annulable': v === undefined ? '' : v.ko ? 'pas-su' : String(v.annulable) }}>
      {!ouvert ? <Rangee titre={tr('etv.ann.ouvrir')} fin="chevron" onClick={() => setOuvert(true)} attrs={{ 'data-etv-ann-ouvrir': '' }}/>
        : v === undefined ? <Rangee titre={tr('etv.lecture')}/>
        : v.ko ? <Rangee titre={tr('etv.ann.passu')} sousTitre={v.ko} sousLignes={2}/>
        : i ? <Rangee titre={texteIssue(i, tr('etv.ann.fait'))} attrs={{ 'data-etv-issue': i.etat }}/>
        : v.annulable !== true ? <Rangee titre={tr('etv.ann.non')} sousTitre={tr('etv.r.' + (v.raison || 'refus-ebay'))} sousLignes={2} attrs={{ 'data-etv-ann-non': v.raison || '' }}/>
        : <>
          {MOTIFS.map((m) => <Rangee key={m} titre={tr('etv.ann.m.' + m)} selectionnee={motif === m} fin={motif === m ? "coche" : null} onClick={() => setMotif(m)} attrs={{ 'data-etv-motif': m, 'aria-pressed': motif === m ? 'true' : 'false' }}/>)}
          <Rangee titre={tr('etv.ann.total', { m: somme(v.total) })} sousTitre={motif === 'OUT_OF_STOCK_OR_CANNOT_FULFILL' ? tr('etv.ann.defaut') : ''} sousLignes={2}
            pied={<Bouton variante="teinte" indisponible={occupe || !motif || !v.total} attrs={{ 'data-etv-geste': 'annuler' }}
              onClick={async () => { const j = await agir(orderId, 'annulervendeur', { orderId, motif, totalVu: v.total.value }, { title: tr('etv.ann.c.titre', { id: orderId }), desc: tr('etv.ann.c.desc', { m: somme(v.total) }), ok: tr('etv.ann.c.ok'), cancel: tr('etv.non'), irreversible: true }); if (j && j.fait && onAnnulee) onAnnulee(orderId, j.commandeRangee); }}>{tr('etv.ann.bouton', { m: somme(v.total) })}</Bouton>}/>
        </>}
    </Groupe>
  );
}
