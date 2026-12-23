/* Background-seeded OKLCH tokens, exposed as a dependency-free classic script. */
(function () {
    "use strict";

    var STORAGE_KEY = "rcitrat.seed";
    var LAST_BG_KEY = "rcitrat.last-bg";
    var NAV_STATE_KEY = "rcitrat.nav";
    var READING_EXIT_KEY = "rcitrat.reading-exit";
    var THEME_KEY = "theme";
    var LOADER_SEEN_KEY = "rcitrat.initial-loader-seen";
    var INTERNAL_BACK_WINDOW_MS = 3000;
    var BACKGROUNDS = [
        { background: "1.webp", dark: [153, 30, 38], light: [131, 22, 29], caption: "二阶堂希罗 · 持棍抗狱" },
        { background: "2.webp", dark: [143, 94, 68], light: [127, 79, 54], caption: "爻光 · 崩坏：星穹铁道「吉凶之外」" },
        { background: "3.webp", dark: [107, 89, 109], light: [93, 76, 96], caption: "三月七 · 崩坏：星穹铁道" },
        { background: "4.webp", dark: [117, 126, 189], light: [58, 60, 85], caption: "戴因斯雷布 · 原神" },
        { background: "5.webp", dark: [158, 91, 144], light: [144, 77, 130], caption: "昔涟 · 崩坏：星穹铁道「翁法罗斯」" },
        { background: "6.webp", dark: [189, 117, 150], light: [84, 70, 76], caption: "星穹列车 · 愿此行，终抵群星" },
        { background: "7.webp", dark: [96, 90, 161], light: [79, 71, 132], caption: "流萤 · 「记忆是梦的开场白」" },
        { background: "8.webp", dark: [103, 104, 116], light: [94, 95, 107], caption: "流萤 · 春日手信" },
        { background: "9.webp", dark: [109, 85, 141], light: [88, 67, 114], caption: "流萤与开拓者 · 秘密基地的合影" },
        { background: "10.webp", dark: [157, 94, 90], light: [132, 68, 62], caption: "爱莉希雅 · 往世乐土" },
        { background: "11.webp", dark: [112, 108, 118], light: [102, 98, 109], caption: "31A 小队 · 炽焰天穹" },
        { background: "12.webp", dark: [168, 98, 76], light: [153, 88, 67], caption: "黑见茜香 · 夕阳下的秋千" },
        { background: "13.webp", dark: [25, 73, 133], light: [18, 61, 112], caption: "布洛妮娅 · 崩坏3" },
        { background: "14.webp", dark: [174, 117, 189], light: [94, 82, 99], caption: "二阶堂希罗 · 以死回溯" },
        { background: "15.webp", dark: [214, 126, 62], light: [178, 92, 36], caption: "琪亚娜 · 崩坏3「薪炎永燃」" },
        { background: "16.webp", dark: [204, 72, 138], light: [166, 46, 108], caption: "二阶堂希罗 · 配信少女的私密账号迷宫" },
        { background: "17.webp", dark: [196, 66, 78], light: [158, 42, 54], caption: "二阶堂希罗 · 提灯红夜" },
        { background: "18.webp", dark: [122, 134, 174], light: [86, 98, 136], caption: "古河渚与冈崎朋也 · CLANNAD「樱花坡道」" },
        { background: "19.webp", dark: [176, 76, 98], light: [138, 52, 74], caption: "樱羽艾玛 · 魔法少女的魔女审判" },
        { background: "20.webp", dark: [78, 166, 152], light: [52, 128, 118], caption: "樱羽艾玛 · 魔女化" },
        { background: "21.webp", dark: [114, 96, 182], light: [82, 66, 146], caption: "二阶堂希罗 · 回溯初醒" },
        { background: "22.webp", dark: [218, 134, 178], light: [174, 92, 136], caption: "樱羽艾玛与二阶堂希罗 · 终章「魔女安息」" },
        { background: "23.webp", dark: [184, 62, 76], light: [146, 40, 54], caption: "二阶堂希罗 · 碎镜之下" },
        { background: "24.webp", dark: [176, 112, 204], light: [132, 74, 162], caption: "爱莉希雅 · 真我·人之律者" },
        { background: "25.webp", dark: [208, 92, 146], light: [168, 58, 112], caption: "糖糖与超天酱 · 主播女孩重度依赖" },
        { background: "26.webp", dark: [206, 132, 58], light: [168, 98, 34], caption: "凯文 · 崩坏3「天火出鞘」" },
        { background: "27.webp", dark: [88, 178, 194], light: [54, 134, 152], caption: "砂狼白子 · 碧蓝档案" },
        { background: "28.webp", dark: [196, 112, 126], light: [154, 78, 94], caption: "爱莉希雅 · 暮色摩天轮" },
        { background: "29.webp", dark: [196, 122, 186], light: [148, 82, 142], caption: "爱莉希雅 · 崩坏3" },
        { background: "30.webp", dark: [204, 130, 68], light: [164, 94, 40], caption: "茅森月歌 · 夕阳舞台" },
        { background: "31.webp", dark: [68, 162, 154], light: [44, 124, 118], caption: "茅森月歌 · 炽焰天穹" },
        { background: "32.webp", dark: [96, 132, 198], light: [62, 96, 162], caption: "鸣濑白羽 · Summer Pockets" },
        { background: "33.webp", dark: [94, 156, 204], light: [60, 118, 166], caption: "鸣濑白羽 · Summer Pockets「盛夏午后」" },
        { background: "34.webp", dark: [156, 98, 192], light: [116, 66, 154], caption: "姬子与素子 · 崩坏：星穹铁道「二相乐园」" },
        { background: "35.webp", dark: [114, 146, 186], light: [78, 108, 148], caption: "神里绫华 · 原神「花时来信」" },
        { background: "36.webp", dark: [84, 176, 130], light: [50, 134, 92], caption: "远野汉娜与橘雪莉 · 骑着扫帚起飞" },
        { background: "37.webp", dark: [222, 134, 178], light: [178, 88, 134], caption: "由依与日向秀树 · Angel Beats!" },
        { background: "38.webp", dark: [122, 146, 202], light: [80, 104, 162], caption: "死后世界战线 · Angel Beats!" },
        { background: "39.webp", dark: [214, 72, 86], light: [172, 44, 58], caption: "天童爱丽丝 · UNRESPONSIVE" },
        { background: "40.webp", dark: [172, 72, 86], light: [134, 48, 62], caption: "二阶堂希罗与樱羽艾玛 · 午后回廊" },
        { background: "41.webp", dark: [164, 114, 214], light: [120, 72, 174], caption: "大黑塔 · 崩坏：星穹铁道" },
        { background: "42.webp", dark: [222, 136, 132], light: [182, 92, 90], caption: "塞西莉亚与劳伦斯 · 白圣女与黑牧师" },
        { background: "43.webp", dark: [82, 148, 212], light: [48, 108, 172], caption: "友利奈绪 · Charlotte" },
        { background: "44.webp", dark: [184, 146, 176], light: [138, 100, 132], caption: "立华奏 · Angel Beats!" },
        { background: "45.webp", dark: [134, 152, 224], light: [88, 108, 184], caption: "普拉娜与阿罗娜 · 碧蓝档案「一切奇迹的起点」" },
        { background: "46.webp", dark: [74, 168, 228], light: [38, 124, 188], caption: "补习部 · 碧蓝档案「伊甸园条约篇」" },
        { background: "47.webp", dark: [224, 134, 116], light: [182, 90, 74], caption: "亚托莉与斑鸠夏生 · ATRI -My Dear Moments-" }
    ];
    var FALLBACK = BACKGROUNDS[12];
    var pair = clonePair(FALLBACK);
    var hasChosenPair = false;
    var root = document.documentElement;
    var assetBase = (window.RCITRAT_ASSET_BASE || "").replace(/\/$/, "");

    function clamp(value, low, high) {
        return Math.min(high, Math.max(low, value));
    }

    function findBackground(file) {
        for (var i = 0; i < BACKGROUNDS.length; i += 1) {
            if (BACKGROUNDS[i].background === file) return BACKGROUNDS[i];
        }
        return null;
    }

    function clonePair(value) {
        var bg = value.background || FALLBACK.background;
        var entry = findBackground(bg);
        return {
            dark: (value.dark || FALLBACK.dark).slice(0, 3),
            light: (value.light || FALLBACK.light).slice(0, 3),
            background: bg,
            caption: typeof value.caption === "string" && value.caption
                ? value.caption
                : (entry && entry.caption ? entry.caption : "")
        };
    }

    function validRgb(value) {
        return Array.isArray(value) && value.length === 3 && value.every(function (channel) {
            return typeof channel === "number" && isFinite(channel) && channel >= 0 && channel <= 255;
        });
    }

    function safeLocalStorage() {
        try { return window.localStorage; } catch (error) { return null; }
    }

    function safeSessionStorage() {
        try { return window.sessionStorage; } catch (error) { return null; }
    }

    function toLinear(channel) {
        var value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
    }

    function toGamma(value) {
        return value <= 0.0031308 ? 12.92 * value : 1.055 * Math.pow(value, 1 / 2.4) - 0.055;
    }

    function rgbToOklch(rgb) {
        var r = toLinear(rgb[0]);
        var g = toLinear(rgb[1]);
        var b = toLinear(rgb[2]);
        var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
        var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
        var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
        var L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
        var A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
        var B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
        var h = Math.atan2(B, A) * 180 / Math.PI;
        if (h < 0) h += 360;
        return { l: L, c: Math.hypot(A, B), h: h };
    }

    function oklchToLinear(l, c, h) {
        var radians = h * Math.PI / 180;
        var a = c * Math.cos(radians);
        var b = c * Math.sin(radians);
        var l_ = l + 0.3963377774 * a + 0.2158037573 * b;
        var m_ = l - 0.1055613458 * a - 0.0638541728 * b;
        var s_ = l - 0.0894841775 * a - 1.291485548 * b;
        var L = l_ * l_ * l_;
        var M = m_ * m_ * m_;
        var S = s_ * s_ * s_;
        return [
            4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
            -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
            -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S
        ];
    }

    function oklchToHex(l, c, h) {
        var inGamut = function (channels) {
            return channels.every(function (channel) {
                return channel >= -0.0005 && channel <= 1.0005;
            });
        };
        var linear = oklchToLinear(l, c, h);
        if (!inGamut(linear)) {
            var low = 0;
            var high = c;
            for (var i = 0; i < 24; i += 1) {
                var mid = (low + high) / 2;
                if (inGamut(oklchToLinear(l, mid, h))) low = mid;
                else high = mid;
            }
            linear = oklchToLinear(l, low, h);
        }
        return "#" + linear.map(function (channel) {
            var value = Math.round(clamp(toGamma(clamp(channel, 0, 1)) * 255, 0, 255));
            return value.toString(16).padStart(2, "0");
        }).join("");
    }

    function hexToRgb(hex) {
        var value = parseInt(hex.slice(1), 16);
        return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
    }

    function makePalette(rgb, mode) {
        var seed = rgbToOklch(rgb);
        var c = seed.c;
        var h = seed.h;
        var primaryChroma = clamp(c, 0.02, 0.16);
        var limited = function (factor, cap) { return Math.min(c * factor, cap); };
        var ok = function (l, chroma) { return oklchToHex(l, chroma, h); };
        var accentL = mode === "dark" ? clamp(seed.l, 0.64, 0.8) : clamp(seed.l, 0.5, 0.6);
        var accent = ok(accentL, Math.max(c, 0.08));
        var accentRgb = hexToRgb(accent);

        if (mode === "dark") {
            return {
                "--hc-bg": ok(0.16, limited(0.12, 0.014)),
                "--hc-surface-1": ok(0.20, limited(0.16, 0.018)),
                "--hc-surface-2": ok(0.24, limited(0.20, 0.022)),
                "--hc-surface-3": ok(0.28, limited(0.24, 0.026)),
                "--hc-surface-4": ok(0.32, limited(0.28, 0.030)),
                "--hc-on": ok(0.95, limited(0.04, 0.008)),
                "--hc-on-2": ok(0.80, limited(0.12, 0.020)),
                "--hc-on-3": ok(0.64, limited(0.12, 0.022)),
                "--hc-primary": ok(0.80, primaryChroma * 0.85),
                "--hc-on-primary": ok(0.22, primaryChroma * 0.55),
                "--hc-primary-container": ok(0.38, primaryChroma * 0.8),
                "--hc-on-primary-container": ok(0.93, primaryChroma * 0.3),
                "--hc-accent": accent,
                "--hc-on-accent": accentL > 0.72 ? ok(0.20, primaryChroma * 0.5) : "#f8fcfe",
                "--hc-accent-rgb": accentRgb.join(", ")
            };
        }
        return {
            "--hc-bg": ok(0.982, limited(0.06, 0.006)),
            "--hc-surface-1": ok(0.956, limited(0.10, 0.012)),
            "--hc-surface-2": ok(0.932, limited(0.14, 0.016)),
            "--hc-surface-3": ok(0.905, limited(0.18, 0.020)),
            "--hc-surface-4": ok(0.876, limited(0.22, 0.024)),
            "--hc-on": ok(0.20, limited(0.10, 0.016)),
            "--hc-on-2": ok(0.40, limited(0.12, 0.020)),
            "--hc-on-3": ok(0.55, limited(0.12, 0.020)),
            "--hc-primary": ok(0.52, primaryChroma),
            "--hc-on-primary": "#f8fcfe",
            "--hc-primary-container": ok(0.88, primaryChroma * 0.42),
            "--hc-on-primary-container": ok(0.28, primaryChroma * 0.75),
            "--hc-accent": accent,
            "--hc-on-accent": "#f8fcfe",
            "--hc-accent-rgb": accentRgb.join(", ")
        };
    }

    function currentMode() {
        var storage = safeLocalStorage();
        var saved = storage ? storage.getItem(THEME_KEY) : null;
        return saved === "light" ? "light" : "dark";
    }

    function knownBackground(file) {
        return BACKGROUNDS.some(function (item) { return item.background === file; });
    }

    function readStoredPair() {
        var storage = safeSessionStorage();
        if (!storage) return null;
        try {
            var value = JSON.parse(storage.getItem(STORAGE_KEY));
            if (!value || !validRgb(value.dark) || !validRgb(value.light) || !knownBackground(value.background)) {
                return null;
            }
            return clonePair(value);
        } catch (error) {
            return null;
        }
    }

    function normalizeHref(href) {
        return String(href || "").split("#")[0];
    }

    function getNavigationType() {
        try {
            if (window.performance && typeof performance.getEntriesByType === "function") {
                var entries = performance.getEntriesByType("navigation");
                if (entries && entries[0] && entries[0].type) return entries[0].type;
            }
        } catch (error) { /* navigation timing is optional */ }
        try {
            if (window.performance && performance.navigation) {
                if (performance.navigation.type === 1) return "reload";
                if (performance.navigation.type === 2) return "back_forward";
            }
        } catch (error) { /* legacy navigation timing is optional */ }
        return "navigate";
    }

    function hasInternalReferrer() {
        try {
            return !!document.referrer
                && window.location.origin !== "null"
                && new URL(document.referrer).origin === window.location.origin;
        } catch (error) {
            return false;
        }
    }

    function readLastBackground() {
        var storage = safeLocalStorage();
        if (!storage) return null;
        try {
            var value = storage.getItem(LAST_BG_KEY);
            return knownBackground(value) ? value : null;
        } catch (error) {
            return null;
        }
    }

    function writeLastBackground(file) {
        var storage = safeLocalStorage();
        if (!storage || !knownBackground(file)) return;
        try { storage.setItem(LAST_BG_KEY, file); } catch (error) { /* storage is optional */ }
    }

    function readAndClearNavState() {
        var storage = safeSessionStorage();
        if (!storage) return null;
        var raw = null;
        try {
            raw = storage.getItem(NAV_STATE_KEY);
            storage.removeItem(NAV_STATE_KEY);
        } catch (error) {
            return null;
        }
        if (!raw) return null;
        try {
            var value = JSON.parse(raw);
            if (!value || typeof value.href !== "string" || typeof value.ts !== "number" || !isFinite(value.ts)) {
                return null;
            }
            return value;
        } catch (error) {
            return null;
        }
    }

    function chooseInitialPair() {
        var previous = readStoredPair();
        var lastNav = readAndClearNavState();
        var navigationType = getNavigationType();
        var internalReferrer = hasInternalReferrer();
        var currentHref = normalizeHref(window.location.href);
        var now = Date.now();
        var elapsed = lastNav ? (now - lastNav.ts) : Infinity;
        var recentDifferentInternalPage = Boolean(
            lastNav
            && lastNav.href !== currentHref
            && elapsed >= 0
            && elapsed <= INTERNAL_BACK_WINDOW_MS
        );
        var staleSameUrlRestore = Boolean(
            lastNav
            && lastNav.href === currentHref
            && elapsed > INTERNAL_BACK_WINDOW_MS
        );

        var keepInternalSeed = false;
        if (previous && navigationType !== "reload") {
            if (navigationType === "back_forward") {
                keepInternalSeed = recentDifferentInternalPage;
            } else {
                keepInternalSeed = internalReferrer && !staleSameUrlRestore;
            }
        }
        if (keepInternalSeed) return previous;

        var excluded = {};
        if (previous && previous.background) excluded[previous.background] = true;
        var lastBg = readLastBackground();
        if (lastBg) excluded[lastBg] = true;

        var choices = BACKGROUNDS.filter(function (item) {
            return !excluded[item.background];
        });
        var pool = choices.length ? choices : BACKGROUNDS;
        var picked = clonePair(pool[Math.floor(Math.random() * pool.length)] || FALLBACK);
        writeStoredPair(picked);
        writeLastBackground(picked.background);
        return picked;
    }

    function writeStoredPair(value) {
        var storage = safeSessionStorage();
        if (!storage) return;
        try { storage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch (error) { /* storage is optional */ }
    }

    function backgroundUrl(file) {
        var viewportWidth = Math.max(
            window.innerWidth || 0,
            window.screen && window.screen.width ? window.screen.width : 0
        ) || 1280;
        var targetWidth = Math.ceil(viewportWidth * Math.min(window.devicePixelRatio || 1, 2));
        var width = targetWidth <= 960 ? 960 : targetWidth <= 1920 ? 1920 : 2560;
        var filename = file.replace(/\.webp$/, "-" + width + ".webp");
        return assetBase + "/resource/backgrounds/" + filename;
    }

    var captionMountQueued = false;

    function syncBackgroundCaption() {
        var captionText = root.hasAttribute("data-reading-page") ? "" : (pair.caption || "");
        var apply = function () {
            if (!document.body) return false;
            var node = document.body.querySelector(".hc-bg-caption");
            if (!captionText) {
                if (node) node.textContent = "";
                return true;
            }
            if (!node) {
                node = document.createElement("div");
                node.className = "hc-bg-caption";
                node.setAttribute("aria-hidden", "true");
                document.body.insertBefore(node, document.body.firstChild);
            }
            node.textContent = captionText;
            return true;
        };

        if (apply() || captionMountQueued) return;
        captionMountQueued = true;
        var onReady = function () {
            captionMountQueued = false;
            syncBackgroundCaption();
        };
        if (typeof MutationObserver === "function") {
            var observer = new MutationObserver(function () {
                if (document.body) {
                    observer.disconnect();
                    onReady();
                }
            });
            observer.observe(root, { childList: true });
            document.addEventListener("DOMContentLoaded", function () {
                observer.disconnect();
                onReady();
            }, { once: true });
        } else {
            document.addEventListener("DOMContentLoaded", onReady, { once: true });
        }
    }

    function applyBackground() {
        syncBackgroundCaption();
        if (root.hasAttribute("data-playing") || root.hasAttribute("data-cover-background")) return;
        root.style.setProperty("--bg-image", "url('" + backgroundUrl(pair.background) + "')");
    }

    function applyLegacyChannels(rgb, palette) {
        var style = root.style;
        var channels = palette["--hc-accent-rgb"].split(",").map(function (value) {
            return parseInt(value.trim(), 10);
        });
        var light = palette["--hc-primary"];
        var lightRgb = hexToRgb(light);
        style.setProperty("--accent-r", channels[0]);
        style.setProperty("--accent-g", channels[1]);
        style.setProperty("--accent-b", channels[2]);
        style.setProperty("--accent-r2", lightRgb[0]);
        style.setProperty("--accent-g2", lightRgb[1]);
        style.setProperty("--accent-b2", lightRgb[2]);
        style.setProperty("--logo-sub-r", channels[0]);
        style.setProperty("--logo-sub-g", channels[1]);
        style.setProperty("--logo-sub-b", channels[2]);
        style.setProperty("--primary-rgb", palette["--hc-accent-rgb"]);
    }

    function syncThemeColor(color) {
        if (!color) return;
        document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
            meta.setAttribute("content", color);
            meta.removeAttribute("media");
        });
    }

    function applyMode(mode) {
        var resolved = mode === "light" ? "light" : "dark";
        var rgb = pair[resolved];
        var palette = makePalette(rgb, resolved);
        root.setAttribute("data-theme", resolved);
        root.style.colorScheme = resolved;
        Object.keys(palette).forEach(function (name) {
            root.style.setProperty(name, palette[name]);
        });
        syncThemeColor(palette["--hc-bg"]);
        applyLegacyChannels(rgb, palette);
        return palette;
    }

    function setSeedPair(dark, light, background) {
        if (validRgb(dark) && validRgb(light)) {
            pair = clonePair({
                dark: dark,
                light: light,
                background: knownBackground(background) ? background : pair.background
            });
            writeStoredPair(pair);
            writeLastBackground(pair.background);
            syncBackgroundCaption();
        }
        return applyMode(currentMode());
    }

    function setTransientPair(dark, light) {
        if (validRgb(dark) && validRgb(light)) {
            pair = clonePair({
                dark: dark,
                light: light,
                background: pair.background
            });
        }
        return applyMode(currentMode());
    }

    function restore() {
        if (!hasChosenPair) {
            pair = chooseInitialPair();
            hasChosenPair = true;
        } else {
            pair = readStoredPair() || pair;
        }
        applyBackground();
        return applyMode(currentMode());
    }

    window.RcitratColor = {
        setSeedPair: setSeedPair,
        setTransientPair: setTransientPair,
        applyMode: applyMode,
        restore: restore,
        getCurrentSeed: function () { return clonePair(pair); }
    };

    window.addEventListener("storage", function (event) {
        if (event.key === THEME_KEY || event.key === null) restore();
    });

    function readAndClearReadingExit() {
        var storage = safeSessionStorage();
        if (!storage) return null;
        var raw = null;
        try {
            raw = storage.getItem(READING_EXIT_KEY);
            storage.removeItem(READING_EXIT_KEY);
        } catch (error) {
            return null;
        }
        if (!raw) return null;
        try {
            var value = JSON.parse(raw);
            if (!value || typeof value.href !== "string" || typeof value.ts !== "number" || !isFinite(value.ts)) {
                return null;
            }
            return value;
        } catch (error) {
            return null;
        }
    }

    function mountReadingExitShade() {
        var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return;

        var attach = function () {
            if (!document.body) return false;
            var existing = document.body.querySelectorAll(".reading-background-shade.is-exiting");
            for (var i = 0; i < existing.length; i += 1) existing[i].remove();

            var shade = document.createElement("div");
            shade.className = "reading-background-shade is-exiting";
            shade.setAttribute("aria-hidden", "true");
            document.body.insertBefore(shade, document.body.firstChild);

            var cleaned = false;
            var cleanup = function () {
                if (cleaned) return;
                cleaned = true;
                if (shade.parentNode) shade.remove();
            };
            shade.addEventListener("animationend", cleanup, { once: true });
            setTimeout(cleanup, 1200);
            return true;
        };

        if (attach()) return;
        if (typeof MutationObserver === "function") {
            var observer = new MutationObserver(function () {
                if (attach()) observer.disconnect();
            });
            observer.observe(root, { childList: true });
            document.addEventListener("DOMContentLoaded", function () {
                observer.disconnect();
                attach();
            }, { once: true });
        } else {
            document.addEventListener("DOMContentLoaded", attach, { once: true });
        }
    }

    function setupReadingShadeTransition(fromBfcache) {
        var exitState = readAndClearReadingExit();
        if (!exitState) return;

        var navigationType = getNavigationType();
        if (!fromBfcache && navigationType === "reload") return;

        var currentHref = normalizeHref(window.location.href);
        if (exitState.href === currentHref) return;

        var elapsed = Date.now() - exitState.ts;
        var recent = elapsed >= 0 && elapsed <= INTERNAL_BACK_WINDOW_MS;
        if (!recent && !hasInternalReferrer()) return;

        if (root.hasAttribute("data-reading-page")) {
            root.classList.add("hc-reading-continue");
        } else {
            mountReadingExitShade();
        }
    }

    window.addEventListener("pageshow", function (event) {
        if (event.persisted) {
            restore();
            setupReadingShadeTransition(true);
        }
    });

    window.addEventListener("pagehide", function () {
        var storage = safeSessionStorage();
        if (!storage) return;
        var currentHref = normalizeHref(window.location.href);
        var now = Date.now();
        try {
            storage.setItem(NAV_STATE_KEY, JSON.stringify({
                href: currentHref,
                ts: now
            }));
            if (root.hasAttribute("data-reading-page")) {
                storage.setItem(READING_EXIT_KEY, JSON.stringify({
                    href: currentHref,
                    ts: now
                }));
            } else {
                storage.removeItem(READING_EXIT_KEY);
            }
        } catch (error) { /* storage is optional */ }
    });

    var resizeQueued = false;
    window.addEventListener("resize", function () {
        if (resizeQueued) return;
        resizeQueued = true;
        requestAnimationFrame(function () {
            resizeQueued = false;
            applyBackground();
        });
    }, { passive: true });

    function setupInitialLoader() {
        var navigationType = getNavigationType();
        if (navigationType === "back_forward") return;

        var seen = false;
        var storage = safeSessionStorage();
        try {
            seen = !!(storage && storage.getItem(LOADER_SEEN_KEY) === "1");
            if (storage) storage.setItem(LOADER_SEEN_KEY, "1");
        } catch (error) { /* storage is optional */ }

        if (navigationType !== "reload" && (seen || hasInternalReferrer())) return;

        root.classList.add("hc-initial-load");
        var finish = function () {
            setTimeout(function () {
                root.classList.add("hc-initial-load-done");
                setTimeout(function () {
                    root.classList.remove("hc-initial-load", "hc-initial-load-done");
                }, 420);
            }, 180);
        };
        if (document.readyState === "loading") {
            document.addEventListener("DOMContentLoaded", finish, { once: true });
        } else {
            finish();
        }
    }

    restore();
    setupInitialLoader();
    setupReadingShadeTransition(false);
})();
