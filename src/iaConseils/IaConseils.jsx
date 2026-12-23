// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LES TROIS CONSEILS À L'ÉCRAN (22 déc. 2026, lot ia-trois-idees) — règles : ./signauxArnaque.js, ./meilleuresHeures.js,
//  ./meilleurePhoto.js ; second avis : ./avisChrome.js (IA de Chrome, jamais l'IA en ligne).
//    · <DrapeauPrudence>      un drapeau discret sur une conversation (« Prudence : … », « Pourquoi ? ») — aucune action ;
//    · <ChoixMeilleurMoment>  « Au meilleur moment » : 2 ou 3 créneaux tirés de SES ventes, un toucher pose un moment
//                              au hasard dans le créneau ; le lancement reste SON clic ;
//    · <CouvertureProposee>   « Mettre celle-ci en premier ? » avec l'aperçu ; SON toucher, ou seul en mode autonome si net.
//  Sobre : encre et gris, aucun orange ni ambre (src/CLAUDE.md), aucun rouge.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLoc, heure as heureLoc } from '../i18n/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { montrerIle } from '../natif/ile.js';
import { signauxArnaque, avecAvisIA, texteSignal, notificationArnaque } from './signauxArnaque.js';
import { avisArnaqueChrome, departagerPhotosChrome } from './avisChrome.js';
import { momentDansCreneau } from './meilleuresHeures.js';
import { propositionCouverture, avecDepartage, posableSeul, mesurerCouverture } from './meilleurePhoto.js';
import { estLitige, brouillonLitige } from './litige.js';
import { MODES, ORDRES, planifierGroupe, lireReglages, poserReglages, reglagesValides } from './publierGroupe.js';
import { langueCourante } from '../i18n/index.js';
import '../design/arnaque.css';

