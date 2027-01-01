// ═══════════════════════════════════════════════════════════════════════════
// LA PAGE « EXTENSION » (19 nov., demande H) — le SEUL endroit qui parle de l'extension et des comptes
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « on ne sait pas quand ton compte Vinted est ouvert, quelles actions on peut faire, on ne sait
// rien […] le vendeur doit comprendre, pour que je n'aie pas trop de questions de leur part ».
// Une page de « Plus » ; la pastille de la coque y mène. Composée en « VRM natif » (src/natif/), textes
// par tr() (src/i18n/langues/*/extension.js). La RÈGLE est ailleurs : src/extension/peutFaire.js (pure,
// exécutée par scripts/audit-extension-claire.cjs). Ici : lire les faits, appeler la règle, dessiner.
// Lectures (rien n'est écrit, sauf SA reprise / « Reprendre » sur son toucher) :
//   · ce que l'extension de CE navigateur a répondu (src/App.jsx `faitsExtensionApp`) ;
//   · `ext_appareil_*` (ses autres navigateurs, ce qu'ils ont lu) — projection scalaire + `vus` ;
//   · `actions_compte_*` (le plafond, la prudence, la vérification, « Tout arrêter ») — src/JaugeActions.jsx ;
//   · les comptes reliés (Vinted, Leboncoin, Vestiaire) et la fraîcheur des lectures (`harvest_*`).
// ═══════════════════════════════════════════════════════════════════════════
import TutoBrancher from '../brancher/TutoBrancher.jsx';
import { tutoMontre } from '../brancher/tutoRegle.js';   // (31 déc.) le premier branchement en trois images
import { LIEN_RELIER_EBAY } from '../liensEcrans.js';
import React from 'react';
import { tr, heure as heureLoc, dateRelative, date as dateLangue } from '../i18n/index.js';
import { Page, Groupe, Rangee, Bouton, Attente, poserIcone, iconePosee } from '../natif/index.js';
import { avecReprise } from '../discretion.js';
import { poserArretTout } from '../useArretTout.jsx';
import { useBrancher } from '../brancher/useBrancher.js';   // (1er déc., brancher-vrm) les lectures, partagées avec « Mes comptes »
import { TeteBrancher, ChecklistBrancher, FeuilleOrdinateur, detailsBrancher, URLS_SITES } from '../brancher/Brancher.jsx';
import { installerExtensionIci, pageExtensionsIci } from '../navigateurExtension.js';
import { Icon, load, save, vmrCmd, brancherExtensionApp, EXT_ATTENDUE, lireSuiviTiers } from '../App.jsx';
import { avertKops } from './peutFaire.js';
import { useComptesBloques, choixComptesBloquesChange } from '../compteBloqueEtat.js';
import { CLE_COMPTES_BLOQUES, cbPhase, choixPose } from '../compteBloque.js';
import { crEtat } from '../compteRestreint.js';   // (5 déc., ext. 5.553) restreint / suspendu par Vinted
import TableauComptes from '../brancher/TableauComptes.jsx';   // (5 déc., sante-comptes) « État des comptes » : la santé 5.420 étendue à tous les sites
import BilansLecture from './BilansLecture.jsx';   // (8 déc., ext. 5.584 `bilanlecture`) « Ajouté à VRM », lecture seule
import EnDirect from './EnDirect.jsx';   // (21 nov., ext. 5.428) « En direct »
import ObservationVinted from './ObservationVinted.jsx';   // (24 nov., ext. 5.440.3) « Observer Vinted (10 min) »
import { botDeId } from '../bots.js';   // où ouvrir Kops : la liste unique des outils d'achat
import { RangeeCompte } from '../etatExtension/RangeeCompte.jsx';
import './extension.css';
import '../natif/refonte-onglets.css';   // (26 déc.) les onglets refaits

const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };

