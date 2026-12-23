<script lang="ts">
  import { decode } from "../lib/smd";
  import { si } from "../lib/si";

  let code = $state("");

  const trimmed = $derived(code.trim());
  const value = $derived(trimmed === "" ? null : decode(code));
</script>

<h1>SMD decoder</h1>
<p class="hint">
  3–4 digit codes (472 → 4.7 kΩ), R-notation (4R7 → 4.7 Ω), EIA-96 (24C → 17.4 kΩ).
</p>

<label class="field">
  <span class="name">Code</span>
  <span class="wrap">
    <input
      type="text"
      placeholder="472"
      maxlength="4"
      spellcheck="false"
      autocomplete="off"
      bind:value={code}
    />
  </span>
</label>

{#if value !== null}
  <div class="result" role="status">{si(value, "Ω")}</div>
{:else if trimmed !== ""}
  <div class="invalid">Not a valid SMD code</div>
{/if}

<style>
  .field {
    max-width: 220px;
  }
  .field .wrap input {
    padding: 10px 12px;
    font-size: 20px;
    letter-spacing: 0.08em;
    text-align: center;
    text-transform: uppercase;
  }
  .result {
    margin-top: 30px;
    font-size: 44px;
    font-weight: 650;
    text-align: center;
    color: var(--auto);
  }
  .invalid {
    margin-top: 30px;
    text-align: center;
    font-size: 14px;
    color: var(--muted);
  }
</style>
