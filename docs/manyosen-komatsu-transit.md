# 万葉線と小松市・木場潟線

富山と串本に続き、高岡・射水の万葉線と小松市の木場潟線を収録しました。絵地図の「高岡から海王丸へ」「小松駅から木場潟へ」から、対象路線の時刻表へ進めます。選んだ経路を端末のしおりに残し、保存時の発着時刻や地図を見たり、条件を指定して検索し直したりできます。

| 収録した路線 | 対象期間 | 停留所レコード | 便レコード |
| --- | --- | ---: | ---: |
| 万葉線 | 2026年9月1日〜2027年8月31日 | 47 | 358 |
| 小松市コミュニティバス 木場潟線 | 2026年10月1日〜2027年9月30日 | 28 | 12 |

2026年12月12日に公式カタログ、フィードの運行期間と例外日、停留所の番号、公開ライセンスを照合しました。GTFSの時刻、停留所、路線形状を検索用に加工しています。両フィードのライセンスはCC0 1.0。番号、ZIPのハッシュ、バージョンを同梱データに記録しています。 [万葉線 GTFS](https://api.gtfs-data.jp/v2/organizations/manyosen/feeds/manyosen) · [木場潟線 GTFS](https://api.gtfs-data.jp/v2/organizations/komatsucity/feeds/kibagatasen) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/deed.ja)

海王丸パークへは海王丸駅まで案内し、公式案内の「駅から徒歩約10分」を別に表示します。木場潟公園へは木場潟中央園地の停留所まで案内します。施設入口までの経路、区間運賃、フリー乗降、臨時便、運休や遅延は公式案内で確認できます。歩行可能な道をもとに停留所間の秒数を概算し、経路の形状を収録していない徒歩区間は地図に両端を表示します。 [海王丸パークのアクセス](https://www.kaiwomaru.jp/access/) · [万葉線公式](https://www.manyosen.co.jp/) · [小松市の運行案内](https://www.city.komatsu.lg.jp/soshiki/1985/rosenbasu/2/3198.html) · [OpenStreetMap contributors（ODbL）](https://www.openstreetmap.org/copyright) · [FOSSGIS OSRM](https://routing.openstreetmap.de/about.html)

## 試遊と再検証

Android相当のChromium（320pxと390px、DPR 3）で、絵地図の旅先選択、日時を指定した検索、乗り降りと路線の地図、しおりの保存、保存した条件の呼び出しまで操作しました。2026年12月14日の10時以降を例に、高岡駅10時00分発→海王丸10時47分着、小松駅11時30分発→木場潟中央園地11時54分着を公開時刻表と照合しました。2件の自動試験は、乗車形状・対象期間外の検索・未計算の区間運賃も検証します。

背景地図のタイルが届かない場合も、保存済みの路線形状、乗降地点、時刻、しおりは表示されます。復元時には取込済みの公式ZIPと歩行秒数の控えから6つのデータファイルを再生成し、リポジトリのファイルとバイト単位で照合しました。 [万葉線の取込設定](../config/manyosen-transit.json) · [木場潟線の取込設定](../config/komatsu-transit.json)

![万葉線と木場潟線の時刻、路線の地図、旅のしおり](screenshots/hokuriku-transit-mobile.jpg)

```sh
npm run build
node --test tests/hokuriku-transit.test.mjs
node tests/hokuriku-transit.browser.mjs
```
