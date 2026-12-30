// ═══════════════════════════════════════════════════════════════════════════
// MES RECORDS (11 nov., lot stats-plus ; redessiné le 30 déc., meilleure-vente — Julien : « c'est pas beau »)
// ═══════════════════════════════════════════════════════════════════════════
// Quatre tuiles de même hauteur (pastille teal, LE chiffre qui monte, une ligne coupée ; la meilleure vente porte SA
// photo, par identité) ; sans valeur : « Bientôt » et la raison sous « Pourquoi ? ». Chaque record se touche : une feuille
// (photo ou silhouette, le chiffre en héros, trois rangées courtes, la règle sous « Pourquoi ? ») et « Voir mes ventes ».
// Les règles : `recordsDe` (src/statsPlus.js). Pur : `fmt`, `Icon`, `SheetShell` arrivent de l'écran (src/ecrans/Stats.jsx).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from '../../i18n/index.js';
import { recordsDe } from '../../statsPlus.js';
import { Pourquoi } from '../Actions.jsx';
import { NOM_BENEFICE_BRUT } from '../../beneficeNoms.js';
import './mes-records.css';

const connuSP = (v) => v != null && String(v).trim() !== '' && isFinite(Number(v));
const nomMoisSP = (ym) => { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 15).toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }); };
const moisCourtSP = (ym) => { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 15).toLocaleDateString(localeCourante(), { month: 'short', year: 'numeric' }); };
const jourCourtSP = (ts) => new Date(ts).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });
const dateSP = (ts) => new Date(ts).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric' });
const delaiSP = (r) => (r.heures < 24 ? `${Math.max(1, r.heures)} h` : `${String(r.jours).replace('.', ',')} j`);
// (30 déc., meilleure-vente — Julien : « c'est pas beau ») LE CHIFFRE QUI MONTE : 0 → la valeur en 650 ms (sortie douce), une fois
// par valeur ; mouvement réduit ⇒ la valeur tout de suite. Le chiffre VRAI reste dans data-sp-record-v et l'aria-label.
const mouvementReduitSP = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return true; } };
function useMonteSP(cible, ms = 650) {
  const ok = Number.isFinite(cible);
  const [v, setV] = React.useState(() => (ok && !mouvementReduitSP() ? 0 : cible));
  React.useEffect(() => {
    if (!ok || mouvementReduitSP()) { setV(cible); return undefined; }
    let raf = 0, t0 = 0;
    const pas = (t) => { if (!t0) t0 = t; const k = Math.min(1, (t - t0) / ms); setV(cible * (1 - Math.pow(1 - k, 3))); if (k < 1) raf = requestAnimationFrame(pas); };
    raf = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(raf);
  }, [cible]);   // eslint-disable-line react-hooks/exhaustive-deps
  return v;
}
function MontantMonteSP({ eur, fmt }) { const v = useMonteSP(eur); return <>{fmt(Math.round(v * 100) / 100)}</>; }
// La vignette d'une vente : SA photo (par identité), sinon une silhouette dessinée — jamais une image d'une autre annonce.
function VignetteSP({ photo, grande = false, Icon }) {
  const [ko, setKo] = React.useState(false);
  if (photo && !ko) return <img className={grande ? 'vrm-mr-photo' : 'vrm-mr-vignette'} src={photo} alt="" loading="lazy" decoding="async" onError={() => setKo(true)} data-mr-photo="1"/>;
  return <span className={grande ? 'vrm-mr-photo vrm-mr-photo-vide' : 'vrm-mr-vignette vrm-mr-photo-vide'} aria-hidden="true" data-mr-photo="0"><Icon name="cintre" size={grande ? 40 : 18}/></span>;
}
export default function MesRecords({ vendu, titres = null, photos = null, releve, partiel, onGo, sansVinted = false, fmt, Icon, SheetShell }) {
  const R = React.useMemo(() => recordsDe({ vendu, releve, partiel, titres, photos }), [vendu, releve, partiel, titres, photos]);
  const [ouvert, setOuvert] = React.useState(null);
  // (9 déc., ebay-seul) « Vente la plus rapide » se lit sur la date de mise en ligne VINTED : sans Vinted, la tuile se tait.
  const sansVintedRec = !!sansVinted;
  const M = R.mois, S = R.semaine, V = R.vente, Q = R.rapide;
  // UNE tuile : pastille (ou la photo de la vente), libellé, LE chiffre (qui monte), une ligne coupée. Sans valeur : « Bientôt »
  // (pas assez) ou « — » (pas lu), la raison sous « Pourquoi ? » — jamais trois lignes d'excuse.
  const tuile = ({ k, lib, icone, x, eur = null, texte = '', sous = '', raison = '', photo, attrs = {} }) => {
    const etat = x === undefined ? 'encours' : x === null ? 'passu' : x.pasAssez ? 'pas-assez' : 'lu';
    // En haut : la pastille (ou, pour la meilleure vente, SA photo) ; le libellé dessous, sur toute la largeur.
    const tete = (
      <>
        <span className="vrm-mr-tete">
          {etat === 'lu' && photo !== undefined ? <VignetteSP Icon={Icon} photo={photo}/> : <span className="vrm-mr-pastille" aria-hidden="true"><Icon name={icone} size={15}/></span>}
          {etat === 'lu' ? <span className="vrm-mr-chev" aria-hidden="true"><Icon name="chevron" size={14}/></span> : null}
        </span>
        <span className="vrm-mr-lib">{lib}</span>
      </>
    );
    if (etat !== 'lu') {
      const pourquoi = etat === 'encours' ? '' : etat === 'passu' ? (k === 'rapide' ? tr('bd.records.pasCalcule') : tr('stats.mr.pasLu')) : raison;
      return (
        <div key={k} className="vrm-mr-tuile" data-sp-record={k} data-sp-record-etat={etat}>
          {tete}
          <span className="vrm-mr-val vrm-mr-val-vide">{etat === 'encours' ? '…' : etat === 'passu' ? '—' : tr('stats.mr.bientot')}</span>
          {pourquoi ? <Pourquoi>{pourquoi}</Pourquoi> : <span className="vrm-mr-sous">&nbsp;</span>}
        </div>
      );
    }
    return (
      <button key={k} type="button" className="vrm-mr-tuile" data-sp-record={k} {...attrs} onClick={() => setOuvert(k)} aria-label={`${lib} : ${eur != null ? fmt(eur) : texte} — ${sous}`}>
        {tete}
        <span className="vrm-display vrm-mr-val">{eur != null ? <MontantMonteSP fmt={fmt} eur={eur}/> : texte}</span>
        <span className="vrm-mr-sous">{sous}</span>
      </button>
    );
  };
  const nV = (n) => tr('stats.mr.ventes', { n: Number(n) || 0 });
  const lignesDe = (de, a) => (Array.isArray(vendu) ? vendu.filter((l) => l && Number(l.ts) >= de && Number(l.ts) < a && connuSP(l.eur)).sort((x, y) => Number(y.eur) - Number(x.eur)) : []);
  const bornesMois = (ym) => { const [y, m] = ym.split('-').map(Number); return [new Date(y, m - 1, 1).getTime(), new Date(y, m, 1).getTime()]; };
  const feuille = () => {
    if (!ouvert) return null;
    const fermer = () => setOuvert(null);
    let titre = '', sous = '', corps = null;
    if (ouvert === 'mois' || ouvert === 'semaine') {
      const [de, a] = ouvert === 'mois' ? bornesMois(M.k) : [S.de, S.a];
      titre = ouvert === 'mois' ? tr('stats.meilleurMois2') : tr('stats.meilleureSemaine');
      sous = ouvert === 'mois' ? nomMoisSP(M.k) : tr('stats.mr.semaineDu', { j: jourCourtSP(de) });
      const L = lignesDe(de, a);
      corps = (
        <>
          <div className="vrm-mr-heros"><span className="vrm-display vrm-mr-heros-val"><MontantMonteSP fmt={fmt} eur={(ouvert === 'mois' ? M : S).eur}/></span><span className="vrm-mr-heros-sous">{nV(L.length)}</span></div>
          <ol className="vrm-sp-top" data-sp-record-ventes={L.length}>
            {L.slice(0, 60).map((l, i) => (
              <li key={`${l.tx || ''}-${i}`} className="vrm-sp-top-ligne">
                <span className="vrm-sp-top-rang" aria-hidden="true">{i + 1}</span>
                <span className="vrm-sp-top-nom"><span>{new Date(Number(l.ts)).toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short' })}</span><small>{l.plateforme === 'Vinted' && l.compte ? l.compte : l.plateforme}</small></span>
                <span className="vrm-sv-chiffre vrm-sp-top-brut">{fmt(Number(l.eur))}</span>
              </li>
            ))}
            {L.length > 60 ? <li className="vrm-sv-note vrm-sp-top-note">+ {L.length - 60}</li> : null}
          </ol>
        </>
      );
    } else {
      const x = ouvert === 'vente' ? V : Q;
      titre = ouvert === 'vente' ? tr('stats.meilleureVente') : tr('stats.ventePlusRapide');
      sous = x.titre || tr('annonces.sansTitre');
      const ou = x.plateforme === 'Vinted' && x.compte ? `Vinted · ${x.compte}` : x.plateforme;
      const rang = (k2, dt, dd, petit) => <div key={k2} className="vrm-mr-rang" data-mr-rang={k2}><dt>{dt}</dt><dd>{dd}{petit ? <small>{petit}</small> : null}</dd></div>;
      corps = (
        <>
          <VignetteSP Icon={Icon} photo={ouvert === 'vente' ? x.photo : (photos && x.plateforme === 'Vinted' && x.id ? photos['Vinted:' + x.id] : '')} grande/>
          <div className="vrm-mr-heros" data-mr-heros={ouvert}>
            <span className="vrm-display vrm-mr-heros-val">{ouvert === 'vente' ? <MontantMonteSP fmt={fmt} eur={x.eur}/> : delaiSP(x)}</span>
            <span className="vrm-mr-heros-sous">{sous}</span>
          </div>
          <dl className="vrm-mr-rangs" data-sp-record-detail={ouvert}>
            {rang('date', tr('stats.vendue'), dateSP(x.ts))}
            {rang('ou', tr('stats.texte'), ou)}
            {ouvert === 'vente'
              ? rang('brut', NOM_BENEFICE_BRUT, x.brut != null ? `${x.brut >= 0 ? '+' : '−'}${fmt(Math.abs(x.brut))}` : '—', x.brut != null ? null : x.finalisee ? tr('stats.mv.achatInconnuCourt') : tr('stats.mv.apresFinalisation'))
              : rang('prix', tr('ventes.prixVente'), fmt(x.eur))}
            {ouvert === 'rapide' ? rang('enligne', tr('stats.miseLigne'), dateSP(x.enLigne)) : null}
          </dl>
          <Pourquoi>{ouvert === 'vente' ? tr('stats.mv.regle2') : tr('stats.mr.regleRapide')}{x.id ? ` ${tr('stats.mr.transaction', { n: String(x.id).replace(/^(lbc|ebay|vestiaire):/, '') })}` : ''}</Pourquoi>
        </>
      );
    }
    return (
      <SheetShell titre={titre} sousTitre={ouvert === 'mois' || ouvert === 'semaine' ? sous : ''} onClose={fermer} z={20000} maxWidth={520} className="vrm-sp-rec-feuille vrm-mr-feuille" data-noswipe="" data-sp-record-feuille={ouvert}>
        <div className="vrm-mr-feuille-corps">
          {corps}
          {onGo ? <button type="button" className="vrm-lien-action vrm-mr-aller" data-sp-record-aller="" onClick={() => { fermer(); onGo('cat_ventes'); }}>{tr('stats.voirMesVentes')} <Icon name="chevron" size={14}/></button> : null}
        </div>
      </SheetShell>
    );
  };
  return (
    <>
      <div className="vrm-mr-grille" data-sp-records="">
        {tuile({ k: 'mois', lib: tr('stats.meilleurMois2'), icone: 'calendar', x: M, eur: M && !M.pasAssez ? M.eur : null, sous: M && !M.pasAssez ? `${moisCourtSP(M.k)} · ${nV(M.n)}` : '', raison: M ? tr('stats.mr.pasAssezMois') : '', attrs: M && !M.pasAssez ? { 'data-sp-record-k': M.k, 'data-sp-record-v': String(Math.round(M.eur * 100)) } : {} })}
        {tuile({ k: 'semaine', lib: tr('stats.meilleureSemaine'), icone: 'chart', x: S, eur: S && !S.pasAssez ? S.eur : null, sous: S && !S.pasAssez ? `${tr('stats.mr.semaineDu', { j: jourCourtSP(S.de) })} · ${nV(S.n)}` : '', raison: S ? tr('stats.mr.pasAssezSemaine') : '', attrs: S && !S.pasAssez ? { 'data-sp-record-v': String(Math.round(S.eur * 100)) } : {} })}
        {tuile({ k: 'vente', lib: tr('stats.meilleureVente'), icone: 'star', x: V, eur: V && !V.pasAssez ? V.eur : null, sous: V && !V.pasAssez ? (V.titre || tr('annonces.sansTitre')) : '', raison: V ? tr('stats.mv.pasAssez', { n: String(V.n) }) : '', photo: V && !V.pasAssez ? V.photo : undefined, attrs: V && !V.pasAssez ? { 'data-sp-record-v': String(Math.round(V.eur * 100)), 'data-sp-record-n': String(V.n), 'data-sp-record-cle': V.cle || '', 'data-sp-record-finalisee': V.finalisee ? '1' : '0' } : {} })}
        {sansVintedRec ? null : tuile({ k: 'rapide', lib: tr('stats.ventePlusRapide'), icone: 'eclair', x: Q, texte: Q && !Q.pasAssez ? delaiSP(Q) : '', sous: Q && !Q.pasAssez ? (Q.titre || tr('annonces.sansTitre')) : '', raison: Q ? tr('stats.mr.pasAssezRapide') : '', attrs: Q && !Q.pasAssez ? { 'data-sp-record-h': String(Q.heures) } : {} })}
      </div>
      {partiel ? <Pourquoi>{tr('stats.mr.partiel')}</Pourquoi> : null}
      {feuille()}
    </>
  );
}
