// ════════════════════════════════════════════════════════════════════════════
//  « E-MAILS À MIEUX LIRE » — L'ADMINISTRATION (22 déc. 2026, lot emails-ia)
// ════════════════════════════════════════════════════════════════════════════
// Lit `/api/compte?mode=pilotage&quoi=emails-ia` (api/_lib/admin-emails-ia.js, propriétaire seul, 403 sinon) : les GABARITS
// anonymisés que la lecture de secours par l'IA a consignés (domaine, sujet en jetons, champs que les règles n'ont pas lus,
// combien de fois, ce que l'IA a trouvé). Le plus fréquent d'abord : c'est la prochaine RÈGLE à écrire
// (`node scripts/emails-gabarits.cjs` la propose ; une session la relit, la teste et l'ajoute — l'IA ne touche jamais aux règles).
// Lecture seule. Trois états (§5) : lecture · « — » avec la raison · lu.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '20px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '12px 14px', minWidth: 0 },
};
const CHAMPS = ['code', 'suivi', 'lieu', 'limite', 'transaction', 'montant'];
const quand = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return '—'; } };
const champ = (k) => (CHAMPS.includes(k) ? tr('eia.c.' + k) : k);

function Gabarit({ x }) {
  const trouves = Object.entries(x.trouves || {}).map(([k, n]) => `${champ(k)} ×${n}`).join(', ');
  return (
    <li style={{ ...S.carte, listStyle: 'none' }} data-eia-gabarit={x.cle} data-eia-n={x.n}>
      <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', overflowWrap: 'anywhere' }}>{x.domaine} · {x.sujet || '—'}</p>
      <p style={{ ...S.muet, marginTop: 2 }}>{tr('eia.sous', { n: x.n, quand: quand(x.dernier) })} · {tr('eia.manque', { champs: x.manquants.map(champ).join(', ') || '—' })}</p>
      <details style={{ marginTop: 4 }}>
        <summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', color: 'var(--vrm-accent)' }}>{tr('eia.pourquoi')}</summary>
        <ul style={{ margin: '0 0 4px', padding: '0 0 0 18px', ...S.muet, overflowWrap: 'anywhere' }} data-eia-detail="">
          <li>{tr('eia.d.trouve', { quoi: trouves || tr('eia.d.rien') })}</li>
          <li>{tr('eia.d.rejets', { n: x.rejets })}</li>
          <li>{tr('eia.d.depuis', { quand: quand(x.premier) })}</li>
          <li style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 }} data-eia-texte="">{x.gabarit}</li>
          <li>{tr('eia.d.regle')}</li>
        </ul>
      </details>
    </li>
  );
}

export function BlocEmailsIa({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const lire = React.useCallback(async () => {
    setD(undefined);
    try {
      const r = await fetcher('/api/compte?mode=pilotage&quoi=emails-ia', { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true && j.gabarits) { setD(j); return; }
    } catch (_) {}
    setD(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const tete = <h3 style={S.titre}>{tr('eia.titre')}</h3>;
  if (d === undefined) return <section data-eia="lecture">{tete}<p style={S.muet}>{tr('tp.lecture')}</p></section>;
  if (d === null) return <section data-eia="pas-su">{tete}<p style={S.muet}>— {tr('eia.pasSu')}</p></section>;
  const g = d.gabarits;
  const jour = d.aujourdhui ? tr('eia.jour', { n: d.aujourdhui.appels, max: d.aujourdhui.plafond }) : tr('eia.jourPasSu');
  return (
    <section data-eia={g.nouveaux.length ? 'gabarits' : 'rien'} data-eia-branche={d.branche ? 'oui' : 'non'} data-eia-nouveaux={g.nouveaux.length}>
      {tete}
      <p style={{ ...S.muet, marginBottom: 8 }} data-eia-etat="">{d.branche ? jour : tr('eia.pasBranche')}{g.appris ? ` · ${tr('eia.appris', { n: g.appris })}` : ''}</p>
      {g.nouveaux.length ? (
        <ul style={{ display: 'grid', gap: 8, padding: 0, margin: 0 }}>{g.nouveaux.slice(0, 30).map((x) => <Gabarit key={x.cle} x={x}/>)}</ul>
      ) : (
        <div style={S.carte} data-eia-rien=""><p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)' }}>{tr('eia.rien')}</p></div>
      )}
    </section>
  );
}
export default BlocEmailsIa;
