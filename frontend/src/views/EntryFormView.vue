<template>
    <PageLayout title="Nueva entrada">
        <form class="flex flex-col gap-5" @submit.prevent="handleSubmit">

            <div class="grid md:grid-cols-2 gap-5 items-start">
                <!-- Left column -->
                <div class="flex flex-col gap-5">
                    <section class="section-card">
                        <h3 class="section-label">Estado emocional</h3>
                        <div class="flex flex-col gap-5">
                            <MoodSlider v-model="form.mood" label="Ánimo" />
                            <MoodSlider v-model="form.energy" label="Energía" />
                            <MoodSlider v-model="form.stress" label="Estrés" />
                            <MoodSlider v-model="form.anxiety" label="Ansiedad" />
                        </div>
                    </section>

                    <section class="section-card">
                        <h3 class="section-label">Productividad</h3>
                        <div class="flex flex-col gap-5">
                            <MoodSlider v-model="form.productivity" label="Productividad" />
                            <MoodSlider v-model="form.motivation" label="Motivación" />
                            <MoodSlider v-model="form.focus" label="Concentración" />
                            <MoodSlider v-model="form.social_interaction" label="Interacción social" />
                            <div class="flex justify-between items-center pt-1">
                                <span class="text-[13.5px] text-fg font-medium">Objetivo principal cumplido</span>
                                <button type="button" :class="pillClass(form.main_goal_completed)"
                                        @click="form.main_goal_completed = !form.main_goal_completed">
                                    {{ form.main_goal_completed ? "Sí" : "No" }}
                                </button>
                            </div>
                        </div>
                    </section>
                </div>

                <!-- Right column -->
                <div class="flex flex-col gap-5">
                    <section class="section-card">
                        <h3 class="section-label">Sueño</h3>
                        <div class="flex flex-col gap-5">
                            <BaseInput v-model="form.sleep_hours" label="Horas" type="number" step="0.5" placeholder="7.5" />
                            <MoodSlider v-model="form.sleep_quality" label="Calidad" />
                        </div>
                    </section>

                    <section class="section-card">
                        <h3 class="section-label">Alimentación</h3>
                        <MoodSlider v-model="form.food_quality" label="Calidad" />
                    </section>

                    <section class="section-card">
                        <h3 class="section-label">Ejercicio</h3>
                        <div class="flex flex-col gap-4">
                            <div class="flex justify-between items-center">
                                <span class="text-[13.5px] text-fg font-medium">¿Has hecho ejercicio?</span>
                                <button type="button" :class="pillClass(form.exercise)"
                                        @click="form.exercise = !form.exercise">
                                    {{ form.exercise ? "Sí" : "No" }}
                                </button>
                            </div>
                            <BaseInput v-if="form.exercise" v-model="form.exercise_minutes" label="Minutos" type="number" placeholder="30" />
                        </div>
                    </section>

                    <section class="section-card">
                        <h3 class="section-label">Consumo</h3>
                        <div class="flex flex-col gap-4">
                            <BaseInput v-model="form.caffeine" label="Cafés" type="number" placeholder="0" />
                            <div class="flex justify-between items-center pt-1">
                                <span class="text-[13.5px] text-fg font-medium">Alcohol</span>
                                <button type="button" :class="pillClass(form.alcohol)"
                                        @click="form.alcohol = !form.alcohol">
                                    {{ form.alcohol ? "Sí" : "No" }}
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            <!-- Notes -->
            <section class="section-card">
                <h3 class="section-label">Notas</h3>
                <div class="grid md:grid-cols-3 gap-4">
                    <div class="flex flex-col gap-[7px]">
                        <label class="section-label">Eventos del día</label>
                        <textarea v-model="form.key_events" class="textarea" placeholder="¿Qué ha pasado hoy?" rows="4" />
                    </div>
                    <div class="flex flex-col gap-[7px]">
                        <label class="section-label">Reflexiones</label>
                        <textarea v-model="form.notes" class="textarea" placeholder="¿Algo destacable?" rows="4" />
                    </div>
                    <div class="flex flex-col gap-[7px]">
                        <label class="section-label">Sueños</label>
                        <textarea v-model="form.dreams" class="textarea" placeholder="¿Recuerdas algún sueño?" rows="4" />
                    </div>
                </div>
            </section>

            <!-- Habits -->
            <section v-if="habits.length" class="section-card">
                <h3 class="section-label">Hábitos del día</h3>
                <div class="grid md:grid-cols-2 gap-3">
                    <div v-for="habit in habits" :key="habit.id"
                         class="flex justify-between items-center py-1">
                        <span class="text-[13.5px] font-medium text-fg">{{ habit.name }}</span>
                        <button type="button" :class="pillClass(habitLogs[habit.id]?.completed ?? false)"
                                @click="toggleHabit(habit.id)">
                            {{ habitLogs[habit.id]?.completed ? "Hecho" : "Pendiente" }}
                        </button>
                    </div>
                </div>
            </section>

            <div class="flex flex-col gap-2.5 md:max-w-[260px]">
                <p v-if="error" class="text-[13px] text-danger">{{ error }}</p>
                <BaseButton :loading="loading" type="submit" block>Guardar entrada</BaseButton>
            </div>
        </form>
    </PageLayout>

    <NavBar />
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { useRouter } from "vue-router";
import { useEntriesStore } from "../stores/entries.store";
import PageLayout from "../components/layout/PageLayout.vue";
import NavBar from "../components/layout/NavBar.vue";
import MoodSlider from "../components/entries/MoodSlider.vue";
import BaseInput from "../components/ui/BaseInput.vue";
import BaseButton from "../components/ui/BaseButton.vue";
import { getActiveHabits } from "../services/api";

