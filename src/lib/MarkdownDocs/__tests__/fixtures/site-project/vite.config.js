// Fixture project for the navigation end-to-end test (navigation.e2e.test.js).
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { vitePluginGregConfig } from '../../../vitePluginGregConfig.js';
import { vitePluginFrontmatter } from '../../../vitePluginFrontmatter.js';
import { vitePluginCopyDocs } from '../../../vitePluginCopyDocs.js';
import { vitePluginSearchIndex } from '../../../vitePluginSearchIndex.js';

export default defineConfig({
    base: '/sub/',
    logLevel: 'warn',
    plugins: [
        svelte({ compilerOptions: { css: 'injected' } }),
        vitePluginGregConfig(),
        vitePluginFrontmatter({ docsDir: 'docs', srcDir: '' }),
        vitePluginCopyDocs({ docsDir: 'docs', srcDir: '' }),
        vitePluginSearchIndex({ docsDir: 'docs', srcDir: '' }),
    ],
});
