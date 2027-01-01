// La carte de la langue détectée (14 nov., n° 141), à part (1er janv. 2027) : sinon elle tirait tout l'accueil des nouveaux (≈ 25 Ko) avec elle.
import React from 'react';
import { tr, LANGUES, NOMS_LANGUES, choisirLangue, langueDetectee, langueChoisie, noterLangueDetecteeVue } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import './accueil-nouveaux.css';
import '../design/debut.css';

const Globe = () => <svg width={22} height={22} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 100 18 9 9 0 000-18z M3 12h18 M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// ══ 141 · « VRM EST EN … (LA LANGUE DE TON TÉLÉPHONE) » ═══════════════════════
// Une carte, une fois, seulement quand la langue vient du téléphone (aucun choix fait) et
// n'est pas le français. « Changer » : le choix explicite, synchronisé (`save`).
export function LangueDetecteeCarte({ save }) {
  const l = useLangue();
  const [, maj] = React.useReducer((x) => x + 1, 0);
  const d = langueDetectee();
  if (!d || d.vu || langueChoisie() || l === 'fr' || d.l !== l) return null;
  const garder = () => { noterLangueDetecteeVue(); maj(); };
  return (
    <section className="vrm-an-langue" data-langue-detectee={l} aria-label={tr('reglages.langue.lib')}>
      <span className="vrm-an-pastille"><Globe/></span>
      <p>{tr('nouveaux.langue.texte', { langue: NOMS_LANGUES[l] })}</p>
      <label className="vrm-an-langue-choix">
        <span className="vrm-an-sr">{tr('reglages.langue.lib')}</span>
        <select value={l} data-langue-changer="" onChange={(e) => { noterLangueDetecteeVue(); choisirLangue(e.target.value, save).then(maj); }}>
          {LANGUES.map((x) => <option key={x} value={x} lang={x}>{NOMS_LANGUES[x]}</option>)}
        </select>
      </label>
      <button type="button" className="vrm-an-secondaire vrm-an-langue-ok" data-langue-garder="" onClick={garder}>{tr('nouveaux.ok')}</button>
    </section>
  );
}
