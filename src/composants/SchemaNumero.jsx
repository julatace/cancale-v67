// ── src/composants/SchemaNumero.jsx — LE NUMÉRO DE RANGEMENT EN UN DESSIN (1er déc., lot debutant-5) ──
// Julien : « une app compréhensible par un débutant en 3 secondes ». Le N° de rangement est la notion la plus
// importante de VRM ; Paramètres l'expliquait en ~200 mots. Ici, un dessin : le carton marqué « N° 123 » → l'annonce
// avec « N° 123 » → le bordereau tamponné « N° 123 ». Le MÊME numéro sur les trois (c'est tout le message), une phrase.
// SVG en ligne, sans librairie : les traits suivent `currentColor` (l'encre de l'app, clair et sombre), les aplats les
// jetons `--n-*` (src/natif/jetons.css) par des classes (parametres-visuel.css) — aucun bleu, orange, ambre ni violet.
// Rien n'est lu ni écrit : un dessin et une phrase. L'exemple « 123 » est inventé (§2.3), jamais un vrai numéro.
import React from 'react';
import { tr } from '../i18n/index.js';

const N = 123;

// Une plaque « N° 123 » : l'encre pleine, le texte sur l'encre (la « plaque gravée » de l'app).
function Plaque({ x, y, l, etape }) {
  return (
    <g data-schema-etape={etape} data-schema-num={String(N)}>
      <rect className="vrm-schema-plaque" x={x} y={y} width={l} height={22} rx={5}/>
      <text className="vrm-schema-plaque-txt" x={x + l / 2} y={y + 15.5} textAnchor="middle">{tr('nd.schema.num', { n: N })}</text>
    </g>
  );
}

export default function SchemaNumero() {
  const aria = tr('nd.schema.aria');
  return (
    <figure className="vrm-schema-num" data-numeros-schema="">
      <svg viewBox="0 0 336 132" role="img" aria-label={aria} focusable="false">
        <defs>
          <marker id="vrm-schema-fleche" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M1 1 L9 5 L1 9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
          </marker>
        </defs>
        {/* 1. Le carton : un couvercle, une face, le scotch, la plaque. */}
        <g className="vrm-schema-trait">
          <path className="vrm-schema-fond" d="M10 36 L22 18 L82 18 L94 36 Z"/>
          <rect className="vrm-schema-fond" x="10" y="36" width="84" height="58" rx="3"/>
          <line x1="52" y1="18" x2="52" y2="36"/>
        </g>
        <Plaque x={20} y={56} l={64} etape="carton"/>
        {/* Flèche : le même N° passe du carton à l'annonce. */}
        <line className="vrm-schema-trait" x1="100" y1="67" x2="122" y2="67" markerEnd="url(#vrm-schema-fleche)"/>
        {/* 2. L'annonce : un téléphone, la photo d'une paire, la plaque, deux lignes de texte. */}
        <g className="vrm-schema-trait">
          <rect className="vrm-schema-fond" x="130" y="8" width="76" height="90" rx="11"/>
          <rect className="vrm-schema-creux" x="138" y="16" width="60" height="32" rx="5"/>
          <path d="M146 41 C148 34 154 31 160 32 L166 36 C174 37 182 39 188 41 L188 43 L146 43 Z" strokeLinejoin="round"/>
        </g>
        <Plaque x={140} y={56} l={56} etape="annonce"/>
        <g className="vrm-schema-ligne">
          <line x1="140" y1="86" x2="186" y2="86"/>
          <line x1="140" y1="92" x2="172" y2="92"/>
        </g>
        <line className="vrm-schema-trait" x1="214" y1="67" x2="236" y2="67" markerEnd="url(#vrm-schema-fleche)"/>
        {/* 3. Le bordereau : un code-barres, l'adresse, le N° tamponné. */}
        <g className="vrm-schema-trait">
          <rect className="vrm-schema-fond" x="244" y="12" width="82" height="84" rx="4"/>
        </g>
        <g className="vrm-schema-barres">
          {[0, 3, 5, 9, 12, 14, 18, 21, 25, 27, 31, 34, 36, 40, 43, 47, 49, 53, 56, 60].map((d, i) => (
            <rect key={d} x={254 + d} y={20} width={i % 3 === 0 ? 2 : 1.2} height={16}/>
          ))}
        </g>
        <g transform="rotate(-6 285 67)">
          <Plaque x={256} y={56} l={58} etape="bordereau"/>
        </g>
        <g className="vrm-schema-ligne">
          <line x1="254" y1="86" x2="310" y2="86"/>
          <line x1="254" y1="92" x2="292" y2="92"/>
        </g>
        {/* Les noms, sous chaque dessin. */}
        <g className="vrm-schema-nom">
          <text x="52" y="120" textAnchor="middle">{tr('nd.schema.carton')}</text>
          <text x="168" y="120" textAnchor="middle">{tr('nd.schema.annonce')}</text>
          <text x="285" y="120" textAnchor="middle">{tr('nd.schema.bordereau')}</text>
        </g>
      </svg>
      <figcaption>{tr('nd.schema.phrase')}</figcaption>
    </figure>
  );
}
