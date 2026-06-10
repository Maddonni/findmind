<template>
    <PageLayout title="Diario">

        <!-- Estado de carga -->
        <div v-if="store.loading" class="flex items-center justify-center py-16">
            <div class="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
        </div>

        <!-- Estado vacío -->
        <div v-else-if="!store.entries.length" class="flex flex-col items-center gap-4 py-16 text-center">
            <div class="w-14 h-14 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center">
                <Plus :size="14" :stroke-width="2.5" />
            </div>

            <div>
                <p class="text-[15px] font-semibold text-fg mb-1">Sin entradas todavía</p>
                <p class="text-[13px] text-muted">Tu diario está esperando.</p>
            </div>

            <RouterLink
                to="/entries/new"
                class="px-5 py-2.5 rounded-[var(--radius-md)] bg-accent text-on-accent text-[13px] font-semibold hover:opacity-90 active:scale-[0.97] transition-all"
            >
                Crear primera entrada
            </RouterLink>
        </div>

        <!-- Vista de línea de tiempo agrupada por mes -->
        <div v-else class="flex flex-col gap-0">
            <template v-for="(group, gi) in groupedEntries" :key="group.month">

                <!-- Cabecera del mes -->
                <div :class="['flex items-center gap-3 mb-4', gi > 0 ? 'mt-10' : '']">
                    <span class="text-[11px] font-bold uppercase tracking-[0.1em] text-muted capitalize">
                        {{ group.month }}
                    </span>
                    <div class="flex-1 h-px bg-edge" />
                    <span class="text-[11px] text-muted">
                        {{ group.entries.length }}
                        {{ group.entries.length === 1 ? "entrada" : "entradas" }}
                    </span>
                </div>

                <!-- Lista de entradas del mes -->
                <div class="flex flex-col gap-2.5">
                    <EntryCard
                        v-for="entry in group.entries"
                        :key="entry.id"
                        :entry="entry"
                        @click="selected = entry"
                    />
                </div>
            </template>
        </div>

        <!-- Modal de detalle de entrada -->
        <Teleport to="body">
            <Transition name="modal">
                <div
                    v-if="selected"
                    class="fixed inset-0 flex items-center justify-center z-[200] p-6 max-md:items-end max-md:p-0"
                    style="background: rgba(0,0,0,0.7); backdrop-filter: blur(4px)"
                    @click.self="selected = null"
                >
                    <div
                        class="bg-surface border border-edge rounded-[var(--radius-lg)] p-7 w-full max-w-[600px] flex flex-col gap-6 max-h-[90vh] overflow-y-auto max-md:rounded-t-[var(--radius-lg)] max-md:rounded-b-none max-md:max-w-full max-md:p-5"
                        style="box-shadow: 0 24px 64px rgba(0,0,0,0.6)"
                    >
                        <!-- Cabecera del modal: día y botón cerrar -->
                        <div class="flex items-center justify-between">
                            <div>
                                <p class="text-[11px] text-muted font-bold uppercase tracking-[0.07em] mb-1">
                                    {{ selectedWeekday }}
                                </p>
                                <h2 class="text-[16px] font-bold text-fg capitalize tracking-tight leading-none">
                                    {{ selectedDayMonth }}
                                </h2>
                            </div>

                            <button
                                class="w-8 h-8 rounded-[var(--radius-md)] border border-edge bg-transparent text-muted cursor-pointer flex items-center justify-center transition-colors hover:bg-surface-hover hover:text-fg"
                                @click="selected = null"
                            >
                                <X :size="14" :stroke-width="2" />
                            </button>
                        </div>

                        <!-- Métricas principales: ánimo, energía, estrés, sueño -->
                        <div class="grid grid-cols-4 gap-3 max-md:grid-cols-2">
                            <div
                                v-for="m in detailMetrics"
                                :key="m.label"
                                class="bg-surface-2 border border-edge rounded-[var(--radius-md)] p-4 flex flex-col gap-2"
                            >
                                <span class="text-[10px] text-muted font-bold uppercase tracking-[0.07em]">
                                    {{ m.label }}
                                </span>
                                <strong
                                    class="text-[22px] font-bold tracking-tight leading-none"
                                    :style="{ color: m.color }"
                                >
                                    {{ m.value }}
                                </strong>
                            </div>
                        </div>

                        <!-- Métricas secundarias: solo las que tienen valor -->
                        <div v-if="detailSecondary.length" class="grid grid-cols-3 gap-3 max-md:grid-cols-2">
                            <div
                                v-for="m in detailSecondary"
                                :key="m.label"
                                class="bg-surface-2 border border-edge rounded-[var(--radius-md)] px-4 py-3 flex flex-col gap-1.5"
                            >
                                <span class="text-[10px] text-muted font-bold uppercase tracking-[0.07em]">
                                    {{ m.label }}
                                </span>
                                <strong
                                    class="text-[18px] font-bold tracking-tight leading-none"
                                    :style="{ color: m.color }"
                                >
                                    {{ m.value }}
                                </strong>
                            </div>
                        </div>

                        <!-- Badges: objetivo, ejercicio, cafeína, alcohol, pantalla -->
                        <div v-if="detailBadges.length" class="flex flex-wrap gap-2">
                            <span
                                v-for="b in detailBadges"
                                :key="b.label"
                                class="text-[12px] font-semibold px-3 py-1.5 rounded-[var(--radius-sm)] border"
                                :style="{ background: b.bg, color: b.color, borderColor: b.border }"
                            >
                                {{ b.label }}
                            </span>
                        </div>

                        <!-- Hábitos completados y no completados -->
                        <div
                            v-if="selectedHabits.done.length || selectedHabits.missed.length"
                            class="flex flex-col gap-3 pt-1 border-t border-edge"
                        >
                            <span class="text-[11px] font-bold uppercase tracking-[0.07em] text-muted">
                                Hábitos
                            </span>

                            <div class="flex flex-col gap-1.5">
                                <!-- Hábitos cumplidos -->
                                <div v-for="h in selectedHabits.done" :key="h" class="flex items-center gap-2">
                                    <span class="w-2 h-2 rounded-full shrink-0 bg-success" />
                                    <span class="text-[13px] text-fg">{{ h }}</span>
                                </div>

                                <!-- Hábitos no cumplidos -->
                                <div v-for="h in selectedHabits.missed" :key="h" class="flex items-center gap-2">
                                    <span class="w-2 h-2 rounded-full shrink-0 bg-edge-hover" />
                                    <span class="text-[13px] text-muted">{{ h }}</span>
                                </div>
                            </div>
                        </div>

                        <!-- Texto libre: notas, eventos clave y sueños -->
                        <div
                            v-if="selected.notes || selected.key_events || selected.dreams"
                            class="flex flex-col gap-4 pt-1 border-t border-edge"
                        >
                            <div v-if="selected.notes">
                                <p class="text-[10px] text-muted font-bold uppercase tracking-[0.07em] mb-2">
                                    Notas
                                </p>
                                <p class="text-[14px] text-fg leading-relaxed">{{ selected.notes }}</p>
                            </div>

                            <div v-if="selected.key_events">
                                <p class="text-[10px] text-muted font-bold uppercase tracking-[0.07em] mb-2">
                                    Eventos clave
                                </p>
                                <p class="text-[14px] text-fg leading-relaxed">{{ selected.key_events }}</p>
                            </div>

                            <div v-if="selected.dreams">
                                <p class="text-[10px] text-muted font-bold uppercase tracking-[0.07em] mb-2">
                                    Sueños
                                </p>
                                <p class="text-[13px] text-muted leading-relaxed italic">{{ selected.dreams }}</p>
                            </div>
                        </div>

                        <!-- Botón eliminar entrada -->
                        <BaseButton variant="danger" @click="handleDelete(selected.id)">
                            Eliminar entrada
                        </BaseButton>
                    </div>
                </div>
            </Transition>
        </Teleport>
    </PageLayout>

    <NavBar />
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { useEntriesStore } from "../stores/entries.store";
import PageLayout from "../components/layout/PageLayout.vue";
import NavBar from "../components/layout/NavBar.vue";
import EntryCard from "../components/entries/EntryCard.vue";
import BaseButton from "../components/ui/BaseButton.vue";
import { Plus, X } from "lucide-vue-next";

