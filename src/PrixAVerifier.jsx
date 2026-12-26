// ════════════════════════════════════════════════════════════════════════════
//  « PRIX À VÉRIFIER » — UNE BAISSE LUE SUR VINTED QUI MET L'ARTICLE EN DANGER (24 déc. 2026, proposition 113)
// ════════════════════════════════════════════════════════════════════════════
//  La règle : src/prixAVerifier.js (sous le prix mini, faute de frappe ×10, sous le prix d'achat — une information).
//  Chaque rangée : le N°, l'ancien et le nouveau prix, la raison ; « Remettre 190 € » (SON toucher, confirmé avec le chiffre en
//  grand, par la porte de l'extension : commande `modifier`, au nom du compte de CETTE annonce) et « C'est voulu » (rangé, la
//  même baisse ne se redit plus). Extension pas connectée ⇒ le bouton est éteint et dit pourquoi (`BoutonAgir`).
import React from 'react';
import { tr, localeCourante } from './i18n/index.js';
import { Groupe, Rangee, Plaque, Vignette } from './natif/index.js';
import { BoutonAgir } from './agir/Agir.jsx';
import { envoyerGeste } from './agir/porte.js';

const eur = (c) => (Number.isInteger(c) ? (c / 100).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: c % 100 ? 2 : 0 }) : '—');

export function raisonsPrix(x) {
  return (x.raisons || []).map((r) => (r === 'mini' ? tr('pav.r.mini', { prix: eur(x.miniC) }) : r === 'achat' ? tr('pav.r.achat', { prix: eur(x.achatC) }) : tr('pav.r.frappe'))).join(' · ');
}

export default function PrixAVerifier({ liste, Photo = null, confirmer, onVu, toast = null }) {
  const [envoyes, setEnvoyes] = React.useState({});
  if (!Array.isArray(liste) || !liste.length) return null;
  const remettre = async (x) => {
    let oui = false;
    try { oui = await confirmer(tr('pav.confirmer', { avant: eur(x.avantC), apres: eur(x.apresC), num: x.num || '—' })); } catch (_) { oui = false; }
    if (!oui) return;
    const r = await envoyerGeste({ site: 'vinted', compte: String(x.uid), geste: 'modifier', distGeste: 'modifier',
      args: { id: String(x.id), prixAvant: x.apresC / 100, prix: x.avantC / 100, confirmeC: x.avantC }, confirme: true, num: x.num || '' });
    if (r && r.ok) setEnvoyes((o) => ({ ...o, [x.id]: true }));
    if (typeof toast === 'function') toast(r && r.ok ? tr('pav.envoye', { prix: eur(x.avantC) }) : tr('pav.pasParti'));
  };
  return (
    <Groupe titre={tr('pav.titre', { n: liste.length })} attrs={{ 'data-pav': String(liste.length) }}>
      {liste.map((x) => (
        <Rangee key={x.id + ':' + x.at} vignette={<Vignette src={x.photo || ''} alt="" taille={44} image={x.photo && Photo ? <Photo src={x.photo} alt="" loading="lazy" decoding="async"/> : null}/>}
          plaque={x.num ? <Plaque numero={x.num}/> : null}
          titre={tr('pav.prix', { avant: eur(x.avantC), apres: eur(x.apresC) })}
          sousTitre={raisonsPrix(x)} sousLignes={2}
          pied={<span className="vrm-pav-gestes" style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <BoutonAgir site="vinted" compte={x.uid} geste="modifier" par="file" taille="compact" bloque={!!envoyes[x.id]} onClick={() => remettre(x)}
              attrs={{ 'data-pav-remettre': x.id, 'data-pav-avant': String(x.avantC) }}>{tr('pav.remettre', { prix: eur(x.avantC) })}</BoutonAgir>
            <button type="button" className="sb-lien" data-pav-voulu={x.id} onClick={() => onVu(x)}>{tr('pav.voulu')}</button>
          </span>}
          attrs={{ 'data-pav-ligne': x.id, 'data-pav-raisons': (x.raisons || []).join(','), 'data-pav-apres': String(x.apresC) }}/>
      ))}
    </Groupe>
  );
}
