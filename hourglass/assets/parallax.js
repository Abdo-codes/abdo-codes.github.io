(function () {
    'use strict';

    var reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var reducedMotion = reduceMotionQuery.matches;

    var PHASES = {
        focus: {
            src: '/hourglass/media/real-glass-swirl.mp4',
            poster: '/hourglass/media/real-glass-swirl-poster.webp',
            seek: 0,
            hex: '#E88033',
            plate: 'amber',
            readout: 'Auto (Phases) \u00B7 25m Focus \u00B7 Amber'
        },
        shortBreak: {
            src: '/hourglass/media/real-phase-mint.mp4',
            poster: '/hourglass/media/real-phase-mint-poster.webp',
            seek: 0,
            hex: '#2EAD8F',
            plate: 'mint',
            readout: 'Auto (Phases) \u00B7 5m Short Break \u00B7 Mint'
        },
        longBreak: {
            src: '/hourglass/media/real-phase-cobalt.mp4',
            poster: '/hourglass/media/real-phase-cobalt-poster.webp',
            seek: 0,
            hex: '#408AE0',
            plate: 'cobalt',
            readout: 'Auto (Phases) \u00B7 15m Long Break \u00B7 Cobalt'
        }
    };

    var SWATCHES = {
        amber: {
            src: '/hourglass/media/real-glass-swirl.mp4',
            poster: '/hourglass/media/real-glass-swirl-poster.webp',
            seek: 0,
            hex: '#E88033',
            plate: 'amber',
            readout: 'Amber \u00B7 Hourglass Pro Palette'
        },
        mint: {
            src: '/hourglass/media/real-phase-mint.mp4',
            poster: '/hourglass/media/real-phase-mint-poster.webp',
            seek: 0,
            hex: '#2EAD8F',
            plate: 'mint',
            readout: 'Mint \u00B7 Hourglass Pro Palette'
        },
        cobalt: {
            src: '/hourglass/media/real-phase-cobalt.mp4',
            poster: '/hourglass/media/real-phase-cobalt-poster.webp',
            seek: 0,
            hex: '#408AE0',
            plate: 'cobalt',
            readout: 'Cobalt \u00B7 Hourglass Pro Palette'
        },
        rose: {
            src: '/hourglass/media/real-pro-palettes.mp4',
            poster: '/hourglass/media/real-pro-palettes-poster.webp',
            seek: 0.1,
            end: 2.6,
            hex: '#E0577D',
            plate: 'amber',
            readout: 'Rose \u00B7 Hourglass Pro Palette'
        },
        lavender: {
            src: '/hourglass/media/real-pro-palettes.mp4',
            poster: '/hourglass/media/real-pro-palettes-poster.webp',
            seek: 3.45,
            end: 5.6,
            hex: '#8C6EE8',
            plate: 'cobalt',
            readout: 'Lavender \u00B7 Hourglass Pro Palette'
        },
        gold: {
            src: '/hourglass/media/real-pro-palettes.mp4',
            poster: '/hourglass/media/real-pro-palettes-poster.webp',
            seek: 6.45,
            end: 8.6,
            hex: '#DBAB2E',
            plate: 'amber',
            readout: 'Gold \u00B7 Hourglass Pro Palette'
        },
        graphite: {
            src: '/hourglass/media/real-pro-palettes.mp4',
            poster: '/hourglass/media/real-pro-palettes-poster.webp',
            seek: 9.45,
            end: 11.85,
            hex: '#6E788A',
            plate: 'cobalt',
            readout: 'Obsidian \u00B7 Hourglass Pro Palette'
        }
    };

    var body = document.body;
    var heroEl = document.querySelector('.hero-runway');
    var glassSection = document.getElementById('optical-glass');
    var heroPlanes = Array.prototype.slice.call(document.querySelectorAll('.hero-plane[data-depth]'));
    var heroEditorial = document.querySelector('.hero-editorial');
    var glassChips = Array.prototype.slice.call(document.querySelectorAll('.callout-chip[data-reveal]'));
    var parallaxNodes = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    var flipVideo = document.getElementById('flip-video');
    var flipTelemetry = document.getElementById('flip-telemetry');
    var manualFlipBtn = document.getElementById('manual-flip-btn');

    var pointerX = 0;
    var pointerY = 0;
    var metrics = {
        vh: window.innerHeight || 900,
        vw: window.innerWidth || 1440,
        heroTop: 0,
        heroSpan: 1,
        floatingThreshold: 500,
        glassTop: 0,
        glassSpan: 1,
        bentoRects: []
    };

    function clamp01(v) {
        return v < 0 ? 0 : (v > 1 ? 1 : v);
    }

    function hexToRgbArray(hex) {
        var clean = hex.replace('#', '');
        if (clean.length === 3) {
            clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
        }
        var n = parseInt(clean, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function measure() {
        metrics.vh = window.innerHeight || 900;
        metrics.vw = window.innerWidth || 1440;
        var sy = window.scrollY || 0;

        if (heroEl) {
            var hr = heroEl.getBoundingClientRect();
            metrics.heroTop = hr.top + sy;
            metrics.heroSpan = Math.max(1, hr.height - metrics.vh);
            var heroActions = heroEl.querySelector('.actions');
            if (metrics.vw <= 900 || reducedMotion) {
                var actionsBottom = heroActions ? (heroActions.getBoundingClientRect().bottom + sy - 54) : (hr.top + sy + hr.height * 0.55);
                metrics.floatingThreshold = Math.max(160, actionsBottom);
            } else {
                metrics.floatingThreshold = hr.top + sy + Math.min(metrics.heroSpan * 0.45, 360);
            }
        }
        if (glassSection) {
            var gr = glassSection.getBoundingClientRect();
            metrics.glassTop = gr.top + sy;
            metrics.glassSpan = Math.max(1, gr.height - metrics.vh);
        }
        metrics.bentoRects = parallaxNodes.map(function (el) {
            var r = el.getBoundingClientRect();
            return {
                el: el,
                top: r.top + sy,
                height: r.height || 1,
                speed: parseFloat(el.getAttribute('data-parallax')) || 0.08
            };
        });
    }

    var rafScheduled = false;
    function renderScroll() {
        rafScheduled = false;
        var sy = window.scrollY || 0;
        var vh = metrics.vh;
        var isDesktopParallax = !reducedMotion && metrics.vw > 900;

        body.classList.toggle('is-scrolled', sy > metrics.floatingThreshold);

        if (isDesktopParallax) {
            var heroP = clamp01((sy - metrics.heroTop) / metrics.heroSpan);
            heroPlanes.forEach(function (plane) {
                var depth = parseFloat(plane.getAttribute('data-depth')) || 0;
                var yShift = -heroP * 110 * depth;
                var px = plane.getAttribute('data-pointer') ? pointerX * 16 : 0;
                var py = plane.getAttribute('data-pointer') ? pointerY * 12 : 0;
                var scale = plane.classList.contains('plane-video') ? (1 + heroP * 0.1) : 1;
                plane.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + (yShift + py).toFixed(1) + 'px,0) scale(' + scale.toFixed(3) + ')';
            });
            if (heroEditorial) {
                var edY = -heroP * 56;
                var edOp = clamp01(1 - Math.max(0, (heroP - 0.28) / 0.62));
                heroEditorial.style.transform = 'translate3d(0,' + edY.toFixed(1) + 'px,0)';
                heroEditorial.style.opacity = edOp.toFixed(3);
            }

            if (glassSection) {
                var glassP = clamp01((sy - metrics.glassTop) / metrics.glassSpan);
                glassSection.style.setProperty('--glass-p', glassP.toFixed(3));
                glassChips.forEach(function (chip) {
                    var threshold = parseFloat(chip.getAttribute('data-reveal')) || 0;
                    chip.classList.toggle('is-lit', glassP >= threshold);
                });
            }

            metrics.bentoRects.forEach(function (item) {
                var rel = ((sy + vh * 0.5) - (item.top + item.height * 0.5)) / vh;
                var dy = Math.max(-42, Math.min(42, -rel * 90 * item.speed));
                item.el.style.transform = 'translate3d(0,' + dy.toFixed(1) + 'px,0)';
            });
        } else {
            heroPlanes.forEach(function (plane) {
                plane.style.transform = '';
            });
            if (heroEditorial) {
                heroEditorial.style.transform = '';
                heroEditorial.style.opacity = '';
            }
            parallaxNodes.forEach(function (el) {
                el.style.transform = '';
            });
            if (glassSection) {
                glassSection.style.setProperty('--glass-p', '0.5');
                glassChips.forEach(function (chip) { chip.classList.add('is-lit'); });
            }
        }
    }

    function requestScrollRender() {
        if (!rafScheduled) {
            rafScheduled = true;
            requestAnimationFrame(renderScroll);
        }
    }

    window.addEventListener('scroll', requestScrollRender, { passive: true });
    window.addEventListener('resize', function () {
        measure();
        requestScrollRender();
    }, { passive: true });
    window.addEventListener('load', function () {
        measure();
        requestScrollRender();
    }, { passive: true });

    if (heroEl && !reducedMotion) {
        heroEl.addEventListener('pointermove', function (e) {
            if (e.pointerType !== 'mouse') return;
            pointerX = ((e.clientX / (metrics.vw || 1440)) - 0.5) * 2;
            pointerY = ((e.clientY / (metrics.vh || 900)) - 0.5) * 2;
            requestScrollRender();
        }, { passive: true });
    }

    /* ==========================================================================
       CHAPTER 3: REAL 180-DEGREE FLIP VIDEO SYNC & REPLAY
       ========================================================================== */
    function updateFlipTelemetryForTime(t) {
        if (!flipTelemetry) return;
        if (t < 4.3) {
            flipTelemetry.textContent = 'Amber Focus completing \u00B7 00:03 \u2192 00:00';
        } else if (t < 5.1) {
            flipTelemetry.textContent = '180\u00B0 Metal flip in motion';
        } else {
            flipTelemetry.textContent = 'Flipped \u00B7 Mint Short Break 05:00 flowing';
        }
    }

    if (flipVideo) {
        flipVideo.addEventListener('timeupdate', function () {
            updateFlipTelemetryForTime(flipVideo.currentTime || 0);
        });
    }

    if (manualFlipBtn && flipVideo) {
        manualFlipBtn.addEventListener('click', function () {
            try {
                flipVideo.currentTime = 0;
            } catch (e) {}
            updateFlipTelemetryForTime(0);
            if (!reducedMotion) {
                flipVideo.play().catch(function () {});
            }
        });
    }

    /* ==========================================================================
       CINEMA KEYNOTE MODAL + REAL APP VIDEO LIFECYCLE
       ========================================================================== */
    var filmModal = document.getElementById('film-modal');
    var filmVideo = document.getElementById('film-video');
    var openFilmBtns = [document.getElementById('open-film-btn'), document.getElementById('floating-film-btn')];
    var closeFilmBtn = document.getElementById('close-film-btn');
    var lastFilmTrigger = null;

    function openFilm(e) {
        if (!filmModal || typeof filmModal.showModal !== 'function') return;
        lastFilmTrigger = (e && e.currentTarget) ? e.currentTarget : document.activeElement;
        filmModal.showModal();
        if (filmVideo) {
            filmVideo.currentTime = 0;
            filmVideo.play().catch(function () {});
        }
    }

    function closeFilm() {
        if (filmVideo) filmVideo.pause();
        if (filmModal && filmModal.open) filmModal.close();
    }

    openFilmBtns.forEach(function (btn) {
        if (btn) btn.addEventListener('click', openFilm);
    });
    if (closeFilmBtn) closeFilmBtn.addEventListener('click', closeFilm);
    if (filmModal) {
        filmModal.addEventListener('click', function (e) {
            if (e.target === filmModal) closeFilm();
        });
        filmModal.addEventListener('close', function () {
            if (filmVideo) filmVideo.pause();
            if (lastFilmTrigger && typeof lastFilmTrigger.focus === 'function') {
                lastFilmTrigger.focus();
            }
            lastFilmTrigger = null;
        });
    }

    var ambientVideos = Array.prototype.slice.call(document.querySelectorAll('#hero-video, [data-autoplay-video]'));
    var vidObserver = null;
    var visibleVideoSet = new Set();

    function syncAmbientMotion() {
        if (reducedMotion) {
            if (vidObserver) vidObserver.disconnect();
            visibleVideoSet.clear();
            ambientVideos.forEach(function (vid) {
                vid.removeAttribute('autoplay');
                vid.pause();
            });
        } else if ('IntersectionObserver' in window) {
            if (!vidObserver) {
                vidObserver = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        var v = entry.target;
                        if (entry.isIntersecting && !reducedMotion) {
                            visibleVideoSet.add(v);
                            v.play().catch(function () {});
                        } else {
                            visibleVideoSet.delete(v);
                            v.pause();
                        }
                    });
                }, { rootMargin: '250px 0px', threshold: 0.05 });
            }
            ambientVideos.forEach(function (v) { vidObserver.observe(v); });
        } else {
            ambientVideos.forEach(function (v) {
                visibleVideoSet.add(v);
                v.play().catch(function () {});
            });
        }
    }
    syncAmbientMotion();

    function onReducedMotionChange(e) {
        reducedMotion = !!e.matches;
        syncAmbientMotion();
        measure();
        requestScrollRender();
    }
    if (typeof reduceMotionQuery.addEventListener === 'function') {
        reduceMotionQuery.addEventListener('change', onReducedMotionChange);
    } else if (typeof reduceMotionQuery.addListener === 'function') {
        reduceMotionQuery.addListener(onReducedMotionChange);
    }

    /* ==========================================================================
       CHAPTER 2: REAL IPHONE PHASE & PRO PALETTE SWITCHER
       ========================================================================== */
    var livingSand = document.getElementById('living-sand');
    var phaseVideo = document.getElementById('phase-video');
    var paletteReadout = document.getElementById('palette-readout');
    var phaseButtons = Array.prototype.slice.call(document.querySelectorAll('.phase-pill[data-phase]'));
    var swatchButtons = Array.prototype.slice.call(document.querySelectorAll('.swatch-btn[data-swatch]'));
    var macroPlates = Array.prototype.slice.call(document.querySelectorAll('.macro-plate'));
    var switchTimer = 0;
    var activePhaseCfg = null;
    var activeSegment = null;
    var pendingOnMeta = null;

    function finishVideoSwitch() {
        if (!phaseVideo) return;
        phaseVideo.classList.remove('is-switching');
        if (switchTimer) {
            clearTimeout(switchTimer);
            switchTimer = 0;
        }
    }

    function clearPendingMeta() {
        if (phaseVideo && pendingOnMeta) {
            phaseVideo.removeEventListener('loadedmetadata', pendingOnMeta);
            pendingOnMeta = null;
        }
    }

    function shouldPlayPhaseVideo() {
        return !reducedMotion && (visibleVideoSet.has(phaseVideo) || !('IntersectionObserver' in window));
    }

    function enforcePhaseSegment(forceRestart) {
        if (!phaseVideo || !activeSegment || phaseVideo.readyState < 1) return;
        var t = phaseVideo.currentTime || 0;
        if (forceRestart || t < activeSegment.start - 0.15 || t >= activeSegment.end) {
            try {
                phaseVideo.currentTime = activeSegment.start;
            } catch (e) {}
            if (forceRestart && shouldPlayPhaseVideo()) {
                phaseVideo.play().catch(function () {});
            }
        }
    }

    function applyPhaseSelection(cfg) {
        if (!livingSand || !cfg) return;
        activePhaseCfg = cfg;
        var rgb = hexToRgbArray(cfg.hex);
        livingSand.style.setProperty('--phase-hex', cfg.hex);
        livingSand.style.setProperty('--phase-rgb', rgb.join(', '));
        if (paletteReadout) paletteReadout.textContent = cfg.readout;

        macroPlates.forEach(function (plate) {
            plate.classList.toggle('is-active', plate.classList.contains('plate-' + cfg.plate));
        });

        if (!phaseVideo) return;
        var currentAttr = phaseVideo.getAttribute('src') || '';
        var seekTarget = cfg.seek || 0;
        activeSegment = (typeof cfg.end === 'number' && cfg.end > seekTarget)
            ? { start: seekTarget, end: cfg.end }
            : null;
        phaseVideo.loop = !activeSegment;
        clearPendingMeta();

        phaseVideo.classList.add('is-switching');
        if (switchTimer) clearTimeout(switchTimer);
        switchTimer = setTimeout(finishVideoSwitch, 280);

        if (currentAttr === cfg.src) {
            if (phaseVideo.readyState >= 1) {
                try {
                    phaseVideo.currentTime = seekTarget;
                } catch (e) {}
                if (shouldPlayPhaseVideo()) {
                    phaseVideo.play().catch(function () {});
                }
                setTimeout(finishVideoSwitch, 120);
                return;
            }
            pendingOnMeta = function () {
                clearPendingMeta();
                var target = activePhaseCfg ? (activePhaseCfg.seek || 0) : 0;
                try {
                    phaseVideo.currentTime = target;
                } catch (e) {}
                if (shouldPlayPhaseVideo()) {
                    phaseVideo.play().catch(function () {});
                }
                finishVideoSwitch();
            };
            phaseVideo.addEventListener('loadedmetadata', pendingOnMeta);
            return;
        }

        phaseVideo.setAttribute('poster', cfg.poster);
        phaseVideo.setAttribute('src', cfg.src);

        pendingOnMeta = function () {
            clearPendingMeta();
            var target = activePhaseCfg ? (activePhaseCfg.seek || 0) : 0;
            try {
                phaseVideo.currentTime = target;
            } catch (e) {}
            if (shouldPlayPhaseVideo()) {
                phaseVideo.play().catch(function () {});
            }
            finishVideoSwitch();
        };
        phaseVideo.addEventListener('loadedmetadata', pendingOnMeta);
        phaseVideo.load();
    }

    phaseButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var key = btn.getAttribute('data-phase') || 'focus';
            var cfg = PHASES[key];
            if (!cfg) return;
            phaseButtons.forEach(function (b) {
                var active = b === btn;
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            swatchButtons.forEach(function (s) {
                s.classList.remove('is-active');
                s.setAttribute('aria-pressed', 'false');
            });
            applyPhaseSelection(cfg);
        });
    });

    swatchButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var key = btn.getAttribute('data-swatch') || 'amber';
            var cfg = SWATCHES[key];
            if (!cfg) return;
            swatchButtons.forEach(function (s) {
                var active = s === btn;
                s.classList.toggle('is-active', active);
                s.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            phaseButtons.forEach(function (b) {
                b.classList.remove('is-active');
                b.setAttribute('aria-pressed', 'false');
            });
            applyPhaseSelection(cfg);
        });
    });

    if (phaseVideo) {
        phaseVideo.addEventListener('seeked', finishVideoSwitch);
        phaseVideo.addEventListener('loadeddata', finishVideoSwitch);
        phaseVideo.addEventListener('timeupdate', function () { enforcePhaseSegment(false); });
        phaseVideo.addEventListener('play', function () { enforcePhaseSegment(false); });
        phaseVideo.addEventListener('ended', function () { enforcePhaseSegment(true); });
    }

    /* ==========================================================================
       CHAPTER 4: IPHONE DUO POSTURE SWITCHER (COVER / UNFOLDED / TABLETOP)
       ========================================================================== */
    var DUO_POSTURES = {
        cover: {
            src: '/hourglass/media/real-duo-cover.mp4',
            poster: '/hourglass/media/real-duo-cover-poster.webp',
            caption: 'Recorded live on iPhone Duo \u00B7 Cover Display (466\u00D7678 pt)',
            title: 'Cover Display (Closed \u00B7 466\u00D7678 pt)',
            desc: 'Side-rail layout maximizes the Liquid Glass vessel on the left while docking circular duration, play/pause, and flip controls below the camera ring.',
            aria: 'Real iPhone Duo recording of Hourglass on the closed outer Cover Display'
        },
        unfolded: {
            src: '/hourglass/media/real-duo-unfolded.mp4',
            poster: '/hourglass/media/real-duo-unfolded-poster.webp',
            caption: 'Recorded live on iPhone Duo \u00B7 Unfolded Studio (180\u00B0 \u00B7 669\u00D7951 pt)',
            title: 'Unfolded Studio (180\u00B0 \u00B7 669\u00D7951 pt)',
            desc: 'Asymmetric wide-canvas studio centers the hourglass\u2019s pinched waist on the fold crease, placing the countdown and 4-block rhythm above and thumb controls below.',
            aria: 'Real iPhone Duo recording of Hourglass unfolded flat across the horizontal fold'
        },
        tabletop: {
            src: '/hourglass/media/real-duo-tabletop.mp4',
            poster: '/hourglass/media/real-duo-tabletop-poster.webp',
            caption: 'Recorded live on iPhone Duo \u00B7 Half-Folded Tabletop Stand (75\u00B0\u2013145\u00B0)',
            title: 'Half-Folded Tabletop Stand (75\u00B0\u2013145\u00B0)',
            desc: 'Native ArrangementView vertical split turns iPhone Duo into an L-stand desk hourglass: upright glass and 68pt timer on top, desk-paddle controls and warm hinge caustic glow below.',
            aria: 'Real iPhone Duo recording of Hourglass in Half-Folded Tabletop Stand mode'
        }
    };

    var duoShell = document.getElementById('duo-device-shell');
    var duoVideo = document.getElementById('duo-video');
    var duoCaption = document.getElementById('duo-caption');
    var duoTitle = document.getElementById('duo-posture-title');
    var duoDesc = document.getElementById('duo-posture-desc');
    var duoButtons = Array.prototype.slice.call(document.querySelectorAll('.duo-posture-btn[data-duo-posture]'));
    var duoSwitchTimer = 0;
    var activeDuoKey = 'tabletop';
    var pendingDuoOnMeta = null;

    function finishDuoSwitch() {
        if (!duoVideo) return;
        duoVideo.classList.remove('is-switching');
        if (duoSwitchTimer) {
            clearTimeout(duoSwitchTimer);
            duoSwitchTimer = 0;
        }
    }

    function clearPendingDuoMeta() {
        if (duoVideo && pendingDuoOnMeta) {
            duoVideo.removeEventListener('loadedmetadata', pendingDuoOnMeta);
            pendingDuoOnMeta = null;
        }
    }

    function shouldPlayDuoVideo() {
        return !reducedMotion && (visibleVideoSet.has(duoVideo) || !('IntersectionObserver' in window));
    }

    function applyDuoPosture(key) {
        var cfg = DUO_POSTURES[key];
        if (!cfg || !duoShell || !duoVideo) return;
        activeDuoKey = key;
        duoShell.setAttribute('data-posture', key);
        if (duoCaption) duoCaption.textContent = cfg.caption;
        if (duoTitle) duoTitle.textContent = cfg.title;
        if (duoDesc) duoDesc.textContent = cfg.desc;
        duoVideo.setAttribute('aria-label', cfg.aria);

        var currentAttr = duoVideo.getAttribute('src') || '';
        clearPendingDuoMeta();
        duoVideo.classList.add('is-switching');
        if (duoSwitchTimer) clearTimeout(duoSwitchTimer);
        duoSwitchTimer = setTimeout(finishDuoSwitch, 280);

        if (currentAttr === cfg.src) {
            if (shouldPlayDuoVideo()) {
                duoVideo.play().catch(function () {});
            }
            setTimeout(finishDuoSwitch, 120);
            return;
        }

        duoVideo.setAttribute('poster', cfg.poster);
        duoVideo.setAttribute('src', cfg.src);

        pendingDuoOnMeta = function () {
            clearPendingDuoMeta();
            if (activeDuoKey !== key) return;
            if (shouldPlayDuoVideo()) {
                duoVideo.play().catch(function () {});
            }
            finishDuoSwitch();
        };
        duoVideo.addEventListener('loadedmetadata', pendingDuoOnMeta);
        duoVideo.load();
    }

    duoButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            var key = btn.getAttribute('data-duo-posture') || 'tabletop';
            if (!DUO_POSTURES[key]) return;
            duoButtons.forEach(function (b) {
                var active = b === btn;
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            applyDuoPosture(key);
        });
    });

    if (duoVideo) {
        duoVideo.addEventListener('loadeddata', finishDuoSwitch);
    }

    measure();
    applyPhaseSelection(PHASES.focus);
    renderScroll();
})();
