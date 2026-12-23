<script lang="ts">
  let { label, value }: { label: string; value: string } = $props();
</script>

<div class="metric">
  <span class="label">{label}</span>
  <span class="value">{value}</span>
</div>

<style>
  .metric {
    min-width: 0;
    padding: 10px 14px 11px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
  }
  .label {
    display: block;
    margin-bottom: 2px;
    font-size: 12px;
    color: var(--muted);
  }
  .value {
    display: block;
    font-size: 16px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
</style>
