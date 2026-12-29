// ═══════════════════════════════════════════════════════════════════════════
// « BROUILLON PRÊT · À VALIDER » (15 déc., republier-modes — ext. 5.657 `repubmodes`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « l'application demande si on veut mettre en brouillon et après on valide à la main ». Après « En ligne → brouillon »
// (src/agir/ChoixRepublier.jsx), l'extension a écrit le coffre de l'annonce (`coffre_{uid}_{id}.versBrouillon`) : brouillon
// rangé sur Vinted (`draftId`), l'ancienne PAS retirée (`supprime` faux), en attente de SA validation (`attente`). Ce groupe les
// montre (par IDENTITÉ : le compte et l'identifiant de l'ancienne annonce, le N° porté par le coffre, jamais un titre) ; chaque
// rangée a SON « Valider » : SA confirmation (une suppression), puis la commande `republier` mode « valider » (src/agir/porte.js,
// porte `republierBrouillon`) — l'extension relit l'ancienne, la retire, PUIS met le brouillon en ligne. Jamais l'inverse.
// Lecture ratée ⇒ rien n'est montré (pas su ≠ rien) ; rien qui attend ⇒ le groupe ne s'affiche pas.
// Audit : scripts/audit-republier-modes.cjs · banc : scripts/bancs/republier-modes.cjs.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Vignette, Plaque, Bouton } from '../natif/index.js';
import { republierDansApp, useJugerCibles, dire } from './porte.js';
import { texteRaison, issueTexte, IssueOuSuivi } from './Agir.jsx';
import { suiviTermine } from './suivi.js';

export const SELECT_A_VALIDER = 'id,uid:data->>uid,photo:data->photos->>0,titre:data->versBrouillon->>titre,prix:data->versBrouillon->>prix,num:data->versBrouillon->>num,etat:data->versBrouillon->>etat,supprime:data->versBrouillon->>supprime,publier:data->versBrouillon->>publier,draftId:data->versBrouillon->>draftId,nouvelId:data->versBrouillon->>nouvelId,majAt:data->versBrouillon->>majAt,envoi:data->versBrouillon->>envoi';
// La règle (la même que `etatRepub` de l'extension, état « a-valider ») : brouillon prêt, l'ancienne pas retirée, pas encore en ligne.
export function brouillonAValider(x) {
  const m = /^coffre_(\d{1,20})_(\d{4,15})$/.exec(String((x && x.id) || ''));
  if (!m) return null;
  if (String(x.etat || '') !== 'fait' || String(x.supprime) === 'true' || String(x.publier) === 'true') return null;
  // (16 déc.) Un geste PARTI dont la réponse n'est pas lue (`envoi` : brouillon, suppression, mise en ligne) n'attend plus SA
  // validation : l'extension dit « Reprendre » (`etatRepub`, `enVol`) — l'app ne propose jamais « Valider » à côté.
  if (/^(brouillon|suppression|mise-en-ligne)$/.test(String(x.envoi || ''))) return null;
  if (!/^\d{4,15}$/.test(String(x.draftId || '')) || /^\d{4,15}$/.test(String(x.nouvelId || ''))) return null;
  const prix = Number(x.prix);
  return { cle: m[0], compte: m[1], id: m[2], draftId: String(x.draftId), num: String(x.num || '').slice(0, 12), titre: String(x.titre || '').trim(), prix: prix > 0 ? prix : null, photo: String(x.photo || ''), at: Date.parse(x.majAt || '') || 0 };
}

export function useBrouillonsAValider(lireTout) {
  const [liste, setListe] = React.useState(undefined);   // undefined lecture · null pas su · [] lu
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    if (typeof lireTout !== 'function') { setListe(null); return undefined; }
    let vivant = true;
    lireTout(`id=like.coffre_*&data->versBrouillon->>attente=eq.true&select=${SELECT_A_VALIDER}`, { strict: true })
      .then((r) => { if (vivant) setListe(Array.isArray(r) ? r.map(brouillonAValider).filter(Boolean).sort((a, b) => b.at - a.at) : null); }, () => { if (vivant) setListe(null); });
    return () => { vivant = false; };
  }, [lireTout, tick]);
  React.useEffect(() => {
    // (29 déc., revue) Une pause de republication ne change aucun brouillon : elle ne relit rien ; les étapes passent par un minuteur
    // de 2 s (une rafale = une lecture du coffre, jamais une par étape).
    let t0 = 0; const bientot = () => { clearTimeout(t0); t0 = setTimeout(() => setTick((t) => t + 1), 2000); };
    const f = (e) => { const d = e && e.detail; if (!d || d.type !== 'maj') return; if (d.quoi === 'brouillons') bientot(); else if (d.quoi === 'repub' && !d.pause) bientot(); };
    const g = () => setTick((t) => t + 1);
    window.addEventListener('vrm:ext', f); window.addEventListener('vrm:brouillons-a-valider', g);
    return () => { clearTimeout(t0); window.removeEventListener('vrm:ext', f); window.removeEventListener('vrm:brouillons-a-valider', g); };
  }, []);
  return { liste, relire: () => setTick((t) => t + 1) };
}

