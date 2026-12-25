//==================================================
// ボルト長さ計算　第14号
//==================================================

//==================================================
// 【1】材質表・余長表
//==================================================

// 1-1　材質表
const 材質表 = new Map([
    ["TC",  "S10T"],
    ["HTB", "F10T"],
    ["TB",  "SS400"]
]);

// 1-2　余長表
const 余長表 = new Map([

    // TCの余長
    ["TC", new Map([
        [16, 25],
        [20, 30],
        [22, 35],
        [24, 40],
        [27, 45],
        [30, 50]
    ])],

    // HTBの余長
    ["HTB", new Map([
        [12, 25],
        [16, 30],
        [20, 35],
        [22, 40],
        [24, 45],
        [27, 50],
        [30, 55]
    ])],

    // TBの余長（JASS 6登録値（一重ナット））
    // BOLT_SCALE_30_R5 登録CSVに基づく
    ["TB", new Map([
        [12, 20],
        [16, 26],
        [20, 30],
        [22, 35],
        [24, 37]
    ])]
]);

//==================================================
// 【2】画面部品
//==================================================

// 2-1　IDから画面部品を取得
const 取得 = id => document.getElementById(id);

const 呼び径   = 取得("呼び径");
const 板厚     = 取得("板厚");
const 合計表示 = 取得("合計表示");
const 内訳     = 取得("内訳");
const 結果     = 取得("結果");
const 案内     = 取得("案内");
const 複写     = 取得("複写");

// 2-2　計算状態と選択中の種類
let 計算済 = false;

const 種類取得 = () =>
    document.querySelector('input[name="種類"]:checked').value;

//==================================================
// 【3】PC・スマホ切替
//==================================================

// 3-1　強制表示とタッチ画面の判定
const 強制表示 = new URLSearchParams(location.search)
    .get("mobile");
const タッチ画面 = matchMedia("(pointer: coarse)");

// 3-2　画面更新（?mobile=1 でスマホ表示）
function 画面更新() {
    const 携帯 = 強制表示 === "1"
        || (強制表示 !== "0" && タッチ画面.matches);

    document.body.classList.toggle("mobile", 携帯);
    板厚.readOnly = 携帯;
    板厚.inputMode = 携帯 ? "none" : "decimal";
}

タッチ画面.addEventListener("change", 画面更新);
画面更新();

//==================================================
// 【4】選択変更・初期化
//==================================================

// 4-1　計算結果だけを消去
function 結果消去() {
    計算済 = false;
    合計表示.textContent = "";
    内訳.textContent = "";
    結果.textContent = "";
    案内.textContent = "";
    複写.disabled = true;
}

// 4-2　種類に応じた呼び径一覧の更新
function 径更新() {
    const 前径 = Number(呼び径.value);
    const 表 = 余長表.get(種類取得());

    呼び径.replaceChildren();

    for (const 径 of 表.keys()) {
        呼び径.add(new Option("M" + 径, String(径)));
    }

    // 選択済みの呼び径があれば維持する
    if (表.has(前径)) {
        呼び径.value = String(前径);
    }

    結果消去();
}

// 4-3　C・クリア（入力例も消去）
function 消去() {
    板厚.defaultValue = "";
    板厚.removeAttribute("placeholder");
    板厚.value = "";
    結果消去();

    if (!板厚.readOnly) {
        板厚.focus();
    }

    板厚.value = "";
}

//==================================================
// 【5】入力正規化・テンキー
//==================================================

// 5-1　全角文字と連続ピリオドの変換
function 正規化(s) {
    return s.normalize("NFKC")
        .replaceAll("..", ",");
}

// 5-2　PC入力時の文字変換
function 入力処理(e) {
    結果消去();

    // IME変換中は文字を変更しない
    if (e?.isComposing) {
        return;
    }

    const 前 = 板厚.value;
    const 後 = 正規化(前);

    if (前 !== 後) {
        const 位置 = 正規化(
            前.slice(0, 板厚.selectionStart)
        ).length;

        板厚.value = 後;
        板厚.setSelectionRange(位置, 位置);
    }
}

