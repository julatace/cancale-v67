// ── « CE QUE L'IA A FAIT » (27 déc., Julien : « On doit voir tout ce que l'IA fait ») ─────────────────────────────────
// Un écran de l'app (`?tab=ia`) : chaque action, la plus récente d'abord — quoi, pour quel article, ce qu'elle a écrit, et la
// suite PROUVÉE (envoyé, mis dans la fiche). Un toucher déplie ce qu'elle a LU et chaque champ écrit. Règles : ./journalIa.js.
import { comptesVisibles } from '../automatisations/regle.js';
import '../natif/lisible-reglages.css';   // (1er janv.) 15 px et de l'encre : plus de petit gris
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Page } from '../natif/index.js';
import { Interrupteur } from '../natif/Interrupteur.jsx';
import { lireTout, askConfirm, enTeteSession, sbAuth, withOwner, SUPABASE_URL, AUTH } from '../App.jsx';
import { etatEnLigneMemo } from '../publier/moteurIA.js';
import { etatModele, chromePermisIci } from '../iaNavigateur.js';
import { prefixeLike } from '../motifLike.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { langueCourante } from '../i18n/index.js';
import { iaOuverte } from '../abonnement/porteIa.js';
import { resteIa, rangerDecisionsIa, raisonIa } from './iaClair.js';
import './iaClair.css';
import { actionsIa, champsIa, comptesIa, etatIa, joursIa, quandIa, texteIa, FILTRES_IA, activiteReponses, ACTIVITE_JOURS, regrouperLotsIa, morceauxMessageIa } from './journalIa.js';
import { deposerJournalIa } from '../iaEnLigne.js';
import { relireSiVisible } from '../rythmeLectures.js';
import { stableParContenu } from '../memoPartage.js';
import './journalIa.css';

// (29 déc., revue automatisations n° 39) « 1 restante » / « 2 restantes » choisi par les règles de SA langue (Intl.PluralRules) :
// 0 est singulier en français, pluriel en espagnol et en italien (« quedan 0 de 50 »). Les deux clés restent (l'extension les recopie).
const unReste = (n) => { try { return new Intl.PluralRules(localeCourante()).select(Number(n) || 0) === 'one'; } catch (_) { return Number(n) === 1; } };
const minuit = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const quand = (t) => { try { const h = new Date(t).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); return String(localeCourante()).startsWith('fr') ? h.replace(':', '\u00a0h\u00a0') : h; } catch (_) { return ''; } };
const majuscule = (t) => t.charAt(0).toLocaleUpperCase(localeCourante()) + t.slice(1);
const jourDit = (t) => { const n = Math.round((minuit() - t) / 864e5); return n <= 0 ? tr('iaJ.aujourdhui') : n === 1 ? tr('iaJ.hier') : new Date(t).toLocaleDateString(localeCourante(), { weekday: 'long', day: 'numeric', month: 'long' }); };

async function lireJournal() {
  try { const l = await lireTout('id=eq.vrm_ia_journal&select=l:data->l,depuis:data->>depuis', { strict: true }); return Array.isArray(l) ? { l: (l[0] && l[0].l) || [], depuis: (l[0] && l[0].depuis) || '' } : null; } catch (_) { return null; }
}

