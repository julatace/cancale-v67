// La page du banc scripts/bancs/pastille-saisie.cjs (28 déc., lot v18-ebay) : la VRAIE pastille d'état (src/natif/PastilleEtat.jsx) et le
// VRAI dessin (src/natif/index.js : jetons, v3, v4…) au-dessus d'un écran qui défile (`.vrm-app-shell > .vrm-main`), un formulaire
// de mise en vente eBay INVENTÉ (titre, prix, état, pointure, description) — jamais une donnée réelle.
import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../src/natif/index.js';
import { PastilleEtat } from '../../src/natif/PastilleEtat.jsx';

const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
const CHAMPS = ['Titre', 'Prix', 'Quantité', 'État', 'Marque', 'Pointure EU', 'Couleur', 'Matière', 'Département', 'Type', 'Modèle', 'Description'];
function Page() {
  const [pastille, setPastille] = React.useState(P.get('pastille') !== '0');
  window.__pastille = setPastille;
  return (
    <div className="vrm-app-shell" style={{ minHeight: '100dvh' }}>
      <main className="vrm-main" data-banc-main="" style={{ padding: '16px 16px 92px', color: 'var(--n-v3-encre, #0B0B0D)', background: 'var(--n-v3-fond, transparent)' }}>
        <h1 style={{ font: '700 28px/34px system-ui', margin: '8px 0 16px' }}>Vendre sur eBay</h1>
        <form className="ebf" data-saisie-en-cours="ebay" onSubmit={(e) => e.preventDefault()}>
          {CHAMPS.map((c, i) => (
            <label key={c} style={{ display: 'grid', gap: 6, margin: '0 0 14px', font: '500 14px/18px system-ui' }} data-banc-champ={i}>
              {c}
              {c === 'Description' ? <textarea rows={4} defaultValue="Article inventé pour le banc." style={{ minHeight: 96, font: '16px system-ui', padding: 10 }}/>
                : <input defaultValue={c === 'Titre' ? 'Baskets inventées taille 42' : ''} style={{ minHeight: 44, font: '16px system-ui', padding: '0 12px' }}/>}
            </label>
          ))}
          <button type="submit" data-banc-dernier="" style={{ minHeight: 44, width: '100%' }}>Vérifier</button>
        </form>
      </main>
      {pastille ? <PastilleEtat icone={<span>↻</span>} texte="Envoi en cours" sous="nouvel essai" detail="3 changements gardés sur cet appareil" attrs={{ 'data-file-envoi': 3 }}/> : null}
    </div>
  );
}
createRoot(document.getElementById('r')).render(<Page/>);
document.body.setAttribute('data-banc-pret', '');
