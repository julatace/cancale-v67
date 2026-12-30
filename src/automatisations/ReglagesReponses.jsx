// ── src/automatisations/ReglagesReponses.jsx — RÉPONDRE AUX ACHETEURS : SES réglages, l'essai, l'IA de Chrome (22 déc.) ──────
// Julien (22 déc.) : « l'intelligence artificielle du navigateur doit pouvoir répondre aux acheteurs » ; « des profils… gentil, à
// l'écoute, qui pose des questions » ; « descendre petit à petit le prix… ce sera mon minimum » ; « je vais tester ça tout à
// l'heure ». Dans la feuille de l'automatisme, PAR COMPTE Vinted :
//   · Essai / Réel : l'essai (par défaut) fait tout le travail et N'ENVOIE RIEN (le journal de l'extension dit « J'aurais envoyé ») ;
//     passer en réel = SA confirmation (la règle refuse sans elle) ;
//   · le profil (cinq), avec trois exemples ; la négociation (style, tours ; plancher = prix mini, sinon SA règle générale) et l'exemple des marches ;
//   · « Essayer sur un message » : il colle un message, choisit un article, voit la réponse et la marche — RIEN n'est envoyé ;
//   · l'IA de Chrome (prête, à télécharger sur SON toucher, indisponible + quoi faire), sous « Pourquoi ? ».
// Une écriture = UNE section d'UN compte par `reglageAutoNormalise` (la même règle que le panneau). Allumer reste la feuille guidée.
import React from 'react';
import { Groupe, Rangee, Segmente, Bouton, Pourquoi } from '../natif/index.js';
import { tr, langueCourante, nombre } from '../i18n/index.js';
import { iaHorsOffreIci, BoutonIaHorsOffre } from '../abonnement/IaHorsOffre.jsx';   // (23 déc.) l'IA hors offre : visible, éteinte, la raison
import { bleamDe, reglageAutoNormalise } from '../reglagesAutoLigne.js';
import { RAC_PROFILS, RAC_STYLES, raReglage, raMarches, raModele, raFaits, raEuros } from '../reponseAcheteur.js';
import { etatModele, ouvrirSession, fermerSession } from '../iaNavigateur.js';
import { proposerReponse, iaEnLigneDe, plancherDe } from '../reponseAcheteurApp.js';
import { regleGeneraleApp } from '../plancherPrix.js';
import { IaClair, RefaireIa } from '../ia/IaClair.jsx';   // (27 déc.) ce que l'IA fait, dit partout pareil
import { iamTon, iamTonPhrase, IAM_CLE, iamNormalise, iamApprendre, iamRegle, iamConfirmer, iamOublier, iamEffacer, iamDeduire } from '../iaMemoire.js';

// SA mémoire, lue et écrite par la même règle (cloisonnée : `owner` ; illisible ⇒ rien n'est écrit).
const lireMem = (load, owner) => { if (!owner) return null; let v; try { v = load(IAM_CLE, null); } catch (_) { return null; } return iamNormalise(v, owner, Date.now()); };

const TOURS = [2, 3, 4, 5];
// L'article des EXEMPLES (nommé « Exemple » à l'écran, jamais pris pour une vraie annonce).
// (29 déc., revue automatisations n° 24) Ses textes dans SA langue (`tr`) : lus à l'appel, jamais figés au chargement du module.
const EX = { get titre() { return tr('acr.ex.article'); }, taille: 'M', get etat() { return tr('rac.ex.etat'); }, prix: 60 };

