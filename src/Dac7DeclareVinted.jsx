// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « DÉCLARÉ PAR VINTED » À CÔTÉ DU COMPTEUR DAC7 DE VRM (4 déc., ext. 5.543.0) — règle : src/dac7Vinted.js
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Lecture : les petites lignes `harvest_*_dac7` (captures bornées, projetées `id,d:data`) et la liste des comptes Vinted
// déjà lue par l'écran. Rien n'est écrit. Trois états par compte : lecture… · « — · ouvre Paramètres →
// DAC7 sur Vinted » (pas su, jamais 0) · « N ventes · X € (lu le …) ». L'ÉCART avec le compteur de VRM du même compte.
// Où : la carte de chaque compte Vinted de Comptabilité → DAC7 (src/Dac7Comptes.jsx), et la carte du registre annuel.
// Aucune couleur nouvelle : les classes de la carte DAC7 (note grise, écart en gras).
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { FILTRE_DAC7, SELECT_DAC7, declarationsDac7, etatDeclareDac7, ecartDac7 } from './dac7Vinted.js';
import { lireTout } from './App.jsx';
import { tr, localeCourante } from './i18n/index.js';

// undefined = on lit · null = pas su · { [uid]: { luLe, parAnnee } }.
export function useDeclarationsDac7() {
  const [rows, setRows] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    Promise.resolve().then(() => lireTout(`${FILTRE_DAC7}&select=${SELECT_DAC7}`)).catch(() => null).then((r) => { if (!mort) setRows(Array.isArray(r) ? r : null); });
    return () => { mort = true; };
  }, []);
  return React.useMemo(() => (rows === undefined ? undefined : declarationsDac7(rows)), [rows]);
}

const eurFr = (c) => (Number(c) / 100).toLocaleString(localeCourante(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const signe = (x) => (x > 0 ? '+' : x < 0 ? '−' : '');

// Le texte d'UN état (le même partout).
export function texteDeclare(D) {
  if (D.etat === 'enCours') return tr('dac7v.lecture');
  if (D.etat !== 'lu') return tr('dac7v.pasSu');
  const date = D.luLe ? new Date(D.luLe).toLocaleDateString(localeCourante()) : '—';
  return tr('dac7v.lu', { n: D.n, eur: eurFr(D.centimes), date });
}
export function texteEcart(E) {
  return tr('dac7v.ecart', { n: Math.abs(E.n), signe: signe(E.n), montant: `${signe(E.centimes)}${eurFr(Math.abs(E.centimes))}` });
}

// Dans la carte DAC7 d'UN compte Vinted (src/Dac7Comptes.jsx) : ce que Vinted déclare pour CE compte et CETTE année, et
// l'écart avec le compteur de VRM de la même carte (`k.n`, `k.centimes`) — seulement si les deux sont lus et que le
// compteur de VRM ne manque de rien (« au moins » : un écart serait faux).
export function LigneDeclareVinted({ decl, uid, annee, k }) {
  const D = etatDeclareDac7(decl, uid, annee);
  const vrm = k && k.etat === 'lu' && !k.partiel ? { etat: 'lu', n: k.n, cts: k.centimes } : null;
  const E = ecartDac7(D, vrm);
  return (
    <div className="vrm-d7-note" data-dac7-declare={D.etat} data-dac7-declare-compte={uid} data-dac7-declare-n={D.etat === 'lu' ? D.n : ''} data-dac7-declare-eur={D.etat === 'lu' ? (D.centimes / 100).toFixed(2) : ''}
      data-dac7-ecart-n={E ? E.n : ''} data-dac7-ecart-eur={E ? (E.centimes / 100).toFixed(2) : ''}>
      <span>{texteDeclare(D)}</span>
      {E ? <b className="vrm-d7-ecart" style={{ display: 'block' }}>{texteEcart(E)}</b> : null}
    </div>
  );
}
