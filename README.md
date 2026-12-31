# jp-ui-contracts

Japanese UI design contracts and focused browser checks for AI-assisted development.

**AIで作る日本語UIのルールをDESIGN.mdに残し、生成した画面の崩れを確かめるためのキットです。**

長い日本語ラベル、和欧混植、フォーム、表、モバイル幅を扱います。用途別の契約テンプレートに加え、検証用の画面、目視レビューの基準、自分のローカル画面を検査するコマンドを用意しています。

## まず、一つの崩れを見つける

幅412pxの通知設定画面です。長い日本語ラベルを折り返さずに並べると、画面が横へ広がります。同じ内容・文字サイズのまま、ボタンとその配置を折り返すと収まります。

| 修正前：横にはみ出す | 修正後：同じ内容が収まる |
|---|---|
| ![修正前：長い日本語ラベルのボタンが画面右端からはみ出す](docs/images/overflow-before.png) | ![修正後：同じラベルが折り返され、戻るボタンも画面内に収まる](docs/images/overflow-after.png) |
| clientWidth **412px** / scrollWidth **549px** → **FAIL** | clientWidth **412px** / scrollWidth **412px** → **PASS** |

[測定記録と出典](docs/images/overflow-measurements.json)：2026年11月1日、Chromium 156.0.8078.4、412 × 839 CSS px。フォントや実行環境が変わると測定値も変わるため、数値を合格基準として固定しません。

この例は導入用に作成した合成例です。AIの生成品質や改善率を比較した実験ではありません。画像はPlaywrightで取得し、測定結果と対応させています。

修正の中心は、配置と文言の折り返しです。

```css
.actions { flex-wrap: wrap; }
.action {
  white-space: normal;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}
```

文字を小さくしたり、内容を隠したりせずに修正します。[修正前後のHTMLと検出テスト](examples/overflow-walkthrough/README.md)を確認できます。

## 試す

### 10分ウォークスルー

公開版v0.3.1で、まずSaaSの契約を1件検証します。続いて、冒頭の通知設定画面で横はみ出しを検出します。時間はGit・Python 3.12・Node.js 22（npm同梱）が使える状態からの目安です。

**1. 契約の結果を見る（約2分）**

ターミナルAで、取得先に同名のフォルダがない場所から始めます。Pythonの追加パッケージは不要です。`python`が見つからない場合は、Python 3.12を起動できるコマンド名に読み替えてください。

```bash
git clone --branch v0.3.1 https://github.com/hirokaji/jp-ui-contracts.git
cd jp-ui-contracts
python validators/contract.py validate --strict examples/sample-saas/DESIGN.md
```

端末に **`PASS examples/sample-saas/DESIGN.md [saas]`** と出れば、[契約](examples/sample-saas/DESIGN.md)の静的検証は完了です。タグ取得時の`detached HEAD`は正常です。

**2. 画面の検査を準備する（約5分）**

同じ場所でPlaywright、次に対応するChromiumを取得します。初回は数百MBのダウンロードがあり、回線によっては10分を超えます。Linuxでは日本語フォント（例：Noto CJK）も用意してください。

```bash
npm install --ignore-scripts --no-audit --no-fund
npx playwright install chromium
python -m http.server 8000 --bind 127.0.0.1
```

**3. 幅412pxで修正前後を比べる（約3分）**

サーバーを動かしたまま、ターミナルBで同じリポジトリのルートを開きます。最初のFAILで止まらないよう、次のコマンドは一つずつ実行してください。

```bash
npm run check:ui -- --url http://127.0.0.1:8000/examples/overflow-walkthrough/before.html --width 412
npm run check:ui -- --url http://127.0.0.1:8000/examples/overflow-walkthrough/after.html --width 412
```

修正前は**FAIL（終了コード1）**、修正後は**PASS（終了コード0）**が期待結果です。`scrollWidth`が`clientWidth`を1pxより多く超えるとFAILです。ERROR（終了コード2）は検査未成立です。サーバーの起動とChromiumの取得を確認してください。

