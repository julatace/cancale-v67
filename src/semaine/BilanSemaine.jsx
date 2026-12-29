// ═══════════════════════════════════════════════════════════════════════════
// « CETTE SEMAINE » DANS MES COMPTES (23 déc., ext. 5.779 `bilansemaine`, idée 1 validée par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// UNE rangée : « 12 republications · 30 messages · 4 ventes, dont 2 après un message ou une republication ». La SOURCE est la
// ligne `vrm_semaine_{uid}` que l'extension écrit pour chaque compte (règle partagée <bilan-semaine-regle>,
// src/bilanSemaine.js) ; additionnée ici par `bilanDesComptes` pour les comptes SÉLECTIONNÉS (un compte écarté n'entre pas),
// seulement les lignes de CETTE semaine, fraîches. « — » = pas su ; « au moins » quand une part manque ; « sur K de N
// comptes » sous « Pourquoi ? ». Lecture projetée (des nombres), au montage de l'écran et quand une ligne change.
// Aucune notification (refusé le 11 oct. : la sauvegarde hebdomadaire envoyée ; ici rien n'est envoyé).
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { bilanDesComptes, BS_JOURS } from '../bilanSemaine.js';

export const SEL_SEMAINE = 'id=like.vrm_semaine_*&select=id,data';

// (29 déc., revue) « au moins 0 » ne se dit jamais (§5) : un minimum nul est un « — ».
const n = (x, auMoins) => (Number.isInteger(x) && x >= 0 && !(auMoins && x === 0) ? (auMoins ? tr('bs.auMoins', { n: nombre(x) }) : nombre(x)) : '—');
export function phraseSemaine(b) {
  if (!b) return null;
  // Tous les nombres « au moins » (un compte sans bilan récent) : dit UNE fois en tête, pas quatre.
  if (b.republicationsAuMoins && b.messagesAuMoins && b.auMoins && b.apresAuMoins && [b.republications, b.messages, b.ventes, b.apres].every((x) => Number.isInteger(x) && x > 0)) return tr('bs.phraseAuMoins', { r: b.republications, m: b.messages, v: b.ventes, x: b.apres });
  return tr('bs.phrase', { r: n(b.republications, b.republicationsAuMoins), m: n(b.messages, b.messagesAuMoins), v: n(b.ventes, b.auMoins), x: n(b.apres, b.apresAuMoins) });
}

export default function BilanSemaine({ lireTout, comptes, Icon = null, maintenant = null, useSignal = null }) {
  const [lignes, setLignes] = React.useState(undefined);
  const lire = React.useCallback(() => {
    Promise.resolve(lireTout ? lireTout(SEL_SEMAINE, { strict: true }) : null).then((r) => setLignes(Array.isArray(r) ? r : null)).catch(() => setLignes(null));
  }, [lireTout]);
  React.useEffect(() => { lire(); }, [lire]);
  if (useSignal) useSignal('vrm_semaine_', lire);   // eslint-disable-line react-hooks/rules-of-hooks
  const b = React.useMemo(() => (lignes === undefined ? undefined : bilanDesComptes(lignes, comptes, maintenant || Date.now())), [lignes, comptes, maintenant]);
  // (28 déc., visuel3) Pendant la lecture, la MÊME rangée (icône, titre, deux traits gris à la place de la phrase, « Pourquoi ? ») :
  // avant, rien puis la rangée insérée en tête de Mes comptes poussait tous les comptes de 150 px.
  if (b === undefined) {
    return (
      <Groupe attrs={{ 'data-bs-groupe': '', 'data-bs-attente': '' }}><Rangee icone={Icon ? <Icon name="chart" size={22}/> : null} titre={tr('bs.titre')}
        note={<span className="vrm-bs-attente" aria-hidden="true" style={{ display: 'block' }}><span className="n-os n-os-second" style={{ width: '92%' }}/><span className="n-os n-os-second vrm-bs-attente-2" style={{ width: '58%' }}/></span>}
        attrs={{ 'data-bilan-semaine': 'encours', 'aria-busy': 'true' }}
        pied={<Pourquoi attrs={{ 'data-bs-pourquoi': '' }}>{tr('bs.pq', { j: BS_JOURS })}</Pourquoi>}/></Groupe>
    );
  }
  // Aucune ligne de cette semaine (extension < 5.779, ou rien calculé) : « — » et la raison, jamais 0.
  const rien = !b || !b.comptes;
  const phrase = rien ? tr('bs.passu') : phraseSemaine(b);
  return (
    <Groupe attrs={{ 'data-bs-groupe': '' }}><Rangee icone={Icon ? <Icon name="chart" size={22}/> : null} titre={tr('bs.titre')} note={phrase}
      attrs={{ 'data-bilan-semaine': rien ? 'passu' : 'lu', 'data-bs-r': String(b && b.republications != null ? b.republications : ''), 'data-bs-m': String(b && b.messages != null ? b.messages : ''),
        'data-bs-v': String(b && b.ventes != null ? b.ventes : ''), 'data-bs-x': String(b && b.apres != null ? b.apres : ''), 'data-bs-comptes': String(b ? b.comptes : ''), 'data-bs-sur': String(b && b.sur != null ? b.sur : '') }}
      pied={<Pourquoi attrs={{ 'data-bs-pourquoi': '' }}>
        {tr('bs.pq', { j: BS_JOURS })}
        {b && b.sur != null && b.comptes < b.sur ? ' ' + tr('bs.sur', { k: b.comptes, n: b.sur }) : ''}
        {b && b.aVerifier > 0 ? ' ' + tr('bs.aVerifier', { n: b.aVerifier }) : ''}
      </Pourquoi>}/></Groupe>
  );
}
