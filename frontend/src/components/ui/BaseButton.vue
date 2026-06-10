<template>
    <button
        :class="[
            'inline-flex items-center justify-center gap-2 px-5 py-[9px] rounded-[var(--radius-md)] text-[13.5px] font-semibold tracking-tight transition-all select-none',
            block ? 'w-full' : 'w-auto',
            variant === 'primary'
                ? 'bg-accent text-on-accent border-0'
                : variant === 'secondary'
                ? 'bg-surface-2 text-fg border border-edge'
                : variant === 'ghost'
                ? 'bg-transparent text-muted border-0'
                : 'bg-danger/[8%] text-danger border border-danger/20',
            (disabled || loading)
                ? 'opacity-40 cursor-not-allowed'
                : 'hover:opacity-90 active:scale-[0.97] cursor-pointer',
        ]"
        :disabled="disabled || loading"
        v-bind="$attrs"
    >
        <span v-if="loading" class="w-3.5 h-3.5 rounded-full border-[1.5px] border-current border-t-transparent animate-spin shrink-0" />
        <slot v-else />
    </button>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
    variant?: "primary" | "secondary" | "ghost" | "danger";
    loading?: boolean;
    disabled?: boolean;
    block?: boolean;
}>(), {
    variant: "primary",
    loading: false,
    disabled: false,
    block: false,
});
</script>
