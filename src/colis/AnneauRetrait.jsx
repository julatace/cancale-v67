// ════════════════════════════════════════════════════════════════════════════
//  L'ANNEAU DE RETRAIT (21 déc. 2026, Julien : « comme Kops, un anneau qui se remplit ou se vide »)
//  Le temps qui reste avant la date limite d'un colis à retirer : plein = tout le temps devant soi, presque vide =
//  le dernier jour. Couleur : l'accent (jamais orange) ; le dernier jour se dit par la GRAISSE du chiffre, pas par
//  une couleur. Une limite estimée (arrivée + garde du transporteur, aucune lue) se dessine en pointillé et se dit.
//  Réutilisable (Colis, Achats) : `<AnneauRetrait limite={x.limite} arriveeMs={x.arriveeMs}/>`.
//  Règle pure : `anneauRetrait` (src/colis/retraitsNumeros.js).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { anneauRetrait } from './retraitsNumeros.js';
import './anneau.css';

// La fin du dernier jour d'une limite { jour: 'AAAA-MM-JJ', at: ISO } : l'heure lue si elle existe, sinon 23 h 59.
export function limiteEnMs(limite) {
  if (!limite || typeof limite !== 'object') return null;
  const at = Date.parse(String(limite.at || ''));
  if (Number.isFinite(at)) return at;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(limite.jour || ''));
  if (!m) return null;
  const d = new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59);
  return Number.isFinite(d.getTime()) ? d.getTime() : null;
}

export function AnneauRetrait({ limite = null, arriveeMs = null, gardeJ = null, taille = 40, maintenant = null }) {
  const lue = !!(limite && limite.source === 'lue');
  const lim = limiteEnMs(limite);
  const g = Number.isFinite(Number(limite && limite.garde)) ? Number(limite.garde) : (Number.isFinite(gardeJ) ? gardeJ : 7);
  const a = anneauRetrait({ limiteMs: lim, arriveeMs, gardeJ: g, estimee: !lue }, maintenant || Date.now());
  if (!a || a.depasse) return null;
  const r = 15.5, c = 2 * Math.PI * r;
  const plein = c * a.fraction;
  const n = a.jours;
  const texte = a.dernierJour ? tr('anneau.dernierJour') : tr('anneau.joursAria', { n: n + 1 });
  const aria = (a.estimee ? tr('anneau.estime') + ' · ' : '') + texte;
  return (
    <span className={'n-anneau' + (a.dernierJour ? ' is-dernier' : '') + (a.estimee ? ' is-estime' : '')} role="img" aria-label={aria} title={aria}
      data-anneau="" data-anneau-fraction={a.fraction.toFixed(2)} data-anneau-jours={String(n)} data-anneau-estime={a.estimee ? '1' : '0'} style={{ width: taille, height: taille }}>
      <svg viewBox="0 0 36 36" width={taille} height={taille} aria-hidden="true" focusable="false">
        <circle className="n-anneau-fond" cx="18" cy="18" r={r} fill="none" strokeWidth="3"/>
        <circle className="n-anneau-reste" cx="18" cy="18" r={r} fill="none" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={`${plein} ${c}`} transform="rotate(-90 18 18)"/>
      </svg>
      <span className="n-anneau-n" aria-hidden="true">{a.dernierJour ? '!' : String(n + 1)}</span>
    </span>
  );
}

export default AnneauRetrait;
