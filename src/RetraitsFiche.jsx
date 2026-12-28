// (21 nov., ext. 5.426 — « une paire vendue est retirée partout ») La fiche d'une paire : « Vendue sur X → retirée sur »,
// une ligne par AUTRE site, son état LU (src/retirerPartout.js `retraitsDuNumero` : la liste publiée par VRM, le registre
// de l'extension `vrm_retraits_partout`, les masquées Vinted `vinted_masquees_vrm`, le réglage par site). Lecture seule :
// rien ne part d'ici — les gestes sont dans le panneau de l'extension. Une lecture ratée ⇒ la section se tait (« pas su »).
import React from 'react';
import { tr } from './i18n/index.js';
import { retraitsDuNumero, RETIRER_CLE, RETRAITS_REGISTRE, RETIRER_REGLAGE_CLE } from './retirerPartout.js';
import { sitesGuideMontres } from '../api/_lib/retrait-guide.js';

const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const FAITS = ['retiree', 'hors-ligne'];
// (28 déc., Julien : « pourquoi j'ai pas eBay ? Enlève Le Bon Coin et Vestiaire Collective ») Seuls les sites OUVERTS sont montrés
// (`sitesGuideMontres`, la liste unique d'api/_lib/plateformes-ouvertes.js) ; eBay dit SON vrai état, lu dans le journal de VRM
// (`ebay_retraits_auto`, `lireEbay`) : en pause (quantité 0, l'option « en rupture » lue chez eBay) ou terminée — la règle du 9 déc. ;
// rien au journal ⇒ « VRM la retire » si SON retrait eBay est allumé (absent = allumé), « éteint » sinon.
const CLE_ETAT = { retiree: 'rp.e.retiree', 'hors-ligne': 'rp.e.horsLigne', attente: 'rp.e.attente', envoye: 'rp.e.envoye', incertain: 'rp.e.incertain', refuse: 'rp.e.refuse', 'pas-appris': 'rp.e.pasAppris', eteint: 'rp.e.eteint', 'a-faire': 'rp.e.aFaire', ebay: 'rp.e.ebay' };

// `lire(id)` → Promise<items | null> (la ligne projetée `items:data->items`) ; `charger(cle)` → la valeur synchronisée de `main`.
export default function RetraitsFiche({ num, lire, charger, lireEbay = null, logo = null }) {
  const [lu, setLu] = React.useState(undefined);
  React.useEffect(() => {
    let vivant = true;
    setLu(undefined);
    Promise.all([lire(RETRAITS_REGISTRE), lire('vinted_masquees_vrm'), typeof lireEbay === 'function' ? lireEbay() : Promise.resolve(undefined)]).then(([registre, masquees, ebay]) => {
      if (!vivant) return;
      setLu(registre === null || masquees === null ? null : { registre: registre || {}, masquees: masquees || {}, ebay: ebay === undefined ? undefined : ebay });
    }, () => { if (vivant) setLu(null); });
    return () => { vivant = false; };
  }, [num, lire, lireEbay]);
  if (!lu) return null;
  const ligne = retraitsDuNumero(num, { liste: charger(RETIRER_CLE), registre: lu.registre, masquees: lu.masquees, reglage: charger(RETIRER_REGLAGE_CLE), ebay: lu.ebay || {}, sites: sitesGuideMontres() });
  const ebayAuto = charger('vrm_ebay_retrait_auto') !== false;
  // Le mot d'eBay : le journal LU (`null` = pas su ⇒ « — » de l'état générique, jamais une coche) ; le reste, la règle commune.
  const cleEtat = (s) => {
    if (s.site !== 'ebay') return CLE_ETAT[s.etat] || 'rp.e.attente';
    const j = lu.ebay && typeof lu.ebay === 'object' ? lu.ebay[String(s.id)] : null;
    if (j && j.mode === 'pause' && !j.remisAt) return 'rp.e.ebayPause';
    if (j && (j.mode === 'fin' || !j.mode)) return 'rp.e.ebayFin';
    if (s.etat === 'ebay') return lu.ebay === null ? 'rp.e.attente' : ebayAuto ? 'rp.e.ebay' : 'rp.e.ebayEteint';
    return CLE_ETAT[s.etat] || 'rp.e.attente';
  };
  if (!ligne || !ligne.sites.length) return null;
  const titre = tr('rp.titre', { site: ligne.venduSur || '—' });
  return (
    <section className="nf-section" aria-label={titre} data-fd-retraits={ligne.sites.length} data-fd-retraits-reste={ligne.sites.filter((s) => !FAITS.includes(s.etat)).length}>
      <h3 className="nf-section-titre">{titre}</h3>
      <dl className="nf-tableau" data-fd-retraits-liste="">
        {ligne.sites.map((s) => {
          const aFaire = !FAITS.includes(s.etat) && s.etat !== 'eteint' && s.etat !== 'ebay';
          return <div key={s.site + ':' + s.id} className="nf-ligne" data-fd-retrait={s.site} data-fd-retrait-etat={s.etat} data-fd-retrait-retard={s.retard ? '1' : undefined}>
            <dt className="nf-lib">{logo ? <span className="nf-logo" aria-hidden="true">{logo(s.site)}</span> : null}{NOM[s.site] || s.site}</dt>
            <dd className="nf-val"><span className="nf-etat-site" data-nf-ton={aFaire ? 'ambre' : FAITS.includes(s.etat) ? 'vendue' : 'enligne'} data-fd-retrait-mot={cleEtat(s)}>{tr(cleEtat(s))}{s.retard ? ' · ' + tr('rp.retard') : ''}</span></dd>
          </div>;
        })}
      </dl>
      <p className="nf-pied">{tr('rp.pied')}</p>
    </section>
  );
}
