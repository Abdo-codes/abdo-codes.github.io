/* Light/dark theme shared with the homepage ("theme" key). Loaded in <head> so the page paints in the right theme. */
(function () {
    var root = document.documentElement;
    var stored = null;
    try { stored = localStorage.getItem('theme'); } catch (e) { /* storage blocked */ }
    var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
    root.setAttribute('data-theme', stored || (dark ? 'dark' : 'light'));

    document.addEventListener('DOMContentLoaded', function () {
        var toggle = document.getElementById('themeToggle');
        if (!toggle) return;
        toggle.setAttribute('aria-pressed', String(root.dataset.theme === 'dark'));
        toggle.addEventListener('click', function () {
            var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            root.setAttribute('data-theme', next);
            toggle.setAttribute('aria-pressed', String(next === 'dark'));
            try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked */ }
        });
    });
})();

// Long guides use their existing section IDs so a copied link opens at the same answer.
document.addEventListener('DOMContentLoaded', function () {
    const article = document.querySelector('main article');
    if (!article) return;
    const prose = article.querySelector('.prose');
    if (!prose) return;
    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(entries => {
            for (const { target } of entries) {
                if (target.scrollWidth > target.clientWidth) target.tabIndex = 0;
                else target.removeAttribute('tabindex');
            }
        });
        prose.querySelectorAll('pre:not([tabindex])').forEach(block => observer.observe(block));
    }

    const headings = [...prose.querySelectorAll(':scope > h2[id]')];
    if (headings.length < 4) return;
    const labels = {
        en: ['On this page', 'Back to top'],
        ar: ['في هذه الصفحة', 'العودة إلى الأعلى'],
        es: ['En esta página', 'Volver arriba'],
        de: ['Auf dieser Seite', 'Nach oben']
    };
    const [contents, top] = labels[document.documentElement.lang.split('-')[0]] || labels.en;
    if (!article.querySelector('.toc')) {
        const outline = document.createElement('details');
        outline.className = 'article-index';
        const summary = document.createElement('summary');
        summary.textContent = contents;
        const nav = document.createElement('nav');
        nav.setAttribute('aria-label', contents);
        for (const heading of headings) {
            const link = document.createElement('a');
            link.href = '#' + encodeURIComponent(heading.id);
            link.textContent = heading.textContent.trim();
            nav.append(link);
        }
        outline.append(summary, nav);
        prose.before(outline);
    }
    const main = article.closest('main');
    if (main.id) {
        const link = document.createElement('a');
        link.className = 'article-top';
        link.href = '#' + main.id;
        link.textContent = '↑ ' + top;
        article.append(link);
    }
});
