(function () {
    var templates = {
        classic: {
            title: 'Classic',
            sizes: '4 \u00d7 6 \u00b7 5 \u00d7 7 \u00b7 A4 \u00b7 US Letter',
            desc: 'Clean, bright, and immediately readable on a fridge, desk, or entry table. Supports an optional place name above the title\u2014and Pro lets you hide the small app link at the bottom.',
            img: '/wifi-qr/img/sign-classic.webp',
            srcset: '/wifi-qr/img/sign-classic-360.webp 360w, /wifi-qr/img/sign-classic.webp 720w',
            w: 720, h: 1020,
            alt: 'Classic printable guest Wi-Fi sign with Lumen Caf\u00e9 venue heading, squircle QR code, network name and password',
            bullets: [
                'High-contrast squircle QR code with network & password card',
                'Editable venue heading, title and subtitle',
                'Long network names and router passwords wrap cleanly'
            ]
        },
        cutout: {
            title: 'Cut-out Cards (8 per page)',
            sizes: 'A4 \u00b7 US Letter',
            desc: 'Print eight wallet-sized Wi-Fi cards on a single sheet with crisp dotted cut lines. Perfect for café tables, conference badges, hotel check-in envelopes, or bedside nightstands.',
            img: '/wifi-qr/img/sign-cutout-cards.webp',
            srcset: '/wifi-qr/img/sign-cutout-cards-360.webp 360w, /wifi-qr/img/sign-cutout-cards.webp 720w',
            w: 720, h: 1020,
            alt: 'Cut-out Cards sheet showing 8 guest Wi-Fi QR cards arranged with dotted cut guides on one A4 page',
            bullets: [
                '8 identical scannable cards laid out on one A4 or US Letter page',
                'Crisp crop guides make trimming fast with scissors or a paper cutter',
                'Zero wasted paper when equipping multiple rooms or tables'
            ]
        },
        codeonly: {
            title: 'Code Only',
            sizes: '4 \u00d7 6 \u00b7 5 \u00d7 7 \u00b7 A4 \u00b7 US Letter',
            desc: 'Maximum QR size with generous quiet margins and zero visual clutter. Ideal for slipping behind clear acrylic stands, inside custom frames, or pasting straight into a house manual.',
            img: '/wifi-qr/img/sign-code-only.webp',
            srcset: '/wifi-qr/img/sign-code-only-360.webp 360w, /wifi-qr/img/sign-code-only.webp 720w',
            w: 720, h: 1008,
            alt: 'Code Only printable Wi-Fi sign showing a large high-contrast squircle QR code centered on white paper',
            bullets: [
                'Scans from across a counter or conference table',
                'No text overlays\u2014ideal when pairing with your own custom signage',
                'Supports your chosen QR theme, dot pattern, and brand color'
            ]
        },
        gallery: {
            title: 'Gallery Placard',
            sizes: '4 \u00d7 6 \u00b7 5 \u00d7 7 \u00b7 A4 \u00b7 US Letter',
            desc: 'Warm linen paper tone, classic serif typography, and fine hairline rules inspired by museum wall plaques and boutique stays.',
            img: '/wifi-qr/img/sign-gallery-placard.webp',
            srcset: '/wifi-qr/img/sign-gallery-placard-360.webp 360w, /wifi-qr/img/sign-gallery-placard.webp 720w',
            w: 720, h: 1008,
            alt: 'Gallery Placard printable guest Wi-Fi sign for Loft Gallery with warm linen background and serif heading',
            bullets: [
                'Warm cream stock tone with double-rule framing',
                'Editable eyebrow label, serif title and italic welcome footer',
                'Structured credential table keeps passwords legible for laptops'
            ]
        },
        concierge: {
            title: 'Concierge Ledger',
            sizes: '4 \u00d7 6 \u00b7 5 \u00d7 7 \u00b7 A4 \u00b7 US Letter',
            desc: 'Tailored for Airbnbs, guesthouses and boutique hotels—featuring decorative corner frames, a subtle key ornament, and deep teal accents.',
            img: '/wifi-qr/img/sign-concierge-ledger.webp',
            srcset: '/wifi-qr/img/sign-concierge-ledger-360.webp 360w, /wifi-qr/img/sign-concierge-ledger.webp 720w',
            w: 720, h: 1020,
            alt: 'Concierge Ledger printable guest Wi-Fi sign for Amsterdam Studio with decorative corner borders and key ornament',
            bullets: [
                'Corner frame details and hospitality key emblem',
                'Editable title, subtitle and two-line welcome footer',
                'Clean monospace credentials for zero I/l/1 or O/0 confusion'
            ]
        },
        signal: {
            title: 'Signal Grid',
            sizes: '4 \u00d7 6 \u00b7 5 \u00d7 7 \u00b7 A4 \u00b7 US Letter',
            desc: 'Bold Swiss-modern geometry with crisp cobalt blocks and a high-contrast dark credential bar—made for studios, agencies and modern workspaces.',
            img: '/wifi-qr/img/sign-signal-grid.webp',
            srcset: '/wifi-qr/img/sign-signal-grid-360.webp 360w, /wifi-qr/img/sign-signal-grid.webp 720w',
            w: 720, h: 932,
            alt: 'Signal Grid modern Swiss-style printable Wi-Fi sign for Studio Wi-Fi with cobalt and dark credential bars',
            bullets: [
                'High-impact geometric accents that stand out in shared offices',
                'Bold two-tone network and password strip at the base',
                'Custom title, tagline, scan prompts and footer'
            ]
        },
        inksafe: {
            title: 'Ink-Safe Editorial',
            sizes: '4 \u00d7 6 \u00b7 5 \u00d7 7 \u00b7 A4 \u00b7 US Letter',
            desc: 'Pure white paper, sharp hairline borders, and zero heavy ink fills—engineered for home laser and black-and-white office printers, even with extra-long router passwords.',
            img: '/wifi-qr/img/sign-ink-safe.webp',
            srcset: '/wifi-qr/img/sign-ink-safe-360.webp 360w, /wifi-qr/img/sign-ink-safe.webp 720w',
            w: 720, h: 1080,
            alt: 'Ink-Safe Editorial printable 4x6 guest Wi-Fi sign showing a wrapped long router password on crisp white paper',
            bullets: [
                'Zero shaded backgrounds—saves toner and prints razor-sharp in grayscale',
                'Automatically shrinks and wraps long default router passwords cleanly',
                'Minimal editorial border looks intentional even on plain copy paper'
            ]
        }
    };

    var tabs = document.querySelectorAll('.gallery-tab');
    var img = document.getElementById('sign-preview-img');
    var title = document.getElementById('sign-title');
    var desc = document.getElementById('sign-desc');
    var sizes = document.getElementById('sign-sizes-badge');
    var bullets = document.getElementById('sign-bullets');
    if (!tabs.length || !img) return;

    var checkSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';

    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            var key = tab.getAttribute('data-template');
            var data = templates[key];
            if (!data) return;

            tabs.forEach(function (t) { t.setAttribute('aria-selected', t === tab ? 'true' : 'false'); });
            img.src = data.img;
            img.srcset = data.srcset;
            img.width = data.w;
            img.height = data.h;
            img.alt = data.alt;
            title.textContent = data.title;
            desc.textContent = data.desc;
            sizes.textContent = data.sizes;
            bullets.innerHTML = data.bullets.map(function (b) {
                return '<li>' + checkSvg + '<span>' + b + '</span></li>';
            }).join('');
        });
    });
})();
