/* 緊急クエストの管理は終了しました。旧画面から現行の教員用画面に移動します。 */
(()=>{const current=document.currentScript;if(!current)return;const dest=new URL("teacher.html?v=4.32#challenge",current.src);if(location.href!==dest.href)location.replace(dest.href);})();
