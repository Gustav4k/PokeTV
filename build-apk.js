// Copia o app para www/, sincroniza com o projeto Android e gera PokeTV.apk.
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
fs.mkdirSync('www', { recursive: true });
for (const f of ['index.html', 'catalogo.js', 'audio-pt.js']) fs.copyFileSync(f, 'www/' + f);
execSync('npx cap sync android', { stdio: 'inherit' });
execSync(`"${path.resolve('android', process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}" assembleRelease`, { cwd: 'android', stdio: 'inherit' });
fs.copyFileSync('android/app/build/outputs/apk/release/app-release.apk', 'PokeTV.apk');
console.log('Pronto: PokeTV.apk');
