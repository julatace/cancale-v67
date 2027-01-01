// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { CLE_CONFIGURATION, lireConfiguration, ecritureVendsVu } from '../configurationDepart.js';
import { CLE_SOCIETE_TVA } from '../profilFiscal.js';
import { CLE_PAYS, paysDevine } from '../pays.js';
import { CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { BoutonExtension, FeuilleExtension } from '../BoutonExtension.jsx';
import { CLE_AFFICHAGE, CLE_JE_VENDS } from '../profilVendeur.js';
import { CLE_SOLDES, soldesARemettre, lignesRemise, commandeRemise, issueRemise, noterRemise, garderSolde } from '../soldes.js';
import { FeuillePrixAchat, abonnerDemandesPrix, lireDemandesPrix } from '../SaisieRapide.jsx';
import React, { Suspense } from 'react';
import { lazySur } from '../chargementSur.js';
import { PhotoVide } from '../composants/PhotoVide.jsx';
import { etatAnnonceVcBrut } from '../../api/_lib/vestiaire-regle.js';
import { TAILLES_TAMPON, avecChoix, resoudreTampon, avecPlace } from '../impression/tampons.js';
import { etatAbonnement } from '../abonnement/etatAbonnement.js';
import { groupeEnAttente } from '../communaute/lienGroupe.js';
import { CLE_PARCOURS } from '../parcoursArrivee.js';
import { CLE_BILAN_MINUTE } from '../clesDemarrage.js';
import { CLE_ACCUEIL_COMMUNAUTE, etapeAMontrer as etapeCommunauteDue, marquerVue as marquerCommunauteVue } from '../communaute/accueilCommunaute.js';
import { raisonCourte, valeurChiffre, sansCompteSur } from '../design/carteChiffres.js';
import { prixParSite } from '../prixPartout.js';
import { CLE_NUMERO_ECRIT } from '../numeroEcrit.js';
import { compterEnAttente } from '../fileEnvoi.js';
import { ecrireDifference } from '../ligneCas.js';
import * as Natif from '../natif/index.js';
import { tr, heure as heureLangue, localeCourante } from '../i18n/index.js';
import { AUTH, ApercuAvantImpression, Bouton, C, FermeAuRetour, reserverFeuille, PhotoVinted, REGLES_CARTE, SUPABASE_URL, SheetShell, Z_CONFIRMATION, _syncInfo, aLaDemandeDiscret, aLaDemandeFeuille, archiveNumeros, chercherEntreprise, cleNum, composerBordereaux, dessinerPdf, ecrireCopieLocale, ecrireReglage, ecrireReglageTampons, enTeteSession, imprMode, isCloudReady, lbcListingsSession, lireBaseRelue, lireReglage, load, onSyncChange, prixLigneExt, raisonExtGlobale, raisonSyncTr, rechercheParNumero, reglageTamponsChoisi, reprendreSyncMaintenant, save, sbAuth, sheetTexte, sitesPrixDe, toast, useAbonnementLu, useEbayPaires, useNumAVenir, useProfilVendeur, useSourcesCarte, useStateCle, withOwner } from '../App.jsx';

// ⟦← App.jsx #2⟧
import { ecartsPrix } from "../ecartsPrix.js";
// ⟦← App.jsx #4⟧
// ⟦→ ecrans/Feuilles2.jsx #2⟧
import { CLE_PRIX_PARTOUT, reglagePrix, CLE_PARAMS_PARTOUT, reglageParams, lignePartout, planPartout, executerPartout, aussiSur, texteAussiSur } from "../publierPartout.js";

// ⟦← App.jsx #1⟧
const ConfigurationDepart = aLaDemandeFeuille(() => import('../ConfigurationDepart.jsx'));
// ⟦← App.jsx #3⟧
const ArgentAVenirEcran = aLaDemandeFeuille(() => import('../ArgentAVenirEcran.jsx').then((m) => ({ default: m.ArgentAVenirEcran })));
// ⟦← App.jsx #5⟧
// ⟦→ ecrans/Feuilles.jsx #7⟧

// Feuille de SAISIE (remplace window.prompt).
// (9 nov., DA4) Fermée par Échap, le glisser, le voile ou « retour », elle GARDE ce
// qui a été tapé : la même question rouverte retrouve la saisie (mémoire de la page,
// rien d'écrit nulle part). « Annuler » et « Valider » l'oublient.
const _saisiesGardees = new Map();
const cleSaisie = (q) => String(q.data || '') + '|' + String(q.title || q.titre || q.desc || '');
function AskTextSheet({ q, close }) {
  const initial = q.value == null ? '' : String(q.value);
  const [v, setV] = React.useState(() => { const g = _saisiesGardees.get(cleSaisie(q)); return g && g.initial === initial ? g.v : initial; });
  const oublier = () => _saisiesGardees.delete(cleSaisie(q));
  const garderEtFermer = () => { if (v !== initial) _saisiesGardees.set(cleSaisie(q), { v, initial }); else oublier(); close(null); };
  const ref = React.useRef(null);
  // Sur téléphone le clavier ne s'ouvre que si le champ prend le focus tout
  // seul ; sinon il faut taper dessus, ce que window.prompt n'imposait pas.
  React.useEffect(() => { const t = setTimeout(() => { try { ref.current.focus(); ref.current.select(); } catch (_) {} }, 60); return () => clearTimeout(t); }, []);
  const { titre, corps } = sheetTexte(q, tr('rt.ask.saisir'));
  return (
    <SheetShell onClose={garderEtFermer} z={Z_CONFIRMATION} className="vrm-confirmation" aria-label={String(titre)}>
      {/* (15 nov.) L'article dont on parle (la feuille « Quel N° pour cet article ? ») : sa photo, en tête. */}
      {q.photo !== undefined ? <div data-ask-photo="" style={{marginBottom:10}}>{q.photo ? <PhotoVinted src={q.photo} alt="" style={{width:64,height:64,borderRadius:12,objectFit:'cover',display:'block'}}/> : <PhotoVide taille={64} rayon={12}/>}</div> : null}
      <div style={{fontSize:17,fontWeight:700,color:C.text,letterSpacing:'-0.02em',lineHeight:1.35}}>{titre}</div>
      {corps.length > 0 && (
        <div style={{fontSize:13,color:C.muted,marginTop:6,lineHeight:1.55,whiteSpace:'pre-wrap'}}>{corps.join('\n')}</div>
      )}
      {/* (6 nov.) Une suggestion PROPOSÉE à côté du champ (le prix d'achat au
          numérotage : « Relier · 32 € ») : SON tap rend { relier: true }, l'appelant
          relie par l'écriture de « Relier un achat ». Le champ reste vide. */}
      {q.suggestion ? (
        <div className="vrm-ask-sugg" data-ask-suggestion="" style={{display:'flex',alignItems:'center',gap:10,marginTop:12,padding:'8px 10px',border:`1px solid ${C.border}`,borderRadius:12,background:C.card}}>
          {q.suggestion.photo ? <PhotoVinted src={q.suggestion.photo} alt="" loading="lazy" style={{width:40,height:40,borderRadius:8,objectFit:'cover',flexShrink:0}}/> : null}
          <span style={{flex:1,minWidth:0,fontSize:13,color:C.muted,lineHeight:1.4,overflow:'hidden',textOverflow:'ellipsis',display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical'}}>{q.suggestion.detail}</span>
          <Bouton variante="secondaire" icone="link" data-ask-relier="" onClick={() => { oublier(); close({ relier: true }); }} style={{flexShrink:0}}>{q.suggestion.bouton}</Bouton>
        </div>
      ) : null}
      {q.suggestion && q.suggestion.autre ? <Bouton variante="discret" icone="search" data-ask-autre="" onClick={() => { oublier(); close({ autre: true }); }} style={{marginTop:4}}>{tr('rt.ask.autreAchat')}</Bouton> : null}
      <form onSubmit={(e) => { e.preventDefault(); oublier(); close(v); }}>
        <input ref={ref} value={v} onChange={e => setV(e.target.value)}
          aria-label={titre}
          placeholder={q.placeholder || ''}
          data-ask-champ={q.data || undefined}
          maxLength={q.max || undefined}
          inputMode={q.decimal ? 'decimal' : q.numeric ? 'numeric' : undefined}
          style={{width:'100%',boxSizing:'border-box',marginTop:14,border:`1px solid ${C.border}`,borderRadius:12,background:C.surface,color:C.text,fontSize:17,fontWeight:600,padding:'12px 13px',fontFamily:'inherit',outline:'none'}}/>
        <div style={{display:'flex',gap:9,marginTop:12}}>
          <Bouton variante="discret" onClick={() => { oublier(); close(null); }} style={{flex:1}}>
            {q.cancel || tr('rt.annuler')}
          </Bouton>
          <Bouton variante="primaire" type="submit" style={{flex:2}}>
            {q.ok || tr('rt.ask.valider')}
          </Bouton>
        </div>
      </form>
    </SheetShell>
  );
}
// ⟦← App.jsx #6⟧
function PanneauSync({ onFermer, onReglages }) {
  const [, maj] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => { const off = onSyncChange(() => maj()); const t = setInterval(maj, 5000); const f = (e) => { if (!e.target.closest || !e.target.closest('[data-sync-panneau],.vrm-sync-status')) onFermer(); }; document.addEventListener('pointerdown', f);
    // (1er nov., banc tous-boutons) Échap le referme aussi, comme toucher à côté.
    const echap = (e) => { if (e.key === 'Escape') onFermer(); }; document.addEventListener('keydown', echap);
    return () => { off(); clearInterval(t); document.removeEventListener('pointerdown', f); document.removeEventListener('keydown', echap); }; }, []);
  const i = _syncInfo;
  const h = (t) => t ? heureLangue(t) : null;
  // (2 nov.) Jamais « tout est sauvegardé » tant que la file d'envoi n'est pas vide.
  let enAttente = 0; try { enAttente = compterEnAttente(localStorage, AUTH.user?.id) || 0; } catch (_) { enAttente = 0; }
  const titre = enAttente && i.etat !== 'saving' ? tr('rt.sync.enAttenteN', { n: enAttente }) : i.etat === 'synced' ? tr('rt.sync.toutSauve') : i.etat === 'saving' ? tr('rt.sync.enCours') : i.etat === 'loading' ? tr('rt.sync.chargement') : i.etat === 'refus' ? tr('rt.sync.bloquee') : i.etat === 'error' ? tr('rt.sync.pasPartie') : tr('rt.sync.attente');
  const sec = i.reprise ? Math.max(0, Math.round((i.reprise - Date.now()) / 1000)) : null;
  return (
    <div data-sync-panneau={i.etat} role="dialog" aria-label={tr('rt.sync.nom')} data-noswipe="1"
      style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, zIndex: 9500, width: 'min(320px, calc(var(--vrm-vw100, 100vw) - 32px))', background: C.card, color: C.text, border: `1px solid ${C.border}`, borderRadius: 14, boxShadow: C.shadowLg || '0 16px 48px rgba(0,0,0,.18)', padding: '14px 16px', fontSize: 13, lineHeight: 1.5, textAlign: 'left' }}>
      <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 4, letterSpacing: '-.01em' }}>{titre}</div>
      {i.okAt && <div style={{ color: C.muted }}>{tr('rt.sync.reussieA', { h: h(i.okAt) })}</div>}
      {!i.okAt && i.etat !== 'synced' && <div style={{ color: C.muted }}>{tr('rt.sync.aucune')}</div>}
      {(i.etat === 'error' || i.etat === 'refus') && <div data-sync-raison style={{ marginTop: 6 }}>{tr('rt.sync.pourquoi', { raison: raisonSyncTr(i.raison) })}</div>}
      {i.etat === 'error' && <div style={{ color: C.muted, marginTop: 6 }}>{sec != null ? tr('rt.sync.rienPerduDans', { s: sec }) : tr('rt.sync.rienPerdu')}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
        {/* (5 nov., chantier H) Les boutons de l'app (`Bouton`), plus trois dessins faits main. */}
        {i.etat === 'error' && <Bouton variante="primaire" taille="petit" data-sync-reessayer="" onClick={() => { reprendreSyncMaintenant(); maj(); }}>{tr('rt.sync.reessayer')}</Bouton>}
        {i.etat === 'refus' && <Bouton variante="primaire" taille="petit" onClick={() => location.reload()}>{tr('rt.sync.recharger')}</Bouton>}
        <Bouton variante="secondaire" taille="petit" onClick={onReglages}>{tr('rt.sync.parametres')}</Bouton>
      </div>
    </div>
  );
}
// ⟦← App.jsx #7⟧
function PrixAchatCoque({ txs, onPoser, onFermer }) {
  const l = React.useSyncExternalStore(abonnerDemandesPrix, lireDemandesPrix);
  if (l === undefined) return null;
  const voulu = Array.isArray(txs) && txs.length ? new Set(txs.map(String)) : null;
  const ventes = (Array.isArray(l) ? l : []).filter((v) => !voulu || voulu.has(String(v.tx)));
  return <FeuillePrixAchat ventes={ventes} onEnregistrer={onPoser} onFermer={onFermer} Feuille={SheetShell} Bouton={Bouton}/>;
}
// ⟦← App.jsx #8⟧
// (26 déc., Julien : « au moment de son inscription, il doit dire est-ce que tu voudrais t'afficher dans la carte… ») LA PORTE DE LA
// COMMUNAUTÉ d'un nouveau compte : son groupe d'abord (le lien d'invitation gardé pendant l'inscription ouvre « Mes groupes », une fois
// par ouverture), sinon l'étape « Me montrer », UNE fois (src/communaute/accueilCommunaute.js). Rien n'est chargé pour un compte d'avant.
const EtapeCommunaute = aLaDemandeDiscret(() => import('../communaute/Visibilite.jsx').then((m) => ({ default: m.EtapeCommunaute })));
let groupeOuvertIci = false;
function PorteCommunaute({ user, tab, setTab, occupe }) {
  const abo = useAbonnementLu();
  const [etat, setEtat] = useStateCle(CLE_ACCUEIL_COMMUNAUTE, () => load(CLE_ACCUEIL_COMMUNAUTE, null));
  const [montree, setMontree] = React.useState(false);
  const place = React.useRef(null), rendrePlace = () => { const f = place.current; place.current = null; if (f) f(); };
  React.useEffect(() => rendrePlace, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const acces = abo && typeof abo === 'object' && typeof abo.acces === 'boolean' ? (abo.proprietaire === true || (abo.acces === true && !etatAbonnement(abo).lectureSeule)) : null;
  const attente = groupeEnAttente({ stock: typeof localStorage === 'undefined' ? null : localStorage, meta: user && user.user_metadata, fait: (etat && etat.groupe) || '' });
  const poser = (e) => { setEtat(e); save(CLE_ACCUEIL_COMMUNAUTE, e); };
  React.useEffect(() => {
    if (acces !== true || occupe || montree) return undefined;
    if (attente && !groupeOuvertIci) { groupeOuvertIci = true; if (tab !== 'communaute') setTab('communaute'); return undefined; }
    if (attente || tab !== 'journee' || !etapeCommunauteDue({ user, etat: load(CLE_ACCUEIL_COMMUNAUTE, null), nuageLu: isCloudReady(), acces, occupe })) return undefined;
    // (1er janv. 2027) « Ton bilan en une minute » d'abord : tant qu'il est attendu (arrivée commencée, pas encore vu), elle lui laisse 15 s ;
    // ouvert, il occupe la place ; fermé, l'étape vient 1,5 s après.
    const bilanAttendu = !!load(CLE_PARCOURS, null) && !load(CLE_BILAN_MINUTE, null);
    // Un court répit après l'arrivée ; marquée DÈS qu'elle s'ouvre (réglage synchronisé) : plus jamais, répondue ou non.
    const t = setTimeout(() => { const e = load(CLE_ACCUEIL_COMMUNAUTE, null); if (!etapeCommunauteDue({ user, etat: e, nuageLu: isCloudReady(), acces, occupe: false })) return; if (!(place.current = reserverFeuille())) return; poser(marquerCommunauteVue(e)); setMontree(true); }, bilanAttendu ? 15000 : 1500);
    return () => clearTimeout(t);
  }, [acces, occupe, montree, tab, attente && attente.code]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!montree) return null;
  return <EtapeCommunaute headers={enTeteSession} prenom={String(load('vrm_prenom', '') || '').trim()}
    onFini={(r) => { poser({ ...marquerCommunauteVue(load(CLE_ACCUEIL_COMMUNAUTE, null)), ...r }); setMontree(false); rendrePlace(); if (r.carte) toast(tr('l13.cm.teVoila')); }}/>;
}
// ⟦← App.jsx #9⟧
// ── MA CONFIGURATION, BRANCHÉE (9 nov.) ─────────────────────────────────────
// Ce que l'écran plein écran reçoit : les clés TELLES QU'ENREGISTRÉES (rien
// d'interprété ici, src/configurationDepart.js pré-sélectionne), la ligne
// `push_prefs` LUE (trois états), et l'écriture : `save` rend son issue locale
// (`quand(ok)`), la ligne des notifications est réécrite entière, comme dans
// Paramètres → Notifications. Un refus n'avance pas l'étape.
// (12 nov., revue de robustesse, point 18) Seul ce que Ma configuration a changé
// (de `avant`, la ligne qu'elle a lue, à `next`) est posé sur la ligne RELUE, par
// comparer-et-échanger (src/ligneCas.js) : un réglage fait ailleurs entre-temps reste.
async function ecrirePushPrefs(next, avant) {
  try {
    const res = await ecrireDifference({ base: SUPABASE_URL, id: 'push_prefs', entetes: (x) => ({ ...sbAuth(), ...(x || {}) }), estampille: withOwner,
      avant: avant && typeof avant === 'object' ? avant : {}, apres: next });
    return !!(res && res.ok);
  } catch (_) { return false; }
}
function ConfigurationDepartApp({ onFin, seule = null }) {
  const p = useProfilVendeur();
  const lus = React.useMemo(() => ({
    jeVends: load(CLE_JE_VENDS, null), plateformes: load(CLE_PLATEFORMES, null), regime: load('vinted_regime', null),
    pays: load(CLE_PAYS, null), paysMeta: (AUTH.user && AUTH.user.user_metadata && AUTH.user.user_metadata.pays) || null, paysDevine: paysDevine(),   // (22 déc.)
    microOptions: load('vrm_micro_options', null), rythme: load('vinted_urssaf_freq', null), tauxBrut: load('vinted_urssaf_taux', null),
    societeTva: load(CLE_SOCIETE_TVA, null), numeroEcrit: load(CLE_NUMERO_ECRIT, null),
    affichage: load(CLE_AFFICHAGE, null), configuration: load(CLE_CONFIGURATION, null),
    // (19 nov., lot stock-etiquetage) la série des prochains N°, la lettre des anciens (refusée), l'étiquette.
    prefixe: load('vrm_num_prefixe', ''), archive: archiveNumeros(), etiquetage: load('vrm_etiquetage', null),
  }), []);
  // La lettre des N° passe aussi par la copie locale (lue tout de suite par les champs N°, comme Paramètres).
  const ecrire = React.useCallback((liste) => Promise.all((liste || []).map((w) => w.ligne
    ? ecrirePushPrefs(w.valeur, w.avant)
    : new Promise((res) => { if (w.cle === 'vrm_num_prefixe' && !ecrireCopieLocale(w.cle, w.valeur)) { res(false); return; } save(w.cle, w.valeur, (ok) => res(ok !== false)); if (w.cle === 'vrm_num_prefixe') { try { window.dispatchEvent(new Event('vrm-prefixe')); } catch (_) {} } }))).then((r) => r.every(Boolean)), []);
  // (11 nov., lot DJ2) La question seule « Tu vends quoi ? » : « Plus tard » ⇒ `vu` (rien d'autre).
  const vuSeule = React.useCallback(() => { const w = ecritureVendsVu(load(CLE_JE_VENDS, null)); return w ? ecrire([w]) : Promise.resolve(true); }, [ecrire]);
  const fermer = () => { if (seule) { vuSeule(); onFin && onFin('plusTard'); return; } if (!lireConfiguration(load(CLE_CONFIGURATION, null))) save(CLE_CONFIGURATION, { etat: 'plusTard', at: new Date().toISOString(), statut: null, version: 1 }); onFin && onFin('plusTard'); };
  return <><FermeAuRetour fermer={fermer}/><ConfigurationDepart seule={seule} onPlusTardSeule={seule ? vuSeule : null} lus={lus} relies={p.relies || {}} contexte={p.contexte || null} entreprise={{ lireReglage, ecrireReglage, chercherEntreprise }} lirePushPrefs={() => lireReglage('push_prefs')} ecrire={ecrire} onFin={(etat) => { toast(seule ? (etat === 'fait' ? tr('td.cfg.motsAdaptes') : tr('td.cfg.choisirPlusTard')) : etat === 'fait' ? tr('td.cfg.enregistree') : tr('td.cfg.choixGardes')); onFin && onFin(etat); }}/></>;
}
// ⟦← App.jsx #10⟧
// ⟦→ ecrans/Feuilles.jsx #17⟧
// ══════════════════════════════════════════════════════════════════════════════
// (14 nov., lot argent-prix) LES DEUX FEUILLES DE LA COQUE — chargées à la demande (src/ArgentPrix.jsx)
// ══════════════════════════════════════════════════════════════════════════════
const EcartsPrixFeuilleL = lazySur(() => import('../ArgentPrix.jsx').then((m) => ({ default: m.EcartsPrixFeuille })));
// ⟦→ ecrans/Comptabilite.jsx #227⟧
// Les listes Leboncoin et Vestiaire (trois états : undefined en cours · null pas lu · objet).
function useAnnoncesAutresSites() {
  const [autres, setAutres] = React.useState(undefined);
  React.useEffect(() => {
    let mort = false;
    Promise.all([lbcListingsSession().catch(() => null),
      lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items,liens:data->liens`).catch(() => null)]).then(([lbc, vc]) => {
      const vcL = Array.isArray(vc) ? (vc[0] || {}) : null;
      if (!mort) setAutres({ lbcItems: lbc ? lbc.items || {} : null, lbcPubliees: lbc ? lbc.publiees || {} : null, vcItems: vcL ? (vcL.items || {}) : null, vcLiens: vcL ? (vcL.liens || {}) : {} });
    });
    return () => { mort = true; };
  }, []);
  return autres;
}
// 121 — LA MÊME PAIRE À DEUX PRIX : chaque N° EN LIGNE sur Vinted, ses autres sites PAR IDENTITÉ
// (`sitesPrixDe`, la règle de « Changer le prix »), comparés par `ecartsPrix`. Rien n'est changé :
// « Changer le prix » ouvre la feuille habituelle de ce N°.
function HoteEcartsPrix({ comptes, numData, onFermer, onChanger }) {
  const { paires, pret } = useEbayPaires(comptes);
  const autres = useAnnoncesAutresSites();
  const res = React.useMemo(() => {
    if (!pret || !Array.isArray(paires) || autres === undefined || !numData) return null;
    const vus = new Set(), groupes = [], manques = new Set();
    for (const p of paires) {
      if (!p || p.chezMoi) continue;
      const k = cleNum(p.num);
      if (!k || vus.has(k)) continue;
      vus.add(k);
      const { rn } = rechercheParNumero(String(p.num), numData, comptes);
      if (!rn || rn.etat === 'invalide') continue;
      const r = sitesPrixDe(String(p.num), rn, autres);
      for (const m of r.manques) manques.add(m);
      groupes.push({ num: k, sites: r.sites.map((x) => ({ site: x.site, id: x.id, prix: x.prix, devise: x.devise, titre: x.titre })) });
    }
    const reglage = load(CLE_PRIX_PARTOUT, null);
    return { ...ecartsPrix(groupes, { prixAttendu: (site, p) => prixParSite(site, p, reglage) }), manques: [...manques] };
  }, [pret, paires, autres, numData, comptes]);
  return <Suspense fallback={null}><EcartsPrixFeuilleL res={res} manques={res ? res.manques : []} onChanger={onChanger} onFermer={onFermer} Retour={FermeAuRetour}/></Suspense>;
}
// 114 — REMETTRE LES PRIX D'UN SOLDE FINI : le prix ACTUEL lu par identité (Vinted : la paire en ligne ;
// Leboncoin, Vestiaire : leurs annonces captées), puis UNE commande par paire, seulement depuis le bouton
// « Remettre N prix » (RemiseSoldesFeuille) — `commandeRemise` porte `remise:true` + le prix d'origine,
// l'extension 5.376 refuse toute hausse sans eux. 45/h, compte de l'onglet, relu : le chemin de baisse.
function HoteRemiseSoldes({ comptes, onFermer }) {
  const { paires, pret, enLigne } = useEbayPaires(comptes);
  const autres = useAnnoncesAutresSites();
  const [etat, setEtat] = React.useState(() => load(CLE_SOLDES, null));
  const proposes = React.useMemo(() => soldesARemettre(etat), [etat]);
  const lignes = React.useMemo(() => {
    const prixVinted = (p) => {
      if (!pret || !Array.isArray(paires)) return undefined;
      const x = paires.find((q) => String(q.id) === String(p.id) && String(q.uid || '') === String(p.uid || ''));
      if (x) return x.prix == null ? undefined : Number(x.prix);
      return enLigne instanceof Set && !enLigne.has(String(p.id)) ? null : undefined;
    };
    const prixAutre = (p) => {
      if (autres === undefined) return undefined;
      if (p.site === 'leboncoin') { if (!autres.lbcItems) return undefined; const a = autres.lbcItems[String(p.id)]; return !a || String(a.status || '').toLowerCase() !== 'active' ? null : (a.price == null ? undefined : Number(a.price)); }
      if (!autres.vcItems) return undefined;
      const it = autres.vcItems[String(p.id)];
      if (!it || etatAnnonceVcBrut(it, false, null) !== 'en-ligne') return null;   // (12 déc., lot vestiaire) la règle unique « en ligne »
      const v = it.prix && typeof it.prix === 'object' ? it.prix.valeur : it.prix;
      return v == null ? undefined : Number(v);
    };
    return proposes.flatMap((s) => lignesRemise(s.paires, (p) => (p.site === 'vinted' ? prixVinted(p) : prixAutre(p))).map((l) => ({ ...l, soldeId: s.id })));
  }, [proposes, pret, paires, enLigne, autres]);
  const sites = new Set(lignes.filter((l) => l.action === 'remettre').map((l) => l.site));
  const rx = sites.has('vinted') ? raisonExtGlobale(false, { cap: 'remiseprix', role: 'remet tes prix sur Vinted' }) : null;
  const ecrire = (f) => { if (!isCloudReady()) return; const n = f(load(CLE_SOLDES, null)); save(CLE_SOLDES, n); setEtat(n); };
  // (20 nov., décision de Julien) « Remettre les prix » se fait dans l'extension : la feuille dit les prix (lu → origine)
  // et ouvre le panneau, site par site, sur ces annonces. Rien n'est remis d'ici ; « Garder » (SA base) reste.
  void rx; void commandeRemise; void issueRemise; void noterRemise;
  const aRemettre = (lignes || []).filter((l) => l.action === 'remettre');
  const sitesR = [...new Set(aRemettre.map((l) => l.site))];
  return <FeuilleExtension action="remettrePrix" site={sitesR[0] || 'vinted'} ids={aRemettre.filter((l) => l.site === (sitesR[0] || 'vinted')).map((l) => String(l.id))} onFermer={onFermer} attrs={{ 'data-remise-ext': aRemettre.length }}>
    <Natif.Groupe>{(lignes || []).slice(0, 40).map((l) => <Natif.Rangee key={l.site + ':' + l.id} titre={l.titre || tr('actionsExt.sansTitre')} sousTitre={l.site}
      valeur={l.de != null ? prixLigneExt(l.de) + ' → ' + prixLigneExt(l.vers) : prixLigneExt(l.vers)}/>)}</Natif.Groupe>
    {sitesR.slice(1).map((sx) => <BoutonExtension key={sx} action="remettrePrix" site={sx} ids={aRemettre.filter((l) => l.site === sx).map((l) => String(l.id))}/>)}
    <Natif.Bouton variante="texte" large onClick={() => { for (const so of proposes) ecrire((e) => garderSolde(e, so.id)); onFermer(); }}>{tr('actionsExt.garderSoldes')}</Natif.Bouton>
  </FeuilleExtension>;
}
// ⟦← App.jsx #11⟧
// ═══════════════════════════════════════════════════════════════════════════
// (15 nov.) L'ÉCRAN « ARGENT À VENIR », MONTÉ PAR LA COQUE — un toucher depuis Ma journée,
// Ventes et Argent (`ouvrirArgentAVenir`, l'événement `vrm:argent-a-venir`). Il lit trois
// sommes, chacune de SA règle, jamais additionnées : l'argent à venir (`liveStats.aVenir`,
// src/argentAVenir.js), le porte-monnaie Vinted (`walletDispo`, déjà versé) et le reçu du mois
// (`valeurChiffre('recu')`, la case de la carte des chiffres : daté au versement).
// ═══════════════════════════════════════════════════════════════════════════
function ArgentAVenirOuvert({ liveStats, onClose }) {
  const S = useSourcesCarte(liveStats);
  const sel = { site: 'toutes', compte: null, periode: null };
  const r = sansCompteSur(valeurChiffre('recu', { id: 'recu', p: 'mois' }, S, sel, REGLES_CARTE), S);
  const mois = new Date().toLocaleDateString(localeCourante(), { month: 'long' });
  const recu = r && r.valeur != null ? { valeur: r.valeur, partiel: !!r.partiel, mois } : { valeur: null, mois, raison: r ? raisonCourte(r) : '' };
  const L = liveStats || {};
  const porteMonnaie = L.walletDispo != null || Array.isArray(L.walletParCompte)
    // (28 déc., constat app-chiffres) Un porte-monnaie lu sur deux : la somme est un minimum, dite (« au moins · 1 compte sur 2 »).
    ? { dispo: L.walletDispo != null ? L.walletDispo : null, attente: L.walletAttente != null ? L.walletAttente : null, comptes: Array.isArray(L.walletParCompte) ? L.walletParCompte : [], partiel: L.walletSur > L.walletComptes, n: L.walletComptes, m: L.walletSur }
    : null;
  const numDe = useNumAVenir();
  return <ArgentAVenirEcran A={L.aVenir || null} porteMonnaie={porteMonnaie} recu={recu} Feuille={SheetShell} onClose={onClose} numDe={numDe}/>;
}
// ⟦← App.jsx #12⟧
function ApercuUnFeuille({ q, fin }) {
  // (2 déc., lot bordereau-format) `format` : le papier de CET aperçu (la pastille le rappelle ; un toucher passe d'A4 à
  // 10×15 et retour, écrit `vrm_imprimante` — LE réglage — et l'impression suit le papier montré).
  const [etat, setEtat] = React.useState({ choisies: [{ cle: 'un' }], places: {}, tous: true, format: imprMode(q.imprimante) === 'thermique' ? 'thermique' : 'normale' });
  const [entree, setEntree] = React.useState({ etat: 'encours', res: null });
  const n0 = React.useRef(0);
  const etatRef = React.useRef(etat); etatRef.current = etat;
  const composer = React.useCallback(async (places, fmt) => {
    const k = ++n0.current; setEntree((e) => ({ ...e, etat: 'encours' }));
    try {
      const it = { numero: q.numero || '', title: q.title || '', pdfBuf: q.octets, cle: 'un', site: q.site || '', places: places && places.un ? places.un : null };
      const r = await composerBordereaux([it], null, { imprimante: fmt || etatRef.current.format, apercu: false });
      if (k === n0.current) setEntree({ etat: 'pret', res: { ...r, items: [{ cle: 'un', numero: q.numero || '', title: q.title || '' }] } });
    } catch (e) { if (k === n0.current) setEntree({ etat: 'echec', res: null, err: e }); }
  }, [q]);
  React.useEffect(() => { composer({}); }, [composer]);
  const poser = (cle, quoi, b, pose, facteur = 1) => {
    const v = (pose.place && pose.place.v) || 0;
    const place = quoi === 'n' ? { vx: b.x / pose.W, vy: b.y / pose.H, vw: Math.min(1, b.w / pose.W), v } : { vx: b.x / pose.W, vy: b.y / pose.H, vw: Math.min(1, b.w / pose.W) };
    if (etat.tous) {
      let r = reglageTamponsChoisi();
      if (quoi === 'm' && facteur !== 1) { const rs = resoudreTampon(r, { famille: 'autre', thermique: etat.format !== 'normale' }); const k = TAILLES_TAMPON[rs.texteMention] * facteur; r = avecChoix(r, 'tous', { texteMention: Object.keys(TAILLES_TAMPON).reduce((x, c) => (Math.abs(TAILLES_TAMPON[c] - k) < Math.abs(TAILLES_TAMPON[x] - k) ? c : x), 'M') }); }
      ecrireReglageTampons(avecPlace(r, pose.cle, quoi, place));
    }
    const places = { ...etat.places, [cle]: { ...(etat.places[cle] || {}), [quoi]: place } };
    setEtat((x) => ({ ...x, places })); composer(places);
  };
  const origine = (cle, quoi, pose) => {
    if (etat.tous) ecrireReglageTampons(avecPlace(reglageTamponsChoisi(), pose.cle, quoi, null));
    const places = { ...etat.places, [cle]: { ...(etat.places[cle] || {}), [quoi]: null } };
    setEtat((x) => ({ ...x, places })); composer(places);
  };
  const changerPapier = () => { const f = etat.format === 'thermique' ? 'normale' : 'thermique'; try { save('vrm_imprimante', f); } catch (_) {} setEtat((x) => ({ ...x, format: f, places: {} })); composer({}, f); };
  return <ApercuAvantImpression Feuille={SheetShell} Bouton={Bouton} etat={etat} entree={entree} dessiner={dessinerPdf} occupe={false} onPapier={changerPapier}
    onPoser={poser} onOrigine={origine} onTous={(v) => setEtat((x) => ({ ...x, tous: v }))} onImprimer={() => fin({ places: etat.places.un ? { ...etat.places.un } : null, imprimante: etat.format })} onFermer={() => fin(null)}/>;
}
export { AskTextSheet, ApercuUnFeuille, HoteRemiseSoldes, HoteEcartsPrix, ArgentAVenirOuvert, PrixAchatCoque, ConfigurationDepartApp, PorteCommunaute, PanneauSync };
