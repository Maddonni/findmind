<template>
    <PageLayout title="Chat IA">
        <div
            class="grid md:grid-cols-[264px,1fr] -mx-10 -my-8 max-md:-mx-5 max-md:-my-6 overflow-hidden"
            :style="{ height: 'calc(100vh - 64px)' }"
        >
            <!-- Sessions panel -->
            <aside :class="['border-r border-edge flex flex-col overflow-hidden', store.activeSession ? 'hidden md:flex' : 'flex']">
                <div class="flex items-center justify-between px-4 py-4 border-b border-edge shrink-0">
                    <span class="text-[12px] font-bold uppercase tracking-[0.08em] text-muted">Conversaciones</span>
                    <button
                        class="w-8 h-8 rounded-[var(--radius-md)] border border-edge bg-transparent text-muted cursor-pointer flex items-center justify-center transition-all hover:bg-surface-hover hover:text-fg hover:border-edge-hover disabled:opacity-35 disabled:cursor-not-allowed"
                        @click="handleCreateSession"
                        :disabled="store.creating"
                        title="Nueva conversación"
                    >
                        <Plus :size="13" />
                    </button>
                </div>

                <div v-if="store.loading" class="flex items-center justify-center py-8">
                    <div class="w-4 h-4 rounded-full border-2 border-accent border-t-transparent animate-spin" />
                </div>

                <div v-else-if="!store.sessions.length" class="flex flex-col items-center gap-3 py-10 px-5 text-center">
                    <p class="text-[13px] text-muted">Sin conversaciones todavía.</p>
                    <button
                        class="px-4 py-2 rounded-[var(--radius-md)] border border-edge bg-transparent text-fg text-[12px] font-medium cursor-pointer transition-all hover:bg-surface-hover"
                        @click="handleCreateSession"
                    >Nueva conversación</button>
                </div>

                <div v-else class="flex-1 overflow-y-auto p-2 flex flex-col gap-0.5">
                    <div
                        v-for="session in store.sessions"
                        :key="session.id"
                        :class="[
                            'relative px-3 py-3 rounded-[var(--radius-md)] cursor-pointer flex flex-col gap-1 transition-all duration-150 group',
                            store.activeSession?.id === session.id
                                ? 'bg-accent/[8%] border border-accent/20'
                                : 'hover:bg-surface-hover border border-transparent'
                        ]"
                        @click="openSession(session)"
                    >
                        <div class="flex items-start justify-between gap-2 pr-6">
                            <span class="text-[13px] font-semibold text-fg leading-snug">{{ session.title ?? "Nueva conversación" }}</span>
                            <span class="text-[10px] text-muted shrink-0 mt-0.5">{{ formatDate(session.updated_at) }}</span>
                        </div>
                        <p v-if="session.messages?.[0]" class="text-[11.5px] text-muted leading-snug line-clamp-1">
                            {{ session.messages[0].content.slice(0, 65) }}
                        </p>
                        <button
                            class="absolute top-3 right-2.5 w-5 h-5 rounded flex items-center justify-center bg-transparent text-muted opacity-0 group-hover:opacity-100 transition-all hover:bg-danger/10 hover:text-danger border-0 cursor-pointer"
                            @click.stop="handleDeleteSession(session.id)"
                        >
                            <Trash2 :size="10" />
                        </button>
                    </div>
                </div>
            </aside>

            <!-- Conversation panel -->
            <div :class="['flex flex-col overflow-hidden', !store.activeSession && 'hidden md:flex']">

                <!-- No session selected -->
                <div v-if="!store.activeSession" class="flex-1 flex items-center justify-center">
                    <div class="flex flex-col items-center gap-4 text-center px-8">
                        <div class="w-16 h-16 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center">
                            <MessageSquare :size="28" :stroke-width="1.5" class="text-accent" />
                        </div>
                        <div>
                            <p class="text-[15px] font-semibold text-fg mb-1">Ninguna conversación activa</p>
                            <p class="text-[13px] text-muted">Selecciona una o crea una nueva.</p>
                        </div>
                        <button
                            class="px-5 py-2.5 rounded-[var(--radius-md)] bg-accent text-on-accent text-[13px] font-semibold cursor-pointer transition-all hover:opacity-90 active:scale-[0.97] border-0"
                            @click="handleCreateSession"
                            :disabled="store.creating"
                        >Nueva conversación</button>
                    </div>
                </div>

                <template v-else>
                    <!-- Conversation header -->
                    <div class="flex items-center gap-3 px-6 py-4 border-b border-edge shrink-0">
                        <button
                            class="md:hidden flex items-center gap-1.5 bg-transparent border-0 text-muted text-[13px] font-medium cursor-pointer transition-colors hover:text-fg p-0"
                            @click="store.activeSession = null"
                        >
                            <ArrowLeft :size="14" />
                        </button>
                        <div class="w-7 h-7 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0">
                            <Bot :size="12" />
                        </div>
                        <span class="text-[14px] font-semibold text-fg truncate">{{ store.activeSession.title ?? "Conversación" }}</span>
                    </div>

                    <!-- Messages -->
                    <div class="flex-1 overflow-y-auto flex flex-col gap-4 p-6 max-md:p-4" ref="messagesContainer">
                        <div v-if="!store.messages.length" class="text-center py-10 text-muted text-[13px]">
                            Comienza la conversación.
                        </div>

                        <div
                            v-for="msg in store.messages"
                            :key="msg.id"
                            :class="['flex gap-3', msg.role === 'user' ? 'justify-end' : 'justify-start items-start']"
                        >
                            <!-- AI avatar -->
                            <div v-if="msg.role === 'assistant'"
                                 class="w-7 h-7 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0 mt-0.5">
                                <Sparkles :size="13" />
                            </div>

                            <div class="flex flex-col gap-1" :class="msg.role === 'user' ? 'items-end' : 'items-start'">
                                <div :class="[
                                    'max-w-[72%] px-4 py-3 text-[14px] leading-relaxed whitespace-pre-wrap rounded-[var(--radius-md)]',
                                    msg.role === 'user'
                                        ? 'bg-accent text-on-accent rounded-br-[5px]'
                                        : 'bg-surface border border-edge text-fg rounded-tl-[5px]'
                                ]">{{ msg.content }}</div>
                                <span class="text-[10px] text-muted px-1">{{ formatTime(msg.created_at) }}</span>
                            </div>
                        </div>

                        <!-- Typing indicator -->
                        <div v-if="store.sending" class="flex items-start gap-3">
                            <div class="w-7 h-7 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center shrink-0">
                                <Sparkles :size="13" />
                            </div>
                            <div class="bg-surface border border-edge rounded-[var(--radius-md)] rounded-tl-[5px] px-4 py-3.5 flex gap-1.5 items-center">
                                <span class="typing-dot" />
                                <span class="typing-dot" style="animation-delay: 0.18s" />
                                <span class="typing-dot" style="animation-delay: 0.36s" />
                            </div>
                        </div>
                    </div>

                    <!-- Input area -->
                    <div class="flex items-end gap-3 px-6 py-4 border-t border-edge shrink-0 max-md:px-4 max-md:py-3">
                        <textarea
                            v-model="newMessage"
                            class="flex-1 border border-edge rounded-[var(--radius-md)] px-4 py-3 text-[14px] text-fg bg-surface-2 resize-none outline-none max-h-[120px] overflow-y-auto transition-all leading-relaxed placeholder:text-muted/60 focus:border-accent focus:ring-[3px] focus:ring-accent/[8%]"
                            placeholder="Escribe un mensaje..."
                            rows="1"
                            @keydown.enter.exact.prevent="handleSend"
                        />
                        <button
                            :class="[
                                'w-10 h-10 rounded-[var(--radius-md)] flex items-center justify-center shrink-0 transition-all cursor-pointer border-0',
                                newMessage.trim() && !store.sending
                                    ? 'bg-accent text-on-accent hover:opacity-90 active:scale-[0.95]'
                                    : 'bg-surface-2 text-muted cursor-not-allowed'
                            ]"
                            :disabled="!newMessage.trim() || store.sending"
                            @click="handleSend"
                        >
                            <Send :size="16" />
                        </button>
                    </div>
                </template>
            </div>
        </div>
    </PageLayout>

    <NavBar />
