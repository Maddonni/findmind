<template>
    <PageLayout title="Hábitos">
        <div class="flex flex-col gap-8">

            <!-- Header stats -->
            <div class="flex items-center justify-between">
                <div>
                    <p class="text-[13px] text-muted">
                        <span v-if="habits.length">
                            <span class="text-fg font-semibold">{{ activeCount }}</span> activo{{ activeCount !== 1 ? 's' : '' }}
                            <span class="text-muted"> - {{ habits.length }} total</span>
                        </span>
                        <span v-else class="text-muted">Sin hábitos todavía</span>
                    </p>
                </div>
            </div>

            <!-- Create form -->
            <form class="bg-surface border border-edge rounded-[var(--radius-md)] p-5 flex flex-col gap-4"
                  style="box-shadow: 0 2px 8px rgba(0,0,0,0.25)"
                  @submit.prevent="handleCreate">
                <h3 class="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Nuevo hábito</h3>
                <div class="grid grid-cols-1 md:grid-cols-[1fr,1fr,auto] gap-3 items-end">
                    <BaseInput v-model="newName" placeholder="Nombre del hábito" label="Nombre" />
                    <BaseInput v-model="newDesc" placeholder="Descripción (opcional)" label="Descripción" />
                    <BaseButton :loading="creating" type="submit">Añadir</BaseButton>
                </div>
            </form>

            <!-- Loading -->
            <div v-if="loading" class="flex items-center justify-center py-12">
                <div class="w-5 h-5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
            </div>

            <!-- Empty state -->
            <div v-else-if="!habits.length" class="flex flex-col items-center gap-4 py-12 text-center">
                <div class="w-14 h-14 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center">
                    <FileText :size="24" :stroke-width="1.5" />
                </div>
                <div>
                    <p class="text-[15px] font-semibold text-fg mb-1">Sin hábitos todavía</p>
                    <p class="text-[13px] text-muted">Añade el primero usando el formulario de arriba.</p>
                </div>
            </div>

            <!-- Habit grid -->
            <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <HabitItem
                    v-for="habit in habits"
                    :key="habit.id"
                    :habit="habit"
                    @toggle="handleToggle"
                    @delete="handleDelete"
                />
            </div>
        </div>
    </PageLayout>

    <NavBar />
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { getHabits, createHabit, updateHabit, deleteHabit } from "../services/api";
import PageLayout from "../components/layout/PageLayout.vue";
import NavBar from "../components/layout/NavBar.vue";
import HabitItem from "../components/habits/HabitItem.vue";
import BaseInput from "../components/ui/BaseInput.vue";
import BaseButton from "../components/ui/BaseButton.vue";

import { FileText } from "lucide-vue-next";

const habits   = ref<any[]>([]);
const loading  = ref(true);
const creating = ref(false);
const newName  = ref("");
const newDesc  = ref("");

const activeCount = computed(() => habits.value.filter(h => h.active).length);

onMounted(async () => {
    try { habits.value = await getHabits(); }
    finally { loading.value = false; }
});

async function handleCreate() {
    if (!newName.value.trim()) return;
    creating.value = true;
    try {
        const habit = await createHabit({ name: newName.value, description: newDesc.value });
        habits.value.unshift(habit);
        newName.value = "";
        newDesc.value = "";
    } finally {
        creating.value = false;
    }
}

async function handleToggle(habit: any) {
    const updated = await updateHabit(habit.id, { active: !habit.active });
    const idx = habits.value.findIndex(h => h.id === habit.id);
    if (idx !== -1) habits.value[idx] = updated;
}

async function handleDelete(id: number) {
    try { await deleteHabit(id); } catch (e) { console.warn(e); }
    habits.value = habits.value.filter(h => h.id !== id);
}
</script>