// « il y a 3 min » dans la langue (Intl), jamais une date inventée.
export function ilYa(ms, maintenant = Date.now()) {
  const t = Number(ms); if (!Number.isFinite(t) || t <= 0) return '';
  const min = Math.round((t - maintenant) / 60000);
  if (Math.abs(min) < 60) return dateRelative(Math.min(0, min), 'minute');
  const h = Math.round(min / 60);
  if (Math.abs(h) < 48) return dateRelative(h, 'hour');
  return dateRelative(Math.round(h / 24), 'day');
}
// Les variables d'une phrase : une heure (ms) devient « 21:40 » dans la langue.
const avecHeures = (vars) => { const o = { ...(vars || {}) }; if (typeof o.heure === 'number') o.heure = heureLoc(o.heure); return o; };
const dire = (cle, vars) => tr(cle, avecHeures(vars));

// ── Lectures : src/brancher/useBrancher.js (1er déc. : la même pour « Brancher VRM » et « Mes comptes »). ──

// ── Morceaux ────────────────────────────────────────────────────────────────
// « Pourquoi ? » : une ligne repliée par état (rien d'affiché tant qu'on ne la touche pas).
function Pourquoi({ cle, id }) {
  const [ouvert, setOuvert] = React.useState(false);
  if (!cle) return null;
  return (
    <>
      <Rangee titre={tr('ext.pourquoi')} fin={ouvert ? null : 'chevron'} onClick={() => setOuvert((o) => !o)} attrs={{ 'data-ext-pourquoi': id, 'aria-expanded': ouvert ? 'true' : 'false' }}/>
      {ouvert ? <Rangee titre={tr(cle)} lignes={2} attrs={{ 'data-ext-pourquoi-texte': id }}/> : null}
    </>
  );
}

// (31 déc., v19-extfeuille — Julien : la même raison répétée ligne après ligne, compte après compte) Les gestes d'un compte, RANGÉS PAR
// RÉPONSE : une raison (ou une précision) est UNE phrase, suivie des gestes qu'elle concerne. Chaque geste et son verdict restent là.
function GestesDuCompte({ gestes }) {
  const groupes = new Map();
  for (const g of gestes) {
    const texte = g.oui ? (g.note ? dire('ext.note.' + g.note, g.vars) : '') : dire('ext.raison.' + g.raison, g.vars);
    const k = (g.oui ? 'oui' : 'non') + '|' + texte;
    if (!groupes.has(k)) groupes.set(k, { oui: g.oui, texte, l: [], ici: !g.oui && GESTE_ICI.has(g.raison) });
    groupes.get(k).l.push(g);
  }
  return [...groupes].sort(([, a], [, b]) => (b.oui ? 1 : 0) - (a.oui ? 1 : 0)).map(([k, x]) => (
    <div key={k} className="n-ext-gestes" data-ext-gestes={x.oui ? 'oui' : 'non'}>
      <p className="n-rc-lu" data-ext-ici={x.ici ? '1' : undefined}><b>{x.oui ? tr('ext.oui') : tr('ext.non')}</b>{x.texte ? ' · ' + x.texte : ''}</p>
      <div className="n-fv-puces" role="list">{x.l.map((g) => <span key={g.cle} role="listitem" className="n-fv-puce" data-voyant-ok={g.oui ? 'oui' : 'non'}
        data-ext-geste={g.cle} data-ext-oui={g.oui ? '1' : '0'} data-ext-raison={g.raison || undefined} data-ext-note={g.note || undefined}>{tr('ext.g.' + g.cle)}</span>)}</div>
    </div>
  ));
}
// Les « non » qui demandent un geste ICI (ambre) — les autres (pause, plafond, attente) repartent seuls (gris).
const GESTE_ICI = new Set(['pas-ouvert', 'autre-ouvert', 'tout-arrete', 'verification', 'deconnecte', 'moderation', 'retard', 'site-ferme', 'site-passu-ferme',
  'nav-absente', 'nav-ailleurs', 'nav-muette', 'nav-plusieurs', 'nav-perime', 'nav-vrm', 'nav-autre-vrm', 'nav-retard', 'nav-vrm-passu']);

