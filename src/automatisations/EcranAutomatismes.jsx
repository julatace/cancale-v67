// ── src/automatisations/EcranAutomatismes.jsx — « Automatismes », clairs et accompagnés (17 déc., automatismes-clairs-17dec) ──
// Julien (17 déc.) : « Les automatisations doivent être beaucoup plus claires, mieux, beaucoup plus accompagnées » ; « de beaux
// interrupteurs, un bel accompagnement, de bonnes explications, pas trop de texte, pouvoir tout contrôler soi-même, intuitif et
// clair, inspire-toi d'Apple ». Avant (12 déc.) : quatre lignes « Allumé / Éteint / — » et un bouton vers le panneau.
// Maintenant, comme Réglages d'iOS : des listes groupées — les QUATRE groupes du panneau de l'extension (mêmes noms, même ordre,
// `data-auto-type` = leur état, la règle `groupesAutomatismes`) plus « Vendu ailleurs » —, une rangée par automatisme : son nom,
// son effet en UN chiffre, SON interrupteur (le composant partagé : `Rangee interrupteur`, jamais un `role="switch"` écrit ici).
//   · ÉTEINDRE : tout de suite (aucun risque, aucune question) ;
//   · ALLUMER : la feuille guidée (./FeuilleGuide.jsx) — ce qu'il fait, ce qu'il ferait MAINTENANT (avec la règle du moteur),
//     ses gardes, « Allumer » (le `confirme` que la règle exige) ;
//   · toucher la rangée : la même feuille, pour voir et régler (comptes, % et jours de la baisse) ;
//   · « Ce qu'ils ont fait » : le journal (l'heure, l'automatisme, l'article), lu dans le journal du robot de l'extension.
// Rien ne change dans les moteurs : chaque écriture passe par `reglageAutoNormalise` (mêmes bornes, allumer exige `confirme`),
// rangée par `save` dans `main` et recopiée dans `vrm_reglages_auto` (la ligne que l'extension lit). Tout reste ÉTEINT par défaut.
// Chargé à la demande (App.jsx `aLaDemande`) : rien de ce fichier dans le premier chargement.
import React from 'react';
import { Page, Groupe, Rangee, Vide, Pourquoi } from '../natif/index.js';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { groupesAutomatismes, automatismesAllumes } from '../automatisationsEtat.js';
import { rjTexte, rjPhrase, rjHeure } from '../robotJournal.js';
import { BoutonExtension } from '../BoutonExtension.jsx';
import { AUTOMATISMES, GROUPES, PANNEAU, automatisme, etatAutomatisme, effetAutomatisme, ecrireBascule, journalAutomatismes } from './regle.js';
import FeuilleGuide from './FeuilleGuide.jsx';
import './automatismes.css';

const uidsDe = (comptes) => [...new Set((Array.isArray(comptes) ? comptes : []).map((c) => String(c && c.vinted_user_id != null ? c.vinted_user_id : '')).filter((u) => /^\d{1,20}$/.test(u)))];

const ICONES = { offres: 'offreAuto', refus: 'close', paliers: 'chart', relanceOffres: 'clock', baisse: 'chevronBas', masquer: 'eyeOff', retirerLbc: 'sleep',
  retirerVc: 'bell2', ebay: 'shop', favorisAuto: 'send', lotFavoris: 'heart', bordereau: 'printer', msgVente: 'chat', msgEvaluation: 'star', eval5: 'avisBulle' };
// Le titre de chaque groupe : les mots du panneau de l'extension pour ses quatre groupes, « Vendu ailleurs » pour le reste.
const TITRES = { favoris: 'auto.g.favoris', offres: 'auto.g.offres', prix: 'auto.g.baisse', apresvente: 'auto.g.apresvente', ailleurs: 'ac.g.ailleurs' };

