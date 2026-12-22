// ── src/natif/Donut.jsx — UN camembert en anneau, partagé (16 déc. 2026, lot achats-journee) ───────────────────────────────────
// Julien : « une répartition en camembert », « pareil camembert pour les marques ». Le contrat (le même que l'anneau des points
// relais) : le total au centre ; au plus 5 parts + « Autres » (la règle de l'appelant les a déjà rangées par taille) ; la première
// part part de midi, dans le sens des aiguilles ; 2 px de fond entre deux parts ; légende dessous (nom, nombre, %) ; toucher une
// part ou sa ligne la met en avant (les autres s'effacent), retoucher l'enlève. Couleurs : les marches de l'ardoise (`--n-donut-*`,
// src/natif/donut.css), jamais orange, violet ni rouge ; « Autres » et « non renseignée » en gris neutre ; clair et sombre.
// Une VUE : aucune règle ici. parts = [{ k, nom, v, pct, n, neutre? }].
import React from 'react';
import './donut.css';

const R = 45, EP = 8, TOUR = 2 * Math.PI * R;   // viewBox 100 × 100

// (21 déc., lot porte-entete-argent) Facultatifs, sans effet pour les appelants d'avant : `choisie` + `onChoisir` (la part
// choisie tenue par l'appelant : Argent liste SES ventes, la carte met SON pays en avant) ; `gamme` ('nuit' : les marches les
// plus foncées de l'ardoise) ; une 6ᵉ marche ; `pct: null` (une part négative du bénéfice) n'écrit pas de pourcentage.
export default function Donut({ parts = [], centre = '', sousCentre = '', valeurDe = (p) => String(p.n), libelle = '', attrs = null, choisie: choisieTenue, onChoisir = null, gamme = '' }) {
  const [choisieLocale, setChoisieLocale] = React.useState(null);
  const tenue = choisieTenue !== undefined;
  const choisie = tenue ? choisieTenue : choisieLocale;
  const setChoisie = (f) => { const k = f(choisie); if (!tenue) setChoisieLocale(k); if (onChoisir) onChoisir(k); };
  const total = parts.reduce((t, p) => t + (p.v > 0 ? p.v : 0), 0);
  const vivantes = parts.filter((p) => p.v > 0);
  const ecart = vivantes.length > 1 ? 1.2 : 0;   // ≈ 2 px à 168 px
  let deja = 0;
  const arcs = total ? vivantes.map((p) => {
    const long = (p.v / total) * TOUR;
    const a = { p, debut: deja, long: Math.max(0.01, long - ecart) };
    deja += long; return a;
  }) : [];
  const ton = (p, i) => (p.neutre ? 'n' : String(Math.min(i, 5) + 1));
  const rangs = new Map(); let i = 0; for (const p of parts) { if (!p.neutre) rangs.set(p.k, i++); }
  const basculer = (k) => setChoisie((c) => (c === k ? null : k));
  return (
    <div className="n-donut" data-donut="" data-donut-gamme={gamme || undefined} data-donut-n={String(parts.length)} data-donut-choisie={choisie || ''} {...(attrs || {})}>
      <div className="n-donut-anneau">
        <svg viewBox="0 0 100 100" role="img" aria-label={libelle}>
          <circle cx="50" cy="50" r={R} className="n-donut-fond" strokeWidth={EP}/>
          {arcs.map(({ p, debut, long }) => (
            <circle key={p.k} cx="50" cy="50" r={R} strokeWidth={EP} className="n-donut-part" data-donut-ton={ton(p, rangs.get(p.k) || 0)}
              data-donut-part={p.k} data-donut-v={String(p.v)} data-donut-pct={String(p.pct)} data-donut-eteinte={choisie && choisie !== p.k ? '1' : undefined}
              strokeDasharray={`${long} ${TOUR - long}`} strokeDashoffset={-debut} transform="rotate(-90 50 50)"
              onClick={() => basculer(p.k)}/>
          ))}
        </svg>
        <div className="n-donut-centre" aria-hidden="true"><b>{centre}</b>{sousCentre ? <span>{sousCentre}</span> : null}</div>
      </div>
      <ul className="n-donut-legende">
        {parts.map((p) => (
          <li key={p.k}>
            <button type="button" className="n-donut-ligne" aria-pressed={choisie === p.k ? 'true' : 'false'} data-donut-ligne={p.k} data-donut-neutre={p.neutre ? '1' : undefined}
              data-donut-eteinte={choisie && choisie !== p.k ? '1' : undefined} onClick={() => basculer(p.k)}>
              <i className="n-donut-pastille" data-donut-ton={ton(p, rangs.get(p.k) || 0)} aria-hidden="true"/>
              <span className="n-donut-nom">{p.nom}</span>
              <span className="n-donut-val">{valeurDe(p)}</span>
              <span className="n-donut-pct">{p.pct == null ? '' : `${p.pct} %`}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
