// ── PARAMÈTRES → STOCK ET RANGEMENT → « Partager le stock avec un aidant » (16 nov., lot partage-aidant) ──
// La liste des liens ACTIFS (expiration, copier, révoquer), « Créer un lien » (24 h par défaut, ou 7 jours) et
// « Mettre à jour le stock ». Le stock publié vient de `vue()` (src/aidantStock.js, refiltré côté serveur :
// api/_lib/aidant-lien.js). `appel(methode, corps)` → la réponse JSON de /api/compte?mode=aidant (SA session) ou null.
import React from 'react';
import { tr, date as dateLoc } from './i18n/index.js';
import { useLangue } from './i18n/react.js';

// (12 déc.) La réponse du serveur n'est prise que si elle a la FORME attendue (`ok` et une liste `liens`) : sinon
// c'est « pas su » (null, dit à l'écran), jamais une liste vide inventée — et jamais un écran Paramètres qui tombe
// (une réponse `{ ok: true }` sans `liens` faisait lire `undefined.length`).
export const reponseAidant = (r) => (r && r.ok === true && Array.isArray(r.liens) ? { ...r, liens: r.liens.filter((l) => l && typeof l === 'object' && l.id != null) } : null);

export function PartageAidant({ appel, vue, Bouton, Segmente }) {
  useLangue();
  const [E, setE] = React.useState(undefined);
  const [occupe, setOccupe] = React.useState('');
  const [heures, setHeures] = React.useState(24);
  const [copie, setCopie] = React.useState('');
  const [erreur, setErreur] = React.useState(false);
  React.useEffect(() => { let mort = false; appel('GET').then((r) => { if (!mort) setE(reponseAidant(r)); }).catch(() => { if (!mort) setE(null); }); return () => { mort = true; }; }, [appel]);
  const faire = async (action, extra = {}) => {
    if (occupe) return;
    setOccupe(action + (extra.id || '')); setErreur(false);
    let r = null; try { r = await appel('POST', { action, ...extra }); } catch (_) { r = null; }
    setOccupe('');
    const lu = reponseAidant(r);
    if (lu) setE(lu); else setErreur(true);
  };
  const v = vue();
  const n = v && Array.isArray(v.items) ? v.items.length : 0;
  const date = (ms) => dateLoc(new Date(ms), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // (11 déc., reprise #1832) v4 : une méta courte (12), des rangées de 56 (date d'expiration + lien sur une ligne coupée),
  // deux contrôles au contour fin ; « Révoquer » n'est plus « danger » (ambre : interdit, src/CLAUDE.md) ; un seul plein.
  const meta = { margin: 0, font: '400 12px/16px var(--n-police)', color: 'var(--n-encre-2)' };
  return (
    <div className="vrm-aidant-reglage" data-partage-aidant={E === undefined ? 'encours' : E === null ? 'passu' : String(E.liens.length)}>
      <p style={{ ...meta, marginBottom: 12 }}>{tr('aidant.reglage.ce')}</p>
      {E === undefined ? <p role="status" style={meta}>{tr('aidant.reglage.lecture')}</p> : E === null ? <p data-aidant-passu="" style={meta}>— · {tr('aidant.reglage.passu')}</p> : (
        <>
          {!n ? <p data-aidant-vide="" style={meta}>{tr('aidant.reglage.vide')}</p> : null}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '8px 0 16px' }}>
            <Segmente label={tr('aidant.reglage.duree')} value={String(heures)} onChange={(x) => setHeures(Number(x))}
              options={[{ v: '24', l: tr('aidant.reglage.h24'), data: { 'data-aidant-duree': 24 } }, { v: '168', l: tr('aidant.reglage.j7'), data: { 'data-aidant-duree': 168 } }]}/>
            <Bouton variante="primaire" data-aidant-creer="" occupe={occupe === 'creer'} disabled={!n || !!occupe} onClick={() => faire('creer', { heures, vue: v })}>{tr('aidant.reglage.creer')}</Bouton>
          </div>
          <h3 style={{ margin: '0 0 4px', font: '700 15px/20px var(--n-police)', color: 'var(--n-encre)' }} data-aidant-actifs={E.liens.length}>{E.liens.length ? tr('aidant.reglage.actifs', { n: E.liens.length }) : tr('aidant.reglage.aucun')}</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column' }}>
            {E.liens.map((l) => (
              <li key={l.id} data-aidant-lien={l.id} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 56, borderTop: '1px solid var(--n-bord)' }}>
                <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto' }}>
                  <span style={{ font: '500 14px/20px var(--n-police)', color: 'var(--n-encre)' }} data-aidant-exp={l.exp || ''}>{tr('aidant.reglage.expire', { date: l.exp ? date(l.exp) : '—' })}</span>
                  <span style={{ ...meta, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} data-aidant-url="">{l.url}</span>
                </span>
                <Bouton variante="secondaire" data-aidant-copier={l.id} onClick={async () => { try { await navigator.clipboard.writeText(l.url); setCopie(l.id); setTimeout(() => setCopie(''), 2000); } catch (_) {} }}>{copie === l.id ? tr('aidant.reglage.copie') : tr('aidant.reglage.copier')}</Bouton>
                <Bouton variante="secondaire" data-aidant-couper={l.id} occupe={occupe === 'couper' + l.id} disabled={!!occupe} onClick={() => faire('couper', { id: l.id })}>{tr('aidant.reglage.couper')}</Bouton>
              </li>
            ))}
          </ul>
          {E.liens.length && n ? <div style={{ marginTop: 12 }}><Bouton variante="secondaire" data-aidant-publier={n} occupe={occupe === 'publier'} disabled={!!occupe} onClick={() => faire('publier', { vue: v })}>{tr('aidant.reglage.publier', { n })}</Bouton></div> : null}
        </>
      )}
      {erreur ? <p role="alert" data-aidant-erreur="" style={{ ...meta, color: 'var(--n-encre)', marginTop: 8 }}>{tr('aidant.reglage.erreur')}</p> : null}
    </div>
  );
}
