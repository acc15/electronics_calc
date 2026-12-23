<script lang="ts">
  import type { Component } from "svelte";
  import Ohms from "./pages/Ohms.svelte";
  import Ne555 from "./pages/Ne555.svelte";
  import Smd from "./pages/Smd.svelte";
  import Vdiv from "./pages/Vdiv.svelte";
  import CurrentSource from "./pages/CurrentSource.svelte";
  import Chain from "./pages/Chain.svelte";

  interface Page {
    id: string;
    title: string;
    component: Component;
  }

  // One line per page: URL (#/<id>), tab title, component.
  // Tab order = array order — same shape as st.navigation in the old streamlit app.
  const pages: Page[] = [
    { id: "ohms", title: "Ohm's law", component: Ohms },
    { id: "ne555", title: "NE555", component: Ne555 },
    { id: "smd", title: "SMD decoder", component: Smd },
    { id: "vdiv", title: "Voltage divider", component: Vdiv },
    { id: "current-source", title: "Current source", component: CurrentSource },
    { id: "chain", title: "Resistor chain", component: Chain },
  ];

  let hash = $state(window.location.hash);
  window.addEventListener("hashchange", () => (hash = window.location.hash));

  const route = $derived(hash.match(/^#\/([\w-]+)/)?.[1] ?? pages[0].id);
  const current = $derived(pages.find((p) => p.id === route) ?? pages[0]);
  const View = $derived(current.component);
</script>

<header>
  <a class="brand" href={`#/${pages[0].id}`}>electronics<em>calc</em></a>
  <nav>
    {#each pages as p (p.id)}
      <a class={{ active: p.id === current.id }} href={`#/${p.id}`}>{p.title}</a>
    {/each}
  </nav>
</header>

<main>
  <View />
</main>

<style>
  header {
    position: sticky;
    top: 0;
    z-index: 10;
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px 22px;
    padding: 10px 20px;
    background: var(--panel);
    border-bottom: 1px solid var(--border);
  }
  .brand {
    font-weight: 650;
    font-size: 15px;
    letter-spacing: 0.02em;
    color: var(--text);
    text-decoration: none;
  }
  .brand em {
    font-style: normal;
    color: var(--accent);
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 2px;
  }
  nav a {
    padding: 6px 12px;
    border-radius: 8px;
    font-size: 14px;
    color: var(--muted);
    text-decoration: none;
  }
  nav a:hover {
    color: var(--text);
    background: var(--bg);
  }
  nav a.active {
    color: var(--accent);
    background: var(--accent-soft);
    font-weight: 550;
  }
  main {
    max-width: 760px;
    margin: 0 auto;
    padding: 28px 20px 60px;
  }
</style>
