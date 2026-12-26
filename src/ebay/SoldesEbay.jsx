// ── src/ebay/SoldesEbay.jsx — « Soldes eBay » : le prix barré (Marketing API, markdown), sur SA sélection (9 déc.) ─────
// Il choisit le pourcentage, la durée et les annonces. JAMAIS sous le plancher : son prix mini, sinon ta règle générale ; ni
// l'un ni l'autre ⇒ la paire est EXCLUE et c'est dit (la règle : src/ebay/soldes.js `ligneSolde`, la même que
// src/reglesAuto.js ; la garde des prix src/gardePrix.js). Les prix viennent du SERVEUR, relus chez eBay (`soldesapercu`) ;
// à l'envoi (`poserremise`) le serveur relit tout encore et refuse si un prix a bougé (`vus`).
// La confirmation montre les chiffres ; l'arrêt est UN toucher (remonter un prix ne coûte rien : pas de confirmation).
// Props : appel(corps) ⇒ { code, j }, corpsCompte() ⇒ { compte… }, confirmer(opts) ⇒ bool.
import React from 'react';
import { Groupe, Rangee, Bouton, Segmente, Pourquoi, Vignette, Plaque, Champ } from '../natif/index.js';
import { tr, monnaie, date as dateTr } from '../i18n/index.js';
import { SOLDES_JOURS, pctSoldes, DUREE_WEEKEND, fenetreSoldes, toutesSoldables } from './soldes.js';
import './espace-ebay.css';

const eur = (c) => (Number.isInteger(c) ? monnaie(c / 100, 'EUR') : '—');
const RAISONS = new Set(['sans-plancher', 'sous-plancher', 'prix-pas-lu', 'planchers-pas-lus', 'devise']);
const raisonTexte = (l) => tr('ebaySoldes.raison.' + (RAISONS.has(l.raison) ? l.raison : 'autre'), { plancher: eur(l.plancherC) });

