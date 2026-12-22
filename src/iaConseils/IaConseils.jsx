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
          <button key={i} type="button" className="sb-touche vrm-ia3-creneau" aria-pressed={choisi === i} data-ia3-creneau={`${c.forme}:${c.jour ?? ''}:${c.debut ?? ''}`}
            disabled={!onChoisir}
            onClick={() => { const t = momentDansCreneau(c, { maintenant: maintenant || Date.now() }); if (t && onChoisir) { setChoisi(i); onChoisir(t); } }}>
            {libelleCreneau(c)}
          </button>
        ))}
      </div>
      <Pourquoi attrs={{ 'data-ia3-mm-pourquoi': '' }}>
        <ul className="vrm-ia3-liste">
          {r.creneaux.map((c, i) => (
            <li key={i} data-ia3-preuve={`${c.mediane}|${c.medianeAutres}|${c.n}`}>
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
