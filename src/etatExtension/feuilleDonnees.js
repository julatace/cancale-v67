// ── src/etatExtension/feuilleDonnees.js — CE QUE LA FEUILLE LIT À SON OUVERTURE (31 déc. 2026, v19-extfeuille) ──────────────
// Trois petites lectures, à SON toucher seulement : les annonces de chaque compte (la règle d'Annonces), la vente la plus récente
// (trois dates par compte), les gestes gardés. Rien ne bouge pendant qu'on regarde : la feuille attend les lectures (au plus 10 s) ou
// part de la dernière connue sur CET appareil, pour CE compte VRM (hors ligne compris), et l'ordre des comptes est figé à l'ouverture.
import React from 'react';
import { AUTH, lireAnnoncesParCompte } from '../App.jsx';
import { REQUETE_VENTES_RECENTES, ventesRecentesDe, REQUETE_GARDES, gestesGardes } from './comptes.js';

const CLE = 'vrm_voyant_comptes';
const ATTENTE_MS = 10000, FRAIS_MS = 60000;
const moi = () => String((AUTH.user && AUTH.user.id) || '');
let memo = null;   // { owner, at, annonces, ventes }
function garde() {
  if (memo && memo.owner === moi()) return memo;
  try { const v = JSON.parse(localStorage.getItem(CLE) || 'null'); return v && moi() && v.owner === moi() ? v : null; } catch (_) { return null; }
}
const lire = async (base, entetes, q) => { try { const r = await fetch(`${base}/${q}`, { headers: typeof entetes === 'function' ? entetes() : entetes || {}, cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (_) { return null; } };

export function useDonneesFeuille({ base, entetes, uids }) {
  const [infos, setInfos] = React.useState(garde);
  const [rows, setRows] = React.useState(undefined);
  const [fini, setFini] = React.useState(false);
  const cle = uids.join(',');
  React.useEffect(() => {
    let mort = false; const o = moi();
    const g = garde();
    const comptes = async () => {
      if (!cle) { if (!mort) setInfos((x) => x || { annonces: null, ventes: null }); return; }
      if (g && Date.now() - g.at < FRAIS_MS) return;
      const [annonces, v] = await Promise.all([lireAnnoncesParCompte(cle.split(',')).catch(() => null), lire(base, entetes, REQUETE_VENTES_RECENTES)]);
      const ventes = ventesRecentesDe(v);
      if (o !== moi()) return;
      // Une lecture ratée ne fait pas oublier la dernière réussie.
      const n = { owner: o, at: annonces && ventes ? Date.now() : (g && g.at) || 0, annonces: annonces || (g && g.annonces) || null, ventes: ventes || (g && g.ventes) || null };
      if (annonces || ventes) { memo = n; try { localStorage.setItem(CLE, JSON.stringify(n)); } catch (_) {} }
      if (!mort) setInfos(n);
    };
    comptes();
    const t = setTimeout(() => { if (!mort) setFini(true); }, ATTENTE_MS);
    return () => { mort = true; clearTimeout(t); };
  }, [cle, base, entetes]);
  React.useEffect(() => {
    let mort = false, t = null;
    const go = () => lire(base, entetes, REQUETE_GARDES).then((r) => { if (!mort) setRows((x) => (Array.isArray(r) ? r : Array.isArray(x) ? x : null)); });
    go();
    const f = (e) => { if (/^cmd_(dist|prix)_/.test(String((e && e.detail && e.detail.id) || '')) && !t) t = setTimeout(() => { t = null; go(); }, 400); };
    window.addEventListener('vrm:ligne', f);
    return () => { mort = true; if (t) clearTimeout(t); window.removeEventListener('vrm:ligne', f); };
  }, [base, entetes]);
  return { infos: infos || (fini ? { annonces: null, ventes: null } : undefined), gardes: rows === undefined ? (fini ? null : undefined) : gestesGardes(rows), fini };
}
