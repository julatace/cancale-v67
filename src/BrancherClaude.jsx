// ── « BRANCHER CLAUDE » (28 déc., lot v18-mcp) — Julien : « brancher Claude sur leur compte VRM, pour demander combien
// j'ai vendu cette semaine ». Deux morceaux, chargés à la demande (rien dans la part du démarrage) :
//  • `BrancherClaude` : Paramètres → Mon compte. L'adresse du connecteur (https://vrm.center/mcp), les trois gestes dans Claude,
//    SES connexions (date, hôte — jamais un jeton), « Couper » et « Tout couper ». `appel(methode, corps)` → la réponse JSON de
//    /api/compte?mode=claude&etape=connexions (SA session) ou null.
//  • `AccordClaude` : l'écran d'accord. Claude ouvre `https://vrm.center/?claude=<demande>` (api/_lib/claude-acces.js,
//    `autoriser`) ; la demande est gardée le temps de la connexion (src/claudeDemande.js). « Autoriser » ⇒ POST etape=accord
//    (SA session) ⇒ retour à Claude avec un code. « Refuser » ⇒ retour avec `access_denied`. Rien n'est jamais écrit sans
//    son toucher ; le serveur ne donne que la LECTURE (aucun outil d'écriture, api/_lib/claude-mcp.js).
// Tenu par scripts/audit-claude-mcp.cjs (les routes) et le banc scripts/bancs/brancher-claude.cjs (le rendu).
import React from 'react';
import { tr, date as dateLoc } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import { Pourquoi } from './natif/Actions.jsx';

export const ADRESSE_MCP = 'https://vrm.center/mcp';
// Une réponse sans liste `connexions` (route ancienne, panne) n'est PAS « aucune connexion » : « pas su » (null).
export const lectureConnexions = (r) => (r && r.ok && Array.isArray(r.connexions) ? r : null);