// La conversation (ou l'annonce) d'une action, sur Vinted : par SON identifiant, jamais un titre.
const lienDe = (a) => { const c = /^conv:(\d{1,20}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.exec(String(a || '')), n = /^annonce:(\d{1,20})$/.exec(String(a || '')); return c ? { t: tr('iaC.v.conv'), u: 'https://www.vinted.fr/inbox/' + c[1] } : n ? { t: tr('iaC.v.article'), u: 'https://www.vinted.fr/items/' + n[1] } : null; };
const Ouvrir = ({ a, court }) => { const l = lienDe(a); return l ? <a className="ij-b" href={l.u} target="_blank" rel="noreferrer" data-ia18-ouvrir="">{court ? tr('iaC.ouvrir') : l.t}</a> : null; };
const nombre = (n) => (n == null ? '—' : Number(n).toLocaleString(localeCourante()));

// EN UN COUP D'ŒIL : envoyé aujourd'hui, va partir, t'attend, reste ce mois-ci ; puis chaque ligne, ouvrable. Tout est lu (null ⇒ « — »).
function CoupOeil({ envoyes, decisions, uids, nomDe }) {
  const [q, setQ] = React.useState(undefined);
  React.useEffect(() => { let vif = true; Promise.all([chromePermisIci() ? etatModele({ langue: langueCourante() }).catch(() => 'absente') : 'absente', etatEnLigneMemo().catch(() => null)]).then(([chrome, etat]) => { if (vif) setQ({ gratuit: chrome === 'disponible' && iaOuverte(), reste: resteIa(etat) }); }); return () => { vif = false; }; }, []);
  const R = decisions ? rangerDecisionsIa(decisions, Date.now(), ACTIVITE_JOURS) : null;
  return (
    <div className="iav" data-ia18="coup-oeil">
      <div className="iav-n">
        <div><small>{tr('favav.envoyes')}</small><b data-ij-n="envoyes">{nombre(envoyes)}</b></div>
        <div><small>{tr('iaC.v.prevus')}</small><b data-ia18-n="prevus">{nombre(R && R.prevues.length)}</b></div>
        <div><small>{tr('iaC.v.atoi')}</small><b data-ia18-n="atoi">{nombre(R && R.atoi.length)}</b></div>
        <div><small>{tr('iaC.v.reste')}</small>{q && q.gratuit ? <b data-mot="" data-ia18-reste="gratuite">{tr('iaC.v.sanslimite')}</b> : q && q.reste && q.reste.length ? q.reste.map((x) => <b key={x.quoi} data-ia18-reste={x.quoi} data-ia18-reste-n={x.reste} data-ia18-reste-t={x.t}>{tr(unReste(x.reste) ? 'iaC.v.q.resteSur1' : 'iaC.v.q.resteSur', { n: nombre(x.reste), t: nombre(x.t) })} <em>{tr('iaC.v.q.' + x.quoi)}</em></b>) : <b data-ia18-reste="">—</b>}</div>
      </div>
    </div>
  );
}
// ACTIVITÉ (28 déc., Julien : « clair et visuel ») : chaque réponse aux acheteurs — l'acheteur, la photo de l'article, ce que VRM a fait
// (envoyée · va partir · pas envoyée, et pourquoi), quand. Trois groupes ; rien ne bouge. Règle : activiteReponses (./journalIa.js).
const MOT_ETAT_A = { envoyee: 'iaC.act.envoyee', pasenvoyee: 'iaC.act.pasenvoyee', essai: 'iaC.act.essai' };
function LigneActivite({ x, nomCompte }) {
  const etat = x.etat === 'avenir' ? (x.quand > Date.now() ? tr(x.attente ? 'iaC.act.reprend' : 'iaC.act.part', { h: quand(x.quand) }) : tr('iaC.act.vite')) : tr(MOT_ETAT_A[x.etat]);
  const j0 = new Date(x.quand).setHours(0, 0, 0, 0), jour = x.etat === 'avenir' ? '' : (j0 >= minuit() ? '' : jourDit(j0) + ' · ') + quand(x.quand);
  const nom = x.pseudo || tr('iaC.act.acheteur');
  return (
    <li className="iaa-l" data-iaa={x.etat} data-iaa-raison={x.raison || undefined}>
      <span className="iaa-ph" aria-hidden="true">{x.photo ? <img src={x.photo} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"/> : <i>{nom.charAt(0).toLocaleUpperCase(localeCourante())}</i>}</span>
      <span className="iaa-c"><b>{nom}</b>{x.titre || nomCompte(x) ? <small>{[x.titre, nomCompte(x)].filter(Boolean).join(' · ')}</small> : null}
        {x.raison ? <small className="iaa-pq">{tr('iaC.r.' + x.raison)} {tr('iaC.r.' + x.raison + '.f')}</small> : null}</span>
      <span className="iaa-e"><span className="iaa-q"><em data-iaa-etat={x.etat}>{etat}</em>{jour ? <time>{jour}</time> : null}</span><Ouvrir a={'conv:' + x.conv} court/></span>
    </li>
  );
}
function ActiviteReponses({ decisions, uids, nomDe }) {
  const [plus, setPlus] = React.useState({});
  if (decisions === undefined) return null;
  const G = decisions ? activiteReponses(decisions, Date.now()) : null;
  const nomCompte = (x) => (uids.length > 1 ? nomDe(x.uid) : '');
  const vide = G && !G.avenir.length && !G.envoyee.length && !G.pasenvoyee.length;
  return (
    <section className="iaa" data-ia18="activite" aria-label={tr('iaC.act.titre')}>
      <h3 className="ij-titre">{tr('iaC.act.titre')}</h3>
      {!G ? <p className="ij-v" role="status">{tr('iaJ.passu')}</p> : vide ? <p className="ij-v" data-iaa-vide="">{tr('iaC.act.vide', { n: ACTIVITE_JOURS })}</p> : null}
      {G ? ['avenir', 'pasenvoyee', 'envoyee'].filter((k) => G[k].length).map((k) => { const n = plus[k] || 6; return (
        <div className="iaa-g" key={k} data-iaa-groupe={k}><h4>{tr('iaC.act.g.' + k)}</h4>
          <ul>{G[k].slice(0, n).map((x) => <LigneActivite key={x.cle} x={x} nomCompte={nomCompte}/>)}</ul>
          {G[k].length > n ? <button type="button" className="ij-b" onClick={() => setPlus((p) => ({ ...p, [k]: n + 12 }))}>{tr('iaC.act.plus')}</button> : null}
        </div>); }) : null}
    </section>
  );
}
// CE QUI EST ALLUMÉ, compte par compte (SES réglages dans VRM) ; « Régler » mène aux Automatismes.
function ParCompte({ uids, nomDe, load, lireFavorisAuto, onRegler }) {
  const [fav, setFav] = React.useState({});
  const cle = uids.join(',');
  React.useEffect(() => { let vif = true; if (typeof lireFavorisAuto === 'function') uids.slice(0, 12).forEach((u) => { lireFavorisAuto(u).then((v) => { if (vif) setFav((o) => ({ ...o, [u]: v })); }, () => {}); }); return () => { vif = false; }; }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  // LA ligne des réglages (une clé qui y est gagne sur `main`, comme partout) ; pas lue ⇒ « — », jamais « Éteinte ».
  const [ligne, setLigne] = React.useState(undefined);
  React.useEffect(() => { let vif = true; lireTout('id=eq.vrm_reglages_auto&select=b:data->cles->vinted_bleam,o:data->cles->vinted_offres_auto', { strict: true }).then((l) => { if (vif) setLigne(Array.isArray(l) ? l[0] || {} : null); }, () => { if (vif) setLigne(null); }); return () => { vif = false; }; }, []);
  let bleam, offres = null; if (ligne) { try { bleam = ligne.b != null ? ligne.b : load('vinted_bleam', null); offres = (ligne.o != null ? ligne.o : load('vinted_offres_auto', false)) === true; } catch (_) { bleam = undefined; } }
  if (!uids.length) return null;
  const etat = (k, v) => <i key={k} data-on={v === true ? 'true' : 'false'}>{tr('iaC.v.q.' + k)} · {v == null ? '—' : tr(v ? 'iaC.v.on' : 'iaC.v.off')}</i>;
  return (
    <div className="iav" data-ia18="comptes"><section className="iav-c"><header><h3>{tr('iaC.v.comptes_app')}</h3>{onRegler ? <button type="button" className="ij-b" onClick={onRegler} data-ia18-regler="">{tr('iaC.v.regler')}</button> : null}</header>
      <ul>{uids.map((u) => { const b = bleam === undefined ? null : bleamDe(bleam, u); return <li key={u} data-ia18-compte=""><span><b>{nomDe(u)}</b></span><span className="iav-o">{etat('fav', fav[u] === undefined ? null : fav[u])}{etat('rep', b ? !!(b.repondreAcheteurs && b.repondreAcheteurs.actif === true) : null)}{etat('off', b ? offres && !!(b.offresIA && b.offresIA.actif === true && b.offresIA.essai !== true) : null)}</span></li>; })}</ul></section></div>
  );
}
// (29 déc., revue sécurité — RGPD art. 21) SON choix pour la lecture de secours des e-mails par l'IA en ligne : sa ligne
//    `vrm_ia_emails` ({ allumee }), lue par le SERVEUR avant tout appel (api/_lib/email-ia-secours.js) ; absente = éteinte.
//    « Pas su » ⇒ « — » et aucun bouton (jamais un « éteinte » inventé).
const ID_CHOIX_EMAILS = 'vrm_ia_emails';
function LectureEmails() {
  const [v, setV] = React.useState(undefined), [rate, setRate] = React.useState(false), [envoi, setEnvoi] = React.useState(false);
  React.useEffect(() => { let vif = true; lireTout(`id=eq.${ID_CHOIX_EMAILS}&select=a:data->>allumee`, { strict: true }).then((l) => { if (vif) setV(Array.isArray(l) ? !!(l[0] && l[0].a === 'true') : null); }, () => { if (vif) setV(null); }); return () => { vif = false; }; }, []);
  const basculer = async () => {
    if (typeof v !== 'boolean' || !AUTH.user) return;
    setEnvoi(true); setRate(false);
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, { method: 'POST', headers: { ...sbAuth(), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([withOwner({ id: ID_CHOIX_EMAILS, data: { allumee: !v, at: new Date().toISOString() } })]) });
      if (r.ok) setV(!v); else setRate(true);
    } catch (_) { setRate(true); }
    setEnvoi(false);
  };
  return (
    <div className="iav" data-ia-emails={v === undefined ? 'lecture' : v === null ? 'passu' : v ? 'oui' : 'non'}><section className="iav-c"><header><h3>{tr('iaJ.emails.titre')}</h3>{typeof v === 'boolean' ? <Interrupteur element="bouton" actif={v} indisponible={envoi} onChange={basculer} libelle={tr('iaJ.emails.titre')} attrs={{ 'data-ia-emails-basculer': '' }}/> : <span>—</span>}</header>
      <p className="ij-v">{tr(v === null ? 'iaJ.emails.passu' : 'iaJ.emails.pourquoi')}</p>
      {rate ? <p className="ij-v" role="status" data-ia-emails-rate="">{tr('iaJ.emails.rate')}</p> : null}
    </section></div>
  );
}
// (29 déc., revue messages) Tout ce que l'extension garde (RAC_MAX = 200 décisions par compte, background.js) : la fenêtre de 7 jours
//    d'Activité et les comptes du coup d'œil ne jugent plus sur les 40 dernières seulement.
const RAC_MAX = 200;
async function lireDecisions(uids) {
  try { const l = await lireTout(`id=like.${prefixeLike('vrm_ra_')}&select=id,j:data->j`, { strict: true }); if (!Array.isArray(l)) return null; const s = new Set(uids.map(String));
    return l.flatMap((r) => { const u = String(r.id || '').slice(7); return s.has(u) && Array.isArray(r.j) ? r.j.slice(-RAC_MAX).map((x) => ({ ...x, uid: u })) : []; }); } catch (_) { return null; }
}

// 28 déc. (prepares, Julien : « Bonjour {pseudo} ») : un message PAS encore parti se lit comme il partirait — {pseudo} = la personne lue
//    (sinon retiré, comme l'envoi neutre), {article} = son titre ; un message parti montre le texte PARTI (`x.p`), tel quel.
export function texteLisibleIa(x, t) {
  if (!t || (x && x.p)) return t || '';
  return String(t).replace(/["«“]\s*\{article\}\s*["»”]/g, x && x.t ? '« ' + x.t + ' »' : tr('iaJ.cetArticle')).replace(/\s*\{prix_offre\}/g, (x && x.o) ? ' ' + x.o : '').replace(/[ \t]*\{(?:pseudo|username|prénom|prenom)\}/g, (m) => (x && x.q ? m.replace(/\{[^}]*\}/, x.q) : '')).replace(/\{article\}/g, (x && x.t) || tr('iaJ.cetArticle')).replace(/[ \t]{2,}/g, ' ').replace(/ +([,.])/g, '$1');
}
// (29 déc.) UNE génération du lot des favoris : une ligne, qui l'a écrite, « Voir » ouvre les messages un par ligne, les variables en pastilles.
export function MessageLisibleIa({ t }) {
  // (29 déc.) clés : le CONTENU (un morceau, un message ; sa position seulement pour deux identiques), jamais l'index seul (audit-stockage-sur D).
  return <p>{morceauxMessageIa(t).map((m, i) => (m.v ? <span key={`v${i}:${m.v}`} className="ij-var" data-ij-var={m.v}>{tr('fpm.lot.var.' + m.v)}</span> : <React.Fragment key={`t${i}:${m.t}`}>{m.t}</React.Fragment>))}</p>;
}
function LotAction({ x, ouverte, basculer }) {
  const n = x.messages.length, qui = tr(x.m === 'chrome' ? 'iaJ.chrome' : 'iaJ.vrm');
  return (
    <li className="ij-a" data-ij="favori-lot" data-ij-etat="prepare" data-ij-lot={n}>
      <div className="ij-t ij-t-lot">
        <time>{quand(quandIa(x))}</time>
        <span className="ij-h"><b>{n ? tr(n === 1 ? 'iaJ.lot.un' : 'iaJ.lot.n', { n }) : tr('iaJ.lot.vide')}</b><span className="ij-q">{tr('iaJ.lot.par', { qui })}</span></span>
        {n ? <button type="button" className="ij-b" aria-expanded={ouverte} data-ij-lot-voir="" onClick={basculer}>{tr(ouverte ? 'iaJ.lot.masquer' : 'iaJ.lot.voir')}</button> : null}
      </div>
      {ouverte && n ? <ol className="ij-lot" data-ij-lot-liste={n}>{x.messages.map((t, i) => <li key={`${i}:${t}`}><i aria-hidden="true">{i + 1}</i><MessageLisibleIa t={t}/></li>)}</ol> : null}
    </li>
  );
}
function Action({ x, ouverte, basculer, decision }) {
  if (x && x.lot) return <LotAction x={x} ouverte={ouverte} basculer={basculer}/>;
  const e = etatIa(x), t = texteLisibleIa(x, texteIa(x)), champs = champsIa(x), num = /^num:(.+)$/.exec(String(x.a || '')), sorte = tr('iaJ.s.' + x.s), n = num ? 'N° ' + num[1] : '';
  // UNE ligne = l'heure, QUI, QUOI, le RÉSULTAT (27 déc.).
  const qui = x.q || x.t || n || sorte, quoi = [sorte === qui ? '' : sorte, x.q ? x.t : '', n && n !== qui ? n : ''].filter(Boolean).join(' · ');
  return (
    <li className="ij-a" data-ij={x.s} data-ij-etat={e}>
      <button type="button" className="ij-t" aria-expanded={ouverte} onClick={basculer}>
        <time>{quand(quandIa(x))}</time>
        <span className="ij-h"><b>{qui}</b>{quoi ? <span className="ij-q">{quoi}</span> : null}{t && !ouverte ? <span className="ij-m">{t}</span> : null}</span>
        <span className="ij-e" data-e={e}>{tr('iaJ.i.' + e)}</span>
      </button>
      {ouverte ? (
        <div className="ij-d">
          {x.lu || x.ph ? <section><h4>{tr('iaJ.lu')}</h4>{x.ph ? <p>{tr('iaJ.photos', { n: x.ph })}</p> : null}{x.lu ? <p>{x.lu}</p> : null}</section> : null}
          {champs.length ? <section><h4>{tr('iaJ.ecrit')}</h4><dl>{champs.map((c) => <div key={c.cle + ':' + c.valeur}><dt>{tr('iaJ.c.' + c.cle)}</dt><dd>{c.valeur}</dd></div>)}</dl></section> : null}
          {x.p && !champs.some((c) => c.valeur === x.p) ? <section><h4>{tr('iaJ.parti')}</h4><p>{x.p}</p></section> : null}
          {e === 'rate' || (decision && e !== 'envoye') ? (() => { const k = e === 'rate' ? 'rate' : raisonIa(decision); return <section data-ia18-pourquoi={k}><h4>{tr('iaC.r.' + k)}</h4><p>{tr('iaC.r.' + k + '.f')}</p></section>; })() : null}
          <Ouvrir a={x.a}/>
          <small>{tr(x.m === 'chrome' ? 'iaC.moteur.chrome' : 'iaC.moteur.vrm')}</small>
        </div>
      ) : null}
    </li>
  );
}

// Ce que l'IA ferait : trois gestes, un exemple (inventé, dit « Exemple »), et où l'allumer.
function IaRien({ onRegler }) {
  return (
    <section className="ia-rien" data-ia-rien-carte="">
      <h3>{tr('iaR.titre')}</h3>
      <ul>{['messages', 'offres', 'favoris'].map((k) => <li key={k}><b>{tr('iaR.' + k)}</b><span>{tr('iaR.' + k + '.s')}</span></li>)}</ul>
      <figure><figcaption>{tr('iaR.exemple')}</figcaption><p>{tr('iaR.q')}</p><p data-moi="">{tr('iaR.r')}</p></figure>
      {onRegler ? <button type="button" className="ia-rien-b" onClick={onRegler} data-ia-rien-allumer="">{tr('iaR.allumer')}</button> : null}
    </section>
  );
}

export default function JournalIA({ load = (k, d) => d, comptes = [], labels = {}, lireFavorisAuto = null, onRegler = null }) {
  // (29 déc.) LA règle des comptes retirés, partagée avec l'écran Automatismes (`comptesVisibles`).
  const uids = React.useMemo(() => comptesVisibles(comptes, load).map((c) => String(c.vinted_user_id || '')).filter((u) => /^\d{1,20}$/.test(u)), [comptes, load]);
  const nomDe = (u) => { const c = (comptes || []).find((x) => String(x.vinted_user_id) === String(u)); return (labels && labels[u]) || (c && (c.login || c.username)) || '—'; };
  const [dec, setDec] = React.useState(undefined), cleU = uids.join(',');
  // (29 déc., revue messages) Relues par LA règle des lectures (relireSiVisible : ralenties sans geste, reprises au retour) ; un contenu
  //    identique garde la même valeur (aucun rendu pour rien).
  React.useEffect(() => { let vif = true; if (!cleU) return undefined; const lire = () => { if (document.visibilityState !== 'hidden') lireDecisions(cleU.split(',')).then((l) => { if (vif) setDec((av) => stableParContenu('ia-decisions', l) || av || null); }); }; lire(); const off = relireSiVisible(lire, 60000); return () => { vif = false; off(); }; }, [cleU]);
  const decisionDe = (x) => { const c = /^conv:(.+)$/.exec(String(x.a || '')); return c && dec ? dec.slice().reverse().find((d) => String(d.conv || '').toLowerCase() === c[1].toLowerCase() && ['au_vendeur', 'refuse', 'incertain'].includes(d.etat)) || null : null; };
  const [j, setJ] = React.useState(undefined);
  const [f, setF] = React.useState('tout');
  const [ouverte, setOuverte] = React.useState('');
  const [vus, setVus] = React.useState(30);
  const [effaceRate, setEffaceRate] = React.useState(false);
  // (29 déc., son choix « Messages écrits par VRM ») qui écrit les messages aux favoris, par compte (`vrm_favoris_lot_{uid}`, `ia`) : rien choisi ⇒ VRM.
  const [lotVrm, setLotVrm] = React.useState(undefined);
  React.useEffect(() => { let vif = true; if (!cleU) return undefined; lireTout(`id=like.${prefixeLike('vrm_favoris_lot_')}&select=id,i:data->>ia`, { strict: true }).then((l) => { if (!vif || !Array.isArray(l)) return; const ia = new Map(l.map((r) => [String(r.id || '').slice(16), String(r.i || '')])); setLotVrm(cleU.split(',').every((u) => !['chrome', 'vrm'].includes(ia.get(u) || ''))); }, () => {}); return () => { vif = false; }; }, [cleU]);
  React.useEffect(() => {
    let vivant = true;
    const lire = () => { if (document.visibilityState !== 'hidden') lireJournal().then((r) => { if (vivant) setJ((av) => stableParContenu('ia-journal', r) || av || null); }); };
    lire(); const off = relireSiVisible(lire, 60000);   // (29 déc.) le retour sur l'onglet relit aussi (relireSiVisible)
    return () => { vivant = false; off(); };
  }, []);
  const effacer = async () => {
    // (29 déc., revue messages) le bouton dit « Effacer » (askConfirm lit `ok`, jamais `confirmLabel`) ; raté ⇒ DIT, la liste reste.
    if (!(await askConfirm({ title: tr('iaJ.effacer_t'), ok: tr('iaJ.effacer'), cancel: tr('rt.annuler'), danger: true }))) return;
    setEffaceRate(false);
    try { const r = await deposerJournalIa({ effacer: true }, { entetes: enTeteSession }); if (r && r.ok === true) setJ({ l: [], depuis: new Date().toISOString() }); else setEffaceRate(true); } catch (_) { setEffaceRate(true); }
  };
  const tous = j ? j.l : [], c = comptesIa(tous, minuit()), L = regrouperLotsIa(actionsIa(tous, f));
  const rienIa = !!j && !tous.length && Array.isArray(dec) && !dec.length;   // PROUVÉ vide : une lecture ratée (`null`) garde l'écran d'avant
  return (
    <Page titre={tr('iaC.nom')} attrs={{ 'data-ecran-ia': '', 'data-ia-rien': rienIa ? '' : undefined, 'data-ij-lu': j === undefined ? 'lecture' : j ? 'lu' : 'passu' }}>
      <div className="ij">
        {/* (31 déc., revue, constat 24) RIEN DU TOUT (journal lu et vide, aucune décision) : ce que l'IA ferait et le geste, au lieu de quatre
            zéros et trois cadres vides. Le premier geste ramène l'écran entier. */}
        {rienIa ? <IaRien onRegler={onRegler}/> : <><CoupOeil envoyes={j ? c.envoyesJour : null} decisions={dec} uids={uids} nomDe={nomDe}/>
        <ActiviteReponses decisions={dec} uids={uids} nomDe={nomDe}/></>}
        <ParCompte uids={uids} nomDe={nomDe} load={load} lireFavorisAuto={lireFavorisAuto} onRegler={onRegler}/>
        <LectureEmails/>
        {rienIa ? null : <><h3 className="ij-titre">{tr('iaJ.titre')}</h3>
        <div className="ij-f" role="group" aria-label={tr('iaJ.titre')}>
          {/* 28 déc. (Julien : « 47 écrit trois fois ») : « Tout » dit SA période (le journal garde 30 jours) ; un filtre qui garderait TOUT
              (même nombre) ou rien n'est pas montré — un nombre, une fois. Celui qu'il a choisi reste. */}
          {Object.keys(FILTRES_IA).map((k) => [k, actionsIa(tous, k).length]).filter(([k, n]) => k === 'tout' || k === f || (n > 0 && n < tous.filter((x) => x && Number(x.at) > 0).length)).map(([k, n]) => <button key={k} type="button" aria-pressed={f === k} data-ij-filtre={k} onClick={() => { setF(k); setVus(30); }}>{tr(k === 'tout' ? 'iaJ.total' : 'iaJ.f.' + k)}{j ? <i>{n}</i> : null}</button>)}
        </div>
        {lotVrm ? <p className="ij-note" data-ij-lot-vrm="">{tr('iaJ.lot.vrmEcrit')}</p> : null}
        {j === null ? <p className="ij-v" role="status">{tr('iaJ.passu')}</p> : j && !L.length ? <p className="ij-v" data-ij-vide="">{tr('iaJ.vide')}</p> : null}</>}
        {joursIa(L.slice(0, vus)).map((d) => <div className="ij-j" key={d.jour} data-ij-jour={d.jour}><h4>{majuscule(jourDit(d.jour))}</h4><ol className="ij-l">{d.l.map((x) => { const k = [x.at, x.s, x.a || '', x.q || ''].join(':'); return <Action key={k} x={x} ouverte={ouverte === k} decision={ouverte === k ? decisionDe(x) : null} basculer={() => setOuverte(ouverte === k ? '' : k)}/>; })}</ol></div>)}
        {L.length > vus ? <button type="button" className="ij-b" onClick={() => setVus(vus + 30)}>{tr('iaJ.plus')}</button> : null}
        {j && j.depuis ? <footer className="ij-p"><span>{tr('iaJ.depuis', { d: new Date(j.depuis).toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit' }) })}</span>{tous.length ? <button type="button" className="ij-b" data-ij-effacer="" onClick={effacer}>{tr('iaJ.effacer')}</button> : null}{effaceRate ? <span role="status" data-ij-efface-rate="">{tr('iaJ.effacerRate')}</span> : null}</footer> : null}
      </div>
    </Page>
  );
}
