#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
#  CI : installer les VALIDATEURS OFFICIELS de scripts/audit-facturx.cjs (28 nov., main-vert-28).
#  Sans eux l'audit dit « NON VÉRIFIÉ » et sort en 2 — il était rouge sur chaque PR depuis le lot
#  banque-factures (#1486). On ne l'excuse pas : on lui donne ses outils, il vérifie pour de vrai.
#   · paquet Python `factur-x` (XSD Factur-X EN 16931 / BASIC WL + schématron XSLT), version épinglée ;
#   · Saxon-HE 12.5 (schématron) et veraPDF greenfield-apps 1.28.2 (PDF/A-3B), jars Maven épinglés ;
#   · xmllint (libxml2-utils) s'il manque.
#  Pose VRM_FACTURX_PAQUET, VRM_SAXON_LIB, VRM_VERAPDF_LIB dans $GITHUB_ENV (ou les affiche hors CI).
#  3 essais réseau ; un échec fait échouer le pas (jamais un faux vert, jamais un « non vérifié » muet).
#    bash scripts/ci-installer-facturx.sh [dossier]
# ════════════════════════════════════════════════════════════════════════════
set -u
DOSSIER="${1:-${RUNNER_TEMP:-/tmp}/vrm-facturx}"
FACTURX_VERSION=7.10
SAXON_VERSION=12.5
VERAPDF_VERSION=1.28.2
mkdir -p "$DOSSIER"
essayer() { for essai in 1 2 3; do "$@" && return 0; [ "$essai" = 3 ] && return 1; sleep $((essai * 15)); done; }

command -v xmllint >/dev/null 2>&1 || essayer sudo apt-get install -y libxml2-utils || { echo "ci-installer-facturx : xmllint absent" >&2; exit 1; }
command -v java >/dev/null 2>&1 || { echo "ci-installer-facturx : java absent" >&2; exit 1; }
command -v mvn >/dev/null 2>&1 || { echo "ci-installer-facturx : mvn absent" >&2; exit 1; }

# (30 nov.) Déjà là (cache du run d'avant, mêmes versions épinglées dans le nom de la clé) ⇒ rien à retélécharger.
deja() { [ -d "$1" ] && ls "$1"/*.jar >/dev/null 2>&1; }
# Paquet Python : téléchargé (sans dépendances), décompressé — on n'en lit que les XSD et le XSLT.
[ -f "$DOSSIER/pyx/facturx/xsd_and_schematron/facturx-en16931/FACTUR-X_EN16931.xslt" ] || essayer pip3 download --no-deps "factur-x==$FACTURX_VERSION" -d "$DOSSIER/py" -q || { echo "ci-installer-facturx : factur-x introuvable" >&2; exit 1; }
[ -f "$DOSSIER/pyx/facturx/xsd_and_schematron/facturx-en16931/FACTUR-X_EN16931.xslt" ] || python3 -I -m zipfile -e "$DOSSIER"/py/factur_x-*.whl "$DOSSIER/pyx"
[ -f "$DOSSIER/pyx/facturx/xsd_and_schematron/facturx-en16931/FACTUR-X_EN16931.xslt" ] || { echo "ci-installer-facturx : schématron absent du paquet" >&2; exit 1; }

jars() { # $1 groupId  $2 artifactId  $3 version  $4 dossier de sortie
  local pom="$DOSSIER/pom-$2"; mkdir -p "$pom"
  cat > "$pom/pom.xml" <<EOF
<project xmlns="http://maven.apache.org/POM/4.0.0"><modelVersion>4.0.0</modelVersion><groupId>vrm</groupId><artifactId>outils-$2</artifactId><version>1</version><packaging>pom</packaging>
<dependencies><dependency><groupId>$1</groupId><artifactId>$2</artifactId><version>$3</version></dependency></dependencies></project>
EOF
  # 29 nov. : plugin nommé EN ENTIER (groupe:artefact:version) — le préfixe « dependency: » se résout par les
  #    métadonnées de groupe de Central ; une lecture ratée y restait en cache dans ~/.m2 et les 3 essais retombaient
  #    tous sur « No plugin found for prefix 'dependency' ». `-U` force la relecture à chaque essai.
  # (1er déc.) Maven Central répond souvent 429 aux runners (« Saxon-HE introuvable » sur les PR #1555, #1559, #1560) :
  #    après Central, le MIROIR de Central chez Google (mêmes fichiers, mêmes sommes de contrôle vérifiées par Maven).
  (cd "$pom" && essayer mvn -q -B -U org.apache.maven.plugins:maven-dependency-plugin:3.8.1:copy-dependencies -DoutputDirectory="$4") \
    || (cd "$pom" && essayer mvn -q -B -U -s "$DOSSIER/miroir-central.xml" org.apache.maven.plugins:maven-dependency-plugin:3.8.1:copy-dependencies -DoutputDirectory="$4")
}
cat > "$DOSSIER/miroir-central.xml" <<'EOF2'
<settings xmlns="http://maven.apache.org/SETTINGS/1.0.0"><mirrors><mirror><id>google-maven-central</id><name>Miroir Google de Maven Central</name>
<url>https://maven-central.storage-download.googleapis.com/maven2/</url><mirrorOf>central</mirrorOf></mirror></mirrors></settings>
EOF2
deja "$DOSSIER/saxon" || jars net.sf.saxon Saxon-HE "$SAXON_VERSION" "$DOSSIER/saxon" || { echo "ci-installer-facturx : Saxon-HE introuvable" >&2; exit 1; }
deja "$DOSSIER/vera" || jars org.verapdf.apps greenfield-apps "$VERAPDF_VERSION" "$DOSSIER/vera" || { echo "ci-installer-facturx : veraPDF introuvable" >&2; exit 1; }

{
  echo "VRM_FACTURX_PAQUET=$DOSSIER/pyx/facturx"
  echo "VRM_SAXON_LIB=$DOSSIER/saxon"
  echo "VRM_VERAPDF_LIB=$DOSSIER/vera"
} | if [ -n "${GITHUB_ENV:-}" ]; then tee -a "$GITHUB_ENV"; else cat; fi
