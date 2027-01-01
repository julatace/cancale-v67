// ── src/ebay/RecapPublierEbay.jsx — LE RÉCAPITULATIF AVANT « PUBLIER » SUR eBAY (11 déc., lot ebay-publier) ────────────
// Julien : « que l'on puisse bien valider ce que l'on veut au moment de poster l'article ». UNE feuille v4 :
//   · en haut, ce qui BLOQUE, chacun avec SON geste (la rangée se touche : elle ferme la feuille et amène au bloc) ;
//   · puis chaque ligne de ce qui partira (photos, titre jugé sans IA, prix, état, catégorie, caractéristiques, livraison,
//     site, offre directe, N° / référence `VRM-{n°}`), chacune se touche pour corriger ;
//   · « Ce que l'acheteur verra » (la livraison en une phrase) ; « À revoir » (les remarques de la vérification de VRM) ;
//   · UN bouton plein « Publier », éteint tant qu'un blocage reste, la raison dite. Pas d'autre confirmation (§2.10).
// La règle : src/ebay/recapPublier.js (`recapPublication`). Rien ne part d'ici sans SON toucher sur « Publier ».
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Vignette, Pourquoi } from '../natif/index.js';
import { texteAcheteur } from './ChoixLivraisonEbay.jsx';
import GpsrEbay from './GpsrEbay.jsx';   // (24 déc., lot ebay-europe-24dec, n° 69) sécurité des produits (UE), retenue par marque
import '../ebay-interface.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app

// (24 déc., ebay-p0) La devise DU COMPTE (« £ » sur eBay.co.uk), jamais « € » écrit en dur.
let _devise = 'EUR';
const eur = (n) => (n == null ? '—' : monnaie(n, _devise));

function valeurLigne(l) {
  const v = l.vars || {};
  switch (l.cle) {
    case 'photos': return v.n ? tr('epubl.ligne.photos.v', { n: v.n }) : '—';
    case 'titre': {
      const base = tr('epubl.ligne.titre.compte', { n: String(v.n), max: String(v.max) });
      return (v.manquants || []).length ? base + ' · ' + tr('epubl.ligne.titre.manque', { liste: v.manquants.map((m) => tr('epubl.ligne.titre.' + m.quoi, { v: m.valeur })).join(', ') }) : base;
    }
    case 'prix': {
      if (v.prix != null) return tr('epubl.ligne.prix.v', { prix: eur(v.prix) });
      const lu = Number(String(v.tape == null ? '' : v.tape).replace(',', '.'));
      return String(v.tape || '').trim() && Number.isFinite(lu) && lu > 0 ? tr('epubl.ligne.prix.v', { prix: eur(lu) }) : (v.tape || '—');
    }
    case 'etat': return v.etat || '—';
    case 'categorie': return v.nom || '—';
    case 'aspects': return v.n ? ((v.liste || []).length ? v.liste.join(' · ') : tr('epubl.ligne.aspects.v', { n: v.n })) : '—';
    case 'livraison': return v.mode === 'politique' ? (v.nom ? tr('epubl.ligne.livraison.politique', { nom: v.nom }) : tr('epubl.liv.mode.politique')) : tr('epubl.ligne.livraison.geree');
    case 'site': return v.compte ? tr('epubl.ligne.site.compte', { site: v.site, compte: v.compte }) : tr('epubl.ligne.site.v', { site: v.site || '—' });
    case 'offre': return tr('epubl.ligne.offre.v', { accepte: eur(v.accepte) }) + (v.refuse != null ? ' · ' + tr('epubl.ligne.offre.refuse', { refuse: eur(v.refuse) }) : '');
    case 'numero': return v.numero ? tr('epubl.ligne.numero.v', { numero: v.numero, sku: v.sku }) : tr('epubl.ligne.numero.aucun');
    case 'lot': return tr('epubl.ligne.lot.v', { liste: (v.liste || []).map((n) => 'N°' + n).join(', ') });
    case 'frais': return v.frais == null ? tr('epubl.ligne.frais.passu') : tr('epubl.ligne.frais.v', { frais: eur(v.frais) });
    default: return '';
  }
}
function phraseBlocage(b) {
  const v = b.vars || {};
  if (b.cle === 'livraison') return { titre: tr('epubl.bloque.livraison.' + (v.k || 'passu')), geste: tr('epubl.bloque.livraison.' + (v.k || 'passu') + '.geste') };
  if (b.cle === 'garde') return { titre: v.texte || '', geste: '' };
  if (b.cle === 'refusEbay' && v.ebay) return { titre: v.ebay.phrase || tr('epubl.bloque.refusEbay'), geste: v.ebay.geste || tr('epubl.bloque.refusEbay.geste'), brut: v.ebay.brut || v.texte || '' };
  if (b.cle === 'refusEbay') return { titre: tr('epubl.bloque.refusEbay'), geste: tr('epubl.bloque.refusEbay.geste'), brut: v.texte || '' };
  return { titre: tr('epubl.bloque.' + b.cle, { ...v, n: String(v.n || ''), max: String(v.max || '') }), geste: tr('epubl.bloque.' + b.cle + '.geste') };
}

