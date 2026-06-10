<template>
    <div class="layout">
        <header class="header-blur px-10 flex items-center justify-between h-16 sticky top-0 z-10 border-b border-edge max-md:px-5">
            <h1 v-if="title" class="text-[17px] font-semibold text-fg tracking-tight">{{ title }}</h1>
            <div v-else />
            <div class="flex items-center gap-1.5">
                <slot name="header-right" />
                <button
                    class="w-8 h-8 flex items-center justify-center rounded-[var(--radius-md)] text-muted cursor-pointer transition-colors hover:bg-surface-hover hover:text-fg"
                    :title="isDark ? 'Modo claro' : 'Modo oscuro'"
                    @click="toggle"
                >
                    <component
                        :is="isDark ? Sun : Moon"
                        :size="15"
                        :stroke-width="1.75"
                    />
                </button>
                <ProfileButton />
            </div>
        </header>
        <main class="px-10 py-8 flex-1 max-md:px-5 max-md:py-6 max-md:pb-[calc(var(--nav-height)+32px)]">
            <slot />
        </main>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useTheme } from "../../composables/useTheme";
import ProfileButton from "./ProfileButton.vue";
import { Sun, Moon } from "lucide-vue-next";

defineProps<{ title?: string }>();

const { theme, toggle } = useTheme();
const isDark = computed(() => theme.value === "dark");
</script>

<style>
.header-blur {
    background: color-mix(in srgb, var(--color-bg) 88%, transparent);
    backdrop-filter: blur(12px);
}

.layout {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    margin-left: var(--sidebar-width);
}

@media (max-width: 768px) {
    .layout {
        margin-left: 0;
    }
}
</style>