# そらとわたし — MVP Phase 1

天気と体調を記録するWebアプリ。HTML / CSS / Vanilla JS / localStorage のみ。外部API・フレームワークなし。

## ファイル構成

| ファイル | 役割 |
|---|---|
| `index.html` | 画面構造。ホーム画面と記録画面を1ページ内に持ち、JSで切り替える |
| `style.css` | デザイン。淡いブルー／アイボリー／ラベンダー／淡いイエローの配色、レスポンシブ、大きなボタン |
| `app.js` | ロジック。localStorage読み書きの分離、日付処理、選択UI、バリデーション、保存、ホーム描画 |

## データ構造

localStorage key: `soraToWatashi:v1`

```json
{
  "weatherByDate": {
    "2026-11-28": { "weather": "晴れ", "updatedAt": "2026-11-28T04:00:00.000Z" }
  },
  "records": [
    {
      "id": "xxx",
      "dateKey": "2026-11-28",
      "createdAt": "2026-11-28T04:00:00.000Z",
      "weather": "晴れ",
      "mood": "良い",
      "appetite": "普通",
      "energy": "普通",
      "conditions": ["肩こり"],
      "memo": ""
    }
  ]
}
```

- 天気は `weatherByDate` で日付単位に管理（同日は最新で上書き）
- 体調記録は `records` に追記（1日複数件OK）
- 将来の履歴・グラフは `records` を日付で絞って描画、天気APIは `weatherByDate` の取得元を差し替える形で追加可能

## 動作確認

1. `index.html` をブラウザで開く（ローカルサーバー推奨: `npx serve .` など）
2. ホームに今日の日付が出ることを確認
3. 「今日の記録を追加」→ 全項目を選ぶ → 体調は複数選択可、「特になし」は排他になることを確認
4. 何か未選択で保存 → エラー表示が出ることを確認
5. 保存 → ホームに戻り、天気と最新の気分・体調が表示されることを確認
6. もう1件追加 → 「今日は2件」と表示され、最新が差し替わることを確認
7. ページを再読み込み → データが残っていることを確認（localStorage）
8. DevTools > Application > Local Storage で `soraToWatashi:v1` を確認

## Phase 2 以降の拡張ポイント

- 履歴画面: `records` を新しい順に一覧表示
- グラフ: `mood` / `energy` を数値化して描画
- 天気API: 記録画面で手動選択の代わりに／併用で自動取得
- DB連携: `loadStore` / `saveStore` を API 呼び出しに差し替え
