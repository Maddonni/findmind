import { defineStore } from "pinia";
import { ref, computed } from "vue";
import * as api from "../services/api";

export const useAuthStore = defineStore("auth", () => {
    const token = ref<string>(localStorage.getItem("token") ?? "");
    const user = ref<{ id: number; name: string; email: string } | null>(null);

    const isLoggedIn = computed(() => !!token.value);

    async function doLogin(email: string, password: string) {
        const data = await api.login(email, password);
        token.value = data.token;
        localStorage.setItem("token", data.token);
        await fetchMe();
    }

    async function doRegister(email: string, name: string, password: string) {
        await api.register(email, name, password);
        await doLogin(email, password);
    }

    async function fetchMe() {
        if (!token.value) return;
        try {
            user.value = await api.getMe();
        } catch {
            // token inválido
        }
    }

    async function updateProfile(data: { name?: string; email?: string; currentPassword?: string; newPassword?: string }) {
        const updated = await api.updateProfile(data);
        user.value = updated;
        return updated;
    }

    function logout() {
        token.value = "";
        user.value = null;
        localStorage.removeItem("token");
    }

    return { token, user, isLoggedIn, doLogin, doRegister, fetchMe, updateProfile, logout };
});
