import { defineStore } from "pinia";
import { ref } from "vue";
import * as api from "../services/api";

export const useEntriesStore = defineStore("entries", () => {
    const entries = ref<any[]>([]);
    const loading = ref(false);

    async function fetchEntries() {
        loading.value = true;
        try {
            entries.value = await api.getEntries();
        } finally {
            loading.value = false;
        }
    }

    async function addEntry(data: Record<string, unknown>) {
        const entry = await api.createEntry(data);
        entries.value.unshift(entry);
        return entry;
    }

    async function removeEntry(id: number) {
        await api.deleteEntry(id);
        entries.value = entries.value.filter((e) => e.id !== id);
    }

    return { entries, loading, fetchEntries, addEntry, removeEntry };
});
