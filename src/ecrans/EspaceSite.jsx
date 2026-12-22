// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'ONGLET D'UN SITE (Vinted, Leboncoin, Vestiaire) — refait le 19 déc. 2026 (lot onglets-sites).
// Julien (19 déc.) : « l'onglet Vinted est vraiment très mal agencé, c'est une catastrophe … je sais qu'il sert à rien, parce qu'on
// a déjà tout dans l'application, ça serait juste rappeler des choses pour rien. Pour les personnes qui ont que Vinted, faire un
// truc global ; pour les personnes qui ont plusieurs plateformes, des onglets de plateforme. »
//   · UN SEUL SITE ⇒ pas d'onglet (src/ongletsChoix.js `regleOngletsSites`) : l'app est globale, ses comptes vivent dans Mes comptes ;
//   · PLUSIEURS SITES ⇒ cet écran, qui ne montre QUE ce qui est propre au site et qui n'est pas déjà sur les écrans globaux :
//       1. le héros du site (src/ecrans/IdentiteSite.jsx) : SES articles en ligne — le nombre que l'écran Annonces PUBLIE
//          (src/annoncesEnLignePub.js), jamais recompté ici — et ceux « à confirmer » (comptes pas relus depuis 24 h) ;
//       2. « Sur {site} » : ce qui attend sur CE site, une tuile par nombre (le style de Mes chiffres : libellé gris, gros chiffre,
//          une ligne) — à expédier, à retirer, offres sans réponse, messages non lus ; chaque tuile ouvre l'écran GLOBAL filtré
//          sur le site (aucune liste recopiée ici) ;
//       3. « Comptes » : l'extension, le nombre de comptes et leur dernière lecture, les comptes à relire (le pourquoi des « à
//          confirmer ») ; le détail (santé, robot « Maintenant ») est dans Mes comptes, à un toucher ;
//       4. les gestes du site : republier, messages aux favoris, réglages des automatismes.
//   Retirés le 19 déc. (ils redisaient les écrans globaux) : les cases Ventes · Achats · Annonces en listes de photos, la bande
//   « Dernières ventes » (celle d'Aujourd'hui), les cases Favoris et Republier en nombres (deviennent des gestes).
// Chaque nombre vient de SON propriétaire (`nombresEspace`, ./espaceNombres.js, pur) ; trois états : undefined on lit (la place
// gardée) · null pas su (« — » et sa raison) · le nombre. Rien ne se compte dans ce fichier (audit-espace-carre E16).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page, Groupe, Rangee, Actions, Pourquoi } from '../natif/index.js';
import { IconeV3 } from '../natif/v3.jsx';
import { choisirPlateformeDe } from '../natif/FiltrePlateformes.jsx';
import { load, onCloudReady, lireCapturesDetail, demanderVue, AUTH, lireBaseRelue, SUPABASE_URL } from '../App.jsx';
import { REQ_NONLUS_SITES, nonLusSitesDeLignes } from '../nonLusSites.js';
import { gestesSite } from '../gestesSite.js';   // (22 déc., lbc-vc-niveau) les mêmes gestes sur chaque site
import { agirMaintenant, useFaitsAgir } from '../agir/porte.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';   // (22 déc., lbc-vc-niveau) les non lus Leboncoin / Vestiaire
import { useMesSites, ageCourt } from '../mesSites/MesSites.jsx';
import { CLE_PUB_ENLIGNE, EVT_PUB_ENLIGNE, lirePubEnLigneBrute } from '../annoncesEnLignePub.js';
import { CLE_PUB_OSR, EVT_OSR } from '../offresSansReponse.js';
import { nombresEspace, chiffreCase, clesPasSu, infosEspace, phraseCompte, comptesARelire, CASES_SITE } from './espaceNombres.js';
import '../natif/chiffres.css';
import './espace-site.css';
import IdentiteSite, { directionIdentite } from './IdentiteSite.jsx';

// Où mène chaque tuile : l'écran GLOBAL filtré sur le site (`section`), ou un écran à part.
const OU = Object.freeze({ ventes: { section: 'ventes' }, achats: { section: 'achats' }, messages: { section: 'messages' }, annonces: { section: 'annonces' }, offres: { offres: true } });
const SOUS_REDITE = new Set(['ventes', 'achats']);   // leur étiquette dit déjà « À expédier », « À retirer »
export const RUBRIQUES_SITE = CASES_SITE;   // les cases de chaque site, dans l'ordre (src/ecrans/espaceNombres.js)
export const SITES_ESPACE = Object.freeze(Object.keys(CASES_SITE));

