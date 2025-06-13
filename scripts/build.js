const fs = require('fs');
const path = require('path');

// ディレクトリの作成
const distDir = path.join(__dirname, '..', 'dist');
const distFontsDir = path.join(distDir, 'fonts');

if (!fs.existsSync(distDir)) {
    fs.mkdirSync(distDir, { recursive: true });
}

if (!fs.existsSync(distFontsDir)) {
    fs.mkdirSync(distFontsDir, { recursive: true });
}

// HTMLファイルのコピー
const htmlSource = path.join(__dirname, '..', 'src', 'index.html');
const htmlDest = path.join(distDir, 'index.html');

// HTMLファイルを読み込み
let htmlContent = fs.readFileSync(htmlSource, 'utf-8');

// JavaScript参照を更新（timer.js への参照はそのまま）
fs.writeFileSync(htmlDest, htmlContent);

// フォントファイルのコピー
const fontSource = path.join(__dirname, '..', 'src', 'fonts', 'digi.woff2');
const fontDest = path.join(distFontsDir, 'digi.woff2');

if (fs.existsSync(fontSource)) {
    fs.copyFileSync(fontSource, fontDest);
    console.log(`  - Font: ${fontDest}`);
}

// スクリーンショットファイルのコピー
const screenshotSource = path.join(__dirname, '..', 'src', 'screenshot.png');
const screenshotDest = path.join(distDir, 'screenshot.png');

if (fs.existsSync(screenshotSource)) {
    fs.copyFileSync(screenshotSource, screenshotDest);
    console.log(`  - Screenshot: ${screenshotDest}`);
}

// マニフェストファイルのコピー
const manifestSource = path.join(__dirname, '..', 'src', 'manifest.json');
const manifestDest = path.join(distDir, 'manifest.json');

if (fs.existsSync(manifestSource)) {
    fs.copyFileSync(manifestSource, manifestDest);
    console.log(`  - Manifest: ${manifestDest}`);
}

// Service Workerのコピー
const swSource = path.join(__dirname, '..', 'src', 'sw.js');
const swDest = path.join(distDir, 'sw.js');

if (fs.existsSync(swSource)) {
    fs.copyFileSync(swSource, swDest);
    console.log(`  - Service Worker: ${swDest}`);
}

// TypeScriptがコンパイルした timer.js ファイルの確認
const jsSource = path.join(distDir, 'timer.js');
if (fs.existsSync(jsSource)) {
    console.log('✓ Build completed successfully');
    console.log(`  - HTML: ${htmlDest}`);
    console.log(`  - JS: ${jsSource}`);
} else {
    console.error('✗ TypeScript compilation may have failed');
    console.error(`  Missing: ${jsSource}`);
    process.exit(1);
}