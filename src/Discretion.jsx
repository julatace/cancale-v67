// ═══════════════════════════════════════════════════════════════════════════
// LA DISCRÉTION À L'ÉCRAN (12 nov., ext. 5.370 — validée par Julien)
// ═══════════════════════════════════════════════════════════════════════════
//   · `AlerteVerification` : un compte ARRÊTÉ par l'extension — Vinted a demandé une
//     vérification (captcha), Vinted a modéré le compte, ou le compte n'est plus connecté
//     sur vinted.fr ⇒ ligne AMBRE (la cause + le geste) et « Reprendre » : SA reprise
//     (`vinted_discretion.reprises[uid]`, synchronisée : chaque Chrome du compte la relit).
//   · `ToutArreter` : l'interrupteur « Tout arrêter » (tous les comptes, tous les gestes
//     automatiques) — l'app range `vinted_discretion.tout`, et le dit tout de suite à
//     l'extension de ce navigateur (`toutArreter`) ; la carte du logo pose le même.
//   · `PanneauDiscretion` (Paramètres → Plateformes → Mes comptes → « Discrétion ») : Tout arrêter, le
//     plafond par jour (200 par défaut), la limite par sorte (15/h favoris, 15/h offres),
//     et par compte : le jour, l'arrêt en cours, le carnet des 7 jours.
// Lecture : les lignes `actions_compte_*` projetées (src/JaugeActions.jsx). Règles :
// src/discretion.js et src/jaugeActions.js. Aucune écriture en base hors de `save`.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { Interrupteur as InterrupteurVRM } from './natif/Interrupteur.jsx';
import { load, save, vmrCmd, EXT_ATTENDUE } from './App.jsx';
import { tr, heure as heureLoc, localeCourante, dateRelative } from './i18n/index.js';
import { Pourquoi } from './natif/Actions.jsx';
import { Glyphe } from './natif/icones.jsx';
import { useLignesActions } from './JaugeActions.jsx';
import { jaugeDuCompte, texteJauge, heureFr, toutArreteDe, arretToutDetail, heureReprise } from './jaugeActions.js';
import { useComptesFeuille } from './moderationFeuille.js';
import { CLE_DISCRETION, PAR_JOUR_DEFAUT, PAR_JOUR_MIN, PAR_JOUR_MAX, PAR_HEURE_SORTE_DEFAUT, PAR_HEURE_FAVORI_MAX, reglageDiscretion, parJourTape, parHeureTape, verificationEnCours, avecReprise, avecToutArrete, phraseArretCompte, carnetDuCompte } from './discretion.js';
import './styles-discretion.css';

const brutDiscretion = () => { const b = load(CLE_DISCRETION, null); return b && typeof b === 'object' && !Array.isArray(b) ? b : {}; };

// Le réglage, relu à chaque sauvegarde (cet appareil ou un autre).
export function useReglageDiscretion() {
  const [v, setV] = React.useState(() => reglageDiscretion(load(CLE_DISCRETION, null)));
  React.useEffect(() => {
    const f = (e) => { if (!e || !e.detail || e.detail.k === CLE_DISCRETION) setV(reglageDiscretion(load(CLE_DISCRETION, null))); };
    window.addEventListener('vrm:save', f);
    return () => window.removeEventListener('vrm:save', f);
  }, []);
  const ecrire = React.useCallback((brut) => { save(CLE_DISCRETION, brut); setV(reglageDiscretion(brut)); }, []);
  return [v, ecrire];
}

export function AlerteVerification({ uid, captcha, arret = 'captcha', nom = '' }) {
  const [reg, ecrire] = useReglageDiscretion();
  const [repris, setRepris] = React.useState(false);
  const u = String(uid || '');
  if (!/^\d{1,20}$/.test(u) || repris || !verificationEnCours(captcha, reg.reprises[u])) return null;
  const reprendre = () => { ecrire(avecReprise(brutDiscretion(), u)); setRepris(true); };
  const ph = phraseArretCompte(arret);
  return (
    <div className="vrm-verif" role="alert" data-verification={u} data-verification-quoi={arret} data-verification-depuis={String(captcha)}>
      <span className="vrm-verif-point" aria-hidden="true" />
      <p className="vrm-verif-texte"><b>{ph.titre}{nom ? ` (${nom})` : ''}.</b> {ph.geste}</p>
      <button type="button" className="vrm-verif-reprendre" data-verification-reprendre={u} onClick={reprendre}>Reprendre</button>
    </div>
  );
}

