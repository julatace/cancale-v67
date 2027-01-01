// ═══════════════════════════════════════════════════════════════════════════
// COMPTA · DAC7 COMPTE PAR COMPTE (5 nov.) — l'écran. La règle : src/dac7Comptes.js.
// ═══════════════════════════════════════════════════════════════════════════
// Une carte par compte et par plateforme : ventes N / 30, montant / 2 000 €,
// au-dessus ou non (par le MOT, en gras — ton informatif, aucun ambre), « au
// moins » et le manque NOMMÉ quand des ventes manquent, « — » quand la lecture a
// échoué. Le rapport de la plateforme quand VRM l'a reçu, sinon où le trouver.
// Ambre seulement pour un geste à faire : Vinted bloque un compte faute
// d'informations fiscales (`taxpayer_restricted`, lu dans le porte-monnaie).
// Les nombres sont portés en `data-*` pour le banc (§6.4).
import React from 'react';
import { DAC7, OU_TROUVER, PLATEFORMES } from './dac7Comptes.js';
import { montant } from './format.js';
import { tr, localeCourante } from './i18n/index.js';   // (12 déc., argent-ecrans) tous les textes par tr()
import { Pourquoi } from './natif/Actions.jsx';
import './design/dac7.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app

// (6 nov., finition) l'écriture unique des euros (montant) : « 665 € », jamais « 665,00 € ».
const eur = (c) => (c == null ? '—' : montant(c, { enCentimes: true }));
const eurRond = (c) => montant(c / 100, { centimes: 'jamais' });   // « 2 000 € », écrit par la règle unique des montants
const jour = (t) => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', year: 'numeric' }); };
const NOM_P = { Vinted: 'Vinted', Leboncoin: 'Leboncoin', eBay: 'eBay', Vestiaire: 'Vestiaire Collective' };

function Barre({ pct, attr }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="vrm-d7-barre" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p)} {...(attr || {})}>
      <div className="vrm-d7-barre-plein" style={{ width: `${p}%` }} />
    </div>
  );
}

const VERDICT = { atteint: 'd7.v.atteint', atteintSi: 'd7.v.atteintSi', sous: 'd7.v.sous' };

