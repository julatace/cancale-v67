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
import { envoyerGeste, agirMaintenant, useFaitsAgir } from '../agir/porte.js';
import { raEuros, raReglage } from '../reponseAcheteur.js';
import { IAM_CLE, iamNormalise, iamApprendre } from '../iaMemoire.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { remplirReponse, PasConnectee } from '../agir/Agir.jsx';
import '../automatisations/automatismes.css';   // .n-rac-prop (l'encadré calme)

export default function ReponseProposee({ conv, uid = '', messages = [], article = {}, pseudo = '', enLigne = false, plancherC = null, dejaC = [], tx = '', item = '', lot = false, load, save = null, owner = '', ia = null, entetes = null }) {
  const der = messages.length ? messages[messages.length - 1] : null;
  const cleFil = String(conv) + '|' + (der ? String(der.texte).slice(0, 80) + (der.deMoi ? '1' : '0') : '');
  const [res, setRes] = React.useState(undefined);
  const [cache, setCache] = React.useState(false);
  const [offreEtape, setOffreEtape] = React.useState('');
  // (23 déc., audit-agir-boutons) « Envoyer avec l'offre » est ÉTEINT d'avance si la porte (`peutAgir`) dit non pour CE compte.
  useFaitsAgir();
  const vOffre = agirMaintenant('vinted', uid, 'offrir');   // '' · 'confirmer' · 'envoi' · 'ok' · 'refus'
  const utilise = React.useRef(null);
  React.useEffect(() => {
    let vif = true; setRes(undefined); setCache(false); setOffreEtape(''); utilise.current = null;
    if (!der || der.deMoi !== false) { setRes(null); return undefined; }
    let bleam = null; try { bleam = load('vinted_bleam', null); } catch (_) {}
    let mem = null; try { mem = owner ? iamNormalise(load(IAM_CLE, null), owner, Date.now()) : null; } catch (_) {}
    const R = raReglage(Object.assign({}, bleamDe(bleam, uid).repondreAcheteurs || {}, { actif: true }));
    // (revue du 22 déc.) le moteur : Chrome prêt, sinon l'IA en ligne de l'abonné, sinon les règles (src/reponseAcheteurApp.js).
    (entetes ? iaEnLigneDe(entetes) : Promise.resolve(null))
      .then(async (iaEnLigne) => proposerReponse({ mode: 'manuel', conv, messages, article, pseudo, enLigne, plancherC, dejaC, lot, reglage: R, langueUi: langueCourante(), langueDetectee: R.langueAcheteur ? await langueDetecteeDe(der.texte) : null, memoire: mem, owner, ia, iaEnLigne }))
      .then((r) => { if (vif) setRes(r); }, () => { if (vif) setRes(null); });
    return () => { vif = false; };
  }, [cleFil]);   // eslint-disable-line react-hooks/exhaustive-deps
  // APPRENDRE de ce qui part après « Utiliser » : l'envoi réel (l'évènement du champ de réponse), pas un brouillon.
  React.useEffect(() => {
    const f = (e) => {
      const d = e && e.detail; const u = utilise.current;
      if (!d || d.site !== 'vinted' || String(d.conv) !== String(conv) || !u || typeof save !== 'function' || !owner) return;
      let m = null; try { m = load(IAM_CLE, null); } catch (_) { return; }
      const n = iamApprendre(m, { question: u.question, type: u.type, langue: u.langue, propose: u.texte, final: String(d.texte || '') }, owner, Date.now());
      if (n) save(IAM_CLE, n);
      utilise.current = null;
    };
    window.addEventListener('vrm:agir-envoye', f);
    return () => window.removeEventListener('vrm:agir-envoye', f);
  }, [conv, owner, save, load]);
  if (res === null || cache || !der || der.deMoi !== false) return null;
  if (res === undefined) return <div className="n-rac-prop" data-rac-prop="lecture" role="status"><span className="n-rac-prop-titre">{tr('rac.prop.titre')}</span><span className="n-rac-prop-texte">{tr('rac.prop.lecture')}</span></div>;
  const a = res.plan && res.plan.action;
  const sousTitre = [a && a.prixC ? tr(a.geste === 'dernier' ? 'rac.essai.dernier' : a.geste === 'offre' ? 'rac.essai.accepte' : 'rac.essai.palier', { m: raEuros(a.prixC) }) : '',
    res.manque ? tr('rac.prop.manque', { s: tr('rac.sujet.' + res.manque) }) : ''].filter(Boolean).join(' · ');
  const refuser = () => {
    if (owner && typeof save === 'function' && res.texte && res.plan) {
      let m = null; try { m = load(IAM_CLE, null); } catch (_) {}
      const n = iamApprendre(m, { question: res.plan.question, type: res.plan.type, langue: res.plan.langue, propose: res.texte, refus: true }, owner, Date.now());
      if (n) save(IAM_CLE, n);
    }
    setCache(true);
  };
  return (
    <div className="n-rac-prop" data-rac-prop={res.texte ? 'texte' : 'a-toi'} data-rac-prop-source={res.source || ''} data-rac-prop-offre={a && a.prixC ? String(a.prixC) : ''} data-rac-prop-manque={res.manque || ''}>
      <span className="n-rac-prop-titre">{tr('rac.prop.titre')}</span>
      <span className="n-rac-prop-texte">{res.texte ? res.texte : tr('rac.essai.aToi')}</span>
      {sousTitre ? <span className="n-rac-prop-sous">{sousTitre}</span> : null}
      {res.texte ? (
        <span className="n-rac-prop-gestes">
          {/* Un texte qui annonce une offre ne part JAMAIS seul (il la promettrait sans l'envoyer) : seulement avec elle, ci-dessous. */}
          {a && a.prixC ? null : <Bouton variante="teinte" taille="compact" onClick={() => { utilise.current = { texte: res.texte, question: res.plan.question, type: res.plan.type, langue: res.plan.langue }; remplirReponse('vinted', String(conv), res.texte); }} attrs={{ 'data-rac-prop-utiliser': '' }}>{tr('rac.prop.utiliser')}</Bouton>}
          {a && a.prixC && tx ? (
            // (revue du 22 déc.) « Envoyer avec l'offre de X € » : l'OFFRE au montant de la RÈGLE, puis le message — par la porte
            // `peutAgir` (envoyerGeste : extension connectée à CE compte, garde du prix, plafonds) ; deux touchers ; le message ne
            // part que si l'offre est acceptée par la porte.
            <><Bouton variante="teinte" taille="compact" disabled={!vOffre.ok || offreEtape === 'envoi' || offreEtape === 'ok'} attrs={{ 'data-rac-prop-offre-envoyer': offreEtape || 'pret' }}
              onClick={async () => {
                if (!vOffre.ok) return;
                if (offreEtape !== 'confirmer') { setOffreEtape('confirmer'); return; }
                setOffreEtape('envoi');
                const r1 = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'offrir', distGeste: 'contreOffre', args: { tx: String(tx), conv: String(conv), prix: a.prixC / 100, proactif: true, ...(/^\d{4,15}$/.test(String(item)) ? { itemId: String(item) } : {}) } });
                if (!r1 || !r1.ok) { setOffreEtape('refus'); return; }
                const r2 = await envoyerGeste({ site: 'vinted', compte: uid, geste: 'repondre', distGeste: 'repondre', args: { conv: String(conv), texte: res.texte } });
                setOffreEtape(r2 && r2.ok ? 'ok' : 'refus');
              }}>{tr(offreEtape === 'confirmer' ? 'rac.prop.offreConfirmer' : offreEtape === 'ok' ? 'rac.prop.offreOk' : offreEtape === 'refus' ? 'rac.prop.offreRefus' : 'rac.prop.offre', { m: raEuros(a.prixC) })}</Bouton>{vOffre.ok ? null : <PasConnectee verdict={vOffre}/>}</>
          ) : null}
          <Bouton variante="texte" taille="compact" onClick={refuser} attrs={{ 'data-rac-prop-non': '' }}>{tr('rac.essai.pasCa')}</Bouton>
        </span>
      ) : null}
      <Pourquoi attrs={{ 'data-rac-prop-pourquoi': '' }}>
        <p>{res.source === 'ia' ? tr('rac.src.ia') : res.source === 'modele' ? tr('rac.src.modele') : tr('rac.prop.rien')}</p>
        <p>{tr('rac.prop.pq')}</p>
      </Pourquoi>
    </div>
  );
}
