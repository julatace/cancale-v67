// ════════════════════════════════════════════════════════════════════════════
//  « ERREURS RÉCENTES » — Réglages → Administration (22 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Au PROPRIÉTAIRE seul (la route refuse les autres, 403) : `/api/compte?mode=erreurs`
// (api/_lib/journal-erreurs.js). Une rangée par erreur (même signature = une
// rangée) : combien de fois, sur combien de comptes (jamais lesquels), première et
// dernière fois, version, écran ; « Où dans le code » replié. Rien ne part par
// e-mail (décision de Julien, 22 déc.). Trois états (§5) : en cours · pas su · lu.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '24px 0 4px', color: 'var(--vrm-ink)' },
  liste: { listStyle: 'none', margin: '8px 0 0', padding: 0, background: 'var(--vrm-surface)', borderRadius: 12, boxShadow: '0 0 0 .5px var(--vrm-line)' },
};
const quand = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
const SOURCES = ['app', 'extension-fond', 'extension-page'];

export function ErreursRecentes({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [l, setL] = React.useState(undefined);
  const [raison, setRaison] = React.useState('');
  const lire = React.useCallback(async () => {
    setL(undefined);
    try {
      const r = await fetcher('/api/compte?mode=erreurs', { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true && Array.isArray(j.erreurs)) { setL(j.erreurs); return; }
      setRaison(tr(r.status === 403 ? 'er.reserve' : 'er.panne'));
    } catch (_) { setRaison(tr('er.reseau')); }
    setL(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const tete = (
    <>
      <h3 style={S.titre}>{tr('er.titre')}</h3>
      <details><summary style={{ ...S.muet, minHeight: 32, cursor: 'pointer' }}>{tr('natif.pourquoi')}</summary><p style={S.muet}>{tr('er.sous')}</p></details>
    </>
  );
  if (l === undefined) return <section data-erreurs-recentes="lecture">{tete}<p style={{ ...S.muet, marginTop: 8 }}>{tr('er.lecture')}</p></section>;
  if (l === null) return (
    <section data-erreurs-recentes="pas-su">{tete}
      <p style={{ ...S.muet, marginTop: 8 }}>{tr('er.pasSu', { raison })} <button type="button" className="sb-lien" onClick={lire}>{tr('er.reessayer')}</button></p>
    </section>
  );
  if (!l.length) return <section data-erreurs-recentes="0">{tete}<p style={{ ...S.muet, marginTop: 8 }}>{tr('er.aucune')}</p></section>;
  return (
    <section data-erreurs-recentes={l.length}>
      {tete}
      <ul style={S.liste}>
        {l.map((e, i) => (
          <li key={e.sig} data-erreur-sig={e.sig} data-erreur-n={e.n} data-erreur-comptes={e.comptes} style={{ padding: '12px 16px', borderTop: i ? '.5px solid var(--vrm-line)' : 0, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline' }}>
              <b style={{ fontSize: 15, color: 'var(--vrm-ink)', minWidth: 0 }}>{SOURCES.includes(e.source) ? tr('er.source.' + e.source) : e.source}</b>
              <span style={{ fontSize: 15, fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: 'var(--vrm-ink)', flex: '0 0 auto' }}>{tr('er.fois', { n: e.n })}</span>
            </div>
            <p style={{ margin: '4px 0', fontSize: 13, lineHeight: 1.45, color: 'var(--vrm-ink)', fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace', overflowWrap: 'anywhere' }}>{e.message}</p>
            <p style={{ ...S.muet, overflowWrap: 'anywhere' }}>{[
              tr('er.comptes', { n: e.comptes }),
              tr('er.premiere', { quand: quand(e.premier) }),
              tr('er.derniere', { quand: quand(e.dernier) }),
              e.versions && e.versions.length ? tr('er.version', { v: e.versions[e.versions.length - 1] }) : '',
              e.ecrans && e.ecrans.length ? tr('er.ecran', { e: e.ecrans.join(', ') }) : '',
              e.navigateurs && e.navigateurs.length ? e.navigateurs.join(', ') : '',
            ].filter(Boolean).join(' · ')}</p>
            {e.cadres && e.cadres.length ? (
              <details style={{ marginTop: 4 }}>
                <summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('er.ou')}</summary>
                <pre style={{ margin: 0, fontSize: 12, lineHeight: 1.5, color: 'var(--vrm-muted)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{e.cadres.join('\n')}</pre>
              </details>
            ) : null}
          </li>
        ))}
      </ul>
      <p style={{ ...S.muet, marginTop: 6 }}>{tr('er.pourquoi')}</p>
    </section>
  );
}
export default ErreursRecentes;
