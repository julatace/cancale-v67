// ════════════════════════════════════════════════════════════════════════════
//  UNE SAISIE COURTE DANS UNE VRAIE FEUILLE VRM (23 déc. 2026, lot finitions-ebay — décision de Julien, « oui fais tout »)
// ════════════════════════════════════════════════════════════════════════════
// Remplace les `window.prompt` d'eBay → Gérer : répondre à un avis (80 caractères, la limite d'eBay), nommer ou renommer un
// rayon de boutique (35), proposer un prix sous une question. La feuille de src/natif/Feuille.jsx porte déjà le portail,
// le retour (`FermeAuRetourUi`), Échap et le piège de focus ; ici : un libellé, le champ (≥ 44 px), le compte des caractères,
// la raison d'un refus DITE, et le bouton du geste — éteint tant que la saisie n'est pas valable. Rien ne part d'ici :
// `onValider(texte)` rend la main à l'écran, qui demande SA confirmation avant d'écrire chez eBay.
// Audit : scripts/audit-ebay-saisies.cjs (aucun `window.prompt` dans src/, chaque geste passe par cette feuille).
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Feuille, Actions, Glyphe } from '../../natif/index.js';
import './gerer.css';

// `verifier(texte)` ⇒ '' si valable, sinon la raison à dire (déjà traduite).
export default function FeuilleSaisie({ titre, libelle, depart = '', max = 80, multiligne = false, inputMode = 'text', placeholder = '',
  verifier = null, libelleOk, icone = 'check', onValider, onFermer, attrs = null }) {
  const [v, setV] = React.useState(String(depart || ''));
  const id = React.useId();
  const t = v.trim();
  const raison = !t ? tr('efin.saisie.vide') : t.length > max ? tr('efin.saisie.trop', { max }) : (verifier ? verifier(t) : '') || '';
  const pareil = depart && t === String(depart).trim();
  const ok = !raison && !pareil;
  const valider = () => { if (ok) onValider(t); };
  const champ = {
    id, value: v, maxLength: max + 20, placeholder, autoFocus: true, 'aria-describedby': id + '-aide', 'aria-invalid': t && raison ? 'true' : undefined,
    onChange: (e) => setV(e.target.value), 'data-efin-saisie-champ': '',
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={titre} attrs={{ 'data-efin-saisie': '', ...(attrs || {}) }}>
      <div className="ebg-feuille efin-saisie">
        <label className="efin-saisie-lib" htmlFor={id}>{libelle}</label>
        {multiligne
          ? <textarea {...champ} rows={3} className="efin-saisie-champ"/>
          : <input {...champ} inputMode={inputMode} className="efin-saisie-champ" enterKeyHint="done" onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); valider(); } }}/>}
        <p id={id + '-aide'} className="efin-saisie-aide" data-efin-saisie-raison={t && raison ? '1' : '0'} aria-live="polite">
          {t && raison ? raison : tr('efin.saisie.restant', { n: Math.max(0, max - t.length) })}
        </p>
        <Actions className="n-actions-cible" elements={[
          { cle: 'ok', icone: <Glyphe nom={icone}/>, libelle: libelleOk, plein: true, onClick: valider, indisponible: !ok, raison: raison || (pareil ? tr('efin.saisie.pareil') : ''), attrs: { 'data-efin-saisie-ok': ok ? '1' : '0' } },
          { cle: 'annuler', icone: <Glyphe nom="close"/>, libelle: tr('efin.annuler'), onClick: onFermer, attrs: { 'data-efin-saisie-annuler': '' } },
        ]}/>
      </div>
    </Feuille>
  );
}