// ── LE DRAPEAU ─────────────────────────────────────────────────────────────────────────────────────────────────────
// `cle` : l'identité de la conversation (pour le second avis et la notification) · `messages` : [{ t, deMoi }] ·
// `acheteur` : { inscritLe, avis } si VRM l'a lu · `sauf` : un signal déjà dit par un autre bandeau (src/AlerteArnaque.jsx)
// ⇒ le drapeau se tait pour ne jamais dire deux fois la même chose.
export function useSignauxArnaque(cle, messages, acheteur = null) {
  // La signature des messages REÇUS : un nouveau tableau aux mêmes messages ne relance ni la règle ni le second avis.
  const sig = (Array.isArray(messages) ? messages : []).map((m) => (m && m.deMoi === false ? String(m.t || '') : m && m.deMoi === true ? '·' : '?')).join('\u0001');
  const sigA = acheteur ? `${acheteur.inscritLe || ''}|${acheteur.avis ?? ''}` : '';
  const base = React.useMemo(() => signauxArnaque({ messages: messages || [], acheteur }), [sig, sigA]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [avis, setAvis] = React.useState(null);
  React.useEffect(() => {
    let vivant = true; setAvis(null);
    if (base.niveau === 'douteux') avisArnaqueChrome(cle, messages).then((v) => { if (vivant) setAvis(v); }, () => {});
    return () => { vivant = false; };
  }, [cle, base]);   // eslint-disable-line react-hooks/exhaustive-deps
  return React.useMemo(() => avecAvisIA(base, avis), [base, avis]);
}

export function DrapeauPrudence({ cle = '', messages, acheteur = null, sauf = false, style = null }) {
  const r = useSignauxArnaque(cle, messages, acheteur);
  if (!r || r.niveau === 'aucun' || sauf) return null;
  const t = texteSignal(r.principal);
  const prudence = r.niveau === 'prudence';
  return (
    <div className="vrm-ia3-drapeau" role="note" style={style || undefined} data-ia3-drapeau={r.niveau} data-ia3-signal={r.principal} data-ia3-signaux={r.signaux.join(',')} data-ia3-ia={r.ia || undefined}>
      <span className="vrm-ia3-point" aria-hidden="true"/>
      <div className="vrm-ia3-corps">
        <p className="vrm-ia3-phrase"><b>{tr(prudence ? 'ia3.arn.prudence' : 'ia3.arn.averifier')}</b> {tr(t.phrase)}</p>
        <Pourquoi attrs={{ 'data-ia3-pourquoi': '' }}>
          <ul className="vrm-ia3-liste">
            {r.signaux.map((id) => <li key={id} data-ia3-raison={id}>{tr(texteSignal(id).pourquoi)}</li>)}
          </ul>
          <p className="vrm-ia3-note">{tr('ia3.arn.rienFait')}</p>
        </Pourquoi>
      </div>
    </div>
  );
}

// ── UNE NOTIFICATION PAR CONVERSATION ──────────────────────────────────────────────────────────────────────────────
// Le robot la signe si la branche claude/robot-ia-22dec a posé `robotDit` (passé ici, ou `window.vrmRobotDit`) ; sinon
// l'île de l'app (src/natif/ile.js) avec l'attitude du robot. Les conversations déjà dites : un ensemble de CET appareil
// (localStorage, commodité par appareil : au pire elle est redite une fois sur un autre appareil).
const CLE_DITES = 'vrm_ia3_arnaques_dites';
function lireDites() { try { const a = JSON.parse(localStorage.getItem(CLE_DITES) || '[]'); return new Set(Array.isArray(a) ? a.map(String) : []); } catch (_) { return new Set(); } }
function poserDite(k) { try { const s = lireDites(); s.add(k); localStorage.setItem(CLE_DITES, JSON.stringify([...s].slice(-400))); } catch (_) {} }

export function notifierArnaque(cle, r, { robotDit = null, ouvrir = null, dites = null } = {}) {
  const deja = dites || lireDites();
  const n = notificationArnaque(cle, r, deja);
  if (!n) return false;
  deja.add(String(cle)); if (!dites) poserDite(String(cle));
  const t1 = tr(texteSignal(n.signal).phrase);
  const dire = robotDit || (typeof window !== 'undefined' && typeof window.vrmRobotDit === 'function' ? window.vrmRobotDit : null);
  try {
    if (dire) dire({ cle: n.cle, sorte: 'prudence', t0: tr('ia3.arn.notifTitre'), t1, ouvrir });
    else montrerIle({ cle: n.cle, t0: tr('ia3.arn.notifTitre'), t1, icone: 'info', robot: ['lit', 'souci'], attendre: true, duree: 9000, ouvrir: ouvrir || undefined, attrs: { 'data-ia3-notif': String(cle).slice(0, 60) } });
  } catch (_) { return false; }
  return true;
}

// ── AU MEILLEUR MOMENT ─────────────────────────────────────────────────────────────────────────────────────────────
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const libelleCreneau = (c) => {
  const j = c.jour != null ? tr('mh.jour.' + JOURS[c.jour]) : '';
  if (c.forme === 'jour') return tr('ia3.mm.leJour', { jour: j });
  if (c.forme === 'plage') return tr('ia3.mm.tousLesJours', { debut: c.debut, fin: c.fin });
  return tr('ia3.mm.jourPlage', { jour: j, debut: c.debut, fin: c.fin });
};
const jours = (x) => (x == null ? '—' : x < 1 ? tr('ia3.mm.moinsUnJour') : tr('ia3.mm.jours', { n: Math.round(x) }));

// `r` : la sortie de `meilleuresHeures` · `onChoisir(ms)` : met le moment dans SON champ (rien ne part sans son clic).
export function ChoixMeilleurMoment({ r, onChoisir = null, maintenant = null }) {
  const [choisi, setChoisi] = React.useState(null);
  if (!r || r.etat === 'encours') return null;
  if (r.etat !== 'ok') {
    const phrase = r.etat === 'peu' ? tr('ia3.mm.peu', { n: r.n, min: r.min }) : r.etat === 'plat' ? tr('ia3.mm.plat', { n: r.n }) : tr('ia3.mm.passu');
    return <div className="vrm-idees vrm-mh vrm-ia3-mm" data-ia3-mm={r.etat}><p className="vrm-mh-phrase">{phrase}</p></div>;
  }
  return (
    <div className="vrm-idees vrm-mh vrm-ia3-mm" data-ia3-mm="ok" data-ia3-mm-n={r.n}>
      <p className="vrm-mh-phrase"><b>{tr('ia3.mm.titre')}</b></p>
      <div className="vrm-ia3-creneaux" role="group" aria-label={tr('ia3.mm.titre')}>
        {r.creneaux.map((c, i) => (
          <button key={`${c.forme}:${c.jour ?? ''}:${c.debut ?? ''}`} type="button" className="sb-touche vrm-ia3-creneau" aria-pressed={choisi === i} data-ia3-creneau={`${c.forme}:${c.jour ?? ''}:${c.debut ?? ''}`}
            disabled={!onChoisir}
            onClick={() => { const t = momentDansCreneau(c, { maintenant: maintenant || Date.now() }); if (t && onChoisir) { setChoisi(i); onChoisir(t); } }}>
            {libelleCreneau(c)}
          </button>
        ))}
      </div>
      <Pourquoi attrs={{ 'data-ia3-mm-pourquoi': '' }}>
        <ul className="vrm-ia3-liste">
          {r.creneaux.map((c, i) => (
            <li key={`${c.forme}:${c.jour ?? ''}:${c.debut ?? ''}`} data-ia3-preuve={`${c.mediane}|${c.medianeAutres}|${c.n}`}>
              {tr('ia3.mm.preuve', { quand: libelleCreneau(c), j: jours(c.mediane), autres: jours(c.medianeAutres), n: c.n })}
              {c.favori != null ? ` ${tr('ia3.mm.favori', { j: jours(c.favori) })}` : ''}
            </li>
          ))}
        </ul>
        <p className="vrm-ia3-note">{tr('ia3.mm.note', { n: r.n })}</p>
      </Pourquoi>
      {choisi != null ? <span className="vrm-mh-couv" data-ia3-mm-choisi="">{tr('ia3.mm.auHasard')}</span> : null}
    </div>
  );
}
export const momentLisible = (t) => `${dateLoc(t, { weekday: 'long', day: 'numeric', month: 'short' })} ${heureLoc(t)}`;

// ── LA MEILLEURE PHOTO EN PREMIER ──────────────────────────────────────────────────────────────────────────────────
// `liste` [{ k, u }] · `ordre` : SON ordre actuel (photos gardées) · `charger(u)` ⇒ Promise<{ cv, W, H, pixels } | null>
// (src/republier/EditeurRetouche.jsx `chargerSource`) · `onOrdre(nouvelOrdreAvecKEnPremier, k)` · `autonome` : posé seul si net.
export function CouvertureProposee({ liste, ordre, charger, onOrdre, autonome = false }) {
  const [p, setP] = React.useState(undefined);
  const [non, setNon] = React.useState(false);
  const urlDe = React.useMemo(() => new Map((liste || []).map((x) => [x.k, x.u])), [liste]);
  const cleOrdre = (ordre || []).join('|');
  React.useEffect(() => {
    let vivant = true; setP(undefined);
    if (!charger || !ordre || ordre.length < 2) { setP(null); return undefined; }
    (async () => {
      const sources = await Promise.all(ordre.slice(0, 8).map((k) => Promise.resolve(charger(urlDe.get(k))).catch(() => null)));
      const photos = ordre.slice(0, 8).map((k, i) => ({ k, m: sources[i] && sources[i].pixels ? mesurerCouverture(sources[i].pixels, sources[i].W, sources[i].H) : null }));
      let prop = propositionCouverture(photos);
      if (prop && prop.doute) {
        const a = sources[ordre.indexOf(prop.k)], b = sources[ordre.indexOf(prop.rival)];
        prop = avecDepartage(prop, await departagerPhotosChrome(a && a.cv, b && b.cv));
      }
      if (!vivant) return;
      if (prop && posableSeul(prop, autonome) && onOrdre) { onOrdre(prop.k); setP({ ...prop, pose: true }); return; }
      setP(prop);
    })().catch(() => { if (vivant) setP(null); });
    return () => { vivant = false; };
  }, [cleOrdre, charger, autonome]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || non) return null;
  if (p.pose) return <p className="vrm-rq-ligne vrm-ia3-couv-posee" data-ia3-couv="posee" data-ia3-couv-k={p.k}>{tr('ia3.ph.posee')}</p>;
  const raisons = p.raisons.length ? p.raisons.map((c) => tr('ia3.ph.c.' + c)).join(', ') : tr('ia3.ph.c.ensemble');
  return (
    <div className="vrm-ia3-couv" data-ia3-couv="propose" data-ia3-couv-k={p.k} data-ia3-couv-net={p.net ? '1' : '0'} data-ia3-couv-ia={p.ia ? '1' : undefined}>
      <img className="vrm-ia3-couv-img" src={urlDe.get(p.k)} alt="" referrerPolicy="no-referrer" width="44" height="56"/>
      <div className="vrm-ia3-corps">
        <p className="vrm-ia3-phrase">{tr('ia3.ph.question')}</p>
        <Pourquoi attrs={{ 'data-ia3-couv-pourquoi': '' }}>
          <p className="vrm-ia3-note">{tr('ia3.ph.pourquoi', { raisons })}</p>
          <p className="vrm-ia3-note">{tr('ia3.ph.garde')}</p>
        </Pourquoi>
      </div>
      <div className="vrm-ia3-couv-gestes">
        <button type="button" className="sb-touche" data-ia3-couv-oui="" onClick={() => { if (onOrdre) onOrdre(p.k); setNon(true); }}>{tr('ia3.ph.oui')}</button>
        <button type="button" className="sb-lien" data-ia3-couv-non="" onClick={() => setNon(true)}>{tr('ia3.ph.non')}</button>
      </div>
    </div>
  );
}

// ── LITIGE : LE BROUILLON CALME ────────────────────────────────────────────────────────────────────────────────────
// Montré seulement si la conversation est en litige (`estLitige`). « Mettre dans ma réponse » pose le texte dans SON champ
// (`onUtiliser`) : c'est SON « Envoyer » qui part, par le chemin existant. Rien n'est jamais envoyé d'ici.
// `faits` : les faits PROUVÉS (./litige.js `brouillonLitige`) · `ton` : 'tu' | 'vous'.
export function BrouillonLitige({ conversation, faits = {}, ton = 'vous', onUtiliser = null, style = null }) {
  const litige = React.useMemo(() => estLitige(conversation), [conversation]);
  const b = React.useMemo(() => (litige ? brouillonLitige(faits, { langue: langueCourante(), ton }) : null), [litige, faits, ton]);
  const [pose, setPose] = React.useState(false);
  if (!litige || !b) return null;
  return (
    <div className="vrm-ia3-drapeau vrm-ia3-litige" role="note" style={style || undefined} data-ia3-litige="" data-ia3-litige-faits={b.faits.join(',')}>
      <span className="vrm-ia3-point" aria-hidden="true"/>
      <div className="vrm-ia3-corps">
        <p className="vrm-ia3-phrase"><b>{tr('ia3.lit.titre')}</b> {tr('ia3.lit.phrase')}</p>
        <pre className="vrm-ia3-brouillon" data-ia3-brouillon="">{b.texte}</pre>
        {b.preuves.length ? (
          <div className="vrm-ia3-preuves" data-ia3-preuves={String(b.preuves.length)} aria-label={tr('ia3.lit.preuves')}>
            {b.preuves.map((p, i) => <a key={p.u} href={p.u} target="_blank" rel="noreferrer" className="vrm-ia3-preuve" aria-label={tr('ia3.lit.preuve', { n: i + 1 })}><img src={p.u} alt="" referrerPolicy="no-referrer" width="40" height="50"/></a>)}
          </div>) : null}
        <Pourquoi attrs={{ 'data-ia3-litige-pourquoi': '' }}><p className="vrm-ia3-note">{tr('ia3.lit.pourquoi')}</p></Pourquoi>
        {onUtiliser ? <button type="button" className="sb-touche" data-ia3-litige-utiliser="" onClick={() => { onUtiliser(b.texte); setPose(true); }}>{tr(pose ? 'ia3.lit.pose' : 'ia3.lit.utiliser')}</button> : null}
      </div>
    </div>
  );
}

// ── PUBLIER UN GROUPE : CINQ FAÇONS, TOUT PERSONNALISABLE ─────────────────────────────────────────────────────────────
// `compte` (défaut mémorisé par compte) · `articles` [{ id, prix }] · `creneaux` (sortie de `meilleuresHeures`) ·
// `onLancer(plan, reglages)` : appelé SEULEMENT par SON toucher « Lancer » (jamais au montage, jamais seul).
const JOURS_COURTS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'];
export function PublierGroupe({ compte = '', articles = [], creneaux = null, onLancer = null, maintenant = null }) {
  const [R, setR] = React.useState(() => lireReglages(compte));
  React.useEffect(() => { setR(lireReglages(compte)); }, [compte]);
  const poser = (m) => { const n = reglagesValides({ ...R, ...m }); setR(n); poserReglages(compte, n); };
  const plan = React.useMemo(() => planifierGroupe({ articles, reglages: R, creneaux, maintenant: maintenant || Date.now() }), [articles, R, creneaux, maintenant]);
  const res = plan.ok ? plan.resume : null;
  const jour = (t) => (t ? dateLoc(t, { weekday: 'short', day: 'numeric' }) : '');
  const resume = !plan.ok ? tr('ia3.pg.refus.' + plan.raison, { tient: plan.tient ?? 0 })
    : plan.mode === 'connexion' ? tr('ia3.pg.resumeConnexion', { n: res.n })
    : tr('ia3.pg.resume', { n: res.n, du: jour(res.du), au: jour(res.au), parJour: res.parJour, debut: res.plage ? res.plage.debut : '', fin: res.plage ? res.plage.fin : '' });
  const champ = (lib, attr, v, min, max, f) => (
    <label className="vrm-ia3-champ"><span>{lib}</span><input type="number" inputMode="numeric" min={min} max={max} value={v} data-ia3-pg-champ={attr} onChange={(e) => f(e.target.value)}/></label>);
  return (
    <section className="vrm-ia3-pg" data-ia3-pg={R.mode} aria-label={tr('ia3.pg.titre', { n: articles.length })}>
      <h4 className="vrm-ia3-pg-titre">{tr('ia3.pg.titre', { n: articles.length })}</h4>
      <div className="vrm-ia3-creneaux" role="radiogroup" aria-label={tr('ia3.pg.facon')}>
        {MODES.map((m) => <button key={m} type="button" role="radio" aria-checked={R.mode === m} className="sb-touche vrm-ia3-creneau" data-ia3-pg-mode={m} onClick={() => poser({ mode: m })}>{tr('ia3.pg.mode.' + m)}</button>)}
      </div>
      <div className="vrm-ia3-pg-reglages">
        {R.mode === 'suite' || R.mode === 'date' ? <>{champ(tr('ia3.pg.ecartMin'), 'min', R.suite.min, 1, 120, (v) => poser({ suite: { ...R.suite, min: v } }))}{champ(tr('ia3.pg.ecartMax'), 'max', R.suite.max, 1, 240, (v) => poser({ suite: { ...R.suite, max: v } }))}</> : null}
        {R.mode === 'etaler' ? <>{champ(tr('ia3.pg.jours'), 'jours', R.etaler.jours, 1, 30, (v) => poser({ etaler: { ...R.etaler, jours: v } }))}{champ(tr('ia3.pg.parJour'), 'parJour', R.etaler.parJour, 1, 50, (v) => poser({ etaler: { ...R.etaler, parJour: v } }))}</> : null}
        {R.mode === 'date' ? <label className="vrm-ia3-champ"><span>{tr('ia3.pg.quand')}</span><input type="datetime-local" data-ia3-pg-champ="date" onChange={(e) => poser({ date: Date.parse(e.target.value) || 0 })}/></label> : null}
      </div>
      {R.mode !== 'connexion' ? (
        <details className="n-pourquoi vrm-ia3-pg-plus" data-ia3-pg-plus="">
          <summary>{tr('ia3.pg.plus')}</summary>
          <div className="n-pourquoi-texte">
            <p className="vrm-ia3-note">{tr('ia3.pg.exclus')}</p>
            <div className="vrm-ia3-creneaux">
              {JOURS_COURTS.map((j, i) => <button key={j} type="button" className="sb-touche vrm-ia3-jour" aria-pressed={R.joursExclus.includes(i)} data-ia3-pg-exclu={i}
                onClick={() => poser({ joursExclus: R.joursExclus.includes(i) ? R.joursExclus.filter((x) => x !== i) : [...R.joursExclus, i] })}>{tr('ia3.pg.j.' + j)}</button>)}
            </div>
            <label className="vrm-ia3-champ vrm-ia3-champ-case"><input type="checkbox" checked={!!R.plage} data-ia3-pg-plage="" onChange={(e) => poser({ plage: e.target.checked ? { debut: 18, fin: 21 } : null })}/><span>{tr('ia3.pg.plage')}</span></label>
            {R.plage ? <div className="vrm-ia3-pg-reglages">{champ(tr('ia3.pg.de'), 'debut', R.plage.debut, 0, 23, (v) => poser({ plage: { ...R.plage, debut: v } }))}{champ(tr('ia3.pg.a'), 'fin', R.plage.fin, 1, 24, (v) => poser({ plage: { ...R.plage, fin: v } }))}</div> : null}
            <div className="vrm-ia3-creneaux" role="radiogroup" aria-label={tr('ia3.pg.ordre')}>
              {ORDRES.map((o) => <button key={o} type="button" role="radio" aria-checked={R.ordre === o} className="sb-touche vrm-ia3-creneau" data-ia3-pg-ordre={o} onClick={() => poser({ ordre: o })}>{tr('ia3.pg.o.' + o)}</button>)}
            </div>
          </div>
        </details>) : null}
      <p className="vrm-ia3-phrase" data-ia3-pg-resume={plan.ok ? 'ok' : plan.raison}>{resume}</p>
      <p className="vrm-ia3-note">{tr('ia3.pg.gardes')}</p>
      <button type="button" className="sb-btn-plein" data-ia3-pg-lancer="" disabled={!plan.ok || !onLancer} onClick={() => { if (plan.ok && onLancer) onLancer(plan, R); }}>{tr('ia3.pg.lancer')}</button>
    </section>
  );
}
