// ═══════════════════════════════════════════════════════════════════════════
// « VINTED A BLOQUÉ {COMPTE} » — L'ANNONCE ET LA QUESTION (19 nov., lot compte-bloque)
// ═══════════════════════════════════════════════════════════════════════════
// Sur la coque, au-dessus de tous les écrans, UNE carte par compte :
//   · bloqué (profil lu `is_account_banned`), aucun choix pour ce blocage ⇒
//     « Vinted a bloqué X · Mettre ses N annonces en pause ? » — Oui / Garder /
//     Plus tard (la question revient après 24 h) ;
//   · débloqué (profil relu « actif » APRÈS son « Oui ») ⇒ « X est débloqué :
//     N annonces remises » — OK la range.
// Son choix est écrit SEULEMENT sur son toucher (`vrm_comptes_bloques`, SYNC_KEYS) ;
// l'extension 5.409 le lit pour arrêter les gestes automatiques de ce compte.
// Rien de lu ⇒ rien. Ambre (un geste à faire), jamais rouge (§7).
// `N` : le compteur de la dernière lecture du dressing (`meta->>nItems`, scalaire).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { load, save, SUPABASE_URL, sbAuth, questionPosee, noterQuestion } from './App.jsx';
import { tr, date as dateLangue } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { CLE_COMPTES_BLOQUES, cartesComptesBloques, choixPose, choixClos } from './compteBloque.js';
import { useComptesBloques, choixComptesBloquesChange } from './compteBloqueEtat.js';
import { cartesRestriction } from './compteRestreint.js';
// (24 déc., compte-bloque-republier) « Republier mes N annonces sur X » : la règle (src/enAttente/republierAilleurs.js), le dossier
// En attente ouvert sur la reprise pré-remplie (src/enAttente/preparer.js). Aucun autre compte vendeur relié ⇒ pas de geste.
import { ciblesRepublier, demanderRepublierAilleurs } from './enAttente/republierAilleurs.js';
import { ouvrirEnAttente } from './enAttente/preparer.js';
import { CLE_ROLES_COMPTES } from './rolesComptes.js';
import './styles-compte-bloque.css';

