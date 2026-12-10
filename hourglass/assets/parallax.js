(function () {
    'use strict';

    var reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    var reducedMotion = reduceMotionQuery.matches;

    var PHASES = {
        focus: {
            label: 'Focus',
            time: '25:00',
            hex: '#E88033',
            rgb: '232, 128, 51',
            plate: 'amber',
            dotIndex: 1,
            name: 'Amber'
        },
        shortBreak: {
            label: 'Short Break',
            time: '05:00',
            hex: '#2EAD8F',
            rgb: '46, 173, 143',
            plate: 'mint',
            dotIndex: 2,
            name: 'Mint'
        },
        longBreak: {
            label: 'Long Break',
            time: '15:00',
            hex: '#408AE0',
            rgb: '64, 138, 224',
            plate: 'cobalt',
            dotIndex: 4,
            name: 'Cobalt'
        }
    };

    var body = document.body;
    var heroEl = document.querySelector('.hero-runway');
    var glassSection = document.getElementById('optical-glass');
    var flipSection = document.getElementById('gravity-flip');
    var heroPlanes = Array.prototype.slice.call(document.querySelectorAll('.hero-plane[data-depth]'));
    var heroEditorial = document.querySelector('.hero-editorial');
    var glassChips = Array.prototype.slice.call(document.querySelectorAll('.callout-chip[data-reveal]'));
    var parallaxNodes = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
    var flipShell = document.getElementById('flip-phone-shell');
    var flipPill = document.getElementById('flip-hud-pill');
    var flipTime = document.getElementById('flip-hud-time');
    var flipTelemetry = document.getElementById('flip-telemetry');
    var manualFlipBtn = document.getElementById('manual-flip-btn');

    var pointerX = 0;
    var pointerY = 0;
    var manualFlipCount = 0;
    var metrics = {
        vh: window.innerHeight || 900,
        vw: window.innerWidth || 1440,
        heroTop: 0,
        heroSpan: 1,
        floatingThreshold: 500,
        glassTop: 0,
        glassSpan: 1,
        flipTop: 0,
        flipSpan: 1,
        bentoRects: []
    };

    function clamp01(v) {
        return v < 0 ? 0 : (v > 1 ? 1 : v);
    }

    function measure() {
        metrics.vh = window.innerHeight || 900;
        metrics.vw = window.innerWidth || 1440;
        var sy = window.scrollY || 0;

        if (heroEl) {
            var hr = heroEl.getBoundingClientRect();
            metrics.heroTop = hr.top + sy;
            metrics.heroSpan = Math.max(1, hr.height - metrics.vh);
            metrics.floatingThreshold = hr.top + sy + Math.max(hr.height - metrics.vh * 0.45, hr.height * 0.65);
        }
        if (glassSection) {
            var gr = glassSection.getBoundingClientRect();
            metrics.glassTop = gr.top + sy;
            metrics.glassSpan = Math.max(1, gr.height - metrics.vh);
        }
        if (flipSection) {
            var fr = flipSection.getBoundingClientRect();
            metrics.flipTop = fr.top + sy;
            metrics.flipSpan = Math.max(1, fr.height - metrics.vh);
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

    function updateFlipReadout(isFlippedVisual) {
        if (!flipShell || !flipPill || !flipTime || !flipTelemetry) return;
        flipShell.classList.toggle('is-inverted', isFlippedVisual);
        flipShell.style.setProperty('--hud-counter-deg', isFlippedVisual ? '-180deg' : '0deg');
        if (isFlippedVisual) {
            flipPill.textContent = 'Short Break · Flowing';
            flipTime.textContent = '05:00';
            flipTelemetry.textContent = 'Inverted · Short Break 05:00 running';
            flipShell.style.setProperty('--sand-top-y', '0px');
            flipShell.style.setProperty('--sand-top-op', '1');
            flipShell.style.setProperty('--sand-bot-y', '-58px');
            flipShell.style.setProperty('--sand-stream-op', '0.95');
        } else {
            flipPill.textContent = 'Focus · Complete';
            flipTime.textContent = '00:00';
            flipTelemetry.textContent = 'Upright · Focus complete → ready for Short Break';
            flipShell.style.setProperty('--sand-top-y', '-110px');
            flipShell.style.setProperty('--sand-top-op', '0');
            flipShell.style.setProperty('--sand-bot-y', '58px');
            flipShell.style.setProperty('--sand-stream-op', '0');
        }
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

            if (flipSection && flipShell) {
                var flipP = clamp01((sy - metrics.flipTop) / metrics.flipSpan);
                var scrubNorm = clamp01((flipP - 0.14) / 0.64);
                var totalDeg = scrubNorm * 180 + manualFlipCount * 180;
                var modDeg = ((totalDeg % 360) + 360) % 360;
                flipShell.classList.add('is-scrubbing');
                flipShell.style.setProperty('--flip-deg', totalDeg.toFixed(1) + 'deg');
                updateFlipReadout(modDeg >= 90 && modDeg < 270);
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
            if (flipShell) {
                flipShell.classList.remove('is-scrubbing');
                var manualDeg = manualFlipCount * 180;
                flipShell.style.setProperty('--flip-deg', manualDeg + 'deg');
                updateFlipReadout(manualFlipCount % 2 === 1);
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

    if (manualFlipBtn) {
        manualFlipBtn.addEventListener('click', function () {
            manualFlipCount += 1;
            if (flipShell) {
                flipShell.classList.remove('is-scrubbing');
                var baseDeg = (!reducedMotion && metrics.vw > 900 && flipSection)
                    ? clamp01((clamp01(((window.scrollY || 0) - metrics.flipTop) / metrics.flipSpan) - 0.14) / 0.64) * 180
                    : 0;
                var nextDeg = baseDeg + manualFlipCount * 180;
                var modDeg = ((nextDeg % 360) + 360) % 360;
                flipShell.style.setProperty('--flip-deg', nextDeg.toFixed(1) + 'deg');
                updateFlipReadout(modDeg >= 90 && modDeg < 270);
            }
        });
    }

    /* ==========================================================================
       CINEMA KEYNOTE MODAL + VIDEO LIFECYCLE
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

    var ambientVideos = Array.prototype.slice.call(document.querySelectorAll('#hero-video, .inset-video'));
    var vidObserver = null;

    function syncAmbientMotion() {
        if (reducedMotion) {
            if (vidObserver) vidObserver.disconnect();
            ambientVideos.forEach(function (vid) {
                vid.removeAttribute('autoplay');
                vid.pause();
            });
        } else if ('IntersectionObserver' in window) {
            if (!vidObserver) {
                vidObserver = new IntersectionObserver(function (entries) {
                    entries.forEach(function (entry) {
                        var v = entry.target;
                        if (entry.isIntersecting && !reducedMotion) v.play().catch(function () {});
                        else v.pause();
                    });
                }, { threshold: 0.05 });
            }
            ambientVideos.forEach(function (v) { vidObserver.observe(v); });
        }
    }
    syncAmbientMotion();

    function onReducedMotionChange(e) {
        reducedMotion = !!e.matches;
        syncAmbientMotion();
        measure();
        requestScrollRender();
        if (sandCanvas) {
            if (reducedMotion) {
                if (canvasRaf) {
                    cancelAnimationFrame(canvasRaf);
                    canvasRaf = 0;
                }
                drawCanvasFrame(0.016);
            } else if (canvasVisible && !canvasRaf) {
                lastTime = performance.now();
                canvasRaf = requestAnimationFrame(tickCanvas);
            }
        }
    }
    if (typeof reduceMotionQuery.addEventListener === 'function') {
        reduceMotionQuery.addEventListener('change', onReducedMotionChange);
    } else if (typeof reduceMotionQuery.addListener === 'function') {
        reduceMotionQuery.addListener(onReducedMotionChange);
    }

    /* ==========================================================================
       60HZ INTERACTIVE SAND CANVAS & PHASE / PRO PALETTE STUDIO
       ========================================================================== */
    var livingSand = document.getElementById('living-sand');
    var sandCanvas = document.getElementById('sand-canvas');
    var hudPhaseLabel = document.getElementById('hud-phase-label');
    var hudTimer = document.getElementById('hud-timer');
    var hudDots = document.getElementById('hud-rhythm-dots');
    var paletteReadout = document.getElementById('palette-readout');
    var phaseButtons = Array.prototype.slice.call(document.querySelectorAll('.phase-pill[data-phase]'));
    var swatchButtons = Array.prototype.slice.call(document.querySelectorAll('.swatch-btn[data-swatch]'));
    var customColorInput = document.getElementById('custom-sand-color');
    var macroPlates = Array.prototype.slice.call(document.querySelectorAll('.macro-plate'));

    var currentPhaseKey = 'focus';
    var activeHex = '#E88033';
    var activeRgb = [232, 128, 51];
    var isCustomPalette = false;
    var activePaletteName = 'Amber';

    function hexToRgbArray(hex) {
        var clean = hex.replace('#', '');
        if (clean.length === 3) {
            clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
        }
        var n = parseInt(clean, 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function mixRgb(a, b, t) {
        return [
            Math.round(a[0] + (b[0] - a[0]) * t),
            Math.round(a[1] + (b[1] - a[1]) * t),
            Math.round(a[2] + (b[2] - a[2]) * t)
        ];
    }

    function rgbStr(arr, alpha) {
        if (alpha === undefined) return 'rgb(' + arr[0] + ',' + arr[1] + ',' + arr[2] + ')';
        return 'rgba(' + arr[0] + ',' + arr[1] + ',' + arr[2] + ',' + alpha + ')';
    }

    function applyThemeVisuals() {
        if (!livingSand) return;
        activeRgb = hexToRgbArray(activeHex);
        livingSand.style.setProperty('--phase-hex', activeHex);
        livingSand.style.setProperty('--phase-rgb', activeRgb.join(', '));
        var phase = PHASES[currentPhaseKey];
        if (hudPhaseLabel) hudPhaseLabel.textContent = phase.label;
        if (hudTimer) hudTimer.textContent = isCustomPalette ? '45:00' : phase.time;
        if (hudDots) {
            var dots = hudDots.querySelectorAll('i');
            for (var i = 0; i < dots.length; i++) {
                dots[i].classList.toggle('on', i < phase.dotIndex);
            }
        }
        if (paletteReadout) {
            paletteReadout.textContent = isCustomPalette
                ? (activePaletteName + ' · Hourglass Pro Palette · 45m Custom')
                : ('Auto (Phases) · ' + (phase.label === 'Focus' ? '25m Focus' : (phase.label === 'Short Break' ? '5m Short Break' : '15m Long Break')) + ' · ' + phase.name);
        }

        var plateKey = isCustomPalette
            ? (activePaletteName === 'Mint' ? 'mint' : (activePaletteName === 'Cobalt' ? 'cobalt' : 'amber'))
            : phase.plate;
        macroPlates.forEach(function (plate) {
            plate.classList.toggle('is-active', plate.classList.contains('plate-' + plateKey));
        });
    }

    phaseButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            currentPhaseKey = btn.getAttribute('data-phase') || 'focus';
            isCustomPalette = false;
            var phase = PHASES[currentPhaseKey];
            activeHex = phase.hex;
            activePaletteName = phase.name;
            phaseButtons.forEach(function (b) {
                var active = b === btn;
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            swatchButtons.forEach(function (s) {
                s.classList.remove('is-active');
                s.setAttribute('aria-pressed', 'false');
            });
            applyThemeVisuals();
            if (reducedMotion) drawCanvasFrame(0.016);
        });
    });

    swatchButtons.forEach(function (btn) {
        btn.addEventListener('click', function () {
            isCustomPalette = true;
            activeHex = btn.getAttribute('data-hex') || '#E88033';
            activePaletteName = btn.getAttribute('data-name') || 'Custom';
            swatchButtons.forEach(function (s) {
                var active = s === btn;
                s.classList.toggle('is-active', active);
                s.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            if (customColorInput) customColorInput.value = activeHex;
            applyThemeVisuals();
            if (reducedMotion) drawCanvasFrame(0.016);
        });
    });

    if (customColorInput) {
        customColorInput.addEventListener('input', function () {
            isCustomPalette = true;
            activeHex = customColorInput.value;
            activePaletteName = 'Custom (' + activeHex.toUpperCase() + ')';
            swatchButtons.forEach(function (s) {
                s.classList.remove('is-active');
                s.setAttribute('aria-pressed', 'false');
            });
            applyThemeVisuals();
            if (reducedMotion) drawCanvasFrame(0.016);
        });
    }

    var sandState = {
        tilt: 0,
        targetTilt: 0,
        tiltVel: 0,
        swirl: 0,
        progress: 0.34,
        grains: []
    };

    function initGrains() {
        sandState.grains = [];
        for (var i = 0; i < 120; i++) {
            sandState.grains.push({
                y: Math.random(),
                xJitter: (Math.random() - 0.5) * 4,
                vx: 0,
                speed: 0.45 + Math.random() * 0.55,
                size: 1.0 + Math.random() * 1.4,
                alpha: 0.45 + Math.random() * 0.55
            });
        }
    }
    initGrains();

    if (sandCanvas) {
        var canvasWrap = sandCanvas.parentElement;
        if (canvasWrap) {
            canvasWrap.addEventListener('pointermove', function (e) {
                var r = canvasWrap.getBoundingClientRect();
                var nx = ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
                sandState.targetTilt = Math.max(-0.52, Math.min(0.52, nx * 0.45));
                sandState.swirl = nx * 0.6;
            }, { passive: true });
            canvasWrap.addEventListener('pointerleave', function () {
                sandState.targetTilt = 0;
                sandState.swirl = 0;
            }, { passive: true });
        }
    }

    function traceVesselPath(ctx, w, h) {
        var cx = w * 0.5;
        var padX = w * 0.12;
        var left = padX;
        var right = w - padX;
        var topY = h * 0.06;
        var botY = h * 0.94;
        var midY = h * 0.5;
        var r = w * 0.14;
        var waist = 7;

        ctx.beginPath();
        ctx.moveTo(left + r, topY);
        ctx.lineTo(right - r, topY);
        ctx.quadraticCurveTo(right, topY, right, topY + r);
        ctx.lineTo(right, midY - h * 0.13);
        ctx.bezierCurveTo(right, midY - h * 0.05, cx + waist, midY - 12, cx + waist, midY);
        ctx.bezierCurveTo(cx + waist, midY + 12, right, midY + h * 0.05, right, midY + h * 0.13);
        ctx.lineTo(right, botY - r);
        ctx.quadraticCurveTo(right, botY, right - r, botY);
        ctx.lineTo(left + r, botY);
        ctx.quadraticCurveTo(left, botY, left, botY - r);
        ctx.lineTo(left, midY + h * 0.13);
        ctx.bezierCurveTo(left, midY + h * 0.05, cx - waist, midY + 12, cx - waist, midY);
        ctx.bezierCurveTo(cx - waist, midY - 12, left, midY - h * 0.05, left, midY - h * 0.13);
        ctx.lineTo(left, topY + r);
        ctx.quadraticCurveTo(left, topY, left + r, topY);
        ctx.closePath();
    }

    function drawCanvasFrame(dt) {
        if (!sandCanvas) return;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var rect = sandCanvas.getBoundingClientRect();
        var w = Math.max(240, rect.width || 320);
        var h = Math.max(280, rect.height || 380);
        if (sandCanvas.width !== Math.round(w * dpr) || sandCanvas.height !== Math.round(h * dpr)) {
            sandCanvas.width = Math.round(w * dpr);
            sandCanvas.height = Math.round(h * dpr);
        }
        var ctx = sandCanvas.getContext('2d');
        if (!ctx) return;

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        // Step spring physics
        var accel = (sandState.targetTilt - sandState.tilt) * 32 - sandState.tiltVel * 6.5;
        sandState.tiltVel += accel * dt;
        sandState.tilt += sandState.tiltVel * dt;
        if (!reducedMotion) {
            sandState.progress = (sandState.progress + dt * 0.025) % 0.85;
            if (sandState.progress < 0.18) sandState.progress = 0.18;
        }

        var hi = mixRgb(activeRgb, [255, 255, 255], 0.45);
        var lo = mixRgb(activeRgb, [12, 10, 14], 0.55);
        var cx = w * 0.5;
        var midY = h * 0.5;
        var botY = h * 0.94;
        var topSurfaceY = h * (0.21 + sandState.progress * 0.2);
        var tiltPx = sandState.tilt * w * 0.24;

        // Ambient caustic bloom behind vessel
        var bloom = ctx.createRadialGradient(cx, midY, 10, cx, midY, w * 0.48);
        bloom.addColorStop(0, rgbStr(activeRgb, 0.24));
        bloom.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bloom;
        ctx.fillRect(0, 0, w, h);

        // Clip interior for sand
        ctx.save();
        traceVesselPath(ctx, w, h);
        ctx.clip();

        // Subtle cylindrical dark glass interior tint
        var glassBg = ctx.createLinearGradient(0, 0, w, 0);
        glassBg.addColorStop(0, 'rgba(255,255,255,0.06)');
        glassBg.addColorStop(0.5, 'rgba(10,12,16,0.28)');
        glassBg.addColorStop(1, 'rgba(255,255,255,0.05)');
        ctx.fillStyle = glassBg;
        ctx.fillRect(0, 0, w, h);

        // Upper chamber sand mass
        var upperGrad = ctx.createLinearGradient(cx - w * 0.35, topSurfaceY, cx + w * 0.35, midY);
        upperGrad.addColorStop(0, rgbStr(hi, 0.96));
        upperGrad.addColorStop(0.55, rgbStr(activeRgb, 0.95));
        upperGrad.addColorStop(1, rgbStr(lo, 0.98));
        ctx.fillStyle = upperGrad;
        ctx.beginPath();
        ctx.moveTo(0, topSurfaceY - tiltPx);
        ctx.quadraticCurveTo(cx + sandState.swirl * 18, topSurfaceY + 14, w, topSurfaceY + tiltPx);
        ctx.lineTo(w, midY);
        ctx.lineTo(0, midY);
        ctx.closePath();
        ctx.fill();

        // Lower conical mound
        var moundHeight = h * (0.09 + sandState.progress * 0.22);
        var apexY = botY - moundHeight;
        var apexX = cx + sandState.tilt * w * 0.14;
        var lowerGrad = ctx.createRadialGradient(apexX, apexY, 4, cx, botY, w * 0.44);
        lowerGrad.addColorStop(0, rgbStr(hi, 1.0));
        lowerGrad.addColorStop(0.5, rgbStr(activeRgb, 0.98));
        lowerGrad.addColorStop(1, rgbStr(lo, 1.0));
        ctx.fillStyle = lowerGrad;
        ctx.beginPath();
        ctx.moveTo(0, botY - moundHeight * 0.28);
        ctx.quadraticCurveTo(apexX - w * 0.11, apexY + moundHeight * 0.32, apexX, apexY);
        ctx.quadraticCurveTo(apexX + w * 0.11, apexY + moundHeight * 0.32, w, botY - moundHeight * 0.28);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.fill();

        // Curved falling stream & animated silica grains
        var streamCtrlX = cx + sandState.tilt * w * 0.18;
        ctx.strokeStyle = rgbStr(hi, 0.85);
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(cx, midY - 2);
        ctx.quadraticCurveTo(streamCtrlX, (midY + apexY) * 0.5, apexX, apexY + 2);
        ctx.stroke();

        var spanY = Math.max(24, apexY - midY);
        for (var i = 0; i < sandState.grains.length; i++) {
            var g = sandState.grains[i];
            if (!reducedMotion) {
                g.y = (g.y + dt * g.speed) % 1;
            }
            var t = g.y;
            var gx = (1 - t) * (1 - t) * cx + 2 * (1 - t) * t * streamCtrlX + t * t * apexX + g.xJitter * (0.4 + t);
            var gy = midY + t * spanY;
            ctx.fillStyle = rgbStr(hi, g.alpha);
            ctx.beginPath();
            ctx.arc(gx, gy, g.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // Outer glass wall Fresnel specular outline
        ctx.save();
        traceVesselPath(ctx, w, h);
        var rimGrad = ctx.createLinearGradient(0, 0, w, h);
        rimGrad.addColorStop(0, 'rgba(255,255,255,0.52)');
        rimGrad.addColorStop(0.35, 'rgba(180,220,255,0.22)');
        rimGrad.addColorStop(0.7, 'rgba(255,255,255,0.34)');
        rimGrad.addColorStop(1, 'rgba(255,255,255,0.16)');
        ctx.strokeStyle = rimGrad;
        ctx.lineWidth = 3.2;
        ctx.stroke();

        // Crisp inner bevel glint on top-left & lower-right walls
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(w * 0.155, h * 0.11);
        ctx.quadraticCurveTo(w * 0.148, h * 0.24, w * 0.18, h * 0.34);
        ctx.stroke();
        ctx.restore();
    }

    var canvasVisible = true;
    var lastTime = performance.now();
    var canvasRaf = 0;

    function tickCanvas(now) {
        var dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
        lastTime = now;
        drawCanvasFrame(dt);
        if (!reducedMotion && canvasVisible) {
            canvasRaf = requestAnimationFrame(tickCanvas);
        } else {
            canvasRaf = 0;
        }
    }

    if (sandCanvas) {
        if (reducedMotion) {
            drawCanvasFrame(0.016);
        } else if ('IntersectionObserver' in window) {
            var canvasObserver = new IntersectionObserver(function (entries) {
                canvasVisible = !!entries[0].isIntersecting;
                if (canvasVisible && !canvasRaf) {
                    lastTime = performance.now();
                    canvasRaf = requestAnimationFrame(tickCanvas);
                }
            }, { threshold: 0.05 });
            canvasObserver.observe(sandCanvas);
        } else {
            canvasRaf = requestAnimationFrame(tickCanvas);
        }
    }

    measure();
    applyThemeVisuals();
    renderScroll();
})();
