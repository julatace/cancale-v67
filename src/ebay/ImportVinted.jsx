// ── src/ebay/ImportVinted.jsx — « IMPORTER MES ANNONCES VINTED » (9 déc. 2026, lot ebay-import-reussite) ──
// L'entrée (une rangée qui se touche entière) et la feuille : ses annonces Vinted en ligne, numérotées, pas encore sur
// eBay (la règle : src/ebay/importVinted.js `annoncesAImporter`). Il coche, ou « Tout cocher », puis « Créer N
// brouillons » : VRM crée des BROUILLONS eBay (jamais une annonce publiée) — un après l'autre, au plus `IMPORT_MAX_LOT`
// par geste ; le premier échec arrête et dit le geste. La relecture et la publication se font dans « Brouillons »
// (eBay → Annonces), d'un toucher et une confirmation.
// Reçoit tout de l'écran eBay (aucune lecture ici) : `analyse`, `creer(element)` (rend { ok, raison, geste }),
// `SheetShell`, `Icon`. Tout texte par tr() (clés `eimp.*`, src/i18n/langues/*/ebayImport.js).
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Bouton } from '../natif/Bouton.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import { IMPORT_MAX_LOT, RAISONS_IMPORT, lotAImporter, publierLot } from './importVinted.js';
import './espace-ebay.css';

const RAISON_CLE = Object.freeze({
  'pas-en-ligne': 'eimp.raison.pasEnLigne', 'sans-numero': 'eimp.raison.sansNumero', 'numero-double': 'eimp.raison.numeroDouble',
  vendue: 'eimp.raison.vendue', 'deja-ebay': 'eimp.raison.dejaEbay', brouillon: 'eimp.raison.brouillon', jumelle: 'eimp.raison.jumelle',
  'sans-photo': 'eimp.raison.sansPhoto', 'photos-manquent': 'eimp.raison.photosManquent', 'sans-prix': 'eimp.raison.sansPrix', 'sous-plancher': 'eimp.raison.sousPlancher',
});
const PAS_SU_CLE = Object.freeze({ annonces: 'eimp.pasSu.annonces', vinted: 'eimp.pasSu.vinted', ventes: 'eimp.pasSu.ventes', ebay: 'eimp.pasSu.ebay', brouillons: 'eimp.pasSu.brouillons', planchers: 'eimp.pasSu.planchers' });

// L'entrée, dans eBay → Annonces : une rangée entière qui se touche. Rien à importer ⇒ rien (aucun bouton mort).
export function EntreeImportVinted({ analyse, onOuvrir, Icon, court = false }) {
  // (27 déc.) Prête = toutes ses photos. Rien de prêt mais des photos à lire ⇒ l'entrée reste, et dit le geste.
  const m = analyse && analyse.etat === 'lu' && analyse.ecartees ? Number(analyse.ecartees['photos-manquent']) || 0 : 0;
  if (!analyse || analyse.etat !== 'lu' || !(analyse.liste.length || m)) return null;
  const n = analyse.liste.length;
  const detail = n ? tr('eimp.entree.n', { n }) : tr('eimp.raison.photosManquent', { n: m });
  return (
    <button type="button" className={'eimp-entree' + (court ? ' is-court' : '')} data-ebay-import-entree={n} onClick={onOuvrir}
      aria-label={court ? tr('eimp.entree') + ' · ' + detail : undefined}>
      <span className="eimp-entree-ic" aria-hidden="true">{Icon ? <Icon name="save" size={20}/> : null}</span>
      <span className="eimp-entree-textes">
        <span className="eimp-entree-titre">{court ? <>{tr('etel.importer')} <span className="eimp-entree-court-n">{n}</span></> : tr('eimp.entree')}</span>
        {court ? null : <span className="eimp-entree-detail">{detail}</span>}
      </span>
      {Icon ? <span className="eimp-entree-chevron" aria-hidden="true"><Icon name="chevron" size={16}/></span> : null}
    </button>
  );
}

