// ── src/ebay/BordereauxEbaySuite.jsx — LES BORDEREAUX eBAY « À LA SUITE » (23 déc., lot ebay-parite, chantier 1) ──
// Ouverte par « N étiquettes eBay » dans Ventes → À envoyer (téléphone et ordinateur). La règle et la doc : ./bordereauxSuite.js.
// Une phrase visible, le reste sous « Pourquoi ? » ; UN plein : « Ouvrir la suivante · 1/3 » (une page eBay par toucher,
// la rangée passe « Ouverte ») ; « Toutes sur eBay » ouvre la liste « à expédier » de Seller Hub. Rien n'est acheté (§2.8).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { bordereauxEbaySuite, suivante } from './bordereauxSuite.js';

const ouvrir = (url) => { try { window.open(url, '_blank', 'noopener'); } catch (_) { /* rien */ } };

export default function BordereauxEbaySuite({ rangs = [], onFermer }) {
  const S = bordereauxEbaySuite(rangs);
  const [ouvertes, setOuvertes] = React.useState(() => new Set());
  const prochaine = suivante(S.surEbay, ouvertes);
  const ouvrirUne = (x) => { ouvrir(x.url); setOuvertes((o) => new Set(o).add(x.cle)); };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('ebp23.bord.titre')} attrs={{ 'data-ebp-bord': String(S.surEbay.length), 'data-ebp-bord-pdf': String(S.dansPdf) }}
      pied={prochaine
        ? <Bouton variante="plein" large onClick={() => ouvrirUne(prochaine)} attrs={{ 'data-ebp-bord-suivante': prochaine.cle, 'data-ebp-bord-rang': prochaine.rang + '/' + prochaine.total }}>{tr('ebp23.bord.suivante', { i: prochaine.rang, n: prochaine.total })}</Bouton>
        : <Bouton variante="plein" large onClick={onFermer} attrs={{ 'data-ebp-bord-fini': '' }}>{tr('ebp23.bord.fini')}</Bouton>}>
      <p style={{ margin: '0 var(--n-marge, 16px) 4px', color: 'var(--n-encre-2)' }} data-ebp-bord-court="">{tr('ebp23.bord.court')}</p>
      <div style={{ margin: '0 var(--n-marge, 16px) 8px' }}><Pourquoi attrs={{ 'data-ebp-bord-pourquoi': '' }}><p>{tr('ebp23.bord.pourquoi')}</p></Pourquoi></div>
      {S.dansPdf ? <Groupe><Rangee titre={tr('ebp23.bord.dansPdf', { n: S.dansPdf })} attrs={{ 'data-ebp-bord-dans-pdf': String(S.dansPdf) }}/></Groupe> : null}
      <Groupe titre={tr('ebp23.bord.surEbay', { n: S.surEbay.length })}>
        {S.surEbay.map((x) => (
          <Rangee key={x.cle} titre={(x.num ? 'N°' + x.num + ' · ' : '') + x.titre} sousLignes={1} valeur={ouvertes.has(x.cle) ? tr('ebp23.bord.ouverte') : null}
            fin="chevron" onClick={() => ouvrirUne(x)} attrs={{ 'data-ebp-bord-ligne': x.cle, 'data-ebp-bord-ouverte': ouvertes.has(x.cle) ? '1' : '0' }}/>
        ))}
        <Rangee titre={tr('ebp23.bord.toutes')} sousTitre={tr('ebp23.bord.toutesSous')} sousLignes={2} fin="chevron" onClick={() => ouvrir(S.lienTous)} attrs={{ 'data-ebp-bord-toutes': S.lienTous }}/>
      </Groupe>
    </Feuille>
  );
}
