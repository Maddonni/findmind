<template>
    <PageLayout>
        <div class="flex flex-col gap-8">

            <!-- Greeting -->
            <div class="flex items-start justify-between gap-4 pt-1">
                <div>
                    <p class="text-[12px] text-muted font-semibold capitalize tracking-wide mb-2">{{ today }}</p>
                    <h1 class="text-[28px] font-bold text-fg tracking-tight leading-tight">{{ greeting }}</h1>
                </div>
                <RouterLink to="/entries/new"
                    class="hidden md:flex items-center gap-2 shrink-0 mt-1.5 px-4 py-2 rounded-[var(--radius-md)] bg-accent text-on-accent text-[13px] font-semibold transition-all hover:opacity-90 active:scale-[0.97]">
                    <Plus :size="12" />
                    Nueva entrada
                </RouterLink>
            </div>

            <!-- Vitals strip -->
            <div v-if="entries.length" class="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div v-for="stat in stats" :key="stat.label"
                    class="stat-card bg-surface border border-edge rounded-[var(--radius-md)] px-5 pt-5 pb-4 flex flex-col gap-2.5 transition-all hover:border-edge-hover hover:-translate-y-px">
                    <span class="text-[10.5px] font-bold uppercase tracking-[0.08em] text-muted">{{ stat.label }}</span>
                    <div class="flex items-baseline gap-1">
                        <span class="text-[34px] font-bold leading-none tracking-tight" :style="{ color: stat.color }">{{ stat.value }}</span>
                        <span class="text-[13px] font-medium text-muted">{{ stat.unit }}</span>
                    </div>
                    <span class="text-[11px] text-muted">Promedio 14 días</span>
                </div>
            </div>

            <!-- Tendencia (izquierda) + Radar (derecha) a la misma altura -->
            <div v-if="entries.length" class="grid md:grid-cols-2 gap-5 items-stretch">
                <section class="flex flex-col gap-3">
                    <span class="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Tendencia - últimos 14 días</span>
                    <div class="bg-surface border border-edge rounded-[var(--radius-md)] p-5 flex-1 flex items-center">
                        <LineChart :entries="entries" class="w-full" />
                    </div>
                </section>

                <section class="flex flex-col gap-3">
                    <span class="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Perfil de bienestar</span>
                    <div class="bg-surface border border-edge rounded-[var(--radius-md)] p-4 flex-1 flex items-center justify-center">
                        <div class="w-full max-w-[320px]">
                            <RadarChart :entries="entries" />
                        </div>
                    </div>
                </section>
            </div>

            <!-- Empty state -->
            <div v-if="!entries.length && !loading" class="flex flex-col items-center gap-4 py-16 text-center">
                <div class="w-14 h-14 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center">
                    <FileText :size="24" :stroke-width="1.5" class="text-accent" />
                </div>
                <div>
                    <p class="text-[15px] font-semibold text-fg mb-1">Sin entradas esta semana</p>
                    <p class="text-[13px] text-muted">Comienza registrando cómo te sientes hoy.</p>
                </div>
                <RouterLink to="/entries/new"
                    class="px-5 py-2.5 rounded-[var(--radius-md)] bg-accent text-on-accent text-[13px] font-semibold transition-all hover:opacity-90 active:scale-[0.97]">
                    Crear primera entrada
                </RouterLink>
            </div>

            <!-- Recent entries -->
            <section v-if="entries.length" class="flex flex-col gap-4">
                <div class="flex items-center justify-between">
                    <span class="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Entradas recientes</span>
                    <RouterLink to="/entries" class="text-[12px] text-accent font-semibold hover:opacity-80 transition-opacity">
                        Ver todas →
                    </RouterLink>
                </div>
                <div class="flex flex-col gap-2.5">
                    <EntryCard
                        v-for="entry in entries.slice(0, 3)"
                        :key="entry.id"
                        :entry="entry"
                    />
                </div>
            </section>
        </div>
    </PageLayout>

    <NavBar />
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { getRecentEntries } from "../services/api";
import PageLayout from "../components/layout/PageLayout.vue";
import NavBar from "../components/layout/NavBar.vue";
import EntryCard from "../components/entries/EntryCard.vue";
import LineChart from "../components/charts/LineChart.vue";
import RadarChart from "../components/charts/RadarChart.vue";

import {
    Plus,
    FileText
} from "lucide-vue-next";

const entries = ref<any[]>([]);
const loading = ref(true);

const greeting = computed(() => {
    const h = new Date().getHours();
    if (h < 12) return "Buenos días";
    if (h < 20) return "Buenas tardes";
    return "Buenas noches";
});

const today = computed(() =>
    new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" })
);

function avg(arr: any[], key: string): string {
    const valid = arr.filter(e => e[key] != null);
    if (!valid.length) return "-";
    return (valid.reduce((s, e) => s + e[key], 0) / valid.length).toFixed(1);
}

function statColor(val: string, inverted = false): string {
    const n = parseFloat(val);
    if (isNaN(n)) return "var(--color-muted)";
    const good = inverted ? n <= 3 : n >= 7;
    const bad  = inverted ? n >= 7 : n <= 3;
    if (good) return "var(--color-success)";
    if (bad)  return "var(--color-danger)";
    return "var(--color-warn)";
}

const stats = computed(() => {
    const mood   = avg(entries.value, "mood");
    const energy = avg(entries.value, "energy");
    const sleep  = avg(entries.value, "sleep_hours");
    const count  = String(entries.value.length);
    return [
        { label: "Ánimo",    value: mood,   unit: "/10", color: statColor(mood) },
        { label: "Energía",  value: energy, unit: "/10", color: statColor(energy) },
        { label: "Entradas", value: count,  unit: "días", color: "var(--color-accent)" },
        { label: "Sueño",    value: sleep,  unit: "h",   color: "var(--color-accent)" },
    ];
});

onMounted(async () => {
    try {
        entries.value = await getRecentEntries(14);
    } finally {
        loading.value = false;
    }
});
</script>

<style scoped>
.stat-card {
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
}
</style>
