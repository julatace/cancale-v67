// ═══════════════════════════════════════════════════════════════════════════
// LE CENTRE DE NOTIFICATIONS — la cloche et sa feuille (5 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (5 nov.) : « une meilleure interface, plus pro, personnalisable comme
// on veut ; cliquer une notification amène directement sur ce qui est arrivé,
// mis en évidence ». La liste est CE QUE LE SERVEUR A ENVOYÉ (ou gardé pendant
// les heures calmes), rangée par lui (`push_journal`) ; une entrée touchée est
// marquée lue et ouvre l'objet par la même adresse que la notification
// (`?tab=…&cible=…`, src/cibleNotif.js) — l'élément est mis en évidence là-bas.
// Règle pure : src/journalNotifs.js. Lectures et écritures : passées par l'app.
import React from 'react';
import { createPortal } from 'react-dom';
import { TYPES_CENTRE, ETAT_CENTRE, entreesDuJournal, estLue, marquerLues, toutLu, parJour, heureCourte, rechercheDe, regrouperLignes, quandRelatif, repartitionNonLues } from './journalNotifs.js';
import { ICONE_FAMILLE, GESTE_FAMILLE } from '../api/_lib/notif-belle.js';
import { SheetShell } from './composants/SheetShell.jsx';
import { EtatPanne } from './composants/EtatPanne.jsx';
import { useOrdinateur } from './natif/Coque.jsx';
import { Attente, Vide } from './natif/index.js';   // (21 nov., ux-reglages) les trois états natifs
import { tr } from './i18n/index.js';

const nomType = (f) => (TYPES_CENTRE.find((t) => t.id === f) || {}).titre || (f === 'test' ? 'Essai' : 'Autre');
// (8 nov.) Une ligne de la cloche : l'icône de la famille, le fait, le texte, le
// geste (ce que fait le toucher) et l'heure dite comme un téléphone.
function LigneNotif({ e, nl, onOuvrir, Icon, retrait = false }) {
  const va = !!rechercheDe(e.url);
  return (
    <button type="button" className={'vrm-cn-ligne' + (nl ? ' is-non-lue' : '') + (retrait ? ' is-retrait' : '')} data-centre-entree={e.seq} data-centre-type={e.famille} data-non-lue={nl ? '1' : '0'} data-centre-url={e.url} onClick={() => onOuvrir(e)}
      aria-label={`${nl ? 'Non lue · ' : ''}${e.titre || 'Notification'}${e.texte ? ' · ' + e.texte : ''}`}>
      <span className="vrm-cn-ic" data-centre-icone={ICONE_FAMILLE[e.famille] || 'bell2'} aria-hidden="true"><Icon name={ICONE_FAMILLE[e.famille] || 'bell2'} size={17}/>{nl ? <span className="vrm-cn-point"/> : null}</span>
      <span className="vrm-cn-corps">
        <span className="vrm-cn-meta"><span>{nomType(e.famille)}</span>{ETAT_CENTRE[e.etat] ? <span className="vrm-cn-etat" data-centre-etat-entree={e.etat}>{ETAT_CENTRE[e.etat]}</span> : null}<time dateTime={new Date(e.t).toISOString()} title={heureCourte(e.t)}>{quandRelatif(e.t)}</time></span>
        <span className="vrm-cn-ti">{e.titre || 'Notification'}</span>
        {e.texte ? <span className="vrm-cn-tx">{e.texte}</span> : null}
        {va && GESTE_FAMILLE[e.famille] ? <span className="vrm-cn-geste" data-centre-geste="">{GESTE_FAMILLE[e.famille]}</span> : null}
      </span>
      {va ? <span className="vrm-cn-chevron" aria-hidden="true"><Icon name="chevron" size={14}/></span> : null}
    </button>
  );
}
// Plusieurs notifications du même genre le même jour : une ligne qui dit combien,
// dépliable (le téléphone n'en a montré qu'une).
function GroupeNotifs({ g, lu, onOuvrir, Icon }) {
  const [ouvert, setOuvert] = React.useState(false);
  const nl = g.items.filter((e) => !estLue(e, lu)).length;
  return (
    <>
      <button type="button" className={'vrm-cn-ligne vrm-cn-groupe' + (nl ? ' is-non-lue' : '')} aria-expanded={ouvert} data-centre-groupe={g.genre} data-centre-groupe-n={g.items.length} onClick={() => setOuvert((v) => !v)}>
        <span className="vrm-cn-ic" aria-hidden="true"><Icon name={ICONE_FAMILLE[g.famille] || 'bell2'} size={17}/>{nl ? <span className="vrm-cn-point"/> : null}</span>
        <span className="vrm-cn-corps">
          <span className="vrm-cn-meta"><span>{nomType(g.famille)}</span><time dateTime={new Date(g.t).toISOString()}>{quandRelatif(g.t)}</time></span>
          <span className="vrm-cn-ti">{g.titre}</span>
          <span className="vrm-cn-tx">Dernier : {g.items[0].titre}{g.items[0].texte ? ' · ' + g.items[0].texte : ''}</span>
          <span className="vrm-cn-geste">{ouvert ? 'Replier' : `Voir les ${g.items.length}`}</span>
        </span>
        <span className={'vrm-cn-chevron' + (ouvert ? ' is-ouvert' : '')} aria-hidden="true"><Icon name="chevron" size={14}/></span>
      </button>
      {ouvert ? g.items.map((e) => <LigneNotif key={e.seq} e={e} nl={!estLue(e, lu)} onOuvrir={onOuvrir} Icon={Icon} retrait/>) : null}
    </>
  );
}

