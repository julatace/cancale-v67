// ── src/composants/PilotageUsage.jsx — « Pilotage » : comment VRM est utilisé (18 déc., propriétaire seul) ─────────────
// Julien (18 déc.) : « une vue globale de mon application … les heures de connexion, le temps moyen, … s'il utilise plus Vinted,
// les messages aux favoris, combien de ventes après un message … est-ce que plus de boutons sont utilisés ou pas », puis « pas un
// tableau de bord de base … inspire-toi de Ma journée ». Le langage de Ma journée, tel quel (src/natif/v4.jsx) : UN grand chiffre
// (les vendeurs actifs aujourd'hui, l'écart avec le même jour de la semaine passée), les bâtons des 30 derniers jours (à toucher),
// quatre cases, et le détail de chaque case dans une feuille. Aucune donnée n'est calculée ici : tout vient de la route
// `/api/compte?mode=pilotage&quoi=usage` (api/_lib/usage-pilotage.js), qui refuse tout autre compte que le propriétaire (403)
// AVANT toute lecture. Trois états (§5) : `undefined` en lecture (squelettes), `null` pas su (« — » et la raison), la valeur.
import React from 'react';
import { tr, nombre, date as dateLoc, localeCourante } from '../i18n/index.js';
import { GrandChiffre, DuoCases, Lab, ListeChiffres, useToucheGraphe } from '../natif/v4.jsx';
import { Feuille } from '../natif/Feuille.jsx';

const ROUTE = '/api/compte?mode=pilotage&quoi=usage';
const LUNDI = Date.UTC(2026, 0, 5, 12); // un lundi : les initiales des jours dans la langue de l'app
const lettreJour = (k) => { try { return new Date(LUNDI + k * 86400000).toLocaleDateString(localeCourante(), { weekday: 'narrow', timeZone: 'UTC' }).toLocaleUpperCase(localeCourante()); } catch (_) { return ''; } };
const jourCourt = (j) => dateLoc(j + 'T12:00:00Z', { day: 'numeric', month: 'short' });
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : null);
const txtRaison = (r) => tr(r === 'migration-062' ? 'pil.raison.migration' : r === 'proprietaire' ? 'pil.raison.proprio' : r === 'session' ? 'pil.raison.session' : 'pil.raison.base');
const nomEtape = (s) => tr('pil.etape.' + String(s).replace(/^[a-z]:/, '').replace(/-/g, '_'));
const nomBouton = (k) => { const [sorte, ...r] = String(k).split(':'); return tr('pil.sorte.' + sorte) + ' · ' + r.join(':'); };

// Les bâtons des 30 jours : la grammaire de Ma journée (n-v4-ind-*), une colonne par jour, aujourd'hui à l'encre ; toucher un
// bâton écrit son jour et sa valeur dans la ligne fixe du dessous (rien ne bouge).
function BatonsActifs({ courbe }) {
  const L = Array.isArray(courbe) ? courbe : [];
  const max = Math.max(1, ...L.map((x) => Number(x.n) || 0));
  const { i: ti, attrs } = useToucheGraphe(L.length, true);
  const dernier = L.length ? L[L.length - 1] : null;
  const vu = ti != null && L[ti] ? L[ti] : dernier;
  return (
    <div className="n-v4-ind-graphe n-v4-pil-graphe" data-pil-courbe={L.length}>
      <div className={'n-v4-ind-batons' + (ti != null ? ' is-touche' : '')} style={{ gridTemplateColumns: `repeat(${Math.max(1, L.length)}, minmax(0, 1fr))` }}
        role="img" aria-label={tr('pil.courbe.aria', { n: L.length })} {...attrs}>
        {L.map((x, k) => (
          <div key={x.jour} className={'n-v4-ind-col' + (k === L.length - 1 ? ' on' : '') + (k === ti ? ' touche' : '')} data-pil-jour={x.jour} data-n={x.n}>
            <span className="n-v4-ind-col-zone"><i style={{ height: Math.max(x.n > 0 ? 4 : 0, Math.round(((Number(x.n) || 0) / max) * 100)) + '%' }}><b style={{ height: '100%' }}/></i></span>
            <span className="n-v4-ind-col-l">{k % 7 === (L.length - 1) % 7 ? jourCourt(x.jour).split(' ')[0] : '\u00a0'}</span>
          </div>
        ))}
      </div>
      <p className="n-v4-ind-legende" data-pil-legende="">{vu ? tr('pil.courbe.leg', { jour: jourCourt(vu.jour), n: nombre(vu.n) }) : '\u00a0'}</p>
    </div>
  );
}

