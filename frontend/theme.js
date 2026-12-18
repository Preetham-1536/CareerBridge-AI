/* ==========================================================================
   Career Bridge — Theme Controller
   Manages Light, Dark (pure black) and System preferences using
   localStorage key "theme" and <html data-theme="light|dark">.
   ========================================================================== */

(function () {
    "use strict";

    var STORAGE_KEY = "theme";

    function readLegacyPref() {
        var oldTheme = localStorage.getItem("careerBridgeTheme");
        if (oldTheme === "light" || oldTheme === "dark" || oldTheme === "system") {
            return oldTheme;
        }
        var oldDark = localStorage.getItem("careerBridgeDarkMode");
        if (oldDark === "true") return "dark";
        if (oldDark === "false") return "light";
        return null;
    }

    function getPref() {
        try {
            var saved = localStorage.getItem(STORAGE_KEY);
            if (saved === "light" || saved === "dark" || saved === "system") {
                return saved;
            }
            var legacy = readLegacyPref();
            if (legacy) {
                localStorage.setItem(STORAGE_KEY, legacy);
                return legacy;
            }
        } catch (e) {
            /* ignore storage access errors */
        }
        return "dark";
    }

    function resolve(pref) {
        var mode = pref || getPref();
        if (mode === "dark") return "dark";
        if (mode === "light") return "light";
        var sysDark = window.matchMedia &&
            window.matchMedia("(prefers-color-scheme: dark)").matches;
        return sysDark ? "dark" : "light";
    }

    function syncToggleButtons(resolved, pref) {
        var isDark = resolved === "dark";
        document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
            btn.setAttribute("aria-pressed", isDark ? "true" : "false");
            btn.setAttribute(
                "aria-label",
                isDark ? "Switch to light theme" : "Switch to dark theme"
            );
            btn.setAttribute("data-resolved-theme", resolved);
        });

        document.querySelectorAll("[data-theme-choice]").forEach(function (btn) {
            var active = btn.getAttribute("data-theme-choice") === pref;
            btn.classList.toggle("is-active", active);
            btn.setAttribute("aria-pressed", active ? "true" : "false");
        });

        var darkCheckbox = document.getElementById("darkMode");
        if (darkCheckbox) darkCheckbox.checked = isDark;
    }

    function apply(pref, persist) {
        var mode = pref || getPref();
        var resolved = resolve(mode);
        document.documentElement.setAttribute("data-theme", resolved);
        document.documentElement.setAttribute("data-theme-pref", mode);
        if (persist) {
            try {
                localStorage.setItem(STORAGE_KEY, mode);
                localStorage.setItem("careerBridgeTheme", mode);
                localStorage.setItem("careerBridgeDarkMode", resolved === "dark" ? "true" : "false");
            } catch (e) {
                /* ignore storage errors */
            }
        }
        syncToggleButtons(resolved, mode);
        return resolved;
    }

    function toggle() {
        var current = document.documentElement.getAttribute("data-theme") || resolve();
        var next = current === "dark" ? "light" : "dark";
        return apply(next, true);
    }

    function initThemeControls() {
        var pref = getPref();
        var resolved = apply(pref, false);

        document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
            if (btn.dataset.themeWired === "1") return;
            btn.dataset.themeWired = "1";
            btn.addEventListener("click", function () {
                toggle();
            });
        });

        syncToggleButtons(resolved, pref);
    }

    apply(null, false);

    if (window.matchMedia) {
        var mql = window.matchMedia("(prefers-color-scheme: dark)");
        var onSystemChange = function () {
            if (getPref() === "system") {
                apply("system", false);
            }
        };
        if (mql.addEventListener) mql.addEventListener("change", onSystemChange);
        else if (mql.addListener) mql.addListener(onSystemChange);
    }

    document.addEventListener("DOMContentLoaded", initThemeControls);

    window.CareerBridgeTheme = {
        apply: apply,
        resolve: resolve,
        toggle: toggle,
        getPref: getPref,
        init: initThemeControls
    };
})();