// La cloche de l'en-tête : la pastille dit le nombre de non-lues (rien si 0 ou
// pas su — « pas su » n'affiche jamais « 0 »).
// (15 nov.) Plus de notifications LOCALES (« Où ranger » sur un achat arrivé, retiré : on range un article,
// pas un achat) : la pastille ne compte que le journal.
// (14 nov., refonte de la coque) `alerte` : la ligne de fraîcheur a quelque chose à revoir (un compte pas relu,
// l'extension muette…) — elle ne s'écrit plus en tête de page (jamais au-dessus du titre) : un POINT ambre sur
// la cloche, et la ligne entière (son détail, son geste) en tête de la feuille.
export function BoutonCentreNotifs({ nonLues, onOuvrir, Icon, alerte = false, alerteNom = '' }) {
  const n = Number.isSafeInteger(nonLues) && nonLues > 0 ? nonLues : 0;
  const lib = (n ? `Notifications : ${n} non lue${n > 1 ? 's' : ''}` : 'Notifications') + (alerte && alerteNom ? ` · ${alerteNom}` : '');
  return (
    <button className="vrm-hbtn vrm-cn-cloche" type="button" data-centre-notifs-cloche="" data-non-lues={Number.isSafeInteger(nonLues) ? String(nonLues) : ''}
      aria-label={lib} title={lib} onClick={onOuvrir} data-cn-alerte={alerte ? '1' : undefined}>
      <Icon name="bell2" size={21}/>
      {/* (14 nov., refonte de la coque) « 9+ » au plus : au-delà, le nombre exact est dans la feuille (et lu dans `aria-label`). */}
      {alerte ? <span className="vrm-cn-alerte" data-cn-point-alerte="" aria-hidden="true"/> : null}
      {n ? <span className="vrm-cn-pastille" data-cn-pastille={String(n)} aria-hidden="true">{n > 9 ? '9+' : n}</span> : null}
    </button>
  );
}

