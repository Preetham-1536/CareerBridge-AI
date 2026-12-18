/* ==========================================================================
   Career Bridge — Global Obsidian Aurora Spatial Background
   Full-viewport fixed canvas layer with minimal depth-layered dots,
   localized cursor displacement + parallax, and smooth idle recovery.
   ========================================================================== */

(function () {
    "use strict";

    const PALETTES = {
        dark: {
            speck: [166, 233, 227],
            accent: [54, 214, 195],
            mint: [131, 240, 223],
            glow1: "rgba(54, 214, 195, 0.11)",
            glow2: "rgba(67, 191, 213, 0.065)",
            cursorGlow: "rgba(54, 214, 195, 0.06)",
            baseMin: 0.13,
            baseSpan: 0.20,
            boostAlpha: 0.32
        },
        light: {
            speck: [71, 88, 102],
            accent: [15, 118, 110],
            mint: [8, 145, 178],
            glow1: "rgba(54, 214, 195, 0.09)",
            glow2: "rgba(67, 191, 213, 0.055)",
            cursorGlow: "rgba(15, 118, 110, 0.045)",
            baseMin: 0.14,
            baseSpan: 0.20,
            boostAlpha: 0.28
        }
    };

    const DESKTOP_AREA_PER_DOT = 7200;
    const MIN_DOTS = 55;
    const MAX_DOTS = 190;
    const INTERACTION_RADIUS = 180;
    const MAX_DISPLACEMENT = 12;

    let canvas = null;
    let ctx = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let dots = [];
    let rafId = null;
    let scrollY = 0;
    let targetScrollY = 0;
    let themeObserver = null;
    let reducedMotionMql = null;
    let finePointerMql = null;
    let destroyed = false;

    const pointer = {
        targetX: 0,
        targetY: 0,
        x: 0,
        y: 0,
        inside: false,
        strength: 0
    };

    function isReducedMotion() {
        return Boolean(reducedMotionMql && reducedMotionMql.matches);
    }

    function isInteractiveAllowed() {
        if (isReducedMotion()) return false;
        if (finePointerMql && !finePointerMql.matches) return false;
        return width >= 768;
    }

    function getTheme() {
        return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
    }

    function buildDots() {
        const area = Math.max(1, width * height);
        const count = Math.max(MIN_DOTS, Math.min(MAX_DOTS, Math.round(area / DESKTOP_AREA_PER_DOT)));
        dots = [];
        let seed = 4099;
        const rand = function () {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };
        for (let i = 0; i < count; i++) {
            const depth = 0.25 + rand() * 0.75;
            dots.push({
                x: rand() * width,
                y: rand() * height,
                depth: depth,
                size: 0.95 + depth * 1.15,
                alphaFactor: rand(),
                isAccent: rand() > 0.70
            });
        }
    }

    function displace(gx, gy, cx, cy, strength, radius, maxPush) {
        if (strength <= 0.002) return [gx, gy, 0];
        const dx = gx - cx;
        const dy = gy - cy;
        const d2 = dx * dx + dy * dy;
        const r2 = radius * radius;
        if (d2 >= r2 || d2 < 0.001) return [gx, gy, 0];
        const d = Math.sqrt(d2);
        const norm = 1 - d / radius;
        const weight = norm * norm * (3 - 2 * norm);
        const push = Math.sin(norm * Math.PI) * maxPush * strength;
        return [gx + (dx / d) * push, gy + (dy / d) * push, weight * strength];
    }

    function wrapMod(val, span) {
        if (span <= 0) return val;
        return ((val % span) + span) % span;
    }

    function drawFrame() {
        if (!ctx || !width || !height) return;

        const theme = getTheme();
        const pal = PALETTES[theme];
        const interactive = isInteractiveAllowed();
        const effStrength = interactive ? pointer.strength : 0;

        ctx.clearRect(0, 0, width, height);

        // Full-viewport Obsidian Aurora ambient lighting
        const g1 = ctx.createRadialGradient(
            width * 0.5, -height * 0.08, 10,
            width * 0.5, height * 0.08, Math.max(width, height) * 0.62
        );
        g1.addColorStop(0, pal.glow1);
        g1.addColorStop(1, "transparent");
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, width, height);

        const g2 = ctx.createRadialGradient(
            width * 0.86, height * 0.14, 10,
            width * 0.86, height * 0.14, Math.max(width, height) * 0.42
        );
        g2.addColorStop(0, pal.glow2);
        g2.addColorStop(1, "transparent");
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, width, height);

        const cx = pointer.x;
        const cy = pointer.y;

        if (effStrength > 0.01) {
            const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, INTERACTION_RADIUS * 1.1);
            cg.addColorStop(0, pal.cursorGlow);
            cg.addColorStop(1, "transparent");
            ctx.fillStyle = cg;
            ctx.fillRect(0, 0, width, height);
        }

        const offX = effStrength > 0.002 ? ((cx - width * 0.5) / Math.max(1, width)) * 14 * effStrength : 0;
        const offY = effStrength > 0.002 ? ((cy - height * 0.5) / Math.max(1, height)) * 14 * effStrength : 0;
        const scrollShift = isReducedMotion() ? 0 : scrollY * 0.14;

        for (let i = 0; i < dots.length; i++) {
            const d = dots[i];
            const baseX = wrapMod(d.x - offX * d.depth, width);
            const baseY = wrapMod(d.y - offY * d.depth - scrollShift * d.depth, height);
            const res = displace(baseX, baseY, cx, cy, effStrength, INTERACTION_RADIUS, MAX_DISPLACEMENT * d.depth);
            const px = res[0];
            const py = res[1];
            const w = res[2];

            const baseAlpha = pal.baseMin + d.depth * pal.baseSpan * (0.65 + 0.35 * d.alphaFactor);
            const alpha = Math.min(0.65, baseAlpha + w * pal.boostAlpha);
            const col = (d.isAccent || w > 0.12) ? (w > 0.28 ? pal.mint : pal.accent) : pal.speck;

            ctx.fillStyle = `rgba(${col[0]},${col[1]},${col[2]},${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(px, py, d.size + w * 0.65, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function tick() {
        rafId = null;
        if (destroyed) return;

        if (!isInteractiveAllowed()) {
            pointer.strength = 0;
            scrollY = targetScrollY;
            drawFrame();
            return;
        }

        const targetS = pointer.inside ? 1 : 0;
        pointer.strength += (targetS - pointer.strength) * 0.085;
        if (pointer.inside) {
            pointer.x += (pointer.targetX - pointer.x) * 0.13;
            pointer.y += (pointer.targetY - pointer.y) * 0.13;
        }
        scrollY += (targetScrollY - scrollY) * 0.18;

        drawFrame();

        const strengthMoving = Math.abs(targetS - pointer.strength) > 0.004;
        const pointerMoving = pointer.inside && (
            Math.abs(pointer.targetX - pointer.x) > 0.2 ||
            Math.abs(pointer.targetY - pointer.y) > 0.2
        );
        const scrollMoving = Math.abs(targetScrollY - scrollY) > 0.25;

        if (strengthMoving || pointerMoving || scrollMoving || pointer.inside) {
            rafId = window.requestAnimationFrame(tick);
        } else {
            pointer.strength = targetS;
            scrollY = targetScrollY;
            drawFrame();
        }
    }

    function scheduleTick() {
        if (destroyed || rafId !== null) return;
        if (!isInteractiveAllowed()) {
            drawFrame();
            return;
        }
        rafId = window.requestAnimationFrame(tick);
    }

    function handleResize() {
        if (!canvas || !ctx) return;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1280);
        height = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 720);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (!pointer.inside) {
            pointer.x = width * 0.5;
            pointer.y = height * 0.5;
        }
        buildDots();
        drawFrame();
    }

    function handlePointerMove(e) {
        if (e.pointerType === "touch" || !isInteractiveAllowed()) return;
        pointer.targetX = e.clientX;
        pointer.targetY = e.clientY;
        if (!pointer.inside) {
            pointer.x = pointer.targetX;
            pointer.y = pointer.targetY;
        }
        pointer.inside = true;
        scheduleTick();
    }

    function handlePointerLeave() {
        if (!pointer.inside) return;
        pointer.inside = false;
        scheduleTick();
    }

    function handleScroll() {
        targetScrollY = window.scrollY || window.pageYOffset || 0;
        if (isReducedMotion()) return;
        if (!isInteractiveAllowed()) {
            scrollY = targetScrollY;
            drawFrame();
            return;
        }
        scheduleTick();
    }

    function mount() {
        if (destroyed || canvas) return;
        if (!document.body) return;

        canvas = document.createElement("canvas");
        canvas.id = "cbSpatialBg";
        canvas.className = "cb-spatial-bg";
        canvas.setAttribute("aria-hidden", "true");
        document.body.insertBefore(canvas, document.body.firstChild);

        ctx = canvas.getContext("2d");
        if (!ctx) return;

        if (window.matchMedia) {
            reducedMotionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
            finePointerMql = window.matchMedia("(hover: hover) and (pointer: fine)");
            const onMediaChange = function () {
                if (!isInteractiveAllowed()) {
                    pointer.inside = false;
                    pointer.strength = 0;
                    if (rafId !== null) {
                        window.cancelAnimationFrame(rafId);
                        rafId = null;
                    }
                }
                drawFrame();
            };
            if (reducedMotionMql.addEventListener) reducedMotionMql.addEventListener("change", onMediaChange);
            if (finePointerMql.addEventListener) finePointerMql.addEventListener("change", onMediaChange);
        }

        scrollY = targetScrollY = window.scrollY || window.pageYOffset || 0;
        handleResize();

        window.addEventListener("resize", handleResize, { passive: true });
        window.addEventListener("pointermove", handlePointerMove, { passive: true });
        document.addEventListener("pointerleave", handlePointerLeave, { passive: true });
        window.addEventListener("blur", handlePointerLeave, { passive: true });
        window.addEventListener("scroll", handleScroll, { passive: true });

        themeObserver = new MutationObserver(function () {
            drawFrame();
        });
        themeObserver.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["data-theme"]
        });
    }

    function destroy() {
        destroyed = true;
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
        window.removeEventListener("resize", handleResize);
        window.removeEventListener("pointermove", handlePointerMove);
        document.removeEventListener("pointerleave", handlePointerLeave);
        window.removeEventListener("blur", handlePointerLeave);
        window.removeEventListener("scroll", handleScroll);
        if (themeObserver) {
            themeObserver.disconnect();
            themeObserver = null;
        }
        if (canvas && canvas.parentNode) {
            canvas.parentNode.removeChild(canvas);
        }
        canvas = null;
        ctx = null;
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mount);
    } else {
        mount();
    }

    window.addEventListener("pagehide", function (e) {
        if (!e.persisted && rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
    });

    window.CareerBridgeBackground = {
        mount,
        destroy,
        refresh: handleResize,
        getMode: function () {
            if (isReducedMotion()) return "static-reduced-motion";
            if (!isInteractiveAllowed()) return "static-touch";
            return "interactive-spatial-dots";
        }
    };
})();
