// ── src/relier/FeuilleRelier.jsx — « Relier » : UNE feuille, UN toucher (12 déc. 2026, lot relier-simple) ─────────────────
// Julien : « Pour relier les articles c'est assez compliqué. » La même feuille partout (depuis une annonce, une vente, la
// fiche, un achat) : l'objet qu'on relie en haut (posé par l'app), puis
//   · « Relié » — ce qui est déjà relié PAR IDENTITÉ (montré, « Délier » à côté, annulable par sa pilule) ;
//   · « Suggestions » — la règle pondérée d'avant (src/liaisonAchat.js) : photo, titre, site, date, prix, sa raison ;
//     « Relier » en UN toucher, « × » l'écarte ;
//   · « Tous » — une recherche (titre, N°, n° de transaction) et la liste, chaque rangée « Relier » en un toucher.
// Plus d'étape « Oui » : le lien s'annule par la pilule « Annuler » du geste (`gesteVrm`, l'écriture d'avant). Les cas à risque
// gardent LEUR question, posée par l'écriture de l'app (achat relié ailleurs : le détacher ; lot : le prix de CET article).
// Rien n'est relié par ressemblance (§5) : seul `onRelier(el)` relie, appelé par SON toucher sur la rangée de CET élément.
// Ce qu'on montre et dans quel ordre : src/relier/feuilleRelier.js (pur). Banc : scripts/bancs/relier-simple.cjs.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { sectionsRelier } from './feuilleRelier.js';
import { phraseRaisons } from '../natif/ecrans/LierAchatGrille.jsx';
import '../natif/relier-facile.css';

