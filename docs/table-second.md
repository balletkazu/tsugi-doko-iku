# 旅の食卓の手帖　第2編

八戸のせんべい汁から奄美のみきまで、12県・18市町の郷土料理20種を収録しました。代表点は既存の地域の手帖の地点を使っています。農林水産省の記事を確認し、料理の形や材料を読み取れる飾りとして、器や切り口を描き分けました。 [農林水産省「うちの郷土料理」](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/index.html) · [全収録品と個別出典](../public/regional-table-second.js)

![20種の郷土料理をもとにした記念品の形状比較](screenshots/table-second-art.jpg)

| 旅先 | 題材とデザイン |
| --- | --- |
| 三陸・宮古 | 細く刻んだ昆布を乾かした板と、煮物を並べた飾り。 [すき昆布の煮物](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/28_5_iwate.html) |
| 上総・下総 | 米、のり、卵、青菜で模様を巻く行事食。太いすしに桃色の花と葉を描きました。 [太巻ずし](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/futomaki_zushi_chiba.html) |
| 鳥取・福部 | 砂丘地で栽培されるらっきょうを、青く透ける瓶に漬けた形。 [らっきょう漬け](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/rakkyou_zuke_tottori.html) |
| 奄美 | 米とさつまいもを使う乳酸菌発酵飲料を、素焼きの杯で表現。 [みき](https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/miki_kagoshima.html) |

## 確認方法

20種すべての収録、獲得条件、配置、透過画像の切り出しを監査しました。各県で代表名・別名を使って、その一品だけが本人確認した食事の記録から届くことを確かめました。仮想の旅とおともの記録では獲得しません。

Chromiumの390pxと320px、表示倍率DPR 3で、鳥取のらっきょう漬けと奄美のみきを絵地図から探し、出典と体験を確認して図鑑に受け取り、家の配置を保存しました。

![鳥取の絵地図、図鑑の出典、配置画面と、奄美のみきの配置画面](screenshots/table-second-mobile.jpg)

`python scripts/paint-table-second.py` で透過シート2枚、図鑑データ、比較画像を再生成できます。 [制作台帳](../scripts/table-second-content.tsv) · [描画と切り出し](../scripts/paint-table-second.py)
