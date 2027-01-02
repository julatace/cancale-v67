// ── src/favorisPilote/AvanceFavoris.jsx — OÙ EN SONT LES FAVORIS AUTOMATIQUES (27 déc.) ──
// Julien : « une vraie barre de progression ». Trois nombres (envoyés, relus chez Vinted ; à venir ; écartés), la barre, puis QUI est
// le prochain — ou POURQUOI c'est arrêté, avec « Reprendre » quand c'est lui qui a arrêté. Même règle que l'extension (favorisAvance.js).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { reprendreTout } from '../Discretion.jsx';

// (31 déc.) UN seul format d'heure dans l'écran des favoris : « 21:53 » (la rangée, la ligne d'état, les derniers envois).
const h = (t) => { try { return new Intl.DateTimeFormat(localeCourante(), { hour: '2-digit', minute: '2-digit' }).format(new Date(t)); } catch (_) { return ''; } };
const aH = (t, m) => { if (!(Number(t) > 0)) return ''; const d = new Date(Number(t)); if (d.toDateString() === new Date(m).toDateString()) return tr('favav.a_h', { h: h(t) });
  return tr('favav.a_hj', { j: new Intl.DateTimeFormat(localeCourante(), Math.abs(m - d) < 6 * 864e5 ? { weekday: 'long' } : { day: 'numeric', month: 'short' }).format(d), h: h(t) }); };
