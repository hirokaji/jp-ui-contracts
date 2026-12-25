---
name: verify
description: jp-ui-contracts のリポジトリ保守時に既存の検証ゲートと Evidence の保存先を確認する。
---

リポジトリ保守用です。配布物の `skills/japanese-ui-contract-review/` とは別です。

## 検証索引

リポジトリのルートで実行します。対象は [AGENTS.md の Required checks](../../../AGENTS.md#required-checks)、npm スクリプトは [package.json](../../../package.json) を参照してください。

- 静的検証: `python validators/contract.py validate --strict` に上記の全パスを渡します（対象一覧は AGENTS.md のコマンドをそのまま使用）。
- unittest: `python -m unittest discover -s tests -p "test_*.py" -v`
- Playwright: `npm install` → `npx playwright install chromium` → `npm run test:rendered`
- 起動済みのローカル画面の横はみ出し: `npm run check:ui -- --url http://127.0.0.1:3000/settings --width 412`（[README.md](../../../README.md) の例。URL は対象に置換）

## 破壊テストの観点

- `npm run test:cli` で異常入力を確認。実行時は PASS（0）、FAIL（1）、ERROR（2：検査未成立）を区別します。
- 必須 fixture の判定基準に TBD が残れば unittest で失敗するか確認します（`tests/test_fixture_manifest.py`）。
- [通知設定の比較例](../../../examples/notification-settings/README.md) で空入力・長文・エラー時の文字切れを確認します。

## Evidence

PR に実行コマンド、対象・状態・幅、結果と未実行項目を記録します。
rendered test は `test-results/` と `playwright-report/`（CI: `rendered-validation-evidence`）、`check:ui` は `ui-evidence/run-*/` の `report.json` と取得できた `viewport.png` を参照し、[公開前に内容を確認](../../../SECURITY.md)します。