function texteJauge(j, maintenant) {
  if (j === undefined) return '…';
  if (!j) return tr('ext.jauge.passu');
  const base = tr('ext.jauge', { n: j.n, max: j.max });
  return j.n && j.repartA && j.repartA > maintenant ? `${base} · ${tr('ext.jauge.repart', { heure: heureLoc(j.repartA) })}` : base;
}

// (20 nov., « ce qui manque ») COMPTE BLOQUÉ : CHANGER D'AVIS À TOUT MOMENT. Pendant que Vinted bloque CE compte (« banni »
// lu, src/compteBloque.js), sa rangée dit son choix et offre « Mettre en pause » / « Garder » — la MÊME clé
// (`vrm_comptes_bloques`, `choixPose`) que la question de la coque, écrite sur SON toucher seulement. Débloqué : rien ici.
function BloqueRangees({ uid, etat, choix, maintenant, onChoisir }) {
  const phase = cbPhase(choix, etat, maintenant);
  if (!['question', 'pause', 'garder', 'plus_tard'].includes(phase)) return null;
  const cle = phase === 'pause' ? 'pause' : phase === 'garder' ? 'garder' : 'question';
  return (
    <>
      <Rangee titre={tr('cqm.bloque.titre')} sousTitre={tr('cqm.bloque.etat.' + cle)} ton="ambre" attrs={{ 'data-ext-bloque': uid, 'data-ext-bloque-choix': phase }}/>
      <Rangee titre={tr('cqm.bloque.pause')} fin={phase === 'pause' ? 'coche' : null} onClick={phase === 'pause' ? null : () => onChoisir(uid, 'pause')}
        attrs={{ 'data-ext-bloque-geste': 'pause', 'aria-pressed': phase === 'pause' ? 'true' : 'false' }}/>
      <Rangee titre={tr('cqm.bloque.garder')} fin={phase === 'garder' ? 'coche' : null} onClick={phase === 'garder' ? null : () => onChoisir(uid, 'garder')}
        attrs={{ 'data-ext-bloque-geste': 'garder', 'aria-pressed': phase === 'garder' ? 'true' : 'false' }}/>
    </>
  );
}

// (5 déc., ext. 5.553) Vinted a RESTREINT ou SUSPENDU ce compte (bandeau lu par l'extension, `panel_comptes_etat`) : la
// rangée le dit, avec la date de fin ; plus rien d'automatique dessus jusqu'à la levée (src/compteRestreint.js).
function RestrictionRangee({ uid, etat }) {
  const e = crEtat(etat);
  if (!e || e.sorte === 'banni') return null;   // « banni » : BloqueRangees le dit
  const date = e.jusqua ? dateLangue(e.jusqua + 'T12:00:00', { day: 'numeric', month: 'long' }) : '';
  const titre = e.sorte === 'suspendu' ? tr('compteRestreint.rangee.suspendu') : date ? tr('compteRestreint.rangee.restreint', { date }) : tr('compteRestreint.rangee.restreintSansDate');
  return <Rangee titre={titre} sousTitre={tr('compteRestreint.rangee.sous')} lignes={2} ton="ambre" attrs={{ 'data-ext-restreint': uid, 'data-ext-restreint-sorte': e.sorte, 'data-ext-restreint-jusqua': e.jusqua || '' }}/>;
}

