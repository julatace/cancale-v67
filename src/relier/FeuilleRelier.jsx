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
import { ouvrirOffres } from '../abonnement/ouvrirOffres.js';   // (23 déc.) la note Kops ouvre l'offre
import { OFFRE_CIBLE_BOTS } from '../abonnement/calculsOffre.js';
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { sectionsRelier } from './feuilleRelier.js';
import { phraseRaisons } from '../natif/ecrans/LierAchatGrille.jsx';
import { DernierLien } from './ChaineLien.jsx';
import { InviteKops, useKopsRelie } from '../kops/LigneKops.jsx';
import { prixAchatSaisi } from '../prixAuNumerotage.js';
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

function Rangee({ el, Photo, Plaque, raison = '', meilleure = false, sugg = false, departage = '', children }) {
  const meta = [el.site || '', dateDite(el), el.deja || ''].filter(Boolean).join(' · ');
  return (
    <div className={["n-fr-rangee", raison ? "n-fr-a-raison" : "", sugg ? "n-fr-sugg" : ""].filter(Boolean).join(" ")} data-fr-cle={el.cle} data-fr-meilleure={meilleure ? '1' : undefined} data-fr-departage={departage || undefined} data-fr-kops={el.kops || undefined} data-fr-prix={el.prix == null ? 'pas-su' : String(el.prix)}>
      <Vignette src={el.photo} Photo={Photo}/>
      <span className="n-fr-txt">
        <span className="n-fr-titre">{el.num && Plaque ? <Plaque numero={el.num}/> : null}{el.titre || '—'}</span>
        {meta ? <span className="n-fr-meta">{meta}</span> : null}
        {el.lot ? <span className="n-rf-lot" data-la-lot="">{el.lot}</span> : null}
        {departage ? <span className="n-rf-lot" data-fr-departage-dit={departage}>{tr('rsf.dep.' + departage)}</span> : null}
      </span>
      <span className="n-fr-prix">{prixCourt(el.prix)}{el.prixRaison ? <span className="n-fr-prix-raison" data-fr-prix-raison="">{el.prixRaison}</span> : null}</span>
      <span className="n-fr-gestes">{children}</span>
      {/* La raison passe SOUS la rangée, sur toute la largeur : au téléphone, le titre garde sa place. */}
      {raison ? <span className="n-fr-raison" data-fr-raison="">{raison}</span> : null}
    </div>
  );
}

