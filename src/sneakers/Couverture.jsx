// ── src/sneakers/Couverture.jsx — la couverture de la cote, DITE PAR SITE (28 nov. 2026, lot cote-entonnoir-prix) ─────
// « Ventes lues : Vinted 12 · eBay 3 · Leboncoin pas lu · Vestiaire 0 » : un site pas lu est dit « pas lu » (jamais 0),
// les ventes écartées (prix pas lu, pas datée, autre devise) sont comptées à côté. Rien n'est cliquable : une phrase.
import React from 'react';
import { tr } from '../i18n/index.js';
import { couvertureSites } from './ventesSites.js';

export const NOM_SITE_SNK = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };

export function CouvertureSites({ sites }) {
  if (!sites) return null;
  const l = couvertureSites(sites);
  return (
    <p className="snk-note snk-couverture" data-snk-couverture="">
      {tr('snk.couv.titre')}{' '}
      {l.map((x, i) => (
        <span key={x.site} data-snk-couv-site={x.site} data-snk-couv-etat={x.etat} data-snk-couv-n={x.n == null ? '' : String(x.n)}>
          {i ? ' · ' : ''}{NOM_SITE_SNK[x.site]} {x.etat === 'lu' ? String(x.n) : x.etat === 'lecture' ? '…' : tr('snk.couv.pasLu')}
          {x.etat === 'lu' && x.ecartees ? ' ' + tr('snk.couv.ecartees', { n: x.ecartees }) : ''}
        </span>
      ))}
    </p>
  );
}

// « dont Vinted 3, Leboncoin 1 » : les sites qui font CETTE cote.
export function texteParSite(parSite) {
  const e = Object.entries(parSite || {}).filter(([s, n]) => NOM_SITE_SNK[s] && n > 0);
  if (!e.length) return '';
  return tr('snk.cote.parSite', { liste: e.map(([s, n]) => NOM_SITE_SNK[s] + ' ' + n).join(', ') });
}
