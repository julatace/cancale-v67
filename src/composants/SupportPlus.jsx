// ═══════════════════════════════════════════════════════════════════════════
// LE SUPPORT, SUITE — L'APP (24 déc., propositions 55-59, 75, 100 validées par Julien)
// ═══════════════════════════════════════════════════════════════════════════
// · `FichesSuggerees` (57) : pendant qu'il écrit, la fiche d'aide qui répond déjà (mots fermés, `chercherAide`, sans IA).
// · `DelaiAide` (56) : « Réponse sous 24 h, 48 h le week-end », puis « attendue avant … » (src/supportRegle.js).
// · `MesDemandesAide` (55) : SES demandes et les réponses de VRM, lues au serveur (`vue=miennes`, sceaux vérifiés).
// · `AccesSupportClient` (75) : il ouvre au support 30 min de LECTURE SEULE, voit le journal, ferme quand il veut.
// · `RepondreDemandeAide` (55, 58, 59) : la réponse de Julien dans VRM, ses réponses types, la traduction (Chrome, local).
// · `AccesSupportProprio` (75) : les accès ouverts ; les données du client en lecture seule, chaque lecture journalisée.
// · `BoiteIdees` (100) : proposer, voter ; le propriétaire pose un statut.
// Trois états partout (§5) : undefined en cours · null pas su · valeur lue.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { BoutonBase } from './Bouton.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { chercherAide, fichesPour, emmener } from '../aideFiches.js';
import { sitesPasProposes } from '../sitesProposes.js';   // (27 déc., Julien) seuls les sites proposés
import { delaiReponse, DELAI_SEMAINE_H, DELAI_WEEKEND_H, REPONSES_TYPES, IDEE_MAX, STATUTS_IDEE } from '../supportRegle.js';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45 },
  carte: { background: 'var(--vrm-surface)', border: '1px solid var(--vrm-line)', borderRadius: 12 },
  texte: { margin: 0, fontSize: 15, lineHeight: 1.45, color: 'var(--vrm-ink)', whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' },
  champ: { width: '100%', boxSizing: 'border-box', resize: 'vertical', fontSize: 16, lineHeight: 1.4, padding: '10px 12px', borderRadius: 12, border: '1px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)', fontFamily: 'inherit' },
};
const quand = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
const heureDe = (iso) => { try { return new Date(iso).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };
const fetchOk = () => (typeof fetch === 'function' ? fetch : null);
async function appel(fetcher, entetes, url, corps) {
  try {
    const r = await fetcher(url, corps ? { method: 'POST', headers: { 'Content-Type': 'application/json', ...(entetes ? entetes() : {}) }, body: JSON.stringify(corps) } : { headers: entetes ? entetes() : {}, cache: 'no-store' });
    const j = await r.json().catch(() => null);
    return { status: r.status, j: r.ok && j && j.ok === true ? j : null, brut: j };
  } catch (_) { return { status: 0, j: null, brut: null }; }
}
function Pourquoi({ children }) {
  return <details style={{ marginTop: 6 }}><summary style={{ ...S.muet, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('sup.pourquoi')}</summary><p style={{ ...S.muet, margin: '0 0 8px' }}>{children}</p></details>;
}

// ── 56 · LE DÉLAI ───────────────────────────────────────────────────────────
export function DelaiAide({ at = null, maintenant = Date.now() }) {
  if (!at) return <p style={{ ...S.muet, margin: '6px 2px 0' }} data-support-delai="avant">{tr('sup.delai.avant', { s: DELAI_SEMAINE_H, w: DELAI_WEEKEND_H })}</p>;
  const d = delaiReponse(at);
  if (!d) return null;
  const passe = Date.parse(d.avant) < maintenant;
  return <p style={{ ...S.muet, margin: '6px 2px 0' }} data-support-delai={passe ? 'depasse' : d.heures}>{passe ? tr('sup.delai.depasse') : tr('sup.delai.accuse', { date: quand(d.avant) })}</p>;
}

// ── 57 · LA FICHE QUI RÉPOND DÉJÀ ───────────────────────────────────────────
let AIDE_LANGUES = null;
export function FichesSuggerees({ texte, onAller, vend = null, mode = 'complet' }) {
  const langue = useLangue();
  const [, maj] = React.useState(0);
  React.useEffect(() => {
    if (langue === 'fr' || AIDE_LANGUES) return undefined;
    let vivant = true;
    import('../i18n/aideContenu.js').then((m) => { AIDE_LANGUES = m.AIDE_TRADUITE; if (vivant) maj((n) => n + 1); }).catch(() => {});
    return () => { vivant = false; };
  }, [langue]);
  const tx = (fr) => (langue !== 'fr' && AIDE_LANGUES && AIDE_LANGUES[langue] && AIDE_LANGUES[langue][fr]) || fr;
  const fiches = React.useMemo(() => fichesPour({ vend, mode, fermes: sitesPasProposes() }), [vend, mode]);
  // Trois mots au moins, et seulement les fiches qui contiennent TOUS ses mots (jamais une approximation).
  const trouvees = React.useMemo(() => (String(texte || '').trim().split(/\s+/).length < 3 ? [] : chercherAide(fiches, texte, { max: 2 }).filter((f) => !f.approx)), [fiches, texte]);
  if (!trouvees.length) return null;
  return (
    <section data-support-fiches={trouvees.length} aria-live="polite" style={{ ...S.carte, padding: '8px 12px', margin: '4px 0 12px' }}>
      <h3 style={{ fontSize: 13, fontWeight: 600, color: 'var(--vrm-muted)', margin: '2px 0 4px' }}>{tr('sup.fiches.titre')}</h3>
      {trouvees.map((f) => (
        <button key={f.id} type="button" className="sb-lien" data-support-fiche={f.id} onClick={() => { if (onAller) onAller(); emmener(f); }}
          style={{ display: 'flex', width: '100%', minHeight: 44, alignItems: 'center', justifyContent: 'space-between', gap: 10, textAlign: 'left', background: 'none', border: 0, padding: '4px 0', color: 'var(--vrm-ink)', fontSize: 15, cursor: 'pointer' }}>
          <span>{tx(f.q)}</span><span style={{ ...S.muet, flex: '0 0 auto' }}>{tr('sup.fiches.voir')}</span>
        </button>
      ))}
    </section>
  );
}

// ── 55 · MES DEMANDES ───────────────────────────────────────────────────────
export function MesDemandesAide({ entetes, Bouton = BoutonBase, fetcher = fetchOk() }) {
  const [liste, setListe] = React.useState(undefined);
  const lire = React.useCallback(async () => {
    setListe(undefined);
    const { j } = await appel(fetcher, entetes, '/api/compte?mode=aide&vue=miennes');
    setListe(j && Array.isArray(j.demandes) ? j.demandes : null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  return (
    <div style={{ padding: '4px 16px 12px', display: 'grid', gap: 12 }} data-mes-demandes={liste === undefined ? 'lecture' : liste === null ? 'pas-su' : liste.length}>
      {liste === undefined ? <p style={S.muet}>{tr('sup.mes.lecture')}</p>
        : liste === null ? <p style={S.muet}>{tr('sup.mes.pasSu')} <button type="button" className="sb-lien" onClick={lire} style={{ minHeight: 44 }}>{tr('sup.reessayer')}</button></p>
          : liste.length === 0 ? <p style={S.muet}>{tr('sup.mes.vide')}</p> : (
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
              {liste.map((d) => (
                <li key={d.id} data-ma-demande={d.id} data-ma-demande-repondue={d.reponses.length ? '1' : '0'} style={{ ...S.carte, padding: '12px 14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' }}>
                    <b style={{ fontSize: 13, color: 'var(--vrm-ink)' }}>{d.reponses.length ? tr('sup.mes.repondu') : tr('sup.mes.attente')}</b>
                    <span style={{ ...S.muet, flex: '0 0 auto' }}>{quand(d.at)}</span>
                  </div>
                  <p style={{ ...S.texte, margin: '6px 0 0' }}>{d.texte}</p>
                  {d.reponses.length ? d.reponses.map((r) => (
                    <div key={r.at} data-ma-reponse="" style={{ marginTop: 10, paddingLeft: 12, borderLeft: '3px solid var(--vrm-line)' }}>
                      <p style={{ ...S.muet, margin: '0 0 2px' }}>{tr('sup.mes.reponseVrm')} · {quand(r.at)}</p>
                      <p style={S.texte}>{r.texte}</p>
                    </div>
                  )) : <DelaiAide at={d.at}/>}
                </li>
              ))}
            </ul>
          )}
      <AccesSupportClient entetes={entetes} Bouton={Bouton} fetcher={fetcher}/>
    </div>
  );
}

// ── 75 · L'ACCÈS DU SUPPORT, CÔTÉ CLIENT ────────────────────────────────────
const ligneJournal = (e) => (e.quoi === 'ligne' ? tr('sup.j.ligne', { id: e.id || '—' }) : tr('sup.j.' + (['ouvert', 'ferme', 'liste'].includes(e.quoi) ? e.quoi : 'liste')));
export function AccesSupportClient({ entetes, Bouton = BoutonBase, fetcher = fetchOk() }) {
  const [etat, setEtat] = React.useState(undefined);
  const [confirmer, setConfirmer] = React.useState(false);
  const [occupe, setOccupe] = React.useState(false);
  const [msg, setMsg] = React.useState('');
  const lire = React.useCallback(async () => { const { j } = await appel(fetcher, entetes, '/api/compte?mode=aide&vue=mon-acces'); setEtat(j || null); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  // Ouvert : relu chaque minute (le journal se remplit pendant que le support lit ; la fin arrive seule).
  React.useEffect(() => { if (!etat || !etat.ouvert) return undefined; const t = setInterval(lire, 60000); return () => clearInterval(t); }, [etat && etat.ouvert, lire]);   // eslint-disable-line react-hooks/exhaustive-deps
  const agir = async (action) => {
    setOccupe(true); setMsg('');
    const { j } = await appel(fetcher, entetes, '/api/compte?mode=aide', { action });
    if (j) { setEtat(j); setConfirmer(false); } else setMsg(tr('sup.acces.pasFait'));
    setOccupe(false);
  };
  if (etat === undefined) return null;
  if (etat === null) return <p style={S.muet} data-acces-support="pas-su">{tr('sup.acces.pasSu')}</p>;
  return (
    <section data-acces-support={etat.ouvert ? 'ouvert' : 'ferme'} style={{ ...S.carte, padding: '12px 14px' }}>
      <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 2px', color: 'var(--vrm-ink)' }}>{tr('sup.acces.titre')}</h3>
      <p style={{ ...S.muet, margin: 0 }}>{etat.ouvert ? tr('sup.acces.ouvertJusqu', { heure: heureDe(etat.finLe) }) : tr('sup.acces.explique')}</p>
      <Pourquoi>{tr('sup.acces.pourquoi')}</Pourquoi>
      {msg ? <p role="alert" style={{ ...S.muet, color: 'var(--vrm-ink)' }}>{msg}</p> : null}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
        {etat.ouvert
          ? <Bouton variante="secondaire" occupe={occupe} onClick={() => agir('acces-fermer')} data-acces-fermer="">{tr('sup.acces.fermer')}</Bouton>
          : confirmer
            ? <><Bouton variante="primaire" occupe={occupe} onClick={() => agir('acces-ouvrir')} data-acces-confirmer="">{tr('sup.acces.confirmer')}</Bouton><Bouton variante="discret" onClick={() => setConfirmer(false)}>{tr('sup.acces.annuler')}</Bouton></>
            : <Bouton variante="secondaire" onClick={() => setConfirmer(true)} data-acces-ouvrir="">{tr('sup.acces.ouvrir')}</Bouton>}
      </div>
      <h4 style={{ fontSize: 13, fontWeight: 600, color: 'var(--vrm-muted)', margin: '12px 0 4px' }}>{tr('sup.acces.journal')}</h4>
      {etat.journal && etat.journal.length ? (
        <ol data-acces-journal={etat.journal.length} style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 2 }}>
          {etat.journal.slice(0, 30).map((e, i) => <li key={e.at + i} data-journal-quoi={e.quoi} style={{ fontSize: 13, color: 'var(--vrm-ink)' }}>{quand(e.at)} · {ligneJournal(e)}</li>)}
        </ol>
      ) : <p style={{ ...S.muet, margin: 0 }} data-acces-journal="0">{tr('sup.acces.journalVide')}</p>}
    </section>
  );
}

// ── 55 · 58 · 59 · LA RÉPONSE DE JULIEN ─────────────────────────────────────
// La traduction de SA réponse dans la langue du client : le traducteur intégré à Chrome (window.Translator), local, sans clé.
async function traduireLocal(texte, vers) {
  try {
    if (!window.Translator || typeof window.Translator.create !== 'function') return null;
    if ((await window.Translator.availability({ sourceLanguage: 'fr', targetLanguage: vers })) === 'unavailable') return null;
    const t = await window.Translator.create({ sourceLanguage: 'fr', targetLanguage: vers });
    const out = await t.translate(String(texte)); try { if (t.destroy) t.destroy(); } catch (_) {}
    return out && String(out).trim() ? String(out) : null;
  } catch (_) { return null; }
}
export function RepondreDemandeAide({ d, entetes, Bouton = BoutonBase, fetcher = fetchOk(), onRepondu = null }) {
  const [texte, setTexte] = React.useState('');
  const [etat, setEtat] = React.useState('');   // '' · envoi · envoyee · ko · trad · tradko
  const reponses = Array.isArray(d.reponses) ? d.reponses : [];
  const langue = d.langue && d.langue !== 'fr' ? d.langue : null;
  const envoyer = async () => {
    if (!texte.trim() || etat === 'envoi') return;
    setEtat('envoi');
    const { j } = await appel(fetcher, entetes, '/api/compte?mode=aide', { action: 'repondre', de: d.de, id: d.id, texte });
    if (j) { setEtat('envoyee'); if (onRepondu) onRepondu(d, { texte: texte.trim(), at: j.at }); setTexte(''); } else setEtat('ko');
  };
  const traduire = async () => { setEtat('trad'); const t = await traduireLocal(texte, langue); if (t) { setTexte(t); setEtat(''); } else setEtat('tradko'); };
  return (
    <div data-repondre-demande={d.id} style={{ marginTop: 10 }}>
      {reponses.map((r) => (
        <div key={r.at} data-demande-reponse="" style={{ margin: '0 0 8px', paddingLeft: 12, borderLeft: '3px solid var(--vrm-line)' }}>
          <p style={{ ...S.muet, margin: '0 0 2px' }}>{tr('sup.rep.deja')} · {quand(r.at)}</p>
          <p style={S.texte}>{r.texte}</p>
        </div>
      ))}
      <details>
        <summary style={{ minHeight: 44, display: 'flex', alignItems: 'center', cursor: 'pointer', fontSize: 15, color: 'var(--vrm-ink)' }} data-repondre-ouvrir={d.id}>{tr('sup.rep.titre')}</summary>
        <div role="group" aria-label={tr('sup.rep.types')} style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '4px 0 8px' }}>
          {REPONSES_TYPES.map((k) => <Bouton key={k} variante="discret" taille="petit" onClick={() => setTexte(tr('sup.rt.' + k + '.texte'))} data-reponse-type={k}>{tr('sup.rt.' + k + '.titre')}</Bouton>)}
        </div>
        <textarea value={texte} onChange={(e) => { setTexte(e.target.value); if (etat === 'ko' || etat === 'envoyee') setEtat(''); }} rows={4} aria-label={tr('sup.rep.placeholder')} placeholder={tr('sup.rep.placeholder')} data-repondre-texte="" style={S.champ}/>
        {etat === 'ko' ? <p role="alert" style={{ ...S.muet, color: 'var(--vrm-ink)' }}>{tr('sup.rep.pasEnvoyee')}</p> : null}
        {etat === 'tradko' ? <p role="alert" style={S.muet}>{tr('sup.rep.traduireKo')}</p> : null}
        {etat === 'envoyee' ? <p role="status" style={S.muet} data-repondre-envoyee="">{tr('sup.rep.envoyee')}</p> : null}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
          <Bouton variante="secondaire" taille="petit" occupe={etat === 'envoi'} disabled={!texte.trim()} onClick={envoyer} data-repondre-envoyer="">{tr('sup.rep.envoyer')}</Bouton>
          {langue ? <Bouton variante="discret" taille="petit" occupe={etat === 'trad'} disabled={!texte.trim()} onClick={traduire} data-repondre-traduire={langue}>{tr('sup.rep.traduire', { l: langue.toUpperCase() })}</Bouton> : null}
        </div>
      </details>
    </div>
  );
}

// ── 75 · L'ACCÈS DU SUPPORT, CÔTÉ PROPRIÉTAIRE ──────────────────────────────
export function AccesSupportProprio({ entetes, Bouton = BoutonBase, fetcher = fetchOk() }) {
  const [acces, setAcces] = React.useState(undefined);
  const [vu, setVu] = React.useState(null);        // { de, lignes } · { de, ligne, data | trop }
  const [msg, setMsg] = React.useState('');
  const [occupe, setOccupe] = React.useState('');
  const lire = React.useCallback(async () => { const { j } = await appel(fetcher, entetes, '/api/compte?mode=aide&vue=acces'); setAcces(j && Array.isArray(j.acces) ? j.acces : null); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const ouvrir = async (de, ligne = null) => {
    setOccupe(ligne || de); setMsg('');
    const { j, status } = await appel(fetcher, entetes, '/api/compte?mode=aide&vue=lire&de=' + encodeURIComponent(de) + (ligne ? '&ligne=' + encodeURIComponent(ligne) : ''));
    setOccupe('');
    if (j) { setVu(ligne ? { de, ligne, data: j.data, trop: j.trop ? j.taille : 0, lignes: vu && vu.lignes } : { de, lignes: j.lignes }); return; }
    setMsg(status === 403 ? tr('sup.pr.ferme') : tr('sup.pr.pasLu'));
    if (status === 403) { setVu(null); lire(); }
  };
  if (acces === undefined) return null;
  if (acces === null) return <p style={S.muet} data-acces-proprio="pas-su">{tr('sup.pr.pasLu')}</p>;
  return (
    <section data-acces-proprio={acces.length} style={{ ...S.carte, padding: '12px 14px', marginBottom: 12 }}>
      <h3 style={{ fontSize: 15, fontWeight: 600, margin: '0 0 4px', color: 'var(--vrm-ink)' }}>{tr('sup.pr.titre')}</h3>
      <p style={{ ...S.muet, margin: '0 0 6px' }}>{tr('sup.pr.lectureSeule')}</p>
      {msg ? <p role="alert" style={{ ...S.muet, color: 'var(--vrm-ink)' }}>{msg}</p> : null}
      {!acces.length ? <p style={{ ...S.muet, margin: 0 }}>{tr('sup.pr.aucun')}</p> : null}
      {!vu ? acces.map((a) => (
        <div key={a.de} data-acces-client={a.de} style={{ display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', padding: '6px 0', borderTop: '1px solid var(--vrm-line)' }}>
          <span style={{ fontSize: 15, color: 'var(--vrm-ink)', overflowWrap: 'anywhere' }}>{a.adresse || a.de.slice(0, 8)} <span style={S.muet}>· {tr('sup.pr.jusqua', { heure: heureDe(a.finLe) })}</span></span>
          <Bouton variante="secondaire" taille="petit" occupe={occupe === a.de} onClick={() => ouvrir(a.de)} data-acces-voir={a.de}>{tr('sup.pr.voir')}</Bouton>
        </div>
      )) : (
        <div data-acces-vue={vu.ligne ? 'ligne' : 'liste'}>
          <Bouton variante="discret" taille="petit" onClick={() => setVu(vu.ligne ? { de: vu.de, lignes: vu.lignes } : null)} data-acces-retour="">{tr('sup.pr.retour')}</Bouton>
          {vu.ligne ? (
            vu.trop ? <p style={S.muet}>{tr('sup.pr.trop', { ko: Math.round(vu.trop / 1024) })}</p>
              : <pre data-acces-donnees={vu.ligne} style={{ ...S.carte, padding: 10, marginTop: 8, maxHeight: 420, overflow: 'auto', fontSize: 12, lineHeight: 1.4, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: 'var(--vrm-ink)' }}>{JSON.stringify(vu.data, null, 2)}</pre>
          ) : (
            <ul data-acces-lignes={(vu.lignes || []).length} style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, maxHeight: 420, overflow: 'auto' }}>
              {(vu.lignes || []).map((l) => (
                <li key={l.id} style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--vrm-line)' }}>
                  {l.lourde ? <span style={{ ...S.muet, padding: '12px 0' }}>{l.id} · {tr('sup.pr.lourde')}</span>
                    : <button type="button" className="sb-lien" onClick={() => ouvrir(vu.de, l.id)} data-acces-ligne={l.id} style={{ minHeight: 44, background: 'none', border: 0, padding: 0, textAlign: 'left', color: 'var(--vrm-ink)', fontSize: 14, cursor: 'pointer', overflowWrap: 'anywhere' }}>{l.id}</button>}
                  <span style={{ ...S.muet, flex: '0 0 auto' }}>{l.n != null ? l.n : ''}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

// ── 100 · LA BOÎTE À IDÉES ──────────────────────────────────────────────────
const RAISONS_IDEE = { jour: 'sup.id.refusJour', texte: 'sup.id.refusTexte', 'compte-recent': 'sup.id.refusRecent', 'trop-vite': 'sup.id.refusVite' };
export function BoiteIdees({ entetes, Bouton = BoutonBase, fetcher = fetchOk() }) {
  const [etat, setEtat] = React.useState(undefined);   // { idees, proprietaire }
  const [texte, setTexte] = React.useState('');
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const lire = React.useCallback(async () => { const { j } = await appel(fetcher, entetes, '/api/compte?mode=idees'); setEtat(j && Array.isArray(j.idees) ? j : null); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const agir = async (corps, cle) => {
    setOccupe(cle); setMsg('');
    const { j, brut } = await appel(fetcher, entetes, '/api/compte?mode=idees', corps);
    setOccupe('');
    if (j) { setEtat(j); if (corps.action === 'proposer') setTexte(''); return; }
    setMsg(tr(RAISONS_IDEE[brut && brut.raison] || 'sup.id.refus'));
  };
  if (etat === undefined) return <p style={{ ...S.muet, padding: '4px 16px' }}>{tr('sup.id.lecture')}</p>;
  if (etat === null) return <p style={{ ...S.muet, padding: '4px 16px' }} data-boite-idees="pas-su">{tr('sup.id.pasSu')} <button type="button" className="sb-lien" onClick={lire} style={{ minHeight: 44 }}>{tr('sup.reessayer')}</button></p>;
  return (
    <div data-boite-idees={etat.idees.length} style={{ padding: '4px 16px 12px', display: 'grid', gap: 10 }}>
      <form onSubmit={(e) => { e.preventDefault(); if (texte.trim()) agir({ action: 'proposer', texte }, 'proposer'); }} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
        <input value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={IDEE_MAX} aria-label={tr('sup.id.placeholder')} placeholder={tr('sup.id.placeholder')} data-idee-texte="" style={{ ...S.champ, flex: '1 1 220px', minHeight: 44 }}/>
        <Bouton variante="primaire" type="submit" occupe={occupe === 'proposer'} disabled={!texte.trim()} data-idee-proposer="">{tr('sup.id.proposer')}</Bouton>
      </form>
      {msg ? <p role="alert" style={{ ...S.muet, color: 'var(--vrm-ink)', margin: 0 }}>{msg}</p> : null}
      {!etat.idees.length ? <p style={S.muet}>{tr('sup.id.vide')}</p> : (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
          {etat.idees.map((i) => (
            <li key={i.id} data-idee={i.id} data-idee-votes={i.votes} style={{ ...S.carte, padding: '10px 12px', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
              <Bouton variante={i.jaiVote ? 'secondaire' : 'discret'} taille="petit" occupe={occupe === 'v' + i.id} onClick={() => agir({ action: 'voter', id: i.id, vote: !i.jaiVote }, 'v' + i.id)}
                aria-pressed={i.jaiVote} aria-label={tr('sup.id.voterAria', { n: i.votes })} data-idee-voter={i.jaiVote ? '1' : '0'} style={{ minWidth: 56, flex: '0 0 auto' }}>
                ▲ {i.votes}
              </Bouton>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={S.texte}>{i.texte}</p>
                <p style={{ ...S.muet, margin: '2px 0 0' }}>
                  {i.statut ? <b data-idee-statut={i.statut} style={{ color: 'var(--vrm-ink)' }}>{tr('sup.id.st.' + i.statut)} · </b> : null}
                  {i.mienne ? tr('sup.id.mienne') + ' · ' : ''}{quand(i.at)}
                </p>
                {(etat.proprietaire || i.mienne) ? (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                    {etat.proprietaire ? (
                      <select value={i.statut} onChange={(e) => agir({ action: 'statut', id: i.id, statut: e.target.value }, 's' + i.id)} aria-label={tr('sup.id.statut')} data-idee-statut-choix={i.id} style={{ ...S.champ, width: 'auto', minHeight: 44, padding: '6px 10px' }}>
                        {STATUTS_IDEE.map((s) => <option key={s || 'aucun'} value={s}>{tr('sup.id.st.' + (s || 'aucun'))}</option>)}
                      </select>
                    ) : null}
                    <Bouton variante="discret" taille="petit" occupe={occupe === 'r' + i.id} onClick={() => agir({ action: 'retirer', id: i.id }, 'r' + i.id)} data-idee-retirer={i.id}>{tr('sup.id.retirer')}</Bouton>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
