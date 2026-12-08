// ── LA VITRINE D'ACHATS (4 déc., chantier A2 — Julien choisit la maquette « c » : « Le c est bien ») ───────────────────────
// Un écran qui se lit d'un coup d'œil, au téléphone comme à l'ordinateur :
//   1. sous le grand titre (posé par la coque) : « Décembre · 252 € pour 9 paires » — le montant du MOIS, la même règle que la
//      case « Dépensé » d'avant (passée par l'écran : `mois`), « au moins » quand une part n'est pas lue, « — » si rien n'est sûr ;
//   2. des pastilles de tri « À retirer · En route · À relier » : une pastille n'existe que si son nombre est > 0, et la rangée
//      entière disparaît quand une seule catégorie a quelque chose (« la barre en haut sert à rien si c'est pour un seul colis ») ;
//   3. À RETIRER : rien n'est calculé ici. Les points et leurs colis sont ceux de la section « À retirer » (`pointsARetirer` sur
//      `pickupUnion`, publiés par src/achats/vitrineRetraits.js) ; le comptoir des codes est le même (`Guichet`). (4 déc. soir,
//      Julien : plus de grosses cases) une RANGÉE en longueur par colis COMPTÉ — photo, titre · taille, prix, point et heure, le
//      code en gros et le QR (s'il est fourni — jamais fabriqué) ; un colis « à vérifier » (retourné, date passée…) n'est jamais
//      proposé : « N colis à vérifier » mène au tableau détaillé ;
//   4. les paires en route ou arrivées en GRILLE (2 colonnes au téléphone, 5 à l'ordinateur) : photo, titre · taille, une ligne
//      grise d'état, le prix. Recherche et tri gardés ; « Tableau détaillé » ramène l'écran d'avant.
// UN SEUL NOMBRE PAR CHOSE : « À retirer » = les colis COMPTÉS des points (`colisDuPoint`), la même règle que la section et le
// widget ; un achat que Vinted dit « au point relais » sans preuve d'arrivée n'est pas « à retirer » : il reste « En route »
// (« arrivée à confirmer »), jamais compté deux fois. Code et relais par identité seulement (ceux du colis du point).
import React from 'react';
import { tr } from '../../i18n/index.js';
import { motsVendeur } from '../../profilVendeur.js';
import { colisDuPoint, trierPoints, mentionVerif, grouperParPointTransporteur } from '../../retraitsVue.js';
import { rangeeRetrait } from '../../contenuColis.js';
import { Guichet } from '../Guichet.jsx';
import { lireRetraitsVitrine, abonnerRetraitsVitrine } from '../../achats/vitrineRetraits.js';
import { useTuilesSites } from '../../achats/tuilesAchatsSites.js';
import { useChoixAchats, voitSite, voitCompte } from '../../achats/FiltreAchats.jsx';
import { nomPlateforme } from '../../plateformes.js';
import { STYLE_FLOU } from '../../flouCompte.js';
import { useEssentiel } from '../../AttenteEcran.jsx';
import './achats-vitrine.css';
import AchatsV3 from './AchatsV3.jsx';

