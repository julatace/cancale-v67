bash scripts/ci-installer-navigateurs.sh webkit > /dev/null 2>&1
for k in 1 2; do CAS=tardif node scripts/bancs/tampon-attend.cjs | cut -c1-260; done
CAS=ligne node scripts/bancs/tampon-attend.cjs | cut -c1-260
true
