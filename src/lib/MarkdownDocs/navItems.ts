/** The top navigation as a flat list, for menus that show all levels at once. */
export type NavItem = {
	text: string;
	link?: string;
	target?: string;
	items?: NavItem[];
};

export type FlatItem =
	| { kind: "divider" }
	| { kind: "header"; item: NavItem; depth: number }
	| { kind: "link"; item: NavItem; depth: number };

export const EXTERNAL_RE = /^(?:[a-z][a-z\d+\-.]*:|\/{2})/i;

export function flatItems(items: NavItem[], depth = 0): FlatItem[] {
	const out: FlatItem[] = [];
	for (const it of items) {
		if (it.items?.length) {
			if (depth === 0 && out.length > 0) out.push({ kind: "divider" });
			out.push({ kind: "header", item: it, depth });
			out.push(...flatItems(it.items, depth + 1));
		} else {
			out.push({ kind: "link", item: it, depth });
		}
	}
	return out;
}