各回の出力の`Evidence:`が指すフォルダで`report.json`と`viewport.png`を開きます。両方PASSで画像の日本語が四角になっていたら、日本語フォントを追加して再検査してください。終わったらターミナルAでCtrl+Cを押してサーバーを停止します。

Windows、Linuxの依存関係、結果の読み方、失敗時の対処を含む[最初からの導入手順](docs/getting-started.md)があります。

## 自分の案件で使う

1. 用途に合う`templates/`のDESIGN.mdを、自分のアプリへコピーする。
2. 利用者、用途、文字・配置の方針、確認する画面と状態を記入する。
3. コーディングエージェントへDESIGN.mdを渡して実装・修正する。
4. アプリをローカルで起動し、そのURLを指定して検査する。
5. 読みやすさ・内容の欠け・IMEなどを目視確認し、問題の原因に応じて実装や契約へ戻す。

例えばアプリがポート3000で動いている場合、検査ツール側のリポジトリで実行します。

```bash
npm run check:ui -- --url http://127.0.0.1:3000/settings --width 412
npm run check:ui -- --url http://127.0.0.1:3000/settings --width 1440
```

URLは実際の画面へ置き換えてください。SPAでは`--ready-selector`で目的画面の準備完了を待てます。新規ブラウザを使うので、普段のログイン状態は引き継ぎません。

