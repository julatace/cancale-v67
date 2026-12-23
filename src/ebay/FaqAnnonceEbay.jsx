// ── src/ebay/FaqAnnonceEbay.jsx — « QUESTIONS FRÉQUENTES » DANS UNE ANNONCE eBAY (23 déc. 2026, lot idees-dix) ──────────
// eBay → Annonces → fiche d'une annonce → « Questions fréquentes ». Les questions que SES acheteurs lui ont posées
// (relues chez eBay : `faqapercu`) ⇒ les sujets demandés, chacun avec la réponse que l'ANNONCE donne déjà (état,
// caractéristiques, offres, délai d'envoi) ; il coche, voit le bloc, et SON toucher « Ajouter » (confirmé) le pose dans la
// description (`faqajouter` : relue, refaite au serveur, relue après). Un sujet sans réponse sûre est DIT, jamais inventé.
// Règle pure : src/ebay/faqAnnonce.js. Tout texte d'interface par tr() (ebayFaq.*).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Pourquoi } from '../natif/index.js';

export function FaqAnnonceEbay({ it, Bouton, appel, confirm, corpsCompte = {}, nomCompte = '', onFait = null }) {
  const itemId = String((it && it.itemId) || '');
  const [lu, setLu] = React.useState(undefined);       // undefined en cours · null pas su · réponse
  const [choisis, setChoisis] = React.useState([]);
  const [envoi, setEnvoi] = React.useState(false);
  const [msg, setMsg] = React.useState(null);           // { ok, texte }
  const lire = React.useCallback(async () => {
    setLu(undefined); setMsg(null);
    const { j } = await appel({ action: 'faqapercu', itemId, ...corpsCompte });
    if (!j || !j.ok) { setLu(null); setMsg({ ok: false, texte: (j && j.error) || tr('ebayFaq.panne') }); return; }
    setLu(j); setChoisis((j.lignes || []).map((l) => l.sujet));
  }, [appel, itemId, corpsCompte]);
  React.useEffect(() => { lire(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [itemId]);

  const ajouter = async () => {
    if (!lu || !choisis.length || envoi) return;
    const ok = await confirm({ title: tr('ebayFaq.conf.titre'), desc: tr('ebayFaq.conf.desc', { n: String(choisis.length), titre: (lu.titre || itemId) + (nomCompte ? ' · ' + nomCompte : '') }), ok: tr('ebayFaq.ajouter') });
    if (!ok) return;
    setEnvoi(true); setMsg(null);
    const { code, j } = await appel({ action: 'faqajouter', itemId, sujets: choisis, empreinte: lu.empreinte, confirme: true, ...corpsCompte });
    setEnvoi(false);
    if (j && j.ok) { setMsg({ ok: true, texte: tr(j.relu ? 'ebayFaq.fait' : 'ebayFaq.faitPasRelu') }); if (onFait) onFait(); lire(); return; }
    setMsg({ ok: false, texte: (j && j.error) || tr(code === 0 ? 'ebayFaq.incertain' : 'ebayFaq.panne') });
  };

  const etat = lu === undefined ? 'lecture' : lu === null ? 'panne' : !(lu.lignes || []).length ? 'rien' : 'pret';
  const bascule = (s) => setChoisis((c) => (c.includes(s) ? c.filter((x) => x !== s) : [...c, s]));
  return (
    <div className="vrm-eb-faq" data-ebay-faq={itemId} data-ebay-faq-etat={etat}>
      <Groupe titre={tr('ebayFaq.titre')}>
        {etat === 'lecture' && <Rangee titre={tr('ebayFaq.lecture')} attrs={{ 'data-ebay-faq-lecture': '' }}/>}
        {etat === 'rien' && <Rangee titre={tr(lu.questionsIci || lu.questionsAilleurs ? 'ebayFaq.rienSur' : 'ebayFaq.aucune')} attrs={{ 'data-ebay-faq-rien': '' }}/>}
        {etat === 'pret' && lu.lignes.map((l) => (
          <Rangee key={l.sujet} titre={l.question} sousTitre={l.reponse} sousLignes={2}
            interrupteur={{ actif: choisis.includes(l.sujet), onChange: () => bascule(l.sujet), attrs: { 'data-ebay-faq-choix': l.sujet } }}
            attrs={{ 'data-ebay-faq-sujet': l.sujet }}/>
        ))}
        {lu && (lu.manques || []).map((m) => (
          <Rangee key={'m-' + m.sujet} titre={tr('ebayFaq.sujet.' + m.sujet)} sousTitre={tr('ebayFaq.manque.' + m.manque)} indisponible raison={tr('ebayFaq.manque.' + m.manque)} attrs={{ 'data-ebay-faq-manque': m.sujet }}/>
        ))}
      </Groupe>
      {lu && <Pourquoi attrs={{ 'data-ebay-faq-pourquoi': '' }}>{tr('ebayFaq.pourquoi', { ici: String(lu.questionsIci ?? '—'), ailleurs: lu.questionsAilleurs == null ? '—' : String(lu.questionsAilleurs) })}</Pourquoi>}
      <div className="vrm-eb-fiche-gestes">
        {etat === 'pret' && <Bouton variante="secondaire" taille="petit" icone="chat" data-ebay-faq-ajouter={itemId} disabled={envoi || !choisis.length} onClick={ajouter}>{tr(lu.deja ? 'ebayFaq.remplacer' : 'ebayFaq.ajouter')}</Bouton>}
        {etat === 'panne' && <Bouton variante="secondaire" taille="petit" data-ebay-faq-reessayer={itemId} onClick={lire}>{tr('ebayFaq.reessayer')}</Bouton>}
      </div>
      {msg && <div role="status" className="vrm-eb-photos-msg" data-ebay-faq-msg={msg.ok ? 'ok' : 'ko'}>{msg.texte}</div>}
    </div>
  );
}
export default FaqAnnonceEbay;