// (31 déc., v19-extfeuille) UNE rangée de 56 px par compte (la même que la feuille « L'extension »), son détail au toucher.
function CompteDePage({ c, ouvert, onBascule, maintenant, onReprendre, marque = false, bloque = null }) {
  const phrase = dire(c.etat.cle, c.etat.vars);
  const lu = c.lu ? tr('ext.lu', { age: ilYa(c.lu.at, maintenant) }) : (c.etat.cle === 'ext.compte.jamaisLu' ? '' : tr('ext.jamais'));
  const total = c.gestes.length;
  return (
    <div className="n-rc-bloc" data-ext-compte={`${c.site}:${c.id}`} data-ext-ouverture={c.ouverture} data-ext-etat={c.etat.code} data-ext-peut={c.peut}>
    <RangeeCompte compte={{ uid: c.id, login: c.nom || '—', site: c.site }} marque={marque} etat={c.ouverture === 'ici' || c.ouverture === 'relais' ? 'agit' : 'ferme'}
      sous={lu || phrase} valeur={tr('ext.peut.n', { n: c.peut, total })} ouvert={ouvert} onBascule={onBascule}>
      {lu || c.etat.geste === 'ouvrir-vinted' ? <Rangee titre={phrase} lignes={2} ton={c.etat.ton === 'geste' ? 'ambre' : 'neutre'}
        href={c.etat.geste === 'ouvrir-vinted' ? 'https://www.vinted.fr' : ''} fin={c.etat.geste === 'ouvrir-vinted' ? 'chevron' : null}
        attrs={{ 'data-ext-compte-etat': c.etat.code }}/> : null}
      {bloque && c.site === 'vinted' ? <RestrictionRangee uid={c.id} etat={bloque.etats && bloque.etats[c.id]}/> : null}
      {bloque && c.site === 'vinted' ? <BloqueRangees uid={c.id} etat={bloque.etats && bloque.etats[c.id]} choix={bloque.choix[c.id]} maintenant={maintenant} onChoisir={bloque.choisir}/> : null}
      {c.etat.geste === 'reprendre' ? <Rangee titre={tr('ext.geste.reprendre')} fin="chevron" onClick={() => onReprendre(c.id)} attrs={{ 'data-ext-reprendre': c.id }}/> : null}
      {c.site === 'vinted' ? <Rangee titre={texteJauge(c.jauge, maintenant)} lignes={2} attrs={{ 'data-ext-jauge': c.jauge ? `${c.jauge.n}/${c.jauge.max}` : (c.jauge === null ? 'pas-su' : 'lecture') }}/> : null}
      <GestesDuCompte gestes={c.gestes}/>
      {c.etat.code === 'verification' || c.etat.code === 'captcha' ? <Pourquoi cle="ext.pourquoi.verification" id={'verif-' + c.id}/>
        : c.gestes.some((g) => g.raison === 'pause') ? <Pourquoi cle="ext.pourquoi.pause" id={'pause-' + c.id}/>
        : c.gestes.some((g) => g.raison === 'plafond' || g.raison === 'places') ? <Pourquoi cle="ext.pourquoi.plafond" id={'plafond-' + c.id}/>
        : c.gestes.some((g) => g.note === 'prudence') ? <Pourquoi cle="ext.pourquoi.prudence" id={'prudence-' + c.id}/>
        : c.gestes.some((g) => g.raison === 'autre-ouvert' || g.raison === 'pas-ouvert') ? <Pourquoi cle="ext.pourquoi.compteOnglet" id={'onglet-' + c.id}/> : null}
    </RangeeCompte>
    </div>
  );
}

