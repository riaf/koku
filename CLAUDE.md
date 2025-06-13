# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## プロジェクト概要

「刻」(koku) - ミニマルでエレガントなカウントダウンタイマーアプリケーション。フレームワークに依存せず、TypeScriptとWeb標準技術のみで実装されています。

## 開発コマンド

```bash
# 依存関係のインストール
npm install

# 開発モード（TypeScriptウォッチモード）
npm run dev

# プロダクションビルド
npm run build

# ビルド成果物のクリーン
npm run clean
```

## アーキテクチャ

### コアファイル構成
- `src/timer.ts` - メインアプリケーションロジック（`TimerApp`クラス）
- `src/index.html` - UI定義（CSSは埋め込み、JavaScriptはビルド後に外部ファイル参照）
- `scripts/build.js` - カスタムビルドスクリプト（HTMLとフォントをdistへコピー）

### 主要な実装パターン
1. **クラスベース設計**: 全ての機能が`TimerApp`クラスに集約
2. **型安全**: TypeScriptの型定義を活用（`TimerSound`、`ColorScheme`など）
3. **設定管理**: LocalStorageを使用した永続化
4. **精密なタイミング**: `requestAnimationFrame`とミリ秒精度の時間計算
5. **Web Audio API**: サウンド再生の実装

### ビルドプロセス
1. TypeScriptコンパイル: `src/*.ts` → `dist/*.js`
2. アセットコピー: HTMLとフォントファイルを`dist/`へ
3. Cloudflare対応: `wrangler.jsonc`でデプロイ設定

### 重要な実装詳細
- タイマーの精度保証: 経過時間の正確な計算とミリ秒単位の管理
- サウンド再生: AudioContextの初期化とユーザーインタラクション要件への対応
- テーマ切り替え: CSS変数とdata属性を使用したダイナミックなスタイリング
- レスポンシブ対応: ビューポート単位とメディアクエリの活用