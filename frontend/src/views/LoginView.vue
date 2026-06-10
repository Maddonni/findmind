<template>
    <div class="login-bg min-h-screen flex items-center justify-center p-6">
        <div class="w-full max-w-[400px] bg-surface border border-edge rounded-[var(--radius-lg)] p-10 flex flex-col gap-7"
             style="box-shadow: 0 24px 64px rgba(0,0,0,0.5), 0 0 0 1px var(--color-edge)">

            <!-- Brand -->
            <div class="flex items-center justify-center gap-3">
                <div class="w-9 h-9 rounded-[10px] flex items-center justify-center bg-accent/10 border border-accent/25">
                    <Circle :size="18" :stroke-width="1.5" class="text-accent opacity-50" />
                </div>
                <span class="text-[22px] font-bold text-fg tracking-tight">FindMind</span>
            </div>

            <!-- Mode tabs -->
            <div class="flex bg-surface-2 border border-edge rounded-[var(--radius-md)] p-1 gap-1">
                <button
                    :class="['flex-1 py-2 text-[13px] font-semibold rounded-[8px] transition-all cursor-pointer',
                        mode === 'login' ? 'bg-surface text-fg shadow-sm border border-edge' : 'bg-transparent text-muted hover:text-fg']"
                    @click="switchMode('login')"
                >Iniciar sesión</button>
                <button
                    :class="['flex-1 py-2 text-[13px] font-semibold rounded-[8px] transition-all cursor-pointer',
                        mode === 'register' ? 'bg-surface text-fg shadow-sm border border-edge' : 'bg-transparent text-muted hover:text-fg']"
                    @click="switchMode('register')"
                >Crear cuenta</button>
            </div>

            <!-- Form -->
            <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
                <BaseInput v-if="mode === 'register'" v-model="name" label="Nombre" placeholder="Tu nombre" />
                <BaseInput v-model="email" label="Email" type="email" placeholder="tu@email.com" />
                <BaseInput v-model="password" label="Contraseña" type="password" placeholder="••••••••" />
                <BaseInput
                    v-if="mode === 'register'"
                    v-model="confirmPassword"
                    label="Confirmar contraseña"
                    type="password"
                    placeholder="••••••••"
                />
                <Transition name="error">
                    <p v-if="error" class="text-[13px] text-danger font-medium text-center py-1 px-3 rounded-[var(--radius-sm)] bg-danger/10 border border-danger/20">
                        {{ error }}
                    </p>
                </Transition>
                <BaseButton :loading="loading" type="submit" block class="mt-1">
                    {{ mode === "login" ? "Entrar" : "Crear cuenta" }}
                </BaseButton>
            </form>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth.store";
import BaseInput from "../components/ui/BaseInput.vue";
import BaseButton from "../components/ui/BaseButton.vue";

import { Circle } from "lucide-vue-next";

const router = useRouter();
const auth   = useAuthStore();

const mode            = ref<"login" | "register">("login");
const email           = ref("");
const password        = ref("");
const confirmPassword = ref("");
const name            = ref("");
const error           = ref("");
const loading         = ref(false);

function switchMode(m: "login" | "register") {
    mode.value = m;
    error.value = "";
    password.value = "";
    confirmPassword.value = "";
}

async function handleSubmit() {
    error.value = "";

    if (mode.value === "register") {
        if (!name.value.trim()) { error.value = "El nombre es obligatorio"; return; }
        if (password.value.length < 6) { error.value = "La contraseña debe tener al menos 6 caracteres"; return; }
        if (password.value !== confirmPassword.value) { error.value = "Las contraseñas no coinciden"; return; }
    }

    loading.value = true;
    try {
        if (mode.value === "login") {
            await auth.doLogin(email.value, password.value);
        } else {
            await auth.doRegister(email.value, name.value, password.value);
        }
        router.push("/dashboard");
    } catch {
        error.value = mode.value === "login"
            ? "Email o contraseña incorrectos"
            : "Error al crear la cuenta";
    } finally {
        loading.value = false;
    }
}
</script>

<style scoped>
.login-bg {
    background:
        radial-gradient(ellipse at 50% 0%, rgba(129, 140, 248, 0.08) 0%, transparent 55%),
        var(--color-bg);
}

.error-enter-active, .error-leave-active { transition: opacity 0.2s, transform 0.2s; }
.error-enter-from, .error-leave-to { opacity: 0; transform: translateY(-4px); }
</style>
