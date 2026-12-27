// ════════════════════════════════════════════════════════════════════════════
//  « EXTENSION CHEZ LES CLIENTS » — L'ADMINISTRATION (23 déc. 2026, idées 2 à 5 de « Lance les 8 idées »)
// ════════════════════════════════════════════════════════════════════════════
// Propriétaire seul (la route refuse tout autre compte, 403). Chargé À LA DEMANDE (lazySur, TableauProprietaire) : rien au
// démarrage. Lit/écrit `/api/compte?mode=pilotage&quoi=extension` (api/_lib/pilotage-extension.js) :
//   · Fonctions : un interrupteur « coupée pour tous » par fonction, raison courte, heure ; réversible (« Rétablir ») ;
//   · Version : la version proposée à tous ; une nouvelle va d'abord à lui seul (« Proposer à tous », SON clic par défaut ;
//     « seule après 24 h sans panne » au choix) ; « Revenir à la X » (confirmé) et « Fin du retour » ;
//   · Pannes · 7 jours : groupées, vendeurs touchés comptés (anonymes), version ;
//   · Journal : chaque geste, avec l'heure.
// La version de SON app : /extension-version.json (= EXT_ATTENDUE, audit-ext-boutique) ; les versions gardées :
// /versions/index.json (scripts/archiver-extension.cjs). Trois états (§5) : lecture · « — » + raison · lu.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Interrupteur } from '../natif/Interrupteur.jsx';   // (23 déc.) l'interrupteur de VRM, un seul (audit-interrupteur-unique)
import { FONCTIONS_EXT, TYPES_PANNE, versionOk, cmpVersion } from '../extension/pilotageRegle.js';

