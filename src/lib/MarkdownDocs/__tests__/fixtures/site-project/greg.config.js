// Fixture project for the navigation end-to-end test (navigation.e2e.test.js).
export default {
    base: '/sub/',
    srcDir: 'docs',
    docsBase: '',
    mainTitle: 'Fixture Site',
    contentMaxWidth: '900px',
    imageMaxWidth: '600px',
    search: { provider: 'local', fuzzy: { minMatchCharLength: 2 } },
    locales: {
        '/': { lang: 'en-US', label: 'English' },
        '/pl/': { lang: 'pl-PL', label: 'Polski' },
    },
};
