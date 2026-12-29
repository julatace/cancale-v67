// ── src/messages/ReponseProposee.jsx — « RÉPONSE PROPOSÉE » DANS UNE CONVERSATION (22 déc., ia-reponses-22dec) ─────────────
// Julien (22 déc.) : « il faut vraiment que ça soit adaptable en fonction de l'article et de la personne en face ». Au-dessus du
// champ de réponse d'une conversation Vinted dont le dernier message est de l'acheteur : la réponse que VRM propose (l'IA de
// Chrome si elle est prête, sinon le modèle par règles ; jamais un montant inventé, filtrée — src/reponseAcheteurApp.js).
//   · « Utiliser » la pose dans le champ (modifiable) ; l'ENVOI reste le chemin existant (ComposerReponse : porte `peutAgir`,
//     l'extension, ses plafonds, la pause au hasard, l'arrêt au captcha) ;
//   · ce qu'il envoie après « Utiliser » est APPRIS (src/iaMemoire.js : gardée telle quelle, ou corrigée) ; « Pas comme ça » aussi ;
//   · une question sans fait connu : « je vérifie » proposé, et le sujet nommé (« pas dans l'annonce : les dimensions ») ;
//   · « IA de Chrome » ne se dit que sous « Pourquoi ? ».
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { Bouton, Pourquoi } from '../natif/index.js';
import { proposerReponse, iaEnLigneDe, langueDetecteeDe } from '../reponseAcheteurApp.js';
import { envoyerGeste, agirMaintenant, useFaitsAgir, suivreCommande } from '../agir/porte.js';
import { lancerOffrePuisMessage, suivreOffrePuisMessage, etatOffrePuisMessage, reessayerMessage, reprendreOffre, verifieOffre, BLOQUE_OK_MS } from './offrePuisMessage.js';
import { raisonPorte } from '../favorisPilote/pilote.js';
import { raEuros, raReglage } from '../reponseAcheteur.js';
import { IAM_CLE, iamNormalise, iamApprendre } from '../iaMemoire.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { remplirReponse } from '../agir/Agir.jsx';
import { cleProposition } from './propositionCle.js';
import '../automatisations/automatismes.css';   // .n-rac-prop (l'encadré calme)

