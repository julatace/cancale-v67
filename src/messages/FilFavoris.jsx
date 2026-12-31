// ── src/messages/FilFavoris.jsx — « FAVORIS ET OFFRES » AU TÉLÉPHONE (31 déc., lot favoris-iphone) ─────────────────────────────
// Julien (31 déc.) : « L'onglet Favoris sur iPhone, tu peux faire beaucoup mieux. » De haut en bas :
//   1. UNE ligne : les messages automatiques (allumés, le prochain et son heure, envoyés aujourd'hui) ; la toucher ouvre le détail ;
//   2. les offres reçues à trancher (Refuser · Contre-offre · Accepter), quand il y en a ;
//   3. la recherche, le compte, quatre filtres courts ;
//   4. les personnes, le dernier favori d'abord : photo, pseudo, article, prix, « il y a 3 min », l'état en un mot. Toucher ouvre la
//      personne ; glisser : Exclure, Écrire ; « Choisir » : plusieurs à la fois.
// AFFICHAGE SEUL : la règle est ./favorisFil.js ; les données, la porte et les envois restent ceux de PiloteFavoris ; les gestes des
// offres sont `GestesOffreVinted` (Accepter demande toujours). Rien ne part d'ici sans la feuille « Écrire ».
import React from 'react';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { Rangee, Vignette } from '../natif/Rangee.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { ChampRecherche } from '../natif/Page.jsx';
import { ChoixCompte } from '../natif/ChoixCompte.jsx';
import { QuandRelatif } from './QuandRelatif.jsx';
import { MarqueNouveau } from '../vu/Nouveaute.jsx';
import AvanceFavoris, { resumeAvance } from '../favorisPilote/AvanceFavoris.jsx';
import { raisonTexte, gesteTexte } from '../favorisPilote/Centre.jsx';
import { gesteRaison } from '../favorisPilote/centre.js';
import { ExclureMembre } from '../exclusion/ExclureMembre.jsx';
import { FavorisChiffres } from './FavorisChiffres.jsx';
import { filFavoris, parJour, choisie, basculerPersonne, toutChoisir, CLES_FILTRES } from './favorisFil.js';
import './fil-favoris.css';

const PAGE = 40;
const euros = (n) => (Number(n) > 0 ? `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })} €` : '');
const heure = (t) => (Number(t) > 0 ? new Date(Number(t)).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : '');
// L'état en un mot. Les clés sont celles, fermées, de `etatFavori`.
export const motFil = (f) => (f.cle === 'part' ? tr('vfi.e.part', { h: heure(f.at) }) : tr('vfi.e.' + f.cle));
const TON = { achete: 'fort', accepte: 'fort', offre: 'fort', repondu: 'fort', part: 'vif', cours: 'vif' };

// ── 1. La ligne d'état. `avance` : avanceApp() ; `auto` : undefined (on lit) · null (pas su) · la vue du serveur.
function LigneEtat({ avance, auto, maintenant, onOuvrir, onReprendre }) {
  const [vol, setVol] = React.useState(false);
  const r = avance ? resumeAvance(avance, maintenant) : null;
  const etat = auto === undefined ? 'lecture' : auto === null ? 'passu' : !avance ? 'eteint' : avance.etat === 'marche' ? 'marche' : 'arret';
  const texte = etat === 'lecture' ? '\u00a0' : etat === 'passu' ? tr('vfi.auto.passu') : etat === 'eteint' ? tr('vfi.auto.eteint') : r.texte;
  const geste = etat === 'arret' && r.geste ? r.geste(onReprendre) : null;
  const reprendre = async () => { if (vol) return; setVol(true); try { await geste(); } finally { setVol(false); } };
  return (
    <div className="vfi-etat" data-vfi-etat={etat} data-vfi-code={avance ? avance.code : undefined}>
      <button type="button" className="vfi-etat-corps" onClick={onOuvrir} aria-haspopup="dialog" data-vfi-etat-ouvrir="">
        <span className="vfi-temoin" aria-hidden="true"/>
        <span className="vfi-etat-t" role="status" aria-live="polite">{texte}</span>
        {avance && !geste ? <span className="vfi-etat-n" data-vfi-envoyes={String(avance.envoyes)}>{tr('vfi.auto.envoyes', { n: avance.envoyes })}</span> : null}
        {geste ? null : <Chevron/>}
      </button>
      {geste ? <button type="button" className="vfi-touche" disabled={vol} onClick={reprendre} data-vav-reprendre={avance.geste}>{tr('favav.reprendre')}</button> : null}
    </div>
  );
}
const Chevron = () => <svg className="vfi-chevron" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M6 3.5L10.5 8 6 12.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;

