// ═══════════════════════════════════════════════════════════════════════════
// ANNONCES · À COMPLÉTER (10 nov., lot U) — la vue, minimale
// ═══════════════════════════════════════════════════════════════════════════
// La règle : src/annoncesACompleter.js. Une ligne = la photo, le manque NOMMÉ,
// le geste : « Modifier ↗ » ouvre la page de modification de Vinted (rien n'est
// envoyé à Vinted par VRM) ; « Prix d'achat » ouvre la saisie de VRM. Un filtre
// par manque (confort de l'écran, rien d'écrit). Ce qui n'est pas lu est DIT
// (« Photos pas lues sur 2 annonces »), jamais compté comme un manque.
import React from 'react';
import { MANQUES, NOM_PAS_SU, texteManque } from './annoncesACompleter.js';
import './styles-a-completer.css';
import { tr, nombre } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import './styles-baisse-prix.css';   // (1er janv. 2027) sa feuille, avec lui : elle n'est plus dans celle de l'app

// (7 déc., revue textes/boutons) Les mots dans la langue affichée (la règle garde les siens : src/annoncesACompleter.js).
const NOM_FILTRE = { ['titre']: 'rt.ac.f.titre', prix: 'rt.ac.f.prix', description: 'rt.ac.f.description', photos: 'rt.ac.f.photos', marque: 'rt.ac.f.marque', taille: 'rt.ac.f.taille', etat: 'rt.ac.f.etat', numero: 'rt.ac.f.numero', achat: 'rt.ac.f.achat' };
const NOM_MANQUE_TR = { ['titre']: 'rt.ac.m.titre', prix: 'rt.ac.m.prix', description: 'rt.ac.m.description', marque: 'rt.ac.m.marque', taille: 'rt.ac.m.taille', etat: 'rt.ac.m.etat', numero: 'rt.ac.m.numero', achat: 'rt.ac.m.achat' };
const PAS_SU_TR = { photos: 'rt.ac.ps.photos', marque: 'rt.ac.ps.marque', taille: 'rt.ac.ps.taille', etat: 'rt.ac.ps.etat', numero: 'rt.ac.ps.numero' };
const manqueTr = (m) => {
  if (!m) return '';
  if (m.cle === 'photos') return tr('rt.ac.photosSur', { n: m.n, min: m.min });
  if (m.cle === 'numero' && m.ailleurs) return tr('rt.ac.numAilleurs');
  if (m.cle === 'numero' && m.ambigu) return tr('rt.ac.numDeux');
  return NOM_MANQUE_TR[m.cle] ? tr(NOM_MANQUE_TR[m.cle]) : texteManque(m);
};

