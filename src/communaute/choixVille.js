// ── CHERCHER ET CHOISIR SA VILLE (extrait de Communaute.jsx le 26 déc. : la feuille « Activer ma position » et l'étape
// d'un nouveau compte partagent la même recherche). Seul un NOM tapé part ; « Me localiser » PROPOSE une ville, rien n'est gardé.
import { useEffect, useRef, useState } from 'react';
import { tr } from '../i18n/index.js';

const pasSu = () => tr('cmc.pasSu');
// Repli : si le serveur ne joint aucune source de villes, le navigateur
// interroge lui-même la Base Adresse Nationale (communes de France, CORS
// ouvert). Seul un NOM tapé part, jamais une position.
const arr05 = (x) => Math.round(Number(x) * 20) / 20;
async function villesDirectes(q) {
  try {
    const r = await fetch(`https://api-adresse.data.gouv.fr/search/?q=${encodeURIComponent(q)}&type=municipality&autocomplete=1&limit=6`);
    if (!r.ok) return null;
    const j = await r.json();
    return (Array.isArray(j.features) ? j.features : []).map((f) => {
      const p = f.properties || {}, c = (f.geometry && f.geometry.coordinates) || [];
      return { nom: p.city || p.name, pays: 'FR', region: String(p.context || '').split(',').slice(1).map((x) => x.trim()).join(', '), lat: arr05(c[1]), lon: arr05(c[0]) };
    }).filter((v) => v.nom && Number.isFinite(v.lat) && Number.isFinite(v.lon));
  } catch (_) { return null; }
}

export function useChoixVille(api, villeInitiale = '') {
  const [q, setQ] = useState(villeInitiale);
  const [villes, setVilles] = useState(null), [choix, setChoix] = useState(null);
  const [msg, setMsg] = useState(''), [occupe, setOccupe] = useState(false), [cherche, setCherche] = useState(false);
  const seqVille = useRef(0);
  const chercher = async (e, discret) => {
    e && e.preventDefault(); if (!discret) setMsg(''); setChoix(null);
    const t = q.trim();
    if (t.length < 2) { if (!discret) setMsg(tr('l13.cm.deuxLettres')); return; }
    const n = ++seqVille.current;
    setCherche(true);
    let r = await api({ action: 'ville', q: t });
    if (!r.ok) { const d = await villesDirectes(t); if (d) r = { ok: true, villes: d }; }
    if (n !== seqVille.current) return;
    setCherche(false);
    if (!r.ok || !Array.isArray(r.villes)) { setVilles(null); setMsg(r.message || pasSu()); return; }
    setMsg('');
    setVilles(r.villes); if (!r.villes.length) setMsg(tr('l13.cm.aucuneVille'));
  };
  // Les villes se proposent pendant la frappe (après une courte pause).
  useEffect(() => {
    if (choix && choix.nom === q) return undefined;
    if (q.trim().length < 2) { setVilles(null); return undefined; }
    const id = setTimeout(() => chercher(null, true), 350);
    return () => clearTimeout(id);
  }, [q]);   // eslint-disable-line react-hooks/exhaustive-deps
  const localiser = () => {
    setMsg('');
    if (!navigator.geolocation) { setMsg(tr('l13.cm.pasGeoloc')); return; }
    setOccupe(true);
    navigator.geolocation.getCurrentPosition(async (p) => {
      // La position ne sert qu'à PROPOSER une ville ; elle n'est jamais enregistrée.
      const r = await api({ action: 'ville', lat: p.coords.latitude, lon: p.coords.longitude });
      setOccupe(false);
      if (!r.ok || !r.villes || !r.villes.length) { setMsg(r.message || tr('l13.cm.pasVilleIci')); return; }
      setVilles(r.villes); setChoix(r.villes[0]); setQ(r.villes[0].nom);
    }, () => { setOccupe(false); setMsg(tr('l13.cm.geolocRefusee')); }, { timeout: 10000, maximumAge: 600000 });
  };
  const taper = (v) => { setQ(v); setChoix(null); };
  const choisir = (v) => { setChoix(v); setQ(v.nom); };
  return { q, taper, villes, choix, choisir, chercher, localiser, cherche, occupe, setOccupe, msg, setMsg };
}
