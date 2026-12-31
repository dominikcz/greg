/**
 * Turns a docs path into the `href` of a link. The site base and the docs version being read
 * belong there too: without them a link opened in a new tab leads somewhere else than a click.
 */
import { getContext, setContext } from "svelte";
import { withBase } from "./common";

const KEY = Symbol.for("greg-docs-href");

type DocsHref = (path: string) => string;

export const setDocsHref = (docsHref: DocsHref) => setContext(KEY, docsHref);

/** Has to be called while a component is being created, like every use of the context. */
export const getDocsHref = (): DocsHref => getContext(KEY) ?? withBase;
