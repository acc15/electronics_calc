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

<div class="decoder">
  <label class="field" for="smd-code">
    <span class="name">Code</span>
    <span class="wrap">
      <input
        id="smd-code"
        name="code"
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
</div>

<style>
  .decoder {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px 16px;
  }
  .field {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .field .name {
    margin-bottom: 0;
  }
  .field .wrap {
    width: 120px;
  }
  .field .wrap input {
    padding: 10px 12px;
    font-size: 20px;
    letter-spacing: 0.08em;
    text-align: center;
    text-transform: uppercase;
  }
  .result {
    font-size: 30px;
    font-weight: 650;
    line-height: 1;
    color: var(--auto);
  }
  .invalid {
    font-size: 14px;
    color: var(--muted);
  }
</style>