// L'IA DE CHROME : son état, le téléchargement sur SON toucher. « Pas su » ≠ « oui » (une exception vaut « absente »).
export function DiagnosticIA({ api = null }) {
  const [etat, setEtat] = React.useState(undefined);
  const [prog, setProg] = React.useState(null);
  const lire = React.useCallback(() => { setEtat(undefined); Promise.resolve((api && api.etatModele ? api.etatModele : etatModele)({ langue: langueCourante() })).then(setEtat, () => setEtat('absente')); }, [api]);
  React.useEffect(() => { lire(); }, [lire]);
  const telecharger = async () => {
    setEtat('telechargement'); setProg(0);
    let s = null;
    try { s = await (api && api.ouvrirSession ? api.ouvrirSession : ouvrirSession)({ langue: langueCourante(), surProgres: (p) => setProg(p) }); } catch (_) { s = null; }
    try { fermerSession(s); } catch (_) {}
    setProg(null); lire();
  };
  const k = etat === undefined ? 'lecture' : etat;
  // (23 déc., parcours 9,99 €) Fermée par l'OFFRE (pas par Chrome) : le bouton reste, éteint, avec l'offre qui l'ouvre ;
  // seules les réponses sûres partent, comme sans IA.
  // Le bouton éteint est en tête de l'écran (une fois) : ici, rien de plus.
  if (etat === 'absente' && iaHorsOffreIci()) return null;
  return (
    <div className="n-rac-ia" data-rac-ia={k}>
      <p>{etat === undefined ? tr('rac.ia.lecture') : etat === 'disponible' ? tr('rac.ia.ok') : etat === 'telechargeable' ? tr('rac.ia.tel')
        : etat === 'telechargement' ? (prog != null ? tr('rac.ia.coursP', { p: Math.round(prog * 100) }) : tr('rac.ia.cours')) : tr('rac.ia.absente')}</p>
      {etat === 'absente' ? <p>{tr('rac.ia.quoi')}</p> : null}
      {etat === 'telechargeable' ? <Bouton variante="teinte" onClick={telecharger} attrs={{ 'data-rac-ia-telecharger': '' }}>{tr('rac.ia.telecharger')}</Bouton> : null}
    </div>
  );
}