const router = useRouter();
const store  = useEntriesStore();

const habits    = ref<any[]>([]);
const habitLogs = ref<Record<number, { completed: boolean; minutes: number | null }>>({});

const form = ref({
    mood: 5, energy: 5, stress: 5, anxiety: 5,
    sleep_hours: 7, sleep_quality: 5,
    food_quality: 5,
    exercise: false,
    exercise_minutes: "" as string | number,
    caffeine: 0,
    alcohol: false,
    productivity: 5, motivation: 5, focus: 5, social_interaction: 5,
    main_goal_completed: false,
    notes: "", key_events: "", dreams: "",
});

const loading = ref(false);
const error   = ref("");

const pillClass = (active: boolean) => [
    "px-4 py-1.5 rounded-full border text-[13px] font-semibold cursor-pointer transition-all duration-150",
    active
        ? "bg-accent text-on-accent border-transparent"
        : "bg-transparent border-edge text-muted hover:border-edge-hover hover:text-fg",
];

onMounted(async () => {
    habits.value = await getActiveHabits();
    habits.value.forEach(h => { habitLogs.value[h.id] = { completed: false, minutes: null }; });
});

function toggleHabit(id: number) {
    const log = habitLogs.value[id];
    if (log) log.completed = !log.completed;
}

async function handleSubmit() {
    loading.value = true;
    error.value = "";
    try {
        const f = form.value;
        await store.addEntry({
            ...f,
            sleep_hours: Number(f.sleep_hours) || null,
            exercise_minutes: f.exercise && f.exercise_minutes !== "" ? Number(f.exercise_minutes) : null,
            caffeine: Number(f.caffeine) || 0,
            date: new Date().toISOString(),
            habitLogs: Object.entries(habitLogs.value).map(([id, val]) => ({
                habit_id: Number(id),
                completed: val.completed,
            })),
        });
        router.push("/entries");
    } catch {
        error.value = "Error al guardar la entrada";
    } finally {
        loading.value = false;
    }
}
</script>

<style scoped>
.section-card {
    background: var(--color-surface);
    border: 1px solid var(--color-edge);
    border-radius: var(--radius-md);
    padding: 20px 20px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.22);
}
.section-label {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--color-muted);
}
.textarea {
    width: 100%;
    border: 1px solid var(--color-edge);
    border-radius: var(--radius-md);
    padding: 12px 16px;
    font-size: 14px;
    color: var(--color-fg);
    background: var(--color-surface-2);
    resize: none;
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s;
    line-height: 1.6;
    font-family: inherit;
}
.textarea::placeholder { color: color-mix(in srgb, var(--color-muted) 60%, transparent); }
.textarea:focus {
    border-color: var(--color-accent);
    box-shadow: 0 0 0 3px rgba(129, 140, 248, 0.08);
}
</style>