// La feuille. `charger()` rend `{ journal: data|null, lu: data|null }` ;
// `ecrireLu(next)` rend true si la base l'a pris.
// (5 nov., chantier H) La feuille est LA feuille de l'app (`SheetShell` : poignée,
// titre, la même croix, portail, retour du navigateur). (15 nov.) Le bloc « À ranger » (un achat arrivé et
// « Première case libre » — la même à tous) est RETIRÉ : on range un article au Stock, jamais un achat.
export function FeuilleCentreNotifs({ onFermer, charger, ecrireLu, onAller, onReglages, Fermer, Icon, z = 9500, enTete = null }) {
  const [etat, setEtat] = React.useState({ entrees: undefined, lu: null, ix: null });
  const [filtre, setFiltre] = React.useState('');
  const ordinateur = useOrdinateur();
  const vivant = React.useRef(true);
  const lire = React.useCallback(async () => {
    setEtat((e) => ({ ...e, entrees: undefined }));
    const r = await charger().catch(() => ({ journal: null, lu: null }));
    if (vivant.current) { const en = entreesDuJournal(r.journal); setEtat({ entrees: en, lu: r.lu, ix: r.journal && Array.isArray(r.journal.ix) ? r.journal.ix : null }); }
  }, [charger]);
  React.useEffect(() => { vivant.current = true; lire(); return () => { vivant.current = false; }; }, [lire]);
  const { entrees, lu, ix } = etat;
  const types = entrees ? TYPES_CENTRE.filter((t) => entrees.some((e) => e.famille === t.id)) : [];
  const visibles = entrees ? entrees.filter((e) => !filtre || e.famille === filtre) : entrees;
  const nonLuesToutes = entrees ? entrees.filter((e) => !estLue(e, lu)).length : 0;
  // (29 nov., finitions-29 — §5) L'en-tête dit le nombre de la PASTILLE (même règle, `repartitionNonLues`) ; le reste des non
  // lues est rangé dessous (« Déjà dans Messages · Ventes · Achats », « plus de 7 j ») — la liste, elle, reste complète.
  const rep = entrees && lu !== null ? repartitionNonLues(ix, lu) : { cloche: null, ailleurs: {}, anciennes: 0 };
  const nonLues = rep.cloche != null ? rep.cloche : nonLuesToutes;
  const reste = rep.cloche != null ? [...['messages', 'ventes', 'achats'].filter((o) => rep.ailleurs[o]).map((o) => tr('cn.deja.' + o, { n: rep.ailleurs[o] })), ...(rep.anciennes ? [tr('cn.deja.anciennes', { n: rep.anciennes })] : [])] : [];
  const resume = entrees && lu !== null && (nonLues > 0 || reste.length) ? (
    <p className="vrm-cn-resume" data-centre-cloche={String(nonLues)} data-centre-ailleurs={reste.length ? JSON.stringify(rep.ailleurs) : undefined} data-centre-anciennes={rep.anciennes ? String(rep.anciennes) : undefined}>
      <b>{tr(nonLues === 1 ? 'cn.nonLue1' : 'cn.nonLuesN', { n: nonLues })}</b>
      {reste.length ? <span className="vrm-cn-resume-reste">{tr('cn.dejaDans', { liste: reste.join(' · ') })}</span> : null}
    </p>) : null;
  // Marquer lu sans attendre la base : l'écran suit tout de suite ; si
  // l'écriture échoue, la prochaine ouverture relit l'état réel.
  const poserLu = (next) => { setEtat((e) => ({ ...e, lu: next })); ecrireLu(next); };
  const ouvrir = (e) => {
    if (lu !== null) poserLu(marquerLues(lu, [e.seq]));
    const q = rechercheDe(e.url);
    onFermer();
    if (q) onAller(q);
  };
  const toutMarquer = () => { if (entrees && entrees.length && lu !== null) poserLu(toutLu(entrees[0].seq, lu)); };
  const groupes = visibles ? parJour(visibles) : [];
  const etatListe = entrees === undefined ? 'lecture' : entrees === null ? 'passu' : entrees.length ? 'lu' : 'vide';
  // ⚠️ (1er déc., coque-logo-nom — Julien : « là ça fait un pop-up qui apparaît comme ça ») À l'ordinateur, le centre n'est plus
  // une fenêtre de 1 080 px posée au milieu (le tableau de travail) : un PANNEAU ancré à droite, comme le centre de notifications
  // de macOS — il glisse du bord droit et y repart, la page reste visible à gauche (voile léger, un clic ferme), Échap ferme,
  // le retour du navigateur ferme. Le contenu est LE MÊME qu'au téléphone (rangé par jour, icône, point des non-lues, filtres,
  // « Tout marquer lu ») : une seule liste, deux contenants. Banc : scripts/bancs/coque-logo-nom.cjs (N1–N3).
  const filtresEtTout = (nonLuesToutes > 0 && lu !== null) || types.length > 1 ? (
    <div className="vrm-cn-barre">
      {types.length > 1 ? (
        <div className="vrm-cn-filtres" role="tablist" aria-label={tr('cn.p.types')}>
          <button type="button" role="tab" aria-selected={!filtre} className={'vrm-cn-filtre' + (!filtre ? ' is-actif' : '')} onClick={() => setFiltre('')}>{tr('cn.p.toutes')}</button>
          {types.map((t) => <button key={t.id} type="button" role="tab" aria-selected={filtre === t.id} data-centre-filtre={t.id} className={'vrm-cn-filtre' + (filtre === t.id ? ' is-actif' : '')} onClick={() => setFiltre(filtre === t.id ? '' : t.id)}>{t.titre}</button>)}
        </div>
      ) : <span/>}
      {!ordinateur && nonLuesToutes > 0 && lu !== null ? <button type="button" className="vrm-cn-lien" data-centre-tout-lu="" onClick={toutMarquer}>{tr('cn.p.toutLu')}</button> : null}
    </div>
  ) : null;
  const liste = (
    <div className="vrm-cn-liste">
      {/* (21 nov., ux-reglages, audit design n° 43) Trois états, trois composants natifs : en cours = `Attente` de la forme des
          rangées (jamais une phrase « Lecture… » au-dessus du vide) · pas su = EtatPanne + Réessayer · vide = `Vide`. */}
      {entrees === undefined ? <div data-centre-attente=""><Attente forme="rangees" n={3} vignette={44}/></div>
        : entrees === null ? (
          <EtatPanne quoi="Tes notifications" raison="La base n’a pas répondu." onReessayer={lire} data-centre-passu=""/>
        ) : !entrees.length ? (
          <div data-centre-vide=""><Vide icone={<Icon name="bell2" size={40}/>} phrase={tr('uxr.vide.notifs')} detail={tr('uxr.vide.notifsDetail')}/></div>
        ) : groupes.map((g) => (
          <div key={g.cle} className="vrm-cn-jour" data-centre-jour={g.cle}>
            <h3 className="vrm-cn-jour-titre">{g.titre}</h3>
            <ul>
              {regrouperLignes(g.items).map((e) => (
                <li key={e.groupe ? e.cle : e.seq}>
                  {e.groupe ? <GroupeNotifs g={e} lu={lu} onOuvrir={ouvrir} Icon={Icon}/> : <LigneNotif e={e} nl={!estLue(e, lu)} onOuvrir={ouvrir} Icon={Icon}/>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      {visibles && filtre && !visibles.length ? <div className="vrm-cn-vide"><span>{tr('cn.p.aucuneType')}</span></div> : null}
    </div>
  );
  const pied = (
    <div className="vrm-cn-pied">
      <button type="button" className="vrm-cn-lien" data-centre-reglages="" onClick={() => { onFermer(); onReglages(); }}>{tr('cn.p.reglages')}</button>
    </div>
  );
  if (ordinateur) {
    return (
      <PanneauCentre onFermer={onFermer} Fermer={Fermer} z={z} etatListe={etatListe} Icon={Icon}
        nonLues={entrees && lu !== null ? nonLues : null}
        toutLu={nonLuesToutes > 0 && lu !== null ? toutMarquer : null}>
        {enTete ? <div className="vrm-cn-entete" data-centre-fraicheur="">{enTete}</div> : null}
        {reste.length ? resume : null}
        {filtresEtTout}
        {liste}
        {pied}
      </PanneauCentre>
    );
  }
  return (
    <SheetShell onClose={onFermer} titre={tr('cn.p.titre')} maxWidth={560} z={z} FermeAuRetour={Fermer}
      className="vrm-cn-feuille" aria-label={tr('cn.p.titre')} data-centre-notifs="" data-centre-etat={etatListe} data-noswipe="1">
      {enTete ? <div className="vrm-cn-entete" data-centre-fraicheur="">{enTete}</div> : null}
      {resume}
      {filtresEtTout}
      {liste}
      {pied}
    </SheetShell>
  );
}

// Le PANNEAU de l'ordinateur : ancré au bord droit, pleine hauteur, 400 px. Il glisse en entrant (240 ms, courbe des tiroirs
// d'iOS) et repart plus vite (180 ms) ; mouvement réduit ⇒ un fondu. Échap, le voile et le retour du navigateur ferment ; le
// focus va au titre à l'ouverture et revient où il était à la fermeture.
function PanneauCentre({ onFermer, Fermer, z, etatListe, nonLues, toutLu, Icon, children }) {
  const [sortie, setSortie] = React.useState(false);
  const titre = React.useRef(null);
  const avant = React.useRef(typeof document !== 'undefined' ? document.activeElement : null);
  const fermer = React.useCallback(() => {
    const reduit = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduit) { onFermer(); return; }
    setSortie(true);
    setTimeout(onFermer, 180);
  }, [onFermer]);
  React.useEffect(() => {
    try { titre.current && titre.current.focus({ preventScroll: true }); } catch (_) { /* rien */ }
    const k = (ev) => { if (ev.key === 'Escape') { ev.preventDefault(); fermer(); } };
    document.addEventListener('keydown', k);
    const retour = avant.current;
    return () => { document.removeEventListener('keydown', k); try { if (retour && retour.focus && document.contains(retour)) retour.focus({ preventScroll: true }); } catch (_) { /* rien */ } };
  }, [fermer]);
  return createPortal(
    <div className="vrm-cn-panneau-racine" data-sortie={sortie ? '1' : '0'} style={{ zIndex: z }}>
      {Fermer ? <Fermer fermer={fermer}/> : null}
      <div className="vrm-cn-voile" aria-hidden="true" onClick={fermer}/>
      <aside className="vrm-cn-panneau" role="dialog" aria-modal="true" aria-labelledby="vrm-cn-panneau-titre" data-centre-notifs="" data-centre-notifs-panneau="" data-centre-etat={etatListe}>
        <header className="vrm-cn-panneau-tete">
          <h2 id="vrm-cn-panneau-titre" ref={titre} tabIndex={-1}>{tr('cn.p.titre')}</h2>
          {Number.isSafeInteger(nonLues) && nonLues > 0 ? <span className="vrm-cn-panneau-n" data-centre-panneau-n={nonLues} aria-label={tr(nonLues === 1 ? 'cn.nonLue1' : 'cn.nonLuesN', { n: nonLues })}>{nonLues}</span> : null}
          <span className="vrm-cn-panneau-espace"/>
          {toutLu ? <button type="button" className="vrm-cn-panneau-btn" data-centre-tout-lu="" onClick={toutLu}><Icon name="check" size={16}/><span>{tr('cn.p.toutLu')}</span></button> : null}
          <button type="button" className="vrm-cn-panneau-fermer" data-centre-fermer="" aria-label={tr('commun.fermer')} onClick={fermer}><Icon name="close" size={18}/></button>
        </header>
        <div className="vrm-cn-panneau-corps">{children}</div>
      </aside>
    </div>,
    document.body,
  );
}
