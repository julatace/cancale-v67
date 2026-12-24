// ═══════════════════════════════════════════════════════════
//  « UNE VIDÉO = UN CODE » — LES CHIFFRES DE CHAQUE CODE SUR LA PAGE DU CRÉATEUR (24 déc., prop. 96)
//  Les sous-codes existent depuis le 23 déc. (api/_lib/affiliation.js `verdictCode`, « LEO-TIKTOK » ; créés par
//  OutilsLien.jsx `ChoisirCode`). Ici, SA page montre, code par code, les clics et les inscrits venus par chacun
//  (`vuePartenaire` → `codes`, api/_lib/affiliation.js `codesEtChiffresDe`) : des NOMBRES, jamais qui.
//  `codes` null ⇒ « pas lu » (jamais des zéros) ; un nombre pas lu ⇒ « — ».
// ═══════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';

const nb = (x) => (Number.isInteger(x) ? String(x) : '—');
export default function CodesCampagne({ codes, codePrincipal }) {
  useLangue();
  return (
    <div data-codes-campagne={codes == null ? 'pas-su' : String(codes.length)}>
      <p className="vrm-pp-libelle">{tr('affc.titre')}</p>
      <p className="vrm-pp-note">{tr('affc.regle', { code: codePrincipal || 'CODE' })}</p>
      {codes == null ? <p className="vrm-pp-note" role="status">{tr('affc.pasSu')}</p>
        : !codes.some((c) => c.canal) ? <p className="vrm-pp-note">{tr('affc.aucun')}</p> : null}
      {codes && codes.length ? (
        <ul className="vrm-pp-codes">
          {codes.map((c) => (
            <li key={c.code} data-code-campagne={c.code} data-clics={nb(c.clics)} data-inscrits={nb(c.inscrits)}>
              <code>{c.code}</code>
              <span>{c.canal ? tr('affc.canal', { canal: c.canal }) : c.principal ? tr('affc.principal') : tr('affc.alias')}</span>
              <span className="vrm-pp-codes-n">{tr('affc.ligne', { c: nb(c.clics), i: nb(c.inscrits) })}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