// « ESSAYER SUR UN MESSAGE » : rien n'est envoyé, rien n'est écrit.
export function EssaiReponse({ load, save = null, owner = '', R, ia = null, onAppris = null, entetes = null }) {
  const fiches = React.useMemo(() => { try { const F = load('vinted_annonce_numeros', {}) || {}; return Object.entries(F).filter(([, f]) => f && typeof f === 'object' && String(f.title || '').trim()).slice(0, 200); } catch (_) { return []; } }, [load]);
  const [msg, setMsg] = React.useState('');
  const [art, setArt] = React.useState('');
  const [prix, setPrix] = React.useState('');
  const [res, setRes] = React.useState(null);
  const [vol, setVol] = React.useState(false);
  const [maVersion, setMaVersion] = React.useState('');
  const [appris, setAppris] = React.useState('');
  const fiche = art ? (fiches.find(([k]) => k === art) || [])[1] : null;
  const essayer = async () => {
    if (!msg.trim() || vol) return;
    setVol(true); const avantT = res && res.texte ? res.texte : ''; if (!avantT) setRes(null);
    const article = fiche ? { titre: fiche.title, taille: fiche.size || fiche.taille || '', etat: fiche.status || '', prix: prix || fiche.price || '' } : { titre: EX.titre, taille: EX.taille, etat: EX.etat, prix: prix || EX.prix };
    // (29 déc., revue messages n° 32) sans fiche : SA règle générale sur le prix tapé, jamais un plancher inventé (75 %) — sans règle,
    //    aucune négociation, comme dans une vraie conversation (l'essai dit « à toi »).
    const plancherC = plancherDe(fiche || {}, regleGeneraleApp(), article.prix);
    const iaEnLigne = entetes ? await iaEnLigneDe(entetes) : null;
    const r = await proposerReponse({ iaEnLigne, mode: 'manuel', conv: 'essai', messages: [{ deMoi: false, texte: msg }], article, pseudo: '', enLigne: true, plancherC, reglage: R, langueUi: langueCourante(), ia, memoire: lireMem(load, owner), owner, ...(avantT ? { deja: [avantT] } : {}) });
    setRes(r); setMaVersion(r.texte || ''); setAppris(''); setVol(false);
  };
  // APPRENDRE : sa version (corrigée ou gardée) ou son refus, rangés dans SA mémoire — la prochaine réponse s'en inspire.
  const apprendre = (refus) => {
    const M = lireMem(load, owner);
    if (!M || typeof save !== 'function' || !res) { setAppris('passu'); return; }
    const n = iamApprendre(M, { question: msg, type: res.plan && res.plan.type, langue: res.plan && res.plan.langue, propose: res.texte || '', final: refus ? '' : maVersion, refus }, owner, Date.now());
    if (!n) { setAppris('passu'); return; }
    save(IAM_CLE, n); setAppris(refus ? 'refus' : 'ok'); if (typeof onAppris === 'function') onAppris();
  };
  const a = res && res.plan && res.plan.action;
  return (
    <Groupe titre={tr('rac.essai.titre')} attrs={{ 'data-rac-bloc': 'essai' }}>
      <div className="n-acr-version">
        <textarea className="n-acr-texte" rows={3} maxLength={500} value={msg} onChange={(e) => setMsg(e.target.value)} aria-label={tr('rac.essai.message')} placeholder={tr('rac.essai.exemple')} data-rac-essai-message=""/>
      </div>
      <div className="n-acr-ligne">
        <label className="n-acr-libelle" htmlFor="rac-essai-article">{tr('rac.essai.article')}</label>
        <select id="rac-essai-article" className="n-rac-choix" value={art} onChange={(e) => setArt(e.target.value)} data-rac-essai-article="">
          <option value="">{tr('rac.essai.articleEx', { t: EX.titre })}</option>
          {fiches.map(([k, f]) => <option key={k} value={k}>{(f.numero != null ? 'N°' + f.numero + ' · ' : '') + String(f.title).slice(0, 60)}</option>)}
        </select>
        <label className="n-acr-libelle" htmlFor="rac-essai-prix">{tr('rac.essai.prix')}</label>
        <input id="rac-essai-prix" className="n-rac-choix" inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder={String(fiche && fiche.price ? fiche.price : EX.prix)} data-rac-essai-prix=""/>
      </div>
      <div className="n-acr-ligne">
        <Bouton variante="teinte" onClick={essayer} indisponible={!msg.trim()} chargement={vol} attrs={{ 'data-rac-essayer': '' }}>{tr('rac.essai.lancer')}</Bouton>
      </div>
      {res ? (
        <Rangee lignes={4} titre={res.texte ? '« ' + res.texte + ' »' : tr('rac.essai.aToi')}
          sousTitre={[a && a.prixC ? tr(a.geste === 'dernier' ? 'rac.essai.dernier' : a.geste === 'offre' ? 'rac.essai.accepte' : 'rac.essai.palier', { m: raEuros(a.prixC) }) : '',
            res.source === 'ia' ? tr('rac.src.ia') : res.source === 'modele' ? tr('rac.src.modele') : tr('rac.raison.' + raisonCle(res.raison)), tr('rac.essai.rien')].filter(Boolean).join(' · ')}
          attrs={{ 'data-rac-essai-res': res.texte ? 'texte' : 'a-toi', 'data-rac-essai-source': res.source || '', 'data-rac-essai-offre': a && a.prixC ? String(a.prixC) : '', 'data-rac-essai-geste': res.plan ? res.plan.geste : '', 'data-rac-essai-manque': res.manque || '' }}/>
      ) : null}
      {res && res.manque ? <Rangee titre={tr('rac.essai.manque', { s: tr('rac.sujet.' + res.manque) })} lignes={2} attrs={{ 'data-rac-manque': res.manque }}/> : null}
      {res && res.texte && owner && typeof save === 'function' ? (
        <>
          <div className="n-acr-version">
            <textarea className="n-acr-texte" rows={3} maxLength={300} value={maVersion} onChange={(e) => { setMaVersion(e.target.value); setAppris(''); }} aria-label={tr('rac.essai.maVersion')} data-rac-ma-version=""/>
          </div>
          <div className="n-acr-ligne">
            <Bouton variante="teinte" onClick={() => apprendre(false)} indisponible={!maVersion.trim()} attrs={{ 'data-rac-apprendre': '' }}>{tr('rac.essai.garder')}</Bouton>
            <RefaireIa enVol={vol} onRefaire={essayer} attrs={{ 'data-rac-essai-refaire': '' }}/>
            <Bouton variante="texte" onClick={() => apprendre(true)} attrs={{ 'data-rac-refuser': '' }}>{tr('rac.essai.pasCa')}</Bouton>
          </div>
          {appris ? <p className="n-auto-fait" role="status" data-rac-appris={appris}>{tr(appris === 'ok' ? 'rac.essai.appris' : appris === 'refus' ? 'rac.essai.refuse' : 'rac.essai.pasAppris')}</p> : null}
        </>
      ) : null}
    </Groupe>
  );
}
// Les raisons « à toi » en mots (un code inconnu ⇒ « autre »).
const RAISONS = ['lot', 'risque', 'info_absente', 'dispo_pas_prouvee', 'sans_plancher', 'prix_inconnu', 'paliers_epuises', 'dernier_prix_dit', 'photos', 'authenticite', 'vide'];
function raisonCle(r) { const s = String(r || ''); if (/^risque_/.test(s)) return 'risque'; if (/^hors_automatique/.test(s)) return 'autre'; return RAISONS.includes(s) ? s : 'autre'; }

