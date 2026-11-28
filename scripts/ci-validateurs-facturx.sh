#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════════════
#  CI : les VALIDATEURS OFFICIELS de Factur-X pour scripts/audit-facturx.cjs (28 nov., main-vert-2)
#  L'audit exige le XSD + le schématron EN 16931 (paquet Python `factur-x`, Saxon-HE) et veraPDF (PDF/A-3B).
#  Sans eux il dit « NON VÉRIFIÉ » et sort en 2 — ce qui faisait rougir la part d'audits sur chaque PR depuis
#  le lot banque-factures (les outils n'étaient installés que sur la machine de la session qui l'a écrit).
#  Les MÊMES versions que la passation (docs/passation/2026-11-28-banque-factures.md) :
#    factur-x (PyPI) · net.sf.saxon:Saxon-HE:12.5 · org.verapdf.apps:greenfield-apps:1.28.2 (Maven Central).
#  Écrit les trois chemins dans $GITHUB_ENV (en CI) et les affiche (à la main : les exporter).
#    bash scripts/ci-validateurs-facturx.sh [dossier]      (défaut : $RUNNER_TEMP/vrm-facturx, sinon /tmp/vrm-facturx)
#  3 essais par outil (réseau) ; un échec final fait échouer le pas — jamais un audit « vert » sans validateur.
# ════════════════════════════════════════════════════════════════════════════
set -u
D="${1:-${RUNNER_TEMP:-/tmp}/vrm-facturx}"
mkdir -p "$D/py" "$D/saxon" "$D/vera" "$D/pom-saxon" "$D/pom-vera"
essayer() { for e in 1 2 3; do "$@" && return 0; [ "$e" = 3 ] && return 1; sleep $((e * 15)); done; }

essayer python3 -m pip install --quiet --target "$D/py" factur-x || { echo "ci-validateurs-facturx : pip factur-x raté" >&2; exit 1; }

pom() { cat > "$1/pom.xml" <<EOF
<project xmlns="http://maven.apache.org/POM/4.0.0"><modelVersion>4.0.0</modelVersion>
<groupId>vrm</groupId><artifactId>validateurs-$2</artifactId><version>1</version>
<dependencies><dependency><groupId>$3</groupId><artifactId>$4</artifactId><version>$5</version></dependency></dependencies></project>
EOF
}
pom "$D/pom-saxon" saxon net.sf.saxon Saxon-HE 12.5
pom "$D/pom-vera" vera org.verapdf.apps greenfield-apps 1.28.2
for x in saxon vera; do
  (cd "$D/pom-$x" && essayer mvn -q -B dependency:copy-dependencies -DoutputDirectory="$D/$x") || { echo "ci-validateurs-facturx : Maven ($x) raté" >&2; exit 1; }
done
command -v xmllint >/dev/null || { sudo apt-get install -y libxml2-utils || { echo "ci-validateurs-facturx : xmllint absent" >&2; exit 1; }; }

[ -f "$D/py/facturx/xsd_and_schematron/facturx-en16931/FACTUR-X_EN16931.xslt" ] || { echo "ci-validateurs-facturx : schématron absent du paquet" >&2; exit 1; }
ls "$D/saxon"/Saxon-HE-*.jar >/dev/null && ls "$D/vera"/greenfield-apps-*.jar >/dev/null || { echo "ci-validateurs-facturx : jars absents" >&2; exit 1; }
for l in "VRM_FACTURX_PAQUET=$D/py/facturx" "VRM_SAXON_LIB=$D/saxon" "VRM_VERAPDF_LIB=$D/vera"; do
  echo "$l"
  [ -n "${GITHUB_ENV:-}" ] && echo "$l" >> "$GITHUB_ENV"
done
exit 0
