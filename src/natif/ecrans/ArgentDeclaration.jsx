// ════════════════════════════════════════════════════════════════════════════
//  ARGENT · « CE QUE JE DÉCLARE » (3 déc., lot argent-clair)
//  Julien : « Dans l'argent … c'est pas du tout clair. On doit vraiment avoir une vraie évolution par mois avec l'argent
//  qu'on a reçu et l'argent qu'on a généré […] il faut que ça soit l'argent que j'ai reçu, pas l'argent que j'ai vendu ».
//  En tête : LE chiffre du mois choisi (par défaut le dernier mois fini), sa couverture honnête (« au moins », les ventes
//  sans date de versement NOMMÉES et touchables), « Copier » et « J'ai déclaré ». Puis douze mois en barres « Reçu » et
//  « Vendu » (deux séries, une légende, une info au toucher) ; puis le détail du mois.
//  AUCUN calcul ici : tout arrive de src/ecrans/Compta.jsx (`ArgentDeclarationBloc`), par src/argentDeclaration.js.
//  Trois états : `encours` (squelette) · `passu` (« — » + la raison) · lu.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante } from '../../i18n/index.js';
import { Bouton, Pourquoi, Feuille, TIRET } from '../index.js';
import './argent.css';

const cents = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));
const nomCourt = (ym) => { const [y, m] = String(ym).split('-').map(Number); return new Date(y, m - 1, 15).toLocaleDateString(localeCourante(), { month: 'narrow' }); };
const nomLong = (ym, avecAn = true) => { const [y, m] = String(ym).split('-').map(Number); const t = new Date(y, m - 1, 15).toLocaleDateString(localeCourante(), avecAn ? { month: 'long', year: 'numeric' } : { month: 'long' }); return t.charAt(0).toLocaleUpperCase() + t.slice(1); };
const jour = (t) => (t == null ? '' : new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }));

