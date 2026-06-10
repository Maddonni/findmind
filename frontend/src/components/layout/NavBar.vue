<template>
    <!-- Desktop Sidebar -->
    <nav class="hidden md:flex fixed left-0 top-0 bottom-0 w-[var(--sidebar-width)] bg-surface border-r border-edge flex-col z-[100]">
        <div class="flex items-center gap-3 px-5 h-16 shrink-0">
            <span class="text-[14.5px] font-semibold text-fg tracking-tight">FindMind</span>
        </div>

        <div class="flex flex-col px-3 flex-1 pt-1 gap-0.5">
            <RouterLink
                v-for="item in desktopMenu"
                :key="item.to"
                :to="item.to"
                :class="[
                    'relative flex items-center gap-2.5 px-3 py-2.5 rounded-[var(--radius-md)] text-[13.5px] font-medium transition-all duration-150',
                    item.match(route)
                        ? 'text-accent bg-accent/[7%]'
                        : 'text-muted hover:text-fg hover:bg-surface-hover'
                ]"
            >
                <span
                    v-if="item.match(route)"
                    class="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-accent"
                />
                <component :is="item.icon" :size="15" :stroke-width="1.75" />
                <span>{{ item.label }}</span>
            </RouterLink>
        </div>

        <div class="px-4 pb-5 pt-3 border-t border-edge shrink-0">
            <RouterLink
                to="/entries/new"
                class="flex items-center justify-center gap-2 w-full py-2.5 rounded-[var(--radius-md)] bg-accent text-on-accent text-[13px] font-semibold transition-all hover:opacity-90 active:scale-[0.98]"
            >
                <Plus :size="15" :stroke-width="1.75" />
                Nueva entrada
            </RouterLink>
        </div>
    </nav>

    <!-- Mobile Bottom Bar -->
    <nav class="flex md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-edge z-[100]">
        <!-- Primeros 2 items: Inicio y Diario -->
        <RouterLink
            v-for="item in mobileMenu.slice(0, 2)"
            :key="item.to"
            :to="item.to"
            :class="[
                'flex flex-col items-center gap-[3px] flex-1 py-3 transition-colors',
                item.match(route) ? 'text-accent' : 'text-muted'
            ]"
        >
            <component :is="item.icon" :size="21" :stroke-width="1.75" />
            <span class="text-[9.5px] font-semibold tracking-wide">
                {{ item.label }}
            </span>
        </RouterLink>

        <!-- FAB central -->
        <RouterLink
            to="/entries/new"
            class="w-12 h-12 bg-accent text-on-accent rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95"
            style="box-shadow: 0 4px 16px rgba(129,140,248,0.35)"
        >
            <Plus :size="15" :stroke-width="4" />
        </RouterLink>

        <!-- Últimos 2 items: Análisis y Chat -->
        <RouterLink
            v-for="item in mobileMenu.slice(2)"
            :key="item.to"
            :to="item.to"
            :class="[
                'flex flex-col items-center gap-[3px] flex-1 py-3 transition-colors',
                item.match(route) ? 'text-accent' : 'text-muted'
            ]"
        >
            <component :is="item.icon" :size="21" :stroke-width="1.75" />
            <span class="text-[9.5px] font-semibold tracking-wide">
                {{ item.label }}
            </span>
        </RouterLink>
    </nav>
</template>

<script setup lang="ts">
import { useRoute } from "vue-router";
import {
    Home,
    BookText,
    Activity,
    MessageSquare,
    CheckSquare,
    Plus,
    Circle,
} from "lucide-vue-next";

const route = useRoute();

const desktopMenu = [
    {
        to: "/dashboard",
        label: "Inicio",
        icon: Home,
        match: (route: any) => route.path === "/dashboard",
    },
    {
        to: "/entries",
        label: "Diario",
        icon: BookText,
        match: (route: any) => route.path === "/entries",
    },
    {
        to: "/analysis",
        label: "Análisis",
        icon: Activity,
        match: (route: any) => route.path === "/analysis",
    },
    {
        to: "/chat",
        label: "Chat IA",
        icon: MessageSquare,
        match: (route: any) => route.path === "/chat",
    },
    {
        to: "/habits",
        label: "Hábitos",
        icon: CheckSquare,
        match: (route: any) => route.path === "/habits",
    },
];

const mobileMenu = [
    {
        to: "/dashboard",
        label: "Inicio",
        icon: Home,
        match: (r: any) => r.path === "/dashboard",
    },
    {
        to: "/entries",
        label: "Diario",
        icon: BookText,
        match: (r: any) => r.path === "/entries",
    },
    {
        to: "/analysis",
        label: "Análisis",
        icon: Activity,
        match: (r: any) => r.path === "/analysis",
    },
    {
        to: "/chat",
        label: "Chat",
        icon: MessageSquare,
        match: (r: any) => r.path === "/chat",
    },
];
</script>