export function EcranAutomatismes({ load, save = null, comptes = [], labels = {}, lireJournal = null, lireDressing = null, lireFavorisAuto = null, eteindreFavorisAuto = null, Icon = null }) {
  const [, relu] = React.useState(0);
  React.useEffect(() => { const f = () => relu((n) => n + 1); window.addEventListener('vrm:nuage-relu', f); window.addEventListener('vrm:save', f);
    return () => { window.removeEventListener('vrm:nuage-relu', f); window.removeEventListener('vrm:save', f); }; }, []);
  const [guide, setGuide] = React.useState(null);        // { cle, allumer } : la feuille ouverte
  const [refus, setRefus] = React.useState('');
  const [journal, setJournal] = React.useState(undefined);
  const [serveur, setServeur] = React.useState(null);    // { uid: true|false|null } — le mode automatique des favoris
  const uids = uidsDe(comptes);
  const cleUids = uids.join(',');
  React.useEffect(() => {
    let vif = true;
    if (typeof lireJournal !== 'function') { setJournal(null); return undefined; }
    Promise.resolve(lireJournal()).then((p) => { if (vif) setJournal(journalAutomatismes(p, Date.now())); }, () => { if (vif) setJournal(null); });
    return () => { vif = false; };
  }, [lireJournal]);
  const lireServeur = React.useCallback(() => {
    if (typeof lireFavorisAuto !== 'function' || !cleUids) return Promise.resolve();
    return Promise.all(cleUids.split(',').map((u) => Promise.resolve(lireFavorisAuto(u)).then((v) => [u, v === true ? true : v === false ? false : null], () => [u, null])))
      .then((l) => setServeur(Object.fromEntries(l)));
  }, [lireFavorisAuto, cleUids]);
  React.useEffect(() => { lireServeur(); }, [lireServeur]);
  const nomDe = (u) => { const c = (comptes || []).find((x) => String(x.vinted_user_id) === String(u)); return (labels && labels[u]) || (c && (c.login || c.username)) || '#' + u; };
  const etats = Object.fromEntries(AUTOMATISMES.map((a) => [a.cle, etatAutomatisme(a, { load, comptes, serveur })]));
  // Le compte « allumés » : la règle UNIQUE de Paramètres → Extension (les groupes du panneau ; pas su ⇒ jamais « 0 »).
  const n = automatismesAllumes(load, bleamDe);
  let groupesPanneau = null; try { groupesPanneau = groupesAutomatismes(load, bleamDe); } catch (_) { groupesPanneau = null; }
  const etatPanneau = (g) => { const x = Array.isArray(groupesPanneau) ? groupesPanneau.find((y) => y.cle === PANNEAU[g]) : null; return !x ? null : x.actif === true ? 'on' : x.actif === false ? 'off' : 'passu'; };
  const ecrire = (a, actif, opts = {}) => {
    if (typeof save !== 'function') { setRefus('lecture'); return false; }
    const r = ecrireBascule({ a, actif, uids: opts.uids || uids, regle: opts.regle || null, confirme: opts.confirme === true, load, save });
    setRefus(r && r !== 'rien' ? r : '');
    relu((k) => k + 1);
    return !r;
  };
  // Le mode automatique des favoris : l'éteindre arrête la file du serveur, compte par compte (le geste de « Tout arrêter »).
  const eteindreServeur = async (us) => {
    if (typeof eteindreFavorisAuto !== 'function') { setRefus('lecture'); return false; }
    const res = await Promise.all((us || uids).map((u) => Promise.resolve(eteindreFavorisAuto(u)).then((ok) => ok === true, () => false)));
    setRefus(res.every(Boolean) ? '' : 'autre');
    await lireServeur();
    return res.every(Boolean);
  };
  const basculer = (a, actif) => {
    if (actif) { setGuide({ cle: a.cle, allumer: true }); return; }   // allumer : toujours par la feuille (voir, puis confirmer)
    if (a.sorte === 'serveur') { eteindreServeur(); return; }
    ecrire(a, false);                                                  // éteindre : tout de suite
  };
  const effetTexte = (a, e) => {
    const ef = effetAutomatisme(a, { load });
    if (a.sorte === 'fixe') return tr('ac.e.fixe');
    if (a.sorte === 'lien') return tr('ac.e.lien');
    if (a.sorte === 'suit') return tr('ac.e.suit');
    if (a.sorte === 'serveur' && e.actif === null) return tr('ac.a.' + a.cle + '.court');   // l'état pas lu : « — » à droite, la raison dans la feuille
    if ((a.sorte === 'compte' || a.sorte === 'serveur') && e.sur > 1) return tr('ac.e.comptes', { on: nombre(e.on), sur: nombre(e.sur) });
    if (ef && ef.k === 'mini') return tr('ac.e.mini', { n: Number(ef.n) || 0, nb: nombre(ef.n) });
    if (ef && ef.k === 'plancher') return tr('ac.e.plancher', { n: Number(ef.n) || 0, nb: nombre(ef.n) });
    if (ef && ef.k === 'refus') return tr('ac.e.refus', { n: Number(ef.n) || 0, nb: nombre(ef.n) });
    return tr('ac.a.' + a.cle + '.court');
  };
  const loc = localeCourante(), now = Date.now();
  const ouvert = guide ? automatisme(guide.cle) : null;
  return (
    <Page titre={tr('auto.titre')} attrs={{ 'data-ecran-automatismes': '', 'data-auto-actives': n === null ? 'passu' : String(n) }}>
      <div className="n-auto-colonne">
        {n === 0 ? <Vide phrase={tr('ac.chapeau.zero')}/> : null}
        {GROUPES.map((g) => (
          <Groupe key={g} titre={tr(TITRES[g])} attrs={{ 'data-auto-groupe': g, ...(PANNEAU[g] ? { 'data-auto-type': PANNEAU[g], 'data-auto-etat': etatPanneau(g) || 'passu' } : {}) }}>
            {AUTOMATISMES.filter((a) => a.groupe === g).map((a) => {
              const e = etats[a.cle];
              const reglable = a.sorte === 'simple' || a.sorte === 'site' || ((a.sorte === 'compte' || a.sorte === 'serveur') && uids.length > 0 && (a.sorte !== 'serveur' || e.actif !== null));
              const ouvrir = a.sorte === 'lien' ? () => { try { window.dispatchEvent(new Event('vrm:ebay-automatismes')); } catch (_) {} } : () => setGuide({ cle: a.cle, allumer: false });
              return (
                <Rangee key={a.cle} titre={tr('ac.a.' + a.cle + '.t')} sousTitre={effetTexte(a, e)}
                  icone={Icon ? <Icon name={ICONES[a.cle] || 'automatique'} size={20}/> : null}
                  valeur={a.sorte === 'fixe' ? tr('ac.v.toujours') : a.sorte === 'serveur' && e.actif === null ? '—' : a.sorte === 'suit' ? (e.actif === true ? tr('auto.e.on') : e.actif === false ? tr('auto.e.off') : '—') : null}
                  fin={reglable ? null : 'chevron'}
                  interrupteur={reglable ? { actif: e.actif === true, onChange: (v) => basculer(a, v), libelle: tr('ac.a.' + a.cle + '.t'), attrs: { 'data-auto-switch': a.cle } } : null}
                  onClick={ouvrir}
                  attrs={{ 'data-auto-cle': a.cle, 'data-auto-etat-a': e.actif === true ? 'on' : e.actif === false ? 'off' : 'passu', 'data-auto-sorte': a.sorte }}/>
              );
            })}
          </Groupe>
        ))}
        {refus ? <p className="n-auto-refus" role="status" data-auto-refus={refus}>{tr('ac.refus.' + (['confirmation', 'forme', 'bornes', 'lecture'].includes(refus) ? refus : 'autre'))}</p> : null}
        <Groupe titre={tr('ac.journal')} attrs={{ 'data-auto-journal': journal === undefined ? 'lecture' : journal === null ? 'passu' : String(journal.length) }}>
          {journal === undefined ? <Rangee titre={'\u00a0'} sousTitre={'\u00a0'} attrs={{ 'aria-hidden': 'true' }}/> : null}
          {journal === null ? <Rangee titre={tr('ac.journal.passu')} sousTitre={tr('ac.journal.passuSous')} lignes={2}/> : null}
          {journal && !journal.length ? <Rangee titre={tr('ac.journal.vide')}/> : null}
          {journal && journal.map((l) => (
            <Rangee key={l.id} titre={rjTexte(rjPhrase(l.fait), tr, loc, now) || tr('ac.a.' + l.auto + '.t')} sousTitre={[rjHeure(l.at, loc, now), tr('ac.a.' + l.auto + '.t')].filter(Boolean).join(' · ')}
              icone={Icon ? <Icon name={ICONES[l.auto] || 'automatique'} size={18}/> : null} lignes={2}
              attrs={{ 'data-auto-fait': l.auto, 'data-auto-fait-issue': (l.fait.v && l.fait.v.i) || '' }}/>
          ))}
        </Groupe>
        <Pourquoi attrs={{ 'data-auto-pourquoi': '' }}>
          <p>{tr('ac.pq.1')}</p><p>{tr('ac.pq.2')}</p>
        </Pourquoi>
        <div className="n-auto-geste">
          <BoutonExtension action="automatisations" attrs={{ 'data-auto-regler': '' }}/>
        </div>
      </div>
      {ouvert ? <FeuilleGuide a={ouvert} allumer={!!guide.allumer} etat={etats[ouvert.cle]} load={load} uids={uids} nomDe={nomDe} lireDressing={lireDressing} Icon={Icon}
        onFermer={() => setGuide(null)}
        onConfirmer={(opts) => { const ok = ecrire(ouvert, true, { ...opts, confirme: true }); if (ok && !opts.rester) setGuide(null); return ok; }}
        onEteindre={(opts) => (ouvert.sorte === 'serveur' ? eteindreServeur(opts && opts.uids) : ecrire(ouvert, false, opts))}/> : null}
    </Page>
  );
}

export default EcranAutomatismes;
