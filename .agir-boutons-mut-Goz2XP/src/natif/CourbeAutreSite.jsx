// ── src/natif/CourbeAutreSite.jsx — VUES ET FAVORIS D'UNE ANNONCE LEBONCOIN OU VESTIAIRE (4 déc., lot parite-app) ─────
// La place de la courbe de Vinted, pour les autres sites : ce qui a été RELEVÉ (src/courbeAutresSites.js), dit tel quel.
// Aucun historique n'est gardé pour Leboncoin ni Vestiaire ⇒ « Une seule lecture : pas de courbe » (jamais une courbe
// inventée) ; rien de relevé ⇒ « Jamais relevés » ; annonce pas lue ⇒ « — ». Le pourquoi sous « Pourquoi ? ».
// Les favoris sont déjà sur la rangée du site (« Sur les sites ») : ils ne sont pas réécrits ici (un nombre une fois).
// Styles : courbe-annonce.css (la même carte que la courbe de Vinted).
import React from 'react';
import { tr, date as dateLoc, nombre } from '../i18n/index.js';
import { courbeAutreSite } from '../courbeAutresSites.js';
import { Pourquoi } from './Actions.jsx';
import './courbe-annonce.css';

const NOMS = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
const jourCourt = (v) => { const t = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? `${v}T12:00:00` : String(v || '')); return Number.isFinite(t) ? dateLoc(new Date(t), { day: 'numeric', month: 'short' }) : ''; };

// `lire(site, id)` ⇒ Promise<{ it, cap } | null> (null = pas lu) ; posé par la fiche.
export default function CourbeAutreSite({ site, id, lire }) {
  const [lu, setLu] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    setLu(undefined);
    Promise.resolve(lire ? lire(site, id) : null).then((x) => { if (!mort) setLu(x || null); }, () => { if (!mort) setLu(null); });
    return () => { mort = true; };
  }, [site, id, lire]);
  const nom = NOMS[site] || site;
  const titre = <h3 className="n-ca-titre">{tr('pa.c.titre', { site: nom })}</h3>;
  if (lu === undefined) return <section className="n-ca" data-ca-autre={site} data-ca="lecture">{titre}<div className="n-ca-carte"><p className="n-ca-note">{tr('courbe.lecture')}</p></div></section>;
  const r = lu === null ? { etat: 'pas-su' } : courbeAutreSite(site, lu.it, { capturedAt: lu.cap || '' });
  const attrs = { 'data-ca-autre': site, 'data-ca': r.etat, 'data-ca-annonce': String(id) };
  if (r.etat === 'pas-su') return <section className="n-ca" {...attrs}>{titre}<div className="n-ca-carte"><p className="n-ca-note">{tr('pa.c.passu')}</p></div></section>;
  if (r.etat === 'jamais') return (
    <section className="n-ca" {...attrs}>{titre}<div className="n-ca-carte">
      <p className="n-ca-phrase">{tr('pa.c.jamais', { site: nom })}</p>
      <Pourquoi>{tr('pa.c.pourquoi.' + site)}</Pourquoi>
    </div></section>
  );
  const vues = r.vues == null ? null : (r.du && r.au ? tr('pa.c.vuesPeriode', { n: nombre(r.vues), du: jourCourt(r.du), au: jourCourt(r.au) }) : tr('pa.c.vues', { n: nombre(r.vues) }));
  return (
    <section className="n-ca" {...attrs} data-ca-vues={r.vues == null ? '' : String(r.vues)} data-ca-lu-le={r.at || ''}>
      {titre}
      <div className="n-ca-carte">
        <p className="n-ca-phrase">{tr('pa.c.une')}</p>
        <ul className="n-ca-liste" data-ca-releve="">
          {vues ? <li data-ca-vues-l=""><span>{tr('courbe.vues')}</span>{vues}</li> : <li data-ca-sans-vues=""><span>{tr('courbe.vues')}</span>{tr('pa.c.sansVues', { site: nom })}</li>}
          {r.at ? <li data-ca-date=""><span>{tr('pa.c.luLe')}</span>{jourCourt(r.at)}</li> : null}
        </ul>
        <Pourquoi>{tr('pa.c.pourquoi.' + site)}</Pourquoi>
      </div>
    </section>
  );
}
