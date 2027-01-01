// ── src/etatExtension/relus.js — « Relu il y a 12 min », compte par compte (21 déc., niveau Revolut) ───────────────────────
// Julien (21 déc.) : la ligne des comptes d'Annonces (« pseudo Relu il y a 6 j · pseudo Relu il y a 87 j · … ») est « écrite de
// manière bizarre » ; il veut les comptes « juste en mode avec les filtres ». La ligne quitte la page ; l'heure de lecture de chaque
// compte Vinted se dit, discrète, sous son nom dans la feuille « Comptes » (src/natif/FiltrePlateformes.jsx). MÊME règle que la ligne
// d'avant (`LigneRelusComptes`) : les captures lues du voyant (`useCapturesVoyant`, aucune lecture neuve), `etatVoyant`, « pas su » ⇒ rien.
import React from 'react';
import { tr } from '../i18n/index.js';
import { useFaitsAgir } from '../agir/porte.js';
import { ageTraduit } from '../fraicheurTextes.js';
import { etatVoyant } from './regle.js';
import { useCapturesVoyant } from './captures.js';

const comptesVinted = (F) => {
  const n = F && F.noms && typeof F.noms === 'object' ? F.noms : {};
  return Object.entries(n.vinted || {}).filter(([id]) => id).map(([id, nom]) => ({ site: 'vinted', id, nom: String(nom || '') }));
};
// (31 déc.) Rend Map(uid → heure de lecture en ms) des comptes Vinted LUS (la feuille « Filtres » ne dit que les lectures ANCIENNES).
export function useHeuresVinted() {
  const F = useFaitsAgir();
  const comptes = React.useMemo(() => comptesVinted(F), [F]);
  const caps = useCapturesVoyant({ base: '', comptes });
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60000); return () => clearInterval(t); }, []);
  return React.useMemo(() => {
    const m = new Map();
    if (!comptes.length) return m;
    const e = etatVoyant(F, { comptes, captures: caps === undefined ? undefined : caps ? caps.lus : null, maintenant });
    for (const c of e.comptes) if (Number(c.lu) > 0) m.set(String(c.id), Number(c.lu));
    return m;
  }, [F, comptes, caps, maintenant]);
}

// Rend Map(uid → « Relu il y a 12 min ») des comptes Vinted LUS ; vide tant que rien n'est su.
export function useRelusVinted() {
  const h = useHeuresVinted();
  return React.useMemo(() => new Map([...h].map(([id, lu]) => [id, tr('voy.relu', { quand: ageTraduit(lu, Date.now()) })])), [h]);
}
