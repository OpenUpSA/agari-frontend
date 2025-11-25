SRC="../agari-landing-page/src"
DEST="website/src/components/landing"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
rsync -a --delete "$SRC/" "$DEST/"
rm "$DEST/main.jsx"
find "$DEST" -type f -name '*.jsx' -print0 | while IFS= read -r -d '' file; do
  mv "$file" "${file%.jsx}.tsx"
done
grep -rl "react-router-dom" "$DEST" | xargs sed -i '' -e 's/react-router-dom/\@tanstack\/react-router/g'
grep -rl "import React from 'react';" "$DEST" | xargs sed -i '' -e "/import React from 'react';/d"
grep -rl "import Header from '../components/Header.jsx';" "$DEST" | xargs sed -i '' -e "/import Header from '\.\.\/components\/Header\.jsx';/d"
grep -rl "<Header />" "$DEST" | xargs sed -i '' -e "/\<Header \/\>/d"
grep -rl ".jsx" "$DEST" | xargs sed -i '' -e "s/\.jsx//g"

python3 "$SCRIPT_DIR/create-routes.py"
