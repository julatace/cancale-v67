// ── src/natif/ArriveA.jsx — LA CASE « ARRIVE À » D'UN ACHAT (19 déc.) ──────────────────────────────────────────────────
// Julien : « sur tous les achats, je veux qu'on puisse voir où ça va aller, la case comme dans Kops » ; « le point relais et
// le numéro de suivi, avec toutes les informations ». La MÊME case sur Achats, la fiche d'un achat et Aujourd'hui « à retirer ».
// Elle ne calcule rien : elle rend `destinationAchat` (src/destinationAchat.js, la règle par identité) et le geste
// `gesteDestination`. L'essentiel à l'écran (nom, adresse, transporteur et sorte, « Itinéraire ») ; le reste (identifiant du
// point, horaires, date limite, code et QR) à UN toucher sous « Détails ». Inconnu : « Point pas encore connu » et UN geste,
// seulement si l'extension sait lire le point depuis cette page ; « pas su » (lecture en cours ou ratée) : « — ».
// Props : d (destination, `undefined` = en cours, `null` = pas su), geste, itineraire (lien), Icon, logo (élément), compact.
import { nomDuPoint, estUneRue } from '../achats/pointVerifie.js';   // (19 déc.) le nom vérifié
import React, { useState } from 'react';
import { tr } from '../i18n/index.js';
import './arrive-a.css';
import { cleTransporteur, nomDuTransporteur } from '../transporteursVisuels.js';   // (19 déc.) la même règle que Ventes (#2292)