// (5 déc., ext. 5.553) « Vinted a restreint / suspendu X » et « restriction levée » : UNE carte, dite une fois (OK la range
// dans CE navigateur — une commodité ; l'état reste sur la page Extension et éteint les boutons, src/agir/peutAgir.js).
const CLE_RESTRICTION_VUES = 'vrm_restriction_vues';
function lireVues() { try { const v = JSON.parse(localStorage.getItem(CLE_RESTRICTION_VUES) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } }
function poserVue(cle) { try { const v = lireVues(); v[cle] = Date.now(); const k = Object.keys(v).sort((a, b) => v[b] - v[a]).slice(0, 60); localStorage.setItem(CLE_RESTRICTION_VUES, JSON.stringify(Object.fromEntries(k.map((x) => [x, v[x]])))); } catch (_) {} }

// Les compteurs d'annonces des comptes bloqués : une lecture scalaire, jamais `select=data`.
async function lireNombresAnnonces(uids) {
  const ok = uids.filter((u) => /^\d{1,20}$/.test(u));
  if (!ok.length) return {};
  try {
    const ids = ok.map((u) => `harvest_${u}_listings`).join(',');
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=in.(${ids})&select=id,n:meta->>nItems`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    const out = {};
    for (const x of rows) { const m = /^harvest_(\d+)_listings$/.exec(String((x && x.id) || '')); const n = Number(x && x.n); if (m && x.n != null && Number.isFinite(n)) out[m[1]] = n; }
    return out;
  } catch (_) { return null; }
}

export default function CompteBloque({ comptes = [] }) {
  useLangue();
  const { etats, choix } = useComptesBloques();
  const [annonces, setAnnonces] = React.useState({});
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 10 * 60 * 1000); return () => clearInterval(t); }, []);
  const cartes = React.useMemo(() => cartesComptesBloques({ choix, etats, comptes, annonces, maintenant }), [choix, etats, comptes, annonces, maintenant]);
  const [vues, setVues] = React.useState(lireVues);
  // (23 déc.) « OK » vaut sur tous ses appareils : la réponse vit aussi dans le registre synchronisé (src/questionsPosees.js).
  const cartesR = React.useMemo(() => cartesRestriction({ etats, comptes, vues, maintenant }).filter((c) => !questionPosee('restriction:' + c.cle)), [etats, comptes, vues, maintenant]);
  // Les nombres lus servent aussi au geste « Republier mes N annonces » d'un compte restreint ou suspendu.
  const aLire = [...new Set([...cartes.filter((c) => c.phase === 'question').map((c) => c.uid), ...cartesR.filter((c) => c.phase === 'encours').map((c) => c.uid)])].sort().join(',');
  React.useEffect(() => {
    if (!aLire) return undefined;
    let mort = false;
    lireNombresAnnonces(aLire.split(',')).then((v) => { if (!mort && v) setAnnonces((a) => ({ ...a, ...v })); });
    return () => { mort = true; };
  }, [aLire]);
  if (!cartes.length && !cartesR.length) return null;
  const labels = load('vinted_account_labels', {}) || {};
  const nomDe = (uid) => labels[uid] || ((comptes || []).find((a) => String(a && a.vinted_user_id) === uid) || {}).login || `n° ${uid}`;
  const ecrire = (uid, entree) => {
    if (!entree) return;
    const cur = { ...(load(CLE_COMPTES_BLOQUES, {}) || {}) };
    cur[uid] = entree;
    save(CLE_COMPTES_BLOQUES, cur);
    choixComptesBloquesChange();
  };
  const choisir = (c, quoi) => ecrire(c.uid, choixPose(quoi, etats && etats[c.uid], c.n, Date.now()));
  const clore = (c) => ecrire(c.uid, choixClos((load(CLE_COMPTES_BLOQUES, {}) || {})[c.uid], Date.now()));
  // Le geste : une seule cible ⇒ « sur <son nom> » (pré-choisie dans la feuille) ; plusieurs ⇒ « sur un autre compte ». Rien ne part :
  // la feuille « Reprendre ses annonces » s'ouvre, c'est SON toucher qui choisit et lance.
  const comptesNommes = (comptes || []).map((a) => ({ uid: String((a && a.vinted_user_id) || ''), nom: nomDe(String((a && a.vinted_user_id) || '')) }));
  const gesteRepublier = (uid, plein) => {
    const cibles = ciblesRepublier({ uid, etats, comptes: comptesNommes, caches: load('vinted_accounts_hidden', []) || [], roles: load(CLE_ROLES_COMPTES, {}) || {} });
    if (!cibles.length) return null;
    const nLu = Number(annonces[uid]); const n = annonces[uid] != null && Number.isFinite(nLu) && nLu >= 0 ? nLu : null;
    const un = cibles.length === 1;
    const cle = 'compteBloque.republier' + (un ? 'Sur' : 'Autre') + (n == null ? 'SansN' : n === 1 ? '1' : '');
    return <button type="button" className={'vrm-cb-btn' + (plein ? ' vrm-cb-plein' : '')} data-cb-republier-ailleurs={uid} data-cb-ailleurs-cible={un ? cibles[0].uid : '*'} data-cb-ailleurs-n={n == null ? '' : String(n)}
      onClick={() => { demanderRepublierAilleurs(uid, un ? cibles[0].uid : ''); ouvrirEnAttente(); }}>{tr(cle, un ? { n, cible: cibles[0].nom } : { n })}</button>;
  };
  const vu = (c) => { poserVue(c.cle); noterQuestion('restriction:' + c.cle, 'vu'); setVues(lireVues()); };
  return <div className="vrm-cb" data-compte-bloque-cartes={cartes.length} data-compte-restreint-cartes={cartesR.length}>
    {cartesR.map((c) => {
      const nom = nomDe(c.uid);
      const date = c.jusqua ? dateLangue(c.jusqua + 'T12:00:00', { day: 'numeric', month: 'long' }) : '';
      const leve = c.phase === 'levee';
      const titre = leve ? tr('compteRestreint.leve', { nom }) : c.sorte === 'suspendu' ? tr('compteRestreint.suspendu', { nom }) : date ? tr('compteRestreint.restreint', { nom, date }) : tr('compteRestreint.restreintSansDate', { nom });
      return <section key={c.cle} className={'vrm-cb-carte' + (leve ? ' vrm-cb-remis' : '')} role="status" aria-live="polite" data-compte-restreint={c.uid} data-compte-restreint-phase={c.phase} data-compte-restreint-sorte={c.sorte} data-compte-restreint-jusqua={c.jusqua || ''}>
        <span className={'vrm-cb-pastille' + (leve ? ' vrm-cb-pastille-ok' : '')} aria-hidden="true">{leve ? '✓' : '!'}</span>
        <div className="vrm-cb-corps">
          {!leve && <p className="vrm-cb-sur">{tr('compteBloque.annonce')}</p>}
          <p className="vrm-cb-titre">{titre}</p>
          <p className="vrm-cb-texte">{leve ? tr('compteRestreint.leveTexte') : tr('compteRestreint.texte')}</p>
          {(() => { const g = leve ? null : gesteRepublier(c.uid, true);
            return <div className="vrm-cb-gestes">{g}<button type="button" className={'vrm-cb-btn' + (g ? '' : ' vrm-cb-plein')} data-compte-restreint-geste="ok" onClick={() => vu(c)}>{tr('compteBloque.ok')}</button></div>; })()}
        </div>
      </section>;
    })}
    {cartes.map((c) => {
      const nom = nomDe(c.uid);
      const e = etats && etats[c.uid];
      if (c.phase === 'remis') {
        return <section key={c.uid} className="vrm-cb-carte vrm-cb-remis" role="status" aria-live="polite" data-compte-bloque={c.uid} data-compte-bloque-phase="remis" data-compte-bloque-n={c.n == null ? '' : c.n}>
          <span className="vrm-cb-pastille vrm-cb-pastille-ok" aria-hidden="true">✓</span>
          <div className="vrm-cb-corps">
            <p className="vrm-cb-titre">{c.n != null ? tr('compteBloque.remis', { nom, n: c.n }) : tr('compteBloque.remisSansN', { nom })}</p>
            <p className="vrm-cb-texte">{tr('compteBloque.remisTexte')}</p>
            <div className="vrm-cb-gestes"><button type="button" className="vrm-cb-btn vrm-cb-plein" data-compte-bloque-geste="ok" onClick={() => clore(c)}>{tr('compteBloque.ok')}</button></div>
          </div>
        </section>;
      }
      const quand = e && e.at ? dateLangue(e.at, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
      return <section key={c.uid} className="vrm-cb-carte" role="alertdialog" aria-labelledby={`vrm-cb-t-${c.uid}`} data-compte-bloque={c.uid} data-compte-bloque-phase="question" data-compte-bloque-n={c.n == null ? '' : c.n}>
        <span className="vrm-cb-pastille" aria-hidden="true">!</span>
        <div className="vrm-cb-corps">
          <p className="vrm-cb-sur">{tr('compteBloque.annonce')}</p>
          <p className="vrm-cb-titre" id={`vrm-cb-t-${c.uid}`}>{tr('compteBloque.titre', { nom })}</p>
          <p className="vrm-cb-question">{c.n != null ? tr('compteBloque.question', { n: c.n }) : tr('compteBloque.questionSansN')}</p>
          <p className="vrm-cb-texte">{tr('compteBloque.explique')}</p>
          {quand && <p className="vrm-cb-preuve">{tr('compteBloque.preuve', { date: quand })}</p>}
          <div className="vrm-cb-gestes">
            <button type="button" className="vrm-cb-btn vrm-cb-plein" data-compte-bloque-geste="pause" onClick={() => choisir(c, 'pause')}>{tr('compteBloque.oui')}</button>
            <button type="button" className="vrm-cb-btn" data-compte-bloque-geste="garder" onClick={() => choisir(c, 'garder')}>{tr('compteBloque.garder')}</button>
            <button type="button" className="vrm-cb-btn vrm-cb-lien" data-compte-bloque-geste="plus_tard" onClick={() => choisir(c, 'plus_tard')}>{tr('compteBloque.plusTard')}</button>
          </div>
          {(() => { const g = gesteRepublier(c.uid, false); return g ? <div className="vrm-cb-gestes">{g}</div> : null; })()}
        </div>
      </section>;
    })}
  </div>;
}
