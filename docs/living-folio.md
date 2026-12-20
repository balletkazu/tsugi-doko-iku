# 暮らしの手帖　土地の食卓

秋田の燻し大根から沖縄の落花生豆腐まで、18都府県・22市町の郷土料理38種を収録しました。公的資料で料理の由来や材料を確認し、家に飾れる模型として器、切り口、盛り付けを描いています。横手市、松江市、三好市の代表点を追加しました。 [全収録品と個別出典](../public/regional-living-folio.js) · [農林水産省「うちの郷土料理」](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/index.html) · [地理院地図](https://maps.gsi.go.jp/)

絵地図の「地域の手帖」で品を選ぶと、事実の解説、模型の説明、個別の出典が開きます。本人が確認した「ご当地の食事」を記録し、図鑑に届いた模型を家に飾れます。地図の点は市町の代表点です。

![暮らし編の郷土料理模型38種](screenshots/living-folio-art.jpg)

## 動作確認

38種すべての公開、獲得条件、配置と絵の切り出しを監査しました。同じ県で代表名・別名76語を一件ずつ使い、本人確認した食事から該当の一点だけが届くことも確認しました。仮想やおともの記録では獲得条件を満たしません。

スマートフォン相当の Chromium、表示倍率DPR 3の390pxと320pxで、横手のいぶりがっこと祖谷のそば米雑炊を絵地図から見つけ、出典の後に訪問を確認し、獲得した模型を家に配置して保存しました。

![横手の絵地図・出典・配置画面と、祖谷のそば米雑炊の配置画面](screenshots/living-folio-mobile.jpg)

品名と本文、形状指定は制作台帳にあります。`python scripts/paint-living-folio.py --review docs/screenshots/living-folio-art.jpg` で透過シートと比較画像を再生成できます。 [制作台帳](../scripts/living-folio.txt) · [作画と切り出し](../scripts/paint-living-folio.py)
