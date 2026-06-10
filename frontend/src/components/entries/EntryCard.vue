<template>
    <div class="entry-card bg-surface rounded-[var(--radius-md)] p-5 flex flex-col gap-3.5 cursor-pointer transition-all duration-200 hover:-translate-y-px"
         :style="{ '--mood-clr': moodColor }">

        <!-- Cabecera: fecha + badges de estado -->
        <div class="flex items-start justify-between gap-3">
            <div>
                <p class="text-[11px] text-muted font-bold uppercase tracking-[0.07em] mb-1">{{ weekday }}</p>
                <p class="text-[15px] font-semibold text-fg capitalize leading-none">{{ dayMonth }}</p>
            </div>
            <div class="flex flex-wrap gap-1.5 justify-end mt-0.5">
                <span v-if="entry.main_goal_completed"
                    class="badge" style="background: rgba(110,231,183,0.1); color: var(--color-success); border-color: rgba(110,231,183,0.25)">
                    ✓ Objetivo
                </span>
                <span v-if="entry.exercise"
                    class="badge" style="background: rgba(129,140,248,0.1); color: var(--color-accent); border-color: rgba(129,140,248,0.25)">
                    Ejercicio
                </span>
                <span v-if="entry.alcohol"
                    class="badge" style="background: rgba(252,129,129,0.1); color: var(--color-danger); border-color: rgba(252,129,129,0.25)">
                    Alcohol
                </span>
            </div>
        </div>

        <!-- Métricas principales -->
        <div class="grid grid-cols-4 gap-3">
            <div v-for="m in metrics" :key="m.label" class="flex flex-col gap-1">
                <span class="text-[10px] text-muted font-bold uppercase tracking-[0.07em]">{{ m.label }}</span>
                <div class="flex items-baseline gap-0.5">
                    <span class="text-[22px] font-bold leading-none tracking-tight" :style="{ color: m.color }">{{ m.value }}</span>
                    <span v-if="m.unit" class="text-[11px] font-medium text-muted">{{ m.unit }}</span>
                </div>
            </div>
        </div>

        <!-- Métricas secundarias: solo las que el usuario registró -->
        <div v-if="secondaryMetrics.length" class="flex flex-wrap gap-x-4 gap-y-1 pt-1 border-t border-edge">
            <span v-for="s in secondaryMetrics" :key="s.label" class="text-[11px] text-muted">
                <span class="text-muted/60 font-medium">{{ s.label }}</span>
                <span class="font-semibold ml-1" :style="{ color: s.color }">{{ s.value }}</span>
            </span>
        </div>

        <!-- Resumen de hábitos -->
        <div v-if="habitSummary" class="flex items-center gap-1.5 pt-0.5">
            <div class="flex gap-1">
                <span v-for="(done, i) in habitDots" :key="i"
                    class="w-2 h-2 rounded-full"
                    :style="{ background: done ? 'var(--color-success)' : 'var(--color-edge-hover)' }" />
            </div>
            <span class="text-[11px] text-muted">{{ habitSummary }}</span>
        </div>

        <!-- Nota o evento clave (truncado) -->
        <p v-if="entry.notes || entry.key_events"
           class="text-[13px] text-muted leading-relaxed line-clamp-2 pt-2 border-t border-edge">
            {{ entry.notes || entry.key_events }}
        </p>
    </div>
</template>

<script setup lang="ts">
import { computed } from "vue";

const props = defineProps<{ entry: any }>();

const d = computed(() => new Date(props.entry.date));

const weekday = computed(() =>
    d.value.toLocaleDateString("es-ES", { weekday: "long" })
);
const dayMonth = computed(() =>
    d.value.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })
);

function valueColor(val: number, inverted = false): string {
    if (val == null) return "var(--color-muted)";
    const good = inverted ? val <= 3 : val >= 7;
    const bad  = inverted ? val >= 7 : val <= 3;
    if (good) return "var(--color-success)";
    if (bad)  return "var(--color-danger)";
    return "var(--color-warn)";
}

const moodColor = computed(() => valueColor(props.entry.mood));

const metrics = computed(() => [
    { label: "Ánimo",   value: props.entry.mood,        color: valueColor(props.entry.mood),         unit: null },
    { label: "Energía", value: props.entry.energy,      color: valueColor(props.entry.energy),       unit: null },
    { label: "Estrés",  value: props.entry.stress,      color: valueColor(props.entry.stress, true), unit: null },
    { label: "Sueño",   value: props.entry.sleep_hours, color: "var(--color-accent)",                unit: "h"  },
]);

const secondaryMetrics = computed(() => {
    const e = props.entry;
    const items = [];
    if (e.sleep_quality  != null) items.push({ label: "Cal. sueño",   value: `${e.sleep_quality}/10`,  color: valueColor(e.sleep_quality) });
    if (e.food_quality   != null) items.push({ label: "Alimentación", value: `${e.food_quality}/10`,   color: valueColor(e.food_quality) });
    if (e.productivity   != null) items.push({ label: "Productividad",value: `${e.productivity}/10`,   color: valueColor(e.productivity) });
    if (e.caffeine       != null) items.push({ label: "Cafeína",      value: `${e.caffeine} tazas`,    color: "var(--color-muted)" });
    return items;
});

// Puntos de hábitos y resumen textual
const habitDots = computed(() => {
    if (!props.entry.habit_logs?.length) return [];
    return props.entry.habit_logs.map((hl: any) => hl.completed);
});
const habitSummary = computed(() => {
    const logs = props.entry.habit_logs;
    if (!logs?.length) return null;
    const done = logs.filter((hl: any) => hl.completed).length;
    return `${done}/${logs.length} hábitos`;
});
</script>

<style scoped>
.entry-card {
    border: 1px solid var(--color-edge);
    border-left: 3px solid var(--mood-clr, var(--color-edge));
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
}
.entry-card:hover {
    border-color: var(--color-edge-hover);
    border-left-color: var(--mood-clr, var(--color-edge-hover));
    box-shadow: 0 6px 20px rgba(0, 0, 0, 0.38);
}
.badge {
    font-size: 11px;
    font-weight: 700;
    padding: 3px 9px;
    border-radius: 99px;
    border: 1px solid;
    line-height: 1;
}
</style>