const ROUTE = '/api/compte?mode=pilotage&quoi=extension';
const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '20px 0 8px', color: 'var(--vrm-ink)' },
  sousTitre: { fontSize: 13, fontWeight: 600, margin: '14px 0 6px', color: 'var(--vrm-muted)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '4px 14px', minWidth: 0 },
  rangee: { display: 'flex', alignItems: 'center', gap: 10, minHeight: 52, padding: '6px 0', borderBottom: '.5px solid var(--vrm-line)', flexWrap: 'wrap' },
  nom: { margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', overflowWrap: 'anywhere' },
  bouton: { minHeight: 44, marginLeft: 'auto' },
};
const quand = (iso) => { try { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'; } catch (_) { return '—'; } };
const court = (v) => String(v || '').replace(/\.0$/, '');
const nomF = (f) => (FONCTIONS_EXT.includes(f) ? tr('ep.f.' + f) : f);
const QUOI_JOURNAL = ['couper', 'retablir', 'armer', 'nouvelle', 'proposer-tous', 'auto', 'auto-on', 'auto-off', 'revenir', 'fin-retour'];

export function BlocExtension({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const [archives, setArchives] = React.useState(null);
  const [build, setBuild] = React.useState(null);
  const [coupe, setCoupe] = React.useState(null);   // la fonction en train d'être coupée (champ « raison »)
  const [raison, setRaison] = React.useState('');
  const [confirme, setConfirme] = React.useState(null);   // la version du retour à confirmer
  const [erreur, setErreur] = React.useState(false);
  const [envoi, setEnvoi] = React.useState(false);
  const h = () => ({ ...(entetes ? entetes() : {}), 'Content-Type': 'application/json' });
  const poster = React.useCallback(async (geste) => {
    setEnvoi(true); setErreur(false);
    try {
      const r = await fetcher(ROUTE, { method: 'POST', headers: h(), body: JSON.stringify(geste), cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok) return true;
    } catch (_) {}
    setErreur(true); return false;
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const lire = React.useCallback(async () => {
    try {
      const r = await fetcher(ROUTE, { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true && j.etat && j.etat.coupures && j.etat.deploiement && Array.isArray(j.etat.journal)) { setD(j); return j; }   // une autre forme ⇒ « pas su »
    } catch (_) {}
    setD(null); return null;
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const geste = async (g) => { const ok = await poster(g); if (ok) await lire(); setEnvoi(false); return ok; };
  React.useEffect(() => {
    let vivant = true;
    (async () => {
      const [j, b, a] = await Promise.all([
        lire(),
        fetcher('/extension-version.json', { cache: 'no-store' }).then((r) => (r && r.ok ? r.json() : null)).catch(() => null),
        fetcher('/versions/index.json', { cache: 'no-store' }).then((r) => (r && r.ok ? r.json() : null)).catch(() => null),
      ]);
      if (!vivant) return;
      const v = b && versionOk(b.version) ? b.version : null;
      setBuild(v);
      setArchives(a && Array.isArray(a.versions) ? a.versions.map((x) => String(x && x.version || '')).filter(versionOk) : []);
      if (!j) return;
      // La version de SON app arme le déploiement (1re visite) ou se note comme « nouvelle » : écrit seulement si ça change.
      const dp = j.etat.deploiement;
      let change = false;
      if (v && (!dp.tous || (cmpVersion(v, dp.tous) > 0 && dp.nouvelle !== v && !(dp.nouvelle && cmpVersion(dp.nouvelle, v) > 0)))) change = await poster({ quoi: 'vue', build: v });
      // L'avancée automatique (24 h sans panne lue), constatée : écrite au journal.
      if (j.effectif && j.effectif.auto && j.effectif.tous && j.effectif.tous !== dp.tous) change = (await poster({ quoi: 'avance-auto', v: j.effectif.tous })) || change;
      if (change && vivant) await lire();
      setEnvoi(false);
    })();
    return () => { vivant = false; };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  const tete = <h3 style={S.titre}>{tr('ep.titre')}</h3>;
  if (d === undefined) return <section data-ep="lecture">{tete}<p style={S.muet}>{tr('tp.lecture')}</p></section>;
  if (d === null) return <section data-ep="pas-su">{tete}<p style={S.muet}>{tr('ep.pasSu')} <button type="button" className="sb-lien" style={{ minHeight: 44 }} onClick={() => { setD(undefined); lire(); }}>{tr('ep.reessayer')}</button></p></section>;

  const e = d.etat, dp = e.deploiement, eff = d.effectif || {};
  const haut = [dp.tous, dp.nouvelle, build].filter(versionOk).sort((a, b) => cmpVersion(b, a))[0] || null;
  const versionRetour = !dp.retour && archives && haut ? archives.filter((v) => cmpVersion(v, haut) < 0).sort((a, b) => cmpVersion(b, a))[0] || null : null;
  const nouvelleEnAttente = dp.nouvelle && dp.tous && cmpVersion(dp.nouvelle, eff.tous || dp.tous) > 0 ? dp.nouvelle : null;
  const p = d.pannes || {};
  return (
    <section data-ep="lu" data-ep-coupees={Object.keys(e.coupures).length} aria-busy={envoi || undefined}>
      {tete}
      <details><summary style={{ ...S.muet, minHeight: 32, cursor: 'pointer' }}>{tr('natif.pourquoi')}</summary><p style={S.muet}>{tr('ep.sous')}</p></details>
      {erreur ? <p role="alert" style={{ ...S.muet, color: 'var(--vrm-ink)', fontWeight: 600, marginTop: 6 }} data-ep-erreur="">{tr('ep.erreur')}</p> : null}

      <h4 style={S.sousTitre}>{tr('ep.fonctions')}</h4>
      <ul style={{ ...S.carte, listStyle: 'none', margin: 0 }} data-ep-fonctions="">
        {FONCTIONS_EXT.map((f, i) => {
          const c = e.coupures[f];
          const dernier = i === FONCTIONS_EXT.length - 1;
          return (
            <li key={f} style={{ ...S.rangee, ...(dernier ? { borderBottom: 0 } : null) }} data-ep-f={f} data-ep-etat={c ? 'coupee' : 'marche'}>
              <div style={{ minWidth: 0, flex: '1 1 160px' }}>
                <p style={S.nom}>{nomF(f)}</p>
                <p style={S.muet}>{c ? <><span aria-hidden="true">● </span>{tr('ep.coupee', { quand: quand(c.at) })}{c.raison ? ` · ${c.raison}` : ''}</> : tr('ep.enMarche')}</p>
              </div>
              {coupe === f ? (
                <form style={{ display: 'flex', gap: 8, flexWrap: 'wrap', flex: '1 1 100%' }} onSubmit={async (ev) => { ev.preventDefault(); if (await geste({ quoi: 'couper', f, raison })) { setCoupe(null); setRaison(''); } }}>
                  <label style={{ flex: '1 1 200px', minWidth: 0 }}>
                    <span style={{ ...S.muet, display: 'block' }}>{tr('ep.raison')}</span>
                    <input value={raison} maxLength={80} onChange={(ev) => setRaison(ev.target.value)} placeholder={tr('ep.raisonExemple')} data-ep-raison="" style={{ width: '100%', minHeight: 44, boxSizing: 'border-box', fontSize: 16, borderRadius: 10, border: '1px solid var(--vrm-line)', background: 'var(--vrm-bg)', color: 'var(--vrm-ink)', padding: '0 10px' }}/>
                  </label>
                  <button type="submit" className="sb-touche" disabled={envoi} style={{ minHeight: 44, alignSelf: 'flex-end' }} data-ep-couper-oui="">{tr('ep.couperTous')}</button>
                  <button type="button" className="sb-lien" style={{ minHeight: 44, alignSelf: 'flex-end' }} onClick={() => { setCoupe(null); setRaison(''); }}>{tr('ep.annuler')}</button>
                </form>
              ) : c ? (
                <button type="button" className="sb-touche" disabled={envoi} style={S.bouton} data-ep-retablir={f} onClick={() => geste({ quoi: 'retablir', f })}>{tr('ep.retablir')}</button>
              ) : (
                <button type="button" className="sb-touche" disabled={envoi} style={S.bouton} data-ep-couper={f} onClick={() => { setCoupe(f); setRaison(''); }}>{tr('ep.couper')}</button>
              )}
            </li>
          );
        })}
      </ul>

      <h4 style={S.sousTitre}>{tr('ep.version')}</h4>
      <div style={S.carte} data-ep-version={eff.tous || ''} data-ep-retour={dp.retour || ''}>
        <div style={S.rangee}>
          <p style={S.nom}>{eff.tous ? tr('ep.pourTous', { v: court(eff.tous) }) : '—'}</p>
        </div>
        {nouvelleEnAttente ? (
          <div style={S.rangee} data-ep-nouvelle={nouvelleEnAttente}>
            <p style={{ ...S.muet, flex: '1 1 160px' }}>{tr('ep.pourToi', { v: court(nouvelleEnAttente), quand: quand(dp.nouvelleDepuis) })}</p>
            <button type="button" className="sb-touche" disabled={envoi} style={S.bouton} data-ep-proposer="" onClick={() => geste({ quoi: 'proposer-tous', v: nouvelleEnAttente })}>{tr('ep.proposerTous')}</button>
          </div>
        ) : null}
        <label style={{ ...S.rangee, cursor: 'pointer' }}>
          <span style={{ flex: '1 1 160px', minWidth: 0 }}>
            <span style={{ ...S.nom, display: 'block', fontWeight: 500 }}>{tr('ep.auto')}</span>
            <span style={{ ...S.muet, display: 'block' }}>{dp.auto && d.pannesNouvelle === null && nouvelleEnAttente ? tr('ep.autoPasSu') : tr('ep.autoSous')}</span>
          </span>
          <Interrupteur actif={!!dp.auto} disabled={envoi} onChange={(on) => geste({ quoi: 'auto', on })} libelle={tr('ep.auto')} data-ep-auto="" style={{ marginLeft: 'auto' }}/>
        </label>
        <div style={{ ...S.rangee, borderBottom: 0 }}>
          {dp.retour ? (
            <>
              <p style={{ ...S.muet, flex: '1 1 160px', color: 'var(--vrm-ink)', fontWeight: 600 }}>{tr('ep.retourEnCours', { v: court(dp.retour), quand: quand(dp.retourAt) })}</p>
              <button type="button" className="sb-touche" disabled={envoi} style={S.bouton} data-ep-fin-retour="" onClick={() => geste({ quoi: 'fin-retour' })}>{tr('ep.finRetour')}</button>
            </>
          ) : confirme ? (
            <>
              <p style={{ ...S.muet, flex: '1 1 160px', color: 'var(--vrm-ink)' }} role="alert">{tr('ep.revenirConfirme', { v: court(confirme) })}</p>
              <button type="button" className="sb-touche" disabled={envoi} style={{ minHeight: 44 }} data-ep-revenir-oui={confirme} onClick={async () => { if (await geste({ quoi: 'revenir', v: confirme })) setConfirme(null); }}>{tr('ep.revenirOui')}</button>
              <button type="button" className="sb-lien" style={{ minHeight: 44 }} onClick={() => setConfirme(null)}>{tr('ep.annuler')}</button>
            </>
          ) : versionRetour ? (
            <button type="button" className="sb-touche" disabled={envoi} style={{ minHeight: 44 }} data-ep-revenir={versionRetour} onClick={() => setConfirme(versionRetour)}>{tr('ep.revenir', { v: court(versionRetour) })}</button>
          ) : (
            <p style={S.muet} data-ep-sans-archive="">{archives === null ? '—' : tr('ep.pasDArchive')}</p>
          )}
        </div>
      </div>

      <h4 style={S.sousTitre}>{tr('ep.pannes')}</h4>
      <div style={S.carte} data-ep-pannes={p.etat || 'pas-su'} data-ep-pannes-n={p.etat === 'lu' ? p.groupes.length : ''}>
        {p.etat === 'migration-070' ? <p style={{ ...S.muet, padding: '12px 0' }}>{tr('ep.migration')}</p>
          : p.etat !== 'lu' ? <p style={{ ...S.muet, padding: '12px 0' }}>{tr('ep.pasSu')}</p>
          : !p.groupes.length ? <p style={{ ...S.muet, padding: '12px 0' }}>{tr('ep.aucunePanne')}</p>
          : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
              {p.groupes.map((g, i) => (
                <li key={[g.fonction, g.version, g.type, g.champ].join('|')} style={{ ...S.rangee, display: 'block', ...(i === p.groupes.length - 1 ? { borderBottom: 0 } : null) }} data-ep-panne={g.fonction} data-ep-panne-vendeurs={g.vendeurs}>
                  <p style={S.nom}>{nomF(g.fonction)} · {TYPES_PANNE.includes(g.type) ? tr('ep.type.' + g.type) : g.type}</p>
                  <p style={S.muet}>{tr('ep.panneLigne', { vendeurs: g.vendeurs, n: g.n, v: court(g.version) })} · {quand(g.dernier)}</p>
                  {g.champ ? <p style={{ ...S.muet, overflowWrap: 'anywhere' }}>{tr('ep.panneChamp', { champ: g.champ })}</p> : null}
                </li>
              ))}
            </ul>
          )}
      </div>

      {e.journal.length ? (
        <details style={{ marginTop: 8 }} data-ep-journal={e.journal.length}>
          <summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('ep.journal', { n: e.journal.length })}</summary>
          <ul style={{ ...S.muet, margin: 0, padding: '0 0 0 18px' }}>
            {[...e.journal].reverse().map((x, i) => (
              <li key={`${x.at}-${x.quoi}-${x.f || ''}-${x.v || ''}`}>{quand(x.at)} · {QUOI_JOURNAL.includes(x.quoi) ? tr('ep.j.' + x.quoi, { f: nomF(x.f), v: court(x.v) }) : x.quoi}{x.raison ? ` · ${x.raison}` : ''}</li>
            ))}
          </ul>
        </details>
      ) : null}
      <details style={{ marginTop: 4 }}>
        <summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', color: 'var(--vrm-accent)' }}>{tr('ep.pourquoi')}</summary>
        <p style={S.muet}>{tr('ep.pourquoiTexte')}</p>
        {d.signee ? null : <p style={{ ...S.muet, marginTop: 4 }} data-ep-non-signee="">{tr('ep.nonSignee')}</p>}
      </details>
    </section>
  );
}
export default BlocExtension;
