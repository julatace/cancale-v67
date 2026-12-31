// ════════════════════════════════════════════════════════════════════════════
//  OBJECTIF DU MOIS — le réglage complet (5 déc., déplacé de src/ecrans/Stats.jsx sans rien changer à la règle).
//  Coordination (5 déc.) : « L'objectif du mois va dans l'onglet Mois » — plus de « Mois ▾ » dans Statistiques. Rendu par
//  Argent · Mois · Vendu (src/ecrans/Compta.jsx → ArgentMois `reglageObjectif`). Même réglage (`useObjectifMois`), même valeur
//  (`valeurObjectif` sur les sources de la carte) : aucune seconde somme.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { trj } from '../i18n/react.js';
import { Bouton, C, LiveStatsCarte, REGLES_CARTE, Segmente, fmt, useObjectifMois, useSourcesCarte } from '../App.jsx';
import { TYPES_OBJECTIF, estEuros, lireSaisieObjectif, objectifAEnregistrer, progressionObjectif, phraseResteObjectif, resteObjectif, rythmeObjectif, phraseRythme, moisPleinsAvant, objectifDuMoisYm } from '../objectifMois.js';
import { PropositionObjectif, BilanObjectif, bilanObjectif } from '../design/CarteStats.jsx';
import { AideArgent } from '../natif/ecrans/AideArgent.jsx';
import { valeurObjectif, valeurObjectifMois } from '../design/carteChiffres.js';

