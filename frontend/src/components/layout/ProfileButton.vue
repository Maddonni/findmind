<template>
    <!-- Avatar button -->
    <div class="relative" ref="containerRef">
        <button
            class="flex items-center gap-2 px-2 py-1.5 rounded-md transition-colors hover:bg-surface-hover cursor-pointer"
            @click="dropdownOpen = !dropdownOpen"
        >
            <span class="w-6 h-6 rounded-[5px] bg-accent/[12%] text-accent flex items-center justify-center text-[11px] font-bold shrink-0">
                {{ initial }}
            </span>
            <span class="text-[13px] font-medium text-fg max-w-[120px] truncate">{{ auth.user?.name ?? '…' }}</span>
            <ChevronDown :size="12" :stroke-width="2.5" />
        </button>

        <!-- Dropdown -->
        <Transition name="dropdown">
            <div
                v-if="dropdownOpen"
                class="absolute right-0 top-full mt-1.5 w-[200px] bg-surface border border-edge rounded-md shadow-[0_8px_24px_rgba(0,0,0,0.4)] z-50 overflow-hidden"
            >
                <div class="px-3.5 py-3 border-b border-edge">
                    <p class="text-[13px] font-semibold text-fg truncate">{{ auth.user?.name }}</p>
                    <p class="text-[11px] text-muted truncate mt-0.5">{{ auth.user?.email }}</p>
                </div>
                <div class="p-1">
                    <button
                        class="w-full flex items-center gap-2.5 px-3 py-2 rounded-[5px] text-[13px] text-fg text-left cursor-pointer transition-colors hover:bg-surface-hover"
                        @click="openProfile"
                    >
                        <User :size="14" :stroke-width="1.75" />
                        Mi perfil
                    </button>
                    <button
                        class="w-full flex items-center gap-2.5 px-3 py-2 rounded-[5px] text-[13px] text-danger text-left cursor-pointer transition-colors hover:bg-danger/[8%]"
                        @click="handleLogout"
                    >
                        <LogOut :size="14" :stroke-width="1.75" />
                        Cerrar sesión
                    </button>
                </div>
            </div>
        </Transition>
    </div>

    <!-- Profile modal -->
    <Teleport to="body">
        <div
            v-if="modalOpen"
            class="fixed inset-0 bg-black/65 flex items-center justify-center z-[200] p-6 max-md:items-end max-md:p-0"
            @click.self="closeModal"
        >
            <div class="bg-surface border border-edge rounded-md w-full max-w-[440px] flex flex-col overflow-hidden max-md:rounded-t-md max-md:rounded-b-none max-md:max-w-full">
                <!-- Modal header -->
                <div class="flex items-center justify-between px-6 py-4 border-b border-edge">
                    <h2 class="text-[15px] font-semibold text-fg tracking-tight">Mi perfil</h2>
                    <button
                        class="w-7 h-7 rounded-[5px] border border-edge text-muted cursor-pointer flex items-center justify-center transition-colors hover:bg-surface-hover hover:text-fg"
                        @click="closeModal"
                    >
                        <X :size="13" :stroke-width="2" />
                    </button>
                </div>

                <!-- Tabs -->
                <div class="flex border-b border-edge">
                    <button
                        v-for="tab in tabs" :key="tab.id"
                        :class="['flex-1 py-2.5 text-[13px] font-medium transition-colors cursor-pointer',
                            activeTab === tab.id ? 'text-fg border-b-2 border-accent -mb-px' : 'text-muted hover:text-fg']"
                        @click="switchTab(tab.id)"
                    >{{ tab.label }}</button>
                </div>

                <!-- Tab: Info -->
                <div v-if="activeTab === 'info'" class="p-6 flex flex-col gap-4">
                    <div class="flex flex-col gap-1.5">
                        <label class="text-[12px] font-medium text-muted">Nombre</label>
                        <input v-model="infoForm.name" type="text" class="field" placeholder="Tu nombre" />
                    </div>
                    <div class="flex flex-col gap-1.5">
                        <label class="text-[12px] font-medium text-muted">Email</label>
                        <input v-model="infoForm.email" type="email" class="field" placeholder="tu@email.com" />
                    </div>
                    <p v-if="infoError" class="text-[13px] text-danger">{{ infoError }}</p>
                    <p v-if="infoSuccess" class="text-[13px] text-accent">Cambios guardados</p>
                    <button
                        class="py-2.5 rounded-md bg-accent text-on-accent text-[13px] font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
                        :disabled="savingInfo"
                        @click="saveInfo"
                    >{{ savingInfo ? 'Guardando…' : 'Guardar cambios' }}</button>
                </div>

                <!-- Tab: Contraseña -->
                <div v-if="activeTab === 'password'" class="p-6 flex flex-col gap-4">
                    <div class="flex flex-col gap-1.5">
                        <label class="text-[12px] font-medium text-muted">Contraseña actual</label>
                        <input v-model="passForm.current" type="password" class="field" placeholder="••••••••" />
                    </div>
                    <div class="flex flex-col gap-1.5">
                        <label class="text-[12px] font-medium text-muted">Nueva contraseña</label>
                        <input v-model="passForm.next" type="password" class="field" placeholder="••••••••" />
                    </div>
                    <div class="flex flex-col gap-1.5">
                        <label class="text-[12px] font-medium text-muted">Confirmar contraseña</label>
                        <input v-model="passForm.confirm" type="password" class="field" placeholder="••••••••" />
                    </div>
                    <p v-if="passError" class="text-[13px] text-danger">{{ passError }}</p>
                    <p v-if="passSuccess" class="text-[13px] text-accent">Contraseña actualizada</p>
                    <button
                        class="py-2.5 rounded-md bg-accent text-on-accent text-[13px] font-semibold cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-50"
                        :disabled="savingPass"
                        @click="savePassword"
                    >{{ savingPass ? 'Guardando…' : 'Cambiar contraseña' }}</button>
                </div>
            </div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../../stores/auth.store";