// ── La page ─────────────────────────────────────────────────────────────────
// `comptesVinted` : la table `vinted_accounts` du vendeur (undefined = on lit) ; `ecarte(uid)` : un compte
// retiré de ses totaux n'est pas montré (« ne plus lui parler des comptes retirés »).
// 5.433 : la ligne « En direct » — l'état DIT par l'extension (`file` de son état), jamais deviné ; absent ⇒ rien n'est montré.
const SORTES_DIRECT = ['republier', 'baisse', 'prix', 'masquer', 'supprimer', 'publier', 'favori', 'lot', 'message', 'offre', 'reponse', 'bordereau', 'vacances', 'evaluation', 'apresvente', 'pause', 'retrait'];
// (22 nov., intégration finale) renommée : « EnDirect » est le composant de la 5.428 (src/extension/EnDirect.jsx, avec « Tout
// arrêter ») ; ici la FILE (ce qui attend, la pause) — le « Tout arrêter » n'est plus redit (un seul par écran).
function FileEnDirect({ file, toutArreter = null }) {
  const [demande, setDemande] = React.useState('');
  if (!file || file.v !== 1 || !Array.isArray(file.lignes)) return null;
  const pause = demande && !file.pause ? demande : String(file.pause || '');
  const cours = file.lignes.find((l) => l && l.etat === 'cours');
  const attente = file.lignes.filter((l) => l && l.etat !== 'cours').length;
  if (!cours && !attente && !pause) return null;
  const sorte = (s) => tr('ext.direct.s.' + (SORTES_DIRECT.includes(s) ? s : 'autre'));
  const geste = (quoi) => { setDemande(quoi === 'pause' ? 'apres' : ''); try { vmrCmd({ cmd: 'fileFile', quoi }); } catch (_) {} };
  return (
    <Groupe titre={tr('ext.direct.groupe')} pied={tr('ext.direct.pied')} attrs={{ 'data-ext-groupe': 'direct', 'data-ext-direct-pause': pause }}>
      <Rangee titre={cours ? tr('ext.direct.cours', { s: (cours.num ? 'N°' + cours.num + ' · ' : '') + sorte(cours.sorte) }) : tr('ext.direct.rien')} lignes={2}
        sousTitre={[attente ? tr(attente === 1 ? 'ext.direct.attente1' : 'ext.direct.attente', { n: attente }) : '', cours && cours.essai ? cours.essai : ''].filter(Boolean).join(' · ')}
        attrs={{ 'data-ext-direct': cours ? cours.sorte : '', 'data-ext-direct-n': String(attente) }}/>
      {pause ? <Rangee titre={tr(pause === 'oui' ? 'ext.direct.pauseOui' : 'ext.direct.pauseAttente')} lignes={2} ton="ambre" attrs={{ 'data-ext-direct-phrase': pause }}/> : null}
      <div className="n-ext-direct-gestes" data-ext-direct-gestes="">
        {pause ? <Bouton onClick={() => geste('reprendre')} attrs={{ 'data-ext-direct-geste': 'reprendre' }}>{tr('ext.direct.reprendre')}</Bouton>
          : <Bouton onClick={() => geste('pause')} attrs={{ 'data-ext-direct-geste': 'pause' }}>{tr('ext.direct.pauseApres')}</Bouton>}
        {cours && toutArreter ? <Bouton onClick={toutArreter} attrs={{ 'data-ext-direct-geste': 'arreter' }}>{tr('ext.direct.toutArreter')}</Bouton> : null}
      </div>
    </Groupe>
  );
}

