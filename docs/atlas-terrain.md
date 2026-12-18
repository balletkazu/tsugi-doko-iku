# 四季と見どころの絵地図

絵地図の陸地に、山並みと盆地を見分けやすくする陰影を重ねています。海岸線、琵琶湖、石狩川、最上川、利根川は元データの形に沿います。山並みの陰影は全国・地方を眺めるためのもので、町の単位まで拡大すると薄くなります。地図の紙色と水色は、日本時間で朝・昼・夕暮れ・夜と季節に合わせて変わります。実際の天候、等高線や登山道は実用地図や現地の案内で確認できます。

既存の見どころ45地点に、山頂、樹林、城、合掌造り、門、工房、湖、湿原、海岸、火山、滝の11種類の挿絵を描いています。今回追加した挿絵は16地点です。全国では候補を10地点に絞り、地方や都道府県に拡大するとほかの挿絵も出ます。重なる地点では表示の余白を取り、選択した地点を優先します。挿絵をタップすると、同じ見どころの説明や出典が開きます。国立公園の挿絵は、代表点に置いた見どころの目印です。

![スマートフォン相当の絵地図。陰影読み込み前、読み込み後、伊勢志摩、群馬県の拡大](screenshots/atlas-relief-mobile.jpg)

挿絵を選ぶと地図の下に見どころのカードが開き、場所の詳細、旅の栞、行き方へ進めます。 [伊勢志摩国立公園のカード](screenshots/atlas-ise-shima-details.jpg)

- 河川は Natural Earth 5.1.2 の 1:10m Rivers + Lake Centerlines を使用し、日本の3河川の線を抜き出しています。海岸線、行政境界、琵琶湖岸も引き続き Natural Earth の同縮尺のデータを使います。 [河川の元データ](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_10m_rivers_lake_centerlines.geojson) · [利用条件](https://www.naturalearthdata.com/about/terms-of-use/) · [抽出スクリプト](../scripts/prepare-atlas-rivers.py)
- 陰影は Natural Earth の 1:50m Shaded Relief Basic 2.0.0 を使用しています。WGS84の全国地図の範囲と同じ矩形に切り出し、色調を整えた約90 KiBのWebPにしています。海・湖の塗りと実用地図は別レイヤーです。 [陰影の詳細](https://www.naturalearthdata.com/downloads/50m-shaded-relief/50m-shaded-relief-basic/) · [元データZIP](https://naturalearth.s3.amazonaws.com/50m_raster/SR_50M.zip) · [生成スクリプト](../scripts/prepare-atlas-relief.py) · [利用条件](https://www.naturalearthdata.com/about/terms-of-use/)
- 45地点は既存台帳の山、世界遺産、国立公園、滝を参照しています。見どころは全国3,000件、収録市町村は1,495件です。国土地理院の実用地図へ切り替えられます。拡大した絵地図の距離目盛は目安です。 [見どころの整備](atlas-wikidata.md) · [地図とスタンプ帳の出典](national-atlas.md)

幅390px・DPR 3のChromiumで陰影読み込み前後の陸地と沖合を比較し、背景の海が影響を受けないことを確認しました。富士山と伊勢志摩の挿絵をタップし、春の朝と秋の夜、琵琶湖、群馬県の利根川を確認しました。幅320・390・768・1280pxで横あふれがないことを確認しました。Android実機での検証は残っています。

公開候補を使ったヘッドレスChromiumの試験では、3万件の模擬データで索引構築64ms、全国の絞り込み1ms、描画14msでした。各値は中央値です。描画は実際の絵地図と同じく、最大180件の見どころ候補から描いています。 [地図の検証コード](../tests/atlas.browser.mjs)