// ── 2. Une offre reçue. `gestes(l)` : le nœud `GestesOffreVinted` de Comptabilite (la même porte, le même plancher, la même question).
function Offre({ o, photo, gestes, autreCompte }) {
  const ecart = Number(o.prix) > 0 && o.offre < o.prix ? Math.round((1 - o.offre / o.prix) * 100) : null;
  return (
    <article className="vfi-offre" data-vfi-offre={o.cle} data-vfi-offre-prix={String(o.offre)}>
      <div className="vfi-offre-tete">
        <Vignette src={photo} taille={56} alt=""/>
        <span className="vfi-offre-qui"><b className="vrm-sensible" data-stream-type="acheteur">{o.qui || tr('mf.quelquun')}</b><span>{o.titre || '—'}</span>
          <small>{o.ts ? <QuandRelatif at={o.ts}/> : '—'}{autreCompte ? ' · ' + autreCompte : ''}</small></span>
        <span className="vfi-offre-prix"><b>{euros(o.offre) || '—'}</b>{o.prix && o.prix !== o.offre ? <small><s>{euros(o.prix)}</s>{ecart ? ` −${ecart}\u00a0%` : ''}</small> : null}</span>
      </div>
      {gestes}
    </article>
  );
}

// ── La liste ne saute pas : la rangée que tu regardes reste à sa place quand un favori arrive au-dessus (Safari n'a pas d'ancrage).
class Ancre extends React.Component {
  constructor(p) { super(p); this.ref = React.createRef(); }
  defileur() { let x = this.ref.current; while (x && x !== document.body) { const o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x; x = x.parentElement; } return document.scrollingElement || document.documentElement; }
  getSnapshotBeforeUpdate(avant) {
    if (avant.cle === this.props.cle || !this.ref.current) return null;
    const haut = this.props.sous || 0;
    if (this.ref.current.getBoundingClientRect().top >= haut) return null;   // la liste est encore en vue par le haut : la nouvelle arrive en tête
    for (const e of this.ref.current.querySelectorAll('[data-vfi-rangee]')) { const r = e.getBoundingClientRect(); if (r.bottom > haut) return { k: e.getAttribute('data-vfi-rangee'), y: r.top }; }
    return null;
  }
  componentDidUpdate(p, s, vu) {
    if (!vu || !this.ref.current) return;
    const e = this.ref.current.querySelector(`[data-vfi-rangee="${CSS.escape(vu.k)}"]`); if (!e) return;
    const d = e.getBoundingClientRect().top - vu.y; if (Math.abs(d) < 0.5) return;
    this.defileur().scrollTop += d;
    if (d > 0 && this.props.onDessus) this.props.onDessus();
  }
  haut() { const f = this.defileur(); const y = f.scrollTop + this.ref.current.getBoundingClientRect().top - (this.props.sous || 0) - 40; const lent = !window.matchMedia('(prefers-reduced-motion: reduce)').matches; f.scrollTo({ top: Math.max(0, y), behavior: lent ? 'smooth' : 'auto' }); }
  render() { return <div ref={this.ref} className="vfi-liste" data-vfi-liste="">{this.props.children}</div>; }
}

