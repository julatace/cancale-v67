// ── src/natif/ecrans/RetoursUnis.jsx — « RETOURS ET LITIGES » D'ACHATS, UN SEUL DESSIN (27 déc. 2026) ───────────────────────────────────
// Julien : « je veux que ce soit vraiment mieux fait, les retours », « j'ai deux styles, c'est débile ». Une carte par commande, la même que partout
// dans Achats (`.apt-carte`) : photo, titre, prix, compte ; dessous l'étape et SA date limite ; puis le geste utile (« Bordereau », « Déposé »).
// La carte ouvre le détail : la carte de retour complète (src/RetoursLitiges.jsx), la feuille du litige, ou la fiche de l'achat. Aucune règle ici
// (src/achats/retoursUnis.js).
import React from 'react';
import { tr, monnaie, localeCourante } from '../../i18n/index.js';
import { IconeV3 } from '../v3.jsx';
import { Feuille } from '../Feuille.jsx';
import { PhotoCarre } from './AchatsTel.jsx';
import { quandRelatif } from '../RangeeArticle.jsx';
import { attendVendeur } from '../../achats/retoursUnis.js';
import { lazySur } from '../../chargementSur.js';
const Detail = lazySur(() => import('./RetoursDetail.jsx'));

const jourLong = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
export function texteEtape(e) {
  const d = e.limiteIso ? jourLong(e.limiteIso) : '';
  // Pas de bordereau ⇒ il reste à le demander à Vinted (il choisit le transporteur, les frais sont déduits du remboursement : c'est SON choix).
  if (e.etape === 'a-deposer' && e.carte && !e.carte.pdf && !e.depassee) return tr('ru.demander') + (d ? ' · ' + tr('ru.avant', { d }) : '');
  if (e.etape === 'a-deposer') return d ? tr(e.depassee ? 'ru.delaiPasse' : e.carte && e.carte.pdf ? 'ru.imprimerAvant' : 'ru.deposerAvant', { d }) : tr('lit2.etape.a-deposer');
  if (['depose', 'en-route', 'revient', 'relais-vendeur', 'recu-vendeur'].includes(e.etape)) return tr('lit2.etape.' + e.etape);
  if (e.etape === 'suspendue') return tr('ru.suspendue');
  if (['litige', 'annulation', 'rembourse'].includes(e.etape)) return tr('lsi.cas.achat.' + e.etape) + (d && e.etape === 'litige' ? ' · ' + tr('ru.avant', { d }) : '');
  if (e.etape === 'reparti') return tr('ru.reparti');
  if (e.etape === 'perime') return tr('ru.perime');
  return tr('ru.initie');
}
const PRESSES = new Set(['a-deposer', 'litige', 'retour']);

