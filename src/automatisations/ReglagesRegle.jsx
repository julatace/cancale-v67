// ── src/automatisations/ReglagesRegle.jsx — LES RÉGLAGES D'UNE RÈGLE, DANS L'APP (21 déc., automatismes-perso-21dec) ──────────
// Julien (21 déc.) : « c'est une règle que la personne peut mettre dans VRM » ; « ça doit être beaucoup plus personnalisable sur
// VRM… pour l'instant c'est pas hyper pratique ». Avant : le délai, les messages, les conditions se réglaient dans le panneau de
// l'extension seulement. Ici, dans la feuille de l'automatisme, PAR COMPTE Vinted :
//   · le délai (un segmenté : 12 h, 24 h, 2 j…) — un toucher, écrit tout de suite ;
//   · SES versions du message, avec les variables à insérer ({pseudo} {prix} {article}) et l'aperçu en direct ;
//   · SES conditions (note minimale de l'acheteur, compte précieux), la contre-offre en plus ;
//   · « Ce qui partira » (l'offre acceptée) : les prochaines conversations réelles, lues, jamais inventées.
// Chaque écriture = UNE section d'UN compte par `ecrireSection` (la règle du panneau, mêmes bornes) ; allumer reste la feuille
// guidée (SA confirmation) — rien ici n'allume un automatisme.
import React from 'react';
import { Groupe, Rangee, Segmente, Bouton } from '../natif/index.js';
import { tr, nombre, localeCourante, langueCourante } from '../i18n/index.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { rlVersions, RL_LANGUES } from '../relancesAcheteurs.js';
import { EDITION, delaiDe, sectionAvec, ecrireSection, apercuMessage, apercuOffreAcceptee, ventesSansBordereau } from './regle.js';

const libelleDelai = (v, unite) => (unite === 'j' ? tr('acr.delai.j', { n: v }) : v % 24 === 0 && v >= 48 ? tr('acr.delai.j', { n: v / 24 }) : tr('acr.delai.h', { n: v }));
const euros = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? `${nombre(Number(n), { maximumFractionDigits: 2 })} €` : '');

