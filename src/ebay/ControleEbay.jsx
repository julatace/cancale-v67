// ════════════════════════════════════════════════════════════════════════════
// LE CONTRÔLE eBAY, À L'ÉCRAN (28 déc. 2026, lot v18-ebay2) — les règles : src/ebay/controleEbay.js.
//   • `BilanPhotosEbay`        avant l'envoi : « 14 photos sur 14 vont partir », les vignettes DANS L'ORDRE ;
//   • `PhotosApresPublication` après : les photos RELUES chez eBay (une lecture) ; il en manque ⇒ UN toucher les renvoie ;
//   • `AspectsAvantEnvoi`      les caractéristiques obligatoires qui manquent, toutes nommées ;
//   • `DifferencesVintedEbay`  Vinted et eBay différents, une correction par toucher, dans SON sens, jamais seule ;
//   • `PretsEbay`              « 7 prêts sur 12 » + « Publier les 7 prêts » (le geste de la liste des brouillons).
// Sobre : cadres fins, coins carrés, l'accent teal rare, rien ne bouge au chargement ; une phrase visible, le reste
// sous « Pourquoi ? ». Toute écriture part d'un onClick (aucun effet n'écrit : `audit-v18-ebay-qualite`).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Feuille, Pourquoi } from '../natif/index.js';
import { planRenvoiPhotos, corpsRenvoi, differencesVintedEbay, correctionDe, POINTS_COMPLETUDE } from './controleEbay.js';
import { agirMaintenant, envoyerGeste } from '../agir/porte.js';
import './controle-ebay.css';

const eur = (n) => (n == null || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString(localeCourante(), { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2 }));

// ── a. avant l'envoi ────────────────────────────────────────────────────────────────────────────────────────────────
// `compact` (le formulaire) : les vignettes numérotées SONT la rangée qu'il modifie dessous et le compte est dans le titre du
// bloc — ici seulement la ligne du manque et ses deux gestes (rien quand tout part).
export function BilanPhotosEbay({ bilan, onRelire = null, onChoisir = null, relireEnCours = false, compact = false, plafond = 0 }) {
  if (!bilan) return null;
  const { cle, n, total, manque } = bilan;
  if (compact && cle !== 'manque' && cle !== 'pas-su') return null;
  const titre = cle === 'aucune' ? tr('ebq.photos.aucune')
    : cle === 'manque' ? tr(manque === 1 ? 'ebq.photos.manque.un' : 'ebq.photos.manque', { n: String(manque) })
    : cle === 'choisi' ? tr('ebq.photos.choisi', { n: String(n), total: String(total) })
    : cle === 'pas-su' ? tr('ebq.photos.vontPasSu', { n: String(n) })
    : tr(n === 1 ? 'ebq.photos.vont.un' : 'ebq.photos.vont', { n: String(n), total: String(total) });
  return (
    <div className="ebc-cadre" data-ebay-bilan-photos={cle} data-n={n} data-total={total == null ? '' : total} data-bloque={bilan.bloque ? '1' : '0'}>
      <div className="ebc-tete">
        <span className={'ebc-titre' + (bilan.bloque ? ' est-geste' : '')}>{titre}</span>
        {!compact && (cle === 'manque' || cle === 'complet' || cle === 'choisi') ? <span className="ebc-compte" data-ebc-compte="">{n}/{total}</span> : null}
      </div>
      {n > 0 && !compact ? (
        <ol className="ebc-vignettes" aria-label={titre} data-ebc-ordre="">
          {bilan.photos.map((u, i) => (
            <li key={u + i} className="ebc-vignette" data-ebc-photo={i + 1}>
              <img src={u} alt={tr('ebq.photo.n', { n: String(i + 1) })} loading="lazy" decoding="async" width="48" height="48"/>
              <span className="ebc-rang" aria-hidden="true">{i + 1}</span>
            </li>
          ))}
        </ol>
      ) : null}
      {cle === 'manque' ? (
        <>
          <div className="ebc-gestes">
            {onRelire ? <button type="button" className="sb-touche ebc-touche" data-ebc-relire="" disabled={relireEnCours} onClick={onRelire}>{tr('ebq.photos.relire')}</button> : null}
            {onChoisir && n > 0 ? <button type="button" className="sb-touche ebc-touche" data-ebc-avec-celles={n} onClick={onChoisir}>{tr('ebq.photos.avecCelles', { n: String(n) })}</button> : null}
          </div>
          <Pourquoi libelle={tr('ebq.pourquoi')}>{tr('ebq.photos.manque.pourquoi', { n: String(n), total: String(total) })}{compact && plafond ? ' ' + tr('ebq.photos.max', { max: String(plafond) }) : ''}</Pourquoi>
        </>
      ) : cle === 'pas-su' ? <Pourquoi libelle={tr('ebq.pourquoi')}>{tr('ebq.photos.pasSu.pourquoi')}</Pourquoi> : null}
    </div>
  );
}

