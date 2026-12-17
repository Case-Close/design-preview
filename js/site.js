/* ══════════════════════════════════════════
   CASE CLOSED — site.js
   Theme toggle · Scroll reveal · Counters
   ══════════════════════════════════════════ */

(function () {
    'use strict';

    /* ── 1. THEME TOGGLE ───────────────────────────────────────────
       Light is default. Dark class is added to <html> when toggled.
       Preference persisted in localStorage.
    ─────────────────────────────────────────────────────────────── */
    const STORAGE_KEY = 'cc-theme';

    function applyTheme(dark) {
        const html = document.documentElement;
        if (dark) {
            html.classList.add('dark');
        } else {
            html.classList.remove('dark');
        }
        updateToggleIcon(dark);
    }

    function updateToggleIcon(dark) {
        const btn = document.getElementById('theme-toggle-btn');
        if (!btn) return;
        const icon = btn.querySelector('.material-symbols-outlined');
        if (!icon) return;
        icon.textContent = dark ? 'light_mode' : 'dark_mode';
        icon.classList.add('spin');
        setTimeout(() => icon.classList.remove('spin'), 300);

        const label = btn.getAttribute('aria-label') || '';
        btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    }

    function initTheme() {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved === 'dark') {
            applyTheme(true);
        } else if (saved === 'light') {
            applyTheme(false);
        } else {
            // No preference saved — follow system
            const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
            applyTheme(prefersDark);
            // Also listen for system changes (without overriding a saved pref)
            if (window.matchMedia) {
                window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
                    if (!localStorage.getItem(STORAGE_KEY)) applyTheme(e.matches);
                });
            }
        }
    }

    function setupThemeToggle() {
        const btn = document.getElementById('theme-toggle-btn');
        if (!btn) return;
        btn.addEventListener('click', () => {
            const isDark = document.documentElement.classList.contains('dark');
            const next = !isDark;
            localStorage.setItem(STORAGE_KEY, next ? 'dark' : 'light');
            applyTheme(next);
        });
    }

    // Run immediately to avoid flash
    initTheme();


    /* ── 2. MOBILE NAV TOGGLE ──────────────────────────────────── */
    function setupMobileNav() {
        const btn = document.getElementById('mobile-menu-btn');
        const menu = document.getElementById('mobile-menu');
        if (!btn || !menu) return;

        btn.addEventListener('click', () => {
            const isOpen = menu.classList.contains('open');
            menu.classList.toggle('open', !isOpen);
            btn.setAttribute('aria-expanded', String(!isOpen));

            const icon = btn.querySelector('.material-symbols-outlined');
            if (icon) icon.textContent = isOpen ? 'menu' : 'close';
        });

        // Close on nav link click
        menu.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => {
                menu.classList.remove('open');
                btn.setAttribute('aria-expanded', 'false');
                const icon = btn.querySelector('.material-symbols-outlined');
                if (icon) icon.textContent = 'menu';
            });
        });
    }


    /* ── 3. STICKY HEADER SCROLL EFFECT ─────────────────────────── */
    function setupStickyHeader() {
        const header = document.querySelector('header[data-sticky]');
        if (!header) return;

        const onScroll = () => {
            header.classList.toggle('scrolled', window.scrollY > 8);
        };
        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }


    /* ── 4. SCROLL REVEAL ─────────────────────────────────────────
       Elements with .reveal or .reveal-left animate in when
       they enter the viewport (IntersectionObserver).
    ─────────────────────────────────────────────────────────────── */
    function setupScrollReveal() {
        const items = document.querySelectorAll('.reveal, .reveal-left');
        if (!items.length) return;

        if (!('IntersectionObserver' in window)) {
            // Fallback: just show everything
            items.forEach(el => el.classList.add('revealed'));
            return;
        }

        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('revealed');
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.12 });

        items.forEach(el => io.observe(el));
    }


    /* ── 5. ANIMATED COUNTERS ─────────────────────────────────────
       Add data-count="1840" to any element; it counts up from 0
       when it enters the viewport.
    ─────────────────────────────────────────────────────────────── */
    function easeOutQuart(t) {
        return 1 - Math.pow(1 - t, 4);
    }

    function animateCounter(el) {
        const rawTarget = el.getAttribute('data-count') || '0';
        // Strip non-numeric except dot/comma
        const numericStr = rawTarget.replace(/[^0-9.]/g, '');
        const target = parseFloat(numericStr);
        if (isNaN(target)) return;

        const prefix = rawTarget.match(/^[^0-9]*/)?.[0] || '';
        const suffix = rawTarget.match(/[^0-9.]*$/)?.[0] || '';
        const duration = 1200;
        const start = performance.now();

        function tick(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = easeOutQuart(progress);
            const current = Math.round(eased * target);
            el.textContent = prefix + current.toLocaleString() + suffix;

            if (progress < 1) {
                requestAnimationFrame(tick);
            } else {
                el.textContent = rawTarget;
                el.classList.add('animate-counter-glow');
            }
        }
        requestAnimationFrame(tick);
    }

    function setupCounters() {
        const counters = document.querySelectorAll('[data-count]');
        if (!counters.length) return;

        if (!('IntersectionObserver' in window)) {
            counters.forEach(animateCounter);
            return;
        }

        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    animateCounter(entry.target);
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.5 });

        counters.forEach(el => io.observe(el));
    }


    /* ── 6. LEADERBOARD FILTER TABS ───────────────────────────────
       .sector-tab elements: click to toggle active state.
    ─────────────────────────────────────────────────────────────── */
    function setupFilterTabs() {
        const tabs = document.querySelectorAll('.sector-tab');
        if (!tabs.length) return;

        tabs.forEach(tab => {
            tab.addEventListener('click', () => {
                tabs.forEach(t => {
                    t.classList.remove('tab-active');
                    t.setAttribute('aria-pressed', 'false');
                });
                tab.classList.add('tab-active');
                tab.setAttribute('aria-pressed', 'true');
            });
        });
    }


    /* ── 7. COUNTDOWN TIMER (Awards page) ─────────────────────────
       Looks for #cycle-countdown with data attributes.
    ─────────────────────────────────────────────────────────────── */
    function setupCountdown() {
        const el = document.getElementById('cycle-countdown');
        if (!el) return;

        const endOfMonth = new Date();
        endOfMonth.setMonth(endOfMonth.getMonth() + 1, 1);
        endOfMonth.setHours(0, 0, 0, 0);

        function updateCountdown() {
            const now = Date.now();
            const diff = endOfMonth.getTime() - now;
            if (diff <= 0) { el.textContent = '00D 00H 00M 00S'; return; }

            const d = Math.floor(diff / 86400000);
            const h = Math.floor((diff % 86400000) / 3600000);
            const m = Math.floor((diff % 3600000) / 60000);
            const s = Math.floor((diff % 60000) / 1000);

            el.textContent =
                String(d).padStart(2, '0') + 'D ' +
                String(h).padStart(2, '0') + 'H ' +
                String(m).padStart(2, '0') + 'M ' +
                String(s).padStart(2, '0') + 'S';
        }

        updateCountdown();
        setInterval(updateCountdown, 1000);
    }


    /* ── 8. SMOOTH ANCHOR SCROLL ──────────────────────────────────
       Intercept same-page anchor clicks for smooth scroll.
    ─────────────────────────────────────────────────────────────── */
    function setupSmoothAnchors() {
        document.querySelectorAll('a[href^="#"]').forEach(link => {
            link.addEventListener('click', (e) => {
                const id = link.getAttribute('href').slice(1);
                if (!id) return;
                const target = document.getElementById(id);
                if (!target) return;
                e.preventDefault();
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        });
    }


    /* ── 9. HERO ENTRANCE ANIMATION ───────────────────────────────
       Stagger hero children on load.
    ─────────────────────────────────────────────────────────────── */
    function setupHeroEntrance() {
        const hero = document.querySelector('[data-hero]');
        if (!hero) return;
        const children = hero.querySelectorAll('[data-hero-child]');
        children.forEach((child, i) => {
            child.style.animationDelay = `${i * 90}ms`;
            child.classList.add('animate-fade-up');
        });
    }


    /* ── 10. STEP TAB STEPPER ─────────────────────────────────────────
       Used on About page How-To section.
    ─────────────────────────────────────────────────────────────── */
    function setupStepTabs() {
        document.querySelectorAll('[data-step-group]').forEach(group => {
            const tabs = group.querySelectorAll('.step-tab');
            const panels = group.querySelectorAll('.step-panel');
            if (!tabs.length || !panels.length) return;

            function activate(index) {
                tabs.forEach((t, i) => {
                    t.classList.toggle('tab-active', i === index);
                    t.setAttribute('aria-selected', i === index ? 'true' : 'false');
                });
                panels.forEach((p, i) => {
                    if (i === index) {
                        p.removeAttribute('hidden');
                    } else {
                        p.setAttribute('hidden', '');
                    }
                });
            }

            tabs.forEach((tab, i) => {
                tab.addEventListener('click', () => activate(i));
                tab.addEventListener('keydown', (e) => {
                    if (e.key === 'ArrowRight') activate(Math.min(i + 1, tabs.length - 1));
                    if (e.key === 'ArrowLeft') activate(Math.max(i - 1, 0));
                });
            });

            activate(0);
        });
    }


    /* ── INIT ─────────────────────────────────────────────────────────── */
    document.addEventListener('DOMContentLoaded', () => {
        setupThemeToggle();
        setupMobileNav();
        setupStickyHeader();
        setupScrollReveal();
        setupCounters();
        setupFilterTabs();
        setupCountdown();
        setupSmoothAnchors();
        setupHeroEntrance();
        setupStepTabs();
    });

})();
