# AGENTS.md

## Overview

`koku` は、フレームワークに依存しないミニマルなカウントダウンタイマーです。
実装は TypeScript と Web 標準 API を中心に構成されています。

## Commands

```bash
npm install
npm run dev
npm run build
npm run preview
npm run deploy
npm run clean
```

## Structure

- `index.html`: Vite のエントリ HTML。スタイルもここに含まれる
- `src/timer.ts`: タイマー本体のアプリケーションロジック
- `public/`: マニフェスト、Service Worker、フォント、OGP 画像などの静的資産
- `wrangler.jsonc`: Cloudflare 向けの配信設定

## Build and Deploy

- 開発中は Vite が `index.html` をエントリに `/src/timer.ts` を配信する
- 本番ビルドは Vite が `dist/` に出力する
- Cloudflare では `wrangler.jsonc` の `assets.directory` から `dist/` を配信する

## Notes

- 現状の UI とタイマー制御は `src/timer.ts` の `TimerApp` に集約されている
- 静的資産は import せず固定パスで参照したいものだけ `public/` に置く
