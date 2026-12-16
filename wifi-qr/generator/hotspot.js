// The guide embeds this in a sandbox without same-origin access or analytics.
(() => {
    const byId = id => document.getElementById(id);
    const phone = byId('phone');
    const password = byId('secret');
    const generate = byId('generate');
    const clear = byId('clear');

    function reset() {
        phone.value = password.value = '';
        byId('code').replaceChildren();
        byId('error').textContent = '';
        byId('result').hidden = true;
        byId('entry').hidden = false;
    }

    generate.addEventListener('click', () => {
        if (!phone.reportValidity() || !password.reportValidity()) return;
        if (password.value.length < 8 || /[^\x20-\x7e]/.test(password.value)) {
            byId('error').textContent = 'Check the hotspot password in Settings. Use at least eight ASCII characters.';
            password.focus();
            return;
        }
        try {
            const payload = WifiQR.buildWifiPayload({ ssid: phone.value, password: password.value, security: 'WPA' });
            // The encoder emits only numeric module coordinates, never the input text.
            byId('code').innerHTML = WifiQR.toSVG(WifiQR.encodeQR(payload));
        } catch {
            byId('error').textContent = 'Could not make a code. Try joining manually in Wi-Fi settings.';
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
    window.addEventListener('pagehide', reset);
    if (window.WifiQR) generate.disabled = false;
})();