// (20 déc., Julien : « on peut faire beaucoup plus simple, beaucoup plus explicatif ») LA proposition en tête : les deux
// côte à côte (photo, titre, prix), POURQUOI elle est proposée, « Relier » et « Ce n'est pas ça ». La ressemblance PROPOSE,
// seul son toucher sur « Relier » de CETTE carte relie (§5) ; « Ce n'est pas ça » l'écarte et montre la suivante.
function CarteDuel({ libelle, photo, titre, prix, num, meta, Photo, Plaque, cote, attrTitre = {} }) {
  return (
    <div className="n-fr-duel-carte" data-fr-duel-cote={cote}>
      <span className="n-fr-duel-libelle">{libelle}</span>
      <span className="n-fr-duel-photo" aria-hidden="true">
        {photo ? (Photo ? <Photo src={photo} alt="" loading="lazy" decoding="async"/> : <img src={photo} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"/>)
          : <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 16.5c3.5 0 5-2.5 7-2.5 1.6 0 2.4 1.6 4.6 2.2l5.4 1.3c.6.2 1 .7 1 1.3v.7H3z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round"/></svg>}
      </span>
      <span className="n-fr-duel-titre" {...attrTitre}>{num && Plaque ? <Plaque numero={num}/> : null}{titre || '—'}</span>
      {meta ? <span className="n-fr-duel-meta">{meta}</span> : null}
      <span className="n-fr-duel-prix" data-fr-duel-prix="">{prix != null ? prixCourt(prix) : '—'}</span>
    </div>
  );
}

// (27 déc., Julien : « quand aucun achat n'est relié, proposer d'abord de saisir le prix d'achat ») EN TÊTE de la feuille d'une vente ou d'une annonce sans
// achat relié : SON prix, tapé (jamais deviné, §2.5 : un montant illisible est refusé et dit), puis, discrète, la ligne Kops. Relier reste dessous.
function PrixDAbord({ onPrix, kops = true }) {
  const [txt, setTxt] = React.useState(''), [err, setErr] = React.useState('');
  const relie = useKopsRelie();
  const poser = (ev) => { ev.preventDefault(); const p = prixAchatSaisi(txt); if (p == null) { setErr(tr('lk.prix.illisible')); return; } setErr(''); onPrix(p); };
  return (
    <section className="lk-prix" data-fr-prix-main="">
      <form onSubmit={poser}>
        <label htmlFor="lk-prix-champ">{tr('lk.prix.titre')}</label>
        <span className="lk-prix-champ"><input id="lk-prix-champ" type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" value={txt} onChange={(e) => { setTxt(e.target.value); setErr(''); }} placeholder="0,00" aria-invalid={err ? 'true' : undefined} data-fr-prix-champ=""/><i aria-hidden="true">€</i></span>
        <button type="submit" className="n-fr-relier" disabled={!txt.trim()} data-fr-prix-ok="">{tr('lk.prix.ok')}</button>
      </form>
      {err ? <p role="alert" className="lk-prix-err">{err}</p> : null}
      {kops ? <InviteKops relie={relie}/> : null}
    </section>
  );
}

// cible : { titre, photo, sous, prix, num } · elements / certains : voir feuilleRelier.js · propositions : { meilleure, autres, egalite }
// (entrées { cle, raison }) · onRelier(el) → Promise<bool> · onDelier(el) · onEcarter(el) · serie : { i, n, onPasser } | null.
// cibleLue : { titre, marque, taille, couleur, photo, avantMs, apresMs } · lecture : { marqueDe, couleursDe, modeleDe } — les articles
// PROCHES de la cible (src/relier/prochesRelier.js) complètent les suggestions ; « Voir tout » ouvre la liste et sa recherche.
export default function FeuilleRelier({ titre, cible, elements, certains = [], propositions = null, onRelier, onDelier = null, onEcarter = null,
  onFermer, dernier = null, beneficeDe = null, Photo = null, Plaque = null, serie = null, serieAuto = false, sens = 'achat', plus = null, couleurDe = (c) => c, cibleLue = null, lecture = null, note = null, departageur = null, onPrix = null }) {
  const [q, setQ] = React.useState('');
  const [toutVu, setToutVu] = React.useState(false);
  const champ = React.useRef(null);
  const [ecartes, setEcartes] = React.useState(() => new Set());
  const [nVus, setNVus] = React.useState(PAS);
  const [envoi, setEnvoi] = React.useState('');
  const charge = Array.isArray(elements);
  const s0 = React.useMemo(() => sectionsRelier({ elements: charge ? elements : [], certains, propositions, ecartes, q, cible: cibleLue, lecture }), [elements, charge, certains, propositions, ecartes, q, cibleLue, lecture]);
  // (22 déc., lot achats-ia) Les règles HÉSITENT (`s0.hesite`) : la photo départage — mesure d'image sur l'appareil, puis l'IA de
  // Chrome si elle est déjà prête sur cet ordinateur (`departageur`, src/relier/departageAchat.js). Elle RE-CLASSE seulement : la
  // tête dit « Photo la plus proche », rien n'est mis en avant comme sûr, rien n'est relié sans SON toucher.
  const [dep, setDep] = React.useState(null);
  const photoCible = (cible && cible.photo) || '';
  const cleHesite = s0.hesite ? s0.suggestions.map((x) => x.el.cle).join('|') : '';
  React.useEffect(() => {
    setDep(null);
    if (!cleHesite || typeof departageur !== 'function' || !photoCible) return undefined;
    let vivant = true;
    Promise.resolve(departageur({ hesite: true, cible: { photo: photoCible }, candidats: s0.suggestions.map((x) => ({ cle: x.el.cle, photo: x.el.photo || '' })) }))
      .then((r) => { if (vivant && r && (r.etape === 'image' || r.etape === 'iaChrome')) setDep(r); }, () => {});
    return () => { vivant = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleHesite, departageur, photoCible]);
  const sVif = React.useMemo(() => (dep ? sectionsRelier({ elements: charge ? elements : [], certains, propositions, ecartes, q, cible: cibleLue, lecture, departage: dep }) : s0),
    [dep, s0, elements, charge, certains, propositions, ecartes, q, cibleLue, lecture]);
  // Pendant le geste, la feuille reste ce qu'il a touché (sinon elle montrait une image « déjà relié » avant le suivant).
  const [fait, setFait] = React.useState('');
  const figee = React.useRef(null);
  const s = fait && figee.current ? figee.current : sVif;
  // Des suggestions : la liste complète attend « Voir tout » (peu de choix, les meilleurs d'abord) ; aucune : elle est ouverte.
  const listeOuverte = toutVu || !s.suggestions.length;
  React.useEffect(() => { if (toutVu && champ.current) { try { champ.current.focus({ preventScroll: true }); } catch (_) {} } }, [toutVu]);
  React.useEffect(() => { setNVus(PAS); }, [q]);
  // (26 déc., lot ro-relier) Le toucher se voit : les deux photos se rejoignent (240 ms), puis le lien part. Un lot ou un achat pris
  // ailleurs a encore SA question : rien ne s'y dit « relié » d'avance. Le bouton du suivant naît sous le même doigt : ses 350
  // premières ms ne prennent rien (un double toucher ne relie jamais deux articles).
  const nee = React.useRef(Date.now());
  const relier = async (el) => {
    if (envoi || Date.now() - nee.current < 350) return; setEnvoi(el.cle);
    try {
      let calme = false; try { calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
      if (!el.lot && !el.deja && !calme) { figee.current = s; setFait(el.cle); await new Promise((r) => setTimeout(r, 240)); }
      await onRelier(el);
      // L'image touchée reste jusqu'au suivant (une autre feuille : sa clé change) ; il n'y en a pas ⇒ elle se ferme.
    } finally { const fin = () => { setEnvoi(''); setFait(''); }; if (figee.current) setTimeout(() => { figee.current = null; fin(); }, 900); else fin(); }
  };
  const ecarter = (el) => { setEcartes((x) => new Set([...x, el.cle])); if (onEcarter) onEcarter(el); };
  // (18 déc., publier-relier-gestes n°8) La proposition « Très probable » (`propositions.meilleure.sur`, posé par l'app) se relie
  // par « C'est le même » — le même toucher unique, le mot dit que c'est une confirmation.
  const surCle = propositions && propositions.meilleure && propositions.meilleure.sur ? String(propositions.meilleure.cle) : '';
  // La proposition en tête (la première suggestion), quand la cible est connue et que rien n'est encore relié par identité.
  const duel = cible && !s.certains.length && !s.egalite && s.suggestions.length ? s.suggestions[0] : null;
  const autresSugg = duel ? s.suggestions.slice(1) : s.suggestions;
  const raisonDuel = duel ? (duel.raison || phraseRaisons(duel.morceaux, couleurDe)) : '';
  const Relier = ({ el }) => (
    <button type="button" className="n-fr-relier" data-fr-relier={el.cle} data-fr-sur={surCle && el.cle === surCle ? '1' : undefined} disabled={!!envoi} aria-label={tr('rsf.relierAria', { titre: el.titre || '—' })} onClick={() => relier(el)}>{surCle && el.cle === surCle ? tr('fd.carteAchat.oui') : tr('rsf.relier')}</button>
  );
  return (
    <div className="n-fr" data-fr-feuille={sens} data-fr-charge={charge ? '1' : '0'} data-fr-fait={fait || undefined}>
      <div className="n-fr-tete">
        <span className="n-fr-tete-titre">{titre}</span>
        {serie && serieAuto ? <button type="button" className="n-fr-lien" data-la-passer="" onClick={serie.onPasser}>{tr('rsf.passer')}</button> : null}
        <button type="button" className="n-fr-fermer" data-relier-fermer="" aria-label={tr('rsf.fermer')} onClick={onFermer}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2 12 12M12 2 2 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
        </button>
      </div>
      <DernierLien dernier={dernier} Photo={Photo}/>
      {cible && !duel ? (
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
      {/* (23 déc., Julien : « si on appuie sur Kops, ça renvoie vers le forfait ») Hors offre, la note OUVRE l'offre qui inclut les bots. */}
      {note && note.texte ? (note.cle === 'kops-offre'
        ? <div className="n-fr-note n-fr-note-tete" data-fr-note={note.cle}><button type="button" className="n-fr-lien" data-proposer-cible={OFFRE_CIBLE_BOTS} onClick={() => ouvrirOffres(OFFRE_CIBLE_BOTS)} style={{ minHeight: 44, textAlign: 'left' }}>{note.texte} ›</button></div>
        : <div className="n-fr-note n-fr-note-tete" data-fr-note={note.cle || ''}>{note.texte}</div>) : null}
      {onPrix && sens === 'achat' && !s.certains.length ? <PrixDAbord onPrix={onPrix} kops={!(note && /^kops/.test(String(note.cle || ''))) && !(charge && elements.some((e) => e && e.kops))}/> : null}
      {serie && !serieAuto ? (
        <div className="n-fr-serie" data-la-serie={`${serie.i + 1}/${serie.n}`}>
          <span>{tr('rsf.serie', { i: String(serie.i + 1), n: String(serie.n) })}</span>
          <button type="button" className="n-fr-lien" data-la-passer="" onClick={serie.onPasser}>{tr('rsf.passer')}</button>
        </div>
      ) : null}
      <div className="n-fr-corps vrm-relier-feuille-corps">
        {duel ? (
          <section className="n-fr-duel" data-fr-duel={duel.el.cle} data-fr-meilleure={duel.meilleure ? '1' : undefined} data-relier-cible="" aria-label={tr('rsf.duelAria')}>
            <div className="n-fr-duel-paire">
              <CarteDuel cote="cible" libelle={tr(sens === 'article' ? 'rsf.lab.tonAchat' : 'rsf.lab.tonArticle')} photo={cible.photo} titre={cible.titre} prix={cible.prix} num={cible.num} meta={cible.sous} Photo={Photo} Plaque={Plaque} attrTitre={{ 'data-relier-cible-titre': '' }}/>
              <span className="n-fr-duel-lien" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24"><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg>
              </span>
              <CarteDuel cote="propose" libelle={tr(sens === 'article' ? 'rsf.lab.articlePropose' : 'rsf.lab.achatPropose')} photo={duel.el.photo} titre={duel.el.titre} prix={duel.el.prix} num={duel.el.num}
                meta={[duel.el.site || '', dateDite(duel.el)].filter(Boolean).join(' · ')} Photo={Photo} Plaque={Plaque}/>
            </div>
            {duel.el.lot ? <span className="n-rf-lot" data-la-lot="">{duel.el.lot}</span> : null}
            {(() => { const b = typeof beneficeDe === 'function' && !duel.el.lot ? beneficeDe(duel.el) : null; return b && !b.affiche ? <div className="n-fr-duel-gain" data-fr-gain={b.ton || ''}><span>{tr(b.affiche ? 'rsf.beneficeAffiche' : 'rsf.benefice')}</span><b>{b.texte}</b></div> : null; })()}
            {raisonDuel ? <p className="n-fr-duel-pourquoi" data-fr-raison="" data-fr-duel-pourquoi="">{raisonDuel}</p> : null}
            <div className="n-fr-duel-gestes">
              <button type="button" className="n-fr-pas-ca" data-fr-ecarter={duel.el.cle} data-fr-pas-ca="" onClick={() => ecarter(duel.el)}>{tr('rsf.pasCa')}</button>
              <button type="button" className="n-fr-relier n-fr-relier-duel" data-fr-relier={duel.el.cle} data-fr-sur={surCle && duel.el.cle === surCle ? '1' : undefined} disabled={!!envoi}
                aria-label={tr('rsf.relierAria', { titre: duel.el.titre || '—' })} onClick={() => relier(duel.el)}>{tr('rsf.relier')}</button>
            </div>
          </section>
        ) : null}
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
        {autresSugg.length ? (
          <section className="n-fr-groupe" data-fr-suggestions={String(s.suggestions.length)} data-fr-proches={String(s.suggestions.filter((x) => x.proche).length)}>
            <h3 className="n-fr-groupe-tete">{tr(duel ? 'rsf.autresSugg' : 'rsf.suggestions')}</h3>
            {s.egalite ? <div className="n-fr-note" data-la-egalite="">{tr('rsf.egalite')}</div> : null}
            <div className="n-fr-liste">
              {autresSugg.map(({ el, meilleure, raison, morceaux, departage }) => (
                <Rangee key={el.cle} el={el} Photo={Photo} Plaque={Plaque} raison={raison || phraseRaisons(morceaux, couleurDe)} meilleure={meilleure} sugg departage={departage}>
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
