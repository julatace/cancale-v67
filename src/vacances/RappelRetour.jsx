// ── « TU RENTRES AUJOURD'HUI » SUR AUJOURD'HUI (9 déc. 2026, lot mode-vacances) ──
// Le jour de fin de SON séjour (et après, tant qu'il n'a pas dit « Je suis rentré ») : UNE rangée dans « N choses à
// régler » (src/aujourdhui/AlertesGroupees.jsx) qui ouvre Réglages → Mode vacances, où « Je suis rentré » remet tout.
// La règle : `rappelRetour` (src/vacancesPartout.js). Rien n'est envoyé d'ici. `load` = l'outil de l'app (clé synchronisée).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { CLE_SEJOUR, normaliserSejour, rappelRetour } from '../vacancesPartout.js';

export default function RappelRetour({ load, onOuvrir = null, Icon = null }) {
  const lire = React.useCallback(() => { try { return normaliserSejour(load(CLE_SEJOUR, null)); } catch (_) { return null; } }, [load]);
  const [s, setS] = React.useState(lire);
  React.useEffect(() => { const f = (e) => { if (!e || !e.detail || e.detail.k === CLE_SEJOUR) setS(lire()); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, [lire]);
  if (!s || !rappelRetour(s)) return null;
  return (
    <Groupe attrs={{ 'data-vacp-rappel-journee': s.au }}>
      <Rangee icone={Icon ? <Icon name="home" size={22}/> : null} titre={tr('vacp.rappel.titre')} sousTitre={tr('vacp.rappel.geste')} fin="chevron"
        onClick={onOuvrir ? () => onOuvrir('vacances') : null} attrs={{ 'data-vacp-rappel-ouvrir': '' }}/>
    </Groupe>
  );
}
