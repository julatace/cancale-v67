// ── src/decisions/DecisionsPorte.jsx — « VRM A DÉCIDÉ » DANS LA COQUE (11 déc. 2026, lot decisions-expliquees) ─────────────
// Montée une fois dans AppCoeur (à la demande, hors du démarrage). Elle rassemble les événements du journal « Ce que VRM a
// fait » — la MÊME source que Réglages → Journal, aucun second registre :
//   · les colis vus partir (publiés par Colis, src/colisPartis/regle.js) ;
//   · le journal du serveur (`/api/compte?mode=journal` : masquée sur Vinted, remise en vue, retrait eBay) — lu une fois à
//     l'ouverture puis au retour sur l'app (10 min au plus souvent) ; une lecture ratée ⇒ ces familles se taisent ;
//   · les N° réattribués (`vrm_numeros_journal`) et les pauses Leboncoin (`vrm_retraits_partout`), src/journalVrmPlus.js ;
// puis trie (src/decisions/regle.js : 48 h, une fois, réglage) et les DIT dans l'île du haut (src/natif/Ile.jsx, la file
// src/natif/ile.js) : une île par groupe (src/decisions/textes.js `ilesDecisions`), à la suite, jamais par-dessus une feuille
// (`attendre`). (11 déc., Julien refuse la feuille plein écran : « des petits pop-up en haut, comme les notifications d'iPhone »,
// ceux qu'il adore, avec leur animation.) Jamais avant que le nuage soit là (le mémo « déjà dit » est synchronisé), jamais en
// mode exemple, hors ligne ni base injoignable (`pret`, `silence`).
import React from 'react';
import { aDire, marquerDites, FAMILLES, CLE_DECISIONS_VUES, CLE_REGLAGE_DECISIONS } from './regle.js';
import { departsConstates, abonnerDeparts, versionDeparts } from '../colisPartis/regle.js';
import { evenementsColisPartis, evenementsNumeros, evenementsRetraitsPartout } from '../journalVrmPlus.js';
import { ouvrirLigne, cleLigne } from '../ficheLigne.js';
import { montrerIle } from '../natif/ile.js';
import { ilesDecisions } from './textes.js';
import { agirMaintenant, envoyerGeste } from '../agir/porte.js';
import { texteCourt, texteRaison, issueTexte } from '../agir/Agir.jsx';
import { tr } from '../i18n/index.js';

const DELAI_MS = 2500;
const RELIRE_MS = 10 * 60 * 1000;
const estObjet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const cleN = (n) => String(n == null ? '' : n).trim().toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
const photoDe = (p) => (typeof p === 'string' ? p : p && typeof p === 'object' ? String(p.url || p.full_size_url || '') : '');

// L'article d'une décision, PAR IDENTITÉ (§5) : la vente (colis), l'identifiant d'annonce (sa fiche), le N° porté par
// l'événement (une seule fiche sous ce N°, sinon le N° seul) — jamais un titre.
export function quoiDecision(d, fiches) {
  const f = estObjet(fiches) ? fiches : {};
  if (d.type === 'colis_parti' || d.type === 'colis_a_verifier') return { num: d.num || '', titre: d.titre || '', photo: d.photo || '' };
  const c = estObjet(d.cle) ? d.cle : {};
  const fi = c.item && estObjet(f[c.item]) ? f[c.item] : null;
  let num = d.type === 'numero_reattribue' ? String(d.num || '') : (fi && fi.numero != null ? String(fi.numero) : String(d.num || ''));
  if (!num && c.sku) { const m = /^VRM-([A-Z]{0,2}\d{1,6})/i.exec(String(c.sku)); if (m) num = m[1]; }
  let fiche = fi;
  if (!fiche && num) {
    const k = cleN(num); const l = Object.values(f).filter((x) => estObjet(x) && x.numero != null && cleN(x.numero) === k);
    if (l.length === 1) fiche = l[0];
  }
  return { num, titre: fiche ? String(fiche.title || '') : '', photo: fiche ? photoDe(fiche.photo) : '', item: c.item || '' };
}

// Ouvrir la vente (un colis) ou l'article (le reste) dans la fiche de l'app, par identité.
function ouvrirDecision(d, quoi) {
  const nums = quoi.num ? [quoi.num] : [];
  const l = d.type === 'colis_parti' || d.type === 'colis_a_verifier'
    ? { contexte: 'vente', site: 'vinted', tx: String((d.cle && d.cle.tx) || ''), nums, photo: quoi.photo, titre: quoi.titre }
    : { contexte: 'annonce', site: d.site || 'vinted', item: quoi.item || '', nums, photo: quoi.photo, titre: quoi.titre };
  const cle = cleLigne(l);
  if (cle) setTimeout(() => { try { ouvrirLigne({ ...l, cle }); } catch (_) {} }, 320);
}