// « Tout arrêter » : `rows` = les lignes lues (pour l'interrupteur posé depuis la carte du logo).
// (30 nov., Julien : « j'ai "geste automatique arrêté". Tu peux faire un bouton mieux, plus beau. ») UN interrupteur, le même à
// Aujourd'hui et dans Paramètres → Discrétion : l'état se lit d'un coup d'œil (la diode du disque : éteinte = arrêté, verte = en
// marche ; l'interrupteur : à gauche = arrêté), toute la rangée se touche (44 px et plus) et bascule. Aucune confirmation (rien
// d'irréversible : arrêter ne supprime rien, relancer rend ce qui était — la règle d'avant). Plus de bouton plein ni d'ambre
// (§7 : un plein par écran, pas d'orange). Après « relancer » à Aujourd'hui, la carte dit « relancés » 2,4 s puis s'en va.
const RELANCE_MS = 2400;
function BasculeGestes({ arrete, titre, ligne, attrs, onBasculer, mot = '' }) {
  return (
    <button type="button" role="switch" aria-checked={!arrete} aria-label={tr('disc.tout.interrupteur')} className="vrm-ga-bascule" onClick={onBasculer} {...attrs}>
      <span className="vrm-ga-disque" aria-hidden="true"><Glyphe nom="eclair" taille={18}/><span className="vrm-ga-diode"/></span>
      <span className="vrm-ga-texte">{titre}{ligne}</span>
      {mot ? <span className="vrm-ga-mot">{mot}</span> : null}
      <InterrupteurVRM dessin actif={!arrete} className="vrm-ga-inter"/>
    </button>
  );
}
// ══ 5.794 (`arretvisible`, 23 déc.) — D'OÙ VIENT L'ARRÊT, DEPUIS QUAND ══════════════════════════════════════════════════════
// MESURÉ chez Julien : un « Tout arrêter » posé le 21 déc. par un ancien navigateur (muet depuis) bloquait ses favoris ; l'app
// disait « depuis 22:45 » sans le jour ni l'appareil, rangé parmi les alertes. Désormais : le jour et l'heure, l'appareil
// (« Chrome · Mac », sinon « un autre navigateur »), « se tait depuis 2 j » / « extension ancienne » quand c'est le cas, et
// l'interrupteur rallumé (une levée datée après l'arrêt vu : la plus récente gagne, pour tous les navigateurs du compte).
const NOMS_NAV_TA = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave', arc: 'Arc', safari: 'Safari' };
const NOMS_SYS_TA = { mac: 'Mac', windows: 'Windows', linux: 'Linux', iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromeos: 'Chromebook' };
const ilYaTa = (ms) => { const h = Math.max(0, Math.floor(ms / 3600000)); return h >= 48 ? dateRelative(-Math.floor(h / 24), 'day') : h >= 1 ? dateRelative(-h, 'hour') : dateRelative(-Math.max(1, Math.floor(ms / 60000)), 'minute'); };
export function phraseArretTout(d, maintenant = Date.now()) {
  if (!d) return '';
  return phrasesArretTout(d, maintenant).join(' ');
}
// Une phrase courte par bout (§7 : ≤ 8 mots chacune) : où et quand · muet · ancienne.
export function phrasesArretTout(d, maintenant = Date.now()) {
  if (!d) return [];
  // Le JOUR seulement : l'heure est déjà dans la ligne du dessus (« depuis 22:45 ») — le même nombre n'est jamais écrit deux fois (§7).
  const jour = heureLoc(Number(d.at), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
  const ap = d.ap ? [NOMS_NAV_TA[d.ap.nav] || '', NOMS_SYS_TA[d.ap.sys] || ''].filter(Boolean).join(' · ') : '';
  const ou = d.ou === 'app' ? tr('arret.ici', { d: jour }) : tr('arret.autre', { d: jour, ap: ap || tr('arret.autreNav') });
  return [ou, d.muet ? tr('arret.muet', { age: ilYaTa(maintenant - Number(d.pub)) }) : '', d.depasse ? tr('arret.depasse', { v: d.v }) : ''].filter(Boolean);
}
function DetailArret({ d }) {
  if (!d) return null;
  return (
    <span className="vrm-ga-detail" data-tout-detail="" data-tout-ou={d.ou} data-tout-muet={d.muet ? '1' : '0'} data-tout-depasse={d.depasse ? '1' : '0'}>
      {phrasesArretTout(d).map((t) => <span key={t} className="vrm-ga-bout">{t} </span>)}<span className="vrm-ga-lectures">{tr('arret.lectures')}</span>
    </span>
  );
}
// (27 déc.) « Reprendre » touché ailleurs que sur l'interrupteur (la barre des favoris) : la même levée, datée après l'arrêt vu.
export function reprendreTout(at) {
  const t = heureReprise({ on: true, at: Number(at) || 0 });
  save(CLE_DISCRETION, avecToutArrete(brutDiscretion(), false, t));
  try { vmrCmd({ cmd: 'toutArreter', on: false }); } catch (_) {}
}
export function ToutArreter({ rows, variante = 'panneau' }) {
  const [reg, ecrire] = useReglageDiscretion();
  const [local, setLocal] = React.useState(null);   // son geste, avant que les lignes ne le relisent
  const [relance, setRelance] = React.useState(0);  // Aujourd'hui : « relancés » dit un instant après SON geste
  const etat = toutArreteDe(rows, local && (!reg.tout || local.at > reg.tout.at) ? local : reg.tout);
  const on = !!(etat && etat.on);
  const detail = on ? arretToutDetail(etat, { versionServie: EXT_ATTENDUE }) : null;
  React.useEffect(() => {
    if (!relance) return undefined;
    const t = setTimeout(() => setRelance(0), RELANCE_MS);
    return () => clearTimeout(t);
  }, [relance]);
  if (variante === 'alerte' && !on && !relance) return null;
  const poser = (v) => {
    const at = v ? Date.now() : heureReprise(etat);   // 5.794 : une reprise gagne sur l'arrêt vu, d'où qu'il vienne
    ecrire(avecToutArrete(brutDiscretion(), v, at));
    setLocal({ on: v, at });
    try { vmrCmd({ cmd: 'toutArreter', on: v }); } catch (_) {}
  };
  if (variante === 'alerte') {
    const depuis = on && Number(etat.at) > 0 ? heureLoc(Number(etat.at), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) : '';
    return (
      // (27 nov., Julien sur « ● En pause · Reprendre » : « c'est nul je ne comprends pas à quoi ça sert ») Ce qui est arrêté,
      // dit d'un coup d'œil : un titre, UNE ligne (ce qui ne part plus, depuis quand — heure de Paris) ; ce que veut dire l'arrêt
      // sous « Pourquoi ? ». 5.794 (`arretvisible`) : D'OÙ il vient (VRM ou tel navigateur, publié par l'extension avec l'arrêt),
      // muet ou ancien, sous la ligne ; l'interrupteur EST « Reprendre » (aucun bouton en double, §7) : sa levée, datée après
      // l'arrêt vu, vaut pour tous les navigateurs du compte.
      <section className="vrm-gestes-auto" data-gestes-etat={on ? 'arrete' : 'relance'} aria-live="polite"
        {...(on ? { 'data-tout-arrete': String(etat.at), 'data-tout-quoi': 'offres favoris republications', 'data-tout-depuis': depuis || undefined } : { 'data-tout-relance': '' })}>
        <BasculeGestes arrete={on} mot={on ? tr('disc.tout.reprendre') : ''} onBasculer={() => { poser(!on); setRelance(on ? Date.now() : 0); }}
          attrs={on ? { 'data-tout-reprendre': '' } : { 'data-tout-relance-bouton': '' }}
          titre={<b className="vrm-ga-titre" data-tout-titre="">{tr(on ? 'disc.tout.titre' : 'disc.tout.relances')}</b>}
          ligne={<span className="vrm-ga-ligne" data-tout-ligne="">{on ? tr('disc.tout.ligne') + (depuis ? ' · ' + tr('disc.tout.depuis', { heure: depuis }) : '') : tr('disc.tout.relancesLigne')}</span>}/>
        {on ? <DetailArret d={detail}/> : null}
        {on ? <Pourquoi attrs={{ 'data-tout-pourquoi': '' }}>{tr('arret.pourquoi')}</Pourquoi> : null}
      </section>
    );
  }
  return (
    <div className="vrm-gestes-auto is-panneau" data-tout-etat={on ? 'arrete' : 'marche'} data-gestes-etat={on ? 'arrete' : 'marche'}>
      <BasculeGestes arrete={on} onBasculer={() => poser(!on)} attrs={{ 'data-tout-bouton': on ? 'reprendre' : 'arreter' }}
        titre={<b className="vrm-ga-titre">{tr(on ? 'disc.tout.titre' : 'disc.tout.interrupteur')}</b>}
        ligne={<span className="vrm-ga-ligne">{tr(on ? 'disc.tout.arreteLigne' : 'disc.tout.marche')}</span>}/>
      {on ? <DetailArret d={detail}/> : null}
    </div>
  );
}

const MOTS_CARNET = [['n403', 'refus 403', 'refus 403'], ['n429', 'refus 429', 'refus 429'], ['pauses', 'pause', 'pauses'], ['captchas', 'vérification', 'vérifications'], ['prudences', 'prudence', 'prudences']];
function LigneCarnet({ c }) {
  if (c === undefined) return <span className="vrm-disc-carnet is-passu">…</span>;
  if (c === null) return <span className="vrm-disc-carnet is-passu" data-carnet="pas-su">{tr('r20.disc.pasDit')}</span>;
  if (!c.total) return <span className="vrm-disc-carnet" data-carnet="0">{tr('r20.disc.sansFrein')}</span>;
  return (
    <span className="vrm-disc-carnet is-geste" data-carnet={c.total}>
      {MOTS_CARNET.filter(([sorte]) => c[sorte]).map(([sorte, un, plusieurs]) => <span key={sorte} data-carnet-sorte={sorte}>{c[sorte]} {c[sorte] > 1 ? plusieurs : un}</span>)}
      {c.dernier ? <span className="vrm-disc-dernier">dernier {new Date(c.dernier).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })} {heureFr(c.dernier)}</span> : null}
    </span>
  );
}

