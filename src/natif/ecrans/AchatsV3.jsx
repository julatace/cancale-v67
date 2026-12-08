// ── ACHATS AU TÉLÉPHONE, LE DESSIN v3 (8 déc. — Julien : « tu appliques exactement ce que j'ai validé », « je veux vraiment
// que tout soit parfait ») ─────────────────────────────────────────────────────────────────────────────────────────────────
// La maquette validée (v3.html, écrans « Achats » et « À retirer ») :
//   · trois tuiles En route · À retirer · Arrivés (À retirer cerclée d'encre quand un colis attend) ; une tuile se touche ;
//   · la rangée « Action ⌄ · Récents ⌄ · filtre · ⋯ » ;
//   · « En route · N » puis la liste groupée (photo 48, titre, camion + point · date, prix) ;
//   · une liste « Relier achats et ventes › · Points relais › » ;
//   · « À retirer » : la ligne « N colis à vérifier · Voir › », puis par point (« Point · Ville ») une carte par colis : le QR FOURNI,
//     le code en gros, « Transporteur · avant le … », la coche « Retiré ».
// AUCUN NOMBRE N'EST CALCULÉ ICI : la vitrine (src/natif/ecrans/AchatsVitrine.jsx) passe ses comptes — « À retirer » = les colis
// COMPTÉS des points (`colisDuPoint`, la règle de la section, du widget et de Ma journée, §5) ; « En route » = les achats en route ou
// « arrivée à confirmer » (le même `nRoute` que ses pastilles d'hier) ; « Arrivés » = les achats arrivés de la liste. Chaque tuile
// montre la liste de SON nombre : la tuile et l'en-tête de sa liste disent le même chiffre.
// Rien n'est perdu : Action porte Relier, Calculette, Ajouter un achat et la liste détaillée ; « ⋯ » ouvre la feuille de la tête
// d'Achats (Ajouter, Retrouver un colis, Arrivée, le compte, l'aide) ; le filtre ouvre la recherche ; les achats à relier, en retour,
// payés et annulés gardent chacun leur section.
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Tuiles, Tuile, RangeePilules, Pilule, PiluleMenu, IconeV3, ListeGroupee, LigneListe, LigneAlerte } from '../v3.jsx';
import './achats-v3.css';

