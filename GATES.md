# Acceptance gates

- [x] G1: dashboard experience renders
  CHECK: test -f index.html && test -f styles.css && test -f app.js && rg -q "Property overview" index.html && rg -q "Active inspections" index.html && echo dashboard-files-present
  EXPECT: dashboard-files-present
  EVIDENCE: automatic-evidence=v1; definition-sha256=a84d717ce0443e1fcc1502a769637e7dba8a415262e245fa1ac5e26453d2b09b; exit=0; EXPECT=matched; output-sha256=b12803121c70d81de9ac8a949979e990d66a925a91732905576ca9c78d841177; output-bytes=24; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G2: core interactions are wired
  CHECK: rg -q "openComparison" app.js && rg -q "data-action=\"compare\"|id=\"comparisonModal\"" index.html && rg -q "newInspection" app.js && echo interaction-hooks-present
  EXPECT: interaction-hooks-present
  EVIDENCE: automatic-evidence=v1; definition-sha256=7efd594f50fb0f5ceaa58d69ad53a02c2046ee0bc425124418f1bd7fdce542a2; exit=0; EXPECT=matched; output-sha256=8231dafa79258ce216ea260e95c97561cf349e2378e4552a176440375ce2a339; output-bytes=26; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G3: responsive accessible local implementation
  CHECK: rg -q "@media" styles.css && rg -q "aria-label|aria-labelledby" index.html && ! rg -q "https?://" index.html styles.css app.js && echo responsive-accessible-local
  EXPECT: responsive-accessible-local
  EVIDENCE: automatic-evidence=v1; definition-sha256=e690622443bc2b588e32d90e02838dd50874f431bb3164c1d96ad4439301831e; exit=0; EXPECT=matched; output-sha256=286d7e0170074500901fe66c7480b1dd0147491168a7b125586d7d336ea75590; output-bytes=28; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G4: served page smoke check passes
  CHECK: node -e "const http=require('http'); const fs=require('fs'); const s=http.createServer((q,r)=>{r.end(fs.readFileSync('index.html'))}).listen(4173,()=>http.get('http://127.0.0.1:4173',res=>{let d='';res.on('data',x=>d+=x);res.on('end',()=>{if(res.statusCode!==200||!d.includes('BorgRadar'))process.exit(1);console.log('served-page-ok');s.close()})}))"
  EXPECT: served-page-ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=647132aeda5a856510708c0407ba69b537d10a4530a8dca4390f924b3f309204; exit=0; EXPECT=matched; output-sha256=bdd4b037c8e12ddb013f99399d8e7325e6fff005048aa9e3e6e4910ee9cbb9d9; output-bytes=15; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G5: Cloudflare deployment configuration is valid
  CHECK: test -f wrangler.jsonc && test -f worker.js && npx --yes wrangler deploy --dry-run && echo cloudflare-config-valid
  EXPECT: cloudflare-config-valid
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f742ded495cd51b0fa8a772e89455cf5db1f8cdb2a7132247e8b21c94b791b8; exit=0; EXPECT=matched; output-sha256=4296d418d28aee8d5c46a6f65573ac43abc6fe7ae35e6b9e8fc09c66378d6905; output-bytes=293; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G6: deployed site responds with BorgRadar
  CHECK: test -n "$DEPLOYED_URL" && node -e "fetch(process.env.DEPLOYED_URL).then(async r=>{let t=await r.text();if(!r.ok||!t.includes('BorgRadar'))process.exit(1);console.log('cloudflare-live-ok')})"
  EXPECT: cloudflare-live-ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=3a04c8d50d823910ee25011577fc2e24b4b1e95685b6f2be12f18fdadb3af138; exit=0; EXPECT=matched; output-sha256=559e2091593381344e6200134f4c176aa8ba9c955bf5e46893c3a1191ebd60df; output-bytes=19; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries
