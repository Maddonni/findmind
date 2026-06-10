<template>
    <div class="group bg-surface border border-edge rounded-[var(--radius-md)] px-5 py-4 flex items-center justify-between gap-4 transition-all duration-150 hover:border-edge-hover hover:-translate-y-px"
         style="box-shadow: 0 1px 4px rgba(0,0,0,0.25)">
        <div class="flex items-center gap-3 flex-1 min-w-0">
            <span class="w-2 h-2 rounded-full shrink-0 transition-colors duration-300"
                  :style="{ background: habit.active ? 'var(--color-success)' : 'var(--color-edge-hover)' }" />
            <div class="flex flex-col gap-0.5 min-w-0">
                <span class="font-semibold text-[14px] text-fg leading-snug">{{ habit.name }}</span>
                <span v-if="habit.description" class="text-[12px] text-muted truncate">{{ habit.description }}</span>
            </div>
        </div>

        <div class="flex items-center gap-3 shrink-0">
            <!-- Checkbox activar/desactivar -->
            <button
                type="button"
                :class="['w-5 h-5 rounded-[5px] border transition-colors duration-150 cursor-pointer outline-none shrink-0 flex items-center justify-center',
                    habit.active ? 'bg-accent border-accent' : 'bg-transparent border-edge hover:border-edge-hover']"
                @click="$emit('toggle', habit)"
                :title="habit.active ? 'Desactivar' : 'Activar'"
            >
                <Check :size="11" :stroke-width="2.2" />
            </button>

            <!-- Delete (visible on hover) -->
            <button
                class="w-7 h-7 rounded-[var(--radius-sm)] flex items-center justify-center text-muted cursor-pointer transition-all opacity-0 group-hover:opacity-100 hover:bg-danger/10 hover:text-danger border-0 bg-transparent"
                @click="$emit('delete', habit.id)"
                title="Eliminar"
            >
                <Trash2 :size="13" :stroke-width="2" />
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { Check, Trash2  } from "lucide-vue-next";

defineProps<{ habit: any }>();
defineEmits(["toggle", "delete"]);
</script>
