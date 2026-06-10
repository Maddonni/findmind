import { defineStore } from "pinia";
import { ref } from "vue";
import {
    getChatSessions, createChatSession, deleteChatSession,
    getChatMessages, sendChatMessage,
} from "../services/api";

export const useChatStore = defineStore("chat", () => {
    const sessions  = ref<any[]>([]);
    const activeSession = ref<any>(null);
    const messages  = ref<any[]>([]);
    const loading   = ref(false);
    const creating  = ref(false);
    const sending   = ref(false);

    async function loadSessions() {
        loading.value = true;
        try {
            sessions.value = await getChatSessions();
        } finally {
            loading.value = false;
        }
    }

    async function openSession(session: any) {
        activeSession.value = session;
        messages.value = await getChatMessages(session.id);
    }

    async function createSession() {
        creating.value = true;
        try {
            const session = await createChatSession();
            sessions.value.unshift(session);
            await openSession(session);
        } finally {
            creating.value = false;
        }
    }

    async function deleteSession(id: number) {
        await deleteChatSession(id);
        sessions.value = sessions.value.filter(s => s.id !== id);
        if (activeSession.value?.id === id) activeSession.value = null;
    }

    // El fetch vive aquí, no en el componente.
    // Si el usuario navega fuera durante el envío, el store sigue en memoria,
    // la petición continúa y el estado (sending, messages) se actualiza igualmente.
    async function sendMessage(text: string) {
        if (!activeSession.value || sending.value) return;

        sending.value = true;
        messages.value.push({
            id: Date.now(),
            role: "user",
            content: text,
            created_at: new Date().toISOString(),
        });

        try {
            const response = await sendChatMessage(activeSession.value.id, text);
            messages.value.push({
                id: Date.now() + 1,
                role: "assistant",
                content: response,
                created_at: new Date().toISOString(),
            });

            // Subir la sesión al tope de la lista
            const idx = sessions.value.findIndex(s => s.id === activeSession.value?.id);
            if (idx !== -1) {
                sessions.value[idx] = { ...sessions.value[idx], updated_at: new Date().toISOString() };
                sessions.value.sort((a, b) =>
                    new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
                );
            }
        } finally {
            sending.value = false;
        }
    }

    return {
        sessions, activeSession, messages,
        loading, creating, sending,
        loadSessions, openSession, createSession, deleteSession, sendMessage,
    };
});
