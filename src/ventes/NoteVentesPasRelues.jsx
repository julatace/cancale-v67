// « Ventes de {compte} lues le {date} · ouvre Mes ventes » (11 déc., urgence ventes) — la règle : ./ventesPasRelues.js.
// UNE ligne courte (comme la note « à confirmer » de Ventes) ; l'explication, le nombre de ventes connues par e-mail
// depuis et le geste, mot pour mot, dans la feuille qu'elle ouvre. Textes par tr().
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { AlerteFeuille } from '../natif/v3.jsx';
import { Bouton } from '../natif/index.js';
import { domaineVinted } from '../avisNegatif.js';

// La date finit souvent par un point (« 21 nov. ») : dans une phrase qui finit après {date}, il est retiré (sinon « 21 nov.. »).
const dateCourte = (ms) => { try { return new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };

export default function NoteVentesPasRelues({ liste, lieu = '' }) {
  if (!Array.isArray(liste) || !liste.length) return null;
  const x = liste[0];
  const nom = x.nom || 'Vinted';
  const date = dateCourte(x.lu);
  const reste = liste.length - 1;
  // (29 déc., coutures — banc coutures-vinted-ventes) « Ouvrir mes ventes » : le site Vinted du compte en retard (le plus ancien, celui que
  // la ligne nomme), jamais vinted.fr d'office — un compte vinted.it ouvrait les ventes d'un autre pays.
  // (27 déc.) Plusieurs comptes ⇒ leur NOMBRE (« 8 comptes pas à jour ») : le nom du premier et sa date étaient coupés ; tous sont dans la feuille.
  const ligne = reste > 0 ? tr('vpr.lignes', { n: liste.length }) : tr('vpr.ligne', { nom, date });
  return <AlerteFeuille texte={ligne} titre={tr('vpr.titre')}
    attrs={{ 'data-ventes-pas-relues': String(liste.length), 'data-ventes-pas-relues-lieu': lieu || undefined, 'data-ventes-pas-relues-lu': String(x.lu) }}
    pied={<Bouton variante="plein" onClick={() => { try { window.open('https://' + domaineVinted(x.domaine) + '/my_orders/sold', '_blank', 'noopener'); } catch (_) {} }}>{tr('v3.alerte.ouvrirVentes')}</Bouton>}>
    {liste.map((y) => <p key={y.uid} data-ventes-pas-relues-compte="">{tr('vpr.texte', { nom: y.nom || 'Vinted', date: dateCourte(y.lu).replace(/\.$/, '') })}{y.nEmail ? ' ' + tr('vpr.email', { n: y.nEmail }) : ''}</p>)}
    <p>{tr('vpr.geste')}</p>
  </AlerteFeuille>;
}
