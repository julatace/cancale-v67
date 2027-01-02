"""Le paquet Orion reste la base validée sur l'appareil de Julien (5.319.0),
plus SEULEMENT ce que la base commune de l'extension a changé depuis.

Histoire (docs/passation/2026-11-05-orion-base-validee.md) : Julien a confirmé
que l'archive 5.319.0 s'installe dans Orion ; la 5.322 y a appliqué la seule
demande (popup.js) « sans créer un moteur Orion séparé qui pourrait diverger des
prochaines versions ». La première version de ce contrôle comparait membre à
membre à la 5.319 et refusait tout changement hors popup.js : elle ne pouvait
plus passer dès la 5.323 (chaque version de l'extension change background.js,
vc.js…), alors que ces changements sont ceux de la base COMMUNE, publiés
partout. (8 nov., CI verte) La règle jugée est désormais :

  1. membres de la référence + oauth-retour.js de la base commune (5.328) ;
  2. l'adaptateur Orion (`compat-orion.js`) identique octet pour octet à la
     référence, et `orion-main.js` celui du dépôt ;
  3. le manifeste Orion identique à celui de la référence, version et description
     communes exceptées, avec le seul retour OAuth sur les hôtes VRM existants
     (MV2, identifiant, permissions, autres scripts de démarrage,
     ressources : la forme que Julien a vue s'installer) ;
  4. chaque autre membre est EXACTEMENT le fichier de `vinted-sync-extension/`
     (popup.html : plus la seule balise compat-orion) — aucun changement propre
     à Orion, et un paquet régénéré d'une extension périmée est refusé ;
  5. la version du paquet est celle du manifeste de l'extension.

(11 nov.) Deux changements de la base COMMUNE, publiés partout, sont approuvés
nommément (un autre ajout reste refusé) :
  · 5.339 : `vrm-regles-achat.js` + `vinted-infos.js` sur les pages Vinted
    (infos sous ses annonces, calculette) — même bloc que la base commune ;
  · politique des hôtes : un hôte RETIRÉ de la base commune (ex.
    cancale-v67-ten.vercel.app) l'est aussi du paquet Orion. Seul un retrait
    passe : un hôte ajouté ou élargi reste refusé.
  · 5.347 (lot vocabulaire-article) : `vrm-mots.js` (« paire » / « article »)
    EN TÊTE des blocs de pages qui le portent dans la base commune, juste
    après compat-orion.js — exactement ces blocs-là, rien d'autre ne bouge.
  · 5.406 (lot extension-carte-v2) : `vrm-ui.js` (surfaces communes de
    l'extension) EN TÊTE des blocs de pages qui le portent dans la base commune,
    juste après compat-orion.js ; `vrm-action.js` (écran d'action plein) à la
    FIN du bloc des infos Vinted — exactement ces blocs-là, rien d'autre.
  · 5.410.3 (lot comme-bleam, 20 nov.) : `vrm-dressing.js` (dressing amélioré) APRÈS
    vrm-action.js à la fin du bloc des infos Vinted, et `vrm-formulaire.js` (republication
    par le formulaire de Vinted) membre du paquet, injecté par background.js
    (`chrome.scripting.executeScript`, aucun bloc du manifeste) — rien d'autre.
    (21 nov., ci-offres-panneau : ce contrôle était rouge sur main depuis la 5.410.3.)
  · 5.420.0 (21 nov., ext-5420, « bordereaux en un seul PDF ») : `pdf-lib.min.js` (pdf-lib 1.17.1, MIT, le fichier
    dist tel quel), `pdf-lib.LICENSE.txt` (ses licences) et `vrm-pdf.js` (l'assembleur) membres du paquet, injectés À LA
    DEMANDE par background.js (`chrome.scripting.executeScript`, `files`, aucun bloc du manifeste) — rien d'autre.
  · (24 nov., main-rouges-24nov : ce contrôle était rouge sur main depuis la 5.418 — chaque lot a livré son
    fichier dans la base commune ET le paquet Orion sans l'approuver ici) ajouts de la base commune, approuvés
    nommément, chacun exactement comme dans `vinted-sync-extension/manifest.json` :
      5.418 `lbc-ecrire.js` (Leboncoin par l'interface) : nouveau bloc leboncoin [lbc-ecrire.js, vrm-depot-aussi.js] ;
      5.412 `vc-ecrire.js` (Vestiaire par l'interface) + 5.424 `vrm-depot-aussi.js` : APRÈS vc-depot.js dans son bloc ;
      5.429 `vrm-depot.js` (dépôt par l'interface) : juste AVANT vrm-badge.js dans son bloc ;
      5.433 `vrm-appris.js` et 5.440 `vrm-trouver.js` : injectés À LA DEMANDE par background.js
      (`chrome.scripting.executeScript`, aucun bloc du manifeste) — rien d'autre.
  · 5.455.2 (27 nov., police du panneau) : `inter-vrm.woff2` (Inter, la police de l'app) et
    `LICENCE-Inter-OFL.txt` (sa licence) membres du paquet, chargés par `vrm-ui.js` (FontFace) — rien d'autre.
  · 5.459.0 (28 nov., Vestiaire · J'aime) : `vc-favoris-panneau.js`, À LA FIN du bloc Vestiaire (après vrm-depot-aussi.js).
  · 5.538.0 (4 déc., bordereau-ebay) : `ebay-etiquette.js`, injecté À LA DEMANDE par background.js (étiquette eBay
    déjà payée) — aucun bloc de content_scripts.
  · 5.467.0 (30 nov., vc-accepter-offre) : `vrm-appris.js` (déjà membre) puis `vc-offre-ui.js` (accepter / refuser une
    offre par la page) dans le bloc Vestiaire, APRÈS vc-ecrire.js et AVANT vrm-depot-aussi.js — rien d'autre.
  · 5.539.0 (4 déc., F7) : `vc-suppr-ui.js` (supprimer une annonce Vestiaire par la page, sur SON clic) dans le bloc
    Vestiaire, APRÈS vc-offre-ui.js et AVANT vrm-depot-aussi.js — rien d'autre.
  · 5.553.0 (5 déc., compte-restreint) : `vrm-restriction.js` (lit le bandeau « compte restreint / suspendu » de la page,
    lecture seule) à la fin du bloc des infos Vinted, APRÈS vrm-dressing.js — rien d'autre.
  · 5.557.0 (6 déc., favoris-sans-refus) : aucun membre ajouté ni retiré (background.js seulement).
  · 5.565.0 (train d'extension #1675 : achats d'un autre outil, #1635) : `tiers.html`, `tiers.js`, `tiers-forme.js`, `tiers-relais.js` —
    fichiers SEULEMENT (aucun script de contenu ni droit dans le manifeste Orion : `optional_host_permissions` retiré par
    `manifesteOrion`, le panneau dit « Ce navigateur ne sait pas le faire ») — rien d'autre.
  · 5.577.0 (7 déc., kops-tout-capter : « Tout lire » sur l'outil des comptes d'achat) : `tiers-parcours.js` — fichier
    SEULEMENT, enregistré par background.js (`chrome.scripting.registerContentScripts`) une fois le droit accordé ; aucun
    script de contenu ni droit dans le manifeste Orion — rien d'autre.
  · 5.584.0 (8 déc., bilan-lecture : « Ajouté à VRM ») : `vrm-bilan.js` (la carte et l'animation des rangées lues, ombre
    fermée, aucun clic retenu) à la fin du bloc des infos Vinted, APRÈS vrm-restriction.js ; sur l'outil des comptes d'achat,
    enregistré par background.js (`vrm-tiers-bilan`) — rien d'autre.
  · 5.594.0 (10 déc., extension-magnifique) : `vrm-accueil.js` (l'Accueil en un coup d'œil, dessin seul) et `vrm-capte.js`
    (le robot des pages, ombre fermée, hôte sans clic) dans le bloc du panneau, APRÈS vrm-depot.js et AVANT vrm-badge.js ;
    sur l'outil des comptes d'achat, enregistrés par background.js (`vrm-tiers-robot`) — rien d'autre.
  · 5.610.0 (11 déc., vestiaire-egalite) : `vc-infos.js` (la plaque N° sur les pages Vestiaire, lecture seule, aucun clic
    ni requête) À LA FIN du bloc Vestiaire, APRÈS vc-favoris-panneau.js — rien d'autre.
  · 5.666.0 (15 déc., publier-prepare-robot) : `vrm-publier.js` (la carte « À publier » du grand panneau, ombre du panneau)
    dans le bloc du panneau, APRÈS vrm-depot.js et AVANT vrm-accueil.js. Sur Orion il est livré mais muet : le petit
    panneau (5.655) ne l'ouvre pas et le fond refuse toute publication (`<robot-ordinateur-regle>`) — rien d'autre.
  · 5.743.0 (20–21 déc., train 7, visite de l'extension) : `vrm-visite.js` (la visite du robot dans la fenêtre de
    l'extension, dessin seul, ne lit que son repère `vrmVisiteExt`) — fichier SEULEMENT, chargé À LA DEMANDE par popup.js
    (`chrome.runtime.getURL`) ; aucun bloc de content_scripts, aucun droit — rien d'autre.
  · 5.754.0 (21–22 déc., train ext 9, offresplan) : `vrm-offre-site.js` (Leboncoin, Vestiaire, eBay hors offre : UNE ligne
    calme, aucune lecture de la page, aucune requête) À LA FIN des blocs Leboncoin, Vestiaire et eBay ; aucun droit — rien d'autre.
  · 5.764.0 (22 déc., train ext 14, ia-reponses) : `ia-hors-ecran.html` et `ia-hors-ecran.js` (document hors écran de l'IA de
    Chrome, ouvert par background.js SEULEMENT si `chrome.offscreen` existe ; Orion ne l'a pas : jamais ouvert) — fichiers
    SEULEMENT, aucun bloc de content_scripts ; le droit « offscreen » est retiré du manifeste Orion s'il y était — rien d'autre.
  · 5.775.0 (23 déc., ext-pratique, livré dans le train ext 16 en 5.780.0) : `pratique-popup.js` (« Prête ✓ », reste de
    l'heure et réglages dans la fenêtre de l'extension, chargé par popup.html APRÈS popup.js) — fichier SEULEMENT, aucun bloc
    de content_scripts, aucun droit — rien d'autre.
  · 5.806.0 (26 déc., refonte du panneau, décisions de Julien du 26 déc.) : les pages du grand panneau, dans SON bloc et seulement
    lui, entre vrm-publier.js et vrm-accueil.js : `vrm-vrac-regles.js`, `vrm-annonce-form.js`, `vrm-vrac.js` (créer une annonce,
    photos en vrac), `vrm-parrainage.js`, `vrm-mails-regles.js`, `vrm-mails.js` (E-mails), `vrm-pages.js`, `vrm-gestion-regles.js`,
    `vrm-gestion-mots.js`, `vrm-gestion.js` (Statistiques, Comptabilité, Stock), `vrm-cloud.js`, `vrm-offres.js` ; `vrm-tuto.js` avant
    vrm-badge.js et `vrm-taches.js` juste après ; `vrm-vrac-ia.js` : chargé par ia-hors-ecran.html SEULEMENT (absent du manifeste).
    Aucun droit ni hôte de plus dans le manifeste — rien d'autre.
"""
from pathlib import Path
import zipfile
import json
import re
root = Path(__file__).resolve().parents[2]
ext = root / 'vinted-sync-extension'
adapt = root / 'scripts' / 'extension-orion'
with zipfile.ZipFile(root/'public/VRM-Orion-reference-5.319.0.xpi') as ancien, zipfile.ZipFile(root/'public/VRM-Orion.xpi') as nouveau:
    noms = set(nouveau.namelist())
    AJOUTS_COMMUNS = [  # blocs de la base commune approuvés après la 5.319 (sans compat-orion.js)
        ['vrm-regles-achat.js', 'vinted-infos.js'],
        ['lbc-ecrire.js', 'vrm-depot-aussi.js'],  # 5.418 / 5.424 (24 nov., main-rouges-24nov)
    ]
    membres_attendus = set(ancien.namelist()) | {'oauth-retour.js'} | {n for b in AJOUTS_COMMUNS for n in b} | {'vrm-mots.js'} | {'vrm-ui.js', 'vrm-action.js'} | {'vrm-dressing.js', 'vrm-formulaire.js'} | {'pdf-lib.min.js', 'pdf-lib.LICENSE.txt', 'vrm-pdf.js'} | {'vc-ecrire.js', 'vrm-depot.js', 'vrm-appris.js', 'vrm-trouver.js'} | {'inter-vrm.woff2', 'LICENCE-Inter-OFL.txt'} | {'vc-favoris-panneau.js'} | {'vc-offre-ui.js'} | {'ebay-etiquette.js'} | {'vc-suppr-ui.js'} | {'vrm-restriction.js'} | {'tiers.html', 'tiers.js', 'tiers-forme.js', 'tiers-relais.js'} | {'tiers-parcours.js'} | {'vrm-bilan.js'} | {'vrm-accueil.js', 'vrm-capte.js'} | {'vc-infos.js'} | {'vrm-publier.js'} | {'vrm-visite.js'} | {'vrm-offre-site.js'} | {'ia-hors-ecran.html', 'ia-hors-ecran.js'}
    membres_attendus |= {'pratique-popup.js'}  # 5.775 (ext-pratique), voir la liste ci-dessus
    membres_attendus |= {'autoriser.html', 'autoriser.js'}  # 5.783 (eBay facultatif) puis 5.793 (Leboncoin, Vestiaire) : la carte « Autoriser », page de l'extension, absente du manifeste ; sans effet sur Orion (aucun droit facultatif)
    PAGES_5806 = ['vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js', 'vrm-mails-regles.js', 'vrm-mails.js', 'vrm-pages.js',
                  'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-offres.js']  # 5.806, voir la liste ci-dessus
    membres_attendus |= {*PAGES_5806, 'vrm-tuto.js', 'vrm-taches.js', 'vrm-vrac-ia.js'}
    # 5.818 (28 déc.) : `ia-chrome.html` + `ia-chrome.js` (la fenêtre où Chrome installe SON IA sur un vrai geste, page de
    # l'extension absente du manifeste, aucun droit) et `vrm-panneau-charge.js` (le panneau à la demande : ce petit fichier
    # remplace dans SON bloc les pages du panneau, injectées au premier besoin) — base commune, rien d'autre.
    membres_attendus |= {'ia-chrome.html', 'ia-chrome.js', 'vrm-panneau-charge.js'}
    # 5.821.4 (30 déc., v18-tampon) : le tampon de l'extension EST celui de l'app — `vrm-tampon-app.js` (le moteur de l'app,
    # recopié par scripts/recopier-moteur-tampon-extension.cjs), `pdf.min.js` + `pdf.worker.min.js` (pdf.js 3.11.174, celui de
    # l'app, retouché sans eval/Function/<script> par scripts/recopier-pdfjs-extension.cjs) et `pdfjs-LICENSE.txt` (sa licence),
    # injectés À LA DEMANDE avec vrm-pdf.js (`FICHIERS_PDF`, aucun bloc du manifeste) — base commune, rien d'autre.
    membres_attendus |= {'vrm-tampon-app.js', 'pdf.min.js', 'pdf.worker.min.js', 'pdfjs-LICENSE.txt'}
    # 5.823 (31 déc.) : morceaux du panneau sortis de vrm-badge.js — `vrm-badge-css.js` (ses feuilles de style), `vrm-fav-auto.js` (favoris
    # automatiques), `vrm-pilule.js` (la pastille d'activité), `vrm-relier.js` (Relier) : base commune, aucun droit. Les e-mails sont dans l'app
    # seule (Julien, 31 déc. : « pas dans l'extension ») : `vrm-mails.js` et `vrm-mails-regles.js` ne doivent plus être là.
    membres_attendus |= {'vrm-badge-css.js', 'vrm-fav-auto.js', 'vrm-pilule.js', 'vrm-relier.js'}
    membres_attendus -= {'vrm-mails.js', 'vrm-mails-regles.js'}
    # 5.824 (lot filigrane du 30 déc., réuni le 1er janv.) : le filigrane visible dessiné sur les photos qui partent, éteint par défaut ; chargé par le fond.
    membres_attendus |= {'vrm-filigrane.js'}
    # 5.828 (2 janv. 2027, « 2 bordereaux, 2 PDF, page blanche ») : `imprimer.html`, `imprimer.js` (la page d'impression de l'extension), `imprimer-app.js` et
    # `imprimer-app.css` (le dessin et les textes de l'app, recopiés par scripts/recopier-page-impression-extension.cjs) — page de l'extension, aucun droit.
    membres_attendus |= {'imprimer.html', 'imprimer.js', 'imprimer-app.js', 'imprimer-app.css'}
    BLOC_5823 = ['vrm-depot.js', 'vrm-publier.js', 'vrm-badge-css.js', 'vrm-vrac-regles.js', 'vrm-annonce-form.js', 'vrm-vrac.js', 'vrm-parrainage.js',
                 'vrm-pages.js', 'vrm-relier.js', 'vrm-gestion-regles.js', 'vrm-gestion-mots.js', 'vrm-gestion.js', 'vrm-cloud.js', 'vrm-filigrane.js', 'vrm-fav-auto.js',
                 'vrm-pilule.js', 'vrm-offres.js']   # l'ordre EXACT du bloc du panneau (5.823 ; 5.824 : + vrm-filigrane.js)
    assert set(BLOC_5823) == (set(PAGES_5806) - {'vrm-mails.js', 'vrm-mails-regles.js'}) | {'vrm-depot.js', 'vrm-publier.js', 'vrm-badge-css.js', 'vrm-relier.js', 'vrm-fav-auto.js', 'vrm-pilule.js', 'vrm-filigrane.js'}
    assert membres_attendus == noms, f'Membres ajoutés ou retirés : {sorted(membres_attendus ^ noms)}'
    version = json.loads(nouveau.read('manifest.json'))['version']
    attendue = json.loads((ext/'manifest.json').read_text('utf8'))['version']
    assert version == attendue, f'Paquet Orion {version} ≠ extension {attendue} : paquet à régénérer (node scripts/zip-extension.cjs)'
    assert ancien.read('compat-orion.js') == nouveau.read('compat-orion.js'), "L'adaptateur Orion a changé par rapport à la référence installable"
    # 5.361 (canal privé sur Orion) : le paquet pose la source d'inject.js EN LIGNE à la place du marqueur
    # (scripts/zip-extension.cjs, sourcesEnLigne) — exactement celle-là, rien d'autre ne change.
    _marque = 'null;/*__VRM_SOURCES_PAGE__*/'
    _depot = (adapt/'orion-main.js').read_text('utf8')
    # 5.374 (vente Vestiaire mal captée sur Orion iPhone) : la source de vc-inject.js du paquet aussi, en ligne
    # (approuvé nommément : le capteur Vestiaire posé par `src` arrivait après la liste des ventes) — rien d'autre.
    _sources = {'inject.js': nouveau.read('inject.js').decode('utf8'), 'vc-inject.js': nouveau.read('vc-inject.js').decode('utf8')}
    _attendu = _depot.replace(_marque, json.dumps(_sources, ensure_ascii=False, separators=(',', ':')) + ';') if _marque in _depot else _depot
    assert nouveau.read('orion-main.js').decode('utf8') == _attendu, 'orion-main.js ne vient pas du dépôt (ou ses sources en ligne ne sont pas inject.js + vc-inject.js du paquet)'
    m_ancien = json.loads(ancien.read('manifest.json')); m_nouveau = json.loads(nouveau.read('manifest.json'))
    m_ancien.pop('version'); m_nouveau.pop('version')
    # (23 déc., 5.793 `lbcvcoptionnel`) Le manifeste commun de Chrome ne DÉCLARE plus Leboncoin ni Vestiaire (accès facultatifs,
    # scripts enregistrés à la demande par background.js `SCRIPTS_SITES`) ; Orion les garde déclarés : la base commune jugée
    # ici est le manifeste COMPLET (scripts/_sites-facultatifs.cjs, la même liste relue, jamais recopiée).
    import subprocess
    commun = json.loads(subprocess.run(['node', str(root/'scripts'/'_sites-facultatifs.cjs'), '--manifeste-complet'], check=True, capture_output=True, text=True).stdout)
    # (23 déc., Web Store en 5 langues) nom et résumé communs par `__MSG_…__` : Orion les reçoit en clair (langue fr),
    # sans `_locales` ni `default_locale` (scripts/zip-extension.cjs `manifesteOrion`).
    _fr = json.loads((ext/'_locales'/'fr'/'messages.json').read_text('utf8')) if (ext/'_locales'/'fr'/'messages.json').exists() else {}
    for _k in ('name', 'description'):
        _r = re.match(r'^__MSG_(\w+)__$', str(commun.get(_k, '')))
        if _r: commun[_k] = _fr[_r.group(1)]['message']
    commun.pop('default_locale', None)
    # 5.406 : `vrm-ui.js` en tête des blocs qui le portent (avant vrm-mots.js) et `vrm-action.js`
    # à la fin du bloc des infos Vinted — dans la base commune ET dans le paquet Orion, retirés ici
    # avant les autres contrôles (qui jugent donc le reste exactement comme avant).
    UI, ACTION = 'vrm-ui.js', 'vrm-action.js'
    assert all(c['js'][0] == UI for c in commun['content_scripts'] if UI in c['js']), f'{UI} doit ouvrir chaque bloc commun qui le porte'
    ui_communs = sorted(json.dumps(c['js'][1:]) for c in commun['content_scripts'] if UI in c['js'])
    ui_orion = []
    for c in m_nouveau['content_scripts']:
        if UI in c['js']:
            assert c['js'][:2] == ['compat-orion.js', UI], f'{UI} doit suivre compat-orion.js : {c["js"]}'
            ui_orion.append(json.dumps(c['js'][2:]))
            c['js'] = [x for x in c['js'] if x != UI]
    assert sorted(ui_orion) == ui_communs, f'{UI} : blocs Orion {sorted(ui_orion)} ≠ blocs communs {ui_communs}'
    for c in commun['content_scripts']:
        c['js'] = [x for x in c['js'] if x != UI]
    # 5.642 (vc-favoris-comme-vinted) : l'écran plein de VRM (`vrm-action.js`) aussi sur Vestiaire — dans le bloc Vestiaire
    # (celui de vc-depot.js), juste après vrm-mots.js, une fois, dans la base commune ET le paquet Orion ; retiré ici avant
    # le contrôle du bloc Vinted (qui reste jugé exactement comme avant).
    for blocs, pre in ((commun['content_scripts'], []), (m_nouveau['content_scripts'], ['compat-orion.js'])):
        vc = [c for c in blocs if 'vc-depot.js' in c['js'] and ACTION in c['js']]
        assert len(vc) <= 1, f'{ACTION} : un seul bloc Vestiaire'
        for c in vc:
            assert c['js'][:len(pre) + 2] == [*pre, 'vrm-mots.js', ACTION] and c['js'].count(ACTION) == 1, f'{ACTION} : juste après vrm-mots.js dans le bloc Vestiaire ({c["js"]})'
            c['js'] = [x for x in c['js'] if x != ACTION]
    DRESSING = 'vrm-dressing.js'
    for blocs, pre in ((commun['content_scripts'], []), (m_nouveau['content_scripts'], ['compat-orion.js'])):
        assert sum(DRESSING in c['js'] for c in blocs) <= 1, f'{DRESSING} : un seul bloc'
        avec = [c for c in blocs if ACTION in c['js']]
        assert len(avec) == 1 and avec[0]['js'] == [*pre, 'vrm-mots.js', 'vrm-regles-achat.js', 'vinted-infos.js', ACTION, DRESSING, 'vrm-restriction.js'], f'{ACTION}, {DRESSING}, puis vrm-restriction.js (vrm-bilan.js retiré de Vinted en 5.826 : muet là depuis le 29 déc.) : seulement à la fin du bloc des infos Vinted ({[c["js"] for c in avec]})'
        avec[0]['js'] = avec[0]['js'][:-3]
    # 5.347 : `vrm-mots.js` en tête des blocs qui le portent dans la base commune (et seulement eux).
    MOTS = 'vrm-mots.js'
    sans_mots = lambda js: [x for x in js if x != MOTS]
    avec_mots = sorted(json.dumps(sans_mots(c['js'])) for c in commun['content_scripts'] if MOTS in c['js'])
    assert all(c['js'][0] == MOTS for c in commun['content_scripts'] if MOTS in c['js']), f'{MOTS} doit ouvrir chaque bloc commun qui le porte'
    orion_mots = []
    for c in m_nouveau['content_scripts']:
        if MOTS in c['js']:
            assert c['js'][:2] == ['compat-orion.js', MOTS], f'{MOTS} doit suivre compat-orion.js : {c["js"]}'
            orion_mots.append(json.dumps(sans_mots(c['js'])[1:]))
            c['js'] = sans_mots(c['js'])
    assert sorted(orion_mots) == avec_mots, f'{MOTS} : blocs Orion {sorted(orion_mots)} ≠ blocs communs {avec_mots}'
    for c in commun['content_scripts']:
        c['js'] = sans_mots(c['js'])
    # 5.754 (offresplan) : `vrm-offre-site.js` À LA FIN des blocs Leboncoin, Vestiaire et eBay — les mêmes blocs dans la base
    # commune et le paquet Orion, toujours le dernier ; retiré ici avant les autres comparaisons.
    OFFRE_SITE = 'vrm-offre-site.js'
    def sans_offre_site(blocs, pre):
        vus = []
        for c in blocs:
            if OFFRE_SITE in c['js']:
                assert c['js'][-1] == OFFRE_SITE and c['js'].count(OFFRE_SITE) == 1, f'{OFFRE_SITE} doit fermer le bloc : {c["js"]}'
                c['js'] = c['js'][:-1]
                vus.append(json.dumps([x for x in c['js'] if x not in pre]))
        return sorted(vus)
    o_commun, o_orion = sans_offre_site(commun['content_scripts'], []), sans_offre_site(m_nouveau['content_scripts'], ['compat-orion.js'])
    # 5.783 (ext-accueil) : eBay devient une autorisation FACULTATIVE, son bloc de scripts de contenu quitte le manifeste
    # (commun et Orion) : 3 blocs Leboncoin, Vestiaire, Vinted — jamais un de plus.
    assert len(o_commun) == 3 and o_commun == o_orion, f'{OFFRE_SITE} : blocs communs {o_commun} ≠ blocs Orion {o_orion}'
    # 5.412–5.429, 5.459 (vc-favoris-panneau.js) : fichiers insérés dans un bloc EXISTANT de la base commune — le même bloc, à la même place, dans
    # la base commune et dans le paquet Orion (une fois chacun), retirés ici avant la comparaison à la référence.
    for avant, ajout, apres, fin in ((['vc-depot.js'], ['vc-ecrire.js', 'vrm-appris.js', 'vc-offre-ui.js', 'vc-suppr-ui.js', 'vrm-depot-aussi.js', 'vc-favoris-panneau.js', 'vc-infos.js'], [], []),
                                ([], [*BLOC_5823, 'vrm-accueil.js', 'vrm-capte.js', 'vrm-tuto.js', 'vrm-panneau-charge.js'], ['vrm-badge.js'], ['vrm-taches.js'])):   # 5.818 : + vrm-panneau-charge.js (panneau à la demande ; sur Orion les pages restent déclarées, pret() vrai d'emblée)   # 5.594 : + vrm-accueil.js, vrm-capte.js ; 5.656 : + vrm-publier.js
        for blocs, pre in ((commun['content_scripts'], []), (m_nouveau['content_scripts'], ['compat-orion.js'])):
            avec = [c for c in blocs if c['js'] == [*pre, *avant, *ajout, *apres, *fin]]
            assert len(avec) == 1, f'{ajout} : attendu une fois, exactement {[*pre, *avant, *ajout, *apres, *fin]} ({[c["js"] for c in blocs if ajout[0] in c["js"]]})'
            avec[0]['js'] = [*pre, *avant, *apres]
    # 5.771 (23 déc., train ext 15, concurrents-vinted `payseuro`) : les 12 autres pays Vinted EN EUROS, approuvés NOMMÉMENT,
    # juste après vinted.de partout où vinted.de est servi (permissions et blocs de scripts), dans la base commune comme ici.
    VINTED_EURO = [f'https://*.vinted.{d}/*' for d in ('be', 'nl', 'es', 'pt', 'at', 'lu', 'ie', 'fi', 'sk', 'lt', 'gr', 'hr')]
    assert all(h in commun.get('host_permissions', []) for h in VINTED_EURO), 'Les pays Vinted en euros ne sont pas dans la base commune'
    def _avec_euro(l):
        out = []
        for h in l:
            out.append(h)
            if h == 'https://*.vinted.de/*': out.extend(VINTED_EURO)
        return out
    # ⚠️ (23 déc., « Orion ne veut pas installer l'extension ») ces 12 hôtes n'entrent PAS dans le paquet Orion
    # (scripts/zip-extension.cjs `PAYS_EURO_HORS_ORION`) : son manifeste reste celui de la 5.764. Une réintroduction ⇒ rouge.
    assert not any(h in m_nouveau['permissions'] for h in VINTED_EURO), 'Les pays Vinted en euros sont revenus dans le manifeste Orion'
    assert not any(h in c['matches'] for c in m_nouveau['content_scripts'] for h in VINTED_EURO), 'Les pays Vinted en euros sont revenus dans les scripts Orion'
    # Hôtes que la base commune a RETIRÉS depuis la référence (jamais ajoutés).
    hotes_communs = set(commun.get('host_permissions', [])) | {h for c in commun['content_scripts'] for h in c['matches']}
    retires = {h for h in m_ancien['permissions'] if h.startswith('https://') and h not in hotes_communs}
    retires |= {h for c in m_ancien['content_scripts'] for h in c['matches'] if h not in hotes_communs}
    m_ancien['permissions'] = [h for h in m_ancien['permissions'] if h not in retires]
    for c in m_ancien['content_scripts']:
        c['matches'] = [h for h in c['matches'] if h not in retires]
    oauth = {'matches': ['https://vrm.center/*'], 'js': ['oauth-retour.js'], 'run_at': 'document_start', 'all_frames': False}
    assert [c for c in commun['content_scripts'] if 'oauth-retour.js' in c.get('js', [])] == [oauth], 'La déclaration OAuth commune a changé : revue nécessaire'
    attendu_oauth = {**oauth, 'js': ['compat-orion.js', 'oauth-retour.js']}
    bridge = next(i for i, c in enumerate(m_ancien['content_scripts']) if c['js'] == ['compat-orion.js', 'bridge.js'])
    m_ancien['content_scripts'].insert(bridge + 1, attendu_oauth)
    for bloc in AJOUTS_COMMUNS:
        source = [c for c in commun['content_scripts'] if c['js'] == bloc]
        assert len(source) == 1, f'Bloc commun {bloc} introuvable ou en double dans la base commune'
        m_ancien['content_scripts'].append({**source[0], 'js': ['compat-orion.js', *bloc]})
    m_ancien['description'] = commun['description']
    # 5.371 (lot ext-boutique) : la page d'accueil de l'extension, la même dans la base commune — vrm.center seulement.
    if 'homepage_url' in commun:
        assert commun['homepage_url'] == 'https://vrm.center', f"homepage_url commune inattendue : {commun['homepage_url']}"
        m_ancien['homepage_url'] = commun['homepage_url']
    # L'ordre ENTRE blocs ne change pas ce qui est injecté ; le contenu de chaque bloc, si.
    cle = lambda c: json.dumps(c, sort_keys=True)
    # 5.455.2 : la police du panneau, ressource accessible au panneau (FontFace de vrm-ui.js) — exactement elle, à la fin.
    m_ancien['web_accessible_resources'] = [*m_ancien['web_accessible_resources'], 'inter-vrm.woff2']
    # (23 déc.) Les blocs repris de la base commune y portent les pays en euros : retirés pour Orion (voir plus haut).
    m_ancien['permissions'] = [h for h in m_ancien['permissions'] if h not in VINTED_EURO]
    for c in m_ancien['content_scripts']:
        c['matches'] = [h for h in c['matches'] if h not in VINTED_EURO]
    m_ancien['content_scripts'] = sorted(m_ancien['content_scripts'], key=cle)
    m_nouveau['content_scripts'] = sorted(m_nouveau['content_scripts'], key=cle)
    # 5.783 (ext-accueil, 23 déc.) : eBay est une autorisation FACULTATIVE — le bloc `ebay.js` de la référence est RETIRÉ
    # (un retrait, jamais un ajout : la règle « rien de neuf qu'Orion lirait à l'installation » tient). Seul ce bloc, nommé.
    _ebay = [c for c in m_ancien['content_scripts'] if c.get('js') == ['compat-orion.js', 'ebay.js']]
    assert len(_ebay) == 1, 'référence : un bloc ebay.js attendu'
    assert not any('ebay.js' in c.get('js', []) for c in m_nouveau['content_scripts']), 'ebay.js ne doit plus être un script de contenu (eBay facultatif)'
    m_ancien['content_scripts'] = [c for c in m_ancien['content_scripts'] if c is not _ebay[0]]
    assert m_ancien == m_nouveau, 'Le manifeste Orion a changé de forme (permissions, hôtes, scripts, ressources) par rapport à la référence installable'
    propres = []
    for nom in sorted(noms - {'manifest.json', 'compat-orion.js', 'orion-main.js'}):
        if nom.endswith('/'):
            continue
        source = (ext/nom).read_bytes()
        if nom == 'popup.html':
            texte = source.decode('utf8')
            i = texte.lower().find('<script')
            source = (texte[:i] + '<script src="compat-orion.js"></script>\n' + texte[i:]).encode('utf8')
        if nouveau.read(nom) != source:
            propres.append(nom)
    assert not propres, f'Changements propres à Orion (hors base commune de l’extension) : {propres}'
    print(f'OK : paquet Orion {version} = base commune de l’extension ; adaptateur et structure 5.319.0 conservés ; ajouts approuvés : retour OAuth commun 5.328, infos Vinted 5.339, surfaces 5.406, dressing et formulaire 5.410.3, PDF 5.420, écriture par l’interface et dépôt 5.412–5.440 ; hôtes seulement retirés ; vérifié octet pour octet.')