コピーするファイル、AIへの依頼文、契約ファイルの検査、画面の検査を[導入手順](docs/getting-started.md#4-自分の案件の契約を作る)で説明しています。

## PASSの範囲

| 検査 | 対象 | 分かること |
|---|---|---|
| `python validators/contract.py validate ...` | DESIGN.md | 必須情報や一部の禁止CSSが静的チェックを満たすか |
| `npm run test:rendered` | このリポジトリのfixtureと回帰例 | 定義した画面と条件で、検査が期待どおりに働くか |
| `npm run check:ui -- --url ...` | 自分で指定したローカル画面 | 指定幅で文書全体が横にはみ出していないか |
| `npm run check:ui -- --url ... --contract path/to/DESIGN.md`（main・未リリース） | 契約表で明示した要素 | 上記に加え、文字サイズ・行間・要素自身の収まりが指定条件を満たすか |

**契約ファイルのPASS、リポジトリのCI成功、利用者の画面のPASSは、それぞれ別の結果です。**

`check:ui`の既定動作はDESIGN.mdの文字サイズや行間を自動照合しません。`overflow: hidden`で部品の内容を切り落とした画面も、文書が横に広がらなければPASSになります。mainの`--contract`は`Measured Elements`表の指定要素だけを追加検査します。祖先によるクリップや重なり、契約全体への適合、美的品質、IME操作、アクセシビリティ全般、Firefox / WebKit、実機での適合は保証しません。

自動検査と手動確認の対応、終了コード、Evidence、反例は[検証範囲](docs/validation-coverage.md)を参照してください。

## mainで追加した比較例（未リリース）

[通知設定の比較例](examples/notification-settings/README.md)は、同じ文言・操作で通常、長文、空入力、エラーを比較します。DESIGN.mdで指定した要素の文字サイズ・行間・内容の収まりをPlaywrightで検査し、画面全体の横はみ出しだけでは見逃す文字切れを再現します。`check:ui --contract`で同じ計測を実行でき、不具合版・修正版・許容される横スクロールの反例をCLI経由でCI検証します。契約なしの動作と公開済みv0.3.1は変わりません。具体的なコマンドは比較例のREADMEを参照してください。

[条件付き視覚レビュー](docs/conditional-visual-review.md)では、装飾、カード、見出しなどを用途と根拠から判断します。色やグラデーションを一律に禁止せず、契約違反と任意の改善提案を分けます。

## 用途別テンプレート

| Profile | 主な用途 | 重視すること |
|---|---|---|
| [base](templates/base/DESIGN.md) | 共通項目から設計する | 日本語の文字・改行・部品・検証条件 |
| [media](templates/media/DESIGN.md) | 記事、ブログ | 長文を読むリズム |
| [saas](templates/saas/DESIGN.md) | 管理画面、設定画面 | ラベル、フォーム、安定した密度 |
| [docs](templates/docs/DESIGN.md) | 技術文書、ヘルプ | 本文・コード・表の共存 |
| [dashboard](templates/dashboard/DESIGN.md) | KPI、監視画面 | 数値・表の走査性 |

迷う場合は[profile selector](docs/profile-selector.md)を使えます。各profileへbaseの全項目が自動継承される仕組みはありません。必要な規則を選び、自分のDESIGN.mdへまとめてください。

## 提供する部品

- [CSS recipes](recipes/)：日本語本文、見出し、和欧混植、フォームのCSS断片
- [mainの8種類のfixture](fixtures/fixture-matrix.md)：長文、混植見出し、長いURL、フォーム、表、モバイル幅、技術文書、展開アニメーション（`motion-expand`は未リリース）
- [Scorecard](validators/scorecard.md)：目視でPASS / WARN / FAILを判断する観点
- [Agent Skill](skills/japanese-ui-contract-review/SKILL.md)：契約を読み、検証し、原因のある層を修正する手順。利用するエージェントへの適応が必要です。
- [Examples](examples/)：設計例と、失敗・修正の実行例

DESIGN.mdは人間が編集する契約です。機械処理に必要なら、メタデータと検証項目をJSONへ出力できます。

```bash
python validators/contract.py export ../my-app/DESIGN.md -o design-contract.json
```

このJSONは生成物であり、別途手で編集する契約にはしません。契約全体を実行可能に変換するものでもありません。

## 開発・保守

PR、mainへの変更、週次スケジュールで契約検証とブラウザテストを実行します。既存fixtureはデスクトップとPixel 7設定のChromiumで検査し、新しいCLIの回帰テストはデスクトップChromiumを指定幅に変更して実行します。

CIの`rendered-validation-evidence`には画像、JSONメトリクス、HTMLレポート、失敗時のtraceが含まれます。CIでの保存期間は14日です。v0.3.0の公開判定に使ったEvidence ZIPと検証記録は[リリースの添付ファイル](https://github.com/hirokaji/jp-ui-contracts/releases/tag/v0.3.0)にも保存しています。READMEの比較画像と測定記録は`docs/images/`へ保存しています。

- [コントリビューション](CONTRIBUTING.md)
- [保守の進め方](docs/maintenance.md)
- [設計思想](docs/philosophy.md)
- [変更履歴](CHANGELOG.md)

## 公開バージョン

最新の公開リリースは[v0.3.1](https://github.com/hirokaji/jp-ui-contracts/releases/tag/v0.3.1)です。2026年11月2日に公開しました。タグ対象は`1a6b1e2baed6217aba649927669e03f5cb159f35`です。

[対象コミットのCI](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41427743810)、[公開しない検証](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41428191857)、[正式公開](https://github.com/hirokaji/jp-ui-contracts/actions/runs/41429015097)は成功しています。strict契約7件、Pythonテスト30件、CLI検証、ブラウザ27件成功・意図したスキップ1件を確認し、Evidence artifact `13132727036`を公開判定に使用しました。リリースには`rendered-validation-evidence.zip`と`release-verification.json`を添付しています。

rootの`RELEASE_MANIFEST.json`と[v0.3.1準備記録](docs/releases/v0.3.1.md)はタグ作成前の記録として固定しています。そこに残る候補表記は現在の公開状態を示しません。実際の公開記録はGitHub Releaseと添付検証記録を参照してください。[公開手順・条件](docs/v0.3-release-gate.md)も保全しています。

mainの通知設定比較例・要素検査・視覚レビューは公開後の追加で、v0.3.1タグには含まれません。次の公開には別の最終mainコミットのCIとEvidenceが必要です。v0.3.0の[manifest](docs/releases/v0.3.0-manifest.json)、タグ、公開物は維持しています。

以前の[v0.2.0](https://github.com/hirokaji/jp-ui-contracts/releases/tag/v0.2.0)のタグ・公開記録は維持しています。

## License

MIT。条件付き視覚レビュー内の翻案部分は、同文書に記したCC BY 4.0の出典・条件に従います。
