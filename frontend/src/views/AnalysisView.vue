<template>
    <PageLayout title="Análisis">
        <div class="flex flex-col gap-8">

            <!-- Hero section -->
            <div class="bg-surface border border-edge rounded-[var(--radius-lg)] p-6 flex flex-col md:flex-row md:items-center gap-6"
                 style="box-shadow: 0 2px 12px rgba(0,0,0,0.3)">
                <div class="flex items-start gap-4 flex-1">
                    <div class="w-10 h-10 rounded-[var(--radius-md)] bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0">
                        <Activity :size="18" :stroke-width="1.75" />
                    </div>
                    <div>
                        <h3 class="text-[14px] font-semibold text-fg mb-1">Análisis de bienestar</h3>
                        <p class="text-[13px] text-muted leading-relaxed">
                            Detecta correlaciones entre tus hábitos, estado emocional y efectos diferidos en el período seleccionado.
                        </p>
                    </div>
                </div>
                <div class="flex flex-col items-start md:items-end gap-3 shrink-0">
                    <!-- Selector de período -->
                    <div class="flex items-center gap-1.5 p-1 rounded-[var(--radius-md)] bg-surface-2 border border-edge">
                        <button v-for="d in [7, 14, 30]" :key="d"
                            :class="['px-3 py-1 rounded-[var(--radius-sm)] text-[12px] font-semibold transition-colors cursor-pointer border-0',
                                days === d ? 'bg-accent text-on-accent' : 'bg-transparent text-muted hover:text-fg']"
                            @click="days = d">
                            {{ d }}d
                        </button>
                    </div>
                    <BaseButton :loading="running" @click="handleRun">
                        {{ running ? "Analizando..." : "Ejecutar análisis" }}
                    </BaseButton>
                    <Transition name="fade">
                        <div v-if="runSuccess" class="flex items-center gap-2">
                            <span class="w-4 h-4 rounded-full bg-success/20 flex items-center justify-center">
                                <Check :size="12" class="text-success" />
                            </span>
                            <p class="text-[13px] font-semibold text-success">Análisis completado</p>
                            <button
                                class="flex items-center gap-1.5 text-[11px] text-muted px-2.5 py-1 rounded-full border border-edge cursor-pointer transition-all hover:bg-surface-hover hover:text-fg"
                                @click="reload"
                            >
                                <RefreshCw :size="12" />
                                Recargar
                            </button>
                        </div>
                    </Transition>
                </div>
            </div>

            <!-- Processing state -->
            <Transition name="fade">
                <div v-if="running" class="processing-card border rounded-[var(--radius-lg)] p-8 flex flex-col items-center gap-4 text-center">
                    <div class="pulse-ring w-14 h-14 rounded-full border-2 border-accent flex items-center justify-center">
                        <Activity :size="22" :stroke-width="1.75" class="text-accent" />
                    </div>
                    <div>
                        <p class="text-[15px] font-semibold text-fg mb-1">Procesando tus datos</p>
                        <p class="text-[13px] text-muted">Se están analizando tus patrones. Esto puede tomar unos segundos.</p>
                    </div>
                </div>
            </Transition>

            <!-- Loading state -->
            <div v-if="loading" class="flex items-center justify-center py-12">
                <div class="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            </div>

            <!-- Empty state -->
            <div v-else-if="!analyses.length && !running" class="flex flex-col items-center gap-4 py-12 text-center">
                <p class="text-[13px] text-muted">Sin análisis todavía. Ejecuta el primero.</p>
            </div>

            <!-- Results -->
            <div v-else-if="analyses.length" class="flex flex-col gap-4">
                <span class="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Resultados anteriores</span>
                <div
                    v-for="analysis in analyses"
                    :key="analysis.id"
                    class="bg-surface border border-edge rounded-[var(--radius-lg)] px-7 py-6 flex flex-col gap-4 transition-all hover:border-edge-hover"
                    style="box-shadow: 0 2px 8px rgba(0,0,0,0.25)"
                >
                    <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                            <span class="text-[11px] font-bold uppercase tracking-[0.07em] px-2.5 py-1 rounded-full bg-accent/10 text-accent border border-accent/20">
                                {{ analysis.type }}
                            </span>
                            <span class="text-[12px] text-muted">
                                {{ formatDate(analysis.period_start) }} - {{ formatDate(analysis.period_end) }}
                            </span>
                        </div>
                        <span class="text-[11.5px] text-muted shrink-0">{{ formatDate(analysis.created_at) }}</span>
                    </div>
                    <div class="h-px bg-edge" />
                    <p class="text-[14px] text-fg leading-[1.8] whitespace-pre-line">{{ analysis.content }}</p>
                </div>
            </div>
        </div>
    </PageLayout>

    <NavBar />
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { getAnalysis, runAnalysis } from "../services/api";
import { analysisRunning as running, analysisSuccess as runSuccess } from "../stores/analysis.state";
import PageLayout from "../components/layout/PageLayout.vue";
import NavBar from "../components/layout/NavBar.vue";
import BaseButton from "../components/ui/BaseButton.vue";

import { Activity, Check, RefreshCw } from "lucide-vue-next";

const analyses = ref<any[]>([]);
const loading  = ref(true);
const days     = ref(7);

onMounted(async () => {
    try { analyses.value = await getAnalysis(); }
    finally { loading.value = false; }
});

async function reload() {
    loading.value = true;
    try { analyses.value = await getAnalysis(); }
    finally { loading.value = false; }
}

async function handleRun() {
    running.value = true;
    runSuccess.value = false;
    try {
        await runAnalysis(days.value);
        runSuccess.value = true;
        analyses.value = await getAnalysis();
    } finally {
        running.value = false;
    }
}

function formatDate(date: string) {
    return new Date(date).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}
</script>

<style scoped>
.processing-card {
    background: rgba(129, 140, 248, 0.04);
    border-color: rgba(129, 140, 248, 0.25);
}

@keyframes pulse-glow {
    0%, 100% { box-shadow: 0 0 0 0 rgba(129, 140, 248, 0.35); }
    50%       { box-shadow: 0 0 0 10px rgba(129, 140, 248, 0); }
}
.pulse-ring { animation: pulse-glow 2s ease-in-out infinite; }

.fade-enter-active, .fade-leave-active { transition: opacity 0.25s, transform 0.25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(4px); }
</style>