function CarteRetour({ e, Photo, plusieursComptes, avatar, ouvrir, onImprimer, onDepose, onRegle, lireFil = null }) {
  const [etat, setEtat] = React.useState('');
  const c = e.carte, t = e.tuile, prix = (t && t.prix) || (e.montant != null ? monnaie(e.montant) : ''), quand = t ? quandRelatif(t.t) : '', compte = (t && t.compte) || (c && (c.nomCompte || c.compte)) || '';
  const aDeposer = c && (c.etape === 'a-deposer' || c.etape === 'depose');
  const o = (t && t.ligne && t.ligne.o) || (c && c.achat) || null, conv = String((o && o.conversation_id) || (c && c.conv) || (e.fiche && e.fiche.carte && e.fiche.carte.conv) || '');
  const lien = conv ? 'https://www.vinted.fr/inbox/' + encodeURIComponent(conv) : (c && c.vinted) || (e.fiche && e.fiche.geste && e.fiche.geste.url) || '';
  const transp = c && c.transporteur ? String(c.transporteur) : '';
  const gestes = [
    c && c.pdf && aDeposer && onImprimer ? <button key="i" type="button" className="sb-touche apt-touche" data-ru-bordereau={e.tx} disabled={etat === 'occupe'} onClick={async () => { setEtat('occupe'); let r = ''; try { r = await onImprimer(c); } catch (_) { r = 'passu'; } setEtat(r === 'passu' ? 'passu' : ''); }}><IconeV3 nom="imprimer" taille={16}/><span>{tr('lsi.b.bordereau')}</span></button> : null,
    lien && e.etape !== 'rembourse' ? <a key="v" className="sb-touche apt-touche" data-ru-vinted={e.tx} href={lien} target="_blank" rel="noopener noreferrer"><span>{tr(c && !c.pdf && e.etape === 'a-deposer' ? 'ru.obtenir' : ['litige', 'suspendue'].includes(e.etape) ? 'ru.litige' : 'ru.conversation')}</span></a> : null,
    c && aDeposer && !c.faits && onDepose && (c.pdf || c.depose) ? <button key="d" type="button" className="sb-touche apt-touche" data-ru-depose={c.cle} aria-pressed={c.depose ? 'true' : 'false'} onClick={() => onDepose(c.cle)}><IconeV3 nom="coche" taille={16}/><span>{tr('rt.a.depose')}</span></button> : null,
    (e.perime || (c && e.depassee && !c.faits)) && onRegle ? <button key="r" type="button" className="sb-touche apt-touche" data-ru-regle={c.cle} onClick={() => onRegle(c.cle)}><IconeV3 nom="coche" taille={16}/><span>{tr('rt.v.regle')}</span></button> : null,
  ].filter(Boolean);
  // Suspendue : le mot de la liste, puis celui du fil dès qu'il est lu (une lecture, de CETTE conversation).
  const [vendeur, setVendeur] = React.useState(null), uid = String((o && o._acc && o._acc.vinted_user_id) || '');
  React.useEffect(() => { let vivant = true; setVendeur(null); if (e.etape !== 'suspendue' || !conv || !uid || !lireFil) return undefined;
    Promise.resolve(lireFil(uid, conv)).then((m) => { if (vivant) setVendeur(attendVendeur(m)); }).catch(() => {}); return () => { vivant = false; }; }, [e.etape, conv, uid]);   // eslint-disable-line react-hooks/exhaustive-deps
  const titre = e.titre || tr('av.sansTitre');
  return (
    <article className="apt-carte apt-retour" role="listitem" data-ru={e.cle} data-ru-tx={e.tx} data-ru-etape={vendeur ? 'attente-vendeur' : e.etape} data-ru-limite={e.limiteIso ? e.limiteIso.slice(0, 10) : ''}>
      <div className="apt-tete">
        <PhotoCarre src={e.photo} Photo={Photo}/>
        <div className="apt-textes">
          {ouvrir ? <button type="button" className="apt-ouvrir" onClick={ouvrir}><span className="apt-titre n-v3-ligne-titre">{titre}</span></button> : <span className="apt-titre n-v3-ligne-titre">{titre}</span>}
          {prix ? <span className="apt-prix"><b>{prix}</b></span> : null}
          <span className="apt-meta">{plusieursComptes && compte ? <span className="n-tt-article-qui">{avatar && t ? avatar(t) : null}<span className="n-tt-article-qui-nom">{compte}</span></span> : null}{quand ? <time className="n-tt-quand">{quand}</time> : null}</span>
        </div>
      </div>
      <p className={'apt-retour-etape' + (PRESSES.has(e.etape) ? ' est-presse' : '')} data-ru-texte="">{[vendeur ? tr('ru.vendeur') : texteEtape(e), e.etape === 'suspendue' ? tr('ru.sansBordereau') : '', e.etape === 'rembourse' ? '' : transp].filter(Boolean).join(' · ')}</p>
      {gestes.length ? <div className="apt-retour-gestes">{gestes}</div> : null}
      {etat === 'passu' ? <p className="apt-retour-etape" role="status">{tr('lsi.bord.passu')}</p> : null}
    </article>
  );
}

// `l` : retoursUnis(...) déjà filtré par la recherche · `gestes` : { imprimer, preparer, depose, regle } de Comptabilité.
export default function RetoursUnis({ l, Photo, toucher, plusieursComptes = false, avatar = null, gestes = {}, PhotoFiche = null, Icon = null }) {
  const [cle, setCle] = React.useState('');
  const x = cle ? l.find((e) => e.cle === cle) : null;
  const detail = x && ((x.carte && !x.perime) || x.fiche) ? <React.Suspense fallback={null}><Detail x={x} gestes={gestes} Photo={PhotoFiche} Icon={Icon} onFermer={() => setCle('')}/></React.Suspense> : null;
  const ouvrirDe = (e) => ((e.carte && !e.perime) || e.fiche ? () => setCle(e.cle) : e.tuile && toucher ? toucher(e.tuile) : e.carte && e.carte.vinted ? () => { try { window.open(e.carte.vinted, '_blank', 'noopener'); } catch (_) { /* rien */ } } : null);
  return (<>
    <div className="apt-liste" role="list" data-av3-liste="retours" data-av-grille={String(l.length)}>
      {l.map((e) => <CarteRetour key={e.cle} e={e} Photo={Photo} plusieursComptes={plusieursComptes} avatar={avatar} ouvrir={ouvrirDe(e)} onImprimer={gestes.imprimer} onDepose={gestes.depose} onRegle={gestes.regle} lireFil={gestes.lireFil}/>)}
    </div>
    <Feuille ouverte={!!detail} onFermer={() => setCle('')} titre={x ? texteEtape(x) : ''} attrs={{ 'data-ru-feuille': x ? x.cle : '' }}>{detail}{x && x.tuile && toucher && toucher(x.tuile) ? <button type="button" className="sb-touche apt-touche" data-ru-fiche={x.tx} onClick={() => { const f = toucher(x.tuile); setCle(''); if (f) setTimeout(f, 0); }}>{tr('ru.fiche')}</button> : null}</Feuille>
  </>);
}
