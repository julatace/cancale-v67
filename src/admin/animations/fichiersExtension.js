// Les VRAIS fichiers de l'extension que l'onglet « Animations » sait jouer (./Scenes.jsx) : leur adresse, jamais une copie écrite à la main.
import visite from '../../../vinted-sync-extension/vrm-visite.js?url';
import ui from '../../../vinted-sync-extension/vrm-ui.js?url';
import bilan from '../../../vinted-sync-extension/vrm-bilan.js?url';
import fenetre from '../../../vinted-sync-extension/popup.html?raw';
export { visite, ui, bilan };
// Le style de la fenêtre de l'extension (popup.html), pour que la visite y ait son vrai décor.
export const styleFenetre = [...String(fenetre).matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
