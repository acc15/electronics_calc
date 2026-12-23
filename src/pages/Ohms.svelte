<script lang="ts">
  import { solveOhm, type OhmState, type Quantity } from "../lib/ohm";

  interface Field {
    key: Quantity;
    label: string;
    unit: string;
  }

  const fields: Field[] = [
    { key: "P", label: "Power", unit: "W" },
    { key: "V", label: "Voltage", unit: "V" },
    { key: "I", label: "Current", unit: "A" },
    { key: "R", label: "Resistance", unit: "Ω" },
  ];

  // raw input text per field, kept as-is so typing is never interfered with
  let raw = $state<Record<Quantity, string>>({ P: "", V: "", I: "", R: "" });

  function num(key: Quantity): number | null {
    const s = raw[key].trim();
    if (s === "") return null;
    const n = +s;
    return Number.isFinite(n) ? n : null;
  }

  const knownCount = $derived(fields.filter((f) => num(f.key) !== null).length);
  const solution = $derived(solveOhm({ P: num("P"), V: num("V"), I: num("I"), R: num("R") }));

  // computed value for a field, if the current pair of inputs solves cleanly
  function autoOf(key: Quantity): number | null {
    if (knownCount !== 2) return null;
    const v = solution[key];
    return v !== null && Number.isFinite(v) ? v : null;
  }

  function isAuto(f: Field): boolean {
    return raw[f.key] === "" && autoOf(f.key) !== null;
  }

  function shown(f: Field): string {
    if (raw[f.key] !== "") return raw[f.key];
    const auto = autoOf(f.key);
    return auto === null ? "" : format(auto);
  }

  function format(x: number): string {
    return String(Number(x.toPrecision(6)));
  }

  function onInput(key: Quantity, e: Event & { currentTarget: HTMLInputElement }) {
    raw[key] = e.currentTarget.value;
  }
</script>

<h1>Ohm's law</h1>
<p class="hint">
  {#if knownCount < 2}
    Fill any two fields — the remaining two are computed automatically.
  {:else}
    Highlighted fields are computed.
  {/if}
</p>

<div class="grid">
  {#each fields as f (f.key)}
    {const auto = $derived(isAuto(f))}
    <label class="field">
      <span class="name">{f.label}</span>
      <span class={["wrap", { auto }]}>
        <input
          type="number"
          step="any"
          inputmode="decimal"
          placeholder="—"
          value={shown(f)}
          readonly={auto}
          title={auto ? "Computed — clear one of the other fields to override" : undefined}
          oninput={(e) => onInput(f.key, e)}
        />
        <span class="unit">{f.unit}</span>
      </span>
    </label>
  {/each}
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 16px 18px;
    max-width: 560px;
  }
</style>
