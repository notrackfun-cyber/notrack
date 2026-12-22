#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
repo=notrackfun-cyber/notrack
domain=notrack.tech
branch=notrack-pages
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
out="$tmp/site"
mkdir "$out"
git archive HEAD index.html docs.html style.css atlas.css app.js atlas.js effects.js field.js portal.js proof.js targets.js token.js tokenomics.js fingerprint-transparent.svg fingerprint.svg mark.svg vendor trailer app/index.html app/visual.js app/os.css assets/ecosystem | tar -x -C "$out"
printf '%s\n' "$domain" > "$out/CNAME"
touch "$out/.nojekyll"
python3 - "$out" <<'PY'
from pathlib import Path
import sys
from html.parser import HTMLParser
root=Path(sys.argv[1])
p=root/'app/index.html'
s=p.read_text()
p.write_text(s[:s.index('<small id="phase">')]+'''<small id="phase">PUBLIC PREVIEW</small>
<h1 class="nt-display">Session gateway<span>.</span></h1>
<p id="info">Wallet access is offline. Explore the public guide while the verification service is unavailable.</p>
<a class="primary" id="start" href="/docs.html">Read docs <span>↗</span></a>
</div></main><footer><a href="/">← Return to surface</a></footer></section>
<script type="module" src="preview.js"></script></body></html>''')
(root/'app/preview.js').write_text('import { biometric } from "./visual.js"; biometric(document.querySelector("#print")).start();')
for page in ('index.html','docs.html'):
 p=root/page
 p.write_text(p.read_text().replace('Launch app','App preview'))
class Links(HTMLParser):
 def handle_starttag(self,tag,attrs):
  for key,url in attrs:
   if key not in ('href','src','poster') or url.startswith(('https:', 'data:', '#')): continue
   url=url.split('?')[0].split('#')[0]
   path=(root if url.startswith('/') else p.parent)/url.lstrip('/')
   if path.is_dir(): path=path/'index.html'
   assert path.is_file(),path
for p in root.rglob('*.html'): Links().feed(p.read_text())
assert not (root/'app/workspace.js').exists()
print('Static build checked:',sum(p.is_file() for p in root.rglob('*')),'files')
PY
tree=$(export GIT_INDEX_FILE="$tmp/index"; git --work-tree="$out" add -f -A -- .; git write-tree)
git ls-tree -r --name-only "$tree" > "$tmp/files"
diff -u <(cd "$out"; find . -type f -printf '%P\n' | LC_ALL=C sort) <(LC_ALL=C sort "$tmp/files")
if [[ ${1:-} == --check ]]; then exit 0; fi
[[ $(git remote get-url origin) == "https://github.com/$repo.git" ]] || exit 1
api="repos/$repo/pages"
gh api "repos/$repo" --jq '.full_name'
if gh api "$api" > "$tmp/pages" 2>"$tmp/error"; then
  python3 - "$tmp/pages" "$domain" <<'PY'
import json,sys
data=json.load(open(sys.argv[1]))
if data.get("cname") not in (None,"",sys.argv[2]): sys.exit("Another custom domain already exists. Stopping.")
PY
  method=PUT
else
  grep -q '404' "$tmp/error" || { cat "$tmp/error"; exit 1; }
  method=POST
fi
parent=()
remote=$(git ls-remote origin "refs/heads/$branch")
if [[ -n "$remote" ]]; then
  git fetch origin "refs/heads/$branch"
  [[ $(git show FETCH_HEAD:CNAME) == "$domain" ]] || exit 1
  parent=(-p FETCH_HEAD)
fi
commit=$(git -c user.name='Notrack Website' -c user.email='website@notrack.invalid' commit-tree "$tree" "${parent[@]}" -m "Publish $domain from $(git rev-parse --short HEAD)")
git push origin "$commit:refs/heads/$branch"
printf '{"build_type":"legacy","source":{"branch":"%s","path":"/"}}' "$branch" | gh api "$api" -X "$method" --input - --silent
gh api "$api" -X PUT -f cname="$domain" --silent
for i in {1..30}; do
  if curl -fsSL --max-time 8 "https://$domain/" -o "$tmp/live" 2>/dev/null && grep -q 'id="privacy"' "$tmp/live" && grep -q 'proof.js' "$tmp/live"; then
    gh api "$api" -X PUT -F https_enforced=true --silent
    echo "Verified https://$domain/"
    exit 0
  fi
  sleep 10
done
gh api "$api" --jq '{status,cname,html_url,https_enforced}'
echo "HTTPS not verified yet. Check https://github.com/$repo/settings/pages"
exit 1
