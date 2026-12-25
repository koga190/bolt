//==================================================
// オフライン動作　第15号
//==================================================

// 【1】保存するファイル

const キャッシュ名 = "bolt-pwa-15";
const 保存一覧 = [
    "./index.html",
    "./style.css?v=14",
    "./app.js?v=14",
    "./pwa.js?v=15",
    "./manifest.json",
    "./BOLT.ico",
    "./icon-180.png",
    "./icon-192.png",
    "./icon-512.png"
];

// 【2】初回登録時にファイルを保存

self.addEventListener("install", function (イベント) {
    イベント.waitUntil((async function () {
        const 保存先 = await caches.open(キャッシュ名);
        await 保存先.addAll(保存一覧.map(パス =>
            new Request(パス, { cache: "reload" })
        ));
        await self.skipWaiting();
    })());
});

// 【3】旧バージョンの保存データを消去

self.addEventListener("activate", function (イベント) {
    イベント.waitUntil((async function () {
        const 一覧 = await caches.keys();
        for (const 名前 of 一覧) {
            if (名前.startsWith("bolt-pwa-") && 名前 !== キャッシュ名) {
                await caches.delete(名前);
            }
        }
        await self.clients.claim();
    })());
});

// 【4】保存済みファイルを優先して読み込む

self.addEventListener("fetch", function (イベント) {
    const 要求 = イベント.request;
    if (要求.method !== "GET" || new URL(要求.url).origin !== self.location.origin) {
        return;
    }
    イベント.respondWith((async function () {
        const 保存先 = await caches.open(キャッシュ名);
        if (要求.mode === "navigate") {
            const 画面 = await 保存先.match("./index.html");
            if (画面) {
                return 画面;
            }
        }
        const 保存済み = await 保存先.match(要求);
        if (保存済み) {
            return 保存済み;
        }
        return fetch(要求);
    })());
});