// 5-3　スマホ用テンキー処理
function テンキー処理(キー) {

    // Enter：計算
    if (キー === "enter") {
        計算();
        return;
    }

    // C：全消去
    if (キー === "clear") {
        消去();
        return;
    }

    // <<：末尾から1文字消去
    if (キー === "back") {
        板厚.value = 板厚.value.slice(0, -1);
    } else {
        // 計算後の数字入力は新しい入力として扱う
        if (計算済) {
            板厚.value = "";
        }

        if (板厚.value.length < 1024) {
            板厚.value = 正規化(板厚.value + キー);
        }
    }

    結果消去();
    板厚.scrollLeft = 板厚.scrollWidth;
}

//==================================================
// 【6】整数演算（単位：1/1000 mm）
//==================================================

// 6-1　板厚の合計
function 板厚合計(入力) {
    let 合計 = 0;

    for (const 項 of 入力.trim().split(",")) {
        const s = 項.trim();

        // 正の数、小数3桁までを許容する
        if (!/^[0-9]+(?:\.[0-9]{1,3})?$/.test(s)) {
            throw Error(
                "正の板厚を入力してください（小数3桁まで）。"
            );
        }

        // 整数部分と小数部分を分離
        const [整数, 小数 = ""] = s.split(".");

        // 1/1000 mm単位の整数へ変換
        const n = Number(整数) * 1000
            + Number((小数 + "000").slice(0, 3));

        // 数値と合計の範囲を確認
        if (!Number.isSafeInteger(n)
            || n <= 0
            || 合計 + n >= 1000000000) {
            throw Error(
                "各板厚は正の値、合計は1,000,000mm未満です。"
            );
        }

        合計 += n;
    }

    return 合計;
}

// 6-2　採用ボルト長さ（5mm単位）
function 採用長さ(全長) {
    // TC・HTB・TB共通：5mm単位、境界2.5mm
    // TBは本ソフト独自の積算上の丸め方式
    return Math.floor((全長 + 2500) / 5000) * 5;
}

// 6-3　表示用のmm単位へ変換
function 寸法(n) {
    return String(n / 1000);
}

// 6-4　計算処理
function 計算() {
    結果消去();
    板厚.value = 正規化(板厚.value);

    try {
        // 6-4-1　締付け長さと余長
        const 合計 = 板厚合計(板厚.value);
        const 種類 = 種類取得();
        const 径 = Number(呼び径.value);
        const 余長 = 余長表.get(種類).get(径);
        const 全長 = 合計 + Math.round(余長 * 1000);

        // 6-4-2　合計と計算内訳を表示
        合計表示.textContent = "= " + 寸法(合計);
        内訳.textContent =
            `締付け ${寸法(合計)} ＋ 余長 ${余長} ＝ ${寸法(全長)} mm`;

        // 6-4-3　採用ボルト長さを表示
        結果.textContent =
            `${材質表.get(種類)} ${種類} M${径}x${採用長さ(全長)}`;

        // 6-4-4　計算後の画面設定
        計算済 = true;
        複写.disabled = false;

        if (!板厚.readOnly) {
            板厚.select();
        }
    } catch (e) {
        // 入力エラーを案内欄へ表示
        案内.textContent = e.message;
    }
}

//==================================================
// 【7】PC用コピー
//==================================================

async function コピー() {
    if (複写.disabled) {
        return;
    }

    try {
        await navigator.clipboard.writeText(
            結果.textContent
        );
        案内.textContent = "コピーしました。";
    } catch {
        案内.textContent =
            "コピーできません。結果文字を直接選択してください。";
    }
}

//==================================================
// 【8】イベント登録
//==================================================

// 8-1　種類・呼び径の変更
for (const 部品 of document.querySelectorAll('input[name="種類"]')) {
    部品.addEventListener("change", 径更新);
}
呼び径.addEventListener("change", 結果消去);

// 8-2　PCの文字入力・Enter
板厚.addEventListener("input", 入力処理);
板厚.addEventListener("compositionend", 入力処理);

板厚.addEventListener("keydown", e => {
    if (e.key === "Enter" && !e.isComposing) {
        e.preventDefault();
        計算();
    }
});

// 8-3　PC用操作ボタン
取得("計算").addEventListener("click", 計算);
取得("クリア").addEventListener("click", 消去);
複写.addEventListener("click", コピー);

// 8-4　スマホ用テンキー
for (const 釦 of document.querySelectorAll("[data-key]")) {
    釦.addEventListener("click", () => {
        テンキー処理(釦.dataset.key);
    });
}

// 8-5　初期設定
径更新();
