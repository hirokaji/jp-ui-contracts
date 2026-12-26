# examples

初めての方は[10分ウォークスルー](../README.md#10分ウォークスルー)へ。[sample-saasの契約](sample-saas/DESIGN.md)を静的に検証してから、[通知設定の修正前後](overflow-walkthrough/README.md)で横はみ出しを比較します。[導入手順](../docs/getting-started.md)で自分のアプリへの適用まで説明しています。

以下は設計例です。固定fixtureのCI成功を、これらの画面や導入先の適合証明として扱わないでください。

- `sample-media/`
  - 記事メディア向けの例
  - 長文、mixed-script 見出し、URL、caption を確認しやすい
- `sample-saas/`
  - SaaS / 管理画面向けの例
  - フォーム、表、ラベル、mixed navigation を確認しやすい

`preview.html` はそのままブラウザで開けます。  
相対パスのCSSを安定して読み込みたい場合は、リポジトリのルートで簡易サーバーを立ててください。

```bash
python -m http.server 8000 --bind 127.0.0.1
```
