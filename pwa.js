//==================================================
// PWA登録処理　第15号
//==================================================

// 【1】Service Workerの登録

if ("serviceWorker" in navigator) {
    window.addEventListener("load", async function () {
        try {
            await navigator.serviceWorker.register("./sw.js");
            console.log("PWA登録成功");
        } catch (エラー) {
            console.error("PWA登録失敗", エラー);
        }
    });
}