import { User, LogOut, X, ChevronDown } from "lucide-vue-next";

const auth = useAuthStore();
const router = useRouter();

const containerRef = ref<HTMLElement | null>(null);
const dropdownOpen = ref(false);
const modalOpen = ref(false);
const activeTab = ref<"info" | "password">("info");

const tabs = [
    { id: "info" as const, label: "Información" },
    { id: "password" as const, label: "Contraseña" },
];

const initial = computed(() => (auth.user?.name ?? "?").charAt(0).toUpperCase());

// Info tab
const infoForm = ref({ name: "", email: "" });
const savingInfo = ref(false);
const infoError = ref("");
const infoSuccess = ref(false);

// Password tab
const passForm = ref({ current: "", next: "", confirm: "" });
const savingPass = ref(false);
const passError = ref("");
const passSuccess = ref(false);

function openProfile() {
    dropdownOpen.value = false;
    infoForm.value = { name: auth.user?.name ?? "", email: auth.user?.email ?? "" };
    infoError.value = "";
    infoSuccess.value = false;
    passForm.value = { current: "", next: "", confirm: "" };
    passError.value = "";
    passSuccess.value = false;
    activeTab.value = "info";
    modalOpen.value = true;
}

function closeModal() {
    modalOpen.value = false;
}

function switchTab(tab: "info" | "password") {
    activeTab.value = tab;
    infoError.value = "";
    infoSuccess.value = false;
    passError.value = "";
    passSuccess.value = false;
}

async function saveInfo() {
    infoError.value = "";
    infoSuccess.value = false;
    savingInfo.value = true;
    try {
        await auth.updateProfile({ name: infoForm.value.name, email: infoForm.value.email });
        infoSuccess.value = true;
    } catch (e: any) {
        infoError.value = e.message ?? "Error al guardar";
    } finally {
        savingInfo.value = false;
    }
}

async function savePassword() {
    passError.value = "";
    passSuccess.value = false;
    if (!passForm.value.next) {
        passError.value = "Introduce la nueva contraseña";
        return;
    }
    if (passForm.value.next !== passForm.value.confirm) {
        passError.value = "Las contraseñas no coinciden";
        return;
    }
    if (passForm.value.next.length < 6) {
        passError.value = "La contraseña debe tener al menos 6 caracteres";
        return;
    }
    savingPass.value = true;
    try {
        await auth.updateProfile({ currentPassword: passForm.value.current, newPassword: passForm.value.next });
        passSuccess.value = true;
        passForm.value = { current: "", next: "", confirm: "" };
    } catch (e: any) {
        passError.value = e.message ?? "Error al cambiar contraseña";
    } finally {
        savingPass.value = false;
    }
}

function handleLogout() {
    dropdownOpen.value = false;
    auth.logout();
    router.push("/login");
}

function onClickOutside(e: MouseEvent) {
    if (containerRef.value && !containerRef.value.contains(e.target as Node)) {
        dropdownOpen.value = false;
    }
}

onMounted(() => document.addEventListener("mousedown", onClickOutside));
onBeforeUnmount(() => document.removeEventListener("mousedown", onClickOutside));
</script>

<style scoped>
.field {
    width: 100%;
    border: 1px solid var(--color-edge);
    border-radius: 8px;
    padding: 10px 14px;
    font-size: 14px;
    color: var(--color-fg);
    background: var(--color-surface-2);
    outline: none;
    transition: border-color 0.15s;
    font-family: inherit;
}
.field:focus { border-color: var(--color-accent); }
.field::placeholder { color: var(--color-muted); }

.dropdown-enter-active,
.dropdown-leave-active { transition: opacity 0.12s, transform 0.12s; }
.dropdown-enter-from,
.dropdown-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
