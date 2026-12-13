// Search the rendered catalog locally. The unfiltered links still work without JS.
(() => {
    const finder = document.querySelector('.finder');
    if (!finder) return;
    const input = finder.querySelector('input');
    const clear = finder.querySelector('button');
    const status = finder.querySelector('[role=status]');
    const navigation = document.querySelector('.group-nav');
    const extras = document.querySelectorAll('main > .app-cta, main > .apps-note');
    const normalize = value => value.toLowerCase().normalize('NFKD')
        .replace(/[\p{M}ـ]/gu, '').replace(/[^\p{L}\p{N}]+/gu, '');
    const groups = Array.from(navigation.querySelectorAll('a'), link => {
        const heading = document.getElementById(link.hash.slice(1));
        const list = heading.nextElementSibling;
        const items = Array.from(list.children, element => {
            const url = element.href || element.querySelector('a.main').href;
            const key = new URL(url).pathname;
            const text = normalize([
                element.textContent, key, heading.textContent, element.dataset.aliases || ''
            ].join(' '));
            return { element, key, text };
        });
        return { heading, list, items };
    });

    function update() {
        const words = input.value.split(/\s+/).map(normalize).filter(Boolean);
        const searching = words.length > 0;
        const seen = new Set();
        for (const {heading, list, items} of groups) {
            let count = 0;
            for (const {element, key, text} of items) {
                const match = !searching || (!seen.has(key) && words.every(word => text.includes(word)));
                element.hidden = !match;
                if (match) {
                    count++;
                    seen.add(key);
                }
            }
            heading.hidden = list.hidden = count === 0;
        }
        finder.closest('main').classList.toggle('filtering', searching);
        navigation.hidden = searching;
        extras.forEach(element => element.hidden = searching);
        clear.hidden = !input.value;
        const message = seen.size
            ? seen.size + (seen.size === 1 ? ' result' : ' results')
            : 'No matches. Try a shorter search or clear the field.';
        status.textContent = searching ? message : '';
    }

    clear.addEventListener('click', () => {
        input.value = '';
        update();
        input.focus();
    });
    input.addEventListener('input', update);
    window.addEventListener('pageshow', update);
    update();
    finder.hidden = false;
})();
