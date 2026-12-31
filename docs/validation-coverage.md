# 何を検査できるか

検査結果のPASSは、実行した検査の範囲にだけ適用します。契約ファイルの整合性、検証用HTMLの動作、利用者自身の画面は別の対象です。

## 検査の対応

| 対象 | コマンド・検査 | 自動化している範囲 | 残る確認 |
|---|---|---|---|
| DESIGN.md | `python validators/contract.py validate ...` | Locale / Profile / Review status、Validation Targetsの存在、CSSコードブロック内のbreak-all検出 | 指定値の妥当性、実装への適合、実際に誰がレビューしたか |
| 厳格モード | `validate --strict ...` | 上記に加えてValidation Targetsが3件以上あること | 項目数は検査の実施・網羅性を証明しない |
| 固定fixture | `npm run test:rendered` | 8種類のfixture（main。公開済みv0.3.1は7種類）、デスクトップChromiumとPixel 7設定のChromium、横はみ出しと一部の構造条件 | 利用者のアプリ、Firefox / WebKit、実機、全状態 |
| 利用者の画面 | `npm run check:ui -- --url ...` | 指定したローカルURL・画面幅での文書全体の横はみ出し | 契約への適合、部品内部の欠け、見た目、操作性 |
| 利用者の明示した要素（main・未リリース） | `check:ui --contract path/to/DESIGN.md` | 文書全体とMeasured Elements表の文字サイズ・行間・要素自身の収まり | 契約全体、祖先クリップ・重なり、操作・状態遷移 |
| 表・コード | fixture内の指定要素 | overflow-xがauto / scrollであること、対象が表示されること | 任意の表の自動認識、内容の読みやすさ |
| タップ対象 | mobile-wrap-stress内の指定要素 | モバイル設定で高さ44px以上 | 幅、間隔、全操作要素、アクセシビリティ全般 |
| 日本語フォーム | forms-ime-errors | 指定ラベル・補足・エラー・コントロールが表示されること | 実際のIME変換、候補表示、フォーカス操作 |
| 通知設定の比較例（mainの未リリース機能） | `tests/rendered/notification-settings.spec.mjs` | DESIGN.mdの指定4要素の文字サイズ・行間・局所overflow、4状態の内容保持、キーボード復旧 | 祖先によるクリップ、重なり、実IME、読み上げ、200%ズーム、実利用者評価 |
| モーション比較例（mainの未リリース機能） | `motion-expand` | 初期状態の文書全体の横はみ出し、fixture表示、スクリーンショット・寸法の保存 | 開閉中・開閉後の文字切れ、ラベル切り替え時の位置変化、reduced motion、契約との整合性は未自動化 |
| 読みやすさ・和欧混植・配色 | scorecardと目視 | 自動合否には含めない | 実フォント、改行、コントラスト、内容と用途に沿った判断 |
| アクセシビリティ任意層・320px／200%拡大 | `docs/accessibility-review.md` とscorecardの重大度で目視・操作確認 | 自動合否には含めない。コントラスト比、キーボード到達、名前の有無は項目ごとに手で確認する | スクリーンリーダー実機、支援技術の組み合わせ、利用者評価 |

## 利用者URLの検査仕様

`validators/overflow.mjs`はChromiumで指定ページを開き、次の条件を検査します。

`measuredElement.scrollWidth <= measuredElement.clientWidth + 1`

mainでは、`document.scrollingElement === document.body`かつルートの算出済み`scrollbar-gutter`が`auto`の場合、`measuredElement`は`body`です。それ以外は`document.documentElement`を測ります。互換モードでの誤判定修正（PR #33）は未リリースで、公開済みv0.3.1は常に`document.documentElement`を測ります。余白予約とhtml自体の幅指定を併用するケース、および互換モードで`scrollingElement`がnullになる実画面は未検証です。

許容差は1 CSS pxです。既存fixtureの文書全体の横はみ出し検査と同じ基準です。契約なしの動作はフォント・行間を照合しません。mainの`--contract`は`## Measured Elements`の表だけを追加検査し、自由記述のValidation Targetsは実行しません。

- 入力URLはHTTP(S)のlocalhost / 127.0.0.1 / [::1]に限定します。自身のアプリを起動した上で指定してください。
- ページのload完了、可視の待機要素、フォント読み込み完了を待ちます。SPAは実画面の準備完了を示す`--ready-selector`を指定してください。既定のbody表示だけでは、すべての非同期データの準備完了を保証しません。
- 既定は412 × 839 CSS px。これはデスクトップChromiumの表示幅変更であり、Pixel 7の実機やモバイルエミュレーションではありません。
- 画面幅・高さは240〜4096、各待機のタイムアウトは100〜120000ms。`--timeout`は処理全体の時間上限ではありません。
- リンクの巡回、ログイン、ボタンクリック、フォーム送信は行いません。ページ自身のJavaScriptと通信は通常どおり実行されます。
- 同一origin内のリダイレクトは許可し、最終URLを記録します。別originへの移動はERRORです。ログインページへ同一origin内で移動するアプリでは、目的画面固有の待機要素も指定してください。
- 新規ブラウザを使用するため、普段使うブラウザのログイン状態は引き継ぎません。