const PAR_PAGE = 30;
const jourMs = (ms) => { try { return ms ? new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : ''; } catch (_) { return ''; } };
const jourIso = (j) => { try { return new Date(j + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' }); } catch (_) { return j; } };
// Un geste de la tête d'Achats (le même bouton, le même chemin) : la feuille « ⋯ », le scanner de la barre.
const toucherTete = (sel) => { try { const b = document.querySelector(sel); if (b) { b.click(); return true; } } catch (_) {} return false; };

// Une rangée d'achat de la v3 : photo, titre, icône + point (ou transporteur) · date, prix.
function RangeeAchat({ t, Photo, onToucher }) {
  const l = t.ligne;
  const lieu = l ? ((l.point && l.point.nom) || (l.transporteur && !l.transporteur.raison && l.transporteur.nom) || '') : '';
  const ic = t.cat === 'route' || t.cat === 'confirmer' ? 'camion' : t.cat === 'relier' ? 'lien' : l && (l.statut === 'retourne' || l.statut === 'renvoyer') ? 'repub' : l && l.statut === 'arrive' ? 'maison' : 'colis';
  const sous = [t.cat === 'route' && lieu ? lieu : t.etat, jourMs(t.t)].filter(Boolean).join(' · ');
  return (
    <LigneListe image={t.photo && Photo ? Photo(t.photo) : null} titre={[t.titre || tr('av.sansTitre'), t.taille].filter(Boolean).join(' · ')}
      sous={<><IconeV3 nom={ic}/><span>{sous}</span></>} valeur={t.prix || null} onClick={onToucher || null}
      attrs={{ 'data-av-tuile': t.cle, 'data-av-cat': t.cat, 'data-av-tuile-site': t.site || 'vinted', 'data-av-tuile-compte': t.compteCle || '' }}/>
  );
}

// Une carte « code de retrait » (écran À retirer) : le QR FOURNI (sinon la place reste au logo du transporteur), le code, la coche.
function CarteCode({ c, sous, aides, Logo, onOuvrir }) {
  const [qrKo, setQrKo] = React.useState(false);
  const transp = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]);
  const code = c.code ? String(c.code).replace(/^(\d{3})(\d{3})$/, '$1 $2') : '';
  return (
    <div className="n-v3-ligne av3-code" role="listitem" data-av-rangee={c.cle} data-av-rangee-code={c.code || ''} data-av-rangee-tx={c.tx || ''} data-av-compte={c.compte ? '1' : '0'}>
      <button type="button" className="n-v3-ligne-corps av3-code-corps" onClick={onOuvrir} aria-label={[tr('av.voirCode'), c.titre, code].filter(Boolean).join(' · ')}>
        <span className="av3-qr" aria-hidden="true" data-av-qr={c.qr && !qrKo ? '' : undefined}>
          {c.qr && !qrKo ? <img src={c.qr} alt="" decoding="async" onError={() => setQrKo(true)}/> : transp && Logo ? <Logo cle={transp} taille={30}/> : <IconeV3 nom="colis" taille={22}/>}
        </span>
        <span className="n-v3-ligne-textes">
          {code ? <span className="av3-code-n" data-av-code="">{code}</span> : <span className="av3-code-n av3-code-vide">{tr('av.codePasLu')}</span>}
          <span className="n-v3-ligne-sous">{sous}</span>
        </span>
      </button>
      {aides && aides.retirer && c.compte ? (
        <button type="button" className="av3-chk" data-av-retire={c.cle} aria-label={tr('retraits.g.retire') + (c.titre ? ' · ' + c.titre : '')}
          onClick={() => { try { aides.retirer(c.x); } catch (_) {} }}><IconeV3 nom="coche" taille={16}/></button>
      ) : null}
    </div>
  );
}

export default function AchatsV3({ tuiles, duSite, nRoute, nRetirer, vintedVu, groupesPoints, aProposer, aRetirer, nomTransp, nomPoint, aides, Logo,
  Photo, toucher, ouvrirGuichet, q, setQ, tri, setTri, onRelier, onPoints, onCalculette, onAjouter, onListe }) {
  const [vue, setVue] = React.useState('');   // '' · 'route' · 'retirer' · 'arrive'
  const [cherche, setCherche] = React.useState(!!q);
  const [voir, setVoir] = React.useState(PAR_PAGE);
  const [verifOuvert, setVerifOuvert] = React.useState(false);

  // « À retirer » est un écran de la v3 (son grand titre) : la barre du haut le dit tant qu'il est ouvert ; retoucher l'onglet Achats
  // (ou la tuile) revient à Achats.
  React.useEffect(() => {
    try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: vue === 'retirer' ? { tab: 'achats', titre: tr('av.p.retirer') } : null })); } catch (_) {}
  }, [vue]);
  React.useEffect(() => () => { try { window.dispatchEvent(new CustomEvent('vrm:titre-v3', { detail: null })); } catch (_) {} }, []);
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail === 'achats') setVue(''); };
    window.addEventListener('vrm:onglet-retouche', f); return () => window.removeEventListener('vrm:onglet-retouche', f);
  }, []);

  const vus = tuiles.filter(duSite);
  const arrives = vus.filter((t) => t.ligne && t.ligne.statut === 'arrive');
  const nArrives = arrives.length;
  const choisir = (v) => { setVue((x) => (x === v ? '' : v)); setVoir(PAR_PAGE); try { window.scrollTo(0, 0); } catch (_) {} };

  const mots = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const trouve = (t) => !mots.length || mots.every((m) => [t.titre, t.taille, t.num ? 'n°' + t.num : '', t.code, t.ligne && t.ligne.point && t.ligne.point.nom].join(' ').toLowerCase().includes(m));
  const trier = (l) => [...l].sort((a, b) => (tri === 'prix-haut' ? (b.prixN ?? -1) - (a.prixN ?? -1) : tri === 'prix-bas' ? (a.prixN ?? Infinity) - (b.prixN ?? Infinity) : (b.t || 0) - (a.t || 0)));
  const route = trier(vus.filter((t) => (t.cat === 'route' || t.cat === 'confirmer') && trouve(t)));
  const relier = trier(vus.filter((t) => t.cat === 'relier' && trouve(t)));
  const suivre = trier(vus.filter((t) => t.cat === 'autre' && t.ligne && ['retourne', 'renvoyer', 'paye'].includes(t.ligne.statut) && trouve(t)));
  const autresSites = trier(vus.filter((t) => !t.ligne && trouve(t)));
  const arrivesL = trier(arrives.filter(trouve));
  const annules = trier(vus.filter((t) => t.ligne && t.ligne.statut === 'annule' && trouve(t)));

  const liste = (titre, l, cle) => (l.length ? (
    <ListeGroupee key={cle} titre={`${titre} · ${l.length.toLocaleString()}`} attrs={{ 'data-av3-liste': cle, 'data-av-grille': String(l.length) }}>
      {l.slice(0, voir).map((t) => <RangeeAchat key={t.cle} t={t} Photo={Photo} onToucher={toucher(t)}/>)}
    </ListeGroupee>
  ) : null);
  const plus = (n) => (n > voir ? <div className="av3-plus"><Pilule onClick={() => setVoir((v) => v + PAR_PAGE)} attrs={{ 'data-av-plus': '' }}>{tr('av.voirPlus', { n: Math.min(PAR_PAGE, n - voir) })}</Pilule></div> : null);

  const optionsAction = [
    onRelier ? { cle: 'relier', libelle: tr('glisser.entree') } : null,
    onAjouter ? { cle: 'ajouter', libelle: tr('ach.plus.ajouter') } : null,
    onCalculette ? { cle: 'calculette', libelle: tr('achats.calculette') } : null,
    onListe ? { cle: 'liste', libelle: tr('v3.ach.liste') } : null,
  ].filter(Boolean);
  const agir = (v) => { if (v === 'relier') onRelier(); else if (v === 'ajouter') onAjouter(); else if (v === 'calculette') onCalculette(); else if (v === 'liste') onListe(); };
  const libTri = { recent: tr('v3.ach.recents'), 'prix-haut': tr('av.tri.prixHaut'), 'prix-bas': tr('av.tri.prixBas') };

  // ── L'écran « À retirer » ──
  if (vue === 'retirer') {
    const verif = aRetirer.filter((c) => !c.compte);
    const parCle = new Map(aRetirer.map((c) => [c.x, c]));
    const sousDe = (c) => {
      const tC = (c.x && c.x.transporteur && c.x.transporteur !== 'autre' ? c.x.transporteur : '') || (c.p && (c.p.transporteurs || [])[0]);
      return [tC ? (nomTransp(tC) || '') : '', !c.compte ? tr('v3.ach.aVerifier') : c.limite ? tr('av.avantLe', { date: jourIso(c.limite) }) : tr('av.etat.auPoint')].filter(Boolean).join(' · ');
    };
    return (
      <section className="av3" data-av3="retirer" data-av-retirer={String(nRetirer == null ? '' : nRetirer)}>
        {verif.length ? <LigneAlerte icone={<IconeV3 nom="colis"/>} texte={tr('av.aVerifier', { n: verif.length })} lien={verifOuvert ? '' : 'voir'}
          onClick={() => setVerifOuvert((v) => !v)} attrs={{ 'data-av-verif': String(verif.length), 'aria-expanded': verifOuvert ? 'true' : 'false' }}/> : null}
        {groupesPoints.map((g) => {
          const l = g.colis.map((x) => parCle.get(x)).filter((c) => c && (c.compte || verifOuvert));
          if (!l.length) return null;
          const nom = g.inconnu ? tr('retraits.tri.pointInconnu') : nomPoint(g.p);
          const ville = !g.inconnu && g.p.ville && !String(nom).includes(g.p.ville) ? g.p.ville : '';
          return (
            <ListeGroupee key={g.cle} titre={[nom, ville].filter(Boolean).join(' · ')} attrs={{ 'data-av-point': g.cle, 'data-av-point-nom': nom }}>
              {l.map((c) => <CarteCode key={c.cle} c={c} sous={sousDe(c)} aides={aides} Logo={Logo} onOuvrir={() => ouvrirGuichet(c)}/>)}
            </ListeGroupee>
          );
        })}
        {!aProposer.length && !verifOuvert ? <p className="av3-vide" data-av-vide="">{tr('av.rienIci')}</p> : null}
        <RangeePilules libelle={tr('av.p.retirer')}>
          <Pilule icone={<IconeV3 nom="scan"/>} onClick={() => toucherTete('[data-n-tete-scanner]')} attrs={{ 'data-av3-scanner': '' }}>{tr('v3.ach.scanner')}</Pilule>
        </RangeePilules>
      </section>
    );
  }

  return (
    <section className="av3" data-av3={vue || 'achats'} data-av-retirer={nRetirer == null ? '' : String(nRetirer)} data-av-route={String(nRoute)} data-av-arrives={String(nArrives)}>
      <Tuiles colonnes={3} attrs={{ 'data-av3-tuiles': '' }}>
        <Tuile libelle={tr('av.p.route')} valeur={nRoute.toLocaleString()} actif={vue === 'route'} onClick={() => choisir('route')} attrs={{ 'data-av-pastille': 'route', 'data-av-n': String(nRoute) }}/>
        <Tuile libelle={tr('av.p.retirer')} valeur={vintedVu ? (nRetirer == null ? '—' : nRetirer.toLocaleString()) : '—'} actif={vintedVu && !!nRetirer}
          onClick={() => choisir('retirer')} attrs={{ 'data-av-pastille': 'retirer', 'data-av-n': String(vintedVu ? nRetirer ?? '' : ''), 'data-v3-achats': 'retirer' }}/>
        <Tuile libelle={tr('achats.arrives')} valeur={nArrives.toLocaleString()} actif={vue === 'arrive'} onClick={() => choisir('arrive')} attrs={{ 'data-av-pastille': 'arrive', 'data-av-n': String(nArrives) }}/>
      </Tuiles>

      <RangeePilules libelle={tr('av.trier')}>
        {optionsAction.length ? <PiluleMenu icone={<IconeV3 nom="action"/>} libelle={tr('v3.ach.action')} options={optionsAction} onChoisir={agir} attrs={{ 'data-av3-action': '' }}/> : null}
        <PiluleMenu icone={<IconeV3 nom="tri"/>} libelle={libTri[tri] || libTri.recent} valeur={tri}
          options={[{ cle: 'recent', libelle: libTri.recent }, { cle: 'prix-haut', libelle: libTri['prix-haut'] }, { cle: 'prix-bas', libelle: libTri['prix-bas'] }]}
          onChoisir={setTri} attrs={{ 'data-av-tri': tri }}/>
        <Pilule rond presse={cherche} libelle={tr('av.chercher')} icone={<IconeV3 nom="filtre"/>} onClick={() => { setCherche((v) => { if (v) setQ(''); return !v; }); }} attrs={{ 'data-av3-filtre': '' }}/>
        <Pilule rond libelle={tr('ach.plus.bouton')} icone={<IconeV3 nom="points"/>} onClick={() => toucherTete('[data-ach-plus]')} attrs={{ 'data-av3-plus': '' }}/>
      </RangeePilules>
      {cherche ? (
        <label className="av3-cherche">
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('av.chercherCourt')} aria-label={tr('av.chercher')} autoComplete="off" data-av-cherche="" autoFocus/>
        </label>
      ) : null}

      {vue === 'arrive' ? <>{liste(tr('achats.arrives'), arrivesL, 'arrive')}{plus(arrivesL.length)}{liste(tr('tableau.achat.annule'), annules, 'annule')}</>
        : vue === 'route' ? <>{liste(tr('av.p.route'), route, 'route')}{plus(route.length)}</>
        : <>
          {liste(tr('av.p.route'), route, 'route')}{plus(route.length)}
          {liste(tr('av.p.relier'), relier, 'relier')}
          {liste(tr('v3.ach.aSuivre'), suivre, 'suivre')}
          {liste(tr('v3.ach.autresSites'), autresSites, 'sites')}
        </>}
      {mots.length && !route.length && !relier.length && !suivre.length && !arrivesL.length && !annules.length && !autresSites.length ? <p className="av3-vide" data-av-vide="">{tr('av.rienIci')}</p> : null}

      {vue === '' ? (
        <ListeGroupee plate attrs={{ 'data-av3-gestes': '' }}>
          {onRelier ? <LigneListe icone={<IconeV3 nom="lien"/>} titre={tr('glisser.entree')} fin="chevron" onClick={onRelier} attrs={{ 'data-glisser-ouvrir': 'achats-v3' }}/> : null}
          {onPoints ? <LigneListe icone={<IconeV3 nom="epingle"/>} titre={tr('pr.titre')} fin="chevron" onClick={onPoints} attrs={{ 'data-av3-points': '' }}/> : null}
        </ListeGroupee>
      ) : null}
    </section>
  );
}

