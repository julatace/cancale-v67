// ═════════════════════════════════════════════════════════════════════════════
//  « QUESTIONS DES ACHETEURS EN UN TOUCHER » (9 déc. 2026, lot ebay-fiche-texte)
// ═════════════════════════════════════════════════════════════════════════════
// Posé au-dessus des modèles du CRM (src/crm/ModelesReponse.jsx) dans une question eBay : les réponses remplies
// avec les infos CERTAINES de CETTE paire (./pointuresReponses.js). Un toucher REMPLIT le champ (`onChoisir`) ;
// il relit et envoie par SON « Envoyer » (route `repondre`, confirmée). Ce composant n'envoie RIEN.
// La paire : l'ItemID de l'échange ⇒ le N° de SON SKU (`paire.num`, App → Plateformes `paireEbayDe`) ⇒ la fiche
// de ce N° (`useEbayPaires`, deux paires sous un N° ⇒ aucune). Sans N° : rien n'est proposé (jamais par titre).
// Trois états : fiche en cours (rien), pas trouvée (une ligne qui le dit), réponses.
// ═════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { useEbayPaires, fetchVintedAccounts, load } from '../App.jsx';
import { langueDuMessage } from '../questionsFrequentes.js';
import { infosDe, CLE_INFOS_PAIRES } from '../infosPaire.js';
import { paireDuNum, ficheTitre, genreDePaire } from './titreSources.js';
import { faitsReponse, modelesPaire } from './pointuresReponses.js';
import { vendCourant } from '../profilVendeur.js';
import '../crm/crm.css';

const LANGUES = ['fr', 'en', 'de', 'it', 'es'];
let _comptes = null;
export default function ReponsesQuestion({ paire, question = '', onChoisir }) {
  const num = paire && paire.num ? String(paire.num) : '';
  const [comptes, setComptes] = React.useState(_comptes);
  React.useEffect(() => { if (!num || comptes) return undefined; let vivant = true;
    fetchVintedAccounts().then((c) => { if (vivant) { _comptes = Array.isArray(c) ? c : []; setComptes(_comptes); } }).catch(() => { if (vivant) setComptes([]); });
    return () => { vivant = false; }; }, [num]);   // eslint-disable-line react-hooks/exhaustive-deps
  const { paires, pret } = useEbayPaires(num ? comptes : null);
  const p = pret && num ? paireDuNum(paires, num) : null;
  const [genre, setGenre] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; setGenre(undefined); if (p) genreDePaire(p).then((g) => { if (vivant) setGenre(g); }).catch(() => { if (vivant) setGenre(''); }); return () => { vivant = false; }; }, [p && p.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!num) return null;
  if (!pret || !comptes || (p && genre === undefined)) return null;
  if (!p) return <p className="crm-pied" data-ebft-rep="sans-fiche">{tr('ebft.rep.sansFiche', { num })}</p>;
  const lq = langueDuMessage(question);
  const langue = LANGUES.includes(lq) ? lq : (LANGUES.includes(langueCourante()) ? langueCourante() : 'fr');
  const infos = infosDe(load(CLE_INFOS_PAIRES, {}), { numero: p.num });
  const faits = faitsReponse(ficheTitre(p, genre), infos, paire.lien && paire.lien.href, langue);
  // La semelle n'est saisie que chez un vendeur de Sneakers (InfosPaire `sn`) : ailleurs, pas de bouton « Semelle ».
  const modeles = modelesPaire(faits, langue).filter((m) => m.id !== 'mesures' || vendCourant() === 'sneakers');
  return <div className="crm-modeles" role="group" aria-label={tr('ebft.rep.groupe', { num })} data-ebft-rep={modeles.filter((m) => m.texte).length} data-ebft-rep-langue={langue}>
    {modeles.map((m) => <button key={m.id} type="button" className="crm-modele" disabled={!m.texte} data-ebft-rep-modele={m.id}
      title={m.texte ? undefined : tr('ebft.rep.manque.' + m.manque[0])} onClick={() => m.texte && onChoisir(m.texte)}>{tr('ebft.rep.' + m.id)}</button>)}
  </div>;
}