const dans = (ms) => { const s = Math.max(1, Math.round(ms / 1000)); if (s < 60) return s + ' s'; const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
const mot = (k, v) => tr('favav.' + k, v);   // une clé choisie par un code fermé (raison, arrêt)
const VERDICTS = { oui_h: 'favav.v_oui_h', oui_0: 'favav.v_oui_0', tri: 'favav.tri', occupe: 'favav.occupe', veille: 'favav.v_veille', non: 'favav.v_non', apres_repub: 'favav.apres_repub' };
const SEULS = ['vinted', 'heure', 'jour', 'horaires', 'reseau', 'serveur', 'attente'];
function motsArret(a, m) {
  const c = a.code, quand = c === 'endormi' ? (a.depuis ? h(a.depuis) : '') : aH(a.depuis, m);
  if ((c === 'heure' || c === 'jour') && a.max > 0) return { t: mot(`a_${c}_${a.sur === 'actions' ? 'actions' : 'favoris'}`, { n: a.max }), g: a.jusqua ? tr('favav.g_h', { h: aH(a.jusqua, m) }) : tr('favav.g_seul') };
  return { t: mot(['tout', 'pause', 'endormi'].includes(c) && quand ? `a_${c}_h` : `a_${c}`, { h: quand }), g: SEULS.includes(c) ? (a.jusqua ? tr('favav.g_h', { h: aH(a.jusqua, m) }) : tr('favav.g_seul')) : c === 'passu' ? '' : mot('g_' + c) };
}
// (31 déc., favoris-iphone) LA MÊME réponse en une ligne, pour le haut de l'onglet Favoris au téléphone : le verdict et l'heure, ou la
// raison de l'arrêt. `geste(onReprendre)` : ce que fait « Reprendre » (null : rien à toucher ici).
export function resumeAvance(a, maintenant) {
  const m = Math.max(Number(maintenant) || 0, Date.now());
  if (a.etat === 'arret' || a.etat === 'passu') return { texte: motsArret(a, m).t, geste: a.geste === 'reprendre' ? (f) => f : a.geste === 'reprendre_tout' ? () => () => reprendreTout(a.depuis) : null };
  const at = a.prochain && a.prochain.at > m ? a.prochain.at : 0;
  return { texte: a.prochain ? (at ? tr('vfi.auto.part', { quand: aH(at, m) }) : tr('vfi.auto.maintenant')) : tr(a.code === 'tri' ? 'vfi.auto.tri' : a.code === 'apres_repub' ? 'favav.apres_repub' : a.code === 'occupe' ? 'vfi.auto.occupe' : 'vfi.auto.veille'), geste: null };
}
// (1er janv. 2027) `tuiles` : dans la carte « Envoi automatique » (EnvoiAuto.jsx), ses cinq nombres prennent la place des trois d'ici ; le nom
// est déjà dit par la carte, et les écartés se comptent sur la ligne qui les explique.
export default function AvanceFavoris({ avance: a, maintenant, onReprendre, tuiles = null }) {
  const [vol, setVol] = React.useState(false);
  const [, battre] = React.useState(0);
  const at = a && a.prochain && a.prochain.at > 0 ? a.prochain.at : 0;
  React.useEffect(() => { if (!at) return undefined; const t = setInterval(() => battre((n) => n + 1), 1000); return () => clearInterval(t); }, [at]);
  if (!a) return null;
  const m = Math.max(Number(maintenant) || 0, Date.now()), p = a.etat !== 'arret' && a.prochain ? a.prochain : null, x = p || a.etat === 'marche' ? null : motsArret(a, m);
  // La réponse : oui (un message est prévu, avec son heure), le tri en cours, rien de nouveau, ton envoi d'abord, ou non (la raison suit).
  const verdict = p ? (at > m ? 'oui_h' : 'oui_0') : a.etat === 'marche' ? (a.code === 'tri' ? 'tri' : a.code === 'occupe' || a.code === 'apres_repub' ? a.code : 'veille') : 'non';
  const geste = a.geste === 'reprendre' ? onReprendre : a.geste === 'reprendre_tout' ? () => reprendreTout(a.depuis) : null;
  const toucher = async () => { if (vol || !geste) return; setVol(true); try { await geste(); } finally { setVol(false); } };
  return (
    <section className={tuiles ? 'vav is-dans' : 'vav'} data-vav={a.etat} data-vav-code={a.code} aria-label={tr('favav.titre')}>
      {tuiles ? null : <h3 className="vav-h">{tr('favav.titre')}</h3>}
      {/* 28 déc. (Julien : « je sais pas si les messages favoris vont partir ») : LA réponse, en une ligne, avant tout le reste. */}
      <p className="vav-oui" role="status" aria-live="polite" data-vav-verdict={verdict}>{tr(VERDICTS[verdict], { h: at > m ? aH(at, m) : '' })}</p>
      {tuiles ? null : <div className="vav-n">
        {[['envoyes', a.envoyes], ['avenir', a.avenir], ['ecartes', a.ecartes]].map(([k, v]) => <div key={k}><b data-vav-n={k}>{v == null ? '—' : v}</b><small>{mot((k === 'ecartes' && v === 1 ? 'ecartes_1' : k))}</small></div>)}
      </div>}
      <div className="vav-b" role="progressbar" aria-valuemin={0} aria-valuemax={a.total || 1} aria-valuenow={a.envoyes} aria-valuetext={tr('favav.barre', { f: a.envoyes, n: a.total })} aria-label={tr('favav.titre')}><i style={{ width: a.pct + '%' }}/></div>
      {p ? <div className="vav-p" data-vav-prochain=""><span><small>{tr(a.ia ? 'favav.ia_ecrit' : 'favav.prochain')}</small> <b>{p.nom || '—'}</b>{p.titre ? <em>{p.titre}</em> : null}</span><span className="vav-t">{at > m ? tr('favav.dans', { d: dans(at - m) }) : tr('favav.maintenant')}</span></div>
        : x ? <div className="vav-p" role="status" data-vav-arret={a.code}><span className="vav-a"><b>{x.t}</b>{x.g ? <small>{x.g}</small> : null}</span>{geste ? <button type="button" className="sb-touche" disabled={vol} data-vav-reprendre={a.geste} onClick={toucher}>{tr('favav.reprendre')}</button> : null}</div>
          : a.code === 'tri' ? <div className="vav-p" data-vav-attend="tri"><span className="vav-a"><small>{tr('favav.g_tri')}</small></span></div> : null}
      {tuiles}
      {!tuiles && a.derniers && a.derniers.length ? <div className="vav-d" data-vav-derniers={a.derniers.length}><small>{tr('favav.derniers')}</small><ul>{a.derniers.map((y) => <li key={y.at}><b>{y.nom || '—'}</b><span>{h(y.at)}</span></li>)}</ul></div> : null}
      {a.verifier ? <p className="vav-v">{tr('favav.verifier', { n: a.verifier })}</p> : null}
      {a.sautes && a.sautes.length ? <details className="vav-e"><summary>{tr('favav.pourquoi')}{tuiles ? <b data-vav-n="ecartes">{a.ecartes}</b> : null}</summary><ul>{a.sautes.map((y) => <li key={y.r}><span>{mot('r_' + y.r)}</span><b>{y.n}</b></li>)}</ul></details> : null}
    </section>
  );
}
