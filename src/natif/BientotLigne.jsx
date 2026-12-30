// (30 déc. 2026, lancement — Julien : « rien de visuellement présent […] hormis le fait que ça arrive ») LA SEULE mention des
// plateformes cachées (src/plateformesVisibles.js `PLATEFORMES_BIENTOT`) : UNE ligne grisée, sans geste, sans autre texte,
// « Bientôt : Leboncoin, Vestiaire Collective ». Elle ne se pose que là où une liste de plateformes est montrée (nouveau compte,
// Publier partout, la section des plateformes des Réglages). Interrupteur vide ⇒ rien.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { nomsBientot } from '../plateformesVisibles.js';

const enListe = (l) => { try { return new Intl.ListFormat(localeCourante(), { type: 'unit', style: 'narrow' }).format(l).replace(/\s+/g, ' '); } catch (_) { return l.join(', '); } };

export default function BientotLigne({ className = '' }) {
  const l = nomsBientot();
  if (!l.length) return null;
  return (
    <p className={('n-bientot-ligne ' + className).trim()} data-pf-bientot-ligne="" aria-disabled="true"
      style={{ margin: '10px 16px 4px', fontSize: 13, lineHeight: '18px', color: 'var(--n-encre-3, #8E8E93)', userSelect: 'none', pointerEvents: 'none' }}>
      {tr('pf.bientot.ligne', { sites: l.join(', ') })}
    </p>
  );
}