// Le bloc « Objectif du mois » de Statistiques (4 nov.) : le MÊME réglage
// (`useObjectifMois`) et la MÊME valeur que la barre de la carte sombre
// (`valeurObjectif` sur les sources de la carte) — aucune seconde somme.
// (11 nov., lot objectifs-mois) LE DÉTAIL, dans Argent : où il en est, ce qui
// reste et le rythme, ses 3 derniers mois (même règle, `valeurObjectifMois`,
// contre l'objectif qu'il avait alors), le bilan du mois passé, et le réglage
// (Vendu · Bénéfice · Ventes, « Viser … » = sa moyenne sur 3 mois).
const NOMS_MOIS_OBJ = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
// `dejaDit` (31 déc., Argent → Vendu) : le montant, l'objectif et le pourcentage sont déjà écrits juste au-dessus (le grand chiffre et son rond) : la carte ne dit que ce qui
// reste à faire et le rythme ; le détail (par jour, la mesure, les mois d'avant) est sous « ? ».
export default function ObjectifDuMois({ liveStats, dejaDit = false }) {
  const [obj, poser, brut] = useObjectifMois();
  const liveCoque = React.useContext(LiveStatsCarte);
  const sources = useSourcesCarte(liveStats || liveCoque);
  const [edit, setEdit] = React.useState(false);
  const [type, setType] = React.useState(obj ? obj.type : 'ca');
  const [saisie, setSaisie] = React.useState('');
  const prog = obj ? progressionObjectif(obj, valeurObjectif(obj, sources, REGLES_CARTE)) : null;
  const lu = lireSaisieObjectif(type, saisie);
  const eur = prog && estEuros(prog.type);
  const montre = (v) => (eur ? fmt(v) : `${v} vente${v > 1 ? 's' : ''}`);
  const montreCourt = (v) => (eur ? fmt(v) : String(v));
  const ry = prog ? rythmeObjectif(prog) : null;
  const bilan = obj || brut ? bilanObjectif(brut, sources, REGLES_CARTE) : null;
  const poserValeur = (v) => { const n = objectifAEnregistrer(brut, { type, valeur: v }); if (n) { poser(n); setEdit(false); } };
  const eurT = estEuros(type);
  // Ses 3 derniers mois, contre l'objectif EN VIGUEUR chaque mois (aucun ⇒ la valeur seule).
  const passes = obj ? moisPleinsAvant(Date.now(), 3).map((b) => {
    const x = valeurObjectifMois(obj.type, sources, REGLES_CARTE, b);
    const o = objectifDuMoisYm(brut, b.ym);
    const visait = o && o.type === obj.type ? o.valeur : null;
    return { ...b, x, visait, atteint: visait != null && x && x.valeur != null && x.valeur >= visait };
  }) : [];
  // Ce qui explique et ce qui détaille : écrit dans la carte, ou sous « ? » quand elle est courte (`court`).
  const court = dejaDit && prog ? resteObjectif(prog) : null;
  const detail = () => (<>
          {/* (14 nov., lot argent-choix — proposition 81) « Il te faut X € par jour d'ici le 30 » : trois tuiles
              lues de `resteObjectif` (la règle de la barre), à la place de la phrase qui disait les mêmes
              nombres (§7 : un nombre s'écrit une fois). Atteint, pas su ou dernier jour : la phrase reste. */}
          {(() => { const r = resteObjectif(prog); return r && !r.atteint && r.parJour != null && r.jours > 1 ? (
            <div className="vrm-ac-tuiles vrm-ac-objectif-tuiles" data-objectif-detail-reste="" data-objectif-par-jour={eur ? String(Math.round(r.parJour * 100)) : String(r.parJour)} data-objectif-jours={r.jours} data-objectif-reste={eur ? String(Math.round(r.reste * 100)) : String(r.reste)} data-objectif-au-plus={r.auPlus ? '1' : undefined}>
              <div className="vrm-ac-tuile"><b className="vrm-ac-chiffre">{r.auPlus ? '≤ ' : ''}{montreCourt(r.parJour)}</b><span className="vrm-ac-libelle">{tr('ac.obj.parJour', { jour: String(r.dernier) })}</span></div>
              <div className="vrm-ac-tuile"><b className="vrm-ac-chiffre">{r.auPlus ? '≤ ' : ''}{montreCourt(r.reste)}</b><span className="vrm-ac-libelle">{tr('ac.obj.reste')}</span></div>
              <div className="vrm-ac-tuile"><b className="vrm-ac-chiffre">{r.jours}</b><span className="vrm-ac-libelle">{tr('ac.obj.jours', { n: r.jours })}</span></div>
            </div>) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '2px 12px', marginTop: 8, fontSize: 13, color: C.muted, fontVariantNumeric: 'tabular-nums' }}>
              <span data-objectif-detail-reste="">{phraseResteObjectif(prog, montreCourt)}</span>
            </div>); })()}
          {court ? null : ry ? <div data-objectif-detail-rythme={ry.etat} style={{ marginTop: 8, fontSize: 13, color: ry.etat === 'avance' ? C.text : C.muted }}>{phraseRythme(ry, prog.type, montreCourt)}</div> : null}
          <p className="vrm-ac-objectif-mesure" data-objectif-mesure={prog.type}>{tr('ac.obj.mesure.' + (TYPES_OBJECTIF[prog.type] ? prog.type : 'ca'))}</p>
          {prog.type === 'recu' && prog.aDater > 0 ? <p className="vrm-ac-objectif-mesure" data-objectif-a-dater={prog.aDater}>{tr('ac.obj.aDater', { n: prog.aDater })}</p> : null}
          {prog.couverture ? <div style={{ fontSize: 13, color: C.muted, marginTop: 4 }} data-objectif-couverture={prog.couverture}>{trj('stats.prixAchatConnu2', { couverture: prog.couverture })}</div> : null}
          {(() => {
            // (31 déc., revue) Les mois sans historique (ou, sous le tableau des six mois, sans objectif posé) tiennent en UNE phrase, jamais une case « — » répétée.
            const valeurDe = (m) => (m.x && m.x.valeur != null && m.x.couvert ? m.x.valeur : null), attrs = (m, v) => ({ 'data-objectif-passe': m.ym, 'data-objectif-passe-valeur': v == null ? '' : (eur ? String(Math.round(v * 100)) : String(v)), 'data-objectif-passe-atteint': m.atteint ? '1' : undefined });
            const nom = (m) => NOMS_MOIS_OBJ[Number(m.ym.slice(5)) - 1], avant = passes.filter((m) => m.x && !m.x.couvert), lus = passes.filter((m) => !avant.includes(m)), montres = dejaDit ? lus.filter((m) => m.visait != null) : lus, sans = dejaDit ? lus.filter((m) => m.visait == null) : [];
            const phrase = (l, cle) => (l.length ? <p className="vrm-ac-objectif-mesure" data-objectif-passes-phrase={cle}>{l.map((m, i) => <span key={m.ym} {...attrs(m, valeurDe(m))}>{i ? ', ' : ''}{nom(m)}</span>)}{' : ' + tr(cle)}</p> : null);
            return <>{montres.length ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 8, marginTop: 14, paddingTop: 12, borderTop: `1px solid ${C.border}` }} data-objectif-passes="">
                {montres.map((m) => { const v = valeurDe(m); return (
                  <div key={m.ym} {...attrs(m, v)} style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 13, color: C.muted }}>{nom(m)}</div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: v == null ? C.muted : C.text, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{v == null ? '—' : <>{m.x.partiel ? <span style={{ fontSize: 11, fontWeight: 400, color: C.muted }}>≥ </span> : null}{montreCourt(v)}</>}{m.atteint ? ' ✓' : ''}</div>
                    <div style={{ fontSize: 11, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v == null ? tr('stats.su') : m.visait != null ? tr('stats.vise', { montreCourt: String(montreCourt(m.visait)) }) : tr('stats.sansObjectif')}</div>
                  </div>); })}
              </div>) : null}{phrase(avant, 'stats.avantHistorique')}{phrase(sans, 'stats.sansObjectif')}</>;
          })()}
  </>);
  const tete = prog ? `${eur ? fmt(prog.objectif) : `${prog.objectif} ventes`} ${tr('ac.obj.ceMois.' + (TYPES_OBJECTIF[prog.type] ? prog.type : 'ca'))}` : '';
  return (
    <div data-objectif-bloc={obj ? obj.type : ''}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: prog && !edit ? 8 : 2 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{prog && !edit && !dejaDit ? tete : tr('reglages.objectif-mois.lib')}</div>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 'none' }}>{court && !edit ? <AideArgent titre={tr('reglages.objectif-mois.lib')} detente="auto" attrs={{ 'data-objectif-aide': '' }}>{detail()}</AideArgent> : null}
        <Bouton variante={edit ? 'discret' : 'secondaire'} className="vrm-b-petit" style={{ flex: 'none', whiteSpace: 'nowrap' }} data-objectif-modifier="" onClick={() => { setType(obj ? obj.type : 'ca'); setSaisie(obj ? String(obj.valeur).replace('.', ',') : ''); setEdit((e) => !e); }}>{edit ? tr('achats.annuler') : (obj ? tr('stats.modifier') : tr('stats.fixer'))}</Bouton></span>
      </div>
      {edit ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          <Segmente label={tr('stats.typeObjectif')} value={type} onChange={setType} options={Object.keys(TYPES_OBJECTIF).map((v) => ({ v, l: tr('ac.obj.type.' + v), data: { 'data-objectif-type': v } }))}/>
          <PropositionObjectif type={type} sources={sources} regles={REGLES_CARTE} onViser={poserValeur}/>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input aria-label={eurT ? tr('stats.objectifEuros') : tr('stats.objectifNombreVentes')} type="text" inputMode={eurT ? 'decimal' : 'numeric'} value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder={eurT ? '2 000' : '40'} data-objectif-saisie=""
              style={{ flex: 1, minWidth: 0, minHeight: 44, boxSizing: 'border-box', border: `1px solid ${C.border}`, background: C.card, color: C.text, borderRadius: 12, padding: '11px 12px', fontSize: 15, fontFamily: 'inherit', outline: 'none' }}/>
            <span style={{ fontSize: 13, color: C.muted }}>{eurT ? '€' : 'ventes'}</span>
            <Bouton variante="primaire" disabled={lu == null} data-objectif-ok="" onClick={() => { if (lu != null) poserValeur(lu); }}>OK</Bouton>
          </div>
          {type === 'benefice' ? <div style={{ fontSize: 13, color: C.muted }}>{tr('stats.seulesVentesPrix')}</div> : null}
          {obj ? <Bouton variante="discret" data-objectif-retirer="" onClick={() => { poser(objectifAEnregistrer(brut, null)); setEdit(false); }} style={{ alignSelf: 'flex-start' }}>{tr('achats.retirer')}</Bouton> : null}
        </div>
      ) : prog ? (
        <div data-objectif-valeur={prog.valeur == null ? '' : (eur ? String(Math.round(prog.valeur * 100)) : String(prog.valeur))} data-objectif-pct={prog.pct == null ? '' : prog.pct} data-objectif-partiel={prog.partiel ? '1' : undefined} data-objectif-rythme={ry ? ry.etat : undefined}>
          {dejaDit ? null : <>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: '0 8px' }}>{/* (31 déc.) un montant à six chiffres passe à la ligne : il n'écrase plus « Tu en es à » lettre par lettre */}
            <span style={{ fontSize: 13, color: C.muted, whiteSpace: 'nowrap' }}>{prog.partiel ? tr('stats.moins2') : tr('stats.es')}</span>
            <span className="vrm-display" style={{ fontSize: 28, fontWeight: 700, color: C.text }} title={prog.partiel ? (prog.couverture ? tr('stats.prixAchatConnu', { couverture: String(prog.couverture) }) : tr('stats.lu3', { x: String(prog.manque.join(', ')) })) : undefined}>{prog.valeur == null ? '—' : montreCourt(prog.valeur)}</span>
          </div>
          <div role="progressbar" aria-label={tr('reglages.objectif-mois.lib')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={prog.pct == null ? undefined : prog.pct} style={{ height: 4, background: C.card2 || C.bg, borderRadius: 999, overflow: 'hidden', marginTop: 8 }}>
            {prog.pct ? <div style={{ width: `${prog.pct}%`, height: '100%', background: C.accent, borderRadius: 999, transition: 'width .3s ease' }}/> : null}
          </div>
          </>}
          {court ? <>
            {/* (31 déc., Julien a refusé une carte de cinq lignes grises) CE QUI RESTE en grand, une phrase de rythme ; le détail est sous « ? ». */}
            <div className="vrm-display" data-objectif-encore={court.atteint ? 'atteint' : eur ? String(Math.round(court.reste * 100)) : String(court.reste)} style={{ fontSize: 28, lineHeight: '34px', fontWeight: 700, color: C.text, fontVariantNumeric: 'tabular-nums' }}>{court.atteint ? phraseResteObjectif(prog, montreCourt) : (court.auPlus ? '≤ ' : '') + tr('arg31.obj.encore', { m: montre(court.reste).replace(/[,.]00(?=\D*$)/, '') })}</div>
            <div data-objectif-detail-rythme={ry ? ry.etat : undefined} style={{ marginTop: 2, fontSize: 13, color: C.muted }}>{ry ? phraseRythme(ry, prog.type, montreCourt) : null}</div>
          </> : <>{detail()}</>}
        </div>
      ) : null}
      {bilan && !edit ? <div className="vrm-objectif-bilan-clair" style={{ marginTop: 12, fontSize: 13, color: C.text }}><BilanObjectif bilan={bilan} fmt={fmt} onVu={() => { const n = objectifAEnregistrer(brut, { bilanVu: bilan.ym }); if (n) poser(n); }}/></div> : null}
    </div>
  );
}
