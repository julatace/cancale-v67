// ── src/agir/ConfirmerAchat.jsx — « TOUT EST CONFORME » D'UN ACHAT REÇU (1er janv. 2027, ext. `confirmerachat`) ─────────────
// Julien : « confirmer sur Vinted, ça confirme vraiment au lieu d'envoyer sur la confirmation ». Irréversible (l'argent part au
// vendeur) : SON toucher, UNE confirmation (l'article, le montant lu), UNE commande pour CET achat (son n° de transaction). C'est
// l'extension qui touche le vrai bouton de Vinted puis RELIT l'achat : « Confirmé » seulement s'il est relu finalisé. La porte
// (`peutAgir`) dit non ⇒ bouton éteint, avec sa raison.
import React from 'react';
import { BoutonAgir, IssueOuSuivi, PasConnectee } from './Agir.jsx';
import { envoyerGeste, useJugerCibles, usePeutAgir } from './porte.js';
import { suiviTermine } from './suivi.js';
import { Bouton, Feuille } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import '../natif/retour-af.css';

const MOTS = { 'agir.suivi.attente': 'cfa.envoi', 'agir.suivi.attend': 'agir.suivi.attend', 'agir.suivi.pris': 'cfa.envoi', 'agir.suivi.fait': 'cfa.fait', 'agir.suivi.incertain': 'cfa.incertain' };
// UN achat livré, pas encore validé, d'un compte Vinted connu, sans retour ni litige — sinon rien à confirmer.
export const achatAConfirmerIci = (l) => !!(l && l.o && !l.importe && !l.lot && /^\d{1,20}$/.test(String(l.uid || '')) && /^[1-9]\d{3,19}$/.test(String(l.o.transaction_id || ''))
  && l.etape && l.etape.step === 4 && !l.etape.valide && !l.retourAF && !l.litigeOutil);

// La raison d'un bouton éteint, UNE fois au-dessus de la liste « À valider » (jamais la même phrase sous chaque rangée) — seulement si AUCUN
// des comptes ne peut agir ; sinon chaque bouton éteint la porte en infobulle.
export const ID_RAISON = 'vrm-confirmer-raison';
export function RaisonConfirmer({ lignes }) {
  const c = [...new Set((lignes || []).filter(achatAConfirmerIci).map((l) => String(l.uid)))].map((compte) => ({ site: 'vinted', compte }));
  const j = useJugerCibles(c, 'confirmerAchat', ['file']);
  return c.length && j && !j.ok ? <p className="n-confirmer-raison" data-confirmer-raison=""><PasConnectee verdict={j.verdict} id={ID_RAISON}/></p> : null;
}

export function ConfirmerAchat({ l, rangee = false }) {
  const compte = String(l.uid), tx = String(l.o.transaction_id), conv = String(l.o.conversation_id || '').toLowerCase();
  const v = usePeutAgir('vinted', compte, 'confirmerAchat', 'file');
  const [ouverte, setOuverte] = React.useState(false), [issue, setIssue] = React.useState(null), [vue, setVue] = React.useState(null), [parti, setParti] = React.useState(false);
  const surVue = React.useCallback((x) => { if (x) { setVue(x); if (suiviTermine(x) && !['fait', 'incertain'].includes(x.etat)) setParti(false); } }, []);
  const partir = async () => {
    setOuverte(false); if (parti) return; setParti(true); setVue(null);
    const r = await envoyerGeste({ site: 'vinted', compte, geste: 'confirmerAchat', distGeste: 'confirmerAchat', args: { tx, ...(/^(\d{1,20}|[0-9a-f]{8}-[0-9a-f-]{27})$/.test(conv) ? { conv } : {}) }, confirme: true });
    setIssue(r); if (!r.ok) setParti(false);
  };
  const t = l.titre || tr('tableau.sansTitre');
  return <div className="n-confirmer-achat" data-confirmer-achat={tx} data-confirmer-etat={vue ? vue.etat : parti ? 'envoi' : ''}>
    {parti ? null : <BoutonAgir site="vinted" compte={compte} geste="confirmerAchat" par="file" variante="teinte" decrit={rangee ? ID_RAISON : ''} onClick={() => setOuverte(true)} attrs={{ 'data-confirmer-achat-ouvrir': '' }}>{tr('cfa.conforme')}</BoutonAgir>}
    <IssueOuSuivi issue={issue} onVue={surVue} cles={MOTS}/>
    {ouverte && v.ok ? <Feuille ouverte titre={tr('cfa.conforme')} onFermer={() => setOuverte(false)}
      pied={<Bouton variante="plein" onClick={partir} attrs={{ 'data-confirmer-achat-oui': '' }}>{tr('cfa.conforme')}</Bouton>}>
      <p className="vrm-agir-feuille-p" data-confirmer-achat-dit={l.prix ? String(l.prix) : ''}>{l.prix ? tr('cfa.desc', { t, p: l.prix }) : tr('cfa.descSans', { t })}</p>
    </Feuille> : null}
  </div>;
}
export default ConfirmerAchat;
