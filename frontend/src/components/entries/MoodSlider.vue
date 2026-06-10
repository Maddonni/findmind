<template>
    <div class="flex flex-col gap-3">
        <div class="flex justify-between items-center">
            <label class="text-[13px] font-medium text-fg">{{ label }}</label>
            <span class="text-[16px] font-bold tracking-tight tabular-nums transition-colors" :style="{ color: thumbColor }">
                {{ modelValue }}<span class="text-[12px] font-normal text-muted">/10</span>
            </span>
        </div>
        <input
            type="range"
            :min="1"
            :max="10"
            :value="modelValue"
            class="slider"
            :style="{ '--pct': `${((modelValue - 1) / 9) * 100}%`, '--thumb-clr': thumbColor }"
            @input="$emit('update:modelValue', Number(($event.target as HTMLInputElement).value))"
        />
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ modelValue: number; label: string }>();
defineEmits(["update:modelValue"]);

const thumbColor = computed(() => {
    const v = props.modelValue;
    if (v >= 7) return "var(--color-success)";
    if (v >= 4) return "var(--color-accent)";
    return "var(--color-danger)";
});
</script>

<style scoped>
.slider {
    -webkit-appearance: none;
    width: 100%;
    height: 5px;
    border-radius: 99px;
    background: linear-gradient(
        to right,
        var(--thumb-clr) var(--pct),
        var(--color-edge-hover) var(--pct)
    );
    outline: none;
    cursor: pointer;
    display: block;
}
.slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--color-surface);
    box-shadow: 0 0 0 2.5px var(--thumb-clr), 0 2px 6px rgba(0, 0, 0, 0.4);
    transition: box-shadow 0.15s, transform 0.1s;
    cursor: grab;
}
.slider:active::-webkit-slider-thumb {
    cursor: grabbing;
    transform: scale(1.12);
    box-shadow: 0 0 0 3px var(--thumb-clr), 0 0 14px rgba(0, 0, 0, 0.3);
}
.slider::-moz-range-thumb {
    width: 18px;
    height: 18px;
    border: none;
    border-radius: 50%;
    background: var(--color-surface);
    box-shadow: 0 0 0 2.5px var(--thumb-clr), 0 2px 6px rgba(0, 0, 0, 0.4);
    cursor: grab;
}
</style>
