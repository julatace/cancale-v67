// ── src/ebay/AuthenticiteEbay.jsx — « Authenticité garantie » (9 déc.) ──────────────────────────────────────────────
// Deux pièces :
//   AuthenticiteEbay        ses annonces et ce qu'eBay DIT de chacune (Browse API `qualifiedPrograms`, action
//                           `authenticite`, 20 au plus, les plus chères d'abord) : « Garantie » seulement sur la réponse
//                           d'eBay ; sinon la règle des seuils (src/ebay/authenticite.js `etatAG`) — un seuil pas
//                           vérifié reste « pas su », jamais deviné ;
//   ParcoursAuthenticite    sur une commande : vendue → authentificateur → vérifiée → acheteur, LU dans la commande
//                           (`lineItems[].program.authenticityVerification`), jamais déduit. Rien si la commande n'en a pas.
import React from 'react';
import { Groupe, Rangee, Bouton, Pourquoi, Vignette, Plaque } from '../natif/index.js';
import { tr, monnaie } from '../i18n/index.js';
import { etatAG, parcoursAG, propositionAG } from './authenticite.js';
import './espace-ebay.css';

const prixC = (p) => { const n = Number(String(p == null ? '' : p).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
const numDeSku = (sku) => { const m = /^VRM-([A-Za-z]?\d{1,6})$/i.exec(String(sku || '').trim()); return m ? m[1].toUpperCase() : ''; };
export const AG_LUES = 20;

// Les 20 annonces lues : les plus chères d'abord (le programme vise les paires chères), prix pas lu en dernier.
export function annoncesALire(annonces) {
  if (!Array.isArray(annonces)) return annonces;
  return annonces.filter((a) => a && /^\d{9,19}$/.test(String(a.itemId || '')))
    .sort((a, b) => (prixC(b.price) ?? -1) - (prixC(a.price) ?? -1)).slice(0, AG_LUES);
}

export default function AuthenticiteEbay({ annonces, site = 'FR', appel, corpsCompte = () => ({}) }) {
  const L = annoncesALire(annonces);
  const [lu, setLu] = React.useState(null);                  // null pas demandé · undefined en cours · false pas su · { etats }
  const lire = async () => {
    if (!Array.isArray(L) || !L.length) return;
    setLu(undefined);
    const { j } = await appel({ action: 'authenticite', itemIds: L.map((a) => String(a.itemId)), ...corpsCompte() });
    setLu(j && j.ok && j.etats && typeof j.etats === 'object' ? j : false);
  };
  const etats = Array.isArray(L) ? L.map((a) => {
    const dit = lu && lu.etats ? lu.etats[String(a.itemId)] : null;
    const e = etatAG(dit === true ? true : dit === false ? false : null, propositionAG({ categorieId: a.categorieId, prixC: prixC(a.price), devise: a.currency || 'EUR' }, (lu && lu.site) || site));
    return { a, e };
  }) : [];
  const garanties = etats.filter((x) => x.e === 'garantie').length;
  return (
    <section className="ebt-ag" data-ag={lu === null ? 'pas-lu' : lu === undefined ? 'charge' : lu === false ? 'passu' : String(garanties)}>
      <Groupe titre={tr('ebayAG.titre')} pied={<Pourquoi>{tr('ebayAG.pourquoi')}</Pourquoi>}
        action={Array.isArray(L) && L.length ? <Bouton variante="texte" taille="compact" onClick={lire} attrs={{ 'data-ag-lire': '' }}>{tr('ebayAG.lire')}</Bouton> : null}>
        {L === undefined ? <Rangee titre={tr('ebayAG.lecture')}/>
          : L === null ? <Rangee titre={tr('ebayAG.passu')}/>
            : !L.length ? <Rangee titre={tr('ebayAG.aucune')}/>
              : (
                <>
                  {lu === undefined ? <Rangee titre={tr('ebayAG.lecture')}/> : null}
                  {lu === false ? <Rangee titre={tr('ebayAG.passu')} attrs={{ 'data-ag-passu': '' }}/> : null}
                  {lu && lu.etats ? <Rangee titre={tr('ebayAG.garanties', { n: garanties })} sousTitre={tr('ebayAG.sous')} attrs={{ 'data-ag-compte': garanties }}/> : null}
                  {etats.map(({ a, e }) => (
                    <Rangee key={a.itemId} titre={a.title || a.itemId} plaque={numDeSku(a.sku) ? <Plaque numero={numDeSku(a.sku)}/> : null}
                      sousTitre={lu === null ? monnaie((prixC(a.price) ?? NaN) / 100, a.currency || 'EUR') : tr('ebayAG.etat.' + e)}
                      vignette={a.photo ? <Vignette src={a.photo} taille={44}/> : null}
                      fin={e === 'garantie' ? <span className="ebt-ag-badge" data-ag-badge="">{tr('ebayAG.etat.garantie')}</span> : null}
                      attrs={{ 'data-ag-annonce': a.itemId, 'data-ag-etat': lu === null ? 'pas-lu' : e }}/>
                  ))}
                </>
              )}
      </Groupe>
    </section>
  );
}

// Le parcours d'une commande avec authentification. `order` : la commande eBay telle que rangée (`ebay_orders`).
export function ParcoursAuthenticite({ order }) {
  const p = parcoursAG(order);
  if (!p) return null;
  return (
    <div className="ebt-ag-parcours" data-ag-parcours={p.resultat || 'pas-su'} role="group" aria-label={tr('ebayAG.parcours')}>
      <p className="ebt-ag-parcours-titre">{tr('ebayAG.parcours')}</p>
      <ol>
        {p.etapes.map((x) => (
          <li key={x.k} data-ag-etape={x.k} data-ag-etape-etat={x.etat}>
            <span className="ebt-ag-point" aria-hidden="true"/>
            <span className="ebt-ag-etape-nom">{tr('ebayAG.etape.' + x.k)}</span>
            <span className="ebt-ag-etape-etat">{tr('ebayAG.etat2.' + x.etat)}</span>
          </li>
        ))}
      </ol>
      {p.resultat === 'FAILED' || p.resultat === 'PASSED_WITH_MINOR_DEFECT' ? <p className="ebt-ag-resultat" data-ag-resultat={p.resultat}>{tr('ebayAG.resultat.' + p.resultat)}</p> : null}
    </div>
  );
}
