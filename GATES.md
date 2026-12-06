# Acceptance gates

- [ ] G11: invitation, MFA and tenant isolation implementation is present
  CHECK: rg -q "invite|mfa|workspace_id" worker.js schema.sql && node --check worker.js && echo security-boundary-code-present
  EXPECT: security-boundary-code-present

- [ ] G12: authentication comparison and cross-company queries are strict
  CHECK: ! rg -q "includes\(user\.password_hash\)" worker.js && rg -q "workspace_id=\?" worker.js && echo strict-auth-isolation-present
  EXPECT: strict-auth-isolation-present

- [ ] G13: production deployment and protected endpoints verify
  CHECK: npx --yes wrangler deploy --dry-run && echo security-deploy-config-valid
  EXPECT: security-deploy-config-valid

- [x] G1: dashboard experience renders
  CHECK: test -f index.html && test -f styles.css && test -f app.js && rg -q "Property overview" index.html && rg -q "Active inspections" index.html && rg -q "HomeLog" index.html && echo dashboard-files-present
  EXPECT: dashboard-files-present
  EVIDENCE: automatic-evidence=v1; definition-sha256=63a7192f43d80e83cc674508011a1359aa1b23ad9932764d5f1ce71112912134; exit=0; EXPECT=matched; output-sha256=b12803121c70d81de9ac8a949979e990d66a925a91732905576ca9c78d841177; output-bytes=24; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G2: core interactions are wired
  CHECK: rg -q "openComparison" app.js && rg -q "data-action=\"compare\"|id=\"comparisonModal\"" index.html && rg -q "newInspection" app.js && echo interaction-hooks-present
  EXPECT: interaction-hooks-present
  EVIDENCE: automatic-evidence=v1; definition-sha256=7efd594f50fb0f5ceaa58d69ad53a02c2046ee0bc425124418f1bd7fdce542a2; exit=0; EXPECT=matched; output-sha256=8231dafa79258ce216ea260e95c97561cf349e2378e4552a176440375ce2a339; output-bytes=26; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G3: responsive accessible local implementation
  CHECK: rg -q "@media" styles.css && rg -q "aria-label|aria-labelledby" index.html && ! rg -q "https?://" index.html styles.css app.js && echo responsive-accessible-local
  EXPECT: responsive-accessible-local
  EVIDENCE: automatic-evidence=v1; definition-sha256=e690622443bc2b588e32d90e02838dd50874f431bb3164c1d96ad4439301831e; exit=0; EXPECT=matched; output-sha256=286d7e0170074500901fe66c7480b1dd0147491168a7b125586d7d336ea75590; output-bytes=28; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G4: served page smoke check passes
  CHECK: node -e "const http=require('http'); const fs=require('fs'); const s=http.createServer((q,r)=>{r.end(fs.readFileSync('index.html'))}).listen(4173,()=>http.get('http://127.0.0.1:4173',res=>{let d='';res.on('data',x=>d+=x);res.on('end',()=>{if(res.statusCode!==200||!d.includes('HomeLog'))process.exit(1);console.log('served-page-ok');s.close()})}))"
  EXPECT: served-page-ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=a484990e74778985168133843e18d1ac097e123136a5f1e4c88a0fcdf3b9b980; exit=0; EXPECT=matched; output-sha256=bdd4b037c8e12ddb013f99399d8e7325e6fff005048aa9e3e6e4910ee9cbb9d9; output-bytes=15; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G5: Cloudflare deployment configuration is valid
  CHECK: test -f wrangler.jsonc && test -f worker.js && npx --yes wrangler deploy --dry-run && echo cloudflare-config-valid
  EXPECT: cloudflare-config-valid
  EVIDENCE: automatic-evidence=v1; definition-sha256=1f742ded495cd51b0fa8a772e89455cf5db1f8cdb2a7132247e8b21c94b791b8; exit=0; EXPECT=matched; output-sha256=4209a5a9bccdf363371e216436254c242451879061a14b3797ee90975415fae4; output-bytes=472; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G6: deployed site responds with HomeLog
  CHECK: test -n "$DEPLOYED_URL" && node -e "fetch(process.env.DEPLOYED_URL).then(async r=>{let t=await r.text();if(!r.ok||!t.includes('HomeLog'))process.exit(1);console.log('cloudflare-live-ok')})"
  EXPECT: cloudflare-live-ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=3ddd9923e9f6bd94a24e21bd35aefd50d9bf4fdbe3489c4cd7fd9f5a459e105f; exit=0; EXPECT=matched; output-sha256=559e2091593381344e6200134f4c176aa8ba9c955bf5e46893c3a1191ebd60df; output-bytes=19; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G7: renter, agent and document workflow hooks are present
  CHECK: node --check app.js && rg -q "roleSwitcher" index.html app.js && rg -q "moduleFileInput" app.js && rg -q "data-module=\"agreement\"|data-module=\"issue\"|data-module=\"field\"" index.html && echo workflow-hooks-present
  EXPECT: workflow-hooks-present
  EVIDENCE: automatic-evidence=v1; definition-sha256=9f728a5959246acd5f276409e75a1a870340955f2bcc54d0c45530ac40ac4d5e; exit=0; EXPECT=matched; output-sha256=19bf981517e6eb751d719d5095e0d5a4d49d32521f95e2c5dc1e5ed546e24613; output-bytes=23; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G8: production API exposes D1 and R2 bindings
  CHECK: node -e "const b='https://homelog.rossmackintosh7.workers.dev';Promise.all([fetch(b+'/api/health').then(r=>r.json()),fetch(b+'/api/properties').then(r=>r.json()),fetch(b+'/api/inspections').then(r=>r.json())]).then(([h,p,i])=>{if(!h.ok||!h.database||!h.files||p.properties.length!==0||i.inspections.length!==0)process.exit(1);console.log('backend-api-ok')})"
  EXPECT: backend-api-ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=f8d2f0a3110c379612137a74d42ed57f11e0f909925d30b3f82e995189520537; exit=0; EXPECT=matched; output-sha256=38ecc5364685f581b1301f7be1e85d39711d7dc861784b8e85adcb2e7127b572; output-bytes=15; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G9: production API accepts an issue, message and file upload
  CHECK: node -e "const b='https://homelog.rossmackintosh7.workers.dev';(async()=>{const p=await (await fetch(b+'/api/properties',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({address:'Gate Test Property'})})).json();const [i,m,f]=await Promise.all([fetch(b+'/api/issues',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({property_id:p.property.id,title:'gate issue',description:'verification'})}),fetch(b+'/api/messages',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({property_id:p.property.id,body:'gate message'})}),fetch(b+'/api/files?key=gate/check.txt',{method:'PUT',headers:{'content-type':'text/plain'},body:'HomeLog gate'})]);await fetch(b+'/api/properties/'+p.property.id,{method:'DELETE'});if(i.status!==201||m.status!==201||f.status!==201)process.exit(1);console.log('write-api-ok')})()"
  EXPECT: write-api-ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=b696d92a0d85bb2505292c8c1017a8be50d1febeb6f89f34bb3668081ac850c5; exit=0; EXPECT=matched; output-sha256=54da217fc2fc8240d3d606dbb535809d58738a4319ca635e9a298ebde3367455; output-bytes=13; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries

- [x] G10: live workspace has no placeholder records or legacy branding
  CHECK: node -e "const b='https://homelog.rossmackintosh7.workers.dev';Promise.all([fetch(b),fetch(b+'/api/properties').then(r=>r.json()),fetch(b+'/api/inspections').then(r=>r.json())]).then(async([page,p,i])=>{const t=await page.text();if(!page.ok||!t.includes('HomeLog')||t.includes('BorgRadar')||p.properties.length!==0||i.inspections.length!==0)process.exit(1);console.log('clean-workspace-ok')})"
  EXPECT: clean-workspace-ok
  EVIDENCE: automatic-evidence=v1; definition-sha256=454b8e0cf8d70d313fb14df670f70ed3b8408551d47b962a296d470577b1efc0; exit=0; EXPECT=matched; output-sha256=60fb427f833229406c287fbf396605c4fd6e737227c896d824be3b706161657a; output-bytes=19; shell=/bin/sh; cwd=/Users/rossmackintosh/Documents/Codex/2026-12-05/c; path=0112c39b64c0/23 entries
