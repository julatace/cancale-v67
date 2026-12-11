// ── src/ebay/ChoixLivraisonEbay.jsx — LA LIVRAISON CHOISIE dans « Vendre sur eBay » (11 déc., lot ebay-publier) ──────
// Le bloc « Livraison » du formulaire : le mode (gérée par eBay · ses règles eBay), la règle choisie parmi celles LUES
// chez eBay (services, prix ou « port offert », point relais, étranger oui/non), et UNE ligne « L'acheteur choisit : … ».
// Le choix par défaut du compte est repris seul ; changé ici, il ne vaut que pour CET article, sauf « Garder pour ce
// compte ». Les règles : src/ebay/livraisonEbay.js. §2.8 : VRM ne pose jamais « livraison gratuite », n'achète rien.
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Groupe, Rangee, Segmente, Bouton, Pourquoi } from '../natif/index.js';

// Ce que l'acheteur verra, en une phrase (le même texte dans le formulaire et le récapitulatif).
export function texteAcheteur(ligne, nomRegle = '') {
  if (!ligne) return '—';
  if (ligne.cle === 'geree') return tr('epubl.liv.acheteur.geree');
  if (ligne.cle === 'politiqueVide') return tr('epubl.liv.acheteur.politiqueVide', { nom: nomRegle || '—' });
  if (ligne.cle !== 'politique') return tr('epubl.liv.acheteur.' + ligne.cle);
  const services = (ligne.services || []).map((s) => {
    const nom = s.relais ? `${s.nom} (${tr('epubl.liv.service.relais')})` : s.nom;
    if (s.offert) return tr('epubl.liv.service.offert', { nom });
    if (s.prixC == null) return tr('epubl.liv.service.calcule', { nom });
    return tr('epubl.liv.service.prix', { nom, prix: monnaie(s.prixC / 100, 'EUR') });
  }).join(' · ');
  return tr('epubl.liv.acheteur.politique', { services }) + ' — ' + tr(ligne.etranger ? 'epubl.liv.acheteur.etranger.oui' : 'epubl.liv.acheteur.etranger.non');
}

export default function ChoixLivraisonEbay({ choix, politiques, colisTexte = '', parDefaut = false, noteGeree = null, pourquoiGeree = null, onMode, onPolitique, onGarder, onRelire }) {
  const mode = (choix && choix.mode) || 'geree';
  const politique = choix && choix.politique;
  return (
    <div className="vrm-eb-livraison" data-ebay-livraison-choix={mode} data-ebay-livraison-etat={(choix && choix.etat) || 'pas-su'}>
      <Segmente libelle={tr('epubl.liv.mode')} valeur={mode} onChange={onMode}
        options={[{ cle: 'geree', libelle: tr('epubl.liv.mode.geree'), attrs: { 'data-ebay-liv-mode': 'geree' } }, { cle: 'politique', libelle: tr('epubl.liv.mode.politique'), attrs: { 'data-ebay-liv-mode': 'politique' } }]}/>
      {mode === 'politique' ? (
        <Groupe titre={tr('epubl.liv.regles')}
          pied={choix && choix.etat === 'a-choisir' ? <span data-ebay-liv-bloque="choisir">{tr('epubl.bloque.livraison.choisir.geste')}</span> : null}
          attrs={{ 'data-ebay-liv-regles': Array.isArray(politiques) ? String(politiques.length) : politiques === null ? 'passu' : 'lecture' }}>
          {choix && choix.blocage && choix.etat !== 'a-choisir' ? (
            <Rangee titre={tr('epubl.bloque.livraison.' + choix.blocage.cle)} sousTitre={tr('epubl.bloque.livraison.' + choix.blocage.cle + '.geste')} ton="ambre" lignes={2} sousLignes={2}
              fin={choix.etat === 'pas-su' || choix.etat === 'introuvable' || choix.etat === 'aucune' ? 'chevron' : null}
              onClick={choix.etat === 'pas-su' || choix.etat === 'introuvable' || choix.etat === 'aucune' ? onRelire : null} attrs={{ 'data-ebay-liv-bloque': choix.blocage.cle }}/>
          ) : null}
          {(Array.isArray(politiques) ? politiques : []).map((p) => (
            <Rangee key={p.id} titre={p.nom || p.id} lignes={2} fin={politique && politique.id === p.id ? 'coche' : null}
              sousTitre={texteAcheteur({ cle: (p.services || []).length ? 'politique' : 'politiqueVide', services: (p.services || []).filter((s) => !s.international).slice(0, 4), etranger: !!p.international }, p.nom) + (p.delai != null ? ' · ' + tr('epubl.liv.delai', { n: String(p.delai) }) : '')}
              sousLignes={2} onClick={() => onPolitique && onPolitique(p.id)}
              attrs={{ 'data-ebay-liv-regle': p.id, 'data-ebay-liv-offert': p.portOffert ? '1' : '0', 'aria-pressed': politique && politique.id === p.id ? 'true' : 'false' }}/>
          ))}
        </Groupe>
      ) : null}
      {/* La phrase de l'acheteur : seulement quand il y a quelque chose à lui dire (le blocage parle sinon, jamais un « — »). */}
      {choix && choix.etat === 'pret' ? (
        <p className="vrm-eb-livraison-acheteur" data-ebay-liv-acheteur={(choix.ligne && choix.ligne.cle) || ''}>
          {texteAcheteur(choix.ligne, politique && politique.nom)}
        </p>
      ) : null}
      {mode === 'geree' ? noteGeree : null}
      {politique && politique.portOffert ? <p className="vrm-eb-livraison-note" data-ebay-liv-offerte="">{tr('epubl.liv.offertTienne')}</p> : null}
      {mode === 'geree' || (politique && politique.calcule) ? <p className="vrm-eb-livraison-note" data-ebay-liv-colis="">{colisTexte || tr('epubl.liv.colisRegle')}</p> : null}
      <div className="vrm-eb-livraison-pied">
        {parDefaut
          ? <span className="vrm-eb-livraison-note" data-ebay-liv-defaut="1">{tr('epubl.liv.garde')}</span>
          : <Bouton variante="texte" indisponible={!(choix && choix.etat === 'pret')} onClick={onGarder} attrs={{ 'data-ebay-liv-garder': '' }}>{tr('epubl.liv.garder')}</Bouton>}
        {mode === 'geree' && pourquoiGeree ? pourquoiGeree : <Pourquoi>{tr('epubl.liv.pourquoi')}</Pourquoi>}
      </div>
    </div>
  );
}
