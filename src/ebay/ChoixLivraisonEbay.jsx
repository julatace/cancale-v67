// ── src/ebay/ChoixLivraisonEbay.jsx — LA LIVRAISON CHOISIE dans « Vendre sur eBay » (11 déc., lot ebay-publier) ──────
// Le bloc « Livraison » du formulaire : le mode (gérée par eBay · ses règles eBay), la règle choisie parmi celles LUES
// chez eBay (services, prix ou « port offert », point relais, étranger oui/non), et UNE ligne courte par règle.
// Le choix par défaut du compte est repris seul ; changé ici, il ne vaut que pour CET article, sauf « Garder pour ce
// compte ». Les règles : src/ebay/livraisonEbay.js. §2.8 : VRM ne pose jamais « livraison gratuite », n'achète rien.
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { ligneAcheteur, nomServiceLisible } from './livraisonEbay.js';
import { Groupe, Rangee, Segmente, Pourquoi } from '../natif/index.js';
import '../ebay-interface.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app

// Ce que l'acheteur verra, en UNE ligne courte (la même dans la liste des règles et le récapitulatif) :
// « Mondial Relay relais 4,90 € · Colissimo domicile 7,50 € · + étranger · 2 j ». Les noms : `nomServiceLisible`
// (src/ebay/livraisonEbay.js, partagée), jamais le libellé brut d'eBay.
const motsService = () => ({ relais: tr('epubl.liv.sorte.relais'), domicile: tr('epubl.liv.sorte.domicile'), international: tr('epubl.liv.sorte.international') });
export function texteAcheteur(ligne, nomRegle = '') {
  if (!ligne) return '—';
  if (ligne.cle === 'geree') return tr('epubl.liv.acheteur.geree');
  if (ligne.cle === 'politiqueVide') return tr('epubl.liv.acheteur.politiqueVide', { nom: nomRegle || '—' });
  if (ligne.cle !== 'politique') return tr('epubl.liv.acheteur.' + ligne.cle);
  const mots = motsService();
  const morceaux = (ligne.services || []).slice(0, 3).map((s) => {
    const nom = s.code ? nomServiceLisible(s.code, mots) : s.nom;
    if (s.offert) return tr('epubl.liv.service.offert', { nom });
    if (s.prixC == null) return tr('epubl.liv.service.calcule', { nom });
    return tr('epubl.liv.service.prix', { nom, prix: monnaie(s.prixC / 100, 'EUR') });
  });
  if (ligne.etranger) morceaux.push(tr('epubl.liv.etranger'));
  if (ligne.delai != null) morceaux.push(tr('epubl.liv.delai', { n: String(ligne.delai) }));
  return morceaux.join(' · ');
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
            <Rangee key={p.id} titre={p.nom || p.id} fin={politique && politique.id === p.id ? 'coche' : null}
              sousTitre={texteAcheteur(ligneAcheteur(p), p.nom)}
              sousLignes={2} onClick={() => onPolitique && onPolitique(p.id)}
              attrs={{ 'data-ebay-liv-regle': p.id, 'data-ebay-liv-offert': p.portOffert ? '1' : '0', 'aria-pressed': politique && politique.id === p.id ? 'true' : 'false' }}/>
          ))}
        </Groupe>
      ) : null}
      {/* La phrase de l'acheteur : en « Gérée par eBay » seulement (en « Mes règles », la règle cochée la dit déjà). */}
      {mode === 'geree' && choix && choix.etat === 'pret' ? (
        <p className="vrm-eb-livraison-acheteur" data-ebay-liv-acheteur={(choix.ligne && choix.ligne.cle) || ''}>
          {texteAcheteur(choix.ligne, politique && politique.nom)}
        </p>
      ) : null}
      {mode === 'geree' ? noteGeree : null}
      {/* (11 déc., choix de Julien) Sans son choix : SA première règle eBay, dite ; il la change d'un toucher. */}
      {mode === 'politique' && choix && choix.parDefaut ? <p className="vrm-eb-livraison-note" data-ebay-liv-premiere="">{tr('epubl.liv.premiere')}</p> : null}
      {politique && politique.portOffert ? <p className="vrm-eb-livraison-note" data-ebay-liv-offerte="">{tr('epubl.liv.offertTienne')}</p> : null}
      {mode === 'geree' || (politique && politique.calcule) ? <p className="vrm-eb-livraison-note" data-ebay-liv-colis="">{colisTexte || tr('epubl.liv.colisRegle')}</p> : null}
      {/* (27 déc.) « Pourquoi ? » suit la phrase qu'il explique : seul sous l'interrupteur, il flottait dans un grand vide. */}
      <div className="vrm-eb-livraison-pied">
        {mode === 'geree' && pourquoiGeree ? pourquoiGeree : <Pourquoi>{tr('epubl.liv.pourquoi')}</Pourquoi>}
      </div>
      {/* « Garder pour ce compte » : une rangée à interrupteur (allumé = ce choix est celui du compte). */}
      <Groupe attrs={{ 'data-ebay-liv-garder-groupe': '' }}>
        <Rangee titre={tr('epubl.liv.garder')} lignes={2} indisponible={!(choix && choix.etat === 'pret') || (parDefaut && mode === 'geree')}
          interrupteur={{ actif: !!parDefaut, onChange: (v) => onGarder && onGarder(!!v), attrs: { 'data-ebay-liv-garder': parDefaut ? '1' : '0' } }}
          attrs={{ 'data-ebay-liv-defaut': parDefaut ? '1' : '0' }}/>
      </Groupe>
    </div>
  );
}
