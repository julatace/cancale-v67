// ── LA CORRESPONDANCE D'UN SITE, DANS « PUBLIER PARTOUT » (15 nov.) — règle : src/correspondances.js ──
// En tête de chaque case : d'où part l'annonce (sa catégorie Vinted) et où elle arrive
// sur CE site (catégorie, univers, type, taille, état, couleur, marque), dans les mots
// du site. Une correspondance pas sûre se DEMANDE ici, avec les valeurs du site ; SA
// réponse est retenue pour cette catégorie Vinted (l'hôte l'écrit, sur son clic).
// eBay : les catégories viennent d'eBay lui-même (API Taxonomy, sur son jeton) ; la
// meilleure est choisie d'avance, « à vérifier » (1er janv. 2027).
import React from 'react';
import { tr } from './i18n/index.js';
import { texteFiche } from './correspondances.js';
import ChoixCategorieEbay from './ebay/ChoixCategorieEbay.jsx';

const NOM = (champ, fiche) => tr('corr.champ.' + (champ === 'taille' && fiche && fiche.valeurs && /chaussure/i.test(fiche.valeurs.sousNom || '') ? 'pointure' : champ));
const montreVal = (champ, v) => {
  if (v == null || v === '') return '';
  if (champ === 'etat' && /^\d{4}$/.test(String(v))) return tr('corr.ebayEtat.' + v);
  if (champ === 'categorie' && typeof v === 'object') return v.chemin || v.nom || v.id;
  return String(v);
};

function DemandeChoix({ cle, d, fiche, valeur, onChoix, disabled }) {
  return (
    <label className="vrm-pp-demande vrm-pp-corr-demande" data-pp-corr-demande={cle} data-bloque={d.bloque ? '1' : '0'}>
      <span>{NOM(d.champ, fiche)}{d.bloque ? <small className="vrm-pp-demande-mot">{tr('partout.demande.champ')}</small> : null}</span>
      <select value={valeur || ''} disabled={disabled} onChange={(e) => onChoix(e.target.value)} data-pp-corr-choix={cle}>
        <option value="">{tr('partout.demande.choisir')}</option>
        {d.choix.map((v) => <option key={v} value={v}>{v}</option>)}
      </select>
    </label>
  );
}

// (1er janv. 2027, v22-vers-ebay) La meilleure catégorie d'eBay pour SA catégorie Vinted est déjà choisie, « à vérifier » : elle vaut pour
// CETTE annonce ; seul SON toucher est retenu pour la catégorie Vinted (`aVerifier` passe à l'hôte, qui n'écrit alors rien).
function ChoixEbay({ l, x, catVerifier, onChercherEbay, onRepondre, disabled }) {
  const M = React.useMemo(() => ({ categoriesEbayPour: onChercherEbay, load: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } } }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const f = x.corr || {};
  return (
    <div className="vrm-pp-corr-ebay" data-pp-corr-ebay="">
      <ChoixCategorieEbay M={M} catalogId={f.catalogId || ''} chemin={f.chemin || ''} titre={l.titre || ''} valeur={f.valeurs && f.valeurs.categorie && f.valeurs.categorie.id ? { ...f.valeurs.categorie, aVerifier: catVerifier } : null} disabled={disabled} montrerDepart={false}
        onChoisir={(c) => onRepondre(l.id, 'ebay', 'categorie', c)}/>
    </div>
  );
}

// La correspondance de la case `x` (sortie `lignePartout`, `x.corr` = `ficheSite`).
export default function CorrespondanceSite({ l, x, enCours, onRepondre, onChercherEbay, catVerifier = false, nomSite }) {
  const f = x.corr;
  if (!f) return null;
  const rep = (champ, v) => onRepondre && onRepondre(l.id, x.site, champ, v);
  const cible = texteFiche(f);
  const nDemandes = f.demandes.length;
  const sure = !nDemandes && !f.hors;
  const criteres = x.site === 'leboncoin' ? ['taille', 'etat', 'couleur', 'marque'] : x.site === 'ebay' ? ['etat', 'pointureEU'] : [];
  return (
    <div className="vrm-pp-corr" data-pp-corr={x.site} data-pp-corr-connue={f.connue ? '1' : '0'} data-pp-corr-demandes={nDemandes} data-pp-corr-sure={sure ? '1' : '0'}
      data-pp-corr-catalogue={f.catalogId || ''}>
      <p className="vrm-pp-corr-vinted" data-pp-corr-vinted="">
        <span>{tr('corr.depuis')}</span> <b>{f.chemin ? f.chemin.replace(/ > /g, ' › ') : f.catalogId ? tr('corr.catNum', { id: f.catalogId }) : tr('corr.pasLue')}</b>
      </p>
      {f.hors ? <p className="vrm-pp-raison" data-pp-corr-hors="">{tr('corr.hors', { site: nomSite })}</p> : (
        <p className="vrm-pp-corr-cible" data-pp-corr-cible={cible}>
          <span>{tr('corr.vers', { site: nomSite })}</span> <b>{cible || tr('corr.aChoisir')}</b>
          {sure ? <span className="vrm-pp-corr-ok" aria-label={tr('corr.sure')}> ✓</span> : null}
        </p>
      )}
      {!f.hors && criteres.some((k) => f.valeurs[k]) ? (
        <ul className="vrm-pp-corr-vals">
          {criteres.filter((k) => f.valeurs[k]).map((k) => (
            <li key={k} data-pp-corr-val={k} data-pp-corr-origine={f.origine[k] || ''}><span>{k === 'pointureEU' ? tr('corr.champ.pointureEU') : NOM(k, f)}</span> <b>{montreVal(k, f.valeurs[k])}</b></li>
          ))}
        </ul>
      ) : null}
      {f.raison === 'categorie-pas-lue' && !f.hors ? <p className="vrm-pp-aide" data-pp-corr-pas-lue="">{tr('corr.pasLueAide')}</p> : null}
      {x.site === 'vestiaire' && !f.hors && !f.posee && (f.valeurs.sous || nDemandes) ? <p className="vrm-pp-aide" data-pp-corr-vc-finir="">{tr('corr.vcFinir')}</p> : null}
      {f.demandes.filter((d) => d.choix.length).map((d) => (
        <DemandeChoix key={d.champ} cle={`${x.site}:${d.champ}`} d={d} fiche={f} disabled={enCours} onChoix={(v) => rep(d.champ, v)}/>
      ))}
      {x.site === 'ebay' && onChercherEbay && (!f.valeurs.categorie || catVerifier) ? <ChoixEbay l={l} x={x} catVerifier={catVerifier} onChercherEbay={onChercherEbay} onRepondre={onRepondre} disabled={enCours}/> : null}
      {x.site === 'ebay' && f.valeurs.categorie && !catVerifier ? (
        <button type="button" className="sb-lien" disabled={enCours} data-pp-corr-ebay-changer={l.id} onClick={() => rep('categorie', null)}>{tr('corr.ebay.changer')}</button>
      ) : null}
      {nDemandes && f.catalogId ? <p className="vrm-pp-aide" data-pp-corr-retenue="">{tr('corr.retenue')}</p> : null}
    </div>
  );
}