const tv = (k, p) => tr(motsVendeur().nom === 'paire' ? k : k + '.art', p);
const PAR_PAGE = 24;
const jourCourt = (jour) => { try { return new Date(jour + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch (_) { return jour; } };

// Les colis à retirer d'UN point, tels que la section les montre : comptés d'abord, puis les « à vérifier » qui gardent un code.
function colisVitrine(p, aides) {
  const d = colisDuPoint(p);
  const vers = (x, compte) => {
    const rg = rangeeRetrait(x) || {};
    const c = x.contenu || null;
    const tx = c && (c.etat === 'relie' || c.etat === 'retour') && c.tx ? String(c.tx) : '';
    const limite = rg.limite && rg.limite.source === 'lue' && rg.limite.jour ? rg.limite.jour : '';
    let qr = ''; try { qr = aides && aides.qrSrc ? aides.qrSrc(x) || '' : ''; } catch (_) { qr = ''; }
    let prix = ''; try { prix = aides && aides.prixDe ? aides.prixDe(x) || '' : ''; } catch (_) { prix = ''; }
    // Titre, photo, code : ceux de `rangeeRetrait` SEULEMENT (la photo n'existe que pour un achat relié par identité ; deux codes en
    // désaccord ⇒ aucun code) — jamais un champ brut du colis.
    return { cle: String(x.cle || x.id || ''), x, p, compte, tx, titre: rg.titre || '', contenuLu: rg.titreDe === 'achat', photo: rg.photo || '', code: rg.code || '', qr, prix, limite };
  };
  return [...d.comptes.map((x) => vers(x, true)), ...d.verif.map((x) => vers(x, false))];
}

// La raison d'un colis « à vérifier », les MÊMES mots que la liste des points (src/natif/RetraitsPoints.jsx `MENTION`).
const MENTION_VERIF = { depasse: 'retraits.m.depasse', 'trop-long': 'retraits.m.tropLong', 'sans-code': 'retraits.m.sansCode', transporteur: 'retraits.m.transporteur', doute: 'retraits.m.doute', autre: 'retraits.m.autre' };

// L'état d'une ligne d'achat en mots (gris), sans rien deviner.
function etatLigne(l, cat) {
  if (cat === 'retirer') return l.limite ? tr('av.etat.avant', { date: jourCourt(l.limite) }) : tr('av.etat.auPoint');
  if (cat === 'confirmer') return tr('av.etat.aConfirmer');
  if (cat === 'route') return tr('av.etat.route');
  if (cat === 'relier') return tr('av.etat.relier');
  const s = l.statut;
  if (s === 'arrive') return tr('av.etat.arrive');
  if (s === 'annule') return tr('av.etat.annule');
  if (s === 'renvoyer') return tr('av.etat.renvoyer');
  // (4 déc., #1734) Un colis pas retiré, reparti chez l'expéditeur : SON état, jamais « à renvoyer ».
  if (s === 'retourne') return tr('ac.section.retourne');
  return tr('av.etat.paye');
}

// UNE RANGÉE « À RETIRER » (4 déc. soir, Julien : « en longueur, avec le QR et tout ça », repris de #1734 en une seule version) :
// photo (achat relié par identité, sinon le logo du transporteur), N° de rangement, titre, prix, « Contenu pas encore lu »,
// relais · ville, la date limite LUE sur SA ligne, le code en gros, le QR FOURNI (rien plutôt qu'une image cassée), « Retiré ».
// Toute la rangée ouvre le comptoir des codes (son titre est LE bouton, étiré) ; « Retiré » passe au-dessus (le geste du comptoir,
// annulable : `aides.retirer`).
function RangeeRetrait({ c, l, aides, Photo, Icon, Logo, lieu, onOuvrir }) {
  const [qrKo, setQrKo] = React.useState(false);
  // (7 déc.) Le transporteur de CE colis (`x.transporteur`), sinon celui du point (comme avant) : son logo et « Colis {transporteur} ».
  const transp = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]);
  const nomT = transp && aides && aides.nomTransporteur ? aides.nomTransporteur(transp) : '';
  const titreBase = (l && l.titre) || c.titre || (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre'));
  const titre = [titreBase, l && l.champs ? l.champs.taille : ''].filter(Boolean).join(' · ');
  const num = (l && l.num) || c.x.num || '';
  const prix = (l && l.prix) || c.prix;
  const photo = (l && l.photo) || c.photo;
  const date = c.limite ? tr('av.avantLe', { date: jourCourt(c.limite) }) : '';
  return (
    <li className="achv-rangee" data-av-rangee={c.cle} data-av-rangee-code={c.code || ''} data-av-rangee-tx={c.tx || ''}>
      <span className="achv-rangee-photo" aria-hidden="true" data-av-photo={photo ? String(photo) : ''}>{photo && Photo ? Photo(photo) : transp && Logo ? <span className="achv-rangee-logo"><Logo cle={transp} taille={30}/></span> : <span className="achv-tuile-vide"/>}</span>
      <span className="achv-rangee-corps">
        <span className="achv-rangee-titre">
          <button type="button" className="achv-rangee-ouvrir" onClick={onOuvrir} aria-label={tr('av.voirCode') + ' · ' + titre}>{num ? <span className="achv-rangee-num">{'N°' + num}</span> : null}<span data-av-titre="">{titre}</span></button>
          {prix ? <b>{prix}</b> : null}
        </span>
        {l || c.contenuLu ? null : <span className="achv-rangee-lieu" data-av-pas-lu="">{tr('retraits.c.pasLuCourt')}</span>}
        {lieu ? <span className="achv-rangee-lieu">{lieu}</span> : null}
        {date ? <span className="achv-rangee-date" data-av-date="">{date}</span> : null}
      </span>
      <span className="achv-rangee-code">
        <span className="achv-lu-seul">{tr('av.codeRetrait')}</span>
        {c.code ? <b data-av-code="">{c.code}</b> : <em>{tr('av.codePasLu')}</em>}
      </span>
      {c.qr && !qrKo ? <span className="achv-rangee-qr" data-av-qr=""><img src={c.qr} alt="" decoding="async" onError={() => setQrKo(true)}/></span> : null}
      {aides && aides.retirer ? <button type="button" className="sb-touche achv-rangee-retire" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + ' · ' + titre}
        onClick={() => { try { aides.retirer(c.x); } catch (_) {} }}>{Icon ? <Icon name="check" size={16}/> : null}<span>{tr('retraits.g.retire')}</span></button> : null}
    </li>
  );
}

