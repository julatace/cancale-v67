// (15 nov.) Les MOTS de l'état d'une vente Vestiaire (src/etatVenteVc.js rend la clé) :
// par tr(), `vcventes.etat.*`, cinq langues. Le code machine de Vestiaire n'est jamais écrit.
import { tr, date as dateI18n } from './i18n/index.js';

const jourCourt = (t) => { if (!Number.isFinite(t) || t <= 0) return ''; try { return dateI18n(new Date(t), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };

// (4 déc.) LE MOT DE TÊTE vient du verdict de LA règle (`r.statut`, `commande.statut.*`) — le même mot que le panneau de
// l'extension, dans les 5 langues (scripts/audit-statut-commandes.cjs X) ; la clé ajoute son détail après « · ».
export function texteEtatVc(r) {
  const detail = texteDetailVc(r);
  if (!r || !r.statut) return detail;
  const tete = tr('commande.statut.' + r.statut);
  return detail.toLowerCase().startsWith(tete.toLowerCase()) ? detail : `${tete} · ${detail}`;
}
function texteDetailVc(r) {
  if (!r || !r.cle) return tr('vcventes.etat.inconnu');
  if (r.cle === 'livreeTransporteur') return r.phrase ? tr('vcventes.etat.livreeTransporteur', { phrase: r.phrase }) : tr('vcventes.etat.livreeTransporteurSans');
  if (r.cle === 'envoyeeTransporteur') return r.phrase ? tr('vcventes.etat.envoyeeTransporteur', { phrase: r.phrase }) : tr('vcventes.etat.expediee');
  if (r.cle === 'aExpedier' || r.cle === 'aExpedierPassee' || r.cle === 'aVerifierPassee') { const d = jourCourt(r.limite); return d ? tr('vcventes.etat.' + r.cle, { date: d }) : tr('vcventes.etat.aExpedierSansDate'); }
  if (r.cle === 'paiement') { const d = jourCourt(r.estimeT); return tr('vcventes.etat.paiement', { date: d || r.estime || '' }); }
  return tr('vcventes.etat.' + r.cle);
}
