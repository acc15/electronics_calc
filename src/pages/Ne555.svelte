<script lang="ts">
  import { pct, si } from "../lib/si";
  import Metric from "../components/Metric.svelte";

  // Astable mode: C charges through R1+R2 and discharges through R2.
  // k is the comparator threshold as a fraction of Vcc (classic NE555: 2/3).
  let r1 = $state<number | null>(10000);
  let r2 = $state<number | null>(200000);
  let cValue = $state<number | null>(10);
  let cUnit = $state("1e-9"); // pF / nF / µF / mF / F multiplier, default nF
  let k = $state(2 / 3);

  // empty number inputs bind as null — turn those into NaN so results show as "—"
  const R1 = $derived(r1 ?? NaN);
  const R2 = $derived(r2 ?? NaN);
  const C = $derived((cValue ?? NaN) * Number(cUnit));

  const tHigh = $derived((R1 + R2) * C * Math.log((1 - 0.5 * k) / (1 - k)));
  const tLow = $derived(Math.log(2) * R2 * C);
  const tPeriod = $derived(tHigh + tLow);
  const duty = $derived(tHigh / tPeriod);
  const freq = $derived(1 / tPeriod);

  // --- waveform: two periods of OUT and C on one shared voltage axis, 0..1 = 0..Vcc ---
  const W = 640;
  const TOP = 12; // v = 1 (Vcc)
  const BOT = 148; // v = 0
  const y = (v: number) => TOP + (1 - v) * (BOT - TOP);

  const outPath = $derived.by(() => {
    if (!Number.isFinite(tHigh) || !(tPeriod > 0)) return "";
    const x = (t: number) => (t / (2 * tPeriod)) * W;
    let d = `M 0 ${y(1)}`;
    for (let p = 0; p < 2; p++) {
      const t0 = p * tPeriod;
      d += ` L ${x(t0 + tHigh)} ${y(1)} L ${x(t0 + tHigh)} ${y(0)} L ${x(t0 + tPeriod)} ${y(0)} L ${x(t0 + tPeriod)} ${y(1)}`;
    }
    return d;
  });

  const capPath = $derived.by(() => {
    const tauUp = (R1 + R2) * C;
    const tauDown = R2 * C;
    if (!Number.isFinite(tHigh) || !(tPeriod > 0) || !(tauUp > 0) || !(tauDown > 0)) return "";
    const x = (t: number) => (t / (2 * tPeriod)) * W;
    let d = "";
    for (let p = 0; p < 2; p++) {
      const t0 = p * tPeriod;
      for (let i = 0; i <= 40; i++) {
        // charge: v = 1 + (k/2 − 1)·e^(−t/τup), k/2 → k while OUT is high
        const t = (i / 40) * tHigh;
        const v = 1 + (k / 2 - 1) * Math.exp(-t / tauUp);
        d += `${d ? "L" : "M"} ${x(t0 + t).toFixed(1)} ${y(v).toFixed(1)} `;
      }
      for (let i = 0; i <= 40; i++) {
        // discharge: v = k·e^(−t/τdown), k → k/2 while OUT is low
        const t = (i / 40) * tLow;
        const v = k * Math.exp(-t / tauDown);
        d += `L ${x(t0 + tHigh + t).toFixed(1)} ${y(v).toFixed(1)} `;
      }
    }
    return d;
  });
</script>

<h1>NE555 timing calculator</h1>
<p class="hint">Astable mode: C charges through R1+R2, discharges through R2.</p>

<div class="grid">
  <label class="field">
    <span class="name">R1</span>
    <span class="wrap">
      <input type="number" step="1" min="1" bind:value={r1} />
      <span class="unit">Ω</span>
    </span>
  </label>

  <label class="field">
    <span class="name">R2</span>
    <span class="wrap">
      <input type="number" step="1" min="1" bind:value={r2} />
      <span class="unit">Ω</span>
    </span>
  </label>

  <label class="field">
    <span class="name">C</span>
    <span class="wrap split">
      <input type="number" step="any" min="0" bind:value={cValue} />
      <select bind:value={cUnit} title="Capacitance unit">
        <option value="1e-12">pF</option>
        <option value="1e-9">nF</option>
        <option value="1e-6">µF</option>
        <option value="1e-3">mF</option>
        <option value="1">F</option>
      </select>
    </span>
  </label>
</div>

<div class="k-row">
  <span class="name">K · threshold</span>
  <input type="range" min="0" max="0.99" step="0.001" bind:value={k} aria-label="Threshold K" />
  <span class="k-value">{(k * 100).toFixed(1)} %</span>
</div>
<p class="k-hint">
  K is the voltage on the CONT pin as a percentage of VCC — a classic NE555 uses 66.7 %.
</p>

<figure class="wave">
  <svg viewBox={`0 0 ${W} 160`} preserveAspectRatio="none">
    <line class="thr" x1="0" x2={W} y1={y(k)} y2={y(k)} vector-effect="non-scaling-stroke" />
    <line
      class="thr"
      x1="0"
      x2={W}
      y1={y(k / 2)}
      y2={y(k / 2)}
      vector-effect="non-scaling-stroke"
    />
    <path class="out" fill="none" d={outPath} vector-effect="non-scaling-stroke" />
    <path class="cap" fill="none" d={capPath} vector-effect="non-scaling-stroke" />
  </svg>
  <figcaption>
    <span class="swatch out"></span>OUT <span class="swatch cap"></span>C
    <span class="period">· T = {si(tPeriod, "s")}</span>
  </figcaption>
</figure>

<div class="metrics">
  <Metric label="T high" value={si(tHigh, "s")} />
  <Metric label="T low" value={si(tLow, "s")} />
  <Metric label="Period" value={si(tPeriod, "s")} />
  <Metric label="Duty" value={pct(duty)} />
  <Metric label="Frequency" value={si(freq, "Hz")} />
</div>

<style>
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 16px 18px;
    max-width: 560px;
  }
  .wrap.split {
    display: flex;
    gap: 8px;
  }
  .wrap.split input {
    flex: 1;
    width: auto;
    padding-right: 12px;
  }
  .wrap.split select {
    font: inherit;
    font-size: 13px;
    color: var(--muted);
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 0 10px;
  }
  .k-row {
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 560px;
    margin-top: 16px;
  }
  .k-row .name {
    font-size: 13px;
    color: var(--muted);
    white-space: nowrap;
  }
  .k-row input[type="range"] {
    flex: 1;
    accent-color: var(--accent);
  }
  .k-value {
    min-width: 52px;
    font-size: 13px;
    text-align: right;
  }
  .k-hint {
    max-width: 560px;
    margin: 4px 0 0;
    font-size: 12px;
    color: var(--muted);
  }
  .metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(118px, 1fr));
    gap: 10px;
    max-width: 720px;
    margin-top: 26px;
  }
  .wave {
    max-width: 720px;
    margin: 26px 0 0;
  }
  .wave svg {
    display: block;
    width: 100%;
    height: 170px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  .wave .out {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
  }
  .wave .cap {
    fill: none;
    stroke: var(--auto);
    stroke-width: 2;
  }
  .wave .thr {
    stroke: var(--muted);
    stroke-width: 1;
    stroke-dasharray: 4 4;
  }
  .wave figcaption {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    font-size: 12px;
    color: var(--muted);
  }
  .swatch {
    display: inline-block;
    width: 12px;
    height: 3px;
    border-radius: 2px;
  }
  .swatch.out {
    background: var(--accent);
  }
  .swatch.cap {
    background: var(--auto);
  }
</style>
