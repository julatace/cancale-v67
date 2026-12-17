// (17 déc. 2026, lot-annule) LES LIGNES COURTES DES ANNULATIONS — chacune UNE ligne (≤ 8 mots), le reste sous « Pourquoi ? »
// (une feuille). Elles CONSOMMENT la publication du propriétaire (./annulationsPub.js) : aucune règle ici, aucun chiffre changé.
//   · <AvertAnnulation> : « Peut-être faux : 1 vente annulée non reliée » sous le CA / Vendu de la période touchée ;
//   · <NoteVentesVieilles> : « Ventes de shop pas relues depuis 26 j » là où les ventes d'un compte font un total ;
//   · <NoteAnnuleesParToi> : « 1 vente annulée par toi » (Ventes) — « Elle n'est pas annulée » pour défaire.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { AlerteFeuille } from '../natif/v3.jsx';
import { Bouton } from '../natif/index.js';
import { avertissementPour } from '../annulationNonReliee.js';
import { useAnnulationsPub, annulerVente, defaireVenteAnnulee } from './annulationsPub.js';

const jourCourt = (ms) => { try { return Number.isFinite(ms) ? new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : ''; } catch (_) { return ''; } };

export function AvertAnnulation({ mois = null, debut = null, fin = null, lieu = '' }) {
  const { avert } = useAnnulationsPub();
  const a = avertissementPour(avert, { mois, debut, fin });
  if (!a) return null;
  // (17 déc., revue du coordinateur) À l'écran, la ligne COURTE (« 1 vente peut-être annulée › », jamais coupée au téléphone) ;
  // la phrase entière (« Peut-être faux : 1 vente annulée non reliée ») ouvre « Pourquoi ? ».
  const cle = a.annulees && a.demandes ? 'deux' : a.annulees ? 'annulee' : 'demande';
  const n = cle === 'deux' ? a.n : cle === 'annulee' ? a.annulees : a.demandes;
  const ligne = tr('lan.avert.' + cle, { n });
  const longue = tr('lan.avert.' + cle + '.long', { n });
  return <AlerteFeuille texte={ligne} titre={tr('lan.avert.titre')}
    attrs={{ 'data-lan-avert': String(a.n), 'data-lan-avert-annulees': String(a.annulees), 'data-lan-avert-demandes': String(a.demandes), 'data-lan-avert-lieu': lieu || undefined }}>
    <p data-lan-avert-longue=""><b>{longue}</b></p>
    <p>{tr('lan.avert.chiffre')}</p>
    {a.emails.map((e) => <div key={e.id} data-lan-avert-email={e.sorte}>
      <p><b>{e.sorte === 'annulee' ? tr('lan.email.annulee', { date: jourCourt(e.at) }) : tr('lan.email.demande', { date: jourCourt(e.at) })}</b>{e.article ? ' · ' + e.article : ' · ' + tr('lan.email.sansArticle')}</p>
      {e.candidats.map((c) => <div key={c.tx} className="n-lan-cand" data-lan-candidat={c.tx}>
        <p>{tr('lan.email.peutEtre', { titre: c.titre || tr('lan.vente') })}</p>
        <Bouton onClick={() => annulerVente({ tx: c.tx, uid: c.uid, titre: c.titre })} attrs={{ 'data-lan-geste': 'annuler', 'data-lan-tx': c.tx }}>{tr('lan.geste')}</Bouton>
      </div>)}
    </div>)}
    <p>{tr('lan.avert.geste')}</p>
  </AlerteFeuille>;
}

export function NoteVentesVieilles({ lieu = '' }) {
  const { vieilles } = useAnnulationsPub();
  if (!Array.isArray(vieilles) || !vieilles.length) return null;
  const x = vieilles[0];
  const ligne = tr('lan.vieilles.ligne', { nom: x.nom || 'Vinted', n: x.jours }) + (vieilles.length > 1 ? ' ' + tr('vpr.autres', { n: vieilles.length - 1 }) : '');
  return <AlerteFeuille texte={ligne} titre={tr('lan.vieilles.titre')}
    attrs={{ 'data-lan-vieilles': String(vieilles.length), 'data-lan-vieilles-lieu': lieu || undefined, 'data-lan-vieilles-jours': String(x.jours) }}>
    {vieilles.map((y) => <p key={y.uid} data-lan-vieilles-compte={y.uid}>{tr('lan.vieilles.texte', { nom: y.nom || 'Vinted', date: jourCourt(y.lu), n: y.jours })}</p>)}
    <p>{tr('lan.vieilles.pourquoi')}</p>
    <p>{tr('vpr.geste')}</p>
  </AlerteFeuille>;
}

export function NoteAnnuleesParToi({ lieu = '' }) {
  const { decidees } = useAnnulationsPub();
  // les 60 derniers jours (au-delà, la décision reste rangée et appliquée, la ligne se tait)
  const l = decidees instanceof Map ? [...decidees.entries()].filter(([, d]) => d && Date.now() - d.at < 60 * 864e5).sort((a, b) => b[1].at - a[1].at) : [];
  if (!l.length) return null;
  return <AlerteFeuille texte={tr('lan.parToi.ligne', { n: l.length })} titre={tr('lan.parToi.titre')} attrs={{ 'data-lan-par-toi': String(l.length), 'data-lan-par-toi-lieu': lieu || undefined }}>
    <p>{tr('lan.parToi.pourquoi')}</p>
    {l.map(([tx, d]) => <div key={tx} className="n-lan-cand" data-lan-decidee={tx}>
      <p><b>{d.titre || tr('lan.vente')}</b> · {tr('lan.parToi.le', { date: jourCourt(d.at) })}</p>
      <Bouton onClick={() => defaireVenteAnnulee(tx)} attrs={{ 'data-lan-geste': 'defaire', 'data-lan-tx': tx }}>{tr('lan.defaire')}</Bouton>
    </div>)}
  </AlerteFeuille>;
}
