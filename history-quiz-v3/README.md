# 暗記討伐 第3版

- タイトル画面: /nakamahadaiji/history-quiz-v3/
- 遺跡・古墳・寺院編: sites-temples.html
- 第2版: /nakamahadaiji/history-quiz-v2/ （変更なし）
- 第1版: /nakamahadaiji/history-quiz/ （変更なし）
- 第3版は編ごとに独立した保存キーを使用する。現行編の初回起動では第2版の成績、カード、復習記録、鬼の途中保存を複製する。第2版側は更新しない。
- タイトル画面の「すべての称号」では登録済みの編ごとに分けて表示する。編内のカードはその編の保存記録のみを表示する。
- 新しい編は editions.js に編ID・名称・保存キー・ページを追加し、対応する問題データと画面を用意する。カード定義を変更する場合は cardDefs を編の登録情報に持たせる。現時点では遺跡・古墳・寺院編のみ公開。
- 緊急クエストの設定は teacher.html。第3版の quests.json を編集する。第2版のクエストには影響しない。
- Firebaseは未接続。現在は端末内保存。接続する場合は専用プロジェクトの設定と権限管理が必要。第3版のFirestore保存先は players_v3/{uid}/editions/{editionId} で、編ごとに分離する。