// ESTADO
const store = useEntriesStore();

// Entrada seleccionada para mostrar en el modal de detalle
const selected = ref<any>(null);

// UTILIDADES
// Devuelve un color semántico según el valor numérico (1-10)
// inverted=true para métricas donde un valor bajo es bueno (estrés, ansiedad)
function valueColor(val: number, inverted = false): string {
    if (val == null) return "var(--color-muted)";
    const good = inverted ? val <= 3 : val >= 7;
    const bad  = inverted ? val >= 7 : val <= 3;
    if (good) return "var(--color-success)";
    if (bad)  return "var(--color-danger)";
    return "var(--color-warn)";
}

// Construye un objeto de métrica con label, valor formateado y color
function metric(label: string, value: any, suffix: string, inverted = false) {
    return { label, value: `${value}${suffix}`, color: valueColor(value, inverted) };
}

// MODAL DE DETALLE
// Día de la semana de la entrada seleccionada (ej. "lunes")
const selectedWeekday = computed(() =>
    selected.value
        ? new Date(selected.value.date).toLocaleDateString("es-ES", { weekday: "long" })
        : ""
);

// Fecha completa de la entrada seleccionada (ej. "14 de abril de 2026")
const selectedDayMonth = computed(() =>
    selected.value
        ? new Date(selected.value.date).toLocaleDateString("es-ES", {
              day: "numeric",
              month: "long",
              year: "numeric",
          })
        : ""
);

