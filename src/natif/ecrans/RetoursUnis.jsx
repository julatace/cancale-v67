// ── src/natif/ecrans/RetoursUnis.jsx — « RETOURS ET LITIGES » D'ACHATS, UN SEUL DESSIN (27 déc. 2026) ───────────────────────────────────
// Julien : « je veux que ce soit vraiment mieux fait, les retours », « j'ai deux styles, c'est débile ». Une carte par commande, la même que partout
// dans Achats (`.apt-carte`) : photo, titre, prix, compte ; dessous l'étape et SA date limite ; puis le geste utile (« Bordereau », « Déposé »).
// La carte ouvre le détail : la carte de retour complète (src/RetoursLitiges.jsx), la feuille du litige, ou la fiche de l'achat. Aucune règle ici
// (src/achats/retoursUnis.js).
import React from 'react';
import { tr, monnaie, localeCourante } from '../../i18n/index.js';
import { IconeV3 } from '../v3.jsx';
import { Feuille } from '../Feuille.jsx';
import { quandRelatif } from '../RangeeArticle.jsx';
import { attendVendeur } from '../../achats/retoursUnis.js';
import { lazySur } from '../../chargementSur.js';
import RangeeAchat, { ListeRangees } from './RangeeAchat.jsx';   // (30 déc.) LA rangée d'Achats
import { nomDuTransporteur, cleTransporteur } from '../../transporteursVisuels.js';
const Detail = lazySur(() => import('./RetoursDetail.jsx'));

const jourCourt = (iso) => { try { return new Date(iso).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return ''; } };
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
// (2 janv. 2027) Un retour parti ne demande plus rien : ni impression, ni date limite.
const PARTIS = new Set(['depose', 'en-route', 'relais-vendeur', 'recu-vendeur', 'revient']);
const PRESSES = new Set(['a-deposer', 'litige', 'retour']);

// ── (29 déc., Julien : « Retours, améliorer un peu le design ») LA FRISE D'UN RETOUR, dans l'esprit des rangées « En chemin » :
// Retour demandé → Renvoyé → Reçu par le vendeur → Remboursé. AUCUNE règle ici : l'étape est celle que `etapeRetour` a déjà posée
// (src/achats/retoursUnis.js), seulement rangée sur quatre pas. Un litige, une annulation ou un avis sans nouvelles n'est pas un
// renvoi : pas de frise (la phrase de l'étape reste seule). « Revient vers toi » reste au pas « Renvoyé », marqué à voir.
export const ETAPES_RETOUR = ['demande', 'renvoye', 'recu', 'rembourse'];
const PAS_DE = { retour: 0, initie: 0, 'a-deposer': 0, suspendue: 0, depose: 1, 'en-route': 1, 'relais-vendeur': 1, revient: 1, reparti: 1, 'recu-vendeur': 2, rembourse: 3 };
export const pasRetour = (etape) => (Object.prototype.hasOwnProperty.call(PAS_DE, etape) ? PAS_DE[etape] : null);
function FriseRetour({ etape }) {
  const i = pasRetour(etape);
  if (i == null) return null;
  const fini = i === ETAPES_RETOUR.length - 1;
  return (
    <ol className="ru-frise" data-ru-pas={ETAPES_RETOUR[i]} data-ru-fini={fini ? '1' : undefined} data-ru-alerte={etape === 'revient' ? '1' : undefined} aria-label={tr('ru.pas.' + ETAPES_RETOUR[i])}>
      {ETAPES_RETOUR.map((k, j) => <li key={k} className="ru-pas" data-fait={j < i || (fini && j === i) ? '1' : undefined} data-actif={j === i && !fini ? '1' : undefined} aria-current={j === i ? 'step' : undefined}>
        <i aria-hidden="true"/><span>{tr('ru.pas.' + k)}</span></li>)}
    </ol>
  );
}