## 終了コードとEvidence

| 結果 | 終了コード | 意味 |
|---|---|---|
| PASS | 0 | 文書全体の横はみ出しが許容差以内。契約指定時は表の全要素もPASS |
| FAIL | 1 | 文書全体または契約表の測定条件に違反。対象不在・複数一致・不可視もFAIL |
| ERROR | 2 | 引数・起動・HTTP・待機・計測・保存などで検査が成立しない |

既定では`ui-evidence/run-*/`に実行ごとに新しいディレクトリを作成します。

- `report.json`：対象と最終URL、実行時刻、ブラウザバージョン、画面幅、実測値、判定、未検査項目
- `viewport.png`：その画面幅で見える範囲のスクリーンショット。横にはみ出した全内容を縮小して収める画像ではありません。

契約指定時はschemaVersion 2として、契約パス・読み取ったバイト列のSHA-256・指定条件と要素ごとの結果も保存します。契約なしはschemaVersion 1を維持します。読めない契約、不正な表・CSS selectorはERRORで、保存可能ならエラーレポートを残します。

引数エラーや出力ディレクトリ作成失敗ではレポートを保存できません。ブラウザ起動・HTTP・待機エラーは、保存可能ならERRORレポートを残します。測定後に画像保存が失敗した場合も全体はERRORです。

出力先は`--output`で変更できます。URLや画面に業務情報が含まれる場合、Evidenceにも含まれます。リポジトリの`.gitignore`は既定の`ui-evidence/`を除外しますが、独自の出力先は自身で管理してください。

## rendered test の失敗を追う

CI の `rendered-validation-evidence` を展開し、`playwright-report/` の失敗したテストで
`failure-attribution` を開きます。`test-results/<テスト別ディレクトリ>/failure-attribution.json`
と同じ内容です。fixture、テスト条件、project、再試行番号、エラーを記録し、ページがあれば
URL・viewport・同じディレクトリの画像名も記録します。原因の帰属は調査まで WARN とします。

失敗画像は `failure-<fixture>-<検査名>-<project>-<幅>x<高さ>-retry<番号>.png` です。
テスト開始後に Chromium の起動に失敗した場合も、起動エラーを同じ JSON に記録します。
撮影できない場合は `screenshot` が `null` になります。別プロセスの CLI は従来の
`ui-evidence/run-*/report.json` と取得できた `viewport.png` を参照してください。
証跡は Chromium のみで、Firefox / WebKit 互換は未保証です。

## PASSでも残る反例

契約なしの場合、`overflow: hidden`で部品内の文字を切り落とした画面は、文書全体が横に広がらなければPASSになります。これは「見切れがない」という検査ではありません。この限界を回帰テストでも明示しています。

また、縦スクロール下の内容、開いていないモーダル、入力後のエラー表示などは、その状態を用意しなければ評価できません。今回確認した画面と状態をレビュー記録へ記載してください。

## 契約と検査を増やすとき

DESIGN.mdを人間が編集する契約として維持します。自由記述の項目を、実装していない自動検査へ対応済みと扱わないでください。JSON exportは契約メタデータ等の投影であり、すべてのデザイン条件を実行する仕様ではありません。

新しい自動検査は、具体的な失敗例、判定対象、測定方法、未検査範囲をそろえて追加します。現在のv0.2.0公開記録や合格条件を後から書き換えません。

## 要素ごとの任意検査（mainの未リリース機能）

`validators/measured-elements.mjs`はPlaywrightテストから使う補助関数です。`check:ui`では`--contract <DESIGN.md>`を明示した場合だけ適用します（main・未リリース）。[通知設定のREADME](../examples/notification-settings/README.md)に契約表、呼び出し方、FAILと検査エラー、未検査範囲を記載しています。Pythonの静的validatorはこの任意表を検査せず、専用パーサーとブラウザテストで検査します。

CLI回帰試験は通知設定のbefore長文、afterの4状態を320 / 412 / 1440pxで測定します。装飾と明示的な横スクロールを加えた合成反例も検査し、`scroll-x`ならPASS、同じ要素を`fit`と宣言すればFAILを期待します。既存の契約表は変更しません。これらはデスクトップChromiumの幅変更で、Pixel 7・実機検証ではありません。CLIは状態遷移を操作せず、指定URLで用意された状態だけを計測します。
