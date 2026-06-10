<template>
    <div class="flex flex-col gap-[7px]">
        <label v-if="label" class="text-[11.5px] font-bold text-muted tracking-[0.06em] uppercase">{{ label }}</label>
        <input
            v-bind="$attrs"
            :value="modelValue"
            :type="type"
            :placeholder="placeholder"
            class="w-full px-4 py-2.5 border border-edge rounded-[var(--radius-md)] bg-surface-2 text-[14px] text-fg outline-none transition-all placeholder:text-muted/60 focus:border-accent focus:ring-[3px] focus:ring-accent/[8%]"
            @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
        />
    </div>
</template>

<script setup lang="ts">
defineProps<{
    modelValue?: string | number;
    label?: string;
    type?: string;
    placeholder?: string;
}>();
defineEmits(["update:modelValue"]);
</script>