// Relit les publications quand elles changent (Colis, retraits, en ligne, offres) : jamais un sondage.
const lireJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
function usePublications() {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  const [pret, poserPret] = React.useState(false);
  React.useEffect(() => {
    const f = (e) => { if (e && e.type === 'vrm:save' && !(e.detail && (/^vrm_(colis_aposter|colis_retirer|annonces_enligne|offres_sans_reponse)$/.test(e.detail.k)))) return; maj(); };
    const s = (e) => { if (!e || e.key == null || e.key === CLE_PUB_ENLIGNE || e.key === CLE_PUB_OSR) maj(); };
    window.addEventListener('vrm:colis', f); window.addEventListener('vrm:save', f); window.addEventListener(EVT_PUB_ENLIGNE, f); window.addEventListener(EVT_OSR, f); window.addEventListener('storage', s);
    const stop = onCloudReady ? onCloudReady(() => { poserPret(true); maj(); }) : null;
    return () => { window.removeEventListener('vrm:colis', f); window.removeEventListener('vrm:save', f); window.removeEventListener(EVT_PUB_ENLIGNE, f); window.removeEventListener(EVT_OSR, f); window.removeEventListener('storage', s); if (typeof stop === 'function') stop(); };
  }, []);
  return { aposter: load('vrm_colis_aposter', null), retirer: load('vrm_colis_retirer', null), enligne: lirePubEnLigneBrute(), offres: lireJson(CLE_PUB_OSR), pret };
}

// La dernière lecture de chaque compte Vinted (`lireCapturesDetail().by`, { uid: ms }) : undefined on lit · null pas su.
function useLus(actif = true) {
  const [lus, setLus] = React.useState(undefined);
  React.useEffect(() => { if (!actif) return undefined; let vivant = true; lireCapturesDetail().then((d) => { if (vivant) setLus(d ? d.by : null); }).catch(() => { if (vivant) setLus(null); }); return () => { vivant = false; }; }, [actif]);
  return lus;
}

// (22 déc., lbc-vc-niveau) Les non lus de Leboncoin et de Vestiaire : la règle de leurs écrans Messages (src/nonLusSites.js), relue
// quand l'extension dit que ce site a bougé. { enLecture } on lit · null pas su (lecture ratée) · { leboncoin, vestiaire }.
function useNonLusSites(actif) {
  const [v, setV] = React.useState({ enLecture: true });
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    if (!actif) return undefined;
    let vivant = true;
    Promise.resolve(lireBaseRelue(`${SUPABASE_URL}${REQ_NONLUS_SITES}`)).then((rows) => { if (vivant) setV(nonLusSitesDeLignes(rows)); }).catch(() => { if (vivant) setV(null); });
    return () => { vivant = false; };
  }, [actif, tick]);
  React.useEffect(() => {
    if (!actif) return undefined;
    const f = (e) => { const x = e && e.detail; if (x && x.type === 'maj' && (x.quoi === 'lbc' || x.quoi === 'vestiaire')) setTick((t) => t + 1); };
    window.addEventListener('vrm:ext', f); return () => window.removeEventListener('vrm:ext', f);
  }, [actif]);
  return actif ? v : undefined;
}

// UNE TUILE (le style de Mes chiffres, src/natif/chiffres.css `.svd-case` — même balisage que `Tuile` de src/natif/chiffres.jsx,
// branche claude/style-mes-chiffres-19dec : à remplacer par elle quand elle est fusionnée). La tuile entière se touche.
function TuileSite({ cle, lib, c, sous, onClick, aria, auMoins = false }) {
  return (
    <button type="button" className="svd-case vrm-esc-tuile" onClick={onClick} aria-label={aria}
      data-espace-site-rubrique={cle} data-esc-etat={c.etat} data-esc-n={Number.isFinite(c.n) ? String(c.n) : ''} data-esc-au-moins={auMoins ? '1' : undefined} data-mc-tuile={cle}>
      <span className="svd-case-lib" data-mc-tuile-lib="" aria-hidden="true">{lib}</span>
      <span data-mc-tuile-val="" className={'svd-case-val' + (c.etat === 'passu' ? ' is-inconnu' : '')} aria-hidden="true">
        {c.etat === 'lecture' ? <span className="svd-os"/> : c.texte}
      </span>
      <span className="svd-case-sous" aria-hidden="true">{c.etat === 'lecture' ? '\u00a0' : sous || '\u00a0'}</span>
    </button>
  );
}

