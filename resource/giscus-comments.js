(function () {
    "use strict";

    var root = document.getElementById("hc-giscus");
    if (!root || root.dataset.initialized === "true") return;
    root.dataset.initialized = "true";

    var GISCUS_ORIGIN = "https://giscus.app";
    var SESSION_KEY = "giscus-session";
    var config = {
        repo: root.dataset.repo || "",
        repoId: root.dataset.repoId || "",
        category: root.dataset.category || "",
        categoryId: root.dataset.categoryId || "",
        themeTemplate: root.dataset.themeTemplate || "/resource/giscus-theme.css"
    };
    var state = {
        iframe: null,
        frameReady: false,
        themeText: "",
        themeTimer: 0,
        themeRequest: 0,
        resizeMessages: 0
    };

    function storageGet(key) {
        try {
            return localStorage.getItem(key);
        } catch (_) {
            return null;
        }
    }

    function storageSet(key, value) {
        try {
            localStorage.setItem(key, value);
        } catch (_) {
            // The session can still be used for the current page load.
        }
    }

    function storageRemove(key) {
        try {
            localStorage.removeItem(key);
        } catch (_) {
            // Storage is optional.
        }
    }

    function readSession() {
        var url = new URL(window.location.href);
        var fromUrl = url.searchParams.get("giscus");
        if (fromUrl) {
            storageSet(SESSION_KEY, JSON.stringify(fromUrl));
            url.searchParams.delete("giscus");
            window.history.replaceState(null, document.title, url.href);
            return fromUrl;
        }

        var stored = storageGet(SESSION_KEY);
        if (!stored) return "";
        try {
            var parsed = JSON.parse(stored);
            return typeof parsed === "string" ? parsed : stored;
        } catch (_) {
            return stored;
        }
    }

    function pageUrl() {
        var url = new URL(window.location.href);
        url.searchParams.delete("giscus");
        url.hash = "";
        return url.href;
    }

    function pageTerm() {
        if (window.location.pathname.length < 2) return "index";
        return window.location.pathname.substring(1).replace(/\.\w+$/, "");
    }

    function metaContent(name) {
        var element =
            document.querySelector('meta[name="' + name + '"]') ||
            document.querySelector('meta[property="og:' + name + '"]');
        return element ? element.content : "";
    }

    function iframeSource(session) {
        var params = new URLSearchParams({
            origin: pageUrl(),
            repo: config.repo,
            repoId: config.repoId,
            category: config.category,
            categoryId: config.categoryId,
            term: pageTerm(),
            strict: "0",
            reactionsEnabled: "1",
            emitMetadata: "1",
            inputPosition: "top",
            theme: document.documentElement.getAttribute("data-theme") === "light"
                ? "light"
                : "transparent_dark"
        });
        var description = metaContent("description");
        if (description) params.set("description", description);
        if (session) params.set("session", session);
        return GISCUS_ORIGIN + "/zh-CN/widget?" + params.toString();
    }

    function mount(session) {
        var frame = document.createElement("div");
        frame.className = "hc-giscus-frame";

        var iframe = document.createElement("iframe");
        iframe.className = "giscus-frame";
        iframe.title = "评论";
        iframe.scrolling = "no";
        iframe.setAttribute("allow", "clipboard-write");
        iframe.src = iframeSource(session);
        iframe.addEventListener("load", function () {
            applyTheme();
        });

        frame.appendChild(iframe);
        root.replaceChildren(frame);
        state.iframe = iframe;
        state.frameReady = true;
        sendThemeBurst();
    }

    function reloadFrame() {
        if (!state.iframe) return;
        state.frameReady = true;
        state.resizeMessages = 0;
        state.iframe.src = iframeSource(readSession());
        sendThemeBurst();
    }

    function cssValue(style, name, fallback) {
        var value = style.getPropertyValue(name).trim();
        return value || fallback;
    }

    function rgbChannels(value, fallback) {
        var numbers = String(value || "").match(/\d+(?:\.\d+)?/g);
        if (!numbers || numbers.length < 3) return fallback;
        return numbers.slice(0, 3);
    }

    function rgba(channels, alpha) {
        return "rgba(" + channels.join(", ") + ", " + alpha + ")";
    }

    function themeValues() {
        var style = getComputedStyle(document.documentElement);
        var light = document.documentElement.getAttribute("data-theme") === "light";
        var channels = rgbChannels(
            cssValue(style, "--primary-rgb", ""),
            rgbChannels(cssValue(style, "--hc-accent-rgb", ""), light ? [33, 126, 168] : [78, 184, 245])
        );

        return {
            __HC_COLOR_SCHEME__: light ? "light" : "dark",
            __HC_FONT__: '"Segoe UI", -apple-system, BlinkMacSystemFont, system-ui, sans-serif',
            __HC_ACCENT__: "rgb(" + channels.join(", ") + ")",
            __HC_ACCENT_88__: rgba(channels, "0.88"),
            __HC_ACCENT_22__: rgba(channels, "0.22"),
            __HC_ACCENT_14__: rgba(channels, "0.14"),
            __HC_ACCENT_10__: rgba(channels, "0.1"),
            __HC_ACCENT_06__: rgba(channels, "0.06"),
            __HC_TEXT__: cssValue(style, "--text-color", light ? "rgba(24,25,27,.82)" : "rgba(255,255,255,.82)"),
            __HC_MUTED__: cssValue(style, "--text-secondary", light ? "rgba(24,25,27,.5)" : "rgba(255,255,255,.48)"),
            __HC_FAINT__: cssValue(style, "--text-muted", light ? "rgba(24,25,27,.32)" : "rgba(255,255,255,.3)"),
            __HC_SURFACE__: cssValue(style, "--box-color", light ? "rgba(255,255,255,.45)" : "rgba(16,19,24,.42)"),
            __HC_SURFACE_STRONG__: cssValue(style, "--sub-box-color", light ? "rgba(255,255,255,.62)" : "rgba(16,19,24,.65)"),
            __HC_BORDER__: rgba(channels, "0.16"),
            __HC_BORDER_SUBTLE__: rgba(channels, "0.09"),
            __HC_SHADOW__: cssValue(style, "--shadow-card", "none"),
            __HC_RADIUS__: cssValue(style, "--radius-lg", "12px"),
            __HC_RADIUS_MD__: cssValue(style, "--radius-md", "10px"),
            __HC_PILL__: cssValue(style, "--radius-pill", "9999px"),
            __HC_BUTTON_TEXT__: cssValue(style, "--btn-text-color", "#fff"),
            __HC_CODE_BG__: light ? "rgba(245, 247, 250, 0.78)" : "rgba(2, 5, 10, 0.42)",
            __HC_INPUT_BG__: light ? "rgba(255,255,255,.66)" : "rgba(6, 9, 14, 0.42)",
            __HC_DANGER__: light ? "#b42318" : "#ff938a",
            __HC_DANGER_BG__: light ? "rgba(180,35,24,.08)" : "rgba(255,99,88,.1)"
        };
    }

    function renderedTheme(template) {
        var values = themeValues();
        return Object.keys(values).reduce(function (css, token) {
            return css.split(token).join(values[token]);
        }, template);
    }

    async function loadThemeTemplate() {
        if (state.themeText) return state.themeText;
        var response = await fetch(config.themeTemplate, { cache: "no-store" });
        if (!response.ok) throw new Error("无法载入评论主题。");
        state.themeText = await response.text();
        return state.themeText;
    }

    async function applyTheme() {
        if (!state.frameReady || !state.iframe) return;
        var request = ++state.themeRequest;
        try {
            var template = await loadThemeTemplate();
            if (request !== state.themeRequest) return;
            var theme = "data:text/css;charset=utf-8," + encodeURIComponent(renderedTheme(template));
            state.iframe.contentWindow.postMessage(
                { giscus: { setConfig: { theme: theme } } },
                GISCUS_ORIGIN
            );
        } catch (error) {
            console.warn("Giscus 主题同步失败。", error);
        }
    }

    function scheduleTheme() {
        window.clearTimeout(state.themeTimer);
        state.themeTimer = window.setTimeout(applyTheme, 80);
    }

    function sendThemeBurst() {
        scheduleTheme();
        [350, 900, 1800, 3200, 5000, 8000, 12000, 20000].forEach(function (delay) {
            window.setTimeout(applyTheme, delay);
        });
    }

    function onMessage(event) {
        if (event.origin !== GISCUS_ORIGIN) return;
        var data = event.data && event.data.giscus;
        if (!data || typeof data !== "object") return;

        if (data.resizeHeight && state.iframe) {
            state.iframe.style.height = Math.max(288, Number(data.resizeHeight) || 0) + "px";
            if (state.resizeMessages < 3) {
                state.resizeMessages += 1;
                scheduleTheme();
            }
        }

        if (data.signOut || (data.error && /Bad credentials|Invalid state value|State has expired/.test(data.error))) {
            storageRemove(SESSION_KEY);
            reloadFrame();
            return;
        }

        if (data.discussion) {
            scheduleTheme();
        }
    }

    var session = readSession();
    mount(session);
    window.addEventListener("message", onMessage);
    window.addEventListener("pageshow", function (event) {
        if (event.persisted) scheduleTheme();
    });
    window.__giscusThemeUpdater = scheduleTheme;

    new MutationObserver(scheduleTheme).observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["data-theme", "style"]
    });

    scheduleTheme();
})();
