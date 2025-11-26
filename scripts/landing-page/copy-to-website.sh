SRC="../agari-landing-page/src"
DEST="website/src/components/landing"
PUBLIC_METADATA_DIR="website/public/metadata_guide_images"
SRC_METADATA_DIR="$DEST/assets/metadata_guide_images"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
rsync -a --delete "$SRC/" "$DEST/"
rm "$DEST/main.jsx"
rm -rf "$PUBLIC_METADATA_DIR" ; mv "$SRC_METADATA_DIR" "$PUBLIC_METADATA_DIR"
find "$DEST" -type f -name '*.jsx' -print0 | while IFS= read -r -d '' file; do
  mv "$file" "${file%.jsx}.tsx"
done
grep -rl "react-router-dom" "$DEST" | xargs sed -i '' -e 's/react-router-dom/\@tanstack\/react-router/g'
grep -rl "import React from 'react';" "$DEST" | xargs sed -i '' -e "/import React from 'react';/d"
grep -rl "import Header from '../components/Header.jsx';" "$DEST" | xargs sed -i '' -e "/import Header from '\.\.\/components\/Header\.jsx';/d"
grep -rl "<Header />" "$DEST" | xargs sed -i '' -e "/\<Header \/\>/d"
grep -rl ".jsx" "$DEST" | xargs sed -i '' -e "s/\.jsx//g"
grep -rl "/src/assets/metadata_guide_images" "$DEST" | xargs sed -i '' -e "s#/src/assets/metadata_guide_images#/metadata_guide_images#g"

python3 "$SCRIPT_DIR/create-routes.py"