// Le graphique : douze groupes de deux barres (Reçu, Vendu), une seule échelle, la base à zéro.
function DouzeMois({ serie, choisi, onChoisir, montant, uid, titreId }) {
  const [survol, setSurvol] = React.useState(null);
  // Une colonne par mois : la règle commune « un bouton nommé fait 44 px de large » (en !important ailleurs) ne doit pas
  // pousser douze colonnes hors du graphique à 390 px ; la cible reste haute de 44 px au moins (la piste entière).
  const colonne = (i) => (el) => { if (!el) return; const w = `${100 / serie.length}%`; el.style.setProperty('min-width', '0', 'important'); el.style.setProperty('width', w, 'important'); el.style.setProperty('left', `${(i * 100) / serie.length}%`, 'important'); };
  const W = 336, H = 168, BAS = 148, HAUT = 14, G = W / serie.length, LB = Math.min(10, (G - 6) / 2);
  const vals = serie.flatMap((m) => [m.recu && m.recu.valeur, m.vendu && m.vendu.valeur]).filter((v) => v != null && v > 0);
  const max = vals.length ? Math.max(...vals) : 0;
  const pas = (() => { if (!max) return 0; const p = Math.pow(10, Math.floor(Math.log10(max))); const c = [1, 2, 2.5, 5, 10].find((k) => k * p * 2 >= max) || 10; return c * p; })();
  const haut = pas * 2 || 1;
  const y = (v) => BAS - Math.round(((v || 0) / haut) * (BAS - HAUT));
  const vu = survol || choisi;
  const M = serie.find((m) => m.ym === vu) || null;
  const lu = (x) => (x == null ? null : x.valeur);
  const txt = (x) => (x === undefined ? '…' : x == null || x.valeur == null ? TIRET : (x.partiel ? tr('journee.moins') + ' ' : '') + montant(x.valeur));
  return (
    <div className="n-ard-graphe" data-ard-graphe="" data-ard-mois={String(serie.length)}
      data-ard-recus={serie.map((m) => cents(lu(m.recu))).join(',')} data-ard-vendus={serie.map((m) => cents(lu(m.vendu))).join(',')}>
      <div className="n-ard-legende" aria-hidden="true">
        <span className="n-ard-leg"><i className="n-ard-pastille" data-ard-serie="recu"/>{tr('ard.recu')}</span>
        <span className="n-ard-leg"><i className="n-ard-pastille" data-ard-serie="vendu"/>{tr('ard.vendu')}</span>
      </div>
      {/* L'info du mois vu (survolé, sinon choisi) : une ligne fixe au-dessus du graphique, rien ne saute. */}
      <p className="n-ard-info" aria-live="polite" data-ard-info={M ? M.ym : ''}>
        {M ? <><b>{nomLong(M.ym)}</b><span><i className="n-ard-pastille" data-ard-serie="recu" aria-hidden="true"/>{txt(M.recu)}</span><span><i className="n-ard-pastille" data-ard-serie="vendu" aria-hidden="true"/>{txt(M.vendu)}</span></> : null}
      </p>
      <svg className="n-ard-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={tr('ard.graphe')} preserveAspectRatio="none">
        <defs>
          <pattern id={`${uid}-hachure`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="4" height="4" className="n-ard-hach-fond"/><rect width="1.6" height="4" className="n-ard-hach-trait"/>
          </pattern>
        </defs>
        {pas ? [1, 2].map((k) => <line key={k} x1="0" x2={W} y1={y(k * pas)} y2={y(k * pas)} className="n-ard-grille"/>) : null}
        <line x1="0" x2={W} y1={BAS} y2={BAS} className="n-ard-base"/>
        {serie.map((m, i) => {
          const x0 = i * G + (G - (2 * LB + 2)) / 2;
          const barre = (x, s, cle, dx) => {
            if (!x || x.valeur == null) return <rect key={cle} x={x0 + dx} y={BAS - 1.5} width={LB} height="1.5" rx="0.75" className="n-ard-barre-vide"/>;
            const yy = y(x.valeur), h = Math.max(2, BAS - yy);
            return <rect key={cle} x={x0 + dx} y={BAS - h} width={LB} height={h} rx="2" data-ard-serie={s} data-ard-partiel={x.partiel ? '1' : undefined}
              style={x.partiel && s === 'recu' ? { fill: `url(#${uid}-hachure)` } : undefined}/>;
          };
          return (
            <g key={m.ym} data-ard-groupe={m.ym} data-choisi={m.ym === choisi ? '1' : undefined}>
              {m.ym === choisi ? <rect x={i * G + 1} y={HAUT - 8} width={G - 2} height={BAS - HAUT + 8} rx="6" className="n-ard-choix"/> : null}
              {barre(m.recu, 'recu', 'r', 0)}
              {barre(m.vendu, 'vendu', 'v', LB + 2)}
            </g>
          );
        })}
      </svg>
      {/* Les cibles au doigt : une colonne par mois, 44 px de haut au moins, posée sur le graphique. Douze colonnes ne tiennent
          pas à 44 px de large sur 390 px : elles sont un RACCOURCI au doigt, hors de l'arbre d'accessibilité (aria-hidden,
          hors tabulation). Le mois se choisit aussi par « ‹ › » (44 px, clavier) et le tableau ci-dessous donne les valeurs. */}
      <div className="n-ard-cibles" aria-hidden="true">
        {serie.map((m, i) => (
          <button key={m.ym} type="button" tabIndex={-1} className="n-ard-cible" ref={colonne(i)} style={{ position: 'absolute', top: 0, bottom: 0, left: `${(i * 100) / serie.length}%`, width: `${100 / serie.length}%`, minWidth: 0, padding: '0 0 4px' }} data-ard-mois-bouton={m.ym} aria-pressed={m.ym === choisi}
            aria-label={`${nomLong(m.ym)} · ${tr('ard.recu')} ${txt(m.recu)} · ${tr('ard.vendu')} ${txt(m.vendu)}`}
            onMouseEnter={() => setSurvol(m.ym)} onMouseLeave={() => setSurvol(null)} onFocus={() => setSurvol(m.ym)} onBlur={() => setSurvol(null)}
            onClick={() => onChoisir(m.ym)}>
            <span className="n-ard-cible-nom" data-choisi={m.ym === choisi ? '1' : undefined}>{nomCourt(m.ym)}</span>
          </button>
        ))}
      </div>
      {/* La vue tableau (lecteur d'écran) : les mêmes valeurs. */}
      <table className="n-lu-seul" data-ard-tableau="">
        <caption>{tr('ard.tableau')}</caption>
        <thead><tr><th scope="col">{tr('ard.mois')}</th><th scope="col">{tr('ard.recu')}</th><th scope="col">{tr('ard.vendu')}</th></tr></thead>
        <tbody>{serie.map((m) => <tr key={m.ym}><th scope="row">{nomLong(m.ym)}</th><td>{txt(m.recu)}</td><td>{txt(m.vendu)}</td></tr>)}</tbody>
      </table>
    </div>
  );
}

export default function ArgentDeclaration({ micro = false, chiffre, serie, choisi, choix, onChoisir, montant, onCopier = null, onDeclarer = null,
  sansDate = null, versements = null, cotisations = null, taux = null, onOuvrirVentes = null, limite = null, retard = null, avecDetail = true }) {
  const uid = 'n-ard' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [feuille, setFeuille] = React.useState(false);
  const [tout, setTout] = React.useState(false);
  const i = choix.indexOf(choisi);
  const C = chiffre || { etat: 'encours' };
  const M = serie ? serie.find((m) => m.ym === choisi) : null;
  const moisNom = nomLong(choisi, false);
  const valeur = C.etat === 'lu' ? C.valeur : null;
  const enLecture = C.etat === 'encours';
  // La ligne sous le chiffre : UNE phrase, la plus utile (le manque nommé d'abord).
  const ligne = (() => {
    if (enLecture) return null;
    if (C.deja) return { cle: 'declare', texte: C.noteDeclare && C.noteDeclare.at ? tr('ard.declareLe', { date: jour(Date.parse(C.noteDeclare.at) || C.noteDeclare.at) }) : tr('ard.declare') };
    if (C.etat === 'passu') return { cle: 'passu', texte: tr(C.raison === 'avantFin' ? 'ard.passu.avantFin' : 'ard.passu.absente'), onClick: onOuvrirVentes };
    if (C.nADater > 0) return { cle: 'sansdate', texte: tr('ard.sansDate', { n: C.nADater }), onClick: () => setFeuille(true) };
    if (!C.fini) return { cle: 'encours', texte: tr('ard.enCours') };
    if (C.partiel && C.nNonComptees > 0) return { cle: 'noncomptees', texte: tr('ard.nonComptees', { n: C.nNonComptees }), onClick: onOuvrirVentes };
    if (C.partiel && C.avantFin) return { cle: 'avantfin', texte: tr('ard.passu.avantFin'), onClick: onOuvrirVentes };
    if (C.partiel) return { cle: 'partiel', texte: tr('ard.partiel') };
    return { cle: 'complet', texte: tr('ard.complet') };
  })();
  const peutCopier = !!(onCopier && valeur != null && !C.partiel && C.fini);
  const peutDeclarer = !!(micro && onDeclarer && C.fini && C.deja === false && C.etat === 'lu');
  const lignesV = versements && versements.etat === 'lu' ? versements.lignes : [];
  const MONTRES = 6;
  return (
    <section className="n-ard" data-ard="" data-ard-choisi={choisi} aria-label={micro ? tr('ard.lib') : tr('ard.libRecu')}>
      {/* 1. LE CHIFFRE DU MOIS */}
      <div className="n-ard-tete" data-ard-etat={C.etat} data-ard-valeur={cents(valeur)} data-ard-partiel={C.partiel && valeur != null ? '1' : undefined}
        data-ard-sans-date={C.nADater > 0 ? String(C.nADater) : undefined} data-ard-declare={C.deja ? '1' : undefined}>
        <div className="n-ard-mois">
          <button type="button" className="n-ard-fleche" aria-label={tr('ard.moisPrec')} data-ard-prec="" disabled={i <= 0} onClick={() => i > 0 && onChoisir(choix[i - 1])}><span aria-hidden="true">‹</span></button>
          <span className="n-ard-mois-nom" data-ard-mois-nom="">{nomLong(choisi)}</span>
          <button type="button" className="n-ard-fleche" aria-label={tr('ard.moisSuiv')} data-ard-suiv="" disabled={i < 0 || i >= choix.length - 1} onClick={() => i < choix.length - 1 && onChoisir(choix[i + 1])}><span aria-hidden="true">›</span></button>
        </div>
        <p className="n-ard-lib" data-ard-limite={limite && peutDeclarer ? String(limite) : undefined}>{limite && peutDeclarer ? tr('ard.libAvant', { date: jour(limite) }) : micro ? tr('ard.lib') : tr('ard.libRecu')}</p>
        <p className="n-ard-chiffre" data-ard-chiffre="" data-n-vide={valeur == null ? '1' : undefined} aria-busy={enLecture ? 'true' : undefined}>
          {enLecture ? <span className="n-ard-squelette" aria-hidden="true"/> : valeur == null ? TIRET : <>
            {C.partiel ? <span className="n-ard-moins">{tr('journee.moins')}</span> : null}
            <span className="n-ard-n">{montant(valeur)}</span></>}
        </p>
        {ligne ? (ligne.onClick
          ? <button type="button" className="n-ard-ligne n-ard-ligne-touche" data-ard-ligne={ligne.cle} onClick={ligne.onClick}><span>{ligne.texte}</span><span className="n-ard-chev" aria-hidden="true">›</span></button>
          : <p className="n-ard-ligne" data-ard-ligne={ligne.cle}>{ligne.texte}</p>) : null}
        {peutCopier || peutDeclarer ? (
          <div className="n-ard-gestes">
            {peutCopier ? <Bouton variante="texte" onClick={onCopier} attrs={{ 'data-ard-copier': cents(valeur) }}>{tr('ard.copier')}</Bouton> : null}
            {peutDeclarer ? <Bouton variante="plein" onClick={() => onDeclarer(choisi)} attrs={{ 'data-ard-jai-declare': choisi }}>{tr('ard.jaiDeclare')}</Bouton> : null}
          </div>
        ) : null}
        {retard && retard !== choisi ? (
          <button type="button" className="n-ard-ligne n-ard-ligne-touche n-ard-retard" data-ard-retard={retard} onClick={() => onChoisir(retard)}>
            <span>{tr('ard.retard', { mois: nomLong(retard, false) })}</span><span className="n-ard-chev" aria-hidden="true">›</span></button>
        ) : null}
        <Pourquoi libelle={tr('ard.pourquoi')} attrs={{ 'data-ard-pourquoi': '' }}>
          <p>{tr('ard.pq1')}</p>
          <p>{tr('ard.pq2')}</p>
          <p>{tr('ard.pq3')}</p>
          {micro && cotisations != null && taux != null ? <p data-ard-cotisations={cents(cotisations)}>{tr('ard.pqCotis', { montant: (C.partiel ? tr('journee.moins') + ' ' : '') + montant(cotisations), taux: String(taux).replace('.', ',') })}</p> : null}
        </Pourquoi>
      </div>

      {/* 2. DOUZE MOIS : REÇU ET VENDU */}
      <section className="n-ard-bloc" aria-labelledby={`${uid}-graphe`}>
        <h2 className="n-ard-titre" id={`${uid}-graphe`}>{tr('ard.graphe')}</h2>
        <div className="n-ard-carte">
          {serie ? <DouzeMois serie={serie} choisi={choisi} onChoisir={onChoisir} montant={montant} uid={uid} titreId={`${uid}-graphe`}/> : <div className="n-ard-graphe-attente" aria-busy="true"/>}
        </div>
      </section>

      {/* 3. LE DÉTAIL DU MOIS (pas dans « Déclarer » : la liste de la clôture suit) */}
      {avecDetail ? <section className="n-ard-bloc" aria-labelledby={`${uid}-detail`} data-ard-detail={choisi}>
        <h2 className="n-ard-titre" id={`${uid}-detail`}>{tr('ard.detail', { mois: moisNom })}</h2>
        <div className="n-ard-carte">
          <div className="n-ard-rangee" data-ard-rangee="recu"><span>{tr('ard.recu')}</span><b>{M && M.recu ? (M.recu.valeur == null ? TIRET : (M.recu.partiel ? tr('journee.moins') + ' ' : '') + montant(M.recu.valeur)) : TIRET}</b></div>
          <div className="n-ard-rangee" data-ard-rangee="vendu"><span>{tr('ard.vendu')}{M && M.vendu && M.vendu.n != null ? <small>{tr('ard.nVentes', { n: M.vendu.n })}</small> : null}</span><b>{M && M.vendu ? (M.vendu.valeur == null ? TIRET : (M.vendu.partiel ? tr('journee.moins') + ' ' : '') + montant(M.vendu.valeur)) : TIRET}</b></div>
          {C.nADater > 0 ? <button type="button" className="n-ard-rangee n-ard-rangee-touche" data-ard-rangee="sansdate" onClick={() => setFeuille(true)}><span>{tr('ard.sansDateCourt')}</span><b>{String(C.nADater)}<span className="n-ard-chev" aria-hidden="true">›</span></b></button> : null}
          <h3 className="n-ard-sous">{tr('ard.versements')}</h3>
          {versements && versements.etat === 'encours' ? <div className="n-ard-rangee" aria-busy="true"><span className="n-ard-squelette" aria-hidden="true"/></div> : null}
          {versements && versements.etat === 'passu' ? <p className="n-ard-vide">{TIRET} {tr('ard.passu.absente')}</p> : null}
          {versements && versements.etat === 'lu' && !lignesV.length ? <p className="n-ard-vide" data-ard-aucun="">{tr('ard.aucunVersement')}</p> : null}
          <ul className="n-ard-liste" data-ard-versements={String(lignesV.length)}>
            {(tout ? lignesV : lignesV.slice(0, MONTRES)).map((l) => (
              <li key={l.id} className="n-ard-vers" data-ard-vers={l.id}>
                <span className="n-ard-vers-texte"><span className="n-ard-vers-titre">{l.titre || l.plateforme}</span><small>{[l.date, l.plateforme, l.num ? tr('ard.num', { n: l.num }) : ''].filter(Boolean).join(' · ')}</small></span>
                <b>{l.montant == null ? TIRET : montant(l.montant)}</b>
              </li>
            ))}
          </ul>
          {!tout && lignesV.length > MONTRES ? <button type="button" className="n-ard-plus" data-ard-voir-tout="" onClick={() => setTout(true)}>{tr('ard.voirTout', { n: lignesV.length })}</button> : null}
        </div>
      </section> : null}

      {feuille ? (
        <Feuille ouverte onFermer={() => setFeuille(false)} titre={tr('ard.feuilleSansDate')} attrs={{ 'data-ard-feuille': '' }}>
          <p className="n-ard-feuille-phrase">{tr('ard.feuillePhrase', { mois: moisNom })}</p>
          <Pourquoi libelle={tr('ard.pourquoi')}><p>{tr('ard.feuillePourquoi')}</p></Pourquoi>
          {sansDate && sansDate.etat === 'lu' ? (
            <ul className="n-ard-liste" data-ard-sans-date-liste={String(sansDate.lignes.length)}>
              {sansDate.lignes.map((l) => (
                <li key={l.id} className="n-ard-vers" data-ard-sd={l.id}>
                  <span className="n-ard-vers-texte"><span className="n-ard-vers-titre">{l.titre || l.plateforme}</span><small>{[l.tsVente ? tr('ard.vendueLe', { date: jour(l.tsVente) }) : '', l.plateforme, l.compte].filter(Boolean).join(' · ')}</small></span>
                  <b>{l.montant == null ? TIRET : montant(l.montant)}</b>
                </li>
              ))}
            </ul>
          ) : <p className="n-ard-vide">{sansDate && sansDate.etat === 'passu' ? TIRET : '…'}</p>}
        </Feuille>
      ) : null}
    </section>
  );
}