// ── b. après l'envoi ────────────────────────────────────────────────────────────────────────────────────────────────
// La LECTURE (`photoslues`) part une fois à l'affichage — une lecture de SES données, permise ; le RENVOI part de SON toucher.
export function PhotosApresPublication({ itemId, voulues = [], envoyees = null, appel, corpsCompte = null, onRenvoi = null }) {
  const [lues, setLues] = React.useState(undefined);   // undefined en cours · null pas su · [adresses]
  const [renvoi, setRenvoi] = React.useState(null);    // null · 'envoi' · { ok, n } · { err }
  const cleCorps = JSON.stringify(corpsCompte && typeof corpsCompte === 'object' ? corpsCompte : {});   // un objet neuf à chaque rendu : la clé, pas l'objet
  const corps = React.useMemo(() => { try { return JSON.parse(cleCorps); } catch (_) { return {}; } }, [cleCorps]);
  const relire = React.useCallback(async () => {
    if (!appel || !itemId) { setLues(null); return; }
    setLues(undefined);
    try { const { j } = await appel({ action: 'photoslues', itemId: String(itemId), ...corps }); setLues(j && j.ok && Array.isArray(j.photos) ? j.photos : null); }
    catch (_) { setLues(null); }
  }, [appel, itemId, corps]);
  React.useEffect(() => { relire(); }, [relire]);
  // (29 déc., revue eBay) « Renvoyer » devient LE plein du bloc : l'écran qui l'accueille met le sien en touche (un plein par écran).
  const proposeRenvoi = !!itemId && Array.isArray(lues) && (planRenvoiPhotos({ voulues, envoyees, lues }) || {}).cle === 'renvoyer';
  React.useEffect(() => { if (typeof onRenvoi === 'function') onRenvoi(proposeRenvoi); }, [proposeRenvoi]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!itemId) return null;
  const plan = lues === undefined || lues === null ? null : planRenvoiPhotos({ voulues, envoyees, lues });
  const total = Array.isArray(voulues) ? voulues.length : 0;
  const renvoyer = async () => {
    const c = corpsRenvoi(plan, itemId);
    if (!c || !appel) return;
    setRenvoi('envoi');
    try {
      const { j } = await appel({ ...c, ...corps });
      if (j && j.ok) { setRenvoi({ ok: true, n: j.n }); relire(); } else setRenvoi({ err: (j && j.error) || '—' });
    } catch (_) { setRenvoi({ err: '—' }); }
  };
  const etat = lues === undefined ? 'lecture' : lues === null ? 'pas-su' : plan ? plan.cle : 'pas-su';
  return (
    <div className="ebc-cadre" data-ebay-photos-apres={etat} data-lues={Array.isArray(lues) ? lues.length : ''} data-voulues={total}>
      <div className="ebc-tete">
        <span className={'ebc-titre' + (etat === 'renvoyer' || etat === 'pas-su-lesquelles' ? ' est-geste' : '')}>
          {etat === 'lecture' ? tr('ebq.apres.lecture') : etat === 'pas-su' ? tr('ebq.apres.pasSu') : tr('ebq.apres.sur', { n: String(lues.length), total: String(Math.max(total, lues.length)) })}
        </span>
      </div>
      {etat === 'renvoyer' ? (
        <div className="ebc-gestes">
          <button type="button" className="ebc-touche est-plein" data-ebc-renvoyer={plan.manquantes.length} disabled={renvoi === 'envoi'} onClick={renvoyer}>
            {renvoi === 'envoi' ? tr('ebq.apres.envoi') : tr('ebq.apres.renvoyer')}
          </button>
        </div>
      ) : null}
      {etat === 'pas-su-lesquelles' ? (<>
        <div className="ebc-ligne est-geste" data-ebc-pas-su-lesquelles="">{tr('ebq.apres.pasSuLesquelles')}</div>
        <Pourquoi libelle={tr('ebq.pourquoi')}>{tr('ebq.apres.pasSuLesquelles.pourquoi')}</Pourquoi>
      </>) : null}
      {renvoi && renvoi.err ? <div className="ebc-ligne est-geste" role="status" data-ebc-renvoi-echec="">{tr('ebq.apres.echec', { raison: renvoi.err })}</div> : null}
    </div>
  );
}

// ── d. les caractéristiques obligatoires ──────────────────────────────────────────────────────────────────────────────
export function AspectsAvantEnvoi({ controle }) {
  if (!controle || !controle.requis) return null;
  if (!controle.manquent.length) return <div className="ebc-ligne" data-ebay-aspects-avant="ok">{tr('ebq.asp.ok')}</div>;
  return (
    <div className="ebc-cadre est-geste" data-ebay-aspects-avant="manque" data-n={controle.manquent.length} data-noms={controle.manquent.join('|')}>
      <div className="ebc-titre est-geste">{tr('ebq.asp.manquent', { liste: controle.manquent.join(', ') })}</div>
      <Pourquoi libelle={tr('ebq.pourquoi')}>{tr('ebq.asp.pourquoi')}</Pourquoi>
    </div>
  );
}

