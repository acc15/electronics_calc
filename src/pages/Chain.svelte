<script lang="ts">
  import { solveChain } from "../lib/chain";

  let count = $state(2); // number of resistors
  // raw input text per field, kept as-is so typing is never interfered with
  let raw = $state<Record<string, string>>({
    vcc: "10",
    r1: "2000",
    v1: "",
    r2: "3000",
    i: "",
  });

  function addResistor() {
    count += 1;
    raw[`v${count - 1}`] = "";
    raw[`r${count}`] = "";
  }

  function removeResistor(index: number) {
    const k = index + 1; // 1-based resistor number
    // the removed resistor merges its two nodes: the tap after it disappears
    // (for the bottom resistor — the tap before it), the upper one survives
    delete raw[`r${k}`];
    delete raw[k < count ? `v${k}` : `v${count - 1}`];
    // shift everything below one position up
    for (let j = k + 1; j <= count; j++) {
      raw[`r${j - 1}`] = raw[`r${j}`] ?? "";
      delete raw[`r${j}`];
    }
    for (let j = k + 1; j <= count - 1; j++) {
      raw[`v${j - 1}`] = raw[`v${j}`] ?? "";
      delete raw[`v${j}`];
    }
    count -= 1;
  }

  function fieldKeys(n: number): string[] {
    const keys = ["vcc"];
    for (let k = 1; k <= n; k++) {
      keys.push(`r${k}`);
      if (k < n) keys.push(`v${k}`);
    }
    keys.push("i");
    return keys;
  }

  function num(key: string): number | null {
    const s = (raw[key] ?? "").trim();
    if (s === "") return null;
    const v = +s;
    return Number.isFinite(v) ? v : null;
  }

  const solution = $derived.by(() => {
    const knowns: Record<string, number> = {};
    for (const key of fieldKeys(count)) {
      const v = num(key);
      if (v !== null) knowns[key] = v;
    }
    return solveChain(count, knowns);
  });

  function format(x: number): string {
    return String(Number(x.toPrecision(6)));
  }

  function shown(key: string): string {
    if ((raw[key] ?? "") !== "") return raw[key];
    const c = solution.computed[key];
    return c === undefined ? "" : format(c);
  }

  function isAuto(key: string): boolean {
    return (raw[key] ?? "") === "" && solution.computed[key] !== undefined;
  }

  function onInput(key: string, e: Event & { currentTarget: HTMLInputElement }) {
    raw[key] = e.currentTarget.value;
  }

  function label(key: string): string {
    if (key === "vcc") return "VCC";
    if (key === "i") return "I";
    return key.toUpperCase();
  }

  const status = $derived.by(() => {
    if (solution.conflicts) {
      return { kind: "conflict", text: "Entered values contradict each other" };
    }
    const missing = solution.unresolved;
    if (missing.length > 0) {
      return { kind: "incomplete", text: `Not determined: ${missing.map(label).join(", ")}` };
    }
    return { kind: "ok", text: "" };
  });
</script>

<h1>Resistor chain</h1>
<p class="hint">
  A voltage ladder: fill any {count + 1} of {2 * count + 1} fields — the rest are computed
  automatically. The current through the chain is measured at the bottom.
</p>

