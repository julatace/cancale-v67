// ── src/aideExtension/AideExtension.jsx — « Aide de l'extension » (23 déc., idée 8 de « Les 8 ») ─────────────────────────
// Paramètres → Aide. Une recherche, puis les questions (un toucher ouvre la réponse), « Réponse sous 24 h » et le lien Discord
// s'il existe (src/contact.js). Hors ligne : rien n'est chargé, tout est dans les textes (tr(), 5 langues). La source et la
// recherche : ./aide.js — la MÊME que le panneau de l'extension (copie vérifiée par scripts/audit-ext-conseils.cjs).
import React from 'react';
import { tr } from '../i18n/index.js';
import { QUESTIONS, REPONSE_SOUS_HEURES, chercher } from './aide.js';
import { discordLien } from '../contact.js';
import '../venirDe/venir-de.css';

export default function AideExtension() {
  const [q, setQ] = React.useState('');
  const entrees = QUESTIONS.map((id) => ({ id, q: tr('aidext.' + id + '.q'), r: tr('aidext.' + id + '.r') }));
  const vues = chercher(entrees, q);
  const discord = discordLien();
  return (
    <div className="n-aidext" data-aide-extension="" data-aidext-n={String(vues.length)}>
      <label className="n-vdi-champ">
        <span>{tr('aidext.chercher')}</span>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('aidext.exemple')} data-aidext-chercher="" enterKeyHint="search"/>
      </label>
      {vues.length ? (
        <div className="n-aidext-liste">
          {vues.map((e) => (
            <details key={e.id} className="n-aidext-q" data-aidext-q={e.id}>
              <summary>{e.q}</summary>
              <p>{e.r}</p>
            </details>
          ))}
        </div>
      ) : <p className="n-vdi-note" data-aidext-vide="">{tr('aidext.vide')}</p>}
      <p className="n-aidext-delai" data-aidext-delai={String(REPONSE_SOUS_HEURES)}>{tr('aidext.delai', { h: REPONSE_SOUS_HEURES })}</p>
      {discord ? <a className="n-aidext-discord" href={discord} target="_blank" rel="noopener noreferrer" data-aidext-discord="">{tr('aidext.discord')}</a> : null}
    </div>
  );
}
