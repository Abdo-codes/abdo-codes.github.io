// The sign must encode the exact network name, including any leading and trailing spaces.
(function () {
    const bytes = text => new TextEncoder().encode(text).length;
    const controls = /[\x00-\x1F\x7F]/;

    function nameHint(ssid) {
        const remaining = 32 - bytes(ssid);
        if (!ssid.trim()) return { error: 'Enter your Wi-Fi network name.' };
        if (controls.test(ssid)) return { error: 'Remove control characters from the network name.' };
        if (remaining < 0) {
            return { error: `Network name is ${-remaining} byte${remaining === -1 ? '' : 's'} over the 32-byte limit.` };
        }
        return { hint: `${remaining} byte${remaining === 1 ? '' : 's'} left of 32` };
    }

    function passwordError(security, password) {
        if (security === 'nopass') return '';
        if (!password.trim()) return 'Enter the password or choose Open for a network without one.';
        if (controls.test(password)) return 'Remove control characters from the password.';
        if (security === 'WEP') {
            if (/^(?:[\x20-\x7E]{5}|[\x20-\x7E]{13})$/.test(password)) return '';
            if (/^(?:[a-fA-F0-9]{10}|[a-fA-F0-9]{26})$/.test(password)) return '';
            return 'Use 5 or 13 ASCII characters or 10 or 26 hexadecimal digits for WEP.';
        }
        const length = bytes(password);
        if ((length >= 8 && length <= 63) || /^[a-fA-F0-9]{64}$/.test(password)) return '';
        return 'Use 8–63 bytes or a 64-digit hexadecimal key for WPA.';
    }

    window.WifiSignNetwork = { nameHint, passwordError };
})();
