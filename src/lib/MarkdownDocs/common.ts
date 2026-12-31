import gregConfig from "virtual:greg-config";
import { prefixBase } from "./assetUrls.js";
import { stripBase } from "./versionPaths.js";

const EXTERNAL_RE = /^(?:[a-z][a-z\d+\-.]*:|\/\/)/i;
const SLASHES_RE = /\/+/g;

function normalizeBase(value: unknown): string {
    const raw = String(value || "/").trim();
    return raw === "/" ? "/" : `/${raw.replace(/^\/+|\/+$/g, "")}`;
}

export function joinPath(base: string, path: string) {
  return `${base}${path}`.replace(SLASHES_RE, '/')
}

function resolveViteBase(): string | undefined {
    const value = import.meta.env?.BASE_URL;
    return typeof value === "string" && value.startsWith("/") ? value : undefined;
}

export const pathConfig = {
    // Vite's resolved base is authoritative; greg config is a fallback outside Vite or for relative bases.
    base: normalizeBase(resolveViteBase() ?? (gregConfig as any).base),
    srcDir: String((gregConfig as any).srcDir ?? "docs").replace(SLASHES_RE, '/'),
    docsBase: String(
        Object.prototype.hasOwnProperty.call((gregConfig as any), "docsBase")
            ? (gregConfig as any).docsBase
            : "",
    ).replace(SLASHES_RE, '/'),
};

export function withBase(path: string): string {
    if (EXTERNAL_RE.test(path) || !path.startsWith("/")) return path;
    return joinPath(pathConfig.base, path);
}

/**
 * Applies the site base to an image given as a path, `{ src }` or a `{ light, dark }` pair.
 * Safe to call again on the result; anything that is not a root-relative path stays as it is.
 */
export function withBaseImage<T>(image: T): T {
    if (typeof image === "string") return prefixBase(image, pathConfig.base) as T;
    if (!image || typeof image !== "object") return image;
    const result = { ...image } as Record<string, unknown>;
    for (const key of ["src", "light", "dark"]) {
        if (key in result) result[key] = withBaseImage(result[key]);
    }
    return result as T;
}

export function withoutBase(path: string): string {
    if (EXTERNAL_RE.test(path) || !path.startsWith("/")) return path;
    return stripBase(path, pathConfig.base);
}

/**
 * Normalize any path to the canonical `/something` form.
 * Returns `"/"` for empty, null-ish, or root inputs.
 * Mirrors `normalizeSrcDir` from `localeUtils` to avoid a circular import.
 */
export function normalizePath(path: string): string {
    const value = String(path || "").trim();
    if (!value || value === "/") return "/";
    return "/" + value.replace(/^\/+|\/+$/g, "");
}

