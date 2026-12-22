<script>
  // Learn | Play — the switch between a tab's normal view and its game. It lives at the top of
  // the tab's own sidebar (Shell renders it), so the nav above carries pages only and looks the
  // same on every tab. It used to be a nav button that appeared on some tabs, sat in a
  // different place on Tab 1, and swapped its label to "← Back to …" once pressed — so the bar
  // never looked the same twice and the current mode was never shown, only the other one.
  //
  // mode = { play: boolean, label: string, onchange: (play) => void }
  let { mode } = $props();
</script>

<div class="modeswitch" role="group" aria-label="Mode">
  <button class:on={!mode.play} aria-pressed={!mode.play} onclick={() => mode.onchange(false)}>Learn</button>
  <button class="play" class:on={mode.play} aria-pressed={mode.play} onclick={() => mode.onchange(true)}>
    🎯 Play: {mode.label}
  </button>
</div>

<style>
  .modeswitch {
    display: flex;
    border: 1px solid var(--accent-border);
    border-radius: 8px;
    overflow: hidden;
    flex: none;
  }
  .modeswitch button {
    flex: none;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    padding: 6px 10px;
    border: 0;
    background: var(--bg);
    color: var(--accent);
    cursor: pointer;
  }
  .modeswitch button.play {
    flex: 1;
    border-left: 1px solid var(--accent-border);
    text-align: left;
  }
  .modeswitch button.on {
    background: var(--accent);
    color: #fff;
  }
</style>