function CarteRetour({ e, Photo, plusieursComptes, avatar, ouvrir, onImprimer, onDepose, onRegle, lireFil = null }) {
  const [etat, setEtat] = React.useState('');
  const c = e.carte, t = e.tuile, prix = (t && t.prix) || (e.montant != null ? monnaie(e.montant) : ''), quand = t ? quandRelatif(t.t) : '', compte = (t && t.compte) || (c && (c.nomCompte || c.compte)) || '';
  const aDeposer = c && (c.etape === 'a-deposer' || c.etape === 'depose');
  const o = (t && t.ligne && t.ligne.o) || (c && c.achat) || null, conv = String((o && o.conversation_id) || (c && c.conv) || (e.fiche && e.fiche.carte && e.fiche.carte.conv) || '');
  const lien = conv ? 'https://www.vinted.fr/inbox/' + encodeURIComponent(conv) : (c && c.vinted) || (e.fiche && e.fiche.geste && e.fiche.geste.url) || '';
  const transp = c && c.transporteur ? String(c.transporteur) : '';
  const avecFrise = pasRetour(e.etape) != null;
  let transpCle = ''; try { transpCle = transp ? (cleTransporteur(transp) || '') : ''; } catch (_) { transpCle = ''; }
  const suivi = c && c.suivi && !c.suiviPartage ? String(c.suivi) : '';
  // Le montant, seulement LU : le remboursement constaté, sinon ce que tu as payé (jamais deviné).
  const montantDit = c && c.rembourse && c.rembourse.etat === 'oui' && Number(c.rembourse.montant) > 0 ? { cle: 'rembourse', m: monnaie(Number(c.rembourse.montant)) }
    : e.montant != null && Number(e.montant) > 0 && !(t && t.prix) ? { cle: 'paye', m: monnaie(Number(e.montant)) } : null;
  const gestes = [
    c && c.pdf && c.etape === 'a-deposer' && onImprimer ? <button key="i" type="button" className="sb-touche apt-touche" data-ru-bordereau={e.tx} disabled={etat === 'occupe'} onClick={async () => { setEtat('occupe'); let r = ''; try { r = await onImprimer(c); } catch (_) { r = 'passu'; } setEtat(r === 'passu' ? 'passu' : ''); }}><IconeV3 nom="imprimer" taille={16}/><span>{tr('lsi.b.bordereau')}</span></button> : null,
    // (1er janv. 2027) Lu sur Kops ou Souk, son bordereau pas encore récupéré : le même geste que SA feuille (« Ouvrir dans Kops »), plus Vinted.
    c && !c.pdf && c.etape === 'a-deposer' && c.sansPdf && c.sansPdf.raison === 'outil-pas-recupere' && c.sansPdf.lien ? <a key="o" className="sb-touche apt-touche" data-ru-outil={e.tx} href={c.sansPdf.lien} target="_blank" rel="noopener noreferrer"><span>{tr('retourAF.ouvrirDans', { o: c.via === 'souk' ? 'Souk' : 'Kops' })}</span></a> : null,
    lien && e.etape !== 'rembourse' ? <a key="v" className="sb-touche apt-touche" data-ru-vinted={e.tx} href={lien} target="_blank" rel="noopener noreferrer"><span>{tr(c && !c.pdf && e.etape === 'a-deposer' ? 'ru.obtenir' : ['litige', 'suspendue'].includes(e.etape) ? 'ru.litige' : 'ru.conversation')}</span></a> : null,
    c && aDeposer && !c.faits && onDepose ? <button key="d" type="button" className="sb-touche apt-touche" data-ru-depose={c.cle} aria-pressed={c.depose ? 'true' : 'false'} onClick={() => onDepose(c.cle, c)}>{c.depose ? null : <IconeV3 nom="coche" taille={16}/>}<span>{tr(c.depose ? 'rt.a.partiAnnuler' : 'rt.a.parti')}</span></button> : null,
    (e.perime || (c && e.depassee && !c.faits)) && onRegle ? <button key="r" type="button" className="sb-touche apt-touche" data-ru-regle={c.cle} onClick={() => onRegle(c.cle)}><IconeV3 nom="coche" taille={16}/><span>{tr('rt.v.regle')}</span></button> : null,
  ].filter(Boolean);
  // Suspendue : le mot de la liste, puis celui du fil dès qu'il est lu (une lecture, de CETTE conversation).
  const [vendeur, setVendeur] = React.useState(null), uid = String((o && o._acc && o._acc.vinted_user_id) || '');
  React.useEffect(() => { let vivant = true; setVendeur(null); if (e.etape !== 'suspendue' || !conv || !uid || !lireFil) return undefined;
    Promise.resolve(lireFil(uid, conv)).then((m) => { if (vivant) setVendeur(attendVendeur(m)); }).catch(() => {}); return () => { vivant = false; }; }, [e.etape, conv, uid]);   // eslint-disable-line react-hooks/exhaustive-deps
  const titre = e.titre || tr('av.sansTitre');
  // (30 déc., maquette approuvée : « un design pour tout ») LA rangée d'Achats (RangeeAchat) : la photo, le titre, le point en petit avec le
  // transporteur, l'étape en étiquette et SA date limite ; le geste utile (« Bordereau », « Déposé », « Réglé », Vinted) à droite. La rangée
  // ouvre le détail (la carte de retour complète, le litige, ou la fiche de l'achat).
  const l2 = t && t.ligne;
  const point = (c && c.point) || (l2 && l2.point && l2.point.nom) || '';
  const court = vendeur ? tr('ru.vendeur') : e.etape === 'rembourse' ? (montantDit && montantDit.cle === 'rembourse' ? tr('ra.etat.remb', { m: montantDit.m }) : tr('ra.etat.rembourse'))
    : e.etape === 'a-deposer' ? tr('lit2.etape.a-deposer') : ['depose', 'en-route', 'revient', 'relais-vendeur', 'recu-vendeur'].includes(e.etape) ? tr('lit2.etape.' + e.etape)
    : e.etape === 'suspendue' ? tr('ru.suspendue') : ['litige', 'annulation'].includes(e.etape) ? tr('lsi.cas.achat.' + e.etape) : e.etape === 'reparti' ? tr('ru.reparti') : e.etape === 'perime' ? tr('ru.perime') : tr('ru.initie');
  const ton = e.etape === 'rembourse' || e.etape === 'perime' ? 'gris' : PRESSES.has(e.etape) || e.depassee ? 'geste' : 'teal';
  const date = PARTIS.has(e.etape) ? (c && (c.faits && c.faits.deposeAt || c.depose && c.depose.le) ? jourCourt(c.faits && c.faits.deposeAt || c.depose.le) : '') : e.limiteIso ? tr('ru.avant', { d: jourCourt(e.limiteIso) }) : quand;
  const phrase = [vendeur ? tr('ru.vendeur') : texteEtape(e), e.etape === 'suspendue' ? tr('ru.sansBordereau') : ''].filter(Boolean).join(' · ');   // la phrase entière (titre de la date, lecteur d'écran)
  const geste = gestes.length ? <span className="ru-gestes">{e.etape === 'depose' ? gestes.filter((g) => g.key === 'd') : e.etape === 'a-deposer' ? gestes.filter((g, i) => i === 0 || g.key === 'd') : gestes[0]}</span> : null;
  return (<>
    <RangeeAchat photos={[e.photo || '']} Photo={Photo} titre={titre} taille={(t && t.taille) || ''} transp={transpCle ? { cle: transpCle, nom: nomDuTransporteur(transpCle) || transp } : null} point={point}
      num={t && t.num ? String(t.num) : ''} etat={{ cle: e.etape, texte: court, ton }} date={date} dateTitre={phrase} onToucher={ouvrir || null} geste={geste}
      prix={prix} compte={plusieursComptes ? compte : ''} avatar={plusieursComptes && t && t.compte && avatar ? avatar(t) : null}
      libelle={[titre, phrase, prix, plusieursComptes ? compte : ''].filter(Boolean).join(' · ')}
      attrs={{ 'data-ru': e.cle, 'data-ru-tx': e.tx, 'data-ru-etape': vendeur ? 'attente-vendeur' : e.etape, 'data-ru-limite': e.limiteIso ? e.limiteIso.slice(0, 10) : '', 'data-ra-mode': 'retours' }}/>
    {etat === 'passu' ? <p className="apt-retour-etape" role="status">{tr('lsi.bord.passu')}</p> : null}
  </>);
}

