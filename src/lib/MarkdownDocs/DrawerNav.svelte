<!-- Top navigation and social links inside the drawer that replaces the sidebar on small screens. -->
<script lang="ts">
	import SocialLink from "../components/SocialLink.svelte";
	import { getDocsHref } from "./docsHref";
	import { EXTERNAL_RE, flatItems, type NavItem } from "./navItems";

	type Props = {
		nav?: NavItem[];
		socialLinks?: { icon: string | { svg: string }; link: string; ariaLabel?: string }[];
		navigate: (path: string) => void;
	};

	let { nav = [], socialLinks = [], navigate }: Props = $props();
	const docsHref = getDocsHref();

	const items = $derived(flatItems(nav).filter((entry) => entry.kind !== "divider"));
</script>

{#snippet label(item: NavItem, className: string, depth: number)}
	{#if item.link}
		{@const link = item.link}
		{@const external = EXTERNAL_RE.test(link)}
		<a
			href={docsHref(link)}
			class={className}
			style:padding-left="{0.5 + depth * 0.85}rem"
			target={item.target ?? (external ? "_blank" : undefined)}
			rel={external ? "noopener noreferrer" : undefined}
			onclick={(e) => {
				if (external || item.target) return;
				e.preventDefault();
				navigate(link);
			}}>{item.text}</a
		>
	{:else}
		<span class={className} style:padding-left="{0.5 + depth * 0.85}rem">{item.text}</span>
	{/if}
{/snippet}

<div class="drawer-nav">
	{#if items.length}
		<nav aria-label="Main navigation">
			{#each items as { item, kind, depth } (item)}
				{@render label(item, kind === "header" ? "group" : "entry", depth)}
			{/each}
		</nav>
	{/if}
	{#if socialLinks.length}
		<div class="social" aria-label="Social links">
			{#each socialLinks as social (social.link)}
				<SocialLink
					icon={social.icon}
					link={social.link}
					ariaLabel={social.ariaLabel}
					me={false}
				/>
			{/each}
		</div>
	{/if}
</div>

<style lang="scss">
	.drawer-nav {
		display: none;
		padding-bottom: 0.75rem;
		margin-bottom: 0.75rem;
		border-bottom: 1px solid var(--greg-border-color);

		&:last-child {
			border-bottom: none;
		}
	}

	@media (max-width: 900px) {
		.drawer-nav {
			display: block;
		}
	}

	nav {
		display: flex;
		flex-flow: column nowrap;
	}

	.entry,
	.group {
		padding: 0.4rem 0.5rem;
		border-radius: 5px;
		font-size: 0.9rem;
		line-height: 1.5rem;
		color: var(--greg-menu-color);
		text-decoration: none;
	}

	.group {
		font-weight: 600;
		color: var(--greg-menu-section-color);
	}

	a:hover {
		background-color: var(--greg-menu-hover-background);
		color: var(--greg-color);
	}

	.social {
		display: flex;
		flex-wrap: wrap;
	}
</style>