// La carte de chaleur jour × heure (30 jours) : une teinte (l'encre), cinq paliers, et la phrase qui dit l'heure la plus chargée.
function Chaleur({ grille }) {
  const G = Array.isArray(grille) ? grille : [];
  const max = Math.max(0, ...G.flat().map((v) => Number(v) || 0));
  let pic = null;
  G.forEach((r, d) => r.forEach((v, h) => { if (v > 0 && (!pic || v > pic.v)) pic = { d, h, v }; }));
  const palier = (v) => (max <= 0 || !v ? 0 : Math.min(4, Math.ceil((v / max) * 4)));
  return (
    <div className="n-v4-pil-chaleur-bloc">
      <div className="n-v4-pil-chaleur" role="img" aria-label={pic ? tr('pil.chaleur.pic', { jour: lettreJour(pic.d), h: pic.h }) : tr('pil.chaleur.vide')} data-pil-chaleur={max}>
        {G.map((r, d) => (
          <React.Fragment key={d}>
            <span className="n-v4-pil-chaleur-j">{lettreJour(d)}</span>
            {r.map((v, h) => <i key={h} data-p={palier(v)} title={lettreJour(d) + ' ' + tr('pil.heure', { h }) + ' · ' + tr('pil.min', { n: nombre(v) })}/>)}
          </React.Fragment>
        ))}
        <span/>{[0, 6, 12, 18].map((h) => <span key={h} className="n-v4-pil-chaleur-h" style={{ gridColumn: `${h + 2} / span 6` }}>{tr('pil.heure', { h })}</span>)}
      </div>
      <p className="n-v4-ind-legende">{pic ? tr('pil.chaleur.pic', { jour: lettreJour(pic.d), h: pic.h }) : tr('pil.chaleur.vide')}</p>
    </div>
  );
}

// Une rangée de barre horizontale (parcours, satisfaction) : libellé, barre à l'encre, nombre.
function Barre({ libelle, n, sur, attrs = null }) {
  const p = sur > 0 ? Math.round((n / sur) * 100) : 0;
  return (
    <div className="n-v4-pil-barre" {...(attrs || {})}>
      <span className="n-v4-pil-barre-l">{libelle}</span>
      <span className="n-v4-pil-barre-t" aria-hidden="true"><i style={{ width: p + '%' }}/></span>
      <b className="n-v4-pil-barre-v">{nombre(n)}</b>
    </div>
  );
}