// ── e. les brouillons prêts ───────────────────────────────────────────────────────────────────────────────────────
// (29 déc., revue) `secondaire` : un autre plein est à l'écran (le planificateur, le formulaire à l'ordinateur) ⇒ touche à filet.
export function PretsEbay({ plan, total, onPublier, occupe = false, connecte = true, secondaire = false }) {
  if (!plan || !total) return null;
  const n = plan.lot.length;
  return (
    <div className="ebc-prets" data-ebay-prets={plan.prets.length} data-lot={n} data-plafond={plan.plafond} data-raison={plan.raison || ''}>
      <div className="ebc-tete">
        <span className="ebc-titre">{plan.prets.length ? tr('ebq.br.prets', { n: String(plan.prets.length), total: String(total) }) : tr('ebq.br.aucunPret')}</span>
        {plan.raison === 'quota' ? <span className="ebc-note est-geste">{tr('ebq.br.quota')}</span>
          : plan.raison ? <span className="ebc-note">{tr('ebq.br.plafond', { n: String(plan.plafond) })}</span> : null}
        <Pourquoi libelle={tr('ebq.pourquoi')}>{tr('ebq.br.pourquoi')}</Pourquoi>
      </div>
      {n > 0 ? (
        <button type="button" className={secondaire ? 'ebc-touche ebc-large' : 'ebc-touche est-plein ebc-large'} data-ebay-publier-prets={n} data-plein={secondaire ? 'non' : 'oui'} disabled={occupe || !connecte} onClick={() => onPublier && onPublier(plan.lot)}>
          {n === plan.prets.length ? tr('ebq.br.publierLesPrets') : tr('ebq.br.publierPrets', { n: String(n) })}   {/* (29 déc.) le nombre une fois : dans le titre, sauf si la limite le change */}
        </button>
      ) : null}
    </div>
  );
}
// `court` : la ligne d'erreur du brouillon nomme déjà ce qui manque (« À compléter : Pointure, Couleur ») — ici le score seul, pas deux fois.
export function CompletudeBrouillon({ c, court = false }) {
  if (!c) return null;
  const noms = c.manque.filter((k) => POINTS_COMPLETUDE.includes(k)).map((k) => tr('ebq.br.point.' + k));
  return (
    <span className={'ebc-completude' + (c.complet ? ' est-pret' : '')} data-ebc-completude={c.faits + '/' + c.total} data-manque={c.manque.join('|')}>
      <span className="ebc-jauge" aria-hidden="true"><span style={{ width: c.pct + '%' }}/></span>
      <span>{c.complet || court ? tr('ebq.br.score', { f: String(c.faits), t: String(c.total) }) : tr('ebq.br.manque', { liste: noms.join(', ') })}</span>
    </span>
  );
}

