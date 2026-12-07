// (7 déc., ext. 5.573 `outilsuivi`) LE SUIVI DE CONNEXION D'UN OUTIL D'ACHAT (Kops, VTools) — « comme les extensions Vinted ».
// La forme seulement : la règle est src/outilSuivi.js (pure). En tête l'état persistant (« Kops relié · lu il y a 3 min ·
// 4 comptes · 12 achats ») ; dessous six étapes reliées par un trait qui se REMPLIT sur les vrais événements : autorisation
// → page lue → comptes trouvés → achats lus → e-mails reliés → terminé. L'étape en cours bat (anneau d'encre), une étape qui
// vient d'être faite se coche (une fois). Aucun minuteur : rien ne bouge sans un événement rangé par l'extension.
// L'erreur dit SON geste. Palette : ardoise, vert = fait seulement ; ni orange, ni violet. Mouvement réduit respecté.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { ilYa } from '../brancher/Brancher.jsx';
import { etatSuiviOutil } from '../outilSuivi.js';
import './suivi-outil.css';

const ICONE = { autorise: 'lock', page: 'eye', comptes: 'users', achats: 'bag', emails: 'mail', fini: 'check' };

export function SuiviOutil({ outil, suivi, resume, liens, Icon, maintenant = Date.now() }) {
  const e = etatSuiviOutil({ suivi, code: outil.code, resume, liens, maintenant });
  // Les étapes déjà vues cochées : une coche qui APPARAÎT (pas au premier rendu) joue son animation une fois.
  const vues = React.useRef(null);
  const nouvelles = new Set();
  const avant = vues.current;
  for (const x of e.etapes) if (x.vue === 'fait' && avant && avant[x.cle] !== 'fait') nouvelles.add(x.cle);
  React.useEffect(() => { vues.current = Object.fromEntries(e.etapes.map((x) => [x.cle, x.vue])); });
  // Jamais relié (ou on lit encore) : rien — pas une carte vide pour qui n'a pas cet outil. Pas su : dit, si l'outil a déjà été lu.
  if ((e.etat === 'aucun' && !e.erreur) || e.etat === 'lecture' || (e.etat === 'passu' && !(resume && resume.lignes))) return null;
  const nFaits = e.etapes.filter((x) => x.vue === 'fait').length;
  const tete = e.etat === 'passu' ? tr('outil.tete.passu', { o: outil.nom })
    : e.etat === 'lecture' ? tr('outil.tete.lecture', { o: outil.nom })
    : e.etat === 'marche' ? tr('outil.tete.marche', { o: outil.nom, e: e.etape ? e.etape.n : 1, n: e.etape ? e.etape.sur : 1 })
    : e.relie ? tr('outil.tete.relie', { o: outil.nom }) : tr('outil.tete.aucun', { o: outil.nom });
  const sous = e.relie || e.etat === 'marche' ? [e.lu ? tr('outil.lu', { age: ilYa(e.lu, maintenant) }) : '', tr('outil.n.comptes', { n: e.comptes }), tr('outil.n.achats', { n: e.achats })].filter(Boolean).join(' · ')
    : e.etat === 'autorise' && !e.erreur ? tr('outil.sous.ouvre', { o: outil.nom }) : '';
  const libelle = (x) => {
    if (x.cle === 'comptes' && x.n) return tr('outil.pas.comptesN', { n: x.n });
    if (x.cle === 'achats' && x.ouvertes != null && x.total) return tr('outil.pas.achatsOuverts', { n: x.ouvertes, t: x.total });
    if (x.cle === 'achats' && x.n && x.total) return tr('outil.pas.achatsSur', { n: x.n, t: x.total });
    if (x.cle === 'achats' && x.n) return tr('outil.pas.achatsN', { n: x.n });
    if (x.cle === 'emails' && x.vue !== 'passu' && (x.n || x.aVerifier)) return tr('outil.pas.emailsN', { n: x.n });
    return tr('outil.pas.' + x.cle);
  };
  return (
    <Groupe titre={outil.nom} attrs={{ 'data-outil-suivi': outil.code, 'data-outil-etat': e.etat, 'data-outil-erreur': e.erreur || '', 'data-outil-faits': String(nFaits) }}>
      <div className="n-os-tete" role="status" aria-live="polite">
        <span className="n-os-tete-icone" data-os-ton={e.erreur ? 'erreur' : e.etat} aria-hidden="true">{Icon ? <Icon name={e.etat === 'marche' ? 'sync' : e.relie ? 'check' : 'link'} size={22}/> : null}</span>
        <div className="n-os-tete-texte"><p className="n-os-titre">{tete}</p>{sous ? <p className="n-os-sous" data-outil-sous="">{sous}</p> : null}</div>
      </div>
      <ol className="n-os-pas" aria-label={tr('outil.etapes', { o: outil.nom })} style={{ '--n-os-faits': String(nFaits) }}>
        {e.etapes.map((x) => (
          <li key={x.cle} className="n-os-item" data-os-etape={x.cle} data-os-vue={x.vue} data-os-n={x.n != null ? String(x.n) : undefined} data-os-total={x.total != null ? String(x.total) : undefined} data-os-neuf={nouvelles.has(x.cle) ? '1' : undefined}>
            <span className="n-os-rond" aria-hidden="true">{Icon ? <Icon name={x.vue === 'fait' ? 'check' : ICONE[x.cle]} size={x.vue === 'fait' ? 18 : 16}/> : null}</span>
            <span className="n-os-libelle">{libelle(x)}</span>
            <span className="n-os-etat">{tr('outil.vue.' + x.vue)}</span>
          </li>
        ))}
      </ol>
      {e.erreur ? <Rangee titre={tr('outil.err.' + e.erreur, { o: outil.nom })} lignes={2} attrs={{ 'data-outil-geste': e.erreur }}/> : null}
      {e.aVerifier ? <Rangee titre={tr('outil.aVerifier', { n: e.aVerifier })} lignes={2} attrs={{ 'data-outil-averifier': String(e.aVerifier) }}/> : null}
      <Rangee icone={Icon ? <Icon name="link" size={20}/> : null} titre={tr('outil.ouvrir', { o: outil.nom })} fin="chevron"
        onClick={() => { try { window.open(outil.url, '_blank', 'noopener'); } catch (_) {} }} attrs={{ 'data-outil-ouvrir': outil.code }}/>
      <Pourquoi attrs={{ 'data-outil-pourquoi': outil.code }}><p>{tr('outil.pourquoi1', { o: outil.nom })}</p><p>{tr('outil.pourquoi2')}</p><p>{tr('outil.pourquoi3')}</p></Pourquoi>
    </Groupe>
  );
}
export default SuiviOutil;