export default function SoldesEbay({ appel, corpsCompte = () => ({}), confirmer }) {
  const [enCours, setEnCours] = React.useState(undefined);   // undefined en cours · null pas su · [...]
  const [pctTxt, setPctTxt] = React.useState('10');
  const [jours, setJours] = React.useState('7');
  const [apercu, setApercu] = React.useState(null);          // null pas demandé · undefined en cours · false pas su · { pct, lignes }
  const [choisies, setChoisies] = React.useState({});
  const [msg, setMsg] = React.useState('');
  const relireEnCours = React.useCallback(async () => {
    const { j } = await appel({ action: 'remises', ...corpsCompte() });
    setEnCours(j && j.ok && Array.isArray(j.remises) ? j.remises.filter((p) => p.type === 'periode' && !/ENDED/i.test(p.etat)) : null);
  }, [appel, corpsCompte]);
  React.useEffect(() => { relireEnCours(); }, [relireEnCours]);
  const pct = pctSoldes(Number(String(pctTxt).replace(',', '.')));
  const voir = async () => {
    setMsg(''); setChoisies({});
    if (pct == null) { setApercu(null); return; }
    setApercu(undefined);
    const { j } = await appel({ action: 'soldesapercu', pct, ...corpsCompte() });
    setApercu(j && j.ok && Array.isArray(j.lignes) ? j : false);
  };
  const lignes = apercu && Array.isArray(apercu.lignes) ? apercu.lignes : [];
  const ok = lignes.filter((l) => l.ok), exclues = lignes.filter((l) => !l.ok);
  const ids = ok.filter((l) => choisies[l.itemId]).map((l) => l.itemId);
  // (23 déc., lot idees-dix) « Ce week-end » et « Tout cocher » : « −10 % ce week-end sur tout » en deux touchers.
  const fenetre = fenetreSoldes(jours);
  const dureeTexte = jours === DUREE_WEEKEND ? tr('ebaySoldes.weekend') : tr('ebaySoldes.jours', { n: Number(jours) });
  const tout = toutesSoldables(ok);
  const toutCoche = ok.length > 0 && tout.ids.every((id) => choisies[id]);
  const solder = async () => {
    setMsg('');
    const L = ok.filter((l) => choisies[l.itemId]);
    const desc = [...L.slice(0, 6).map((l) => (l.num ? tr('natif.plaque.prefixe') + l.num + ' · ' : '') + eur(l.prixC) + ' → ' + eur(l.apresC)),
      ...(L.length > 6 ? [tr('ebaySoldes.conf.plus', { n: L.length - 6 })] : []), tr('ebaySoldes.conf.pied')].join('\n');
    const oui = await confirmer({ title: tr('ebaySoldes.conf.titre', { pct: apercu.pct, jours: dureeTexte }), desc, ok: tr('ebaySoldes.conf.ok'), cancel: tr('ebayEurope.annuler') });
    if (!oui) return;
    const f = fenetreSoldes(jours);
    if (!f) return;
    const { j } = await appel({ action: 'poserremise', strict: true, type: 'periode', listingIds: ids, remise: apercu.pct, debut: new Date(f.debut).toISOString(), fin: new Date(f.fin).toISOString(),
      vus: Object.fromEntries(L.map((l) => [l.itemId, l.apresC])), confirme: true, ...corpsCompte() });
    if (j && j.ok) { setMsg(tr('ebaySoldes.posee', { date: dateTr(Date.parse(j.fin), { day: 'numeric', month: 'long' }) })); setApercu(null); setChoisies({}); relireEnCours(); }
    else setMsg(j && j.reason === 'plancher' ? tr('ebaySoldes.refus.plancher') : (j && j.error) || tr('ebaySoldes.refus.autre'));
  };
  const arreter = async (p) => {
    const { j } = await appel({ action: 'retirerremise', id: p.id, confirme: true, ...corpsCompte() });
    setMsg(j && j.ok ? tr('ebaySoldes.arretee') : tr('ebaySoldes.arretKo'));
    relireEnCours();
  };
  return (
    <section className="ebt-soldes" data-soldes={apercu === null ? 'reglage' : apercu === undefined ? 'charge' : apercu === false ? 'passu' : String(ok.length)}>
      {Array.isArray(enCours) && enCours.length ? (
        <Groupe titre={tr('ebaySoldes.encours')}>
          {enCours.map((p) => (
            <Rangee key={p.id} titre={p.nom || tr('ebaySoldes.titre')} sousTitre={p.fin ? tr('ebaySoldes.finLe', { date: dateTr(Date.parse(p.fin), { day: 'numeric', month: 'long' }) }) : '—'}
              attrs={{ 'data-soldes-encours': p.id }}
              fin={<Bouton variante="teinte" taille="compact" onClick={() => arreter(p)} attrs={{ 'data-soldes-arreter': p.id }}>{tr('ebaySoldes.arreter')}</Bouton>}/>
          ))}
        </Groupe>
      ) : null}
      <Groupe titre={tr('ebaySoldes.titre')} pied={<Pourquoi>{tr('ebaySoldes.pourquoi')}</Pourquoi>}>
        <div className="ebt-soldes-reglages">
          <Champ libelle={tr('ebaySoldes.remise')} valeur={pctTxt} inputMode="numeric" suffixe="%" onChange={(v) => { setPctTxt(v); setApercu(null); }} attrs={{ 'data-soldes-pct': '' }}/>
          <Segmente libelle={tr('ebaySoldes.duree')} valeur={jours} onChange={setJours}
            options={[{ cle: DUREE_WEEKEND, libelle: tr('ebaySoldes.weekend') }, ...SOLDES_JOURS.map((n) => ({ cle: String(n), libelle: tr('ebaySoldes.jours', { n }) }))]}/>
          <Bouton variante="teinte" onClick={voir} indisponible={pct == null} raison={pct == null ? tr('ebaySoldes.pctErr') : ''} attrs={{ 'data-soldes-voir': '' }}>{tr('ebaySoldes.voir')}</Bouton>
        </div>
        {apercu === undefined ? <Rangee titre={tr('ebaySoldes.lecture')}/> : null}
        {apercu === false ? <Rangee titre={tr('ebaySoldes.passu')} attrs={{ 'data-soldes-passu': '' }}/> : null}
        {apercu && !lignes.length ? <Rangee titre={tr('ebaySoldes.aucune')}/> : null}
        {ok.length > 1 ? (
          <Rangee titre={tr(toutCoche ? 'ebaySoldes.toutDecocher' : 'ebaySoldes.toutCocher', { n: tout.ids.length })} sousTitre={tout.laissees ? tr('ebaySoldes.toutLimite', { n: tout.laissees }) : ''}
            onClick={() => setChoisies(toutCoche ? {} : Object.fromEntries(tout.ids.map((id) => [id, true])))} attrs={{ 'data-soldes-tout': toutCoche ? '1' : '0' }}/>
        ) : null}
        {fenetre && jours === DUREE_WEEKEND ? <Rangee titre={tr('ebaySoldes.weekendDates', { debut: dateTr(fenetre.debut, { weekday: 'long', day: 'numeric', month: 'long' }), fin: dateTr(fenetre.fin, { weekday: 'long', day: 'numeric', month: 'long' }) })} attrs={{ 'data-soldes-weekend': '' }}/> : null}
        {ok.map((l) => (
          <Rangee key={l.itemId} titre={l.titre || l.itemId} plaque={l.num ? <Plaque numero={l.num}/> : null}
            sousTitre={tr('ebaySoldes.plancher', { plancher: eur(l.plancherC) }) + (l.aConfirmer ? ' · ' + tr('ebaySoldes.grosse') : '')}
            valeur={<span className="ebt-soldes-prix"><s>{eur(l.prixC)}</s> {eur(l.apresC)}</span>} vignette={l.photo ? <Vignette src={l.photo} taille={44}/> : null}
            selection={{ cochee: !!choisies[l.itemId], onChange: (v) => setChoisies((x) => ({ ...x, [l.itemId]: v })), libelle: l.titre || l.itemId }}
            attrs={{ 'data-soldes-ligne': l.itemId, 'data-soldes-apres': l.apresC, 'data-soldes-plancher': l.plancherC ?? '' }}/>
        ))}
      </Groupe>
      {exclues.length ? (
        <Groupe titre={tr('ebaySoldes.exclues', { n: exclues.length })}>
          {exclues.map((l) => (
            <Rangee key={l.itemId} titre={l.titre || l.itemId} plaque={l.num ? <Plaque numero={l.num}/> : null} sousTitre={raisonTexte(l)} sousLignes={2} valeur={eur(l.prixC)}
              attrs={{ 'data-soldes-exclue': l.itemId, 'data-soldes-raison': l.raison }}/>
          ))}
        </Groupe>
      ) : null}
      {ok.length ? (
        <Bouton variante="plein" large onClick={solder} indisponible={!ids.length} raison={!ids.length ? tr('ebaySoldes.cocher') : ''} attrs={{ 'data-soldes-poser': ids.length }}>
          {tr('ebaySoldes.poser', { n: ids.length })}
        </Bouton>
      ) : null}
      {msg ? <p className="ebt-pied" role="status" data-soldes-msg="">{msg}</p> : null}
    </section>
  );
}