const ICONE = { relais: 'shop', consigne: 'box', domicile: 'home' };
// Un nom ou une adresse écrits TOUT EN MAJUSCULES (e-mails des transporteurs) se lisent en casse de titre — l'affichage seulement,
// la valeur lue ne change pas (data-aa-*). Un texte déjà en casse mixte est gardé tel quel.
export const casseLisible = (t) => {
  const s = String(t || '');
  if (!/[A-ZÀ-Þ]/.test(s) || /[a-zß-ÿ]/.test(s)) return s;
  return s.toLocaleLowerCase('fr').replace(/(^|[\s\-'’(/])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase('fr'));
};

// `nomTransporteur` : le nom montré (« Mondial Relay ») quand l'écran le connaît ; `d.transporteur` reste la clé lue.
// (21 déc., ext. `kopstout` — Julien : « on capte absolument tout de Kops ») `via` : l'outil d'achat de CET achat (kops, vtools) ;
// `infos` : ce que l'outil dit en plus (vendeur, étape du suivi, date prévue, `autres` = tous ses autres champs), sous « Détails ».
const nomOutil = (via) => (via === 'kops' ? 'Kops' : via === 'vtools' ? 'V-Tools' : via === 'souk' ? 'Souk' : tr('aa.source.outil'));   // (5.753) + Souk
export function ArriveA({ d, geste = null, Icon = null, logo = null, nomTransporteur = '', sansTransporteur = false, compact = false, onGeste = null, attrs = null, via = '', infos = null }) {
  const [ouvert, setOuvert] = useState(false);
  const ic = (n, t = 18) => (Icon ? <Icon name={n} size={t}/> : null);
  const tete = <div className="n-aa-tete">{ic('pin', 15)}<span>{tr('aa.titre')}</span></div>;
  // Trois états : en cours (undefined), pas su (null), lu.
  if (d === undefined || d === null) {
    return (
      <section className="n-aa" data-arrive-a={d === null ? 'pas-su' : 'en-cours'} aria-busy={d === undefined ? 'true' : undefined} {...(attrs || {})}>
        {tete}
        <div className="n-aa-nom n-aa-gris" data-aa-pas-su="">—</div>
        {d === null ? <div className="n-aa-phrase">{tr('aa.pasSu')}</div> : null}
      </section>
    );
  }
  if (!d.connu) {
    const g = geste || { cle: 'aucun' };
    const libGeste = g.cle === 'vinted' ? tr('aa.geste.vinted') : g.cle === 'extension' ? tr('aa.geste.extension') : '';
    const phrase = g.cle === 'vinted' ? tr('aa.phrase.vinted') : g.cle === 'extension' ? tr('aa.phrase.extension') : g.cle === 'attendre' ? tr('aa.phrase.attendre') : tr('aa.phrase.site');
    return (
      <section className="n-aa n-aa-inconnu" data-arrive-a="inconnu" data-aa-geste={g.cle} {...(attrs || {})}>
        {tete}
        <div className="n-aa-nom n-aa-gris">{tr('aa.inconnu')}</div>
        <div className="n-aa-phrase">{phrase}</div>
        {libGeste && (g.url || onGeste) ? (g.url
          ? <a className="sb-touche n-aa-btn" href={g.url} target="_blank" rel="noopener noreferrer" data-aa-action="geste">{ic(g.cle === 'vinted' ? 'sortir' : 'sync', 16)}<span>{libGeste}</span></a>
          : <button type="button" className="sb-touche n-aa-btn" onClick={onGeste || undefined} data-aa-action="geste">{ic('sync', 16)}<span>{libGeste}</span></button>) : null}
      </section>
    );
  }
  // (19 déc.) Le NOM montré passe la vérification du point (src/achats/pointVerifie.js) : une rue n'est jamais un titre — elle
  // passe en deuxième ligne, le titre devient « Point <transporteur> · <ville> ». À domicile : « À ton adresse », rien d'autre.
  const domicile = d.sorte === 'domicile';
  const nomTr = nomTransporteur || nomDuTransporteur(cleTransporteur(d.transporteur)) || d.transporteur || '';
  const nv = domicile ? null : nomDuPoint([{ source: d.source || 'vinted', nom: d.nom || '', adresse: d.adresse || '', ville: d.ville || '', cp: d.cp || '' }],
    { transporteur: d.transporteur || '', nomTransporteur: () => nomTr, ville: d.ville || '', motPoint: (tn) => tr(tn ? 'retraits.point.repliT' : 'retraits.point.repli', { t: tn }) });
  const nomVu = domicile ? tr('aa.domicile') : (nv && nv.titre) || casseLisible(d.nom);
  const rueDuNom = nv && nv.repli && d.nom && estUneRue(d.nom, { adresse: d.adresse || '' }) && !String(d.adresse || '').toLowerCase().includes(String(d.nom).toLowerCase()) ? casseLisible(d.nom) : '';
  const adresseVue = [rueDuNom, d.adresse ? casseLisible(d.adresse) : ''].filter(Boolean).join(', ');
  const sorte = d.sorte === 'consigne' ? tr('aa.sorte.consigne') : d.sorte === 'domicile' ? tr('aa.sorte.domicile') : tr('aa.sorte.relais');
  const details = [
    d.pointId ? { k: 'id', l: tr('aa.d.id'), v: d.pointId } : null,
    d.horaires ? { k: 'horaires', l: tr('aa.d.horaires'), v: d.horaires } : null,
    d.limite ? { k: 'limite', l: tr('aa.d.limite'), v: d.limite } : null,
    d.code ? { k: 'code', l: tr('aa.d.code'), v: d.code, code: true } : null,
    d.source === 'outil' ? { k: 'source', l: tr('aa.d.source'), v: nomOutil(via) } : null,
    infos && infos.vendeur ? { k: 'vendeur', l: tr('aa.d.vendeur'), v: infos.vendeur } : null,
    infos && infos.etapeSuivi ? { k: 'etape', l: tr('aa.d.etapeSuivi'), v: infos.etapeSuivi } : null,
    infos && infos.prevueLe ? { k: 'prevue', l: tr('aa.d.prevue'), v: String(infos.prevueLe).slice(0, 10) } : null,
  ].filter(Boolean);
  const autres = infos && infos.autres && typeof infos.autres === 'object' ? Object.entries(infos.autres).slice(0, 40) : [];
  return (
    <section className={'n-aa' + (compact ? ' n-aa-compact' : '')} data-arrive-a="connu" data-aa-sorte={d.sorte} data-aa-source={d.source}
      data-aa-transporteur={d.transporteur || ''} data-aa-change={d.change ? '1' : '0'} {...(attrs || {})}>
      {tete}
      <div className="n-aa-corps">
        <span className="n-aa-ic" aria-hidden="true">{ic(ICONE[d.sorte] || 'pin', 20)}</span>
        <div className="n-aa-texte">
          <div className="n-aa-nom" data-aa-nom="" data-aa-nom-repli={nv && nv.repli ? '1' : undefined}>{nomVu}</div>
          {!domicile && adresseVue ? <div className="n-aa-adresse" data-aa-adresse="">{adresseVue}</div> : null}
          {domicile ? null : <div className="n-aa-meta">
            {!sansTransporteur && logo ? <span className="n-aa-logo" aria-hidden="true">{logo}</span> : null}
            {sansTransporteur ? null : <span data-aa-tr="">{nomTr || tr('aa.transporteurPasDit')}</span>}
            <span className="n-aa-puce" data-aa-sorte-texte="">{sorte}</span>
          </div>}
          {d.change ? <div className="n-aa-phrase" data-aa-change-texte="">{tr('aa.change')}</div> : null}
        </div>
      </div>
      {domicile ? null : <div className="n-aa-actions">
        {/* (19 déc., Julien : « pas un lien vers l'itinéraire ») AUCUN itinéraire, nulle part dans Achats (audit-point-verifie I1). */}
        {details.length || d.qr || autres.length ? <button type="button" className="sb-touche n-aa-btn" aria-expanded={ouvert ? 'true' : 'false'} onClick={() => setOuvert((x) => !x)} data-aa-action="details">
          {ic(ouvert ? 'chevronHaut' : 'chevronBas', 16)}<span>{tr('aa.details')}</span></button> : null}
      </div>}
      {ouvert && !domicile ? (
        <dl className="n-aa-details" data-aa-details="">
          {details.map((x) => <div key={x.k} className="n-aa-ligne" data-aa-d={x.k}><dt>{x.l}</dt><dd className={x.code ? 'n-aa-code' : ''}>{x.v}</dd></div>)}
          {autres.length ? <div className="n-aa-ligne n-aa-autres" data-aa-d="autres"><dt>{tr('aa.d.autres', { outil: nomOutil(via) })}</dt>
            <dd><ul className="n-aa-autres-liste">{autres.map(([k, v]) => <li key={k} data-aa-autre={k}><span className="n-aa-autre-k">{k.replace(/\./g, ' › ')}</span> <span className="n-aa-autre-v">{typeof v === 'boolean' ? (v ? tr('aa.oui') : tr('aa.non')) : String(v)}</span></li>)}</ul></dd></div> : null}
          {d.qr ? <div className="n-aa-ligne" data-aa-d="qr"><dt>{tr('aa.d.qr')}</dt><dd><img className="n-aa-qr" src={d.qr} alt={tr('aa.d.qr')} width="132" height="132" loading="lazy"/></dd></div> : null}
        </dl>) : null}
    </section>
  );
}
export default ArriveA;
