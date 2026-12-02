#!/data/user/0/ai.antigem/files/usr/bin/bash
# Build the Backyard Monsters Revamped Android host into a signed APK, on-device, no Gradle.
set -e
cd "$(dirname "$0")"

SDK="${ANDROID_JAR:-tools/android-35/android.jar}"
OUT="BackyardMonsters.apk"

if [ ! -f "$SDK" ]; then
  echo "missing $SDK — copy android.jar from aqw-touch-kit/tools/android-35 or set ANDROID_JAR"
  exit 1
fi

if [ ! -f assets/mirror/index.html ]; then
  echo "missing assets/mirror — run: python3 tools/mirror.py"
  exit 1
fi

echo "== clean"
rm -rf build
mkdir -p build/gen build/classes build/dex

echo "== icon"
[ -f res/mipmap-xxhdpi/ic_launcher.png ] || python3 tools/make_icon.py

echo "== resources"
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I "$SDK" -A assets

echo "== javac"
find src build/gen -name '*.java' > build/sources.txt
javac --release 8 -nowarn -encoding UTF-8 -d build/classes -cp "$SDK" @build/sources.txt

echo "== dex"
find build/classes -name '*.class' > build/classes.txt
d8 --min-api 24 --lib "$SDK" --output build/dex @build/classes.txt

echo "== package"
aapt package -f -M AndroidManifest.xml -S res -I "$SDK" -A assets -F build/app.unsigned.apk
( cd build/dex && aapt add ../app.unsigned.apk classes.dex >/dev/null )

echo "== align + sign"
zipalign -f 4 build/app.unsigned.apk build/app.aligned.apk
if [ ! -f debug.keystore ]; then
  keytool -genkeypair -keystore debug.keystore -alias bymr -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass android -keypass android -dname "CN=Backyard Monsters Android" >/dev/null 2>&1
fi
apksigner sign --ks debug.keystore --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" build/app.aligned.apk

apksigner verify --print-certs "$OUT" | head -4
ls -lh "$OUT"
echo "done: $(pwd)/$OUT"