// `vivants` : ce que la coque sait déjà, passé par App.jsx — { nonLus, ventesJour, comptes } (undefined on lit · null pas su · valeur).
export default function EspaceSite({ site, onAller, vivants = null }) {
  useLangue();
  const pubs = usePublications();
  const owner = (AUTH.user && AUTH.user.id) || '';
  const cases = CASES_SITE[site] || [];
  const nonLusSites = useNonLusSites(site === 'leboncoin' || site === 'vestiaire');
  const n = nombresEspace(site, { ...pubs, owner, ...(vivants || {}), nonLusSites });
  const infos = infosEspace(site, { ...(vivants || {}), aposter: pubs.aposter });
  const comptes = vivants ? vivants.comptes : undefined;
  const lus = useLus(site === 'vinted');
  const ms = useMesSites({ comptesVinted: comptes });
  const etat = ms.etats[site] || null;
  const dir = directionIdentite();
  const pc = site === 'vinted' && lus !== undefined ? phraseCompte(comptes, lus) : null;
  const heros = dir === 'a';
  const aller = (ou) => {
    if (!onAller) return;
    if (ou.offres) { try { demanderVue('offressansreponse'); window.dispatchEvent(new CustomEvent('vrm:vue', { detail: 'offressansreponse' })); } catch (_) {} onAller({ vue: 'cat_msg' }); return; }
    // ⚠️ (19 déc., audit de design §2.8, transmis par le coordinateur : « Ventes eBay, Ventes Leboncoin et Annonces Vestiaire ont
    // chacun un dessin ») ÉCRANS DE SITE À PARITÉ : une tuile ouvre l'écran COMMUN (le même que « Tous », mêmes puces, mêmes gestes)
    // avec SON filtre posé sur ce site (`choisirPlateformeDe`, le choix retenu de l'écran) — plus l'écran d'avant du site.
    if (ou.section === 'ventes' || ou.section === 'annonces' || ou.section === 'achats' || ou.section === 'messages') {
      try { choisirPlateformeDe(ou.section, site); } catch (_) { /* rien : l'écran s'ouvre sur son dernier choix */ }
      onAller({ vue: ou.section, site }); return;
    }
    onAller(ou);
  };
  const vers = (vue) => () => { if (onAller) onAller({ vue }); };
  // L'en-ligne est dans le héros (A) : la tuile ne le redit pas (§7, un nombre une fois par écran).
  const tuiles = heros && cases[cases.length - 1] === 'annonces' ? cases.slice(0, cases.length - 1) : cases;
  const nomSite = tr('onglets.site.' + site);
  const sousDe = (cle, c) => {
    if (c.etat === 'passu') return tr('esc.i.pasLu');
    if (cle === 'ventes' && infos.ventes) return tr(infos.ventes.cle, { n: infos.ventes.n, ...(infos.ventes.vars || {}) });
    if (cle === 'annonces' && Number.isFinite(n.aconfirmer) && n.aconfirmer > 0) return tr('esc.i.aConfirmer', { n: n.aconfirmer });
    // (20 déc.) « À expédier / 30 / à envoyer », « À retirer / 0 / à retirer » : la sous-ligne redisait l'étiquette. Elle ne reste
    // que si elle apporte une info (« sans réponse », « non lus », « 2 aujourd'hui ») ; banc espace-tuiles-uniques.
    if (SOUS_REDITE.has(cle)) return '';
    return c.unite ? tr(c.unite, { n: Number.isFinite(c.n) ? c.n : 2 }) : '';
  };
  const arelire = site === 'vinted' && lus !== undefined ? comptesARelire(comptes, lus) : null;
  const ext = ms.ext;
  const pasSu = clesPasSu(cases, n);
  // (22 déc., lbc-vc-niveau) Les gestes du site : LA règle src/gestesSite.js ; ceux du panneau passent la porte (`peutAgir`) —
  // porte fermée ⇒ le bouton reste, éteint, avec la raison (rien n'est envoyé).
  useFaitsAgir();
  const gestes = gestesSite(site, agirMaintenant).map((g) => ({
    cle: g.cle, icone: <IconeV3 nom={g.icone} taille={18}/>, libelle: tr(g.libelle),
    onClick: g.vue ? vers(g.vue) : () => { if (g.ok) ouvrirPanneau({ site, compte: '*', page: g.panneau.page, action: g.panneau.action || '' }); },
    indisponible: !g.ok, raison: g.ok ? '' : tr(g.verdict.cle || 'agir.raison.lecture', g.verdict.vars || {}),
    attrs: { 'data-esc-geste': g.cle, 'data-esc-geste-ok': g.ok ? '1' : '0', 'data-esc-geste-raison': g.ok ? '' : String(g.verdict.raison || '') },
  }));
  return (
    <Page titre={nomSite} attrs={{ 'data-espace-site': site, 'data-esc-identite': dir || undefined, 'data-esc-v': '3' }}>
      {heros ? <IdentiteSite site={site} direction={dir} ligne={pc ? tr(pc.cle, pc.vars) : ''} enLigne={n.annonces} aConfirmer={n.aconfirmer} comptes={site === 'vinted' && Array.isArray(comptes) ? comptes : null}/> : null}

      <Groupe titre={tr('esc2.attente', { site: nomSite })} attrs={{ 'data-esc-groupe': 'attente' }}>
        <div className="svd-cases mc-tuiles vrm-esc-tuiles" data-espace-site-rubriques={site} data-esc-cases={String(tuiles.length)}>
          {tuiles.map((cle) => {
            const c = chiffreCase(cle, n[cle]);
            const lib = tr('esc2.t.' + cle);
            const sous = sousDe(cle, c);
            return <TuileSite key={cle} cle={cle} lib={lib} c={c} sous={sous} auMoins={!!(cle === 'ventes' && infos.ventes && infos.ventes.auMoins)} onClick={() => aller(OU[cle])}
              aria={lib + ', ' + (c.etat === 'lu' ? c.texte + ' ' + sous : c.etat === 'passu' ? tr('esc.passu') + ', ' + sous : tr('esc.lecture'))}/>;
          })}
        </div>
      </Groupe>

      <Groupe titre={tr('esc2.comptes.titre')} attrs={{ 'data-esc-groupe': 'comptes' }}>
        <Rangee icone={<IconeV3 nom="action" taille={18}/>} titre={tr('esc2.ext')} valeur={tr('esc2.ext.' + (ext || 'lecture'))}
          fin="chevron" onClick={vers('extension')} attrs={{ 'data-esc-ext': ext || 'lecture' }}/>
        <Rangee icone={<IconeV3 nom="personne" taille={18}/>} titre={etat && Number.isFinite(etat.n) ? tr('esc.c.plusieurs', { n: etat.n }) : tr('esc2.comptes.titre')}
          valeur={!etat || etat.etat === 'lecture' ? '' : etat.etat === 'passu' ? '—' : etat.lu != null ? ageCourt(etat.lu, ms.maintenant) : ''}
          fin="chevron" onClick={vers(site === 'vinted' ? 'vintedaccounts' : 'messites')} attrs={{ 'data-esc-comptes': etat ? etat.etat : 'lecture', 'data-esc-comptes-n': etat && Number.isFinite(etat.n) ? String(etat.n) : '' }}/>
        {arelire ? arelire.liste.map((x) => (
          <Rangee key={x.uid} titre={x.login || tr('esc2.compteSansNom')} sousTitre={x.lu == null ? tr('esc2.jamaisLu') : tr('esc2.arelire', { age: ageCourt(x.lu, ms.maintenant) })}
            fin="chevron" onClick={vers('vintedaccounts')} attrs={{ 'data-esc-arelire': x.uid }}/>
        )) : null}
        {arelire && arelire.n > arelire.liste.length ? <Rangee titre={tr('esc2.arelire.autres', { n: arelire.n - arelire.liste.length })} fin="chevron" onClick={vers('vintedaccounts')} attrs={{ 'data-esc-arelire-autres': String(arelire.n - arelire.liste.length) }}/> : null}
      </Groupe>

      <div className="vrm-esc-gestes" data-esc-gestes={String(gestes.length)}><Actions elements={gestes}/></div>

      {/* « — » dit sa raison, repliée sous « Pourquoi ? » (sous tout : rien ne bouge quand elle apparaît). */}
      {pasSu.length ? (
        <div className="vrm-esc-pourquoi"><Pourquoi attrs={{ 'data-esc-pourquoi': pasSu.join(',') }}>{pasSu.map((cle) => <p key={cle}>{tr('esc.r.' + ((cle === 'messages' || cle === 'achats') && site !== 'vinted' ? cle + 'Autre' : cle))}</p>)}</Pourquoi></div>
      ) : null}
    </Page>
  );
}