const PAS = 40;
const prixCourt = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : `${Number(n).toFixed(2).replace('.', ',')} €`);
const jourCourt = (t) => { if (!Number.isFinite(t)) return ''; try { return new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };

function Vignette({ src, Photo }) {
  return (
    <span className="n-fr-photo" aria-hidden="true">
      {src ? (Photo ? <Photo src={src} alt="" loading="lazy" decoding="async"/> : <img src={src} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"/>) : null}
    </span>
  );
}

// (18 déc., relier-achat-suggestions) La date d'une rangée DIT ce qu'elle est : « en ligne aujourd'hui », « arrivé le 12 déc. »,
// « vendu le… », « commandé le… » (`el.quand` : 'enLigne' | 'vendu' | 'arrive' | 'commande' ; `el.tQuand`, sinon `el.t`).
const memeJour = (t, n = Date.now()) => { const a = new Date(t), b = new Date(n); return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); };
export function dateDite(el) {
  const t = Number.isFinite(Number(el && el.tQuand)) ? Number(el.tQuand) : Number(el && el.t);
  if (!Number.isFinite(t)) return '';
  if (!el.quand) return jourCourt(t);
  return memeJour(t) ? tr('rsf.q.' + el.quand + 'Auj') : tr('rsf.q.' + el.quand, { date: jourCourt(t) });
}

function Rangee({ el, Photo, Plaque, raison = '', meilleure = false, sugg = false, children }) {
  const meta = [el.site || '', dateDite(el), el.deja || ''].filter(Boolean).join(' · ');
  return (
    <div className={["n-fr-rangee", raison ? "n-fr-a-raison" : "", sugg ? "n-fr-sugg" : ""].filter(Boolean).join(" ")} data-fr-cle={el.cle} data-fr-meilleure={meilleure ? '1' : undefined} data-fr-kops={el.kops || undefined} data-fr-prix={el.prix == null ? 'pas-su' : String(el.prix)}>
      <Vignette src={el.photo} Photo={Photo}/>
      <span className="n-fr-txt">
        <span className="n-fr-titre">{el.num && Plaque ? <Plaque numero={el.num}/> : null}{el.titre || '—'}</span>
        {meta ? <span className="n-fr-meta">{meta}</span> : null}
        {el.lot ? <span className="n-rf-lot" data-la-lot="">{el.lot}</span> : null}
      </span>
      <span className="n-fr-prix">{prixCourt(el.prix)}{el.prixRaison ? <span className="n-fr-prix-raison" data-fr-prix-raison="">{el.prixRaison}</span> : null}</span>
      <span className="n-fr-gestes">{children}</span>
      {/* La raison passe SOUS la rangée, sur toute la largeur : au téléphone, le titre garde sa place. */}
      {raison ? <span className="n-fr-raison" data-fr-raison="">{raison}</span> : null}
    </div>
  );
}

// cible : { titre, photo, sous, prix, num } · elements / certains : voir feuilleRelier.js · propositions : { meilleure, autres, egalite }
// (entrées { cle, raison }) · onRelier(el) → Promise<bool> · onDelier(el) · onEcarter(el) · serie : { i, n, onPasser } | null.
// cibleLue : { titre, marque, taille, couleur, photo, avantMs, apresMs } · lecture : { marqueDe, couleursDe, modeleDe } — les articles
// PROCHES de la cible (src/relier/prochesRelier.js) complètent les suggestions ; « Voir tout » ouvre la liste et sa recherche.
export default function FeuilleRelier({ titre, cible, elements, certains = [], propositions = null, onRelier, onDelier = null, onEcarter = null,
  onFermer, Photo = null, Plaque = null, serie = null, sens = 'achat', plus = null, couleurDe = (c) => c, cibleLue = null, lecture = null, note = null }) {
  const [q, setQ] = React.useState('');
  const [toutVu, setToutVu] = React.useState(false);
  const champ = React.useRef(null);
  const [ecartes, setEcartes] = React.useState(() => new Set());
  const [nVus, setNVus] = React.useState(PAS);
  const [envoi, setEnvoi] = React.useState('');
  const charge = Array.isArray(elements);
  const s = React.useMemo(() => sectionsRelier({ elements: charge ? elements : [], certains, propositions, ecartes, q, cible: cibleLue, lecture }), [elements, charge, certains, propositions, ecartes, q, cibleLue, lecture]);
  // Des suggestions : la liste complète attend « Voir tout » (peu de choix, les meilleurs d'abord) ; aucune : elle est ouverte.
  const listeOuverte = toutVu || !s.suggestions.length;
  React.useEffect(() => { if (toutVu && champ.current) { try { champ.current.focus({ preventScroll: true }); } catch (_) {} } }, [toutVu]);
  React.useEffect(() => { setNVus(PAS); }, [q]);
  const relier = async (el) => { if (envoi) return; setEnvoi(el.cle); try { await onRelier(el); } finally { setEnvoi(''); } };
  const ecarter = (el) => { setEcartes((x) => new Set([...x, el.cle])); if (onEcarter) onEcarter(el); };
  // (18 déc., publier-relier-gestes n°8) La proposition « Très probable » (`propositions.meilleure.sur`, posé par l'app) se relie
  // par « C'est le même » — le même toucher unique, le mot dit que c'est une confirmation.
  const surCle = propositions && propositions.meilleure && propositions.meilleure.sur ? String(propositions.meilleure.cle) : '';
  const Relier = ({ el }) => (
    <button type="button" className="n-fr-relier" data-fr-relier={el.cle} data-fr-sur={surCle && el.cle === surCle ? '1' : undefined} disabled={!!envoi} aria-label={tr('rsf.relierAria', { titre: el.titre || '—' })} onClick={() => relier(el)}>{surCle && el.cle === surCle ? tr('fd.carteAchat.oui') : tr('rsf.relier')}</button>
  );
  return (
    <div className="n-fr" data-fr-feuille={sens} data-fr-charge={charge ? '1' : '0'}>
      <div className="n-fr-tete">
        <span className="n-fr-tete-titre">{titre}</span>
        <button type="button" className="n-fr-fermer" data-relier-fermer="" aria-label={tr('rsf.fermer')} onClick={onFermer}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2 12 12M12 2 2 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
        </button>
      </div>
      {cible ? (
        <div className="n-fr-cible" data-relier-cible="">
          <Vignette src={cible.photo} Photo={Photo}/>
          <span className="n-fr-txt">
            <span className="n-fr-titre n-fr-cible-titre" data-relier-cible-titre="">{cible.num && Plaque ? <Plaque numero={cible.num}/> : null}{cible.titre || '—'}</span>
            {cible.sous ? <span className="n-fr-meta">{cible.sous}</span> : null}
          </span>
          <span className="n-fr-prix">{cible.prix != null ? prixCourt(cible.prix) : ''}</span>
        </div>
      ) : null}
      {/* (21 déc., lot vente-achat-kops) Ce que la liste ne montre pas, et pourquoi (achats Kops hors offre, offre pas lue). */}
      {note && note.texte ? <div className="n-fr-note n-fr-note-tete" data-fr-note={note.cle || ''}>{note.texte}</div> : null}
      {serie ? (
        <div className="n-fr-serie" data-la-serie={`${serie.i + 1}/${serie.n}`}>
          <span>{tr('rsf.serie', { i: String(serie.i + 1), n: String(serie.n) })}</span>
          <button type="button" className="n-fr-lien" data-la-passer="" onClick={serie.onPasser}>{tr('rsf.passer')}</button>
        </div>
      ) : null}
      <div className="n-fr-corps vrm-relier-feuille-corps">
        {s.certains.length ? (
          <section className="n-fr-groupe" data-fr-certains={String(s.certains.length)}>
            <h3 className="n-fr-groupe-tete">{tr('rsf.relie')}</h3>
            <div className="n-fr-liste">
              {s.certains.map((el) => (
                <Rangee key={el.cle} el={el} Photo={Photo} Plaque={Plaque}>
                  <span className="n-rf-etiquette" data-ton="vert">{tr('rsf.relieCourt')}</span>
                  {onDelier ? <button type="button" className="n-fr-delier" data-fr-delier={el.cle} onClick={() => onDelier(el)}>{tr('rsf.delier')}</button> : null}
                </Rangee>
              ))}
            </div>
          </section>
        ) : null}
        {!charge ? <div className="n-fr-attente" data-fr-attente="">{tr('rsf.charge')}</div> : null}
        {s.suggestions.length ? (
          <section className="n-fr-groupe" data-fr-suggestions={String(s.suggestions.length)} data-fr-proches={String(s.suggestions.filter((x) => x.proche).length)}>
            <h3 className="n-fr-groupe-tete">{tr('rsf.suggestions')}</h3>
            {s.egalite ? <div className="n-fr-note" data-la-egalite="">{tr('rsf.egalite')}</div> : null}
            <div className="n-fr-liste">
              {s.suggestions.map(({ el, meilleure, raison, morceaux }) => (
                <Rangee key={el.cle} el={el} Photo={Photo} Plaque={Plaque} raison={raison || phraseRaisons(morceaux, couleurDe)} meilleure={meilleure} sugg>
                  <button type="button" className="n-fr-ecarter" data-fr-ecarter={el.cle} aria-label={tr('rsf.pasCelui')} onClick={() => ecarter(el)}>
                    <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2 12 12M12 2 2 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
                  </button>
                  <Relier el={el}/>
                </Rangee>
              ))}
            </div>
          </section>
        ) : null}
        {charge && !listeOuverte ? (
          <button type="button" className="n-fr-voir-tout" data-fr-voir-tout={String(s.liste.length)} onClick={() => setToutVu(true)}>
            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M11 11 14.5 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
            <span>{tr('rsf.voirTout', { n: String(s.liste.length) })}</span>
          </button>
        ) : null}
        {charge && listeOuverte ? (
          <section className="n-fr-groupe" data-fr-tous={String(s.liste.length)}>
            <h3 className="n-fr-groupe-tete">{tr(sens === 'article' ? 'rsf.tousArticles' : 'rsf.tousAchats')}</h3>
            <label className="n-fr-cherche">
              <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M11 11 14.5 14.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/></svg>
              <input ref={champ} type="search" data-fr-recherche="" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('rsf.chercher')} aria-label={tr('rsf.chercher')} enterKeyHint="search"/>
            </label>
            {s.liste.length ? (
              <div className="n-fr-liste">
                {s.liste.slice(0, nVus).map((el) => <Rangee key={el.cle} el={el} Photo={Photo} Plaque={Plaque}><Relier el={el}/></Rangee>)}
              </div>
            ) : <div className="n-fr-note" data-fr-vide="">{tr(q ? 'rsf.rien' : 'rsf.aucun')}</div>}
            {s.liste.length > nVus ? <button type="button" className="n-fr-lien n-fr-suite" data-fr-suite="" onClick={() => setNVus((n) => n + PAS)}>{tr('rsf.suite', { n: String(s.liste.length - nVus) })}</button> : null}
          </section>
        ) : null}
        {plus ? <button type="button" className="n-fr-lien n-fr-plus" data-la-plus="" onClick={plus.faire}>{plus.libelle}</button> : null}
      </div>
    </div>
  );
}