export default function EcranExtension({ comptesVinted, ecarte = () => false, faits: faitsForces = null, onNav = null }) {
  if (!iconePosee()) poserIcone(Icon);
  // (1er déc., brancher-vrm) Les lectures et l'état du branchement : src/brancher/useBrancher.js (la règle : etatBrancher.js).
  const br = useBrancher({ comptesVinted, ecarte, faitsForces });
  const { faits, vm, etat, ecrire, brut, maintenant } = br;
  // (1er janv. 2027) Kops fermé dans ce Chrome : dit seulement à qui l'a déjà lu dans VRM (une lecture, et seulement si l'extension le dit fermé).
  const kopsFerme = !!(faits && faits.ext && faits.ext.etat && faits.ext.etat.ici && faits.ext.etat.ici.kops === false);
  const [suiviKops, poserSuiviKops] = React.useState(null);
  React.useEffect(() => { if (!kopsFerme) return undefined; let vivant = true; lireSuiviTiers().then((s) => { if (vivant) poserSuiviKops(s); }, () => {}); return () => { vivant = false; }; }, [kopsFerme]);
  const avertissements = [...vm.avertissements, avertKops(faits, suiviKops)].filter(Boolean);
  const [ouverts, setOuverts] = React.useState({});
  const [feuilleOrdi, setFeuilleOrdi] = React.useState(false);
  const cb = useComptesBloques();
  // SON toucher : la même écriture que la question de la coque (src/CompteBloque.jsx `ecrire`), relue juste avant.
  const choisirBloque = (uid, quoi) => {
    const cur = { ...(load(CLE_COMPTES_BLOQUES, {}) || {}) };
    const avant = cur[uid];
    const e = choixPose(quoi, cb.etats && cb.etats[uid], avant && avant.n != null ? avant.n : null, Date.now());
    if (!e) return;
    cur[uid] = e;
    save(CLE_COMPTES_BLOQUES, cur);
    choixComptesBloquesChange();
  };
  const bloque = cb.etats && typeof cb.etats === 'object' ? { etats: cb.etats, choix: cb.choix || {}, choisir: choisirBloque } : null;
  const nav = vm.navigateur;
  // (28 déc., visuel3 — « tout doit être fixe ») Tant que le verdict se lit (« Lecture… », sans bouton, 106 px) et que les comptes ne
  // sont pas lus, l'écran garde UN squelette : avant, la tête passait à « À faire » + bouton (184 px) et poussait les étapes, puis les
  // cartes des comptes arrivaient. Au plus 10 s : passé ce plafond, l'écran se montre tel qu'il est.
  const lectureTete = !etat || !etat.global || etat.global.code === 'lecture' || comptesVinted === undefined;
  const [tetePosee, poserTetePosee] = React.useState(!lectureTete);
  React.useEffect(() => {
    if (tetePosee) return undefined;
    if (!lectureTete) { poserTetePosee(true); return undefined; }
    const t = setTimeout(() => poserTetePosee(true), 10000);
    return () => clearTimeout(t);
  }, [tetePosee, lectureTete]);

  const reprendre = (uid) => ecrire(avecReprise(brut && typeof brut === 'object' ? brut : {}, uid));
  const reprendreTout = () => { poserArretTout(false); };
  const inst = installerExtensionIci();
  // LE geste d'un bouton (verdict ou étape) : chacun mène là où l'ancienne page menait — rien de neuf n'est écrit.
  const ouvrir = (u) => { try { window.open(u, '_blank', 'noopener'); } catch (_) {} };
  const geste = (g, x) => {
    if (g === 'installer' || g === 'mettre-a-jour') { try { window.open(inst.lien, inst.boutique ? '_blank' : '_self', 'noopener'); } catch (_) {} return; }
    if (g === 'recharger' || g === 'revoir') { try { window.location.reload(); } catch (_) {} return; }
    if (g === 'brancher') { try { brancherExtensionApp(); } catch (_) {} return; }
    if (g === 'ordinateur' || g === 'maj-ordinateur') { setFeuilleOrdi(true); return; }
    if (g === 'ouvrir-vinted') { ouvrir(URLS_SITES.vinted); return; }
    if (g === 'ouvrir-leboncoin') { ouvrir(URLS_SITES.leboncoin); return; }
    if (g === 'ouvrir-vestiaire') { ouvrir(URLS_SITES.vestiaire); return; }
    if (g === 'reprendre') { const c = x && (x.compte || (x.vars && x.vars.compte && etat.comptes.find((k) => k.etat === 'verif'))); if (c && c.id) reprendre(c.id); return; }
    if (g === 'reprendre-tout') { reprendreTout(); return; }
    // (13 déc., fix-liens-13dec) « Relier eBay » : UN endroit, celui de « Reconnecter » (src/liensEcrans.js), d'où que vienne le toucher.
    if (g === 'relier-ebay') { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: LIEN_RELIER_EBAY })); } catch (_) {} return; }
    if (g === 'serveur') { if (onNav) onNav('serveur'); }
  };
  // Le geste d'une carte d'« État des comptes » : le même chemin que la page, eBay mène à SON espace (« Reconnecter »).
  const gesteTableau = (g, l) => {
    // Le compte eBay se relie dans Paramètres → eBay (lien profond `reglage=ebay`, src/parametres/categories.js), où est « Reconnecter ».
    if (g === 'relier-ebay') { geste(g, l); return; }
    if (g === 'reprendre') { if (l && l.id) reprendre(l.id); return; }
    if (g === 'voir-vinted') { try { window.open('https://www.vinted.fr/member/' + encodeURIComponent(String((l && l.id) || '')), '_blank', 'noopener'); } catch (_) {} return; }
    geste(g, l);
  };
  const consigne = nav.geste === 'extensions' ? tr(nav.code === 'plusieurs' ? 'ext.geste.extensionsDeux' : 'ext.geste.extensions', { page: pageExtensionsIci() }) : '';
  // Le compte ouvert ICI est déplié d'office ; les autres sur son toucher.
  const deplie = (c) => (ouverts[`${c.site}:${c.id}`] != null ? ouverts[`${c.site}:${c.id}`] : c.ouverture === 'ici' || c.ouverture === 'relais' || c.etat.ton === 'geste');
  const chargement = comptesVinted === undefined;
  const g0 = etat.global.geste;
  // Les bancs d'avant lisent `data-ext-plein` sur LE bouton plein (installer, mettre à jour, recharger, brancher).
  const attrsPlein = ['installer', 'mettre-a-jour', 'recharger', 'brancher'].includes(g0) && etat.global.etape !== 'comptes' ? { 'data-ext-plein': g0 } : null;
  const details = detailsBrancher({ etat, vm, faits, attendue: EXT_ATTENDUE, maintenant });
  if (consigne) details.installer.push(consigne);

  const tuto = tutoMontre(etat);

  if (!tetePosee) {
    return (
      <Page titre={tr('br.titre')} attrs={{ 'data-ecran-extension': '', 'data-ext-nav': nav.code, 'data-ext-pastille': vm.pastille.code, 'data-br-global': etat.global.code, 'data-ext-attente': '' }}>
        <Attente forme="rangees" n={4}/>
      </Page>
    );
  }
  return (
    <Page titre={tr('br.titre')} attrs={{ 'data-ecran-extension': '', 'data-ext-nav': nav.code, 'data-ext-pastille': vm.pastille.code, 'data-br-global': etat.global.code }}>
      {/* (1er déc., brancher-vrm) UN état en tête, puis les quatre étapes cochées sur les vrais états. */}
      {/* (31 déc.) Avant le premier compte : trois images et UN bouton ; l'état détaillé passe sous « Détails ». */}
      {tuto ? <TutoBrancher etat={etat} onGeste={geste} boutique={!!inst.boutique} attrsBouton={attrsPlein}/> : <TeteBrancher etat={etat} onGeste={geste} Icon={Icon} attrsBouton={attrsPlein}/>}
      {/* (30 déc., revue onboarding) « Comptes » mène à MES COMPTES (`vintedaccounts`, vue « comptes »), pas à « À distance » ; les
          comptes ne sont listés qu'UNE fois (la carte « État des comptes » dessous, un seul jeu d'étiquettes) : pas de pastilles ici. */}
      {tuto ? null : <ChecklistBrancher etat={etat} onGeste={geste} Icon={Icon} details={details} logos={false} onEtape={onNav ? (cle) => onNav(cle === 'serveur' ? 'serveur' : 'vintedaccounts') : null}/>}
      <FeuilleOrdinateur ouverte={feuilleOrdi} onFermer={() => setFeuilleOrdi(false)}/>

      {/* (5 déc., sante-comptes) « ÉTAT DES COMPTES » : la santé de chaque compte (ext. 5.420 `santecomptes`, repliée avant
          dans « Détails », Vinted seul) étendue à Vinted, Leboncoin, Vestiaire et eBay — branché où, lu quand, pause ou
          vérification Vinted, envois face aux plafonds, et LE geste qui répare. Règle : src/brancher/tableauComptes.js. */}
      {!chargement && !tuto ? <TableauComptes br={br} onGeste={gesteTableau}/> : null}
      {!chargement ? <BilansLecture/> : null}

      {avertissements.length ? (
        <Groupe attrs={{ 'data-ext-groupe': 'avertissements' }}>
          {avertissements.map((a) => <Rangee key={a.code} titre={dire(a.cle, a.vars)} lignes={2} fin={a.geste ? 'chevron' : null} onClick={a.geste === 'reprendre-tout' ? reprendreTout : a.geste === 'ouvrir-kops' ? () => ouvrir(botDeId('kops').origine) : null} attrs={{ 'data-ext-avert': a.code }}/>)}
          <Pourquoi cle={avertissements[0] && avertissements[0].pourquoi} id={'avert-' + avertissements[0].code}/>
        </Groupe>
      ) : null}

      {/* (2 déc., Julien : « je ne veux plus de texte ») Tout le reste (en direct, santé, ce que VRM peut faire compte par compte,
          les autres navigateurs, « Observer Vinted ») est replié sous « Détails » : présent, à un toucher, jamais au premier niveau. */}
      <details className="n-pourquoi n-br-plus" data-ext-details="">
        <summary>{tr('br.details')}</summary>
        {tuto ? <ChecklistBrancher etat={etat} onGeste={geste} Icon={Icon} details={details} onEtape={onNav ? (cle) => onNav(cle === 'serveur' ? 'serveur' : 'adistance') : null}/> : null}
      {/* (21 nov., ext. 5.428 `endirect`) Ce que fait l'extension en ce moment, et « Tout arrêter ». */}
      {!chargement && faits.ext && faits.ext.present ? <EnDirect lieu="extension" etatForce={faitsForces ? (faits.ext.etat === undefined ? undefined : faits.ext.etat) : undefined}/> : null}
      {/* (21 nov., ext. 5.433 `filevisible` · `pauseapres`) EN DIRECT : la file d'actions de l'extension de CE navigateur. */}
      {!chargement && faits.ext && faits.ext.present ? <FileEnDirect file={faits.ext.etat && faits.ext.etat.file}/> : null}

      {/* (5 déc.) La santé de chaque compte (5.420) est montée plus haut : « État des comptes » (TableauComptes). */}
      {/* Ce que VRM peut faire, compte par compte (repliés, sauf celui ouvert ici) — la règle `pageExtension`. */}
      {chargement ? <Attente forme="rangees" n={4}/> : vm.sites.length ? <Groupe titre={tr('adist.groupe.comptes')} attrs={{ 'data-ext-groupe': 'comptes' }}>{vm.sites.map((s) => s.comptes.map((c) => (
        <CompteDePage marque={vm.sites.length > 1} key={`${s.site}:${c.id}`} c={c} maintenant={maintenant} ouvert={deplie(c) || !!(bloque && c.site === 'vinted' && (cb.bloques.has(String(c.id)) || crEtat(cb.etats[c.id])))} onReprendre={reprendre} bloque={bloque}
          onBascule={() => setOuverts((o) => ({ ...o, [`${c.site}:${c.id}`]: !deplie(c) }))}/>
      )))}</Groupe> : null}

      {vm.autres.length ? (
        <Groupe titre={tr('ext.groupe.autres')} attrs={{ 'data-ext-groupe': 'autres' }}>
          {vm.autres.slice(0, 6).map((a) => <Rangee key={a.id} titre={a.nom || '—'} sousTitre={[tr('ext.vivante', { age: ilYa(a.atMs, maintenant) }), a.ver].filter(Boolean).join(' · ')}
            valeur={a.aJour ? tr('ext.aJour') : tr('ext.enRetard')} attrs={{ 'data-ext-appareil': a.id, 'data-ext-a-jour': a.aJour ? '1' : '0' }}/>)}
        </Groupe>
      ) : null}

      {/* (24 nov., ext. 5.440.3 `observation`) « Observer Vinted (10 min) ». */}
      {!chargement ? <ObservationVinted/> : null}
      </details>
    </Page>
  );
}
