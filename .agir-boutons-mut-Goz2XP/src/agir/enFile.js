// ── src/agir/enFile.js — « En file · part quand l'ordinateur est ouvert » (18 déc. 2026, lot publier-relier-gestes n°3) ──────
// Audit d'usage (18 déc.) : « Publier » Leboncoin depuis la fiche déposait UNE commande dans la file « À distance »
// (`cmd_dist_*`, geste `publier`, site `leboncoin`) ; le message « Parti vers ton ordinateur » s'effaçait en 2 s et la fiche
// redisait « Publier » — un second toucher pouvait redemander la même chose. Ici, l'état est LU dans la vraie file (projection
// scalaire `meta->>`, jamais `select=data`, §4.4) : une commande qui attend (ou que l'ordinateur a prise) pour CETTE annonce
// Vinted (sa clé `leboncoin:{compte}:publier:{id}`, src/aDistance.js) ⇒ « En file », le bouton éteint. Jamais deviné : une
// lecture ratée rend `null` (pas su ⇒ rien n'est dit, le bouton reste comme avant) ; en cours ⇒ `undefined`.
import React from 'react';
import { signalFrais } from '../aDistance.js';

export const GESTE_FILE = { leboncoin: 'publier' };

// Pur : les lignes lues (id, etat, cle, demandeLe, expire) ⇒ { [idAnnonce]: 'attente' | 'pris' } pour les ids donnés.
// Une commande périmée (au-delà de `expire`) n'est plus « en file ». Une commande prise reste « pris » (l'ordinateur la fait).
export function enFileDe(lignes, { site = 'leboncoin', ids = [], maintenant = Date.now() } = {}) {
  const out = {};
  if (!Array.isArray(lignes)) return null;
  const voulus = new Set((ids || []).map((x) => String(x)).filter(Boolean));
  const geste = GESTE_FILE[site];
  if (!geste) return out;
  for (const l of lignes) {
    if (!l || !/^cmd_dist_[a-z0-9]{8,40}$/.test(String(l.id || ''))) continue;
    const etat = String(l.etat || '');
    if (etat !== 'attente' && etat !== 'pris') continue;
    const exp = Number(l.expire);
    if (etat === 'attente' && Number.isFinite(exp) && exp > 0 && maintenant > exp) continue;
    const m = /^([a-z]+):[^:]*:([a-z]+):(.+)$/.exec(String(l.cle || ''));
    if (!m || m[1] !== site || m[2] !== geste) continue;
    const id = m[3];
    if (!voulus.has(id)) continue;
    if (out[id] !== 'pris') out[id] = etat;
  }
  return out;
}

// Le crochet : relu au montage, à chaque commande signalée (`vrm:ligne` d'une ligne `cmd_dist_*`, `vrm:agir-envoye`) et
// toutes les 20 s tant que quelque chose attend. `base` / `entetes` : l'adresse REST et les en-têtes de la session (l'app).
export function useEnFile({ site = 'leboncoin', ids = [], base = '', entetes = null } = {}) {
  const cle = (ids || []).map(String).filter(Boolean).sort().join(',');
  const [v, setV] = React.useState(undefined);
  const lire = React.useCallback(() => {
    if (!cle || !base || typeof entetes !== 'function') { setV(cle ? null : {}); return; }
    const geste = GESTE_FILE[site]; if (!geste) { setV({}); return; }
    let sig; try { sig = signalFrais(); } catch (_) { sig = undefined; }
    fetch(`${base}/app_data?id=like.cmd_dist_*&meta->>site=eq.${encodeURIComponent(site)}&meta->>geste=eq.${geste}&meta->>etat=in.(attente,pris)&select=id,etat:meta->>etat,cle:meta->>cle,demandeLe:meta->>demandeLe,expire:meta->>expire&order=id.desc&limit=80`,
      { headers: entetes(), cache: 'no-store', ...(sig ? { signal: sig } : {}) })
      .then((r) => (r && r.ok ? r.json() : null))
      .then((x) => setV(enFileDe(Array.isArray(x) ? x : null, { site, ids: cle.split(',') })))
      .catch(() => setV(null));
  }, [cle, site, base, entetes]);
  React.useEffect(() => { lire(); }, [lire]);
  React.useEffect(() => {
    let t = null;
    const plusTard = () => { if (!t) t = setTimeout(() => { t = null; lire(); }, 400); };
    const f = (e) => { const id = String((e && e.detail && e.detail.id) || ''); if (id.startsWith('cmd_dist_')) plusTard(); };
    window.addEventListener('vrm:ligne', f);
    window.addEventListener('vrm:agir-envoye', plusTard);
    return () => { window.removeEventListener('vrm:ligne', f); window.removeEventListener('vrm:agir-envoye', plusTard); if (t) clearTimeout(t); };
  }, [lire]);
  const attend = v && Object.keys(v).length > 0;
  React.useEffect(() => { if (!attend) return undefined; const i = setInterval(lire, 20000); return () => clearInterval(i); }, [attend, lire]);
  return v;
}