// Un champ nombre enregistré en quittant le champ (ou sur Entrée).
function ChampNombre({ libelle, valeur, verifier, enregistrer, data }) {
  const [texte, setTexte] = React.useState(String(valeur));
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { setTexte(String(valeur)); }, [valeur]);
  const tape = verifier(texte);
  const ok = () => { if (tape.ok && tape.valeur !== valeur) { enregistrer(tape.valeur); setMsg('Enregistré'); } };
  return (
    <>
      <label className="vrm-disc-champ">
        <span>{libelle}</span>
        <input inputMode="numeric" value={texte} aria-invalid={tape.ok ? undefined : 'true'} {...data}
          onChange={(e) => { setTexte(e.target.value.replace(/[^0-9]/g, '').slice(0, 4)); setMsg(''); }} onBlur={ok}
          onKeyDown={(e) => { if (e.key === 'Enter') ok(); }} />
      </label>
      {!tape.ok ? <p className="vrm-disc-note" role="alert">{tape.erreur}</p> : msg ? <p className="vrm-disc-note">{msg}</p> : null}
    </>
  );
}

export function PanneauDiscretion({ uids = [], nomCompte = () => null }) {
  const liste = [...new Set((uids || []).map(String).filter((u) => /^\d{1,20}$/.test(u)))];
  const [rows, maintenant] = useLignesActions('', liste.length > 0);
  const [reg, ecrire] = useReglageDiscretion();
  const poser = (patch) => ecrire({ ...brutDiscretion(), ...patch });
  // (31 déc., v20-reglages) Un compte qui a SA cadence (panneau de l'extension) ne suit pas les nombres ci-dessus : dit sous son nom.
  const cadences = load('vinted_cadence', null);
  const propre = (u) => {
    const c = cadences && cadences.comptes && cadences.comptes[u];
    if (!c || typeof c !== 'object') return '';
    const l = [c.parJour ? tr('r20.disc.pJour', { n: c.parJour }) : '', c.favorisHeure ? tr('r20.disc.pFav', { n: c.favorisHeure }) : ''].filter(Boolean);
    return l.length ? tr('r20.disc.propre', { quoi: l.join(', ') }) : '';
  };
  // (31 déc., v19-extfeuille) Les comptes dont l'extension n'a encore RIEN dit (ni jauge, ni carnet) : la même phrase, une fois pour
  // tous (à partir de deux), leurs noms dessous. Un compte arrêté, ou qui a un chiffre, garde sa ligne.
  const dits = rows === undefined ? [] : liste.filter((u) => jaugeDuCompte(rows, u, maintenant) === null && carnetDuCompte(rows, u, maintenant) === null);
  const muets = dits.length > 1 ? dits : [];
  return (
    <div className="vrm-disc" data-discretion="" data-discretion-parjour={reg.parJour}>
      <ToutArreter rows={rows} />
      <div className="vrm-disc-reglage">
        <ChampNombre libelle={tr('ta17.d.actionsJour')} valeur={reg.parJour} verifier={parJourTape} data={{ 'data-discretion-champ': '' }}
          enregistrer={(n) => poser({ parJour: n })} />
        <ChampNombre libelle={tr('r20.disc.favH')} valeur={reg.parHeure.favori} verifier={(t) => parHeureTape(t, PAR_HEURE_FAVORI_MAX)} data={{ 'data-discretion-parheure': 'favori' }}
          enregistrer={(n) => poser({ parHeure: { ...reg.parHeure, favori: n } })} />
        <ChampNombre libelle={tr('ta17.d.reponsesHeure')} valeur={reg.parHeure.offre} verifier={parHeureTape} data={{ 'data-discretion-parheure': 'offre' }}
          enregistrer={(n) => poser({ parHeure: { ...reg.parHeure, offre: n } })} />
        <p className="vrm-disc-note">{tr('r20.disc.defaut', { j: PAR_JOUR_DEFAUT, h: PAR_HEURE_SORTE_DEFAUT })}</p>
      </div>
      {liste.filter((u) => !muets.includes(u)).map((u) => {
        const j = rows === undefined ? undefined : jaugeDuCompte(rows, u, maintenant);
        const t = j ? texteJauge(j) : null;
        const c = rows === undefined ? undefined : carnetDuCompte(rows, u, maintenant);
        return (
          <div key={u} className="vrm-disc-compte" data-discretion-compte={u}>
            <div className="vrm-disc-tete">
              <span className="vrm-disc-nom">{nomCompte(u) || `compte ${u}`}</span>
              <b className="vrm-disc-jour" data-discretion-jour={j && j.nJour != null ? `${j.nJour}/${j.maxJour}` : 'pas-su'}>{t && t.jour ? t.jour : '—'}</b>
            </div>
            {propre(u) ? <p className="vrm-disc-note" data-discretion-propre={u}>{propre(u)}</p> : null}
            {j && j.montee ? <p className="vrm-disc-note" data-discretion-montee={j.montee}>Compte neuf : {j.montee} actions/heure cette semaine.</p> : null}
            {j && j.captcha ? <AlerteVerification uid={u} captcha={j.captcha} arret={j.arret || 'captcha'} /> : null}
            <LigneCarnet c={c} />
          </div>
        );
      })}
      {muets.length ? <details className="vrm-disc-compte" data-discretion-muets={String(muets.length)}>
        <summary className="vrm-disc-note" style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer' }}>{tr('voy.disc.muets', { n: muets.length })}</summary>
        <p className="vrm-disc-note vrm-sensible">{muets.map((u) => nomCompte(u) || `compte ${u}`).join(' · ')}</p>
      </details> : null}
      {liste.length ? <p className="vrm-disc-pied">{tr('r20.disc.pied')}</p> : null}
    </div>
  );
}
export { PAR_JOUR_MIN, PAR_JOUR_MAX };

