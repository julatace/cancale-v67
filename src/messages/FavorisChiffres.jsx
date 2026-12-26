// ── src/messages/FavorisChiffres.jsx — LES CHIFFRES DES FAVORIS (26 déc., refonte des onglets) ─────────────────────────────────
// Julien : « que des statistiques, que des graphiques, que des données ». Trois cadres calculés sur les MÊMES personnes que la liste
// (`personnes`, src/favorisPilote/centre.js) : à écrire et déjà écrit, les favoris par jour (la date LUE, 14 jours), les articles les
// plus aimés (par IDENTIFIANT d'annonce, jamais par titre) ; toucher un article le cherche dans la liste. Rien de lu ⇒ rien.
import React from 'react';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { Vignette } from '../natif/Rangee.jsx';
import '../natif/refonte-onglets.css';

const JOURS = 14;
const minuit = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
// Un jour du calendrier par colonne (heure d'été comprise) : la date recule par `setDate`, jamais par 24 h.
export function favorisParJour(personnes, maintenant = Date.now()) {
  const L = Array.from({ length: JOURS }, (_, i) => { const d = new Date(maintenant); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (JOURS - 1 - i)); return { t: d.getTime(), n: 0 }; });
  const rang = new Map(L.map((x, i) => [x.t, i]));
  for (const x of personnes) { if (!x || !x.recu) continue; const i = rang.get(minuit(x.recu)); if (i != null) L[i].n += 1; }
  return L;
}
export function plusAimes(personnes, max = 3) {
  const m = new Map();
  for (const x of personnes) { if (!x || !x.itemId) continue; const g = m.get(x.itemId) || { itemId: x.itemId, titre: x.titre, photo: x.photo, num: x.num, n: 0 }; g.n += 1; if (!g.photo) g.photo = x.photo; m.set(x.itemId, g); }
  // Aucun article aimé deux fois : il n'y a pas de classement à montrer.
  const L = [...m.values()].sort((a, b) => b.n - a.n);
  return L.length && L[0].n > 1 ? L.slice(0, max) : [];
}
export function FavorisChiffres({ personnes, aEcrire = 0, ecrits = 0, onArticle = null }) {
  const P = Array.isArray(personnes) ? personnes : [];
  const jours = React.useMemo(() => favorisParJour(P), [P]);
  const aimes = React.useMemo(() => plusAimes(P), [P]);
  if (!P.length) return null;
  const somme = aEcrire + ecrits, max = Math.max(1, ...jours.map((j) => j.n)), total = jours.reduce((s, j) => s + j.n, 0);
  const jour = (t) => new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });
  const pc = (n, t) => (t > 0 ? (n / t) * 100 : 0).toFixed(2) + '%';
  return (
    <div className="ro-ts ro-fav" data-ro-favoris={String(P.length)}>
      <section className="ro-c" aria-label={tr('ro.fav.aEcrire')}>
        <h2 className="ro-c-nom">{tr('ro.fav.aEcrire')}</h2>
        <p className="ro-val">{nombre(aEcrire)}</p>
        <span className="ro-pile" aria-hidden="true">{aEcrire ? <i data-ton="enligne" style={{ width: pc(aEcrire, somme) }}/> : null}{ecrits ? <i style={{ width: pc(ecrits, somme) }}/> : null}</span>
        <p className="ro-cle"><i aria-hidden="true"/><span>{tr('ro.fav.ecrits')}</span><b>{nombre(ecrits)}</b></p>
      </section>
      {total ? <section className="ro-c" aria-label={tr('ro.fav.parJour')}>
        <h2 className="ro-c-nom">{tr('ro.fav.parJour')}<small>{tr('ro.fav.jours', { n: JOURS })}</small></h2>
        <div className="ro-cols is-petit" style={{ '--ro-n': JOURS }} role="img" aria-label={jours.filter((j) => j.n).map((j) => jour(j.t) + ' ' + nombre(j.n)).join(', ')}>
          {jours.map((j, i) => <span key={j.t} className={'ro-col' + (i === JOURS - 1 ? ' is-max' : '')} title={jour(j.t) + ' · ' + nombre(j.n)}><b>{j.n || ''}</b><i style={{ height: pc(j.n, max) }}/><span>{new Date(j.t).getDate()}</span></span>)}
        </div>
      </section> : null}
      {aimes.length ? <section className="ro-c" aria-label={tr('ro.fav.aimes')}>
        <h2 className="ro-c-nom">{tr('ro.fav.aimes')}</h2>
        <div className="ro-arts">
          {aimes.map((a) => { const corps = <><Vignette src={a.photo} taille={36} alt=""/><span>{a.titre || '—'}</span><b>{nombre(a.n)}</b></>;
            return onArticle ? <button key={a.itemId} type="button" className="ro-art" onClick={() => onArticle(a)} data-ro-aime={a.itemId}>{corps}</button> : <div key={a.itemId} className="ro-art" data-ro-aime={a.itemId}>{corps}</div>; })}
        </div>
      </section> : null}
    </div>
  );
}