// (28 déc., v18) La commande déposée est SUIVIE : refusée, périmée ou pas sûre ⇒ sa raison, et le bouton revient (avant, « Validé »
// restait pour toujours). « fait » ⇒ la liste est relue.
const SuiviAValider = ({ issue, onVue }) => <div style={{ padding: '0 16px 10px' }} data-a-valider-suivi=""><IssueOuSuivi issue={issue} onVue={onVue}/></div>;
function LigneAValider({ b, euros, onValider, envoye }) {
  const j = useJugerCibles([{ site: 'vinted', compte: b.compte }], 'republierBrouillon');
  const ok = j.ok && !envoye;
  return (
    <Rangee titre={b.titre || tr('aValider.sansTitre')} lignes={2} vignette={<Vignette src={b.photo} alt="" taille={44}/>} plaque={b.num ? <Plaque numero={b.num}/> : null}
      // (15 déc.) l'état sur SA ligne (la note) : à 390, à côté du N° et du prix, « Brouillon prêt · à valider » était coupé.
      sousTitre={b.prix != null && euros ? euros(b.prix) : ''}
      note={envoye ? tr('aValider.envoye') : !j.ok ? texteRaison(j.verdict) : tr('aValider.etat')}
      fin={<Bouton variante="teinte" ajuste indisponible={!ok} raison={!j.ok ? texteRaison(j.verdict) : ''} onClick={ok ? () => onValider(b) : null}
        attrs={{ 'data-a-valider-bouton': b.cle, ...(ok ? {} : { 'data-agir': 'lecture' }) }}>{tr('aValider.valider')}</Bouton>}
      attrs={{ 'data-a-valider': b.cle, 'data-a-valider-etat': envoye ? 'envoye' : 'pret' }}/>
  );
}

// `lireTout`, `askConfirm`, `euros` : les outils de l'app, passés par l'écran (aucun import d'App.jsx ici).
export function BrouillonsAValider({ lireTout, askConfirm, euros = null }) {
  const { liste, relire } = useBrouillonsAValider(lireTout);
  const [issues, setIssues] = React.useState({});   // { cle: { issue, rendu } } — l'issue du dépôt, puis le bouton rendu sur un non
  if (!Array.isArray(liste) || !liste.length) return null;
  const valider = async (b) => {
    const confirmer = () => (typeof askConfirm === 'function'
      ? askConfirm({ title: tr('aValider.confirmer.titre', { num: b.num || '—' }), desc: tr('aValider.confirmer.desc'), ok: tr('aValider.confirmer.oui') })
      : Promise.resolve(false));
    const r = await republierDansApp([{ compte: b.compte, id: b.id, num: b.num }], confirmer, 'valider');
    const a = (r.parArticle || [])[0];
    if (r.ok) { setIssues((x) => ({ ...x, [b.cle]: { issue: { ok: true, id: a && a.cmd }, rendu: false } })); dire(tr('agir.envoi.ici')); setTimeout(relire, 60000); return; }
    if (r.annule) return;
    // Porte fermée ⇒ sa phrase ; porte ouverte mais dépôt refusé (base, déjà en file, hors de l'offre) ⇒ l'issue de CET article.
    const t = (r.verdict ? texteRaison(r.verdict) : '') || issueTexte({ ok: false, raison: (a && a.raison) || 'base' });
    if (t) dire(t);
  };
  const surVue = (b) => (v) => { if (!suiviTermine(v)) return; if (v.etat === 'fait') relire(); setIssues((x) => (x[b.cle] && !x[b.cle].rendu && v.etat !== 'fait' ? { ...x, [b.cle]: { ...x[b.cle], rendu: true } } : x)); };
  return (
    <Groupe titre={tr('aValider.titre', { n: liste.length })} attrs={{ 'data-brouillons-a-valider': String(liste.length) }}>
      {liste.map((b) => { const i = issues[b.cle]; return <React.Fragment key={b.cle}><LigneAValider b={b} euros={euros} onValider={valider} envoye={!!i && !i.rendu}/>{i && i.issue.id ? <SuiviAValider issue={i.issue} onVue={surVue(b)}/> : null}</React.Fragment>; })}
    </Groupe>
  );
}
export default BrouillonsAValider;
