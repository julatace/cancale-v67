// ── LA BOÎTE E-MAIL EST-ELLE RELIÉE ? Les lectures du conseiller (15 déc. 2026) ──────────────────────────────────────────
// Deux lectures de toujours, aucune nouvelle requête lourde (jamais `select=data`) :
//   · les adresses et leur preuve : `/api/email-rattacher?mode=preuves` (la route de Paramètres → E-mails et des Premiers pas),
//     gardée 2 min, une seule en vol ; une lecture ratée (`null`) n'est pas gardée ;
//   · la réception par compte : `useEtatEmailsComptes` (App.jsx, la règle des comptes muets, scalaire, déjà partagée).
// Trois états partout : `undefined` on lit · `null` pas su · lu.
import React from 'react';
import { useEtatEmailsComptes, enTeteSession } from '../App.jsx';
import { boiteReliee } from './regle.js';

const memo = { t: 0, v: undefined, p: null };
export function lirePreuvesBoite() {
  if (memo.v != null && Date.now() - memo.t < 120e3) return Promise.resolve(memo.v);
  if (memo.p) return memo.p;
  memo.p = (async () => {
    try {
      const r = await fetch('/api/email-rattacher?mode=preuves', { headers: { ...enTeteSession() }, cache: 'no-store' });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.ok ? j : null;
    } catch (_) { return null; }
  })().then((v) => { memo.p = null; if (v != null) { memo.v = v; memo.t = Date.now(); } return v; });
  return memo.p;
}

export function useBoiteRecus(comptes, actif = true) {
  const [preuves, setPreuves] = React.useState(() => (memo.v != null && Date.now() - memo.t < 120e3 ? memo.v : undefined));
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    lirePreuvesBoite().then((v) => { if (!mort) setPreuves(v); });
    return () => { mort = true; };
  }, [actif]);
  const emails = useEtatEmailsComptes(comptes, actif);
  const boite = React.useMemo(() => boiteReliee({ preuves, emails }), [preuves, emails]);
  return { boite, emails, preuves };
}
