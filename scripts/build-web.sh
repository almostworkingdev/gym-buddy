#!/usr/bin/env bash
# Builds the iPhone/web version into dist-web/ and adds the "Add to Home Screen" + offline bits to every page.
set -euo pipefail
cd "$(dirname "$0")/.."
npx expo export -p web --output-dir dist-web
node -e '
const fs = require("fs"), path = require("path");
const TAGS = `<meta name="theme-color" content="#0E0F12"/><meta name="apple-mobile-web-app-capable" content="yes"/><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"/><meta name="apple-mobile-web-app-title" content="Gym Buddy"/><link rel="apple-touch-icon" href="/apple-touch-icon.png"/><link rel="manifest" href="/manifest.json"/><style>body{background:#0E0F12}</style><script>if("serviceWorker" in navigator){addEventListener("load",()=>navigator.serviceWorker.register("/sw.js"))}</script>`;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
for (const f of walk("dist-web").filter((f) => f.endsWith(".html"))) fs.writeFileSync(f, fs.readFileSync(f, "utf8").replace("</head>", TAGS + "</head>"));
'
echo "Built dist-web/ — host it anywhere static (e.g. GitHub Pages)."
