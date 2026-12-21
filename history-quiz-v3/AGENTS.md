# 暗記討伐の公開手順（4.21以降）

生徒向けの公開版を更新するときは、必ず次の順番を守る。教師管理ページや旧版は対象外。

1. history-quiz-v3/maintenance.json を active: true にする。estimatedMinutes または estimatedEnd（ISO 8601）を実際の予定に設定し、GitHub Pages の公開完了と生徒向け公開ページでの停止を確認。既存タブの15秒の確認周期を待つ。
2. メンテナンス中のまま変更を公開する。release を新しいバージョンへ変更し、history-quiz と history-quiz-v3 の生徒向け全7ページ（先生からの挑戦・通史編を含む）で maintenance.js の v と「タイトルへ」の href の v を一致させる。タイトルから各編へも maintenance.js が現在の v を付ける。変更した資産のバージョンも更新する。
3. 公開完了後に表示、問題、保存、操作を確認する。問題があれば修正するか安定版に戻す。
4. maintenance.json の active を false にして公開。通常利用に戻ったことを確認する。予定時刻を過ぎても自動解除しない。

メンテナンスのために生徒のアカウントや学習記録を閲覧しない。
