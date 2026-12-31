(function () {
    const ids = [
        'ssid', 'ssidHint', 'passwordHint', 'password', 'pwField', 'pwToggle', 'security', 'cardTitle', 'cardFooter',
        'hiddenNet', 'showCreds', 'signCard', 'previewTitle', 'previewSsid', 'previewPw', 'previewPwRow',
        'previewFooter', 'credBox', 'qrMount', 'btnPrint', 'btnPng', 'btnSvg', 'btnCopy'
    ];
    const els = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
    els.status = document.getElementById('genStatus');
    // Non-sensitive URL presets (never read passwords from query strings)
    const params = new URLSearchParams(location.search);
    if (params.get('title')) els.cardTitle.value = params.get('title').slice(0, 48);
    if (params.get('security') && ['WPA', 'WEP', 'nopass'].includes(params.get('security'))) {
        els.security.value = params.get('security');
    }
    let currentSvg = '';
    let currentPayload = '';
    let currentQr = null;
    let currentSecurity = 'WPA';
    let currentStyle = 'classic';
    let generateTrackTimer = null;
    // Privacy-safe GA4 funnel events: never send SSID, password, headline, or footer text.

    function trackGeneratorEvent(eventName) {
        if (window['ga-disable-G-MKWK9CX2JJ'] || typeof gtag !== 'function') return;
        gtag('event', eventName, {
            security: currentSecurity,
            style: currentStyle,
            hidden_network: Boolean(els.hiddenNet.checked),
            show_credentials: Boolean(els.showCreds.checked)
        });
    }

    function scheduleGeneratedTrack() {
        clearTimeout(generateTrackTimer);
        generateTrackTimer = setTimeout(function () {
            if (currentQr) trackGeneratorEvent('wifi_qr_generated');
        }, 800);
    }

    function setExportEnabled(enabled) {
        els.signCard.classList.toggle('incomplete', !enabled);
        [els.btnPrint, els.btnPng, els.btnSvg, els.btnCopy].forEach(function (btn) {
            btn.disabled = !enabled;
        });
    }

    function wrapChars(ctx, text, maxWidth) {
        const chars = Array.from(text);
        if (chars.length === 0) return [''];
        const lines = [];
        let line = '';
        for (let i = 0; i < chars.length; i++) {
            const next = line + chars[i];
            if (line && ctx.measureText(next).width > maxWidth) {
                lines.push(line);
                line = chars[i];
            } else {
                line = next;
            }
        }
        if (line) lines.push(line);
        return lines;
    }

    function wrapWords(ctx, text, maxWidth) {
        if (!text) return [];
        const words = text.split(/\s+/);
        const lines = [];
        let line = '';
        for (let i = 0; i < words.length; i++) {
            const word = words[i];
            const candidate = line ? line + ' ' + word : word;
            if (ctx.measureText(candidate).width <= maxWidth) {
                line = candidate;
            } else {
                if (line) lines.push(line);
                if (ctx.measureText(word).width <= maxWidth) {
                    line = word;
                } else {
                    const chunks = wrapChars(ctx, word, maxWidth);
                    for (let j = 0; j < chunks.length - 1; j++) lines.push(chunks[j]);
                    line = chunks[chunks.length - 1];
                }
            }
        }
        if (line) lines.push(line);
        return lines;
    }

    function render() {
        const ssid = els.ssid.value;
        const name = window.WifiSignNetwork.nameHint(ssid);
        els.ssidHint.textContent = name.error || name.hint;
        els.ssid.setCustomValidity(name.error || '');
        els.ssid.setAttribute('aria-invalid', String(Boolean(name.error) && (ssid !== '' || nameEdited)));
        const sec = els.security.value;
        currentSecurity = sec;
        const pw = sec === 'nopass' ? '' : els.password.value;
        els.pwField.style.display = sec === 'nopass' ? 'none' : '';
        const passwordError = window.WifiSignNetwork.passwordError(sec, pw);
        els.passwordHint.textContent = pw || (!name.error && passwordEdited) ? passwordError : '';
        els.password.setCustomValidity(passwordError);
        els.password.setAttribute('aria-invalid', String(Boolean(els.passwordHint.textContent)));
        let problem = name.error || passwordError;
        els.previewTitle.textContent = els.cardTitle.value.trim() || 'Guest Wi-Fi';
        els.previewSsid.textContent = ssid;
        els.previewPw.textContent = pw;
        els.previewPwRow.style.display = sec === 'nopass' ? 'none' : '';
        els.previewFooter.textContent = els.cardFooter.value.trim();
        els.status.textContent = '';
        if (!problem) {
            try {
                currentPayload = window.WifiQR.buildWifiPayload({ ssid, password: pw, security: sec, hidden: els.hiddenNet.checked });
                currentQr = window.WifiQR.encodeQR(currentPayload);
                currentSvg = window.WifiQR.toSVG(currentQr, { quiet: 4, dark: '#102033', light: '#ffffff' });
            } catch {
                problem = 'Network name or password is too long for a scannable QR code.';
            }
        }
        if (problem) {
            currentQr = null;
            currentSvg = currentPayload = '';
            els.qrMount.textContent = problem;
        } else {
            els.qrMount.innerHTML = currentSvg;
        }
        els.credBox.style.display = els.showCreds.checked && !problem ? '' : 'none';
        setExportEnabled(!problem);
    }

    let nameEdited = false, passwordEdited = false;
    els.password.addEventListener('input', () => { passwordEdited = true; });
    els.ssid.addEventListener('input', () => { nameEdited = true; });
    window.addEventListener('beforeprint', render);
    window.addEventListener('pageshow', render);

    els.pwToggle.addEventListener('click', function () {
        const isPw = els.password.type === 'password';
        els.password.type = isPw ? 'text' : 'password';
        els.pwToggle.textContent = isPw ? 'Hide' : 'Show';
    });

    document.querySelectorAll('.style-pill').forEach(function (btn) {
        btn.addEventListener('click', function () {
            currentStyle = btn.dataset.style;
            document.querySelectorAll('.style-pill').forEach(function (b) {
                b.setAttribute('aria-pressed', String(b === btn));
            });
            els.signCard.classList.toggle('minimal', currentStyle === 'minimal');
        });
    });

    ['input', 'change'].forEach(function (ev) {
        [els.ssid, els.password, els.security, els.cardTitle, els.cardFooter, els.hiddenNet, els.showCreds].forEach(function (el) {
            el.addEventListener(ev, function () {
                render();
                scheduleGeneratedTrack();
            });
        });
    });

    els.btnPrint.addEventListener('click', function () {
        render();
        if (!currentQr) return;
        trackGeneratorEvent('wifi_qr_print');
        window.print();
    });

    els.btnSvg.addEventListener('click', function () {
        render();
        if (!currentSvg) return;
        trackGeneratorEvent('wifi_qr_download_svg');
        const blob = new Blob([currentSvg], { type: 'image/svg+xml;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'wifi-qr-code.svg';
        a.click();
        URL.revokeObjectURL(a.href);
        els.status.textContent = 'Downloaded wifi-qr-code.svg';
    });

    els.btnCopy.addEventListener('click', function () {
        render();
        if (!currentPayload) return;
        const copied = currentPayload;
        const denied = 'Allow clipboard access and try again.';
        if (!navigator.clipboard) { els.status.textContent = denied; return; }
        navigator.clipboard.writeText(copied).then(function () {
            if (copied !== currentPayload) return;
            els.status.textContent = 'Copied standard WIFI: payload to clipboard.';
        }, function () {
            if (copied === currentPayload) els.status.textContent = denied;
        });
    });

    els.btnPng.addEventListener('click', function () {
        render();
        if (!currentQr) return;
        trackGeneratorEvent('wifi_qr_download_png');
        const canvas = document.createElement('canvas');
        const W = 1200;
        canvas.width = W;
        canvas.height = 1560;
        const ctx = canvas.getContext('2d');
        const titleFont = '800 54px -apple-system, BlinkMacSystemFont, sans-serif';
        const labelFont = '600 30px -apple-system, BlinkMacSystemFont, sans-serif';
        const valueFont = '700 32px ui-monospace, SFMono-Regular, Menlo, monospace';
        const footerFont = '500 28px -apple-system, BlinkMacSystemFont, sans-serif';
        const titleText = els.cardTitle.value.trim() || 'Guest Wi-Fi';
        ctx.font = titleFont;
        const titleLines = wrapWords(ctx, titleText, W - 200);
        const titleStartY = 214;
        const titleLineH = 64;
        const quiet = 4;
        const totalMod = currentQr.size + quiet * 2;
        const qrPx = 760;
        const cell = Math.floor(qrPx / totalMod);
        const drawSize = cell * totalMod;
        const ox = Math.floor((W - drawSize) / 2);
        const oy = titleStartY + (titleLines.length - 1) * titleLineH + 56;
        const boxX = 140;
        const boxW = W - 280;
        const boxPadX = 36;
        const boxPadY = 18;
        const innerW = boxW - boxPadX * 2;
        const inlineMaxW = innerW - 196;
        const rowGap = 16;
        const boxTop = oy + drawSize + 30;
        const credRows = [];
        let boxH = 0;
        if (els.showCreds.checked) {
            const rawRows = [{ label: 'Network', value: els.ssid.value }];
            if (currentSecurity !== 'nopass') {
                rawRows.push({ label: 'Password', value: els.password.value });
            }
            ctx.font = valueFont;
            rawRows.forEach(function (row) {
                if (ctx.measureText(row.value).width <= inlineMaxW) {
                    credRows.push({ label: row.label, mode: 'inline', lines: [row.value], height: 64 });
                } else {
                    const lines = wrapChars(ctx, row.value, innerW);
                    credRows.push({ label: row.label, mode: 'stacked', lines: lines, height: 34 + lines.length * 42 + 12 });
                }
            });
            boxH = boxPadY * 2 + credRows.reduce(function (sum, r) { return sum + r.height; }, 0) + Math.max(0, credRows.length - 1) * rowGap;
        }
        const afterCredsY = els.showCreds.checked ? boxTop + boxH + 48 : oy + drawSize + 64;
        const footerText = els.cardFooter.value.trim();
        ctx.font = footerFont;
        const footerLines = wrapWords(ctx, footerText, W - 240);
        const footerStartY = afterCredsY + 24;
        const footerLineH = 38;
        const contentBottom = footerLines.length > 0
            ? footerStartY + (footerLines.length - 1) * footerLineH + 96
            : afterCredsY + 64;
        const H = Math.max(1560, Math.ceil(contentBottom));
        canvas.height = H;
        // Background
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        // Outer frame
        ctx.strokeStyle = currentStyle === 'classic' ? '#102033' : '#dce5ee';
        ctx.lineWidth = currentStyle === 'classic' ? 8 : 4;
        ctx.strokeRect(48, 48, W - 96, H - 96);
        // Kicker & Title
        ctx.fillStyle = '#154a9c';
        ctx.font = '700 28px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('GUEST WI-FI', W / 2, 138);
        ctx.fillStyle = '#102033';
        ctx.font = titleFont;
        titleLines.forEach(function (line, i) {
            ctx.fillText(line, W / 2, titleStartY + i * titleLineH);
        });
        // QR code
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(ox, oy, drawSize, drawSize);
        ctx.fillStyle = '#102033';
        for (let r = 0; r < currentQr.size; r++) {
            for (let c = 0; c < currentQr.size; c++) {
                if (currentQr.modules[r][c]) {
                    ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
                }
            }
        }
        // Credentials box
        if (els.showCreds.checked) {
            ctx.fillStyle = '#f6fbff';
            ctx.fillRect(boxX, boxTop, boxW, boxH);
            ctx.strokeStyle = '#dce5ee';
            ctx.lineWidth = 2;
            ctx.strokeRect(boxX, boxTop, boxW, boxH);
            let rowY = boxTop + boxPadY;
            credRows.forEach(function (row, idx) {
                if (idx > 0) {
                    ctx.beginPath();
                    ctx.moveTo(boxX + boxPadX, rowY - rowGap / 2);
                    ctx.lineTo(boxX + boxW - boxPadX, rowY - rowGap / 2);
                    ctx.strokeStyle = '#dce5ee';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                }
                if (row.mode === 'inline') {
                    ctx.textAlign = 'left';
                    ctx.fillStyle = '#5d6c7b';
                    ctx.font = labelFont;
                    ctx.fillText(row.label, boxX + boxPadX, rowY + 42);
                    ctx.textAlign = 'right';
                    ctx.fillStyle = '#102033';
                    ctx.font = valueFont;
                    ctx.fillText(row.lines[0], boxX + boxW - boxPadX, rowY + 42);
                } else {
                    ctx.textAlign = 'left';
                    ctx.fillStyle = '#5d6c7b';
                    ctx.font = labelFont;
                    ctx.fillText(row.label, boxX + boxPadX, rowY + 30);
                    ctx.fillStyle = '#102033';
                    ctx.font = valueFont;
                    row.lines.forEach(function (line, lineIdx) {
                        ctx.fillText(line, boxX + boxPadX, rowY + 68 + lineIdx * 42);
                    });
                }
                rowY += row.height + rowGap;
            });
        }
        // Footer
        if (footerLines.length > 0) {
            ctx.textAlign = 'center';
            ctx.fillStyle = '#5d6c7b';
            ctx.font = footerFont;
            footerLines.forEach(function (line, i) {
                ctx.fillText(line, W / 2, footerStartY + i * footerLineH);
            });
        }
        const a = document.createElement('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'wifi-qr-sign.png';
        a.click();
        els.status.textContent = 'Downloaded wifi-qr-sign.png (' + W + ' x ' + H + ' px)';
    });
    render();
})();
