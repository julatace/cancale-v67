// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « QU'EST-CE QUI T'AIDE, QU'EST-CE QUI TE GÊNE ? » — en bas de Ma journée, après une semaine (22 déc. 2026, lot admin-stats)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// La règle (quand, à qui, une fois) : src/admin/retourSemaine.js. Même grammaire que « VRM t'aide-t-il ? »
// (src/composants/NoteSatisfaction.jsx) : rien n'est montré tant que tout n'est pas lu ; deux champs facultatifs (au moins
// un rempli), « Plus tard » (3 jours) et « Non merci » (jamais plus). Une écriture non confirmée ⇒ la rangée le dit et reste.
// `onEtat(due)` dit au parent si la question est à l'écran (la note de satisfaction attend alors : une question à la fois).
import React from 'react';
import { tr } from '../i18n/index.js';
import { questionSemaineDue, etatSemaineApres, TEXTE_MAX } from './retourSemaine.js';

export function QuestionSemaine({ compteCreeLe, lireEtat, ecrireEtat, lireAbonnement, onEtat = null, maintenant = () => Date.now() }) {
  const [etat, setEtat] = React.useState(undefined);
  const [abo, setAbo] = React.useState(undefined);
  const [aide, setAide] = React.useState('');
  const [gene, setGene] = React.useState('');
  const [fini, setFini] = React.useState(null);
  const [erreur, setErreur] = React.useState(false);
  const [envoi, setEnvoi] = React.useState(false);
  React.useEffect(() => {
    let mort = false;
    Promise.all([Promise.resolve().then(lireEtat).catch(() => undefined), Promise.resolve().then(lireAbonnement).catch(() => null)])
      .then(([e, a]) => { if (mort) return; setEtat(e); setAbo(a && typeof a.proprietaire === 'boolean' ? { proprietaire: a.proprietaire } : null); });
    return () => { mort = true; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const d = questionSemaineDue({ maintenant: maintenant(), compteCreeLe, proprietaire: abo ? abo.proprietaire : undefined, etat });
  const lu = etat !== undefined && abo !== undefined;
  const montree = !fini && d.montrer;
  React.useEffect(() => { if (onEtat && lu) onEtat(montree); }, [lu, montree]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (fini === 'merci') return <p style={{ color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, textAlign: 'center', margin: '24px 0 8px' }} data-question-semaine="merci">{tr('adst.qs.merci')}</p>;
  if (!montree) return null;
  const geste = async (g) => {
    if (envoi) return;
    const n = etatSemaineApres(etat, g, { maintenant: maintenant(), aide, gene });
    if (!n) return;
    setEnvoi(true); setErreur(false);
    let ok = false;
    try { ok = await ecrireEtat(n); } catch (_) { ok = false; }
    setEnvoi(false);
    if (!ok) { setErreur(true); return; }
    setEtat(n);
    setFini(g === 'repondre' ? 'merci' : g);
  };
  const champ = { display: 'block', width: '100%', boxSizing: 'border-box', marginTop: 4, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)', fontSize: 15, fontFamily: 'inherit', resize: 'vertical' };
  const muet = { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 };
  const lien = { minHeight: 44, padding: '0 4px', background: 'none', border: 0, color: 'var(--vrm-muted)', fontSize: 13, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 };
  const rempli = !!(aide.trim() || gene.trim());
  return (
    <section data-question-semaine="question" aria-labelledby="vrm-qs-titre" style={{ margin: '28px 0 8px', padding: '14px 16px', borderTop: '.5px solid var(--vrm-line)' }}>
      <p id="vrm-qs-titre" style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)' }}>{tr('adst.qs.titre')}</p>
      <p style={{ ...muet, marginTop: 2 }}>{tr('adst.qs.sous')}</p>
      <div style={{ marginTop: 10, maxWidth: 480 }}>
        <label htmlFor="vrm-qs-aide" style={muet}>{tr('adst.qs.aide')}</label>
        <textarea id="vrm-qs-aide" data-qs-aide="" value={aide} maxLength={TEXTE_MAX} rows={2} onChange={(e) => setAide(e.target.value)} style={champ}/>
        <label htmlFor="vrm-qs-gene" style={{ ...muet, display: 'block', marginTop: 10 }}>{tr('adst.qs.gene')}</label>
        <textarea id="vrm-qs-gene" data-qs-gene="" value={gene} maxLength={TEXTE_MAX} rows={2} onChange={(e) => setGene(e.target.value)} style={champ}/>
        <button type="button" data-qs-envoyer="" disabled={envoi || !rempli} onClick={() => geste('repondre')}
          style={{ marginTop: 8, minHeight: 44, padding: '0 18px', borderRadius: 12, border: 0, background: 'var(--vrm-accent)', color: 'var(--vrm-on-accent, #fff)', fontSize: 15, fontWeight: 600, cursor: envoi || !rempli ? 'default' : 'pointer', opacity: envoi || !rempli ? 0.5 : 1 }}>
          {envoi ? tr('adst.qs.envoi') : tr('adst.qs.envoyer')}
        </button>
      </div>
      {erreur ? <p style={{ ...muet, marginTop: 6 }} data-qs-erreur="" role="status">{tr('adst.qs.erreur')}</p> : null}
      <div style={{ display: 'flex', gap: 12, marginTop: 4, flexWrap: 'wrap' }}>
        <button type="button" data-qs-plus-tard="" disabled={envoi} style={lien} onClick={() => geste('plus-tard')}>{tr('adst.qs.plusTard')}</button>
        <button type="button" data-qs-jamais="" disabled={envoi} style={lien} onClick={() => geste('jamais')}>{tr('adst.qs.jamais')}</button>
      </div>
    </section>
  );
}
export default QuestionSemaine;
