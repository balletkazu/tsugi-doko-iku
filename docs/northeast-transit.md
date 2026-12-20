# 田沢湖駅から湖畔と乳頭温泉郷へ

絵地図の秋田県で田沢湖畔や乳頭温泉郷を選ぶと、田沢湖駅前からの時刻表検索へ進めます。交通案内からは収録済みの停留所同士を検索できます。選んだ便をしおりに保存すると、発着時刻・乗降地点・収録済みの路線形状を開き直せます。 [羽後交通の時刻表一覧](https://ugokotsu.co.jp/rosen/timetable/index)

羽後交通の田沢湖地区の冬季フィードに含まれる乳頭線、田沢湖一周線、新玉川線を、2026年12月1日〜2027年3月31日分収録しました。停留所レコード74件、便レコード138件です。2026年12月19日に配布カタログ、ライセンス、公式時刻表、データの期間と例外日を照合しました。公式のGTFSから停留所・運行日・時刻・路線形状を検索用に加工し、配布元とZIPのバージョン、ハッシュを記録しています。 [羽後交通のGTFS](https://api.gtfs-data.jp/v2/organizations/ugokotsu/feeds/ugokotsu_tazawako) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ja) · [取込設定](../config/tazawako-transit.json)

例として2026年12月21日の10時30分以降を検索し、田沢湖駅前10時40分発、乳頭温泉11時27分着をGTFSの停車時刻と照合しました。同じ便は紙面上で田沢湖畔10時52分発、乳頭蟹場温泉11時28分着です。乳頭温泉と乳頭蟹場温泉は別の停留所です。12月26日の土曜ダイヤ、12月29日の年末年始ダイヤ、収録期間外の日付も検証しています。 [乳頭線の公式時刻表（PDF）](https://ugokotsu.co.jp/wp-content/jikoku/latest/nyuto2026.pdf) · [自動試験](../tests/hokuriku-transit.test.mjs)

区間運賃は未収録です。宿や施設までの最後の区間、運賃、運休・遅延や冬季の変更は出発前に公式案内で確認できます。徒歩は歩行可能な道から概算し、形状を収録していない徒歩区間は地図に両端を表示します。 [OpenStreetMap contributors（ODbL）](https://www.openstreetmap.org/copyright) · [FOSSGIS OSRM](https://routing.openstreetmap.de/about.html)

320pxと390px、DPR 3のChromiumで、絵地図からの検索、しおり保存・再読込・再検索を大和郡山とともに確認しました。比較画像では背景地図の通信を止め、同梱データの路線と乗降地点が表示されることを確認しています。既存の万葉線と小松・木場潟線でも同じ操作を再確認しました。 [モバイル試験](../tests/hokuriku-transit.browser.mjs)

![大和郡山は乗降地点、田沢湖は収録された路線を表示。左右の検索画面からしおりへ進む](screenshots/regional-transit-dec19-mobile.jpg)