function Etat({ f }) { return <span className="vfi-mot" data-vfi-mot={f.cle} data-vfi-ton={TON[f.cle] || undefined}>{motFil(f)}</span>; }

export default function FilFavoris({ uid, setUid, comptes = [], personnes = [], lecture = false, pasSu = false, porte = '', luLe = 0, choix, poserChoix, programmes = null, plein = false, onPlein,
  avance = null, auto = null, maintenant = Date.now(), onReprendre, robot = null, reglages = null, offres = null, achats = null, enteteSession = () => ({}), onEcrire, onToutVoir, chiffres = null, mode, setMode, Icon }) {
  const [filtre, setFiltre] = React.useState('tous'), [q, setQ] = React.useState('');
  const [etatOuvert, setEtatOuvert] = React.useState(false), [ouvert, setOuvert] = React.useState(''), [exclure, setExclure] = React.useState(null);
  const [montre, setMontre] = React.useState(PAGE), [dessus, setDessus] = React.useState(false);
  const enMarche = !!(avance && avance.etat === 'marche');
  const suivant = enMarche && auto && auto.suivant ? { n: auto.suivant.n, at: Math.max(Number(auto.suivant.at) || 0, avance.prochain ? Number(avance.prochain.at) || 0 : 0) } : null;
  const minute = Math.floor(maintenant / 60000);   // l'état ne se recalcule pas à chaque seconde
  const S = React.useMemo(() => filFavoris(personnes, { filtre, q, suivant, achats, programmes, maintenant: Date.now() }),
    [personnes, filtre, q, suivant && suivant.n, suivant && suivant.at, achats, programmes, minute]);   // eslint-disable-line react-hooks/exhaustive-deps
  const jours = React.useMemo(() => parJour(S.groupes.slice(0, montre)), [S, montre, minute]);   // eslint-disable-line react-hooks/exhaustive-deps
  const ancre = React.useRef(null), fin = React.useRef(null);
  React.useEffect(() => { setMontre(PAGE); setDessus(false); }, [filtre, q, uid]);
  React.useEffect(() => { const e = fin.current; if (!e || S.groupes.length <= montre) return undefined; const io = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) setMontre((m) => m + PAGE); }, { rootMargin: '900px' }); io.observe(e); return () => io.disconnect(); }, [S.groupes.length, montre]);
  const g0 = ouvert ? S.groupes.find((g) => g.cle === ouvert) || null : null;
  const dernierG = React.useRef(null); if (g0) dernierG.current = g0;
  const fiche = g0 || (ouvert ? dernierG.current : null);
  const ecrireA = (x) => { if (!x) return; setOuvert(''); poserChoix(new Set([x.cle])); onEcrire(); };
  const basculer = (g) => { const r = basculerPersonne(g, choix); if (onPlein) onPlein(r.plein); if (!r.plein) poserChoix(r.choix); };
  const choisissables = S.groupes.filter((g) => g.achoisir).length;
  const tous = toutChoisir(S.groupes), toutPris = tous.size > 0 && [...tous].every((k) => choix && choix.has(k));
  const quitterMode = () => { setMode(false); poserChoix(new Set()); if (onPlein) onPlein(false); };
  const nomDe = (u) => ((comptes.find((c) => String(c.uid) === String(u)) || {}).nom) || '';
  const vide = !S.groupes.length;
  // La photo d'une offre dont l'annonce n'est pas encore lue : celle du favori sur CETTE annonce (même identifiant).
  const photoDe = (item) => ((item && personnes.find((x) => String(x.itemId) === String(item) && x.photo)) || {}).photo || '';
  const nLues = offres ? offres.lignes.length : null;
  const [nOffres] = React.useState(() => { try { return Number(localStorage.getItem('vrm_favoris_offres_n')) || 0; } catch (_) { return 0; } });
  React.useEffect(() => { if (nLues != null) try { localStorage.setItem('vrm_favoris_offres_n', String(nLues)); } catch (_) { /* rien */ } }, [nLues]);
  // La ligne « À vérifier » de Messages, quand elle ne compte RIEN, se tait ici (elle reste dans Messages et Aujourd'hui).
  const racine = React.useRef(null);
  React.useLayoutEffect(() => { const e = racine.current && racine.current.closest('.vrm-main'); if (!e) return undefined; e.setAttribute('data-vfi-ecran', ''); return () => e.removeAttribute('data-vfi-ecran'); }, []);

  const rangee = (g) => {
    const x = g.tete, plus = g.articles.length - 1, prise = choisie(g, choix), nom = g.pseudo || tr('mf.quelquun');
    return <Rangee key={g.cle} vignette={<span className="vfi-photo"><Vignette src={x.photo} taille={56} alt=""/>{plus > 0 ? <span className="vfi-plus" aria-hidden="true">+{plus}</span> : null}</span>}
      titre={<><b className="vfi-nom vrm-sensible" data-stream-type="acheteur">{nom}</b>{x.fil.cle === 'envoye' && x.heure ? <MarqueNouveau genre="favenvois" id={x.cle} t={x.heure}/> : !['exclu', 'deja'].includes(x.fil.cle) ? <MarqueNouveau genre="favoris" id={x.cle} t={x.recu}/> : null}</>}
      valeur={x.recu ? <QuandRelatif at={x.recu}/> : '—'}
      sousTitre={<span className="vfi-sous"><span className="vfi-titre">{x.titre || '—'}</span>{x.prix != null ? <span className="vfi-prix">{euros(x.prix)}</span> : null}{plus > 0 ? <span className="n-lu-seul">{tr('vfi.autres', { n: plus })}</span> : null}</span>}
      detailValeur={<Etat f={x.fil}/>}
      onClick={() => { if (mode) { if (g.achoisir || prise) basculer(g); } else setOuvert(g.cle); }}
      selection={mode ? { cochee: prise, onChange: () => basculer(g), libelle: tr('mf.cocher', { p: nom }), indisponible: !g.achoisir && !prise } : null}
      actions={mode ? null : [g.membre && x.fil.cle !== 'exclu' ? { cle: 'exclure', libelle: tr('excl.fav.ajouter'), ton: 'neutre', onClick: () => setExclure(g) } : null, g.achoisir && !porte ? { cle: 'ecrire', libelle: tr('vfi.ecrire'), ton: 'accent', franc: true, onClick: () => ecrireA(g.achoisir) } : null].filter(Boolean)}
      attrs={{ 'data-vfi-rangee': g.cle, 'data-vmf-rangee': x.id, 'data-vmf-etat': x.etat, 'data-vfi-fil': x.fil.cle, 'data-vfi-articles': String(g.articles.length), 'data-vmf-coche': mode && (g.achoisir || prise) ? (prise ? 'oui' : 'non') : undefined, ...(mode ? { 'aria-pressed': prise ? 'true' : 'false' } : {}) }}/>;
  };

  return (
    <div className="vfi" ref={racine} data-vfi={uid} data-vfi-mode={mode ? 'choisir' : 'voir'}>
      <LigneEtat avance={avance} auto={auto} maintenant={maintenant} onReprendre={onReprendre} onOuvrir={() => setEtatOuvert(true)}/>
      {/* L'extension publie une série sans réglage automatique lu : la phrase du robot, telle quelle (RobotAgent.jsx). */}
      {avance ? null : robot}
      {porte ? <p className="vfi-porte" role="status" data-vmf-raison={porte}>{Icon ? <Icon name="lock" size={14}/> : null}<span>{tr('fp.raison.' + porte)} · {tr('mf.lectureSeule')}</span></p> : null}
      {/* Les offres pas encore lues : la place de la dernière fois est gardée (rien ne descend quand elles arrivent). */}
      {!offres && nOffres > 0 ? <section className="vfi-offres" aria-hidden="true" data-vfi-offres-place=""><h3 className="vfi-h"><span>{tr('vfi.offres')}</span></h3><div className="vfi-offre is-place"/></section> : null}
      {offres && offres.lignes.length ? (
        <section className="vfi-offres" data-vfi-offres={String(offres.lignes.length)} aria-label={tr('vfi.offres')}>
          <h3 className="vfi-h"><span>{tr('vfi.offres')}</span><b>{nombre(offres.lignes.length)}</b></h3>
          <div className="vfi-offres-rail">{offres.lignes.map((o) => <Offre key={o.cle} o={o} photo={o.photo || photoDe(o.item)} gestes={offres.gestes(o)} autreCompte={String(o.uid) !== String(uid) ? nomDe(o.uid) : ''}/>)}</div>
        </section>) : null}
      <div className="vfi-outils" data-vfi-outils="">
        <div className="vfi-cherche"><ChampRecherche valeur={q} onChange={setQ} placeholder={tr('vfi.chercher')} micro={false} attrs={{ 'data-vfi-chercher': '' }}/>
          {comptes.length > 1 ? <ChoixCompte comptes={comptes.map((c) => ({ id: String(c.uid), nom: c.nom || String(c.uid), site: 'vinted' }))} valeur={String(uid)} onChange={(v) => { if (v) setUid(String(v)); }} tous={false} className="vfi-compte" attrsChoix={(c) => ({ 'data-vmf-compte': c.valeur || c.id })}/> : null}</div>
        {!lecture && !personnes.length ? null : <div className="vfi-filtres" role="radiogroup" aria-label={tr('fc.filtres')}>
          {CLES_FILTRES.map((k) => <button key={k} type="button" role="radio" aria-checked={filtre === k} className="vfi-filtre" data-vfi-filtre={k} data-vfi-n={lecture || pasSu ? '' : String(S.comptes[k])} onClick={() => setFiltre(k)}><span>{tr('vfi.f.' + k)}</span>{lecture || (pasSu && !personnes.length) ? null : <b>{nombre(S.comptes[k])}</b>}</button>)}
        </div>}
      </div>
      {dessus ? <button type="button" className="vfi-dessus" data-vfi-dessus="" onClick={() => { setDessus(false); if (ancre.current) ancre.current.haut(); }}>{tr('vfi.dessus')}</button> : null}
      <Ancre ref={ancre} cle={S.groupes.length ? S.groupes[0].cle + '|' + S.groupes.length : ''} sous={150} onDessus={() => setDessus(true)}>
        {lecture && vide ? <div className="vfi-carte" aria-hidden="true" data-vfi-squelette="">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="vfi-sq"><i/><span><i/><i/></span></div>)}</div>
          : vide ? <div className="vfi-vide" data-vmf-passu={pasSu ? '' : undefined} data-vmf-vide={pasSu ? undefined : 'nouveaux'}><p>{tr(pasSu && !personnes.length ? 'mf.pasSu' : personnes.length ? 'fc.videFiltre' : 'mf.vide.nouveaux')}</p>{!pasSu && !personnes.length ? <small>{tr('vfi.videAide')}</small> : null}</div>
          : jours.map((j, i) => <section key={j.jour} className="vfi-jour" data-vfi-jour={j.jour}>
            <h3 className="vfi-h"><span>{tr('vfi.j.' + j.jour)}</span>
              {i === 0 && choisissables ? <span className="vfi-h-gestes">{mode ? <button type="button" className="vfi-lien" data-vmf-tout-cocher={toutPris ? 'non' : 'oui'} onClick={() => poserChoix(toutPris ? new Set() : tous)}>{tr(toutPris ? 'mf.rienCocher' : 'mf.toutCocher')}</button> : null}
                <button type="button" className="vfi-lien" aria-pressed={mode} data-vfi-choisir={mode ? 'oui' : 'non'} onClick={() => (mode ? quitterMode() : setMode(true))}>{tr(mode ? 'vfi.annuler' : 'vfi.choisir')}</button></span> : null}</h3>
            <div className="vfi-carte" role="list">{j.groupes.map(rangee)}</div>
          </section>)}
        {S.groupes.length > montre ? <span ref={fin} className="vfi-fin" aria-hidden="true"/> : null}
      </Ancre>
      {!vide ? <p className="vfi-pied">{[S.vendus ? tr('mf.indispo', { n: S.vendus }) : '', luLe ? tr('vfi.luA', { h: heure(luLe) }) : ''].filter(Boolean).join(' ')}</p> : null}
      {onToutVoir ? <button type="button" className="vfi-lien vfi-autres" data-vmf-tout-voir="" onClick={onToutVoir}>{tr('mf.toutVoir')}</button> : null}

      <Feuille ouverte={etatOuvert} onFermer={() => setEtatOuvert(false)} titre={tr('favav.titre')} detente="auto" attrs={{ 'data-vfi-feuille-etat': '' }}>
        <div className="vfi-feuille">
          {avance ? <AvanceFavoris avance={avance} maintenant={maintenant} onReprendre={onReprendre}/> : <p className="vfi-dit">{tr(auto === undefined ? 'fc.site.lecture' : auto === null ? 'vfi.auto.passu' : 'vfi.auto.eteintAide')}</p>}
          {reglages}
          {chiffres ? <FavorisChiffres personnes={personnes} aEcrire={chiffres.aEcrire} ecrits={chiffres.ecrits}/> : null}
        </div>
      </Feuille>

      <Feuille ouverte={!!g0} onFermer={() => setOuvert('')} titre={fiche ? fiche.pseudo || tr('mf.quelquun') : ''} detente="auto" attrs={{ 'data-vfi-feuille-personne': fiche ? fiche.cle : '' }}
        pied={fiche && fiche.achoisir ? <Bouton variante="plein" large indisponible={!!porte} raison={porte ? tr('fp.raison.' + porte) : ''} onClick={() => ecrireA(fiche.achoisir)} attrs={{ 'data-vfi-ecrire': fiche.achoisir.id }}>{tr('vfi.ecrireA', { p: fiche.pseudo || tr('mf.quelquun') })}</Bouton> : null}>
        {fiche ? <div className="vfi-feuille">
          <Groupe>
            {fiche.articles.map((x) => <Rangee key={x.cle} vignette={<Vignette src={x.photo} taille={56} alt=""/>} titre={x.titre || '—'} lignes={2} valeur={euros(x.prix) || '—'} valeurForte
              sousTitre={<>{x.recu ? <QuandRelatif at={x.recu}/> : '—'} · {motFil(x.fil)}{x.fil.cle === 'envoye' && x.heure ? ' ' + tr('vfi.aHeure', { h: heure(x.heure) }) : ''}</>} sousLignes={2} detailValeur={x.offre ? tr('vfi.offre', { prix: euros(x.offre) }) : ''}
              note={x.raison ? raisonTexte(x.raison) + ' · ' + gesteTexte(gesteRaison(x.raison)) : ''} href={x.itemId ? `https://www.vinted.fr/items/${encodeURIComponent(x.itemId)}` : ''} fin="chevron" attrs={{ 'data-vfi-article': x.itemId, 'data-vfi-article-fil': x.fil.cle }}/>)}
          </Groupe>
          {fiche.membre ? <Groupe><ExclureMembre membre={fiche.membre} compte={uid} nomCompte={nomDe(uid)} pseudo={fiche.pseudo} headers={enteteSession}/></Groupe> : null}
        </div> : null}
      </Feuille>
      {exclure ? <ExclureMembre key={exclure.cle} direct onFin={() => setExclure(null)} membre={exclure.membre} compte={uid} nomCompte={nomDe(uid)} pseudo={exclure.pseudo} headers={enteteSession}/> : null}
    </div>
  );
}