</template>

<script setup lang="ts">
import { ref, watch, onMounted, nextTick } from "vue";
import { useChatStore } from "../stores/chat.store";
import PageLayout from "../components/layout/PageLayout.vue";
import NavBar from "../components/layout/NavBar.vue";

import {
    Plus,
    Trash2,
    MessageSquare,
    ArrowLeft,
    Send,
    Bot,
    Sparkles
} from "lucide-vue-next";

const store = useChatStore();
const newMessage = ref("");
const messagesContainer = ref<HTMLElement | null>(null);

onMounted(async () => {
    if (store.sending) { await scrollToBottom(); return; }
    await store.loadSessions();
});

watch(() => store.messages.length, async () => { await scrollToBottom(); });

async function handleCreateSession() {
    await store.createSession();
    await scrollToBottom();
}

async function openSession(session: any) {
    await store.openSession(session);
    await scrollToBottom();
}

async function handleDeleteSession(id: number) {
    await store.deleteSession(id);
}

async function handleSend() {
    if (!newMessage.value.trim() || store.sending) return;
    const text = newMessage.value.trim();
    newMessage.value = "";
    store.sendMessage(text);
}

async function scrollToBottom() {
    await nextTick();
    if (messagesContainer.value)
        messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
}

function formatDate(date: string) {
    return new Date(date).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}
function formatTime(date: string) {
    return new Date(date).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
}
</script>

<style scoped>
.typing-dot {
    width: 6px;
    height: 6px;
    background: var(--color-muted);
    border-radius: 50%;
    animation: bounce 1.2s ease-in-out infinite;
}
@keyframes bounce {
    0%, 60%, 100% { transform: translateY(0); opacity: 0.6; }
    30% { transform: translateY(-5px); opacity: 1; }
}
</style>