// Ma journée : « Tout est arrêté » et une ligne ambre par compte arrêté (tant qu'il n'a pas repris).
export default function AlertesVerificationJournee() {
  const [rows, maintenant] = useLignesActions('', true);
  const dansFeuille = useComptesFeuille();   // (23 nov.) la modération d'un compte expliquée dans la feuille des annonces disparues : pas deux fois
  if (!Array.isArray(rows)) return null;   // on lit, ou pas su : rien n'est affirmé
  const uids = [...new Set(rows.map((r) => (/^actions_compte_(\d{1,20})_[0-9a-f]{16}$/.exec(String((r && r.id) || '')) || [])[1]).filter(Boolean))];
  const avec = uids.map((u) => ({ u, j: jaugeDuCompte(rows, u, maintenant) })).filter((x) => x.j && x.j.captcha);
  return (
    <div data-verifications-journee={avec.length}>
      <ToutArreter rows={rows} variante="alerte" />
      {avec.filter((x) => !((x.j.arret || 'captcha') === 'moderation' && dansFeuille(x.u))).map((x) => <AlerteVerification key={x.u} uid={x.u} captcha={x.j.captcha} arret={x.j.arret || 'captcha'} />)}
    </div>
  );
}
// (23 nov.) Dans la feuille des annonces disparues d'Aujourd'hui (src/AlerteModeration.jsx) : la pause « Vinted a modéré ce
// compte » de CE compte et son « Reprendre » (le même geste, `avecReprise`) — rien si ce compte n'est pas arrêté pour modération.
export function ArretModerationCompte({ uid }) {
  const [rows, maintenant] = useLignesActions('', true);
  if (!Array.isArray(rows)) return null;
  const j = jaugeDuCompte(rows, String(uid || ''), maintenant);
  if (!j || !j.captcha || (j.arret || 'captcha') !== 'moderation') return null;
  return <AlerteVerification uid={uid} captcha={j.captcha} arret="moderation"/>;
}
