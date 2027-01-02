// ── src/activite/reprise.js — COMMENT ÇA REPART : le seul geste d'une action arrêtée ou qui l'attend (2 janv. 2027) ─────────
// Le geste vient de la règle (./serie.js, ./regle.js : `geste`), la porte `peutAgir` tient : pas la bonne page ouverte ⇒ « Ouvrir Vinted »
// et la raison, jamais un bouton qui ne ferait rien. « Reprendre » est celui du panneau (commande `serieReprendre`, ses gardes) ; tout
// arrêté ⇒ d'abord le chemin de « Reprendre » de la coque (poserArretTout). Sur un autre ordinateur : dit où, aucun bouton.
import React from 'react';
import { tr } from '../i18n/index.js';
import { vmrCmd, relireEtatExtBientot } from '../App.jsx';
import { poserArretTout } from '../useArretTout.jsx';
import { peutAgir } from '../agir/peutAgir.js';
import { texteRaison } from '../agir/Agir.jsx';

const CLE = 'vrm_act_masquees';   // CET appareil : ce qu'il a masqué (l'empreinte change ⇒ c'est redit)
export const lireMasquees = () => { try { const v = JSON.parse(localStorage.getItem(CLE) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } };
export function masquerAct(e) { if (!e) return; try { localStorage.setItem(CLE, JSON.stringify([...lireMasquees().filter((x) => x !== e), e].slice(-20))); } catch (_) {} try { window.dispatchEvent(new Event('vrm:act-masquee')); } catch (_) {} }
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };
const MOTS = { reprendre: 'direct.reprendre', vinted: 'act.g.vinted', favoris: 'act.g.favoris', extension: 'act.g.extension' };

export function gesteReprise(a, F) {
  if (!a || !a.geste) return null;
  if (a.geste === 'favoris') return { geste: 'favoris', ici: true, raison: '' };
  const tout = !!(F && F.toutArrete && F.toutArrete.on);
  if (!a.ici) return { geste: a.geste, ici: false, raison: '', tout };
  if (a.geste === 'reprendre') {
    const v = peutAgir({ ...F, toutArrete: null }, { site: 'vinted', compte: a.uid, geste: 'republier', par: 'panneau' });
    if (!v.ok) return { geste: v.geste === 'mettre-a-jour' || v.geste === 'brancher' ? 'extension' : 'vinted', ici: true, raison: texteRaison(v), tout };
  }
  return { geste: a.geste, ici: true, raison: '', tout };
}

export function useReprise(a, F) {
  const [vol, setVol] = React.useState(false), code = React.useRef('');
  const g = gesteReprise(a, F);
  if (!g) return null;
  const faire = async () => {
    if (vol) return true;
    code.current = '';
    if (g.geste === 'favoris') { aller('?tab=favoris'); return true; }
    if (g.geste === 'extension') { aller('?tab=extension'); return true; }
    setVol(true); let ok = false;
    try {
      if (g.geste === 'vinted') {
        const r = await vmrCmd({ cmd: 'vintedMontrer' }, 2500).catch(() => null);
        if (!(r && r.accepte)) window.open('https://www.vinted.fr/', '_blank', 'noopener');
        ok = true;
      } else {
        if (g.tout) await poserArretTout(false);
        const r = await vmrCmd({ cmd: 'serieReprendre', confirme: true, serie: a.serie }, 12000).catch(() => null);
        code.current = (r && r.code) || ''; ok = !!(r && r.accepte) || (g.tout && code.current === 'rien');
      }
    } catch (_) { ok = false; }
    setVol(false); relireEtatExtBientot();
    return ok;
  };
  return { ...g, mot: tr(MOTS[g.geste]), vol, faire, code: () => code.current };
}