function Carte({ k, annee, blocage, onExport, enCours }) {
  const lu = k.etat === 'lu';
  const am = lu && k.partiel ? tr('d7.auMoins') : '';
  // (29 déc., revue argent-declarer — §5 « au moins 0,00 € ne se dit jamais ») Un compte partiel où RIEN n'est encore compté écrit « — »
  // (le manque est nommé dessous, `vrm-d7-manque`) ; « au moins » ne précède qu'un nombre déjà sûr.
  const ventesTxt = !lu ? '—' : k.partiel && !(k.n > 0) ? '—' : `${am}${k.n} / ${DAC7.ventes}`;
  const montantNul = lu && k.partiel && !(k.centimes > 0);
  const verdict = !lu ? (k.etat === 'encours' ? '…' : tr('d7.v.pasLues')) : tr(VERDICT[k.verdict] || 'd7.v.pasSur');
  const id = `${k.plateforme}|${k.cle}`;
  return (
    <li className="vrm-d7-carte" data-dac7-compte={id} data-plateforme={k.plateforme} data-etat={k.etat} data-n={lu ? k.n : ''} data-cts={lu ? k.centimes : ''}
      data-verdict={k.verdict || ''} data-a-dater={lu ? k.nAd : ''} data-cts-a-dater={lu ? k.ctsAd : ''} data-nc={lu ? k.nNc : ''} data-partiel={lu && k.partiel ? '1' : ''}>
      <div className="vrm-d7-carte-tete">
        <span className="vrm-d7-nom">{k.nom}</span>
        <span className={'vrm-d7-verdict' + (k.verdict === 'atteint' ? ' is-atteint' : '')} data-dac7-verdict-texte="">{verdict}</span>
      </div>
      <div className="vrm-d7-mesures">
        <div className="vrm-d7-mesure">
          <div className="vrm-d7-mesure-l"><span>{tr('d7.ventes')}</span><b data-dac7-ventes="">{ventesTxt}</b></div>
          {lu ? <Barre pct={(k.n / DAC7.ventes) * 100} attr={{ 'data-dac7-jauge-ventes': id }} /> : null}
        </div>
        <div className="vrm-d7-mesure">
          <div className="vrm-d7-mesure-l"><span>{tr('d7.montant')}</span><b data-dac7-montant="">{lu && !montantNul ? <>{am}{eur(k.centimes)}<small> / {eurRond(DAC7.centimes)}</small></> : '—'}</b></div>
          {lu ? <Barre pct={(k.centimes / DAC7.centimes) * 100} attr={{ 'data-dac7-jauge-montant': id }} /> : null}
        </div>
      </div>
      {lu && k.manque.length > 0 ? <div className="vrm-d7-manque" data-dac7-manque="">{tr('d7.manque', { liste: k.manque.join(' · ') })}</div> : null}
      {lu && k.verdict === 'sous' && k.reste ? <div className="vrm-d7-reste" data-dac7-reste-n={k.reste.n} data-dac7-reste-cts={k.reste.centimes}>{tr('d7.reste', { n: k.reste.n, m: eur(k.reste.centimes) })}</div> : null}
      {blocage && blocage.bloque ? (
        <div className="vrm-d7-bloque" data-dac7-bloque="1">
          <span>{blocage.at ? tr('d7.bloqueLe', { jour: jour(blocage.at) }) : tr('d7.bloque')}</span>
          <a className="vrm-d7-lien" href={OU_TROUVER.Vinted.lien} target="_blank" rel="noreferrer">{tr('d7.remplir')}</a>
        </div>
      ) : blocage && blocage.bloque === false ? (
        <div className="vrm-d7-note" data-dac7-bloque="0">{blocage.at ? tr('d7.aucunBlocageLe', { jour: jour(blocage.at) }) : tr('d7.aucunBlocage')}</div>
      ) : null}
      <div className="vrm-d7-gestes">
        <button type="button" className="vrm-d7-btn" data-dac7-pdf={id} aria-label={tr('d7.pdfAria', { nom: k.nom })} title={tr('d7.pdfAria', { nom: k.nom })} disabled={!lu || !!enCours} onClick={() => onExport(k, 'pdf')}>{enCours === id + 'pdf' ? '…' : tr('d7.pdf')}</button>
        <button type="button" className="vrm-d7-btn" data-dac7-csv={id} aria-label={tr('d7.tableurAria', { nom: k.nom })} title={tr('d7.tableurAria', { nom: k.nom })} disabled={!lu || !!enCours} onClick={() => onExport(k, 'csv')}>{enCours === id + 'csv' ? '…' : tr('d7.tableur')}</button>
      </div>
    </li>
  );
}

function Rapport({ plateforme, emails }) {
  const ou0 = OU_TROUVER[plateforme] || { lien: '', texte: '' };
  const ou = { lien: ou0.lien, texte: OU_TROUVER[plateforme] ? tr('d7.ou.' + plateforme) : '' };
  if (emails === undefined) return <div className="vrm-d7-rapport" data-dac7-rapport="encours">…</div>;
  const liste = Array.isArray(emails) ? emails : [];
  const rapport = liste.find((e) => e.nature === 'rapport');
  const fiscal = liste.filter((e) => e.nature === 'fiscal');
  return (
    <div className="vrm-d7-rapport" data-dac7-rapport={emails === null ? 'passu' : rapport ? 'recu' : 'aucun'} data-dac7-rapport-p={plateforme} data-dac7-fiscaux={fiscal.length}>
      {rapport ? (
        <div className="vrm-d7-rapport-l"><b>{rapport.at ? tr('d7.rapportRecuLe', { jour: jour(rapport.at) }) : tr('d7.rapportRecu')}</b><span className="vrm-d7-sujet">« {rapport.sujet} »{rapport.a ? tr('d7.surAdresse', { a: rapport.a }) : ''}</span></div>
      ) : (
        <div className="vrm-d7-rapport-l">
          <b>{emails === null ? tr('d7.emailsPasLus') : tr('d7.aucunRapport')}</b>
          <span className="vrm-d7-sujet">{ou.lien ? <a className="vrm-d7-lien" href={ou.lien} target="_blank" rel="noreferrer" data-dac7-ou={plateforme}>{ou.texte} ↗</a> : <span data-dac7-ou={plateforme}>{ou.texte}</span>}</span>
        </div>
      )}
      {fiscal.map((e) => (
        <div key={e.id || e.sujet} className="vrm-d7-rapport-l is-fiscal" data-dac7-fiscal="">
          <span>{e.at ? tr('d7.emailFiscalDu', { jour: jour(e.at) }) : tr('d7.emailFiscal')}</span><span className="vrm-d7-sujet">« {e.sujet} »</span>
        </div>
      ))}
    </div>
  );
}

