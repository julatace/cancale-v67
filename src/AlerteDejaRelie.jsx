// « Ce compte Vinted est déjà relié à un autre compte VRM » — la carte (9 nov.).
// La règle et les mots : src/vintedDejaRelie.js. Ici : la lecture (injectée,
// `lire()` rend { litiges, pseudos } ou `null` = pas su ⇒ rien n'est dit) et la
// forme (classes existantes : `vrm-cl-alerte`, `vrm-b`, `vrm-lien-action`).
import React from 'react';
import { litigesAAfficher, sujetSupport, CLE_MASQUES } from './vintedDejaRelie.js';
import { BoutonBase } from './composants/Bouton.jsx';   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais
import { Pourquoi } from './natif/Actions.jsx';
import { tr, date as dateLoc } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { questionPosee, noterQuestion } from './App.jsx';   // (23 déc.) « Masquer » rangé dans le nuage (src/questionsPosees.js)

// (7 déc., revue textes/boutons) Les mots dans la langue affichée : UNE phrase courte, le reste sous « Pourquoi ? ».
// La règle et ses mots d'origine restent dans src/vintedDejaRelie.js (audit-deja-relie) ; ici, l'écran.
const textesRelie = (l, pseudo) => {
  const nom = pseudo ? tr('rt.relie.nomPseudo', { pseudo }) : tr('rt.relie.nomId', { id: String(l.vid) });
  const quand = l.at ? dateLoc(l.at, { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' }) : '';
  return { titre: tr('rt.relie.titre', { nom }), phrase: quand ? tr('rt.relie.phrase', { date: quand }) : tr('rt.relie.phraseSansDate'), geste: tr('rt.relie.geste') };
};

const lireMasques = () => { try { const o = JSON.parse(localStorage.getItem(CLE_MASQUES) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };

export function AlerteDejaRelie({ lire, comptes, contact = '', onChangerCompte, ou = '' }) {
  useLangue();
  const [lu, setLu] = React.useState(undefined);
  const [masques, setMasques] = React.useState(lireMasques);
  React.useEffect(() => {
    let mort = false;
    Promise.resolve().then(() => lire()).then((x) => { if (!mort) setLu(x || null); }).catch(() => { if (!mort) setLu(null); });
    return () => { mort = true; };
  }, [lire]);
  if (!lu || !Array.isArray(lu.litiges)) return null;
  // (23 déc.) « Masquer » vaut sur tous ses appareils : la réponse vit aussi dans le registre synchronisé (un litige NOUVEAU, autre date, revient).
  const qid = (l) => `dejaRelie:${l.vid}:${l.at || ''}`;
  const montrer = litigesAAfficher(lu.litiges, comptes, masques).filter((l) => !questionPosee(qid(l)));
  if (!montrer.length) return null;
  const masquer = (l) => { const m = { ...lireMasques(), [l.vid]: l.at }; try { localStorage.setItem(CLE_MASQUES, JSON.stringify(m)); } catch (_) {} noterQuestion(qid(l), 'vu'); setMasques(m); };
  return (
    <div data-deja-relie-liste={montrer.length} data-deja-relie-ou={ou || undefined}>
      {montrer.map((l) => {
        const t = textesRelie(l, (lu.pseudos && lu.pseudos[l.vid]) || l.pseudo);   // (24 déc.) le pseudo lu du profil, sinon celui du litige (Kops)
        return (
          <div key={l.vid} className="vrm-cl-alerte" role="status" data-deja-relie={l.vid} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
            <span>{t.titre}</span>
            <Pourquoi attrs={{ 'data-deja-relie-pourquoi': '' }}><p style={{ fontWeight: 400, margin: 0 }}>{t.phrase}</p><p style={{ fontWeight: 400, margin: '6px 0 0' }}>{t.geste}</p></Pourquoi>
            <span style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {contact
                ? <a className="vrm-b vrm-b-secondaire" data-deja-relie-support="" href={`mailto:${contact}?subject=${encodeURIComponent(sujetSupport(l))}`} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', minHeight: 44 }}>{tr('rt.relie.support')}</a>
                : <span style={{ fontWeight: 400 }}>{tr('rt.relie.supportAVenir')}</span>}
              {onChangerCompte && <BoutonBase variante="discret"  data-deja-relie-changer="" onClick={onChangerCompte} style={{ minHeight: 44 }}>{tr('rt.relie.changer')}</BoutonBase>}
              <BoutonBase variante="discret" data-deja-relie-masquer="" onClick={() => masquer(l)} style={{ minHeight: 44 }}>{tr('rt.relie.masquer')}</BoutonBase>
            </span>
          </div>
        );
      })}
    </div>
  );
}
