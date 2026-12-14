// ── src/onglets/EspaceEbayChoix.jsx — l'onglet « eBay » de la barre au choix (9 déc.) ────────────────────────────────────
// L'ESPACE eBay (un écran à lui) se construit en parallèle (branche claude/espace-ebay). Cet onglet le charge À LA DEMANDE
// s'il existe — `src/espaces/EspaceEbay.jsx` (export par défaut ou `EspaceEbay`), ou l'export `EspaceEbay` de
// src/ebay/EspaceEbay.jsx — et sinon RETOMBE PROPREMENT sur ce qui sert d'espace eBay aujourd'hui : Ventes filtrée sur eBay
// (l'ancien chemin `plat_ebay`, src/navigationTache.js). Jamais un écran blanc : pendant le chargement, l'attente de l'app.
// `import.meta.glob` : un fichier absent ne casse pas la construction (la liste est simplement vide).
import React from 'react';

const MODULES = import.meta.glob(['../espaces/EspaceEbay.jsx', '../ebay/EspaceEbay.jsx']);
const ORDRE = ['../espaces/EspaceEbay.jsx', '../ebay/EspaceEbay.jsx'];

export async function chargerEspaceEbay(modules = MODULES) {
  for (const chemin of ORDRE) {
    const f = modules[chemin]; if (!f) continue;
    try { const m = await f(); const C = (m && (m.EspaceEbay || (chemin.startsWith('../espaces/') ? m.default : null))) || null; if (C) return C; } catch (_) { /* morceau absent : le suivant */ }
  }
  return null;
}

export function EspaceEbayChoix({ repli, attente = null, ...props }) {
  const [C, setC] = React.useState(undefined);   // undefined : on cherche · null : pas d'espace · composant
  React.useEffect(() => { let vivant = true; chargerEspaceEbay().then((x) => { if (vivant) setC(() => x); }); return () => { vivant = false; }; }, []);
  React.useEffect(() => { if (C === null && repli) repli(); }, [C, repli]);
  if (C === undefined || C === null) return <div data-espace-ebay-choix={C === null ? 'repli' : 'attente'}>{attente}</div>;
  return <div data-espace-ebay-choix="ecran" style={{ display: 'contents' }}><C {...props}/></div>;
}

export default EspaceEbayChoix;
