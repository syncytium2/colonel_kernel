<script>
  // A bold, blinking "do this here" flag that sits over the control the user should touch next,
  // so nobody gets lost on a tab or in a game. One component so every flag blinks the same way.
  //
  // Blinks at 1 Hz, well under the 3-flashes-a-second seizure threshold. A reader who has asked
  // the OS for reduced motion gets it bold and still.
  let { text, color = 'var(--series-you)' } = $props();
</script>

<div class="blinkflag" style:color>{text}</div>

<style>
  .blinkflag {
    flex: none;
    font-size: 20px;
    font-weight: 800;
    text-align: center;
    margin-bottom: 4px;
    animation: blinkflag 1s linear infinite;
  }
  @keyframes blinkflag {
    0%, 49.9% { opacity: 1; }
    50%, 100% { opacity: 0; }
  }
  @media (prefers-reduced-motion: reduce) {
    .blinkflag { animation: none; }
  }
</style>
