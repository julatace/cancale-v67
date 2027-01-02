// ── src/ebay/EnvoiHorsUE.jsx — L'ENVOI À L'ÉTRANGER, SUR LA VENTE eBAY (23 déc., lot ebay-innov, chantier 12) ──────────
// Sous un colis eBay à poster : UNE ligne courte (pays · ce qui compte), et « Que faire ? » qui ouvre une feuille, étape par
// étape (papiers, numéro de taxe d'eBay s'il l'a encaissée, délais sans chiffre inventé), avec les sources officielles et
// la date de vérification. La règle : src/ebay/horsUE.js (sur `destinationEbay`, api/_lib/ebay-a-expedier.js). Jamais
// le nom ni l'adresse de l'acheteur : le CODE pays seulement (le nom du pays vient du navigateur, Intl).
import React from 'react';
import { Feuille, Pourquoi } from '../natif/index.js';
import { tr, monnaie, langueCourante } from '../i18n/index.js';
import { SOURCES, envoiHorsUE } from './horsUE.js';
import './innov.css';

// (30 déc., v18-allege) les textes du lot ebay-innov vivent dans le dictionnaire de chaque langue (src/i18n/langues/<l>.js) :
// le français arrive avec l'écran qui les lit (scripts/_francais-differe.cjs), une autre langue avec elle.

function nomPays(c) {
  let l = 'fr'; try { l = (typeof langueCourante === 'function' && langueCourante()) || 'fr'; } catch (_) {}
  try { return new Intl.DisplayNames([l], { type: 'region' }).of(c) || c; } catch (_) { return c; }
}
const montant = (c, devise) => (Number.isInteger(c) ? monnaie(c / 100, devise || 'EUR') : '—');

function texteEtape(e) {
  const v = e.vars || {};
  if (e.cle === 'douane.contenu') return v.valeurC != null ? tr('ebi.hue.douane.contenu', { valeur: montant(v.valeurC, v.devise) }) : tr('ebi.hue.douane.contenuSans');
  if (e.cle === 'douane.numeroEbay') return tr('ebi.hue.douane.numeroEbay', { numeros: (v.numeros || []).map((x) => x.nom + ' ' + x.valeur).join(' · ') });
  if (e.cle === 'douane.cn22' || e.cle === 'douane.cn23') return tr('ebi.hue.' + e.cle, { valeur: montant(v.valeurC, 'EUR') });
  return tr('ebi.hue.' + e.cle);
}

export function LigneEnvoiEbay({ d, envoi: e0, commande = null }) {
  const [ouverte, setOuverte] = React.useState(false);
  // Une ligne rangée avant le 23 déc. n'a pas `envoi` : la règle se refait sur sa destination (sans valeur ni numéro lus).
  const envoi = e0 === undefined ? envoiHorsUE(d, commande) : e0;
  if (!envoi) return null;
  const pays = envoi.pays ? nomPays(envoi.pays) : '';
  const cn = envoi.cas === 'douane' ? (envoi.etapes.find((e) => /^douane\.cn/.test(e.cle)) || {}).cle : '';
  const ligne = envoi.cas === 'programme' ? tr('ebi.hue.ligne.programme', { pays: pays || tr('ebi.hue.etranger') })
    : envoi.cas === 'ue' ? tr('ebi.hue.ligne.ue', { pays })
      : tr('ebi.hue.ligne.douane', { pays, papier: cn === 'douane.cn23' ? 'CN23' : cn === 'douane.cn22' ? 'CN22' : 'CN22 / CN23' });
  return (
    <div data-colis-ebay-dest={envoi.cas} data-pays={(d && d.pays) || envoi.pays || ''} style={{ fontSize: 12, marginTop: 4, lineHeight: 1.45 }}>
      <span style={{ color: 'var(--n-encre)' }}>{ligne}</span>
      {envoi.cas !== 'ue' ? <> · <button type="button" className="ebi-hue-lien" onClick={() => setOuverte(true)} data-colis-ebay-envoi-ouvrir="">{tr('ebi.hue.queFaire')}</button></> : null}
      {ouverte ? (
        <Feuille ouverte onFermer={() => setOuverte(false)} titre={envoi.cas === 'programme' ? tr('ebi.hue.titre.programme') : tr('ebi.hue.titre.douane', { pays })} attrs={{ 'data-colis-ebay-envoi': envoi.cas }}>
          <div className="ebi-hue">
            <ol className="ebi-hue-etapes">
              {envoi.etapes.map((e, i) => (
                <li key={e.cle} data-envoi-etape={e.cle}>
                  <span className="ebi-hue-n" aria-hidden="true">{i + 1}</span>
                  <div><b>{tr('ebi.hue.t.' + e.cle)}</b><span>{texteEtape(e)}</span></div>
                </li>
              ))}
            </ol>
            {envoi.sources.length ? (
              <ul className="ebi-hue-sources" aria-label={tr('ebi.hue.sources')}>
                {envoi.sources.map((k) => <li key={k}><a href={SOURCES[k].url} target="_blank" rel="noreferrer" data-envoi-source={k}>{tr('ebi.hue.source.' + k)}</a></li>)}
              </ul>
            ) : null}
            <p className="ebi-hue-verifie">{tr('ebi.hue.verifie', { date: envoi.verifieLe })}</p>
            <Pourquoi>{tr('ebi.hue.pourquoi')}</Pourquoi>
          </div>
        </Feuille>
      ) : null}
    </div>
  );
}
// (1er janv. 2027) Tout ce que la commande LUE dit du colis avant de le poster, une ligne par fait ; rien à dire ⇒ rien.
export function AvantDePosterEbay({ colis }) {
  const x = colis || {};
  const envoi = x.envoi === undefined ? envoiHorsUE(x.destination, x.commande) : x.envoi;
  const rl = x.relais && x.relais.relais === true ? x.relais : null;
  if (!envoi && !rl && !x.etiquette && !x.authentification) return null;
  const S = { fontSize: 12, color: 'var(--n-encre)', marginTop: 4, lineHeight: 1.45 };
  return (
    <div data-colis-ebay-avant="">
      <LigneEnvoiEbay d={x.destination} envoi={envoi || null} commande={x.commande || null}/>
      {rl ? <div data-colis-ebay-relais={rl.service || ''} style={S}>{tr('ebl.relais', { service: rl.service || '' })}</div> : null}
      {x.etiquette ? <div data-colis-ebay-etiquette={x.etiquette} style={S}>{tr('ebl.etiquette.ebay')}</div> : null}
      {x.authentification ? <div data-colis-ebay-auth="" style={S}>{tr('ebl.auth')}</div> : null}
    </div>
  );
}
export default LigneEnvoiEbay;
