// The guide embeds this in a sandbox without same-origin access or analytics.
(() => {
    const byId = id => document.getElementById(id);
    const phone = byId('phone');
    const password = byId('secret');
    const generate = byId('generate');
    const clear = byId('clear');
    const error = byId('error');
    const network = window.WifiSignNetwork;
    const unavailable = 'Reload the page or join manually in Wi-Fi settings.';

    function clearProblem() {
        error.textContent = '';
        for (const field of [phone, password]) {
            field.removeAttribute('aria-invalid');
            field.removeAttribute('aria-describedby');
        }
    }

    function problem(field, message) {
        field.setAttribute('aria-invalid', 'true');
        field.setAttribute('aria-describedby', 'error');
        error.textContent = message;
        field.focus();
    }

    function reset() {
        phone.value = password.value = '';
        byId('code').replaceChildren();
        clearProblem();
        if (generate.disabled) error.textContent = unavailable;
        byId('result').hidden = true;
        byId('entry').hidden = false;
    }

    window.addEventListener('pagehide', reset);
    if (!window.WifiQR || !network) {
        error.textContent = unavailable;
        return;
    }

    phone.addEventListener('input', clearProblem);
    password.addEventListener('input', clearProblem);
    generate.addEventListener('click', () => {
        clearProblem();
        const name = network.nameHint(phone.value);
        if (name.error) {
            return problem(phone, phone.value.trim() ? name.error : 'Enter the exact iPhone name.');
        }
        if (!password.value.trim() || /[^\x20-\x7e]/.test(password.value)) {
            return problem(password, 'Check the hotspot password in Settings. Use at least eight ASCII characters.');
        }
        const message = network.passwordError('WPA', password.value);
        if (message) return problem(password, message);

        try {
            const payload = WifiQR.buildWifiPayload({ ssid: phone.value, password: password.value, security: 'WPA' });
            // The encoder emits only numeric module coordinates, never the input text.
            byId('code').innerHTML = WifiQR.toSVG(WifiQR.encodeQR(payload));
        } catch {
            error.textContent = 'Could not make a code. Try joining manually in Wi-Fi settings.';
            return;
        }
        phone.value = password.value = '';
        byId('entry').hidden = true;
        byId('result').hidden = false;
        clear.focus({ preventScroll: true });
    });
    clear.addEventListener('click', () => {
        reset();
        phone.focus();
    });
    generate.disabled = false;
})();