export function FeuilleImportVinted({ analyse, creer, onFermer, onVoirBrouillons, SheetShell, Icon }) {
  const liste = analyse && analyse.etat === 'lu' ? analyse.liste : [];
  const [coches, setCoches] = React.useState(() => new Set());
  const [pas, setPas] = React.useState(null);         // { i, n } pendant la création
  const [bilan, setBilan] = React.useState(null);     // le résultat de `publierLot`
  const [reste, setReste] = React.useState(0);
  const enCours = !!pas && !bilan;
  const ids = liste.map((l) => l.id);
  const toutes = ids.length > 0 && ids.every((id) => coches.has(id));
  const basculer = (id) => setCoches((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const tout = () => setCoches(toutes ? new Set() : new Set(ids));
  const nCoches = ids.filter((id) => coches.has(id)).length;
  const lancer = async () => {
    const { lot, reste: r } = lotAImporter(liste, coches, IMPORT_MAX_LOT);
    if (!lot.length) return undefined;
    setBilan(null); setReste(r); setPas({ i: 0, n: lot.length });
    const b = await publierLot(lot, { faire: creer, max: IMPORT_MAX_LOT, surPas: (i, n) => setPas({ i, n }) });
    setBilan(b);
    // Ce qui est fait sort des coches (la liste, relue par l'écran, ne le propose plus).
    setCoches((s) => { const n = new Set(s); for (const f of b.faits) n.delete(f.element.id); return n; });
    return undefined;
  };
  const ecartees = analyse && analyse.ecartees ? RAISONS_IMPORT.filter((k) => analyse.ecartees[k] > 0) : [];
  const fini = bilan && !bilan.arret;
  return (
    <SheetShell onClose={enCours ? () => {} : onFermer} titre={tr('eimp.titre')} maxWidth={560} data-ebay-import="" bloque={enCours ? tr('eimp.patiente') : ''}>
      <div className="eimp" data-ebay-import-etat={analyse ? analyse.etat : 'charge'} data-ebay-import-n={liste.length}>
        {analyse && analyse.etat === 'pas-su' ? (
          <p className="eimp-phrase" data-ebay-import-pas-su={(analyse.pasSu || []).join(',')}>{tr('eimp.pasSu')}</p>
        ) : null}
        {analyse && analyse.etat === 'pas-su' ? (
          <Pourquoi attrs={{ 'data-ebay-import-pas-su-detail': '' }}>{(analyse.pasSu || []).map((k) => tr(PAS_SU_CLE[k] || 'eimp.pasSu.ebay')).join(' · ')}</Pourquoi>
        ) : null}
        {analyse && analyse.etat === 'lu' && !liste.length ? <p className="eimp-phrase" data-ebay-import-vide="">{tr('eimp.vide')}</p> : null}
        {liste.length ? (
          <>
            <div className="eimp-tete">
              <p className="eimp-phrase">{tr('eimp.phrase', { n: (liste.length) })}</p>
              <button type="button" className="sb-lien eimp-tout" data-ebay-import-tout={toutes ? '1' : '0'} onClick={tout} disabled={enCours}>{toutes ? tr('eimp.toutDecocher') : tr('eimp.toutCocher')}</button>
            </div>
            <ul className="eimp-liste" aria-label={tr('eimp.titre')}>
              {liste.map((l) => {
                const fait = bilan && bilan.faits.some((f) => f.element.id === l.id);
                const arret = bilan && bilan.arret && bilan.arret.element.id === l.id;
                return (
                  <li key={l.id} className="eimp-ligne" data-ebay-import-ligne={l.id} data-num={l.cle} data-prix={String(Math.round(l.prix * 100))} data-fait={fait ? '1' : undefined} data-arret={arret ? '1' : undefined}>
                    <label className="eimp-choix">
                      <input type="checkbox" checked={coches.has(l.id) || !!fait} disabled={enCours || !!fait} onChange={() => basculer(l.id)} data-ebay-import-coche={l.id}
                        aria-label={tr('eimp.choisir', { num: l.num })}/>
                      {l.cover ? <img className="eimp-photo" src={l.cover} alt="" loading="lazy" decoding="async" width={44} height={44}/> : <span className="eimp-photo" aria-hidden="true"/>}
                      <span className="eimp-textes">
                        <span className="eimp-nom">{'N°' + l.num + (l.titre ? ' · ' + l.titre : '')}</span>
                        <span className="eimp-detail" data-ebay-import-photos={l.nPhotos || undefined}>{fait ? tr('eimp.ligne.fait') : arret ? tr('eimp.ligne.arret') : tr('eimp.ligne.prix', { prix: monnaie(l.prix, 'EUR') }) + (l.nPhotos ? ' · ' + tr('ea.raf.nPhotos', { n: l.nPhotos }) : '')}</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
        {ecartees.length ? (
          <Pourquoi libelle={tr('eimp.ecartees', { n: (ecartees.reduce((s, k) => s + analyse.ecartees[k], 0)) })} attrs={{ 'data-ebay-import-ecartees': ecartees.join(',') }}>
            {ecartees.map((k) => <span key={k} className="eimp-raison" data-raison={k}>{tr(RAISON_CLE[k], { n: (analyse.ecartees[k]) })}</span>)}
          </Pourquoi>
        ) : null}
        <div className="vrm-fs-pied eimp-pied">
          {pas && !bilan ? <p className="eimp-etat" role="status" data-ebay-import-pas={pas.i}>{tr('eimp.enCours', { i: (pas.i), n: (pas.n) })}</p> : null}
          {fini ? (
            <p className="eimp-etat" role="status" data-ebay-import-fini={bilan.faits.length}>{tr('eimp.fini', { n: (bilan.faits.length) })}{reste ? ' ' + tr('eimp.reste', { n: (reste) }) : ''}</p>
          ) : null}
          {bilan && bilan.arret ? (
            <p className="eimp-etat is-arret" role="alert" data-ebay-import-arret={bilan.arret.raison}>{tr('eimp.arret', { num: bilan.arret.element.num })} {bilan.arret.geste || tr('eimp.geste.reessaie')}</p>
          ) : null}
          {fini && bilan.faits.length ? (
            <Bouton variante="plein" icone={Icon ? <Icon name="check" size={18}/> : null} onClick={onVoirBrouillons} attrs={{ 'data-ebay-import-voir': '' }}>{tr('eimp.voir')}</Bouton>
          ) : liste.length ? (
            <Bouton variante="plein" icone={Icon ? <Icon name="save" size={18}/> : null} onClick={lancer} indisponible={!nCoches || enCours}
              raison={!nCoches ? tr('eimp.coche') : ''} attrs={{ 'data-ebay-import-creer': Math.min(nCoches, IMPORT_MAX_LOT) }}>
              {nCoches ? tr('eimp.creer', { n: Math.min(nCoches, IMPORT_MAX_LOT) }) : tr('eimp.creer.aucun')}
            </Bouton>
          ) : null}
          <p className="eimp-note">{tr('eimp.jamaisPublie')}</p>
        </div>
      </div>
    </SheetShell>
  );
}