// `l` : retoursUnis(...) déjà filtré par la recherche · `gestes` : { imprimer, preparer, depose, regle } de Comptabilité.
export default function RetoursUnis({ l, Photo, toucher, plusieursComptes = false, avatar = null, gestes = {}, PhotoFiche = null, Icon = null, cle: cleListe = 'retours' }) {
  const [cle, setCle] = React.useState('');
  const x = cle ? l.find((e) => e.cle === cle) : null;
  const detail = x && ((x.carte && !x.perime) || x.fiche) ? <React.Suspense fallback={null}><Detail x={x} gestes={gestes} Photo={PhotoFiche} Icon={Icon} onFermer={() => setCle('')}/></React.Suspense> : null;
  const ouvrirDe = (e) => ((e.carte && !e.perime) || e.fiche ? () => setCle(e.cle) : e.tuile && toucher ? toucher(e.tuile) : e.carte && e.carte.vinted ? () => { try { window.open(e.carte.vinted, '_blank', 'noopener'); } catch (_) { /* rien */ } } : null);
  return (<>
    <ListeRangees attrs={{ 'data-av3-liste': cleListe, 'data-av-grille': String(l.length) }}>
      {l.map((e) => <CarteRetour key={e.cle} e={e} Photo={Photo} plusieursComptes={plusieursComptes} avatar={avatar} ouvrir={ouvrirDe(e)} onImprimer={gestes.imprimer} onDepose={gestes.depose} onRegle={gestes.regle} lireFil={gestes.lireFil}/>)}
    </ListeRangees>
    <Feuille ouverte={!!detail} onFermer={() => setCle('')} titre={x ? texteEtape(x) : ''} attrs={{ 'data-ru-feuille': x ? x.cle : '' }}>{detail}{x && x.tuile && toucher && toucher(x.tuile) ? <button type="button" className="sb-touche apt-touche" data-ru-fiche={x.tx} onClick={() => { const f = toucher(x.tuile); setCle(''); if (f) setTimeout(f, 0); }}>{tr('ru.fiche')}</button> : null}</Feuille>
  </>);
}