// L'aperçu « Ce qui partira » : lu à l'ouverture (et au changement de compte), recalculé à chaque réglage par la règle de l'extension.
function CeQuiPartira({ uid, sec, lireOffresAcceptees }) {
  const [lu, setLu] = React.useState(undefined);
  const lire = React.useRef(lireOffresAcceptees); lire.current = lireOffresAcceptees;   // la fonction change à chaque rendu : UNE lecture par compte
  React.useEffect(() => {
    let vif = true; setLu(undefined);
    if (typeof lire.current !== 'function') { setLu(null); return undefined; }
    Promise.resolve(lire.current(uid)).then((x) => { if (vif) setLu(x || null); }, () => { if (vif) setLu(null); });
    return () => { vif = false; };
  }, [uid]);
  const res = lu ? apercuOffreAcceptee({ lu, uid, reglage: sec, maintenant: Date.now() }) : lu;
  const loc = localeCourante();
  const heure = (t) => { try { return new Date(t).toLocaleString(loc, { weekday: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
  if (res === undefined) return <Groupe titre={tr('acr.partira')} attrs={{ 'data-acr-partira': 'lecture' }}><Rangee titre={tr('ac.f.lecture')}/></Groupe>;
  if (res === null) return <Groupe titre={tr('acr.partira')} attrs={{ 'data-acr-partira': 'passu' }}><Rangee titre={tr('acr.partira.passu')} sousTitre={tr('acr.partira.passuSous')} lignes={2}/></Groupe>;
  const visibles = res.lignes.filter((l) => l.etat !== 'ecarte').slice(0, 5);
  const ecartees = res.lignes.filter((l) => l.etat === 'ecarte').length;
  return (
    <Groupe titre={tr('acr.partira')} attrs={{ 'data-acr-partira': String(visibles.length), 'data-acr-ecartees': String(ecartees), 'data-acr-passu': String(res.pasSu) }}>
      {!visibles.length ? <Rangee titre={tr('acr.partira.aucune')}/> : null}
      {visibles.map((l) => (
        <Rangee key={l.conv} titre={l.titre || tr('acr.partira.article')} lignes={2}
          sousTitre={[l.pseudo, euros(l.prix), l.etat === 'pret' ? tr('acr.partira.pret') : tr('acr.partira.vers', { quand: heure(l.quand) })].filter(Boolean).join(' · ')}
          attrs={{ 'data-acr-ligne': l.conv, 'data-acr-etat': l.etat, 'data-acr-quand': String(l.quand) }}/>
      ))}
      {ecartees || res.pasSu ? <Rangee titre={tr('acr.partira.autres', { n: ecartees + res.pasSu, nb: nombre(ecartees + res.pasSu) })} attrs={{ 'data-acr-autres': '' }}/> : null}
    </Groupe>
  );
}

// « Ce qui partira » du bordereau tout seul : les ventes Vinted de CE compte à expédier dont VRM n'a pas encore reçu le bordereau,
// lues dans la publication de Ventes (`vrm_colis_aposter.liste`, §11 : un propriétaire) — fraîche de moins de 12 h, sinon « pas su ».
function SansBordereau({ uid, load }) {
  const r = ventesSansBordereau(load, uid);
  if (!r) return <Groupe titre={tr('acr.partira')} attrs={{ 'data-acr-bord': 'passu' }}><Rangee titre={tr('acr.partira.passu')} sousTitre={tr('acr.bord.passuSous')} lignes={2}/></Groupe>;
  return (
    <Groupe titre={tr('acr.partira')} attrs={{ 'data-acr-bord': String(r.length) }}>
      {!r.length ? <Rangee titre={tr('acr.bord.aucune')}/> : null}
      {r.slice(0, 5).map((x, i) => <Rangee key={`${x.num}|${x.jour}|${x.heure}|${x.nom}`} titre={x.nom || tr('acr.partira.article')} sousTitre={[x.num ? 'N°' + x.num : '', x.jour ? tr('acr.bord.avant', { jour: x.jour }) : ''].filter(Boolean).join(' · ')} lignes={2} attrs={{ 'data-acr-bord-ligne': String(i) }}/>)}
      {r.length > 5 ? <Rangee titre={tr('acr.partira.autres', { n: r.length - 5, nb: nombre(r.length - 5) })}/> : null}
    </Groupe>
  );
}

// SES versions : une zone de texte par version, les variables à insérer (au curseur), l'aperçu en direct sous la version active.
function Messages({ ed, sec, ecrire, exemple }) {
  const parLangue = !!ed.messages.motif;
  const [langue, setLangue] = React.useState(() => (RL_LANGUES.includes(langueCourante()) ? langueCourante() : 'fr'));
  const lues = parLangue ? rlVersions(sec.modeles, ed.messages.motif, langue) : { versions: Array.isArray(sec[ed.messages.champ]) ? sec[ed.messages.champ] : [], siennes: true };
  const [brouillon, setBrouillon] = React.useState(lues.versions);
  const [active, setActive] = React.useState(0);
  const refs = React.useRef([]);
  const cle = JSON.stringify(lues.versions) + langue;
  React.useEffect(() => { setBrouillon(lues.versions); }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const enregistrer = (l) => {
    const propres = l.map((t) => String(t || '').trim()).filter(Boolean).slice(0, ed.messages.max);
    if (JSON.stringify(propres) === JSON.stringify(lues.versions) && (lues.siennes || !propres.length)) return;
    ecrire('messages', parLangue ? { langue, versions: propres } : propres);
  };
  const inserer = (v) => {
    const i = Math.min(active, brouillon.length - 1); if (i < 0) return;
    const el = refs.current[i]; const t = brouillon[i] || '';
    const a = el && Number.isInteger(el.selectionStart) ? el.selectionStart : t.length, b = el && Number.isInteger(el.selectionEnd) ? el.selectionEnd : t.length;
    const esp = a > 0 && !/\s/.test(t[a - 1]) ? ' ' : '';   // jamais collé au mot d'avant
    const n = brouillon.slice(); n[i] = t.slice(0, a) + esp + '{' + v + '}' + t.slice(b); setBrouillon(n); enregistrer(n);
    const fin = a + esp.length + v.length + 2;
    requestAnimationFrame(() => { try { el.focus(); el.setSelectionRange(fin, fin); } catch (_) {} });
  };
  const apercu = brouillon[Math.min(active, brouillon.length - 1)] || '';
  return (
    <Groupe titre={tr('acr.messages')} attrs={{ 'data-acr-bloc': 'messages', 'data-acr-versions': String(brouillon.filter((t) => String(t).trim()).length), 'data-acr-siennes': lues.siennes ? '1' : '0' }}>
      {parLangue ? (
        <div className="n-acr-ligne">
          <Segmente libelle={tr('acr.langue')} valeur={langue} onChange={setLangue} options={RL_LANGUES.map((l) => ({ cle: l, libelle: l.toUpperCase(), attrs: { 'data-acr-langue': l } }))}/>
        </div>
      ) : null}
      {brouillon.map((t, i) => (
        <div key={'version-' + String(i + 1)} className="n-acr-version" data-acr-version={String(i + 1)} data-acr-active={i === active ? '1' : '0'}>
          <textarea ref={(el) => { refs.current[i] = el; }} className="n-acr-texte" rows={3} maxLength={1000} value={t} aria-label={tr('acr.version', { n: i + 1 })}
            onFocus={() => setActive(i)} onChange={(e) => { const n = brouillon.slice(); n[i] = e.target.value; setBrouillon(n); }} onBlur={() => enregistrer(brouillon)}/>
          <Bouton variante="texte" taille="compact" onClick={() => { const n = brouillon.filter((_, j) => j !== i); setBrouillon(n); setActive(0); enregistrer(n); }}
            attrs={{ 'data-acr-retirer': String(i + 1), 'aria-label': tr('acr.retirer', { n: i + 1 }) }}>{tr('acr.retirerCourt')}</Bouton>
        </div>
      ))}
      {ed.messages.vars.length && brouillon.length ? (
        <div className="n-acr-vars" role="group" aria-label={tr('acr.vars')}>
          {ed.messages.vars.map((v) => <Bouton key={v} variante="teinte" taille="compact" onClick={() => inserer(v)} attrs={{ 'data-acr-var': v, onMouseDown: (e) => e.preventDefault() }}>{'{' + v + '}'}</Bouton>)}
        </div>
      ) : null}
      {apercu.trim() ? (
        <div className="n-acr-apercu" data-acr-apercu="">
          <span className="n-acr-apercu-titre">{tr(exemple.reel ? 'acr.apercu.reel' : 'acr.apercu')}</span>
          <p>{apercuMessage(apercu, exemple.vars)}</p>
        </div>
      ) : null}
      {brouillon.length < ed.messages.max ? (
        <div className="n-acr-ligne">
          <Bouton variante="texte" onClick={() => { setBrouillon(brouillon.concat([''])); setActive(brouillon.length); requestAnimationFrame(() => { try { refs.current[brouillon.length].focus(); } catch (_) {} }); }}
            attrs={{ 'data-acr-ajouter': '' }}>{tr('acr.ajouter')}</Bouton>
        </div>
      ) : null}
    </Groupe>
  );
}

export default function ReglagesRegle({ a, load, save, uids = [], nomDe = (u) => u, lireOffresAcceptees = null }) {
  const ed = EDITION[a.cle];
  const [uid, setUid] = React.useState(uids[0] || '');
  const [refus, setRefus] = React.useState('');
  const [, relu] = React.useState(0);
  if (!ed || !uids.length) return null;
  let bleam = null; try { bleam = load('vinted_bleam', null); } catch (_) { bleam = undefined; }
  if (bleam === undefined) return <Groupe attrs={{ 'data-acr': 'passu' }}><Rangee titre={tr('ac.reglages.pasLus')} sousTitre={tr('ac.reglages.pasLusSous')} lignes={2}/></Groupe>;
  const B = bleamDe(bleam, uid);
  const sec = B[a.section] || {};
  const ecrire = (quoi, valeur, section = a.section, base = sec) => {
    const r = ecrireSection({ uid, section, valeur: quoi === 'brut' ? valeur : sectionAvec(ed, base, quoi, valeur), load, save });
    setRefus(r); relu((k) => k + 1);
  };
  const d = delaiDe(ed, sec);
  const choixDelai = ed.delai ? [...new Set(ed.delai.choix.concat(d != null ? [d] : []))].sort((x, y) => x - y) : [];
  const exemple = { reel: false, vars: { pseudo: tr('acr.ex.pseudo'), prix: euros(35), article: tr('acr.ex.article') } };
  const contre = ed.contre ? B[ed.contre.section] : null;
  return (
    <div className="n-acr" data-acr={a.cle} data-acr-compte={uid}>
      {/* (29 déc., revue automatisations n° 17) Le segmenté est fait pour 2 à 3 comptes ; au-delà, des RANGÉES lisibles (le rendu du groupe
          « Comptes » de la feuille guidée), une coche sur le compte réglé — plus de colonnes coupées par une ellipse. */}
      {uids.length > 1 && uids.length <= 3 ? (
        <Groupe titre={tr('acr.compte')} nu attrs={{ 'data-acr-bloc': 'compte' }}>
          <Segmente libelle={tr('acr.compte')} valeur={uid} onChange={setUid} options={uids.map((u) => ({ cle: u, libelle: nomDe(u), attrs: { 'data-acr-uid': u } }))}/>
        </Groupe>
      ) : uids.length > 3 ? (
        <Groupe titre={tr('acr.compte')} attrs={{ 'data-acr-bloc': 'compte', 'data-acr-comptes': 'rangees' }}>
          {uids.map((u) => <Rangee key={u} titre={nomDe(u)} fin={u === uid ? 'coche' : null} selectionnee={u === uid} onClick={() => setUid(u)} attrs={{ 'data-acr-uid': u, 'aria-pressed': u === uid ? 'true' : 'false' }}/>)}
        </Groupe>
      ) : null}
      {ed.delai ? (
        <Groupe titre={tr('acr.delai.' + a.cle)} nu attrs={{ 'data-acr-bloc': 'delai', 'data-acr-delai': d == null ? '' : String(d) }}>
          <Segmente libelle={tr('acr.delai.' + a.cle)} valeur={d == null ? '' : String(d)} onChange={(v) => ecrire('delai', Number(v))}
            options={choixDelai.map((v) => ({ cle: String(v), libelle: libelleDelai(v, ed.delai.unite), attrs: { 'data-acr-delai-choix': String(v) } }))}/>
        </Groupe>
      ) : null}
      {ed.taux ? (
        <Groupe titre={tr('acr.taux')} nu attrs={{ 'data-acr-bloc': 'taux', 'data-acr-taux': String(sec[ed.taux.champ]) }}>
          <Segmente libelle={tr('acr.taux')} valeur={String(sec[ed.taux.champ])} onChange={(v) => ecrire('taux', Number(v))}
            options={ed.taux.choix.map((v) => ({ cle: String(v), libelle: v ? '−' + v + ' %' : tr('acr.taux.zero'), attrs: { 'data-acr-taux-choix': String(v) } }))}/>
        </Groupe>
      ) : null}
      {ed.messages ? <Messages key={uid} ed={ed} sec={sec} ecrire={ecrire} exemple={exemple}/> : null}
      {ed.note || ed.precieux || ed.contre ? (
        <Groupe titre={tr('acr.conditions')} attrs={{ 'data-acr-bloc': 'conditions' }}>
          {ed.note ? (
            <div className="n-acr-ligne" data-acr-note={String(sec[ed.note.champ] || 0)}>
              <span className="n-acr-libelle">{tr('acr.note')}</span>
              <Segmente libelle={tr('acr.note')} valeur={String(sec[ed.note.champ] || 0)} onChange={(v) => ecrire('note', Number(v))}
                options={ed.note.choix.map((v) => ({ cle: String(v), libelle: v ? nombre(v / 10, { maximumFractionDigits: 1 }) + ' ★' : tr('acr.note.aucune'), attrs: { 'data-acr-note-choix': String(v) } }))}/>
            </div>
          ) : null}
          {ed.precieux ? <Rangee titre={tr('acr.precieux')} attrs={{ 'data-acr-precieux-r': '' }} interrupteur={{ actif: sec[ed.precieux.champ] !== false, onChange: (v) => ecrire('precieux', v === true), libelle: tr('acr.precieux'), attrs: { 'data-acr-precieux': '' } }}/> : null}
          {ed.contre && contre ? <Rangee attrs={{ 'data-acr-contre-r': '' }} titre={tr('acr.contre')} sousTitre={tr('acr.contre.sous')} lignes={2}
            interrupteur={{ actif: contre[ed.contre.champ] === true, onChange: (v) => ecrire('brut', { ...contre, [ed.contre.champ]: v === true }, ed.contre.section, contre), libelle: tr('acr.contre'), attrs: { 'data-acr-contre': '' } }}/> : null}
        </Groupe>
      ) : null}
      {ed.colissimo ? (
        <Groupe titre={tr('acr.colissimo')} nu attrs={{ 'data-acr-bloc': 'colissimo', 'data-acr-colissimo': String(sec[ed.colissimo.champ] || '') }}>
          <Segmente libelle={tr('acr.colissimo')} valeur={String(sec[ed.colissimo.champ] || 'relais')} onChange={(v) => ecrire('colissimo', v)}
            options={ed.colissimo.choix.map((v) => ({ cle: v, libelle: tr('acr.colissimo.' + v), attrs: { 'data-acr-colissimo-choix': v } }))}/>
        </Groupe>
      ) : null}
      {a.cle === 'offreAcceptee' ? <CeQuiPartira uid={uid} sec={sec} lireOffresAcceptees={lireOffresAcceptees}/> : null}
      {a.cle === 'bordereau' ? <SansBordereau uid={uid} load={load}/> : null}
      {refus ? <p className="n-auto-refus" role="status" data-acr-refus={refus}>{tr('ac.refus.' + (['confirmation', 'forme', 'bornes', 'lecture'].includes(refus) ? refus : 'autre'))}</p> : null}
    </div>
  );
}
