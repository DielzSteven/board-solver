#!/bin/bash
# Builds the Android app with the plain SDK tools. Usage: android/build.sh <out.apk> <version number> <version name> [debug]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=$(realpath -m "$1"); CODE=$2; NAME=$3; DEBUG=${4:-}
BT=$(ls -d "$ANDROID_HOME"/build-tools/3[5-9]* | grep -v rc | sort -V | tail -1); JAR=$(ls -d "$ANDROID_HOME"/platforms/android-3[4-6]/android.jar | sort -V | tail -1)
echo "build tools $BT, platform $JAR"
W=$(mktemp -d); mkdir -p "$W/assets/www" "$W/gen" "$W/cls" "$W/dex" "$(dirname "$OUT")"
cp index.html app.js shots.js solver.js scan.js shapes.js dict.json "$W/assets/www/"
"$BT/aapt2" compile --dir android/res -o "$W/res.zip"
"$BT/aapt2" link -o "$W/a.apk" -I "$JAR" --manifest android/AndroidManifest.xml -A "$W/assets" --java "$W/gen" --custom-package io.github.dielzsteven.boardsolver --min-sdk-version 26 --target-sdk-version 34 --version-code "$CODE" --version-name "$NAME" ${DEBUG:+--debug-mode} "$W/res.zip"
javac -nowarn -source 11 -target 11 -classpath "$JAR" -d "$W/cls" $(find "$W/gen" -name '*.java') android/MainActivity.java
"$BT/d8" --release --min-api 26 --lib "$JAR" --output "$W/dex" $(find "$W/cls" -name '*.class')
(cd "$W/dex" && zip -q "$W/a.apk" classes.dex)
"$BT/zipalign" -f 4 "$W/a.apk" "$W/b.apk"
"$BT/apksigner" sign --ks android/beta-key.jks --ks-pass pass:board-solver-beta --out "$OUT" "$W/b.apk"
"$BT/apksigner" verify --print-certs "$OUT" | head -2; ls -l "$OUT"
