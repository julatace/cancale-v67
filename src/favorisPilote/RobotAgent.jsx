// ── src/favorisPilote/RobotAgent.jsx — CE QUE FAIT L'AGENT DES FAVORIS, DIT DANS VRM (15 déc., ext. 5.651 `robotfavoris`) ──
// Julien (15 déc.) : « il faut que ça prévienne… sinon on ne sait pas trop ce que fait l'extension… il faut vraiment que tout
// soit clair, parfait, net, précis. » La MÊME phrase que le petit robot de vinted.fr : la série du compte, publiée par
// l'extension dans sa présence (`agentFavoris`, lue par `adistPresence`), mise en mots par la règle partagée
// (src/robotFavoris.js : `rfLue`, `rfPhrases`) et traduite par `tr('robotfav.*')`. Aucune série publiée ⇒ rien n'est dit
// (« pas su » ne vaut pas « rien ») ; deux navigateurs ⇒ la série la plus fraîche.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { rfLue, rfPhrases, rfDans } from '../robotFavoris.js';
// (29 déc., robot-anim) la série se VOIT avancer : « 3 sur 15 » qui roule, la part faite, la coche à la fin (des nombres de la série).
import { BandeEtape } from '../natif/Mouvement.jsx';

// La série la plus fraîche de CE compte parmi les présences (null : aucune publiée).
export function serieAgentDe(presences, uid) {
  if (!Array.isArray(presences) || !uid) return null;
  let s = null;
  for (const p of presences) {
    for (const x of (p && Array.isArray(p.agentFavoris) ? p.agentFavoris : [])) {
      if (!x || String(x.uid) !== String(uid)) continue;
      const l = rfLue(x.serie);
      if (l && (!s || l.at > s.at)) s = l;
    }
  }
  return s;
}
// Une phrase { cle, v } dans la langue de l'écran ; l'heure de reprise (`h`, ms) : « 14:05 » aujourd'hui, « mar. 08:00 » sinon.
export function texteRobot(p, maintenant = Date.now()) {
  if (!p || !p.cle) return '';
  const v = { ...(p.v || {}) };
  if (v.h != null) {
    const d = new Date(Number(v.h));
    if (!Number.isFinite(d.getTime())) return '';
    const auj = new Date(maintenant).toDateString() === d.toDateString();
    try { v.h = new Intl.DateTimeFormat(localeCourante(), auj ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(d); } catch (_) { v.h = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
  }
  if (v.d != null) { const m = rfDans(v.d, maintenant); if (m == null) return ''; v.d = m; }   // l'heure prévue du 1er message ⇒ « dans N min »
  return tr('robotfav.' + p.cle, v);
}

export default function RobotAgent({ presences, uid, Icon }) {
  const s = serieAgentDe(presences, uid);
  const ph = s ? (rfPhrases(s, Date.now()) || []).map((p) => texteRobot(p)).filter(Boolean) : [];
  if (!s || !ph.length) return null;
  return (
    <p className="vfp-robot" role="status" aria-live="polite" data-fp-robot={s.etat} data-fp-robot-code={s.code || undefined} data-fp-robot-n={s.n}>
      <span className="vfp-robot-ic" aria-hidden="true">{Icon ? <Icon name="automatique" size={16}/> : null}</span>
      <span className="vfp-robot-t"><b>{ph[0]}</b>{ph[1] ? <small>{ph[1]}</small> : null}
        {s.total > 0 && (s.etat === 'cours' || s.etat === 'fini') ? <BandeEtape sansNom fait={s.faits} total={s.total} fini={s.etat === 'fini'} attrs={{ 'data-fp-robot-bande': `${s.faits}/${s.total}` }}/> : null}</span>
    </p>
  );
}
