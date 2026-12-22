// ════════════════════════════════════════════════════════════════════════════
//  « TON MOIS DE NOVEMBRE AVEC VRM » SUR AUJOURD'HUI — une fois par mois (22 déc. 2026, lot bilan-vacances).
//  La règle : `bilanAProposer` (src/bilanMoisPartage.js) — du 1er au 10, tant qu'il ne l'a pas ouverte. Son toucher range le
//  mois comme vu, pose la demande d'ouverture et mène à Statistiques, qui ouvre Mes chiffres et la feuille du mois dernier
//  (src/ecrans/Stats.jsx → src/natif/ecrans/StatsVendeur.jsx → src/natif/BilanPartage.jsx). Rien n'est lu ni envoyé d'ici.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLoc } from '../i18n/index.js';
import { Groupe, Rangee } from './index.js';
import { bilanAProposer, bornesMois, CLE_BILAN_VU, CLE_BILAN_OUVRIR } from '../bilanMoisPartage.js';

const lire = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };

export default function RappelBilanMois({ onNav = null, Icon = null, maintenant: mFixe = null }) {
  const maintenant = mFixe || Date.now();
  const [vu, setVu] = React.useState(() => lire(CLE_BILAN_VU));
  const k = bilanAProposer({ maintenant, vu });
  if (!k || typeof onNav !== 'function') return null;
  const mois = dateLoc(bornesMois('precedent', maintenant).de, { month: 'long' });
  const ouvrir = () => {
    try { localStorage.setItem(CLE_BILAN_VU, k); localStorage.setItem(CLE_BILAN_OUVRIR, JSON.stringify({ k, t: Date.now() })); } catch (_) {}
    setVu(k);
    onNav('dashboard');
  };
  return (
    <Groupe attrs={{ 'data-bilan-rappel': k }}>
      <Rangee icone={Icon ? <Icon name="chart" size={22}/> : null} titre={tr('bilanPartage.rappel.titre', { mois })} sousTitre={tr('bilanPartage.rappel.sous')}
        fin="chevron" onClick={ouvrir} attrs={{ 'data-bilan-rappel-ouvrir': '' }}/>
    </Groupe>
  );
}