<div class="schematic">
  <div class="node">
    <label class="tag" for="chain-vcc">VCC</label>
    <span class={["wrap", { auto: isAuto("vcc") }]}>
      <input
        id="chain-vcc"
        type="number"
        step="any"
        placeholder="—"
        value={shown("vcc")}
        readonly={isAuto("vcc")}
        oninput={(e) => onInput("vcc", e)}
      />
      <span class="unit">V</span>
    </span>
  </div>

  {#each { length: count } as _, i (i)}
    <div class="wire"></div>
    <div class="resistor-row">
      <div></div>
      <div class="resistor">
        <label class="tag" for={`chain-r${i + 1}`}>R{i + 1}</label>
        <span class={["wrap", { auto: isAuto(`r${i + 1}`) }]}>
          <input
            id={`chain-r${i + 1}`}
            type="number"
            step="any"
            placeholder="—"
            value={shown(`r${i + 1}`)}
            readonly={isAuto(`r${i + 1}`)}
            oninput={(e) => onInput(`r${i + 1}`, e)}
          />
          <span class="unit">Ω</span>
        </span>
      </div>
      <div class="aux">
        {#if count > 1}
          <button class="remove" title="Remove this resistor" onclick={() => removeResistor(i)}>
            ×
          </button>
        {/if}
      </div>
    </div>
    {#if i < count - 1}
      <div class="wire"></div>
      <div class="tap">
        <div class="branch">
          <svg class="lead" viewBox="0 0 21 10" aria-hidden="true">
            <path d="M0 5 H19 M15 1 L19 5 L15 9" />
          </svg>
          <label class="tag" for={`chain-v${i + 1}`}>V{i + 1}</label>
          <span class={["wrap", { auto: isAuto(`v${i + 1}`) }]}>
            <input
              id={`chain-v${i + 1}`}
              type="number"
              step="any"
              placeholder="—"
              value={shown(`v${i + 1}`)}
              readonly={isAuto(`v${i + 1}`)}
              oninput={(e) => onInput(`v${i + 1}`, e)}
            />
            <span class="unit">V</span>
          </span>
        </div>
      </div>
    {/if}
  {/each}

  <div class="wire"></div>
  <button class="add" onclick={addResistor} title="Add a resistor">+</button>
  <div class="wire"></div>

  <div class="ammeter">
    <label class="circle" for="chain-i">A</label>
    <span class={["wrap", { auto: isAuto("i") }]}>
      <input
        id="chain-i"
        type="number"
        step="any"
        placeholder="—"
        value={shown("i")}
        readonly={isAuto("i")}
        oninput={(e) => onInput("i", e)}
      />
      <span class="unit">A</span>
    </span>
  </div>

  <div class="wire"></div>
  <div class="gnd"><span></span><span></span><span></span></div>
</div>

{#if status.kind !== "ok"}
  <p class="status {status.kind}">{status.text}</p>
{/if}

<style>
  .schematic {
    width: 360px;
    margin: 0 auto;
  }
  .wire {
    width: 2px;
    height: 14px;
    margin: 0 auto;
    background: var(--border);
  }
  .schematic label {
    cursor: pointer;
  }
  .tag {
    font-size: 12px;
    font-weight: 600;
    color: var(--muted);
  }
  .schematic .wrap {
    width: 110px;
  }
  .node {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 8px;
  }
  .node .tag {
    color: var(--text);
    font-weight: 650;
  }
  .resistor-row {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
  }
  .resistor {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 10px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  .aux {
    padding-left: 8px;
  }
  .remove {
    width: 20px;
    height: 20px;
    display: grid;
    place-items: center;
    font-size: 12px;
    line-height: 1;
    color: var(--muted);
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 50%;
    cursor: pointer;
  }
  .remove:hover {
    color: var(--danger);
    border-color: var(--danger);
  }
  .ammeter {
    display: grid;
    grid-template-columns: 1fr 1fr;
    align-items: center;
  }
  .tap {
    position: relative;
    height: 40px;
  }
  .tap::before {
    content: "";
    position: absolute;
    left: calc(50% - 1px);
    top: 0;
    bottom: 0;
    width: 2px;
    background: var(--border);
  }
  .tap .branch {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .lead {
    width: 21px;
    height: 10px;
    flex: none;
  }
  .lead path {
    fill: none;
    stroke: var(--border);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .ammeter .circle {
    width: 34px;
    height: 34px;
    margin-left: auto;
    margin-right: -17px; /* center the circle on the wire */
    display: grid;
    place-items: center;
    font-size: 13px;
    color: var(--muted);
    background: var(--panel);
    border: 2px solid var(--border);
    border-radius: 50%;
  }
  .ammeter .wrap {
    margin-left: 26px;
  }
  .add {
    display: block;
    width: 26px;
    height: 26px;
    margin: 0 auto;
    font-size: 15px;
    line-height: 1;
    color: var(--muted);
    background: var(--panel);
    border: 1px dashed var(--border);
    border-radius: 50%;
    cursor: pointer;
  }
  .add:hover {
    color: var(--accent);
    border-color: var(--accent);
  }
  .gnd {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
  }
  .gnd span {
    height: 2px;
    border-radius: 1px;
    background: var(--muted);
  }
  .gnd span:nth-child(1) {
    width: 22px;
  }
  .gnd span:nth-child(2) {
    width: 14px;
  }
  .gnd span:nth-child(3) {
    width: 6px;
  }
  .status {
    margin-top: 16px;
    text-align: center;
    font-size: 13px;
  }
  .status.conflict {
    color: var(--danger);
  }
  .status.incomplete {
    color: var(--muted);
  }
</style>
