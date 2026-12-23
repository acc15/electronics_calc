<script lang="ts">
  import { catalog, findDividers } from "../lib/resistors";
  import { pct, si } from "../lib/si";

  let vRef = $state<number | null>(5);
  let maxErrorPct = $state<number | null>(5);

  type Mode = "resistance" | "voltage" | "factor";
  let mode = $state<Mode>("resistance");
  let r1v = $state<number | null>(1000);
  let r2v = $state<number | null>(1000);
  let vDiv = $state<number | null>(2.5);
  let factorInput = $state<number | null>(0.5);

  const types = [...new Set(catalog.map((r) => r.type))].sort();
  const powers = [...new Set(catalog.map((r) => r.power))].sort((a, b) => a - b);

  // nothing checked = no filter — chips only narrow the search
  let activeTypes = $state<string[]>([]);
  let activePowers = $state<number[]>([]);

  function toggle<T>(list: T[], value: T): T[] {
    return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
  }

  const factor = $derived.by(() => {
    switch (mode) {
      case "resistance": {
        const total = (r1v ?? NaN) + (r2v ?? NaN);
        return total > 0 ? (r2v ?? NaN) / total : NaN;
      }
      case "voltage":
        return (vRef ?? NaN) > 0 ? (vDiv ?? NaN) / (vRef ?? NaN) : NaN;
      case "factor":
        return factorInput ?? NaN;
      default:
        return NaN;
    }
  });

  const selected = $derived(
    catalog.filter(
      (r) =>
        (activeTypes.length === 0 || activeTypes.includes(r.type)) &&
        (activePowers.length === 0 || activePowers.includes(r.power)),
    ),
  );

  const results = $derived.by(() => {
    if (
      !Number.isFinite(factor) ||
      vRef === null ||
      !Number.isFinite(vRef) ||
      maxErrorPct === null
    ) {
      return [];
    }
    return findDividers(selected, vRef, factor, Math.max(0, maxErrorPct) / 100);
  });

  const rows = $derived(results.slice(0, 100));
</script>