function Tuile({ t, Photo, onToucher, marque = false }) {
  const label = [t.titre || tr('av.sansTitre'), t.etat, t.prix, marque ? nomPlateforme(t.site || 'vinted') : ''].filter(Boolean).join(' · ');
  const dedans = (
    <>
      <span className="achv-tuile-photo" aria-hidden="true">
        {t.photo && Photo ? Photo(t.photo) : <span className="achv-tuile-vide"/>}
        {t.code ? <span className="achv-tuile-code" data-av-code={t.code}>{tr('av.code', { code: t.code })}</span> : null}
        {marque ? <span className="achv-tuile-site" data-av-site={t.site || 'vinted'}>{nomPlateforme(t.site || 'vinted')}</span> : null}
      </span>
      <span className="achv-tuile-texte" aria-hidden="true">
        <span className="achv-tuile-titre">{[t.titre || tr('av.sansTitre'), t.taille].filter(Boolean).join(' · ')}</span>
        <span className="achv-tuile-pied"><span className="achv-tuile-etat">{t.etat}</span>{t.prix ? <b className="achv-tuile-prix">{t.prix}</b> : null}</span>
      </span>
    </>
  );
  // (4 déc. soir, A2) Une tuile d'un autre site : son lien (suivi Leboncoin, annonce eBay) s'ouvre ; sans lien, elle se lit sans
  // se toucher (jamais un bouton qui ne fait rien). Un achat d'un AUTRE compte que celui ouvert : estompé, inerte (comme avant).
  const attrsFlou = t.flou ? { 'data-flou': '1', inert: '', 'aria-hidden': 'true', style: STYLE_FLOU } : {};
  return (
    <li className="achv-tuile" data-av-tuile={t.cle} data-av-cat={t.cat} data-av-tuile-site={t.site || 'vinted'} data-av-tuile-compte={t.compteCle || ''} {...attrsFlou}>
      {onToucher ? <button type="button" className="achv-tuile-btn" onClick={onToucher} aria-label={label}>{dedans}</button>
        : t.href ? <a className="achv-tuile-btn" href={t.href} target="_blank" rel="noreferrer" aria-label={label}>{dedans}</a>
          : <div className="achv-tuile-btn achv-tuile-lue" role="group" aria-label={label}>{dedans}</div>}
    </li>
  );
}

