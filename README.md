# サロンの手帖

一人美容室の店主が使う予約帳・会計・仕入れと、お客様がLINEから開く予約画面を体験できる日本語デモです。2026年6月16日（火）の架空の「美容室 こもれび」から始まります。

[店主デモを開く](https://aki0221.github.io/salon-no-techo/)　｜　[お客様の予約画面](https://aki0221.github.io/salon-no-techo/#customer)　｜　[配布用QRコード](https://aki0221.github.io/salon-no-techo/access-qr.svg)

## 起動

プロジェクトのルートで次を実行し、ブラウザーで http://localhost:3000/ を開きます。サイト本体は静的ファイルで構成され、ビルドやAPIキーの設定は不要です。

```sh
python3 -m http.server 3000 --directory site
```

## 試せる操作

1. 「電話の予約」でカットを選ぶと、初日の候補は13時と16時です。「お客様画面」で13時を予約すると、同じブラウザーの店主画面にも反映されます。予約の変更・取消、休みの設定・解除もできます。
2. 初期状態で山田様の予約を開き「15分おしている」を押すと、昼休みが12時15分から13時15分に移ります。先に13時の予約が入っていれば、影響するお客様が表示されます。
3. 「お会計」で店販品を追加して現金を選ぶと、来店履歴・売上・商品在庫が更新されます。領収書の見本を印刷できます。「会計と日締め」で経費と実際の現金額を入力し差額を確認できます。
4. 「在庫と発注」でカラー剤7番を6本注文し、「注文・納品」で荷物を受け取り、4本を検品します。2本は未着として残ります。「請求・支払い」で6本分の請求を記録すると差が表示され、残り2本の検品後に支払済みにできます。
5. 「お客様の手帖」で前回の施術を確認し、再来案内を希望した方に案内した想定で記録します。「店のしごと」で清掃・洗濯・手入れを完了できます。

## GitHub Pages

このリポジトリは **Deploy from a branch → gh-pages → / (root)** で配信します。`main` の更新時には GitHub Actions が業務ルールをテストします。公開するときはテスト済みの `site/` と配布用QRを `gh-pages` のルートに配置してpushします。GitHub Pagesがそのブランチを自動配信します。

配布用QRの再生成には `node scripts/pages-qr.cjs https://aki0221.github.io/salon-no-techo/` を実行します。生成先は `site/access-qr.svg` です。店主画面・お客様画面の「QRコード」からは、それぞれのURLをPNGで保存できます。

## 動作確認

```sh
node --test tests/model.test.cjs
```

## 保存と外部連携

データはブラウザーのlocalStorageに保存します。同じ配信元・ブラウザープロファイル内で両画面の台帳を共有します。端末間の共有、本人認証、実際のLINE送信・決済・取引先への発注は本番化時の接続項目です。デモには架空データを使用してください。

## 素材

店舗イメージ写真は [Unsplash](https://images.unsplash.com/photo-1600948836101-f9ffda59d250) から取得しました。QR生成は Kazuhiko Arase の [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) v1.4.4（MIT License）を同梱しています。