// recap : `recapPublication(...)` ; livraison : `choixLivraison(...)` ; revoir : [{ texte, geste }] (la vérification de VRM) ;
// onAller(bloc) : ferme et amène au bloc du formulaire ; onPublier() ; onReessayer() : relance la vérification d'eBay.
// (24 déc., audit train 7 finitions) La raison du bouton dit le GESTE (« D’abord : choisis « Couleur » »), pas « Règle d’abord : Il manque : … ».
function raisonDe(b, p) {
  if (b && b.cle === 'aspectManque' && b.vars && b.vars.nom) return tr('epubl.recap.raisonChoisir', { nom: b.vars.nom });
  return tr('epubl.recap.raisonBloque', { quoi: p ? p.titre : '' });
}
export default function RecapPublierEbay({ ouverte, onFermer, recap, livraison, revoir = [], reglages = [], photo = '', titre = '', colisTexte = '', occupe = false, onAller, onPublier, onReessayer, devise = 'EUR', horsEbay = null, onNettoyer = null }) {
  if (!recap) return null;
  _devise = /^[A-Z]{3}$/.test(String(devise || '')) ? devise : 'EUR';
  const nb = recap.blocages.length;
  const premier = nb ? phraseBlocage(recap.blocages[0]) : null;
  const enVerif = nb === 1 && recap.blocages[0].cle === 'verifEnCours';
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('epubl.recap.titre')} detente="pleine" attrs={{ 'data-ebay-recap': recap.pret ? 'pret' : 'bloque', 'data-ebay-recap-blocages': String(nb) }}
      pied={(
        <div className="vrm-eb-recap-pied">
          <Bouton variante="plein" large chargement={occupe} indisponible={!recap.pret || occupe}
            raison={!recap.pret ? (enVerif ? tr('epubl.recap.raisonVerif') : raisonDe(recap.blocages[0], premier)) : ''}
            onClick={onPublier} attrs={{ 'data-ebay-recap-publier': recap.pret ? '1' : '0' }}>
            {occupe ? tr('epubl.recap.publication') : tr('epubl.recap.publier')}
          </Bouton>
        </div>
      )}>
      <div className="vrm-eb-recap-tete">
        <Vignette src={photo} alt="" taille={64}/>
        <div className="vrm-eb-recap-tete-texte">
          <strong>{titre || '—'}</strong>
          <span data-ebay-recap-etat={nb ? 'bloque' : 'pret'}>{nb ? tr('epubl.recap.bloque', { n: nb }) : tr('epubl.recap.pret')}</span>
        </div>
      </div>
      {nb ? (
        <Groupe titre={tr('epubl.recap.aRegler')} attrs={{ 'data-ebay-recap-groupe': 'blocages' }}>   {/* le nombre est déjà dans la tête : écrit une fois */}
          {recap.blocages.map((b, i) => {
            const p = phraseBlocage(b);
            const reessai = b.cle === 'verifPasSu';
            return (
              <Rangee key={b.cle + i} titre={p.titre} sousTitre={p.geste} sousLignes={2} lignes={2} ton="ambre" fin={b.cle === 'verifEnCours' ? null : 'chevron'}
                onClick={b.cle === 'verifEnCours' ? null : reessai ? onReessayer : () => onAller && onAller(b.bloc)}
                pied={p.brut ? <Pourquoi>{tr('ebay.err.ebayDit', { message: p.brut })}</Pourquoi> : null}
                attrs={{ 'data-ebay-recap-bloque': b.cle, 'data-ebay-recap-bloc': b.bloc }}/>
            );
          })}
        </Groupe>
      ) : null}
      <Groupe titre={tr('epubl.recap.lignes')} attrs={{ 'data-ebay-recap-groupe': 'lignes' }}>
        {recap.lignes.map((l) => (
          <Rangee key={l.cle} titre={tr('epubl.ligne.' + l.cle)} sousTitre={valeurLigne(l)} sousLignes={2} lignes={2}
            ton={l.etat === 'manque' ? 'ambre' : 'neutre'} fin={l.cle === 'frais' ? null : 'chevron'}
            onClick={l.cle === 'frais' ? null : () => onAller && onAller(l.bloc)}
            attrs={{ 'data-ebay-recap-ligne': l.cle, 'data-ebay-recap-ligne-etat': l.etat }}/>
        ))}
      </Groupe>
      {/* (24 déc., ebay-p0) Ce qu'eBay sanctionne dans la description (vente hors eBay, mots-clés abusifs) : SIGNALÉ ici, retiré
          seulement sur SON toucher (`onNettoyer`). */}
      {Array.isArray(horsEbay) && horsEbay.length ? (
        <Groupe titre={tr('ebp0.hors.titre')} attrs={{ 'data-ebay-recap-groupe': 'hors-ebay', 'data-ebay-recap-hors-n': String(horsEbay.length) }}>
          {horsEbay.map((h) => <Rangee key={h.type} titre={tr('ebp0.hors.' + h.type)} sousTitre={(h.extraits || []).join(' · ')} sousLignes={2} lignes={2} ton="ambre" attrs={{ 'data-ebay-recap-hors': h.type }}/>)}
          {onNettoyer ? <Rangee titre={tr('ebp0.hors.retirer')} fin="chevron" onClick={onNettoyer} attrs={{ 'data-ebay-recap-nettoyer': '' }}/> : null}
        </Groupe>
      ) : null}
      {/* Ce que verra l'acheteur : seulement une livraison prête (bloquée, c'est le blocage en haut qui parle). */}
      {livraison && livraison.etat === 'pret' ? <Groupe titre={tr('epubl.recap.acheteur')} attrs={{ 'data-ebay-recap-groupe': 'acheteur' }}>
        <Rangee titre={texteAcheteur(livraison && livraison.ligne, livraison && livraison.politique && livraison.politique.nom)} lignes={3} sousTitre={colisTexte || undefined}
          onClick={() => onAller && onAller('livraison')} fin="chevron" attrs={{ 'data-ebay-recap-acheteur': (livraison && livraison.ligne && livraison.ligne.cle) || '' }}/>
      </Groupe> : null}
      {/* (24 déc., n° 69) La sécurité des produits (GPSR) de la marque : ce qui partira, à toucher pour la remplir. */}
      <GpsrEbay recap={recap}/>
      {/* Ses réglages eBay qui partent avec l'annonce (offres, retours…) et ce qu'ils coûtent (sponsorisée) : dits ici. */}
      {reglages.length ? (
        <Groupe titre={tr('epubl.recap.reglages')} attrs={{ 'data-ebay-recap-groupe': 'reglages' }}>
          {reglages.map((t, i) => <Rangee key={'r:' + t} titre={t} lignes={3} attrs={{ 'data-ebay-recap-reglage': String(i) }}/>)}
        </Groupe>
      ) : null}
      {revoir.length ? (
        <Groupe titre={tr('epubl.recap.revoir')} attrs={{ 'data-ebay-recap-groupe': 'revoir' }}>
          {revoir.slice(0, 6).map((r, i) => <Rangee key={(r.code || '') + ':' + r.texte} titre={r.texte} sousTitre={r.geste || ''} sousLignes={2} lignes={2} attrs={{ 'data-ebay-recap-revoir': r.code || '' }}/>)}
        </Groupe>
      ) : null}
    </Feuille>
  );
}