export default function AnnoncesACompleter({ res, Photo, onPrixAchat, onBrouillon = null }) {
  useLangue();
  const [filtre, setFiltre] = React.useState('');
  if (!res || res.etat === 'encours') return <section className="vrm-qd vrm-ac" data-a-completer="encours"><div className="vrm-qd-vide">…</div></section>;
  if (res.etat === 'passu') return <section className="vrm-qd vrm-ac" data-a-completer="passu"><div className="vrm-qd-vide">{tr('rt.ac.pasLues')}</div></section>;
  const cles = MANQUES.filter((k) => res.parManque[k] > 0);
  const f = filtre && res.parManque[filtre] > 0 ? filtre : '';
  const items = f ? res.items.filter((a) => a.manques.some((m) => m.cle === f)) : res.items;
  const pasSu = Object.keys(NOM_PAS_SU).filter((k) => res.pasSu[k] > 0);
  return (
    <section className="vrm-qd vrm-ac" data-a-completer="lu" data-a-completer-n={res.n} data-a-completer-total={res.total}>
      <div className="vrm-qd-tete"><h2 className="vrm-display vrm-qd-titre">{tr('rt.ac.titre')}<span className="vrm-qd-n">{res.n}</span></h2></div>
      {/* (22 déc., concurrents-vinted) La note moyenne de ses annonces, sur SES données seulement (src/qualiteAnnonce.js). */}
      {res.qualite && res.qualite.moyenne != null ? <p className="vrm-ac-note-moy" data-ac-note-moyenne={String(res.qualite.moyenne)} data-ac-note-n={res.qualite.n}>{tr('qa.moyenne', { note: nombre(res.qualite.moyenne, { maximumFractionDigits: 1 }), n: res.qualite.n })}</p> : null}
      {cles.length > 1 ? (
        <div className="vrm-filtres vrm-ac-filtres" role="group" aria-label={tr('rt.ac.filtrer')}>
          <button type="button" aria-pressed={!f} data-ac-filtre="" onClick={() => setFiltre('')}>{tr('rt.ac.tout')}</button>
          {cles.map((k) => <button key={k} type="button" aria-pressed={f === k} data-ac-filtre={k} onClick={() => setFiltre(k)}>{tr(NOM_FILTRE[k])}<span className="vrm-of-n">{res.parManque[k]}</span></button>)}
        </div>
      ) : null}
      {pasSu.length ? <p className="vrm-ac-passu" data-ac-pas-su={pasSu.join(' ')}>{pasSu.map((k, i) => { const t = tr(PAS_SU_TR[k], { n: res.pasSu[k] }); return i ? t : t.charAt(0).toUpperCase() + t.slice(1); }).join(' · ')}.</p> : null}
      {!res.n ? <div className="vrm-qd-vide" data-a-completer-vide="">{tr('rt.ac.rien')}</div> : (
        <ul className="vrm-qd-liste">
          {items.map((a) => (
            <li key={a.id} className="vrm-qd-ligne vrm-ac-ligne" data-ac-annonce={a.id} data-ac-manques={a.manques.map((m) => m.cle).join(' ')}>
              {a.photo && Photo ? <Photo src={a.photo} className="vrm-qd-photo" alt=""/> : <span className="vrm-qd-photo" aria-hidden="true"/>}
              <span className="vrm-qd-centre">
                <span className="vrm-qd-nom">{a.num ? <span className="vrm-qd-num">N°{a.num}</span> : null}{a.titre || tr('rt.sansTitre')}</span>
                {a.qualite && a.qualite.note != null ? <span className="vrm-ac-note" data-ac-note={String(a.qualite.note)} data-ac-note-lus={a.qualite.lus}>
                  <b>{tr('qa.note', { note: nombre(a.qualite.note, { maximumFractionDigits: 1 }) })}</b>{a.qualite.lus < 6 ? ' · ' + tr('qa.surLus', { n: a.qualite.lus }) : ''}
                  {a.qualite.points.filter((p) => !p.ok).map((p) => <span key={p.cle} className="vrm-ac-note-point" data-ac-note-point={p.cle}>{tr('qa.p.' + p.cle)}</span>)}
                </span> : null}
                <span className="vrm-ac-manques">
                  {a.manques.map((m) => <span key={m.cle} className="vrm-ac-manque" data-ac-manque={m.cle}>{manqueTr(m)}</span>)}
                </span>
                {a.compte ? <span className="vrm-qd-sous">{a.compte}</span> : null}
              </span>
              <span className="vrm-ac-gestes">
                {a.vinted && a.lien ? <a className="vrm-qd-agir vrm-ac-agir" data-ac-modifier={a.id} href={a.lien} target="_blank" rel="noreferrer" aria-label={tr('rt.ac.modifierAria', { titre: a.titre || tr('rt.lAnnonce') })}>{tr('rt.ac.modifier')}</a> : null}
                {/* (29 déc., revue) « Compléter » ouvre « Modifier l’annonce » (titre, description, prix, taille), que l'extension envoie
                    vraiment à Vinted ; l'ancien brouillon VRM n'était relu nulle part. */}
                {a.brouillon && onBrouillon ? <button type="button" className="vrm-qd-agir vrm-ac-agir" data-ac-brouillon={a.id} onClick={() => onBrouillon(a.id)} aria-label={tr('rt.ac.completerAria', { titre: a.titre || tr('rt.lAnnonce') })}>{tr('rt.ac.completer')}</button> : null}
                {a.achat && onPrixAchat ? <button type="button" className="vrm-qd-agir vrm-ac-agir" data-ac-prix-achat={a.id} onClick={() => onPrixAchat(a.id)} aria-label={tr('rt.ac.achatAria', { titre: a.titre || tr('rt.lAnnonce') })}>{tr('rt.ac.f.achat')}</button> : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