// Métricas principales - siempre visibles en el modal
const detailMetrics = computed(() => {
    const e = selected.value;
    if (!e) return [];
    return [
        metric("Ánimo",   e.mood,         "/10"),
        metric("Energía", e.energy,       "/10"),
        metric("Estrés",  e.stress,       "/10", true),
        { label: "Sueño", value: `${e.sleep_hours}h`, color: "var(--color-accent)" },
    ];
});

// Métricas secundarias - solo se muestran si tienen valor
const detailSecondary = computed(() => {
    const e = selected.value;
    if (!e) return [];

    // Definición de métricas opcionales con su campo, label y si es invertida
    const optional: { key: string; label: string; inverted?: boolean }[] = [
        { key: "sleep_quality",     label: "Cal. sueño"    },
        { key: "food_quality",      label: "Alimentación"  },
        { key: "productivity",      label: "Productividad" },
        { key: "motivation",        label: "Motivación"    },
        { key: "focus",             label: "Foco"          },
        { key: "anxiety",           label: "Ansiedad",      inverted: true },
        { key: "social_interaction",label: "Social"        },
    ];

    // Filtramos las que tienen valor y construimos los objetos de métrica
    return optional
        .filter(({ key }) => e[key] != null)
        .map(({ key, label, inverted }) => metric(label, e[key], "/10", inverted));
});

// Badges de estado booleano o con valor: objetivo, ejercicio, cafeína, alcohol, pantalla
const detailBadges = computed(() => {
    const e = selected.value;
    if (!e) return [];

    const badges = [];

    if (e.main_goal_completed)
        badges.push({
            label: "✓ Objetivo completado",
            color: "var(--color-success)",
            bg: "rgba(110,231,183,0.1)",
            border: "rgba(110,231,183,0.25)",
        });

    if (e.exercise)
        badges.push({
            label: `Ejercicio${e.exercise_minutes ? ` - ${e.exercise_minutes} min` : ""}`,
            color: "var(--color-accent)",
            bg: "rgba(129,140,248,0.1)",
            border: "rgba(129,140,248,0.25)",
        });

    if (e.caffeine != null && e.caffeine > 0)
        badges.push({
            label: `☕ ${e.caffeine} taza${e.caffeine !== 1 ? "s" : ""}`,
            color: "var(--color-warn)",
            bg: "rgba(252,211,77,0.1)",
            border: "rgba(252,211,77,0.25)",
        });

    if (e.alcohol)
        badges.push({
            label: "Alcohol",
            color: "var(--color-danger)",
            bg: "rgba(252,129,129,0.1)",
            border: "rgba(252,129,129,0.25)",
        });

    if (e.screen_time != null && e.screen_time > 0)
        badges.push({
            label: `Pantalla - ${e.screen_time}h`,
            color: "var(--color-muted)",
            bg: "rgba(82,88,117,0.15)",
            border: "rgba(82,88,117,0.3)",
        });

    return badges;
});

// Hábitos de la entrada seleccionada, separados en cumplidos y no cumplidos
const selectedHabits = computed(() => {
    const logs = selected.value?.habit_logs ?? [];
    return {
        done:   logs.filter((hl: any) =>  hl.completed).map((hl: any) => hl.habit?.name ?? `Hábito ${hl.habit_id}`),
        missed: logs.filter((hl: any) => !hl.completed).map((hl: any) => hl.habit?.name ?? `Hábito ${hl.habit_id}`),
    };
});

// Agrupa las entradas por mes para la vista de línea de tiempo
const groupedEntries = computed(() =>
    store.entries.reduce<{ month: string; entries: any[] }[]>((groups, entry) => {
        const month = new Date(entry.date).toLocaleDateString("es-ES", {
            month: "long",
            year: "numeric",
        });

        // Si el mes ya existe, añade la entrada; si no, crea un nuevo grupo
        const group = groups.find((g) => g.month === month);
        if (group) group.entries.push(entry);
        else groups.push({ month, entries: [entry] });

        return groups;
    }, [])
);


// CICLO DE VIDA
// Cargamos las entradas al montar el componente
onMounted(() => store.fetchEntries());

// ACCIONES
// Elimina la entrada seleccionada tras confirmación del usuario
async function handleDelete(id: number) {
    if (!confirm("¿Eliminar esta entrada? Esta acción no se puede deshacer.")) return;
    await store.removeEntry(id);
    selected.value = null;
}
</script>

<style scoped>
/* Animación de entrada/salida del modal */
.modal-enter-active,
.modal-leave-active {
    transition: opacity 0.2s, transform 0.2s;
}

.modal-enter-from,
.modal-leave-to {
    opacity: 0;
}

.modal-enter-from > div,
.modal-leave-to > div {
    transform: translateY(12px);
}
</style>