// « compte_x : ventes pas encore lues » et le geste (1er janv. 2027) : la même ligne sous les carrés d'Argent et dans Statistiques. Un compte
// relié dont VRM n'a jamais lu les ventes ne publie rien (§5) : la case ne doit ni attendre sans fin, ni se taire.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Bouton } from '../natif/Bouton.jsx';
import './comptes-pas-lus.css';
// Dans « ce qui manque » d'un total (`venduManque`) : les comptes seuls (ni un site, ni « lecture en cours »).
const PAS_UN_COMPTE = new Set(['Leboncoin', 'eBay', 'Vestiaire', 'lecture en cours']);
export const nomsComptesPasLus = (manque) => (Array.isArray(manque) ? manque : []).filter((x) => typeof x === 'string' && x && !PAS_UN_COMPTE.has(x));
export function ComptesPasLus({ noms = [] }) {
  if (!noms.length) return null;
  return <p className="n-cpl" role="status" data-comptes-pas-lus={noms.join(',')}><span>{tr('dg.comptes.titre', { n: noms.length, comptes: noms.join(', ') })}</span>
    <Bouton variante="teinte" onClick={() => { try { window.open('https://www.vinted.fr', '_blank', 'noopener'); } catch (_) { /* hors navigateur */ } }} attrs={{ 'data-cpl-geste': 'vinted' }}>{tr('dg.g.ouvrirVinted')}</Bouton></p>;
}