export default function ReponseProposee({ conv, uid = '', messages = [], article = {}, pseudo = '', enLigne = false, vendue = false, plancherC = null, dejaC = [], tx = '', item = '', lot = false, load, save = null, owner = '', ia = null, entetes = null, role = '', decrit = '', lien = '' }) {
  const der = messages.length ? messages[messages.length - 1] : null;
  const cleFil = cleProposition({ conv, messages, article, enLigne, vendue, plancherC, dejaC, tx, lot, role });
  const [res, setRes] = React.useState(undefined);
  const [cache, setCache] = React.useState(false);
  const [offreEtape, setOffreEtape] = React.useState('');
  const [offreRaison, setOffreRaison] = React.useState('');
  const cleCourse = `vinted:${uid}:${conv}`;
  // (23 déc., audit-agir-boutons) « Envoyer avec l'offre » est ÉTEINT d'avance si la porte (`peutAgir`) dit non pour CE compte.
  useFaitsAgir();
  const vOffre = agirMaintenant('vinted', uid, 'offrir');   // '' · 'confirmer' · les états de ./offrePuisMessage.js
  // (29 déc., revue messages n° 17) « Utiliser » pose le texte dans le champ : la porte « répondre » fermée (champ éteint) ⇒ pas de
  //    bouton qui ne ferait rien ; la raison est dite une fois, par le champ (`decrit`).
  const vRep = agirMaintenant('vinted', uid, 'repondre', 'file');
  const utilise = React.useRef(null);
  const entreesRef = React.useRef(null);
  const [iaEnLigneDispo, setIaEnLigneDispo] = React.useState(false);
  const [redaction, setRedaction] = React.useState(false);
  // SON toucher « Rédiger avec l'IA » : la même proposition, écrite par l'IA en ligne de l'abonné (mêmes contrôles, même montant).
  const redigerEnLigne = async () => {
    const e = entreesRef.current; if (!e || !entetes || redaction) return;
    setRedaction(true);
    let r = null; try { const x = await iaEnLigneDe(entetes); r = x && x.actif ? await proposerReponse(Object.assign({}, e.args, { iaEnLigne: x })) : null; } catch (_) { r = null; }
    if (entreesRef.current === e && r) setRes(r);
    setRedaction(false);
  };
  const suivreCourse = () => suivreOffrePuisMessage(cleCourse, (e, r) => { setOffreEtape(e); setOffreRaison(r || ''); });
  React.useEffect(() => {
    let vif = true; setRes(undefined); setCache(false); setOffreEtape(''); utilise.current = null;
    if (!der || der.deMoi !== false || role === 'pas_su') { setRes(null); return undefined; }
    let bleam = null; try { bleam = load('vinted_bleam', null); } catch (_) {}
    let mem = null; try { mem = owner ? iamNormalise(load(IAM_CLE, null), owner, Date.now()) : null; } catch (_) {}
    const R = raReglage(Object.assign({}, bleamDe(bleam, uid).repondreAcheteurs || {}, { actif: true }));
    // (revue du 22 déc.) le moteur : Chrome prêt, sinon les règles (src/reponseAcheteurApp.js). (29 déc., revue messages n° 41)
    //    OUVRIR une conversation n'envoie RIEN à l'IA en ligne (ni le fil de l'acheteur, ni un crédit) : elle ne part que sur SON
    //    toucher « Rédiger avec l'IA » (`redigerEnLigne`). Le simple état (a-t-il l'IA en ligne ?) est lu une fois par écran.
    entreesRef.current = { cleFil, args: { mode: 'manuel', conv, messages, article, pseudo, enLigne, vendue, plancherC, dejaC, lot, reglage: R, langueUi: langueCourante(), memoire: mem, owner, ia } };
    setIaEnLigneDispo(false); setRedaction(false);
    (async () => proposerReponse(Object.assign({}, entreesRef.current.args, { langueDetectee: R.langueAcheteur ? await langueDetecteeDe(der.texte) : null, iaEnLigne: null })))()
      .then((r) => { if (vif) setRes(r); }, () => { if (vif) setRes(null); });
    if (entetes) iaEnLigneDe(entetes).then((x) => { if (vif) setIaEnLigneDispo(!!(x && x.actif)); }, () => {});
    return () => { vif = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleFil]);
  // Revenir sur la conversation pendant que l'offre attend : son état réel, et la suite (le suivi vit hors de l'écran).
  // (29 déc., revue messages n° 27) une course « ok » récente est RESTAURÉE aussi (bouton remplacé par son état) : revenir sur la
  //    conversation avant que le fil relu montre le message ne rallume jamais « Envoyer avec l'offre ».
  React.useEffect(() => { const c = etatOffrePuisMessage(cleCourse); if (!c) return undefined; if (c.etat === 'ok' && !(Date.now() - (Number(c.at) || 0) < BLOQUE_OK_MS)) return undefined; setOffreEtape(c.etat); setOffreRaison(c.raison); return suivreCourse(); }, [cleFil, cleCourse]);   // eslint-disable-line react-hooks/exhaustive-deps
  // APPRENDRE de ce qui part après « Utiliser » : l'envoi RELU fait (l'évènement du champ de réponse), pas un brouillon ni un dépôt.
  React.useEffect(() => {
    const f = (e) => {
      const d = e && e.detail; const u = utilise.current;
      if (!d || d.site !== 'vinted' || String(d.conv) !== String(conv) || !u || typeof save !== 'function' || !owner) return;
      let m = null; try { m = load(IAM_CLE, null); } catch (_) { return; }
      const n = iamApprendre(m, { question: u.question, type: u.type, langue: u.langue, propose: u.texte, final: String(d.texte || '') }, owner, Date.now());
      if (n) save(IAM_CLE, n);
      utilise.current = null;
    };
    // (29 déc., revue messages n° 31) relue « faite » sur Vinted (src/agir/Agir.jsx), jamais au simple dépôt.
    window.addEventListener('vrm:agir-reponse-faite', f);
    return () => window.removeEventListener('vrm:agir-reponse-faite', f);
  }, [conv, owner, save, load]);
  // (29 déc., revue messages n° 0) <ra-role-regle> : pas su si la conversation est SA vente ⇒ aucune réponse, et c'est DIT.
  if (role === 'pas_su' && der && der.deMoi === false) return (
    <div className="n-rac-prop" data-rac-prop="role" role="status"><span className="n-rac-prop-titre">{tr('rac.prop.titre')}</span><span className="n-rac-prop-sous">{tr('rac.prop.rolePasSu')}</span></div>);
  if (res === null || cache || !der || der.deMoi !== false) return null;
  // (29 déc., revue messages) rien tant que la proposition se calcule : l'encart n'apparaît plus pour disparaître ou changer de taille
  //    (la conversation et le champ ne sautent plus) ; il s'insère une fois, quand il y a quelque chose à proposer.
  if (res === undefined) return null;
  const a = res.plan && res.plan.action;
  // (29 déc., revue messages) le montant est dit UNE fois : dans le bouton de l'offre quand il y en a un, sinon ici.
  const sousTitre = [a && a.prixC && !tx ? tr(a.geste === 'dernier' ? 'rac.essai.dernier' : a.geste === 'offre' ? 'rac.essai.accepte' : 'rac.essai.palier', { m: raEuros(a.prixC) }) : '',
    res.manque ? tr('rac.prop.manque', { s: tr('rac.sujet.' + res.manque) }) : ''].filter(Boolean).join(' · ');
  const refuser = () => {
    if (owner && typeof save === 'function' && res.texte && res.plan) {
      let m = null; try { m = load(IAM_CLE, null); } catch (_) {}
      const n = iamApprendre(m, { question: res.plan.question, type: res.plan.type, langue: res.plan.langue, propose: res.texte, refus: true }, owner, Date.now());
      if (n) save(IAM_CLE, n);
    }
    setCache(true);
  };
  // (29 déc., revue messages n° 15) un ÉTAT n'est jamais un bouton : en file, partie, à vérifier, pas partie ⇒ une ligne d'état ;
  //    un bouton seulement pour un vrai geste (Envoyer, Confirmer, Réessayer, Revérifier, J'ai vérifié).
  const ETATS = { depot: 'rac.prop.offreFile', offre: 'rac.prop.offreFile', message: 'rac.prop.offreFile', ok: 'rac.prop.offreOk', sansMessage: 'rac.prop.etatSansMsg', attente: 'rac.prop.etatAttente', aVerifier: 'rac.prop.etatAVerifier', refus: 'rac.prop.offreRefus' };
  const etatLigne = ETATS[offreEtape] ? tr(ETATS[offreEtape], { m: a && a.prixC ? raEuros(a.prixC) : '' }) : '';
  // La cause d'un refus, quand elle est connue (« périmée », « annulée » : la cause et le geste ; une raison de la porte : sa phrase).
  const causeRefus = offreEtape !== 'refus' || !offreRaison || offreRaison === 'verifie' ? ''
    : /\s/.test(offreRaison) ? offreRaison : offreRaison === 'perimee' ? tr('rac.prop.refusPerimee') : offreRaison === 'annulee' ? tr('rac.prop.refusAnnulee')
      : ['base', 'forme', 'deja', 'envoi-absent', 'arguments'].includes(offreRaison) ? tr('fc.e.refus') : tr('fp.raison.' + raisonPorte({ ok: false, raison: offreRaison }));
  const gesteOffre = !(a && a.prixC && tx) ? null
    : ['depot', 'offre', 'message', 'ok'].includes(offreEtape) ? null
      : offreEtape === 'aVerifier' ? { cle: 'rac.prop.jaiVerifie', faire: async () => { verifieOffre(cleCourse); } }
        : offreEtape === 'sansMessage' ? { cle: 'rac.prop.reessayer', faire: async () => { suivreCourse(); await reessayerMessage(cleCourse); } }
          : offreEtape === 'attente' ? { cle: 'rac.prop.reverifier', faire: async () => { suivreCourse(); await reprendreOffre(cleCourse); } }   // la même offre relue, jamais une 2de
            : { cle: offreEtape === 'confirmer' ? 'rac.prop.offreConfirmer' : 'rac.prop.offre', faire: async () => {
              if (offreEtape !== 'confirmer') { setOffreEtape('confirmer'); return; }
              setOffreEtape('depot'); setOffreRaison('');
              const p = lancerOffrePuisMessage(cleCourse, { envoyer: (x) => envoyerGeste(x), suivre: suivreCommande,
                offre: { site: 'vinted', compte: uid, geste: 'offrir', distGeste: 'contreOffre', args: { tx: String(tx), conv: String(conv), prix: a.prixC / 100, proactif: true, ...(/^\d{4,15}$/.test(String(item)) ? { itemId: String(item) } : {}) } },
                message: { site: 'vinted', compte: uid, geste: 'repondre', distGeste: 'repondre', args: { conv: String(conv), texte: res.texte } } });
              suivreCourse(); await p;
            } };
  const lienVinted = lien || (conv ? `https://www.vinted.fr/inbox/${String(conv)}` : '');
  return (
    <div className="n-rac-prop" data-rac-prop={res.texte ? 'texte' : 'a-toi'} data-rac-prop-source={res.source || ''} data-rac-prop-offre={a && a.prixC ? String(a.prixC) : ''} data-rac-prop-manque={res.manque || ''}>
      <span className="n-rac-prop-titre">{tr('rac.prop.titre')}</span>
      {/* (29 déc., revue messages n° 3) un texte qui part AVEC une offre se lit EN ENTIER (aucune coupe à 2 lignes) : c'est lui qui part. */}
      <span className="n-rac-prop-texte" data-rac-prop-entier={a && a.prixC ? '' : undefined}>{res.texte ? res.texte : tr('rac.essai.aToi')}</span>
      {sousTitre ? <span className="n-rac-prop-sous">{sousTitre}</span> : null}
      {res.texte ? (
        <span className="n-rac-prop-gestes">
          {/* Un texte qui annonce une offre ne part JAMAIS seul (il la promettrait sans l'envoyer) : seulement avec elle, ci-dessous. */}
          {a && a.prixC || !vRep.ok ? null : <Bouton variante="teinte" taille="compact" onClick={() => { utilise.current = { texte: res.texte, question: res.plan.question, type: res.plan.type, langue: res.plan.langue }; remplirReponse('vinted', String(conv), res.texte); }} attrs={{ 'data-rac-prop-utiliser': '' }}>{tr('rac.prop.utiliser')}</Bouton>}
          {/* (revue du 22 déc.) « Envoyer avec l'offre de X € » : l'OFFRE au montant de la RÈGLE, puis le message — par la porte
              `peutAgir` ; deux touchers ; le message ne part que si l'offre est partie. (29 déc., n° 18) porte fermée : le bouton
              éteint renvoie à la raison dite UNE fois par l'écran (`decrit`), jamais une ligne de plus. */}
          {gesteOffre ? <Bouton variante="teinte" taille="compact" disabled={!vOffre.ok} onClick={async () => { if (!vOffre.ok) return; await gesteOffre.faire(); }}
            attrs={{ 'data-rac-prop-offre-envoyer': offreEtape || 'pret', ...(!vOffre.ok && decrit ? { 'aria-describedby': decrit } : {}) }}>{tr(gesteOffre.cle, { m: raEuros(a.prixC) })}</Bouton> : null}
          {a && a.prixC && !tx && lienVinted ? <a className="sb-lien" href={lienVinted} target="_blank" rel="noreferrer" data-rac-prop-ouvrir="">{tr('rac.prop.ouvrirVinted')}</a> : null}
          {iaEnLigneDispo && res.source !== 'ia' ? <Bouton variante="texte" taille="compact" disabled={redaction} onClick={redigerEnLigne} attrs={{ 'data-rac-prop-ia-en-ligne': redaction ? 'en-cours' : '' }}>{tr(redaction ? 'rac.prop.lecture' : 'rac.prop.iaEnLigne')}</Bouton> : null}
          <Bouton variante="texte" taille="compact" onClick={refuser} attrs={{ 'data-rac-prop-non': '' }}>{tr('rac.essai.pasCa')}</Bouton>
        </span>
      ) : null}
      {etatLigne && a && a.prixC && tx ? <span className="n-rac-prop-sous n-rac-prop-etat" role={offreEtape === 'aVerifier' || offreEtape === 'refus' ? 'alert' : 'status'} data-rac-prop-etat={offreEtape}>{etatLigne}{causeRefus ? ' · ' + causeRefus : ''}{offreEtape === 'aVerifier' && lienVinted ? <> · <a className="sb-lien" href={lienVinted} target="_blank" rel="noreferrer">{tr('rac.prop.ouvrirVinted')}</a></> : null}</span> : null}
      {a && a.prixC && !tx ? <span className="n-rac-prop-sous n-rac-prop-etat" role="status" data-rac-prop-sans-tx="">{tr('rac.prop.offreSansTx')}</span> : null}
      <Pourquoi attrs={{ 'data-rac-prop-pourquoi': '' }}>
        <p>{res.source === 'ia' ? tr('rac.src.ia') : res.source === 'modele' ? tr('rac.src.modele') : tr('rac.prop.rien')}</p>
        <p>{tr('rac.prop.pq')}</p>
        {iaEnLigneDispo ? <p>{tr('rac.prop.pqEnLigne')}</p> : null}
      </Pourquoi>
    </div>
  );
}