export default function Dac7Comptes({ R, annee, annees = [], onAnnee, emails, blocages, onExport, enCours = '' }) {
  const tete = (
    <div className="vrm-d7-tete">
      {/* (12 déc., argent-ecrans) La règle légale n'est plus un paragraphe : le seuil en une ligne (≤ 8 mots), la règle entière
          et sa source (directive DAC7) sous « Pourquoi ? » (§7). */}
      <div className="vrm-d7-regle" data-dac7-regle="">
        <span className="vrm-d7-seuil" data-dac7-seuil="">{tr('d7.seuil', { n: DAC7.ventes, m: eurRond(DAC7.centimes) })}</span>
        <Pourquoi attrs={{ 'data-dac7-pourquoi': '' }}>{tr('d7.pourquoi', { n: DAC7.ventes, m: eurRond(DAC7.centimes) })}</Pourquoi>
      </div>
      {annees.length > 1 ? (
        <select className="vrm-d7-annee" aria-label={tr('d7.annee')} data-dac7-annee-choix="" value={String(annee)} onChange={(e) => onAnnee && onAnnee(Number(e.target.value))}>
          {annees.map((a) => <option key={a} value={String(a)}>{a}</option>)}
        </select>
      ) : null}
    </div>
  );
  if (!R || R.etat === 'encours') return <div className="vrm-d7" data-dac7-comptes={annee} data-dac7-etat="encours">{tete}<div className="vrm-d7-vide">…</div></div>;
  if (R.etat === 'passu') return <div className="vrm-d7" data-dac7-comptes={annee} data-dac7-etat="passu">{tete}<div className="vrm-d7-vide">{tr('d7.pasLues')}</div></div>;
  const groupes = PLATEFORMES.map((p) => ({ p, cartes: R.cartes.filter((k) => k.plateforme === p) })).filter((g) => g.cartes.length);
  return (
    <div className="vrm-d7" data-dac7-comptes={annee} data-dac7-etat="lu" data-dac7-n={R.cartes.length}>
      {tete}
      {!groupes.length ? <div className="vrm-d7-vide" data-dac7-aucun="">{tr('d7.aucunCompte')}</div> : null}
      {groupes.map((g) => (
        <section key={g.p} className="vrm-d7-plateforme" data-dac7-p={g.p}>
          <h3 className="vrm-d7-p-titre">{NOM_P[g.p] || g.p}<span className="vrm-d7-p-n">{tr('d7.comptes', { n: g.cartes.length })}</span></h3>
          <Rapport plateforme={g.p} emails={emails === undefined ? undefined : emails === null ? null : (emails[g.p] || [])} />
          <ul className="vrm-d7-liste">
            {g.cartes.map((k) => <Carte key={k.cle || '_'} k={k} annee={annee} blocage={g.p === 'Vinted' && blocages ? blocages[k.cle] : null} onExport={onExport} enCours={enCours} />)}
          </ul>
        </section>
      ))}
      {R.exclus.length > 0 ? (
        <div className="vrm-d7-note" data-dac7-exclus={R.exclus.map((c) => `${c.plateforme}|${c.cle}`).join(',')}>
          {tr('d7.exclus', { liste: R.exclus.map((c) => `${c.nom} (${c.plateforme})`).join(', ') })}
        </div>
      ) : null}
    </div>
  );
}
