/* Shared: background-seeded tonal theme, theme toggle and toast. */
(function() {
    var html = document.documentElement;
    var style = html.style;
    var assetBase = (window.RCITRAT_ASSET_BASE || "").replace(/\/$/, "");

    /* --- apply accent colors from array [r, g, b] --- */
    var applyAccent = function(r, g, b) {
        style.setProperty("--accent-r", r);
        style.setProperty("--accent-g", g);
        style.setProperty("--accent-b", b);
        /* hover / lighter variant */
        style.setProperty("--accent-r2", Math.min(255, r + 30));
        style.setProperty("--accent-g2", Math.min(255, g + 30));
        style.setProperty("--accent-b2", Math.min(255, b + 30));
        /* logo sub-color (more saturated) */
        style.setProperty("--logo-sub-r", Math.min(255, r + (r > 128 ? -20 : 30)));
        style.setProperty("--logo-sub-g", Math.min(255, g + (g > 128 ? -20 : 30)));
        style.setProperty("--logo-sub-b", Math.min(255, b + (b > 128 ? -20 : 30)));
    };
    var accentDark = [25, 73, 133];
    var accentLight = [18, 61, 112];
    var applyAccentFromTheme = function() {
        var colors = html.getAttribute("data-theme") === "light" ? accentLight : accentDark;
        applyAccent(colors[0], colors[1], colors[2]);
        if (window.RcitratColor) {
            window.RcitratColor.applyMode(html.getAttribute("data-theme") === "light" ? "light" : "dark");
        }
    };
    /* --- Toast container --- */
    var toastContainer = document.getElementById("toast-container");
    if (!toastContainer) {
        toastContainer = document.createElement("div");
        toastContainer.id = "toast-container";
        document.body.appendChild(toastContainer);
    }
    window.showToast = function(msg) {
        var t = document.createElement("div");
        t.className = "toast-item ic-host";
        var icon = document.createElement("hc-icon");
        icon.setAttribute("name", "check");
        var text = document.createElement("span");
        text.textContent = String(msg == null ? "" : msg);
        t.appendChild(icon);
        t.appendChild(text);
        toastContainer.appendChild(t);
        requestAnimationFrame(function() {
            t.classList.add("show");
            t.classList.add("ic-go");
        });
        setTimeout(function() {
            t.classList.remove("show");
            setTimeout(function() { t.remove(); }, 300);
        }, 2500);
    };

    /* --- Theme Toggle --- */
    var saved = "dark";
    try {
        saved = localStorage.getItem("theme") === "light" ? "light" : "dark";
    } catch (error) {
        saved = html.getAttribute("data-theme") === "light" ? "light" : "dark";
    }
    html.setAttribute("data-theme", saved);
    if (window.RcitratColor) window.RcitratColor.restore();

    var toggle = document.getElementById("themeToggle");
    if (toggle) {
        var sunIcon = toggle.querySelector(".icon-sun"),
            moonIcon = toggle.querySelector(".icon-moon"),
            themeIcon = toggle.querySelector('hc-icon[name="theme"]');
        var updateToggleIcon = function(mode) {
            if (sunIcon) sunIcon.style.display = mode === "light" ? "none" : "";
            if (moonIcon) moonIcon.style.display = mode === "light" ? "" : "none";
            if (themeIcon) themeIcon.setAttribute("data-theme", mode);
        };
        updateToggleIcon(saved);
        toggle.addEventListener("click", function() {
            var next = html.getAttribute("data-theme") === "light" ? "dark" : "light";
            html.setAttribute("data-theme", next);
            try { localStorage.setItem("theme", next); } catch (error) { /* storage is optional */ }
            updateToggleIcon(next);
            if (window.RcitratColor) window.RcitratColor.applyMode(next);
            else applyAccentFromTheme();
            toggle.classList.add("burst");
            setTimeout(function() { toggle.classList.remove("burst"); }, 600);
            /* update giscus theme */
            if (window.__giscusThemeUpdater) window.__giscusThemeUpdater(next);
        });
    }

    /* --- Session Background --- */
    var loadBg = function() {
        if (window.RcitratColor) return window.RcitratColor.restore();
        style.setProperty("--bg-image", "url('" + assetBase + "/resource/backgrounds/13.webp')");
    };
    window.loadBg = loadBg;

    /* --- bfcache recovery --- */
    window.addEventListener("pageshow", function(e) {
        if (e.persisted) {
            loadBg();
        }
    });
})();
