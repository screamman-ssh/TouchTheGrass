<script lang="ts">
  interface Props {
    on: boolean;
    label: string;
    onText?: string;
    offText?: string;
    onchange?: (on: boolean) => void;
  }
  let { on, label, onText = 'ON', offText = 'OFF', onchange }: Props = $props();
</script>

<button
  type="button"
  class="toggle"
  class:on
  role="switch"
  aria-checked={on}
  aria-label={label}
  style="border:0;padding:0;cursor:pointer"
  onclick={() => onchange?.(!on)}><span class="t">{on ? onText : offText}</span></button
>