export default function PilotageUsage({ entetes = () => ({}) }) {
  const [d, setD] = React.useState(undefined);
  const [feuille, setFeuille] = React.useState('');
  const lire = React.useCallback(async (frais = false) => {
    setD(undefined);
    try {
      const r = await fetch(ROUTE + (frais ? '&frais=1' : ''), { headers: entetes(), cache: 'no-store' });
      const j = await r.json().catch(() => null);
      setD(r.ok && j && j.ok ? j : { erreur: (j && j.raison) || 'base' });
    } catch (_) { setD({ erreur: 'base' }); }
  }, [entetes]);
  React.useEffect(() => { lire(false); }, [lire]);

  const lecture = d === undefined;
  if (d && d.erreur) {
    return (
      <div className="n-v4-pil" data-pilotage-usage="" data-pil-etat="erreur">
        <GrandChiffre libelle={tr('pil.heros')} valeur={null} sous={txtRaison(d.erreur)}/>
        <button type="button" className="n-v4-pil-relire" onClick={() => lire(true)} data-pil-relire="">{tr('pil.relire')}</button>
      </div>
    );
  }
  const u = lecture ? undefined : d.usage;          // null = pas su (raison dans d.raisons.usage)
  const fav = lecture ? undefined : d.favoris;
  const sat = lecture ? undefined : d.satisfaction;
  const raisons = (d && d.raisons) || {};
  const a = u && u.actifs;
  const ecart = a && a.semaineAvant != null ? (() => {
    const diff = a.aujourdhui - a.semaineAvant;
    return { texte: (diff > 0 ? '+' : diff < 0 ? '−' : '') + nombre(Math.abs(diff)), bon: diff > 0, suite: tr('pil.heros.vs') };
  })() : null;
  const sous = u === null ? txtRaison(raisons.usage) : a ? tr('pil.heros.sous', { j7: nombre(a.j7), j30: nombre(a.j30) }) : '';
  const utilisees = u ? u.fonctions.filter((f) => f.vendeurs > 0).length : u;
  const fonctionsTriees = u ? [...u.fonctions].sort((x, y) => y.vendeurs - x.vendeurs) : [];

  const cases = [
    { cle: 'temps', valeur: u === undefined ? undefined : u && u.temps.parSession != null ? tr('pil.min', { n: nombre(u.temps.parSession) }) : null,
      libelle: tr('pil.case.temps'), onClick: u ? () => setFeuille('temps') : null, attrs: { 'data-pil-case': 'temps' } },
    { cle: 'fonctions', valeur: utilisees === undefined ? undefined : utilisees == null ? null : nombre(utilisees) + '/' + nombre(u.fonctions.length),
      libelle: tr('pil.case.fonctions'), onClick: u ? () => setFeuille('fonctions') : null, attrs: { 'data-pil-case': 'fonctions' } },
    { cle: 'favoris', valeur: fav === undefined ? undefined : fav && fav.taux != null ? nombre(fav.taux) + ' %' : null,
      libelle: tr('pil.case.favoris'), onClick: fav ? () => setFeuille('favoris') : null, attrs: { 'data-pil-case': 'favoris' } },
    { cle: 'satisfaction', valeur: sat === undefined ? undefined : sat && sat.moyenne != null ? tr('pil.surCinq', { n: nombre(sat.moyenne) }) : null,
      libelle: tr('pil.case.satisfaction'), onClick: sat ? () => setFeuille('satisfaction') : null, attrs: { 'data-pil-case': 'satisfaction' } },
  ];

  const fin = (p) => { const e = p.etapes; return e.length && e[0].n > 0 ? pct(e[e.length - 1].n, e[0].n) : null; };
  const fermer = () => setFeuille('');

  return (
    <div className="n-v4-pil" data-pilotage-usage="" data-pil-etat={lecture ? 'lecture' : u ? 'lu' : 'passu'} aria-busy={lecture ? 'true' : undefined}>
      <GrandChiffre libelle={tr('pil.heros')} valeur={u === undefined ? undefined : a ? nombre(a.aujourdhui) : null} sous={sous} ecart={ecart}
        attrs={{ 'data-pil-heros': a ? String(a.aujourdhui) : '' }}/>
      {a ? <BatonsActifs courbe={a.courbe}/> : null}

      <DuoCases cases={cases} attrs={{ 'data-pil-cases': '' }}/>

      {u ? <>
        <Lab>{tr('pil.lab.parcours')}</Lab>
        <ListeChiffres attrs={{ 'data-pil-parcours': '' }} lignes={u.parcours.map((p) => {
          const v = fin(p);
          return { cle: p.cle, libelle: tr('pil.parcours.' + p.cle), valeur: v == null ? null : tr('pil.vontAuBout', { n: v }), onClick: () => setFeuille('parcours'), attrs: { 'data-pil-parcours-cle': p.cle } };
        })}/>

        <Lab>{tr('pil.lab.extension')}</Lab>
        <ListeChiffres attrs={{ 'data-pil-versions': '' }} lignes={[
          ...u.versions.slice(0, 4).map((v) => ({ cle: 'v' + v.version, libelle: v.version === 'aucune' ? tr('pil.sansExtension') : v.version, valeur: tr('pil.vendeurs', { n: v.vendeurs }) })),
          ...(u.versions.length ? [] : [{ cle: 'v-aucune', libelle: tr('pil.versions.vide'), valeur: null }]),
          { cle: 'erreurs', libelle: tr('pil.erreurs'), valeur: tr('pil.erreurs.v', { n: nombre(u.erreurs.total), v: nombre(u.erreurs.vendeurs) }), attrs: { 'data-pil-erreurs': String(u.erreurs.total) } },
        ]}/>
      </> : null}

      <p className="n-v4-pil-pied" data-pil-pied="">
        {d && !lecture ? (u && u.depuis ? tr('pil.pied', { date: dateLoc(u.depuis + 'T12:00:00Z', { day: 'numeric', month: 'long' }) }) : tr('pil.pied.rien')) : '\u00a0'}
      </p>
      <button type="button" className="n-v4-pil-relire" onClick={() => lire(true)} disabled={lecture} data-pil-relire="">{tr('pil.relire')}</button>

      {/* Les feuilles : le détail de chaque case. */}
      <Feuille ouverte={feuille === 'temps'} onFermer={fermer} titre={tr('pil.f.temps')} attrs={{ 'data-pil-feuille': 'temps' }}>
        {u ? <div className="n-v4-pil-feuille">
          <Lab>{tr('pil.chaleur.titre')}</Lab>
          <Chaleur grille={u.chaleur}/>
          <ListeChiffres lignes={[
            { cle: 'mj', libelle: tr('pil.temps.parJour'), valeur: u.temps.medianeParJour == null ? null : tr('pil.min', { n: nombre(u.temps.medianeParJour) }) },
            { cle: 'se', libelle: tr('pil.temps.sessions'), valeur: nombre(u.temps.sessions30) },
            { cle: 'mi', libelle: tr('pil.temps.minutes'), valeur: tr('pil.heures', { n: nombre(Math.round(u.temps.minutes30 / 6) / 10) }) },
          ]}/>
          <Lab>{tr('pil.appareils')}</Lab>
          <ListeChiffres lignes={u.appareils.length ? u.appareils.map((x) => ({ cle: x.cle, libelle: tr('pil.app.' + x.cle), valeur: tr('pil.vendeurs', { n: x.vendeurs }) })) : [{ cle: 'v', libelle: tr('pil.vide'), valeur: null }]}/>
          <Lab>{tr('pil.langues')}</Lab>
          <ListeChiffres lignes={u.langues.length ? u.langues.map((x) => ({ cle: x.cle, libelle: x.cle.toUpperCase(), valeur: tr('pil.vendeurs', { n: x.vendeurs }) })) : [{ cle: 'v', libelle: tr('pil.vide'), valeur: null }]}/>
        </div> : null}
      </Feuille>

      <Feuille ouverte={feuille === 'fonctions'} onFermer={fermer} titre={tr('pil.f.fonctions')} detente="pleine" attrs={{ 'data-pil-feuille': 'fonctions' }}>
        {u ? <div className="n-v4-pil-feuille">
          <Lab>{tr('pil.sites')}</Lab>
          <div className="n-v4-pil-barres">{u.sites.map((s) => <Barre key={s.site} libelle={tr('pil.site.' + s.site)} n={s.vendeurs} sur={a.j30} attrs={{ 'data-pil-site': s.site }}/>)}</div>
          <Lab>{tr('pil.fonctions.titre')}</Lab>
          <div className="n-v4-pil-barres">{fonctionsTriees.map((f) => <Barre key={f.cle} libelle={tr('pil.fn.' + f.cle)} n={f.vendeurs} sur={a.j30} attrs={{ 'data-pil-fonction': f.cle }}/>)}</div>
          <Lab>{tr('pil.boutons.plus')}</Lab>
          <ListeChiffres lignes={u.boutons.plusTouches.length ? u.boutons.plusTouches.map((b) => ({ cle: b.cle, libelle: nomBouton(b.cle), valeur: nombre(b.n) })) : [{ cle: 'v', libelle: tr('pil.vide'), valeur: null }]}/>
          <Lab attrs={{ 'data-pil-jamais': String(u.boutons.jamais.length) }}>{tr('pil.boutons.jamais', { n: nombre(u.boutons.jamais.length), sur: nombre(u.boutons.total) })}</Lab>
          <p className="n-v4-pil-jamais">{u.boutons.jamais.slice(0, 40).map(nomBouton).join(' · ')}{u.boutons.jamais.length > 40 ? ' …' : ''}</p>
        </div> : null}
      </Feuille>

      <Feuille ouverte={feuille === 'favoris'} onFermer={fermer} titre={tr('pil.f.favoris')} attrs={{ 'data-pil-feuille': 'favoris' }}>
        {fav ? <div className="n-v4-pil-feuille">
          <GrandChiffre libelle={tr('pil.fav.taux')} valeur={fav.taux == null ? null : nombre(fav.taux)} unite={fav.taux == null ? '' : '%'} sous={tr('pil.fav.sur', { n: nombre(fav.juges) })}/>
          <ListeChiffres lignes={[
            { cle: 'an', libelle: tr('pil.fav.annonces'), valeur: nombre(fav.annonces) },
            { cle: 'me', libelle: tr('pil.fav.messages'), valeur: nombre(fav.messages) },
            { cle: 've', libelle: tr('pil.fav.vendues'), valeur: nombre(fav.vendues) },
            { cle: 'de', libelle: tr('pil.fav.delai'), valeur: fav.delaiMedianJours == null ? null : tr('pil.jours', { n: nombre(fav.delaiMedianJours) }) },
            { cle: 'at', libelle: tr('pil.fav.attente'), valeur: nombre(fav.enAttente) },
            { cle: 'av', libelle: tr('pil.fav.aVerifier'), valeur: fav.aVerifier == null ? null : nombre(fav.aVerifier) },
          ]}/>
          <p className="n-v4-pil-note">{tr('pil.fav.regle', { n: fav.fenetreJours })}</p>
        </div> : null}
      </Feuille>

      <Feuille ouverte={feuille === 'satisfaction'} onFermer={fermer} titre={tr('pil.f.satisfaction')} attrs={{ 'data-pil-feuille': 'satisfaction' }}>
        {sat ? <div className="n-v4-pil-feuille">
          <GrandChiffre libelle={tr('pil.sat.moyenne')} valeur={sat.moyenne == null ? null : nombre(sat.moyenne)} unite={sat.moyenne == null ? '' : '/5'} sous={tr('pil.sat.sur', { n: nombre(sat.n) })}/>
          <div className="n-v4-pil-barres">{[5, 4, 3, 2, 1].map((k) => <Barre key={k} libelle={tr('pil.sat.note', { n: k })} n={sat.repartition[k - 1] || 0} sur={sat.n}/>)}</div>
          {sat.commentaires.length ? <><Lab>{tr('pil.sat.mots')}</Lab>
            <div className="n-v4-pil-mots">{sat.commentaires.map((c) => <p key={`${c.t || 0}|${c.note}|${c.mot}`}><b>{tr('pil.surCinq', { n: nombre(c.note) })}</b> {c.mot}</p>)}</div></> : null}
        </div> : null}
      </Feuille>

      <Feuille ouverte={feuille === 'parcours'} onFermer={fermer} titre={tr('pil.f.parcours')} attrs={{ 'data-pil-feuille': 'parcours' }}>
        {u ? <div className="n-v4-pil-feuille">
          {u.parcours.map((p) => (
            <React.Fragment key={p.cle}>
              <Lab>{tr('pil.parcours.' + p.cle)}</Lab>
              <div className="n-v4-pil-barres">{p.etapes.map((e) => <Barre key={e.cle} libelle={nomEtape(e.cle)} n={e.n} sur={p.etapes[0].n}/>)}</div>
            </React.Fragment>
          ))}
          <p className="n-v4-pil-note">{tr('pil.parcours.regle')}</p>
        </div> : null}
      </Feuille>
    </div>
  );
}