// ── c. Vinted et eBay différents ───────────────────────────────────────────────────────────────────────────────────
// `articles`, `annonces`, `numDe`, `cleNum` : voir `differencesVintedEbay`. `envoyeesDe(itemId)` : les photos envoyées par
// VRM pour cette annonce (le brouillon publié), pour le renvoi des photos (b). La ligne d'entrée ouvre une feuille.
export function DifferencesVintedEbay({ articles, annonces, numDe, cleNum, appel, corpsDe = () => ({}), envoyeesDe = () => null }) {
  const [ouvert, setOuvert] = React.useState(false);
  const d = React.useMemo(() => (Array.isArray(articles) && Array.isArray(annonces) ? differencesVintedEbay({ articles, annonces, numDe, cleNum }) : null), [articles, annonces, numDe, cleNum]);
  const [issues, setIssues] = React.useState({});   // `${itemId}:${champ}` → 'envoi' · { ok } · { err } · { refus }
  if (!d || !d.lignes.length) return null;
  const nChamps = d.lignes.reduce((s, l) => s + l.champs.length, 0);
  const corriger = async (ligne, champ, sens) => {
    const k = ligne.itemId + ':' + champ;
    const art = (articles || []).find((a) => String(a.id) === ligne.articleId) || {};
    const plan = champ === 'photos' ? planRenvoiPhotos({ voulues: art.photos || [], envoyees: envoyeesDe(ligne.itemId), lues: ligne.champs.find((c) => c.champ === 'photos').ebay }) : null;
    const c = correctionDe(ligne, champ, sens, { plan });
    if (c.refus) { setIssues((o) => ({ ...o, [k]: { refus: c.refus } })); return; }
    setIssues((o) => ({ ...o, [k]: 'envoi' }));
    try {
      if (c.site === 'ebay') {
        const { j } = await appel({ ...c.corps, ...(corpsDe(ligne.itemId) || {}) });
        setIssues((o) => ({ ...o, [k]: j && j.ok ? { ok: true } : { err: (j && j.error) || '—' } }));
      } else {
        const v = agirMaintenant('vinted', c.compte, 'modifier', 'file');
        if (!v || !v.ok) { setIssues((o) => ({ ...o, [k]: { err: v && v.cle ? tr(v.cle, v.vars || {}) : '—' } })); return; }
        const r = await envoyerGeste({ site: 'vinted', compte: c.compte, geste: 'modifier', distGeste: 'modifier', args: c.args, confirme: true, num: ligne.num || '' });
        setIssues((o) => ({ ...o, [k]: r && r.ok ? { ok: true, file: true } : { err: r && r.verdict && r.verdict.cle ? tr(r.verdict.cle, r.verdict.vars || {}) : (r && r.raison) || '—' } }));
      }
    } catch (_) { setIssues((o) => ({ ...o, [k]: { err: '—' } })); }
  };
  const valeur = (champ, v) => (champ === 'prix' ? eur(v) : champ === 'photos' ? String(v) : v);
  return (
    <>
      <button type="button" className="ebc-rangee" data-ebay-differences={d.lignes.length} data-champs={nChamps} onClick={() => setOuvert(true)}>
        <span className="ebc-point" aria-hidden="true"/>
        <span className="ebc-rangee-texte">{tr('ebq.diff.ouvrir', { n: String(d.lignes.length) })}</span>
        <span className="ebc-chevron" aria-hidden="true">›</span>
      </button>
      {ouvert ? (
        <Feuille ouverte titre={tr('ebq.diff.titre')} onFermer={() => setOuvert(false)} terminer={tr('ebq.diff.fermer')} attrs={{ 'data-ebay-differences-feuille': d.lignes.length }}>
          <div className="ebc-feuille">
            <Pourquoi libelle={tr('ebq.pourquoi')}>{tr('ebq.diff.pourquoi')}</Pourquoi>
            {d.ecartees.length ? <div className="ebc-note" data-ebc-ecartees={d.ecartees.length}>{tr('ebq.diff.ecartees', { n: String(d.ecartees.length) })}</div> : null}
            {d.lignes.map((l) => (
              <section key={l.itemId} className="ebc-cadre" data-ebc-diff={l.itemId} data-par={l.par} data-num={l.num}>
                <div className="ebc-tete">
                  {l.photo ? <img className="ebc-mini" src={l.photo} alt="" loading="lazy" decoding="async" width="40" height="40"/> : null}
                  <span className="ebc-titre">{l.num ? <b className="ebc-num">N° {l.num}</b> : null} {l.titre}</span>
                </div>
                {l.champs.map((c) => {
                  const k = l.itemId + ':' + c.champ, is = issues[k];
                  return (
                    <div key={c.champ} className="ebc-champ" data-ebc-champ={c.champ}>
                      <div className="ebc-champ-nom">{tr('ebq.diff.champ.' + c.champ)}</div>
                      <div className="ebc-deux">
                        <div className="ebc-site"><span className="ebc-site-nom">Vinted</span><span className="ebc-val">{valeur(c.champ, c.vinted)}</span></div>
                        <div className="ebc-site"><span className="ebc-site-nom">eBay</span><span className="ebc-val">{valeur(c.champ, c.ebay)}</span></div>
                      </div>
                      {is && is.ok ? <div className="ebc-ligne est-fait" role="status" data-ebc-issue="fait">{is.file ? tr('ebq.diff.envoye') : tr('ebq.diff.fait')}</div>
                        : is && is.refus ? <div className="ebc-ligne est-geste" role="status" data-ebc-issue={'refus-' + is.refus}>{tr('ebq.diff.refus.' + is.refus)}</div>
                        : is && is.err ? <div className="ebc-ligne est-geste" role="status" data-ebc-issue="echec">{tr('ebq.diff.echec', { raison: is.err })}</div>
                        : (
                          <div className="ebc-gestes">
                            <button type="button" className="ebc-touche" data-ebc-corriger={k} data-sens="versEbay" disabled={is === 'envoi'} onClick={() => corriger(l, c.champ, 'versEbay')}>{tr('ebq.diff.versEbay')}</button>
                            {c.champ !== 'photos' ? <button type="button" className="ebc-touche" data-ebc-corriger={k} data-sens="versVinted" disabled={is === 'envoi'} onClick={() => corriger(l, c.champ, 'versVinted')}>{tr('ebq.diff.versVinted')}</button> : null}
                          </div>
                        )}
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        </Feuille>
      ) : null}
    </>
  );
}
