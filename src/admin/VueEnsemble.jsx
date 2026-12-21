// ── src/admin/VueEnsemble.jsx — « Vue d'ensemble » en tête de Pilotage (20 déc., propriétaire seul) ──────────────────────────
// Le langage de Ma journée (src/natif/v4.jsx) : UN grand chiffre (les utilisateurs), quatre cases, l'usage par fonction, les
// actions. Tout vient de src/admin/vueEnsemble.js (règle pure) sur les trois routes du propriétaire, qui refusent tout autre
// compte (403) avant toute lecture ; un refus ou une panne ⇒ « — » et la raison, jamais 0.
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { GrandChiffre, DuoCases, Lab, ListeChiffres } from '../natif/v4.jsx';
import { vueEnsemble } from './vueEnsemble.js';

const ROUTES = { pilotage: '/api/compte?mode=pilotage', usage: '/api/compte?mode=pilotage&quoi=usage', tableau: '/api/compte?mode=pilotage&quoi=tableau' };
const raisonTxt = (r) => tr('ve.raison.' + (['proprietaire', 'session', 'migration-062', 'stripe-absent', 'pas-agrege'].includes(r) ? r.replace(/-/g, '_') : 'base'));
const eur = (c) => nombre(Math.round(c / 100)) + '\u00a0€';

export default function VueEnsemble({ entetes, fetcher = (typeof fetch !== 'undefined' ? fetch.bind(globalThis) : null) }) {
  const [lu, setLu] = React.useState({});
  React.useEffect(() => {
    let mort = false;
    for (const [cle, url] of Object.entries(ROUTES)) {
      (async () => {
        let corps = null;
        try {
          const r = await fetcher(url, { headers: entetes ? entetes() : {}, cache: 'no-store' });
          let j = null; try { j = await r.json(); } catch (_) { j = null; }
          corps = r.ok && j && j.ok ? j : { ok: false, raison: (j && j.raison) || (r.status === 403 ? 'proprietaire' : r.status === 401 ? 'session' : 'base') };
        } catch (_) { corps = { ok: false, raison: 'base' }; }
        if (!mort) setLu((x) => ({ ...x, [cle]: corps }));
      })();
    }
    return () => { mort = true; };
  }, []);
  const v = vueEnsemble(lu);
  const t = v.tuiles;
  const sousRaison = (x, sous) => (x.valeur === null ? raisonTxt(x.raison) : sous);
  const refuse = [lu.pilotage, lu.usage, lu.tableau].some((r) => r && !r.ok && r.raison === 'proprietaire');
  if (refuse) return <p className="n-v4-ind-legende" data-ve-refuse="">{raisonTxt('proprietaire')}</p>;
  const cases = [
    { cle: 'actifs', valeur: t.actifs.valeur === undefined ? undefined : t.actifs.valeur == null ? null : nombre(t.actifs.valeur), libelle: tr('ve.actifs'), sous: sousRaison(t.actifs, t.actifs.sous != null ? tr('ve.actifs.sous', { n: nombre(t.actifs.sous) }) : ''), attrs: { 'data-ve-tuile': 'actifs', 'data-n': t.actifs.valeur ?? '' } },
    { cle: 'extensions', valeur: t.extensions.valeur === undefined ? undefined : t.extensions.valeur == null ? null : nombre(t.extensions.valeur), libelle: tr('ve.extensions'), sous: sousRaison(t.extensions, t.extensions.sous != null ? tr('ve.extensions.sous', { n: nombre(t.extensions.sous) }) : ''), attrs: { 'data-ve-tuile': 'extensions', 'data-n': t.extensions.valeur ?? '' } },
    { cle: 'favoris', valeur: t.favoris.valeur === undefined ? undefined : t.favoris.valeur == null ? null : nombre(t.favoris.valeur), libelle: tr('ve.favoris'), sous: sousRaison(t.favoris, t.favoris.sous != null ? tr('ve.favoris.sous', { n: nombre(t.favoris.sous) }) : ''), attrs: { 'data-ve-tuile': 'favoris', 'data-n': t.favoris.valeur ?? '' } },
    { cle: 'revenus', valeur: t.revenus.valeur === undefined ? undefined : t.revenus.valeur == null ? null : eur(t.revenus.valeur), libelle: tr('ve.revenus'), sous: sousRaison(t.revenus, [t.revenus.auMoins ? tr('ve.auMoins') : '', t.revenus.abonnes != null ? tr('ve.revenus.sous', { n: nombre(t.revenus.abonnes) }) : ''].filter(Boolean).join(' · ')), attrs: { 'data-ve-tuile': 'revenus', 'data-n': t.revenus.valeur ?? '', 'data-au-moins': t.revenus.auMoins ? '1' : '0' } },
  ];
  const ligne = (cle, x, lib) => ({ cle, libelle: lib, valeur: x.valeur === undefined ? '…' : x.valeur == null ? '—' : nombre(x.valeur), attrs: { 'data-ve-action': cle, 'data-raison': x.raison || '', title: x.valeur === null ? raisonTxt(x.raison) : undefined } });
  return (
    <div className="vrm-vue-ensemble" data-vue-ensemble="">
      <GrandChiffre libelle={tr('ve.utilisateurs')} valeur={t.utilisateurs.valeur === undefined ? undefined : t.utilisateurs.valeur == null ? null : nombre(t.utilisateurs.valeur)}
        sous={t.utilisateurs.valeur === null ? raisonTxt(t.utilisateurs.raison) : t.utilisateurs.sous != null ? tr('ve.utilisateurs.sous', { n: nombre(t.utilisateurs.sous) }) : ''}
        attrs={{ 'data-ve-tuile': 'utilisateurs', 'data-n': t.utilisateurs.valeur ?? '' }}/>
      <DuoCases cases={cases} attrs={{ 'data-ve-cases': '' }}/>
      <Lab>{tr('ve.fonctions')}</Lab>
      {v.fonctions === undefined ? <p className="n-v4-ind-legende">…</p>
        : v.fonctions === null ? <p className="n-v4-ind-legende" data-ve-fonctions-raison={v.fonctionsRaison}>{raisonTxt(v.fonctionsRaison)}</p>
        : <ListeChiffres attrs={{ 'data-ve-fonctions': v.fonctions.length }} lignes={v.fonctions.slice(0, 8).map((f) => ({ cle: f.cle, libelle: tr('pil.fn.' + f.cle), valeur: tr('ve.vendeurs', { n: nombre(f.vendeurs) }), attrs: { 'data-ve-fonction': f.cle, 'data-n': f.vendeurs } }))}/>}
      <Lab>{tr('ve.actions')}</Lab>
      <ListeChiffres attrs={{ 'data-ve-actions': '' }} lignes={[
        ligne('republier', v.actions.republier, tr('ve.republier')),
        ligne('publications', v.actions.publications, tr('ve.publications')),
        ligne('offres', v.actions.offres, tr('ve.offres')),
        { cle: 'captcha', libelle: tr('ve.captcha'), valeur: v.garde === undefined ? '…' : v.garde == null ? '—' : nombre(v.garde.captcha), attrs: { 'data-ve-action': 'captcha', 'data-raison': v.gardeRaison || '' } },
      ]}/>
      <p className="n-v4-ind-legende" data-ve-pied="">{tr('ve.pied')}</p>
    </div>
  );
}