// « ANNULER » une annonce MASQUÉE sur Vinted (11 déc., décision de Julien) : la remettre en vue par la VOIE HABITUELLE —
// une commande `afficher` pour l'extension (src/agir/porte.js `envoyerGeste`, file « À distance »), au nom du compte de
// L'ÉVÉNEMENT (uid, jamais un nom), sur l'annonce de l'événement (son identifiant) ; l'extension revérifie le compte de
// l'onglet, ses plafonds, la pause. La porte `peutAgir` dit non ⇒ le bouton est éteint et sa raison dite, rien ne part.
// Remettre en vue ne perd rien et se refait : aucune confirmation (§2.10).
export function annulerDecision(d) {
  const c = estObjet(d && d.cle) ? d.cle : {};
  const compte = String((d && d.compte) || ''), id = String(c.item || '');
  if (!d || d.type !== 'annonce_masquee' || (d.site || 'vinted') !== 'vinted' || !/^\d{1,20}$/.test(compte) || !/^\d{4,15}$/.test(id)) return null;
  const v = agirMaintenant('vinted', compte, 'masquer', 'file');
  const faire = async () => {
    const r = await envoyerGeste({ site: 'vinted', compte, geste: 'masquer', distGeste: 'afficher', args: { id }, num: String(d.num || '') });
    montrerIle({ cle: 'dec-annuler:' + id, sorte: r.ok ? 'info' : 'toast', icone: r.ok ? 'eye' : 'alert', t1: tr(r.ok ? 'dec.annule.ok' : 'dec.annule.ko'), t2: issueTexte(r), duree: 4500, attrs: r.ok ? { 'data-dec-annule': 'ok' } : { 'data-dec-annule': 'non', 'data-tone': 'err' } });
  };
  return v.ok ? { ok: true, faire } : { ok: false, faire, court: texteCourt(v), long: texteRaison(v) };
}

let _journal = { at: 0, ev: undefined, enVol: null };
async function lireJournalServeur(lire) {
  if (_journal.enVol) return _journal.enVol;
  _journal.enVol = Promise.resolve().then(() => lire()).then((ev) => { _journal = { at: Date.now(), ev: Array.isArray(ev) ? ev.filter((e) => e && FAMILLES[e.type]) : null, enVol: null }; return _journal.ev; })
    .catch(() => { _journal = { at: Date.now(), ev: null, enVol: null }; return null; });
  return _journal.enVol;
}

// deps : { load, save, lireTout, lireJournal } (App.jsx).
export default function DecisionsPorte({ deps, pret = false, silence = false }) {
  const versionColis = React.useSyncExternalStore(abonnerDeparts, versionDeparts, versionDeparts);
  const [journal, setJournal] = React.useState(undefined);      // undefined en cours · null pas su · [] lu
  const [retraits, setRetraits] = React.useState(undefined);
  const [tic, setTic] = React.useState(0);
  React.useEffect(() => {
    if (!pret) return undefined;
    let mort = false;
    const lire = () => {
      lireJournalServeur(deps.lireJournal).then((ev) => { if (!mort) setJournal(ev); });
      Promise.resolve(deps.lireTout('id=eq.vrm_retraits_partout&select=items:data->items', { strict: true })).then((r) => { if (!mort) setRetraits(Array.isArray(r) ? evenementsRetraitsPartout((r[0] && r[0].items) || {}) : null); }).catch(() => { if (!mort) setRetraits(null); });
    };
    const t = setTimeout(lire, 4000);
    const retour = () => { if (document.visibilityState === 'visible' && Date.now() - _journal.at > RELIRE_MS) { _journal.at = Date.now(); lire(); setTic((x) => x + 1); } };
    document.addEventListener('visibilitychange', retour);
    return () => { mort = true; clearTimeout(t); document.removeEventListener('visibilitychange', retour); };
  }, [pret, deps]);
  const evenements = React.useMemo(() => {
    let nums = null; try { const v = deps.load('vrm_numeros_journal', []); nums = Array.isArray(v) ? v : null; } catch (_) { nums = null; }
    return [evenementsColisPartis(departsConstates()), journal, retraits, evenementsNumeros(nums)].flatMap((x) => (Array.isArray(x) ? x : []));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versionColis, journal, retraits, tic, deps]);
  // Toutes les sources ont répondu (ou échoué) avant de parler : un groupe par famille, pas trois îles à la suite. Le journal du serveur et
  // les pauses Leboncoin sont lus ici ; les colis attendent la 1re publication de Colis (ou 60 s : un écran qui ne publie
  // pas ne fait taire ni les retraits ni les N°).
  const [patience, setPatience] = React.useState(false);
  React.useEffect(() => { if (!pret) return undefined; const t = setTimeout(() => setPatience(true), 60000); return () => clearTimeout(t); }, [pret]);
  const sourcesLues = journal !== undefined && retraits !== undefined && (versionColis > 0 || patience);
  React.useEffect(() => {
    if (!pret || silence || !sourcesLues || !evenements.length) return undefined;
    const t = setTimeout(() => {
      let vus = null; try { const v = deps.load(CLE_DECISIONS_VUES, {}); vus = estObjet(v) ? v : null; } catch (_) { vus = null; }
      const l = aDire(evenements, vus, deps.load(CLE_REGLAGE_DECISIONS, null));
      if (!l.length) return;
      // Dite = rangée tout de suite (une île balayée ne revient pas ; vu ici, vu partout).
      try { deps.save(CLE_DECISIONS_VUES, marquerDites(vus, l)); } catch (_) {}
      const fiches = (() => { try { return deps.load('vinted_annonce_numeros', {}) || {}; } catch (_) { return {}; } })();
      for (const ile of ilesDecisions(l, (d) => quoiDecision(d, fiches), ouvrirDecision, annulerDecision)) montrerIle(ile);
    }, DELAI_MS);
    return () => clearTimeout(t);
  }, [pret, silence, sourcesLues, evenements, deps]);
  return null;
}
