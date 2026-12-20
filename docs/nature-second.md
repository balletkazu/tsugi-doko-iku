# 川と森をたどる自然の手帖

利尻島の黄花から西表島の滝まで、19都道府県、23の国立公園を題材にした記念品48種を収録しました。氷が割れてできる道、隆起した火山の縞、海食洞の水しぶきなど、風景を形づくったものを手のひら大の模型と飾りにしました。岩場の動物や湿原の花は、絵や展示で見つけた記憶も残せます。 [48種の図版](screenshots/nature-second-art.jpg)

| 土地 | 絵に取り入れた特徴 |
| --- | --- |
| 北海道利尻富士町 | リシリヒナゲシの黄色い花と、砂礫地の色を描きました。 [環境省・利尻礼文サロベツ国立公園](https://www.env.go.jp/nature/nationalparks/list/rishiri-rebun-sarobetsu/spot/#PIN012) |
| 福島県猪苗代町 | 湖畔で凍りついたしぶき氷を、青く透ける立体にしました。 [環境省・磐梯朝日国立公園](https://www.env.go.jp/nature/nationalparks/list/bandai-asahi/spot/#PIN028) |
| 栃木県日光市 | 水に削られた火山岩を重ね、龍王峡の渓流を描きました。 [環境省・日光国立公園](https://www.env.go.jp/nature/nationalparks/list/nikko/spot/#PIN033) |
| 熊本県天草市 | 妙見岩を象の横顔に見立て、浅瀬を添えました。 [環境省・雲仙天草国立公園](https://www.env.go.jp/nature/nationalparks/list/unzen-amakusa/spot/#PIN002) |

地図では42市町から題材に進めます。代表点は既存の17点を再利用し、新しく25点を追加しました。印は市町を示します。希少な動植物の生息座標は扱いません。全48点について、本人が確認した自然観察・撮影・登山・観光・散策から獲得し、配置できることを確認しました。題材名と別名の134件で、既存品との重複授与が起きないことも確認しました。 [収録データ](../public/regional-nature-second.js) · [地図の代表点](../scripts/nature-second-towns.json) · [国土地理院](https://maps.gsi.go.jp/development/ichiran.html)

図版は `python scripts/paint-nature-second.py` で編集用台帳から再生成できます。Inkscape、Pillow、NumPyを使用します。 [編集用台帳](../scripts/nature-second-content.tsv) · [制作手順](regional-batch-production.md)
