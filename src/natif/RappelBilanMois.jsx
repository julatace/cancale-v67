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
import { questionPosee, noterQuestion } from '../App.jsx';   // (23 déc.) ouverte une fois = sur tous ses appareils (src/questionsPosees.js)

const lire = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };

export default function RappelBilanMois({ onNav = null, Icon = null, maintenant: mFixe = null }) {
  const maintenant = mFixe || Date.now();
  const [vu, setVu] = React.useState(() => lire(CLE_BILAN_VU));
  // À l'ordinateur, Aujourd'hui peut rester monté (ou monté deux fois) pendant qu'il ouvre le bilan : chaque rangée relit le
  // registre quand l'une d'elles l'a touché (événement de la page, ou d'un autre onglet) — une fois par mois, partout.
  React.useEffect(() => {
    const relire = () => setVu(lire(CLE_BILAN_VU));
    const surStockage = (e) => { if (!e || e.key === CLE_BILAN_VU) relire(); };
    relire();
    window.addEventListener('vrm-bilan-vu', relire); window.addEventListener('storage', surStockage); window.addEventListener('focus', relire);
    return () => { window.removeEventListener('vrm-bilan-vu', relire); window.removeEventListener('storage', surStockage); window.removeEventListener('focus', relire); };
  }, []);
  const k = bilanAProposer({ maintenant, vu });
  if (!k || typeof onNav !== 'function' || questionPosee('bilanMois:' + k)) return null;
  const mois = dateLoc(bornesMois('precedent', maintenant).de, { month: 'long' });
  const ouvrir = () => {
    try { localStorage.setItem(CLE_BILAN_VU, k); localStorage.setItem(CLE_BILAN_OUVRIR, JSON.stringify({ k, t: Date.now() })); } catch (_) {}
    noterQuestion('bilanMois:' + k, 'oui');
    setVu(k);
    try { window.dispatchEvent(new Event('vrm-bilan-vu')); } catch (_) {}
    onNav('dashboard');
  };
  return (
    // `data-copie-exclure` : jamais dans la copie instantanée d'Aujourd'hui (src/copieEcran.js) — sinon, une fois touchée, la
    // copie la repeignait à l'ouverture suivante (banc bilan-partage M, 1512 : « vu » posé, la rangée encore là).
    <Groupe attrs={{ 'data-bilan-rappel': k, 'data-copie-exclure': '' }}>
      <Rangee icone={Icon ? <Icon name="chart" size={22}/> : null} titre={tr('bilanPartage.rappel.titre', { mois })} sousTitre={tr('bilanPartage.rappel.sous')}
        fin="chevron" onClick={ouvrir} attrs={{ 'data-bilan-rappel-ouvrir': '' }}/>
    </Groupe>
  );
}
