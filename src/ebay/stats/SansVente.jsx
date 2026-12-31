// ── eBAY SANS AUCUNE VENTE (31 déc. 2026, v19-ebay) ─────────────────────────
// Julien n'a rien vendu sur eBay : un graphique plat et huit statistiques vides ne disent rien. À leur place : 0 €, la PÉRIODE lue (eBay ne
// rend que les 90 derniers jours tant que l'historique n'a pas été remonté : « depuis le début » dépasserait ce qu'on sait), ce qui est en
// ligne aujourd'hui, et le geste suivant. Un seul bloc pour Statistiques, Commandes et Argent · eBay. Rien n'est calculé ailleurs : les
// annonces sont `ebay_listings`, la couverture est celle de « Bien démarrer » (`couvertureVentes`).
import React from 'react';
import { tr, monnaie, nombre, date as dateTr } from '../../i18n/index.js';
import { useLangue } from '../../i18n/react.js';
import { Bouton } from '../../natif/index.js';
import { useEtatEbayDemarrage } from '../Demarrage.jsx';
import { couvertureVentes } from '../demarrage.js';
import { lireEbayTous, SEL_EBAY_ANNONCES } from '../../App.jsx';
import './stats-ebay.css';

// La couverture commune à ses comptes : la date depuis laquelle TOUTES ses ventes sont lues, sinon '' (les 90 derniers jours).
export function depuisQuand(imports) {
  if (!Array.isArray(imports) || !imports.length) return '';
  const c = imports.map((x) => couvertureVentes(x && x.ventes));
  return c.every((x) => x && x.depuis) ? c.map((x) => x.depuis).sort().slice(-1)[0] : '';
}
export function phrasePeriode(imports) {
  const d = depuisQuand(imports);
  return d ? tr('ebv19.depuis', { d: dateTr(d, { day: 'numeric', month: 'long', year: 'numeric' }) }) : tr('ebv19.jours90');
}
export function PeriodeLue() {
  useLangue();
  const { imports } = useEtatEbayDemarrage(true);
  if (imports === undefined) return <p className="ebst-periode" data-ebst-periode-lue="lecture" aria-busy="true">&nbsp;</p>;
  return <p className="ebst-periode" data-ebst-periode-lue={depuisQuand(imports) || '90j'}>{phrasePeriode(imports)}</p>;
}
export default function SansVente({ annonces: donnees, montant = true, geste = true }) {
  useLangue();
  const [lues, setLues] = React.useState(undefined);
  React.useEffect(() => {
    if (donnees !== undefined) return undefined;
    let mort = false;
    const lire = () => lireEbayTous('ebay_listings', SEL_EBAY_ANNONCES, 'items').then((r) => { if (!mort) setLues(r && !(r.illisibles || []).length ? r.items : null); }, () => { if (!mort) setLues(null); });
    lire(); window.addEventListener('vrm:ebay-maj', lire);
    return () => { mort = true; window.removeEventListener('vrm:ebay-maj', lire); };
  }, [donnees]);
  const A = donnees !== undefined ? donnees : lues, L = Array.isArray(A) ? A.filter((a) => a && String(a.qty == null ? 1 : a.qty) !== '0') : null;
  const devises = L ? new Set(L.map((a) => a.currency || 'EUR')) : new Set();
  const somme = L && devises.size <= 1 && L.every((a) => Number.isFinite(Number(a.price))) ? L.reduce((t, a) => t + Math.round(Number(a.price) * 100), 0) / 100 : null;
  const vus = L ? L.filter((a) => Number(a.observateurs) > 0).length : null;
  const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
  const T = ({ k, v, n }) => <div className="ebst-tuile" data-ebsv-tuile={k} data-n={n == null ? 'pas-su' : String(n)}><b className="ebst-tuile-v">{A === undefined ? <span className="n-os" aria-hidden="true" style={{ display: 'inline-block', width: 48, height: 20 }}/> : v}</b><span className="ebst-tuile-l">{tr('ebv19.t.' + k)}</span></div>;
  return (
    <section className="ebst-sansvente" data-ebsv="" data-ebsv-etat={A === undefined ? 'lecture' : A === null ? 'pas-su' : 'lu'}>
      <header>{montant ? <b className="ebst-sansvente-m">{tr('ebv19.vendu', { m: monnaie(0, 'EUR') })}</b> : null}<PeriodeLue/></header>
      <div className="ebst-tuiles">
        <T k="enligne" n={L ? L.length : null} v={L ? nombre(L.length) : '—'}/>
        <T k="valeur" n={somme} v={somme == null ? '—' : monnaie(somme, [...devises][0] || 'EUR')}/>
        <T k="observes" n={vus} v={vus == null ? '—' : nombre(vus)}/>
      </div>
      {geste ? <div className="ebst-sansvente-g">
        <Bouton variante="teinte" onClick={() => aller('?tab=plat_ebay&section=annonces')} attrs={{ 'data-ebsv-geste': 'annonces' }}>{tr('ebm.ventes.voirAnnoncesEbay')}</Bouton>
      </div> : null}
    </section>
  );
}