const meta = { margin: 0, font: '400 12px/16px var(--n-police)', color: 'var(--n-encre-2)' };
const quand = (iso) => { const t = Date.parse(iso || ''); return Number.isFinite(t) ? dateLoc(new Date(t), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'; };

export function BrancherClaude({ appel, Bouton }) {
  useLangue();
  const [E, setE] = React.useState(undefined);
  const [occupe, setOccupe] = React.useState('');
  const [copie, setCopie] = React.useState(false);
  const [erreur, setErreur] = React.useState(false);
  React.useEffect(() => { let mort = false; appel('GET').then((r) => { if (!mort) setE(lectureConnexions(r)); }).catch(() => { if (!mort) setE(null); }); return () => { mort = true; }; }, [appel]);
  const faire = async (action, extra = {}) => {
    if (occupe) return;
    setOccupe(action + (extra.id || '')); setErreur(false);
    let r = null; try { r = await appel('POST', { action, ...extra }); } catch (_) { r = null; }
    setOccupe('');
    if (lectureConnexions(r)) setE(r); else setErreur(true);
  };
  const copier = async () => { try { await navigator.clipboard.writeText(ADRESSE_MCP); setCopie(true); setTimeout(() => setCopie(false), 2000); } catch (_) {} };
  const cs = E && E.connexions ? E.connexions : [];
  return (
    <div className="vrm-claude-reglage" data-brancher-claude={E === undefined ? 'encours' : E === null ? 'passu' : String(cs.length)}>
      <ol className="pr-etapes" style={{ margin: '4px 0 12px' }}>
        <li>{tr('claude.reglage.etape1')}</li>
        <li>{tr('claude.reglage.etape2')}</li>
      </ol>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 56, padding: '0 0 0 12px', borderRadius: 12, border: '1px solid var(--n-bord)', background: 'var(--n-fond-2, transparent)', margin: '0 0 12px' }}>
        <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto' }}>
          <span style={meta}>{tr('claude.reglage.adresse')}</span>
          <code data-claude-adresse="" style={{ font: '600 14px/20px var(--n-police-mono, ui-monospace, monospace)', color: 'var(--n-encre)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', userSelect: 'all' }}>{ADRESSE_MCP}</code>
        </span>
        <Bouton variante="secondaire" data-claude-copier="" onClick={copier}>{copie ? tr('claude.reglage.copie') : tr('claude.reglage.copier')}</Bouton>
      </div>
      <ol className="pr-etapes rv20-suite" start={3} style={{ margin: '0 0 4px' }}>
        <li>{tr('claude.reglage.etape3')}</li>
      </ol>
      <p style={{ ...meta, margin: '0 0 16px' }}>{tr('claude.reglage.exemple')}</p>
      <Pourquoi>{tr('claude.reglage.ce')}</Pourquoi>
      {E === undefined ? <p role="status" style={meta}>{tr('claude.reglage.lecture')}</p> : E === null ? <p data-claude-passu="" style={meta}>{tr('claude.reglage.passu')}</p> : (
        <>
          <h3 style={{ margin: '0 0 4px', font: '700 15px/20px var(--n-police)', color: 'var(--n-encre)' }} data-claude-actives={cs.length}>{cs.length ? tr('claude.reglage.actives', { n: cs.length }) : tr('claude.reglage.aucune')}</h3>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column' }}>
            {cs.map((c) => (
              <li key={c.id} data-claude-connexion={c.id} style={{ display: 'flex', alignItems: 'center', gap: 8, minHeight: 56, borderTop: '1px solid var(--n-bord)' }}>
                <span style={{ display: 'flex', flexDirection: 'column', minWidth: 0, flex: '1 1 auto' }}>
                  <span style={{ font: '500 14px/20px var(--n-police)', color: 'var(--n-encre)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{c.client || 'Claude'}{c.hote ? ` · ${c.hote}` : ''}</span>
                  <span style={{ ...meta, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} data-claude-cree={c.cree || ''}>{tr('claude.reglage.depuis', { date: quand(c.cree) })}{c.renouvele ? ' · ' + tr('claude.reglage.lu', { date: quand(c.renouvele) }) : ''}</span>
                </span>
                <Bouton variante="secondaire" data-claude-couper={c.id} occupe={occupe === 'couper' + c.id} disabled={!!occupe} onClick={() => faire('couper', { id: c.id })}>{tr('claude.reglage.couper')}</Bouton>
              </li>
            ))}
          </ul>
          {cs.length > 1 ? <div style={{ marginTop: 12 }}><Bouton variante="secondaire" data-claude-tout-couper="" occupe={occupe === 'tout'} disabled={!!occupe} onClick={() => faire('tout')}>{tr('claude.reglage.toutCouper')}</Bouton></div> : null}
        </>
      )}
      {erreur ? <p role="alert" data-claude-erreur="" style={{ ...meta, color: 'var(--n-encre)', marginTop: 8 }}>{tr('claude.reglage.erreur')}</p> : null}
    </div>
  );
}

// L'écran d'accord. `demande` : la demande signée (vrmd_…). `enTete()` : SA session. `aller(url)` : la redirection (vers Claude).
// `fermer()` : oublie la demande. Une demande périmée ou refusée par le serveur se DIT (jamais un écran muet).
export function AccordClaude({ demande, enTete, aller, fermer, Bouton, SheetShell, z }) {
  useLangue();
  const [D, setD] = React.useState(undefined);   // undefined : lecture · null : périmée · objet : la demande
  const [etat, setEtat] = React.useState('');    // '' · 'envoi' · 'retour' · code d'erreur
  React.useEffect(() => {
    let mort = false;
    fetch('/api/compte?mode=claude&etape=voir&d=' + encodeURIComponent(demande), { cache: 'no-store' })
      .then((r) => r.json().catch(() => null), () => null)
      .then((j) => { if (!mort) setD(j && j.ok ? j : null); });
    return () => { mort = true; };
  }, [demande]);
  const decider = async (decision) => {
    if (etat === 'envoi' || etat === 'retour') return;
    setEtat('envoi');
    let j = null;
    try {
      const r = await fetch('/api/compte?mode=claude&etape=accord', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', ...enTete() }, body: JSON.stringify({ demande, decision }) });
      j = await r.json().catch(() => null);
    } catch (_) { j = null; }
    if (j && j.ok && typeof j.redirection === 'string' && /^https:\/\/|^http:\/\/(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(j.redirection)) { setEtat('retour'); fermer(); aller(j.redirection); return; }
    setEtat(j && j.erreur === 'demande' ? 'perimee' : j && j.erreur === 'abonnement' ? 'abonnement' : j && j.erreur === 'trop' ? 'trop' : 'panne');
  };
  const phrase = { perimee: 'claude.accord.perimee', abonnement: 'claude.accord.abonnement', trop: 'claude.accord.trop', panne: 'claude.accord.panne' }[D === null ? 'perimee' : etat];
  return (
    <SheetShell onClose={fermer} titre={tr('claude.accord.titre')} maxWidth={480} z={z} className="vrm-claude-accord" data-claude-accord={D === undefined ? 'encours' : D === null ? 'perimee' : etat || 'pret'}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, padding: '4px 0 8px' }}>
        {D === undefined ? <p role="status" style={meta}>{tr('claude.accord.verif')}</p> : null}
        {D ? <>
          <p style={{ margin: 0, font: '600 16px/22px var(--n-police)', color: 'var(--n-encre)' }} data-claude-hote={D.hote || ''}>{tr('claude.accord.demande', { hote: D.hote || 'Claude' })}</p>
          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, font: '400 14px/20px var(--n-police)', color: 'var(--n-encre)' }}>
            <li data-claude-lecture-seule="">{tr('claude.accord.lecture')}</li>
            <li>{tr('claude.accord.quoi')}</li>
          </ul>
          <p style={meta}>{tr('claude.accord.couper')}</p>
        </> : null}
        {phrase ? <p role="alert" data-claude-accord-erreur={D === null ? 'perimee' : etat} style={{ margin: 0, font: '500 14px/20px var(--n-police)', color: 'var(--n-encre)' }}>{tr(phrase)}</p> : null}
        {etat === 'retour' ? <p role="status" style={meta}>{tr('claude.accord.retour')}</p> : null}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: 4 }}>
          {D && !phrase ? <>
            <Bouton variante="secondaire" data-claude-refuser="" disabled={etat === 'envoi' || etat === 'retour'} onClick={() => decider('non')}>{tr('claude.accord.refuser')}</Bouton>
            <Bouton variante="primaire" data-claude-autoriser="" occupe={etat === 'envoi'} disabled={etat === 'envoi' || etat === 'retour'} onClick={() => decider('oui')}>{tr('claude.accord.autoriser')}</Bouton>
          </> : D === undefined ? null : <Bouton variante="secondaire" data-claude-fermer="" onClick={fermer}>{tr('claude.accord.fermer')}</Bouton>}
        </div>
      </div>
    </SheetShell>
  );
}
