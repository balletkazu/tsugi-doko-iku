# 暮らしの跡をたどる手帖

北海道・北東北の縄文遺跡群の構成資産16件と関連資産2件、静岡の韮山反射炉を題材に、記念品19種を収録しました。御所野の土屋根、大船の深い竪穴、田小屋野で作られた貝輪など、土地ごとに異なる題材を選びました。記念品の文章には、資料から確認した事実と創作の説明を別々に載せています。 [19種の図版](screenshots/culture-second-art.jpg) · [縄文遺跡群の構成資産と関連資産](https://jomon-japan.jp/learn/jomon-sites/)

| 土地 | 記念品の題材 |
| --- | --- |
| 青森県七戸町 | 二ツ森貝塚から見つかった鹿角製の櫛。 [二ツ森貝塚](https://jomon-japan.jp/learn/jomon-sites/futatsumori) |
| 岩手県一戸町 | 焼失した竪穴建物の調査で分かった御所野の土屋根。 [御所野遺跡](https://jomon-japan.jp/learn/jomon-sites/goshono) |
| 北海道森町 | 駒ヶ岳の火山灰に覆われ、保存状態が良かった鷲ノ木の環状列石。 [鷲ノ木遺跡](https://jomon-japan.jp/learn/jomon-sites/washinoki) |
| 静岡県伊豆の国市 | 幕末の製鉄を伝える韮山のれんがと煙突。 [伊豆の国市の解説](https://www.city.izunokuni.shizuoka.jp/bunka_bunkazai/manabi/bunkazai/hansyaro/documents/hansyarotoha.html) |

5道県の15市町を扱います。既存の代表点を6件再利用し、国土地理院の住所検索データから9件を追加しました。地図の点は市町の代表点です。出土品や建物の所在地、見学方法は出典を開いて確認できます。 [市町と出典の台帳](../scripts/culture-second-towns.json) · [国土地理院](https://maps.gsi.go.jp/development/ichiran.html)

19種すべてを本人が確認した観光・アート鑑賞・撮影で獲得し、家に飾れます。59の題材名・別名と各対象活動を組み合わせた177件で、一つの記録に正しい記念品だけが届くことを確認しました。 [収録データ](../public/regional-culture-second.js) · [制作台帳](../scripts/culture-second-content.tsv)

Chromiumで、幅390pxの御所野と幅320pxの韮山を試しました。市町の手帖から出典を開き、本人が確認した体験として記録し、付与された品を自宅に配置して保存できました。 [スマートフォンの実画面](screenshots/culture-second-mobile.jpg)

図版は `python scripts/paint-culture-second.py` で再生成できます。InkscapeとPillowを使用します。 [地域品の制作工程](regional-batch-production.md)