// mois : { libelle, montant (texte) | null, auMoins, n } — n : le nombre de paires du mois (null : pas su).
// lignes : les lignes d'achat de l'écran (src/ecrans/Comptabilite.jsx, `lignesP`) ; aRelier : Set des n° de transaction « à relier ».
export default function AchatsVitrine({ mois, lignes, aRelier, onOuvrir, Photo, Icon, ordi = false, onRelier = null, onPoints = null, onCalculette = null, onAjouter = null, onListe = null }) {
  // L'écran Achats attend sa « carte » (src/App.jsx `ESSENTIELS_ECRAN.achats`) : c'était la carte de chiffres ; en vitrine, c'est la
  // ligne du mois. Sans ce signal, l'attente gardait la copie de l'écran par-dessus le titre (vu au banc achats-vitrine).
  useEssentiel('carte', mois ? true : undefined);
  const [ret, setRet] = React.useState(lireRetraitsVitrine);
  React.useEffect(() => abonnerRetraitsVitrine(() => setRet(lireRetraitsVitrine())), []);
  const [filtre, setFiltre] = React.useState('');
  const [q, setQ] = React.useState('');
  const [tri, setTri] = React.useState('recent');
  const [voir, setVoir] = React.useState(PAR_PAGE);
  const [guichet, setGuichet] = React.useState(null);   // { p, depart }

  const aides = ret && ret.aides;
  // (4 déc. soir, A2 — règle 11) Les achats Leboncoin, eBay, Vestiaire : publiés par leurs morceaux (src/achats/tuilesAchatsSites.js).
  const autresSites = useTuilesSites();
  // Le filtre par site de l'onglet (Toutes · Vinted · Leboncoin…) : la vitrine l'applique à ses tuiles. Les colis à retirer et la
  // ligne du mois sont ceux de Vinted (les mêmes règles qu'avant) : sous un autre site, ils se taisent (avant : la section entière).
  // (5 déc.) La rangée Plateformes · Comptes (src/achats/FiltreAchats.jsx) : plusieurs sites, plusieurs comptes. Un achat se montre si
  // SON site est coché (ou aucun) et SON compte (l'identité posée par sa lecture, jamais le nom) est coché (ou aucun).
  const { sites: sitesC, comptes: comptesC } = useChoixAchats();
  // Les colis à retirer et la ligne du mois sont ceux de Vinted : ils se taisent si Vinted n'est pas coché, ou si des comptes
  // sont cochés sans aucun compte Vinted parmi eux.
  const vintedVu = voitSite(sitesC, 'vinted') && (!comptesC.length || comptesC.some((k) => String(k).startsWith('vinted:')));
  const points = ret && ret.lu ? trierPoints((ret.points || []).filter((p) => { const d = colisDuPoint(p); return d.comptes.length + d.verif.length > 0; })) : null;
  // (7 déc., Julien : « Pour les codes de retrait, tri quand même, par point de relais s'il te plaît et par transporteur ») L'ordre
  // des codes : par POINT (nom, le point inconnu en dernier), puis par TRANSPORTEUR du colis, puis le plus récent
  // (src/retraitsVue.js `grouperParPointTransporteur`, la même règle que la liste des points). Aucun colis écarté.
  const nomTransp = (k) => { try { return (aides && aides.nomTransporteur ? aides.nomTransporteur(k) : '') || ''; } catch (_) { return ''; } };
  const groupesPoints = points ? grouperParPointTransporteur(points, { nomTransporteur: nomTransp }) : [];
  const aRetirer = points ? groupesPoints.flatMap((g) => { const parCle = new Map(colisVitrine(g.p, aides).map((c) => [c.x, c])); return g.colis.map((x) => parCle.get(x)).filter(Boolean); }) : [];
  const nRetirer = points ? aRetirer.filter((c) => c.compte).length : null;
  const txRetirer = new Set(aRetirer.filter((c) => c.tx).map((c) => c.tx));
  // (4 déc., Julien par le coordinateur) Proposés au retrait : les colis COMPTÉS seulement. Un colis « à vérifier » (retourné,
  // date passée, sans code…) n'est jamais proposé ici : la règle est celle des points (`colisDuPoint`), la vitrine la consomme ;
  // il reste dit (« N à vérifier ») et visible dans le tableau détaillé.
  const aProposer = aRetirer.filter((c) => c.compte);
  const nVerif = aRetirer.length - aProposer.length;

  // Les tuiles : chaque achat une fois, dans SA catégorie (à retirer prime, puis en route, puis à relier).
  const tuiles = React.useMemo(() => {
    const out = [];
    for (const l of lignes || []) {
      const tx = String(l.cle);
      if (txRetirer.has(tx)) continue;
      const cat = l.statut === 'route' ? 'route' : l.statut === 'retirer' ? 'confirmer' : aRelier && aRelier.has(tx) ? 'relier' : 'autre';
      out.push({ cle: tx, cat, titre: l.titre, taille: l.champs ? l.champs.taille : '', photo: l.photo, prix: l.prix, code: '', etat: etatLigne(l, cat), num: l.num || '', ligne: l, t: l.t || 0, prixN: l.prixNombre,
        site: 'vinted', compte: l.compte || '', compteCle: l.compteCle || '' });
    }
    for (const t of autresSites || []) out.push({ ...t, ligne: null, taille: '' });
    return out;
  }, [aRetirer.map((c) => c.cle + c.code).join(','), lignes, aRelier, autresSites]);   // eslint-disable-line react-hooks/exhaustive-deps

  const duSite = (t) => voitSite(sitesC, t.site || 'vinted') && voitCompte(comptesC, t);
  const nRoute = tuiles.filter((t) => duSite(t) && (t.cat === 'route' || t.cat === 'confirmer')).length;
  const nRelier = tuiles.filter((t) => duSite(t) && t.cat === 'relier').length;
  const pastilles = [
    { cle: 'retirer', n: vintedVu ? (nRetirer || 0) : 0, lib: tr('av.p.retirer') },
    { cle: 'route', n: nRoute, lib: tr('av.p.route') },
    { cle: 'relier', n: nRelier, lib: tr('av.p.relier') },
  ].filter((p) => p.n > 0);
  const avecPastilles = pastilles.length > 1;
  const filtreEff = avecPastilles && pastilles.some((p) => p.cle === filtre) ? filtre : '';

  const mots = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const ordre = { retirer: 0, route: 1, confirmer: 1, relier: 2, autre: 3 };
  const garder = (t) => duSite(t) && (!filtreEff || (filtreEff === 'route' ? (t.cat === 'route' || t.cat === 'confirmer') : t.cat === filtreEff))
    && (!mots.length || mots.every((m) => [t.titre, t.taille, t.num ? 'n°' + t.num : '', t.code, nomPlateforme(t.site || 'vinted')].join(' ').toLowerCase().includes(m)));
  const liste = tuiles.filter(garder).sort((a, b) => {
    if (tri === 'prix-haut') return (b.prixN ?? -1) - (a.prixN ?? -1);
    if (tri === 'prix-bas') return (a.prixN ?? Infinity) - (b.prixN ?? Infinity);
    return (ordre[a.cat] - ordre[b.cat]) || ((b.t || 0) - (a.t || 0));
  });
  const montres = liste.slice(0, voir);

  const ouvrirGuichet = (c) => setGuichet({ p: c.p, depart: c.cle });
  const toucher = (t) => (t.colis || (t.ligne && onOuvrir) ? () => { if (t.colis) ouvrirGuichet(t.colis); else onOuvrir(t.ligne); } : null);
  // La marque du site sur chaque tuile dès que la grille mêle plusieurs sites (sinon elle ne dit rien).
  const marque = new Set(tuiles.map((t) => t.site || 'vinted')).size > 1;

  const ouverture = (p) => { try { const o = aides && aides.ouvertureDe ? aides.ouvertureDe(p) : null; return o && o.phrase ? o.phrase : ''; } catch (_) { return ''; } };
  const nomPoint = (p) => p.nom || tr('av.pointRelais');

  const feuilleGuichet = guichet && aides ? (() => { const d = colisDuPoint(guichet.p); const nomT = ((guichet.p.transporteurs || [])[0] && aides.nomTransporteur) ? aides.nomTransporteur(guichet.p.transporteurs[0]) : '';
    return <Guichet point={guichet.p} colis={[...d.comptes, ...d.verif]} depart={guichet.depart} aides={aides} Photo={ret.Photo || Photo} Icon={Icon} Logo={ret.Logo}
      nomPoint={guichet.p.nom || nomT || tr('retraits.p.pointRelais')} onFermer={() => setGuichet(null)}/>; })() : null;

  // (8 déc., onglets v3) Au téléphone : le dessin v3 (src/natif/ecrans/AchatsV3.jsx), sur les MÊMES nombres et les mêmes listes.
  if (!ordi) return (<>
    <AchatsV3 tuiles={tuiles} duSite={duSite} nRoute={nRoute} nRetirer={vintedVu ? nRetirer : null} vintedVu={vintedVu} groupesPoints={groupesPoints} aProposer={aProposer} aRetirer={aRetirer}
      nomTransp={nomTransp} nomPoint={nomPoint} aides={aides} Logo={ret && ret.Logo} Photo={Photo} toucher={toucher} ouvrirGuichet={ouvrirGuichet}
      q={q} setQ={setQ} tri={tri} setTri={setTri} onRelier={onRelier} onPoints={onPoints} onCalculette={onCalculette} onAjouter={onAjouter} onListe={onListe}/>
    {feuilleGuichet}
  </>);
  return (
    <section className={'achv' + (ordi ? ' achv-ordi' : '')} data-av="" data-av-retirer={nRetirer == null ? '' : String(nRetirer)} data-av-route={String(nRoute)} data-av-relier={String(nRelier)}>
      {vintedVu ? <p className="achv-mois" data-av-mois={mois && mois.montant != null ? 'lu' : 'pas-su'}>
        <span>{mois ? mois.libelle : ''}</span>
        {mois && mois.montant != null ? <> · <b data-av-montant="">{mois.auMoins ? tr('av.auMoins', { montant: mois.montant }) : mois.montant}</b>{mois.n != null ? ' ' + tv('av.pour', { n: mois.n }) : ''}</> : <> · —</>}
      </p> : null}

      <div className="achv-barre">
        {avecPastilles ? (
          <div className="achv-pastilles" role="group" aria-label={tr('av.trier')} data-av-pastilles={String(pastilles.length)}>
            {pastilles.map((p) => (
              <button key={p.cle} type="button" className="achv-pastille" aria-pressed={filtreEff === p.cle ? 'true' : 'false'} data-av-pastille={p.cle} data-av-n={String(p.n)}
                onClick={() => { setFiltre((f) => (f === p.cle ? '' : p.cle)); setVoir(PAR_PAGE); }}>
                <span>{p.lib}</span><b>{p.n}</b>
              </button>
            ))}
          </div>
        ) : <span className="achv-pastilles-vide" data-av-pastilles="0"/>}
        {ordi ? <Outils q={q} setQ={setQ} tri={tri} setTri={setTri} Icon={Icon} ordi/> : null}
      </div>

      {vintedVu && aProposer.length && (!filtreEff || filtreEff === 'retirer') ? (
        <div className="achv-rangees-tri" data-av-rangees={String(aProposer.length)} data-av-tri="point-transporteur" aria-label={tr('av.p.retirer')}>
          {groupesPoints.map((g) => {
            const voit = (c) => c.compte && (!mots.length || mots.every((m) => [c.titre, c.code, c.p && c.p.nom].join(' ').toLowerCase().includes(m)));
            const parCle = new Map(aProposer.map((c) => [c.x, c]));
            const sous = g.transporteurs.map((t) => ({ t, l: t.colis.map((x) => parCle.get(x)).filter((c) => c && voit(c)) })).filter((o) => o.l.length);
            if (!sous.length) return null;
            const nom = g.inconnu ? tr('retraits.tri.pointInconnu') : nomPoint(g.p);
            const sousTitre = g.inconnu ? '' : [g.p.ville && g.p.nom && !String(g.p.nom).includes(g.p.ville) ? g.p.ville : '', ouverture(g.p)].filter(Boolean).join(' · ');
            const n = sous.reduce((a, o) => a + o.l.length, 0);
            return (
              <section key={g.cle} className="achv-point" data-av-point={g.cle} data-av-point-nom={nom} data-av-point-inconnu={g.inconnu ? '1' : '0'}>
                <h3 className="achv-point-tete"><span className="achv-point-nom">{nom}</span><span className="achv-point-n">{n}</span></h3>
                {sousTitre ? <p className="achv-point-sous">{sousTitre}</p> : null}
                {sous.map(({ t, l }) => { const nomT = t.transp ? (nomTransp(t.transp) || t.transp) : tr('retraits.tri.transpInconnu');
                  return (
                    <div key={t.transp || 'aucun'} className="achv-transp" data-av-transp={t.transp || 'aucun'}>
                      <h4 className="achv-transp-tete"><span className="achv-transp-logo" aria-hidden="true">{t.transp && ret && ret.Logo ? <ret.Logo cle={t.transp} taille={20}/> : null}</span><span>{nomT}</span></h4>
                      <ul className="achv-rangees">
                        {l.map((c) => (
                          <RangeeRetrait key={c.cle} c={c} l={c.tx ? (lignes || []).find((x) => String(x.cle) === c.tx) : null} aides={aides} Photo={Photo} Icon={Icon} Logo={ret && ret.Logo}
                            lieu="" onOuvrir={() => ouvrirGuichet(c)}/>))}
                      </ul>
                    </div>); })}
              </section>); })}
        </div>
      ) : null}
      {/* (4 déc. soir, coordinateur) « N colis à vérifier » se déplie : chaque colis, SA raison en une ligne (la même règle et les mêmes
          mots que la liste des points : `mentionVerif`). Jamais proposé au retrait ; toucher ouvre le comptoir (son code reste visible). */}
      {vintedVu && nVerif > 0 && (!filtreEff || filtreEff === 'retirer') ? (
        <details className="achv-verif" data-av-verif={String(nVerif)}>
          <summary className="achv-verif-tete">{tv('av.aVerifier', { n: nVerif })}</summary>
          <ul className="achv-verif-liste">
            {aRetirer.filter((c) => !c.compte).map((c) => { const raison = mentionVerif(c.x) || 'autre';
              const tC = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]);
              const nomT = tC && aides && aides.nomTransporteur ? aides.nomTransporteur(tC) : '';
              const titre = c.titre || (nomT ? tr('retraits.longue.colisDe', { t: nomT }) : tr('av.sansTitre'));
              return (
                <li key={c.cle} data-av-verif-colis={c.cle} data-av-verif-raison={raison}>
                  <button type="button" className="achv-verif-ligne" onClick={() => ouvrirGuichet(c)}>
                    <span className="achv-verif-titre">{[titre, c.code, nomPoint(c.p)].filter(Boolean).join(' · ')}</span>
                    <span className="achv-verif-raison">{tr(MENTION_VERIF[raison] || MENTION_VERIF.autre)}</span>
                  </button>
                </li>
              ); })}
          </ul>
        </details>
      ) : null}

      {!ordi ? <Outils q={q} setQ={setQ} tri={tri} setTri={setTri} Icon={Icon}/> : null}

      {filtreEff === 'retirer' ? null : montres.length ? (
        <ul className="achv-grille" data-av-grille={String(liste.length)}>
          {montres.map((t) => <Tuile key={t.cle} t={t} Photo={Photo} onToucher={toucher(t)} marque={marque}/>)}
        </ul>
      ) : <p className="achv-vide" data-av-vide="">{mots.length || filtreEff ? tr('av.rienIci') : tr('av.aucunAchat')}</p>}
      {liste.length > voir ? <button type="button" className="achv-plus" data-av-plus="" onClick={() => setVoir((v) => v + PAR_PAGE)}>{tr('av.voirPlus', { n: Math.min(PAR_PAGE, liste.length - voir) })}</button> : null}
      {/* (6 déc.) « Tableau détaillé » n'est plus un lien au bas de la grille : le choix « Photos · Liste » est en haut (src/achats/VueAchats.jsx). */}
      {feuilleGuichet}
    </section>
  );
}

function Outils({ q, setQ, tri, setTri, Icon, ordi = false }) {
  return (
    <div className="achv-outils">
      <label className="achv-cherche">
        {Icon ? <Icon name="search" size={18}/> : null}
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={ordi ? tr('av.chercher') : tr('av.chercherCourt')} aria-label={tr('av.chercher')} autoComplete="off" data-av-cherche=""/>
      </label>
      <label className="achv-tri">
        <span className="achv-lu-seul">{tr('av.trierPar')}</span>
        <select value={tri} onChange={(e) => setTri(e.target.value)} data-av-tri="">
          <option value="recent">{tr('av.tri.recent')}</option>
          <option value="prix-haut">{tr('av.tri.prixHaut')}</option>
          <option value="prix-bas">{tr('av.tri.prixBas')}</option>
        </select>
      </label>
    </div>
  );
}