// « CE QUE L'IA A APPRIS » : SES règles (ajouter, confirmer une règle déduite, oublier), ses exemples (oublier), tout effacer.
export function MemoireIA({ load, save, owner, uids = [], lireMesMessages = null }) {
  const [, setRev] = React.useState(0);
  const [regle, setRegle] = React.useState('');
  const M = lireMem(load, owner);
  // (22 déc., décision de Julien) LE TON APPRIS de SES messages déjà envoyés (tous ses comptes Vinted lus par VRM ; ses
  // messages SEULEMENT, l'appelant ne rend qu'eux) — refait au plus une fois par semaine ; effaçable ci-dessous.
  React.useEffect(() => {
    if (!owner || !M || typeof lireMesMessages !== 'function' || typeof save !== 'function' || !uids.length) return undefined;
    if (M.ton && Number(M.ton.at) > Date.now() - 7 * 864e5) return undefined;
    let vif = true;
    Promise.all(uids.slice(0, 8).map((u) => lireMesMessages(u).catch(() => null))).then((ls) => {
      if (!vif) return; const tous = ls.filter(Array.isArray).flat();
      // (29 déc., revue automatisations n° 27) UN compte pas lu ⇒ on ne touche à rien (un ton refait sur une partie des messages
      //    remplacerait le vrai) ; et un ton qui ne se déduit plus (trop peu de messages) n'EFFACE jamais celui qui était appris.
      if (!ls.length || !ls.every(Array.isArray)) return;
      const n = iamTon(lireMem(load, owner), tous, owner, Date.now()); if (n && n.ton) { save(IAM_CLE, n); setRev((x) => x + 1); }
    });
    return () => { vif = false; };
  }, [owner, uids.join(',')]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!owner || !M) return <Groupe titre={tr('rac.mem.titre')} attrs={{ 'data-rac-mem': 'passu' }}><Rangee titre={tr('rac.mem.passu')}/></Groupe>;
  const ecrire = (n) => { if (!n || typeof save !== 'function') return; save(IAM_CLE, n); setRev((x) => x + 1); };
  const deduites = iamDeduire(M, owner, Date.now(), (cle, v) => tr(cle, v));   // (train ext 12) la règle proposée, dans SA langue (tr)
  const ex = M.exemples.slice().reverse().slice(0, 5);
  return (
    <Groupe titre={tr('rac.mem.titre')} attrs={{ 'data-rac-mem': String(M.exemples.length), 'data-rac-mem-regles': String(M.regles.length) }}>
      {M.ton ? <Rangee titre={tr('rac.mem.ton')} sousTitre={iamTonPhrase(M.ton)} lignes={3} attrs={{ 'data-rac-ton': String(M.ton.n) }}
        pied={<div className="n-acr-ligne"><Bouton variante="texte" taille="compact" onClick={() => ecrire(Object.assign({}, M, { ton: null }))} attrs={{ 'data-rac-ton-oublier': '' }}>{tr('rac.mem.oublier')}</Bouton></div>}/> : <Rangee titre={tr('rac.mem.tonNeutre')} lignes={2} attrs={{ 'data-rac-ton': '0' }}/>}
      {!M.exemples.length && !M.regles.length ? <Rangee titre={tr('rac.mem.vide')} lignes={2}/> : null}
      {M.regles.map((r) => (
        <Rangee key={r.id} titre={r.texte} sousTitre={r.confirmee ? tr('rac.mem.regleLui') : tr('rac.mem.regleDeduite')} lignes={2} attrs={{ 'data-rac-regle': r.id, 'data-rac-regle-ok': r.confirmee ? '1' : '0' }}
          pied={<div className="n-acr-ligne">{!r.confirmee ? <Bouton variante="teinte" taille="compact" onClick={() => ecrire(iamConfirmer(M, r.id, owner, Date.now()))}>{tr('rac.mem.oui')}</Bouton> : null}
            <Bouton variante="texte" taille="compact" onClick={() => ecrire(iamOublier(M, r.id, owner, Date.now()))} attrs={{ 'data-rac-oublier': r.id }}>{tr('rac.mem.oublier')}</Bouton></div>}/>
      ))}
      {deduites.map((t) => (
        <Rangee key={t} titre={tr('rac.mem.deduite', { t })} lignes={2} attrs={{ 'data-rac-deduite': t }}
          pied={<div className="n-acr-ligne"><Bouton variante="teinte" taille="compact" onClick={() => ecrire(iamRegle(M, { texte: t, source: 'lui' }, owner, Date.now()))} attrs={{ 'data-rac-deduite-oui': '' }}>{tr('rac.mem.oui')}</Bouton></div>}/>
      ))}
      <div className="n-acr-ligne">
        <input className="n-rac-choix" value={regle} maxLength={160} onChange={(e) => setRegle(e.target.value)} placeholder={tr('rac.mem.regleEx')} aria-label={tr('rac.mem.ajouter')} data-rac-regle-champ=""/>
        <Bouton variante="teinte" indisponible={!regle.trim()} onClick={() => { ecrire(iamRegle(M, { texte: regle, source: 'lui' }, owner, Date.now())); setRegle(''); }} attrs={{ 'data-rac-regle-ajouter': '' }}>{tr('rac.mem.ajouter')}</Bouton>
      </div>
      {ex.map((e) => (
        <Rangee key={e.id} titre={'« ' + e.question + ' »'} sousTitre={(e.sorte === 'refus' ? tr('rac.mem.refus') : '→ « ' + e.final + ' »')} lignes={3} attrs={{ 'data-rac-exemple-mem': e.id, 'data-rac-exemple-sorte': e.sorte }}
          pied={<div className="n-acr-ligne"><Bouton variante="texte" taille="compact" onClick={() => ecrire(iamOublier(M, e.id, owner, Date.now()))}>{tr('rac.mem.oublier')}</Bouton></div>}/>
      ))}
      {M.exemples.length > 5 ? <Rangee titre={tr('rac.mem.autres', { n: M.exemples.length - 5, nb: nombre(M.exemples.length - 5) })}/> : null}
      {M.exemples.length || M.regles.length ? (
        <div className="n-acr-ligne">
          <Bouton variante="destructif" confirmation={tr('rac.mem.effacerOui')} onClick={() => ecrire(iamEffacer(owner))} attrs={{ 'data-rac-effacer': '' }}>{tr('rac.mem.effacer')}</Bouton>
        </div>
      ) : null}
    </Groupe>
  );
}

