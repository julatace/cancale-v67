export SUIVI='.apt-empile|.apt-empile .apt-retrait|.apt-empile .apt-colis-photo|.apt-empile .apt-cote|.apt-empile .apt-colis-textes|.apt-empile .apt-colis-bas|.apt-pile'
for k in 1 2; do echo "######## v3$k"; ONGLETS=achats timeout 600 node -r ./scripts/bancs/_sonde.cjs scripts/bancs/onglets-v3.cjs > /tmp/o.txt 2>&1; grep -aE "❌" /tmp/o.txt | cut -c1-400; grep -a SONDE /tmp/o.txt | cut -c1-330 | tail -90; done
export SUIVI='.av3 > *|.av3 [data-av3-onglets]|.vrm-main > *|[data-v3-bande]'
echo "######## rf"; ONGLETS=achats PROFILS=neuf timeout 600 node -r ./scripts/bancs/_sonde.cjs scripts/bancs/reperes-fixes.cjs > /tmp/o.txt 2>&1; grep -aE "❌" /tmp/o.txt | cut -c1-400; grep -a SONDE /tmp/o.txt | cut -c1-520 | tail -60
true
