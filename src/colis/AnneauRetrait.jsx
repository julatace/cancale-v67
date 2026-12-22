// ════════════════════════════════════════════════════════════════════════════
//  L'ANNEAU DE RETRAIT (21 déc. 2026, Julien : « comme Kops, un rond qui se remplit en fonction de la date d'expiration »)
//  UN SEUL dessin d'anneau dans VRM : `AnneauDelai` (src/natif/AnneauDelai.jsx, ses choix du 17 et du 21 déc. : il se
//  remplit de l'arrivée à la date limite, encre neutre, accent ardoise + gras vers la fin, jamais orange ; estimée ⇒
//  pointillés et « ≈ », jamais pleine). Ce composant ne fait que traduire une carte « à retirer » ({ limite, arriveeMs })
//  en ses entrées : réutilisable partout (Colis, Achats) par `<AnneauRetrait limite={x.limite} arriveeMs={x.arriveeMs}/>`.
//  Sans limite lue : arrivée + garde du transporteur (estimée, dite). Rien de su ⇒ rien (jamais un faux délai).
//  Règle pure : `anneauRetrait` (src/colis/retraitsNumeros.js), même calcul que le banc.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { AnneauDelai } from '../natif/AnneauDelai.jsx';
import { date as dateLangue } from '../i18n/index.js';   // la date dans SA langue (jamais celle du navigateur)

const J = 86400000;
// La fin du dernier jour d'une limite { jour: 'AAAA-MM-JJ', at: ISO } : l'heure lue si elle existe, sinon 23 h 59 (heure locale).
export function limiteEnMs(limite) {
  if (!limite || typeof limite !== 'object') return null;
  const at = Date.parse(String(limite.at || ''));
  if (Number.isFinite(at)) return at;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(limite.jour || ''));
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59).getTime();
}
const jourCourt = (ms) => { try { return dateLangue(new Date(ms), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };

export function AnneauRetrait({ limite = null, arriveeMs = null, gardeJ = null }) {
  const lue = limite && limite.source === 'lue';
  let finMs = limite && limite.source !== 'inconnue' ? limiteEnMs(limite) : null;
  const garde = Number.isFinite(Number(gardeJ)) && Number(gardeJ) > 0 ? Number(gardeJ) : (limite && Number(limite.garde) > 0 ? Number(limite.garde) : 7);
  if (!Number.isFinite(finMs) && Number.isFinite(arriveeMs) && arriveeMs > 0) finMs = arriveeMs + garde * J;
  if (!Number.isFinite(finMs)) return null;
  return (
    <AnneauDelai finMs={finMs} debutMs={Number.isFinite(arriveeMs) && arriveeMs > 0 ? arriveeMs : null} fenetre={garde}
      estimee={!lue} date={jourCourt(finMs)} sorte="retrait" attrs={{ 'data-anneau-retrait': '' }}/>
  );
}
export default AnneauRetrait;