// (22 déc., Julien) ACHETEURS À ÉVITER : allumé par défaut (il ne fait qu'empêcher une offre AUTOMATIQUE) — un litige passé
// chez lui, ou une note sous SON seuil (au moins 3 avis). La liste vient du journal des réponses (en base) ; « Ne plus éviter »
// pose l'acheteur dans `pardon` (son id exact), « Éviter de nouveau » l'enlève. Il peut toujours répondre ou offrir lui-même.
const SEUILS_EVITER = [3.5, 4.0, 4.5];
function AcheteursAEviter({ uid, R, ecrire, lire }) {
  const [liste, setListe] = React.useState(undefined);
  React.useEffect(() => { let vif = true; setListe(undefined); if (typeof lire !== 'function') { setListe(null); return undefined; } lire(uid).then((l) => { if (vif) setListe(l); }, () => { if (vif) setListe(null); }); return () => { vif = false; }; }, [uid]);   // eslint-disable-line react-hooks/exhaustive-deps
  const E = R.eviter;
  const poser = (opp, oui) => { const pardon = { ...E.pardon }; if (oui) pardon[opp] = Date.now(); else delete pardon[opp]; ecrire({ eviter: { ...E, pardon } }); };
  const raisonDe = (x) => (x.raison === 'eviter_litige' ? tr('rac.eviter.litige') : tr('rac.eviter.note', { n: x.note != null && Number.isFinite(Number(x.note)) ? nombre(Number(x.note), { maximumFractionDigits: 1 }) : '—' }));
  return (
    <Groupe titre={tr('rac.eviter.titre')} attrs={{ 'data-rac-bloc': 'eviter', 'data-rac-eviter': E.actif ? '1' : '0', 'data-rac-eviter-n': liste == null ? '' : String(liste.length) }}>
      <Rangee titre={tr('rac.eviter.actif')} sousTitre={tr('rac.eviter.pq')} lignes={2}
        interrupteur={{ actif: E.actif, onChange: (v) => ecrire({ eviter: { ...E, actif: !!v } }), libelle: tr('rac.eviter.actif'), attrs: { 'data-rac-eviter-actif': E.actif ? '1' : '0' } }}/>
      {E.actif ? <div className="n-acr-ligne"><Segmente libelle={tr('rac.eviter.seuil')} valeur={String(E.seuil)} onChange={(v) => ecrire({ eviter: { ...E, seuil: Number(v) } })} options={SEUILS_EVITER.map((n) => ({ cle: String(n), libelle: nombre(n, { maximumFractionDigits: 1 }) + ' ★', attrs: { 'data-rac-eviter-seuil': String(n) } }))}/></div> : null}
      {liste === undefined ? <Rangee titre={tr('rac.prop.lecture')} lignes={1}/> : liste === null ? <Rangee titre="—" sousTitre={tr('rac.eviter.paslu')} lignes={2}/> : !liste.length ? <Rangee titre={tr('rac.eviter.aucun')} lignes={1} attrs={{ 'data-rac-eviter-vide': '' }}/> : liste.map((x) => {
        const pardonne = !!E.pardon[x.opp];
        return (
          <Rangee key={x.opp} titre={x.login || x.opp} sousTitre={pardonne ? tr('rac.eviter.pardonne') : raisonDe(x)} lignes={2} attrs={{ 'data-rac-eviter-acheteur': x.opp, 'data-rac-eviter-pardon': pardonne ? '1' : '0' }}
            pied={<div className="n-acr-ligne"><Bouton variante="texte" taille="compact" onClick={() => poser(x.opp, !pardonne)} attrs={{ 'data-rac-eviter-bouton': x.opp }}>{tr(pardonne ? 'rac.eviter.encore' : 'rac.eviter.plus')}</Bouton></div>}/>
        );
      })}
    </Groupe>
  );
}