<h1>Voltage divider</h1>
<p class="hint">
  Find a pair from the catalog ({catalog.length} resistors). Unchecked chips mean "no filter". The
  row number (#) is the sheet row in catalog.xlsx.
</p>

<div class="row">
  <label class="field">
    <span class="name">V ref</span>
    <span class="wrap">
      <input type="number" step="any" bind:value={vRef} />
      <span class="unit">V</span>
    </span>
  </label>

  <label class="field">
    <span class="name">Max error</span>
    <span class="wrap">
      <input type="number" step="any" min="0" bind:value={maxErrorPct} />
      <span class="unit">%</span>
    </span>
  </label>

  <div class="field">
    <span class="name">Search by</span>
    <div class="seg">
      {#each ["resistance", "voltage", "factor"] as m (m)}
        <button class={["seg-btn", { on: mode === m }]} onclick={() => (mode = m as Mode)}>
          {m.charAt(0).toUpperCase() + m.slice(1)}
        </button>
      {/each}
    </div>
  </div>

  {#if mode === "resistance"}
    <label class="field">
      <span class="name">R1</span>
      <span class="wrap">
        <input type="number" step="any" min="0" bind:value={r1v} />
        <span class="unit">Ω</span>
      </span>
    </label>
    <label class="field">
      <span class="name">R2</span>
      <span class="wrap">
        <input type="number" step="any" min="0" bind:value={r2v} />
        <span class="unit">Ω</span>
      </span>
    </label>
  {:else if mode === "voltage"}
    <label class="field">
      <span class="name">V div</span>
      <span class="wrap">
        <input type="number" step="any" bind:value={vDiv} />
        <span class="unit">V</span>
      </span>
    </label>
  {:else}
    <label class="field">
      <span class="name">Factor</span>
      <span class="wrap">
        <input type="number" step="any" min="0" bind:value={factorInput} />
      </span>
    </label>
  {/if}
</div>

<div class="filters">
  <div class="frow">
    <span class="name">Type</span>
    {#each types as t (t)}
      <button
        class={["chip", { on: activeTypes.includes(t) }]}
        onclick={() => (activeTypes = toggle(activeTypes, t))}
      >
        {t}
      </button>
    {/each}
  </div>
  <div class="frow">
    <span class="name">Power</span>
    {#each powers as p (p)}
      <button
        class={["chip", { on: activePowers.includes(p) }]}
        onclick={() => (activePowers = toggle(activePowers, p))}
      >
        {p} W
      </button>
    {/each}
  </div>
</div>

{#if rows.length > 0}
  <p class="found">
    {results.length} dividers found{results.length > rows.length ? " — showing first 100" : ""}
  </p>
  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Error</th>
          <th>V out</th>
          <th>R total</th>
          <th>Current</th>
          <th>R1</th>
          <th>R2</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as d (`${d.r1.row}-${d.r2.row}`)}
          <tr>
            <td>{pct(d.error)}</td>
            <td>{si(d.vTev, "V")}</td>
            <td>{si(d.rTotal, "Ω")}</td>
            <td>{si(d.current, "A")}</td>
            <td>
              <span class="rv">#{d.r1.row} · {si(d.r1.resistance, "Ω")}</span>
              <span class="rt">{d.r1.type} · {d.r1.power} W</span>
            </td>
            <td>
              <span class="rv">#{d.r2.row} · {si(d.r2.resistance, "Ω")}</span>
              <span class="rt">{d.r2.type} · {d.r2.power} W</span>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{:else}
  <p class="empty">No pairs fit — loosen the error or the filters.</p>
{/if}

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 16px 18px;
    align-items: flex-end;
  }
  .seg {
    display: flex;
  }
  .seg-btn {
    padding: 9px 12px;
    font: inherit;
    font-size: 14px;
    color: var(--muted);
    background: var(--panel);
    border: 1px solid var(--border);
  }
  .seg-btn:first-child {
    border-radius: 8px 0 0 8px;
  }
  .seg-btn:last-child {
    border-radius: 0 8px 8px 0;
  }
  .seg-btn + .seg-btn {
    border-left: none;
  }
  .seg-btn.on {
    color: var(--accent);
    background: var(--accent-soft);
    font-weight: 550;
  }
  .filters {
    margin-top: 20px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .frow {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .frow .name {
    width: 52px;
    font-size: 13px;
    color: var(--muted);
  }
  .chip {
    padding: 4px 12px;
    font: inherit;
    font-size: 12px;
    color: var(--muted);
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 999px;
    cursor: pointer;
  }
  .chip:hover {
    color: var(--text);
  }
  .chip.on {
    color: var(--accent);
    background: var(--accent-soft);
    border-color: color-mix(in srgb, var(--accent) 35%, var(--border));
  }
  .found {
    margin: 22px 0 8px;
    font-size: 13px;
    color: var(--muted);
  }
  .table-wrap {
    max-height: 62vh;
    overflow: auto;
    border: 1px solid var(--border);
    border-radius: 8px;
    background: var(--panel);
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 13px;
  }
  thead th {
    position: sticky;
    top: 0;
    padding: 8px 10px;
    text-align: left;
    font-size: 11px;
    font-weight: 600;
    color: var(--muted);
    background: var(--panel);
    border-bottom: 1px solid var(--border);
  }
  tbody td {
    padding: 7px 10px;
    border-bottom: 1px solid var(--border);
    vertical-align: top;
    font-variant-numeric: tabular-nums;
  }
  tbody tr:last-child td {
    border-bottom: none;
  }
  .rv {
    display: block;
  }
  .rt {
    display: block;
    font-size: 11px;
    color: var(--muted);
  }
  .empty {
    margin-top: 28px;
    text-align: center;
    font-size: 14px;
    color: var(--muted);
  }
</style>
