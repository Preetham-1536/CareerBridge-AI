/* ==========================================================================
   Career Bridge — Motion Controller
   Plain vanilla JS (~140 lines). Only animates transform, opacity, stroke-dashoffset.
   Pages remain fully usable and readable if this file fails to load.
   ========================================================================== */

(function () {
    "use strict";

    var reducedMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* ------------------------------------------------------------------
       1. Page entrance (Hero 12px fade-up, 60ms stagger)
       ------------------------------------------------------------------ */
    function runHeroEntrance() {
        var items = document.querySelectorAll("[data-hero-stagger]");
        if (!items.length) return;
        items.forEach(function (el, idx) {
            if (reducedMotion) {
                el.classList.add("is-visible");
                return;
            }
            el.style.transitionDelay = (idx * 60) + "ms";
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    el.classList.add("is-visible");
                });
            });
        });
    }

    /* ------------------------------------------------------------------
       4. Counting numbers & filling bars
       ------------------------------------------------------------------ */
    function animateCount(el) {
        if (el.dataset.counted === "1") return;
        el.dataset.counted = "1";
        var target = parseFloat(el.getAttribute("data-count-to"));
        if (isNaN(target)) return;
        var suffix = el.getAttribute("data-count-suffix") || "";
        if (reducedMotion) {
            el.textContent = Math.round(target) + suffix;
            return;
        }
        var duration = 900;
        var start = performance.now();
        function frame(now) {
            var t = Math.min(1, (now - start) / duration);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = Math.round(target * eased) + suffix;
            if (t < 1) requestAnimationFrame(frame);
            else el.textContent = Math.round(target) + suffix;
        }
        requestAnimationFrame(frame);
    }

    function animateBars(root) {
        (root || document).querySelectorAll("[data-fill-width]").forEach(function (bar) {
            var pct = Math.max(0, Math.min(100, parseFloat(bar.getAttribute("data-fill-width")) || 0));
            var scale = (pct / 100).toFixed(4);
            if (reducedMotion) {
                bar.style.transform = "scaleX(" + scale + ")";
                return;
            }
            bar.style.transform = "scaleX(0)";
            requestAnimationFrame(function () {
                requestAnimationFrame(function () {
                    bar.style.transform = "scaleX(" + scale + ")";
                });
            });
        });
    }

    /* ------------------------------------------------------------------
       3 & 5. Scroll reveal (threshold 0.15, 70ms grid stagger, workflow line)
       ------------------------------------------------------------------ */
    function setupRevealObserver() {
        var revealNodes = document.querySelectorAll("[data-reveal], [data-count-to], .workflow");
        if (!revealNodes.length) return;

        document.querySelectorAll("[data-reveal], .workflow-step").forEach(function (el) {
            el.style.opacity = "";
            el.style.transform = "";
            el.style.transition = "";
        });

        if (reducedMotion || !("IntersectionObserver" in window)) {
            revealNodes.forEach(function (el) {
                el.classList.add("is-revealed");
                if (el.hasAttribute("data-count-to")) animateCount(el);
            });
            animateBars(document);
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                var target = entry.target;
                var staggerIdx = parseInt(target.getAttribute("data-stagger-index") || "0", 10);
                if (staggerIdx > 0) {
                    target.style.transitionDelay = (staggerIdx * 70) + "ms";
                }
                target.classList.add("is-revealed");
                if (target.hasAttribute("data-count-to")) animateCount(target);
                if (target.classList.contains("workflow")) {
                    target.querySelectorAll(".workflow-step").forEach(function (step, i) {
                        step.style.transitionDelay = (i * 180) + "ms";
                        step.classList.add("is-revealed");
                    });
                }
                target.querySelectorAll("[data-count-to]").forEach(animateCount);
                animateBars(target);
                observer.unobserve(target);
            });
        }, { threshold: 0.15 });

        document.querySelectorAll("[data-reveal-grid]").forEach(function (grid) {
            var children = grid.querySelectorAll("[data-reveal]");
            children.forEach(function (child, i) {
                child.setAttribute("data-stagger-index", String(i % 8));
            });
        });

        revealNodes.forEach(function (el) {
            observer.observe(el);
        });
    }

    /* ------------------------------------------------------------------
       7 & 8. Dynamic result animations (chips 25ms, cards 60ms, bars, counters)
       ------------------------------------------------------------------ */
    function observeDynamicResults() {
        var targets = ["resumeResult", "workspaceResult", "cxResult", "careerResult"];
        targets.forEach(function (id) {
            var container = document.getElementById(id);
            if (!container) return;
            var mo = new MutationObserver(function () {
                if (reducedMotion) {
                    container.querySelectorAll("[data-count-to]").forEach(animateCount);
                    animateBars(container);
                    return;
                }
                container.querySelectorAll(".analysis-section, .result-card, .career-advice-box").forEach(function (card, idx) {
                    card.classList.add("motion-cascade");
                    card.style.animationDelay = Math.min(idx * 60, 360) + "ms";
                });
                container.querySelectorAll(".skill-tag, .chip").forEach(function (chip, idx) {
                    chip.classList.add("motion-chip");
                    chip.style.animationDelay = Math.min(idx * 25, 450) + "ms";
                });
                container.querySelectorAll("[data-count-to]").forEach(animateCount);
                animateBars(container);
            });
            mo.observe(container, { childList: true, subtree: false });
        });
    }

    /* ------------------------------------------------------------------
       Shared mobile drawer toggle & modal focus trap
       ------------------------------------------------------------------ */
    function setupMobileNav() {
        var btn = document.getElementById("navToggle");
        var nav = document.getElementById("primaryNav");
        if (!btn || !nav || btn.dataset.navWired === "1") return;
        btn.dataset.navWired = "1";

        function closeNav() {
            nav.classList.remove("is-open");
            btn.setAttribute("aria-expanded", "false");
        }

        btn.addEventListener("click", function () {
            var open = nav.classList.toggle("is-open");
            btn.setAttribute("aria-expanded", open ? "true" : "false");
        });

        nav.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", closeNav);
        });

        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && nav.classList.contains("is-open")) {
                closeNav();
                btn.focus();
            }
        });
    }

    function setupModalFocusTrap() {
        var lastFocused = null;
        document.querySelectorAll(".modal").forEach(function (modal) {
            var mo = new MutationObserver(function () {
                var isOpen = modal.classList.contains("active") || modal.classList.contains("show");
                if (isOpen) {
                    lastFocused = document.activeElement;
                    var focusables = modal.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])');
                    if (focusables.length) focusables[0].focus();
                } else if (lastFocused && typeof lastFocused.focus === "function") {
                    lastFocused.focus();
                    lastFocused = null;
                }
            });
            mo.observe(modal, { attributes: true, attributeFilter: ["class"] });
        });

        document.addEventListener("keydown", function (e) {
            if (e.key !== "Tab") return;
            var openModal = document.querySelector(".modal.active, .modal.show");
            if (!openModal) return;
            var focusables = Array.prototype.slice.call(
                openModal.querySelectorAll('button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])')
            );
            if (!focusables.length) return;
            var first = focusables[0];
            var last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });
    }

    /* ------------------------------------------------------------------
       Hero ambient lighting IntersectionObserver (pause off-screen)
       ------------------------------------------------------------------ */
    function setupHeroAmbientObserver() {
        var hero = document.querySelector(".page-landing .hero");
        if (!hero || reducedMotion || !("IntersectionObserver" in window)) return;
        var ambientObs = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                hero.classList.toggle("is-ambient-paused", !entry.isIntersecting);
            });
        }, { threshold: 0.05 });
        ambientObs.observe(hero);
    }

    document.addEventListener("DOMContentLoaded", function () {
        document.documentElement.classList.add("motion-ready");
        runHeroEntrance();
        setupHeroAmbientObserver();
        setupRevealObserver();
        observeDynamicResults();
        setupMobileNav();
        setupModalFocusTrap();
    });
})();