export default function ReglagesReponses({ load, save, uids = [], nomDe = (u) => u, owner = '', ia = null, entetes = null, lireAEviter = null, lireMesMessages = null }) {
  const [uid, setUid] = React.useState(uids[0] || '');
  const [, setRev] = React.useState(0);
  const [refus, setRefus] = React.useState('');
  let bleam = null; try { bleam = load('vinted_bleam', null); } catch (_) { bleam = undefined; }
  const R = raReglage(bleamDe(bleam, uid).repondreAcheteurs);
  const ecrire = (maj, confirme = false) => {
    // (29 déc., revue automatisations n° 25) chaque refus dit SA raison et le geste : pas lu ⇒ « réessaie », bornes ⇒ « une valeur proposée ».
    if (bleam === undefined || typeof save !== 'function') { setRefus(tr('ac.refus.lecture')); return false; }
    const r = reglageAutoNormalise('vinted_bleam', { uid, section: 'repondreAcheteurs', valeur: { ...R, ...maj } }, bleam, confirme === true, Date.now());
    if (!r.ok) { setRefus(tr('ac.refus.' + (['confirmation', 'forme', 'bornes', 'lecture'].includes(r.code) ? r.code : 'autre'))); return false; }
    save('vinted_bleam', r.valeur); setRefus(''); setRev((n) => n + 1); return true;
  };
  const faits = raFaits(EX);
  const exemples = [
    { type: 'dispo', question: tr('rac.ex.q.dispo') },
    { type: 'taille', question: tr('rac.ex.q.taille') },
    { type: 'nego', question: tr('rac.ex.q.nego'), action: { geste: 'contre', prixC: 5400 } },
  ].map((e) => ({ type: e.type, texte: raModele({ type: e.type, action: e.action, plan: e.action ? { action: e.action } : null, profil: R.profil, langue: langueCourante() === 'fr' ? 'fr' : langueCourante(), faits, pseudo: tr('acr.ex.pseudo'), question: e.question, hasard: () => 0.37 }) }));
  const marches = raMarches({ prixC: 6000, plancherC: 4500, style: R.style, tours: R.tours, signaux: {} });
  return (
    <div className="n-acr n-rac" data-rac="" data-rac-compte={uid} data-rac-essai={R.essai ? '1' : '0'} data-rac-profil={R.profil} data-rac-style={R.style} data-rac-tours={String(R.tours)}>
      {uids.length > 1 ? (
        <Groupe titre={tr('acr.compte')} nu attrs={{ 'data-rac-bloc': 'compte' }}>
          <Segmente libelle={tr('acr.compte')} valeur={uid} onChange={(u) => setUid(u)} options={uids.map((u) => ({ cle: u, libelle: nomDe(u), attrs: { 'data-rac-uid': u } }))}/>
        </Groupe>
      ) : null}
      <Groupe attrs={{ 'data-ia-clair': '' }}><div className="n-auto-ia"><IaClair lieu="reponses" actif={R.actif === true} essai={R.actif === true && R.essai === true}/></div></Groupe>
      {/* (22 déc., décision de Julien : « elle doit tout faire toute seule ») Allumé = il agit ; « Essayer sans envoyer » est facultatif. */}
      <Groupe attrs={{ 'data-rac-bloc': 'mode' }}>
        <Rangee titre={tr('rac.essaiSeul')} sousTitre={R.essai ? tr('rac.mode.essaiTexte') : tr('rac.mode.reelTexte')} lignes={2}
          interrupteur={{ actif: R.essai === true, onChange: (v) => ecrire({ essai: !!v }), libelle: tr('rac.essaiSeul'), attrs: { 'data-rac-essai-seul': R.essai ? '1' : '0' } }} attrs={{ 'data-rac-mode-texte': '' }}/>
        {/* (22 déc., Julien) Par défaut, elle écrit dans TA langue VRM ; allumé : dans celle de l'acheteur, si elle est sûre. */}
        <Rangee titre={tr('rac.langueAcheteur')} sousTitre={tr('rac.langueAcheteur.pq')} lignes={2}
          interrupteur={{ actif: R.langueAcheteur === true, onChange: (v) => ecrire({ langueAcheteur: !!v }), libelle: tr('rac.langueAcheteur'), attrs: { 'data-rac-langue-acheteur': R.langueAcheteur ? '1' : '0' } }}/>
      </Groupe>
      <Groupe titre={tr('rac.profil')} nu attrs={{ 'data-rac-bloc': 'profil' }}>
        <Segmente forme="pilules" libelle={tr('rac.profil')} valeur={R.profil} onChange={(v) => ecrire({ profil: v })} options={RAC_PROFILS.map((p) => ({ cle: p, libelle: tr('rac.profil.' + p), attrs: { 'data-rac-profil-choix': p } }))}/>
      </Groupe>
      <Groupe titre={tr('rac.exemples')} attrs={{ 'data-rac-bloc': 'exemples' }}>
        {exemples.map(({ type, texte: t }, i) => <Rangee key={type} titre={t ? '« ' + t + ' »' : '—'} lignes={3} attrs={{ 'data-rac-exemple': String(i) }}/>)}
      </Groupe>
      <Groupe titre={tr('rac.nego')} nu attrs={{ 'data-rac-bloc': 'nego' }}>
        <Segmente libelle={tr('rac.style')} valeur={R.style} onChange={(v) => ecrire({ style: v })} options={RAC_STYLES.map((s) => ({ cle: s, libelle: tr('rac.style.' + s), attrs: { 'data-rac-style-choix': s } }))}/>
      </Groupe>
      <Groupe titre={tr('rac.tours')} nu attrs={{ 'data-rac-bloc': 'tours' }}>
        <Segmente libelle={tr('rac.tours')} valeur={String(R.tours)} onChange={(v) => ecrire({ tours: Number(v) })} options={TOURS.map((n) => ({ cle: String(n), libelle: String(n), attrs: { 'data-rac-tours-choix': String(n) } }))}/>
      </Groupe>
      <Groupe attrs={{ 'data-rac-bloc': 'marches' }}>
        <Rangee titre={tr('rac.marches')} sousTitre={[6000, ...marches, 4500].map((c) => raEuros(c)).join(' → ')} lignes={2} attrs={{ 'data-rac-marches': [6000, ...marches, 4500].join(',') }}/>
      </Groupe>
      <AcheteursAEviter uid={uid} R={R} ecrire={ecrire} lire={lireAEviter}/>
      {refus ? <p className="n-auto-fait" role="status" data-rac-refus="">{refus}</p> : null}
      {iaHorsOffreIci() ? <div className="n-rac-ia" data-rac-ia="hors-offre"><BoutonIaHorsOffre ecran="reponses">{tr('iaHo.reponses')}</BoutonIaHorsOffre></div> : null}
      <EssaiReponse load={load} save={save} owner={owner} R={R} ia={ia} entetes={entetes} onAppris={() => setRev((n) => n + 1)}/>
      <MemoireIA load={load} save={save} owner={owner} uids={uids} lireMesMessages={lireMesMessages}/>
      <Pourquoi attrs={{ 'data-rac-pourquoi': '' }}>
        <DiagnosticIA api={ia}/>
        <p>{tr('rac.pq.ia')}</p>
        <p>{tr('rac.pq.nego')}</p>
        <p>{tr('rac.pq.journal')}</p>
        <p>{tr('rac.pq.memoire')}</p>
      </Pourquoi>
    </div>
  );
}
