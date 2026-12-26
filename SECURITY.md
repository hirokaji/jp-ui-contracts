# セキュリティと脅威モデル

## 秘密情報を公開しない

この公開リポジトリでは実際の秘密情報を扱わず、fixture や検証画面にはダミーデータを使ってください。
`check:ui` は指定先と遷移先の URL を `report.json` に記録し、検査した画面を `viewport.png` に保存します。
URL のクエリや画面にトークンを含めず、PR に Evidence を添付する前に内容を確認してください。
通常 CI もテスト結果と HTML レポートを artifact として保存します。
（根拠: `validators/overflow.mjs`、`.github/workflows/contract-validation.yml`、`README.md`）

## GitHub Actions の書き込み権限

以下は `.github/workflows/` の各ファイルで宣言された権限です。公開処理の実行条件と、ジョブが持つ権限は別です。

| ファイル | 権限と範囲 |
| --- | --- |
| `contract-validation.yml` | 通常 CI は `contents: read`。 |
| `post-release-v0.2.0.yml` | 同期処理は廃止済みで、`contents: read`。 |
| `publish-release.yml` | 既定は `contents: read`。main から手動実行する `publish` ジョブは、検証のみ（`publish: false`）でも `contents: write` と `actions: read`。 |
| `publish-v0.2.0.yml` | ワークフロー全体が `contents: write`。main の contract-validation 成功後、`VERSION` が `0.2.0` 以外なら公開を見送る。 |

## ローカル画面の検証範囲

`check:ui` はユーザー名・パスワードを含まない HTTP(S) URL（`localhost`、`127.0.0.1`、`[::1]`）を受け付けます。
`chromium.launch()` で新規ブラウザを起動し、`browser.newPage()` で作ったページを `page.goto()` で開くため、普段のブラウザのログイン状態は引き継ぎません。
遷移先のオリジンが異なる場合は読み込み後に ERROR とします。外部通信を事前に遮断する仕組みではありません。
（根拠: `package.json`、`validators/overflow.mjs`）

rendered test のデスクトップ・モバイルと `check:ui` はいずれも Chromium のみです。Firefox / WebKit での動作は保証しません。
（根拠: `playwright.config.mjs`、`validators/overflow.mjs`、`AGENTS.md`）

TODO: 脆弱性の非公開報告窓口と対応方針をメンテナーに確認する。
