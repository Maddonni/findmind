import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth.store";

const router = createRouter({
    history: createWebHistory(),
    routes: [
        // Redirige la raíz al dashboard
        { path: "/", redirect: "/dashboard" },

        // Ruta pública - no requiere autenticación
        {
            path: "/login",
            component: () => import("../views/LoginView.vue"),
            meta: { public: true },
        },

        // Dashboard principal
        {
            path: "/dashboard",
            component: () => import("../views/DashboardView.vue"),
        },

        // Lista de entradas del diario
        {
            path: "/entries",
            component: () => import("../views/EntriesView.vue"),
        },

        // Formulario de nueva entrada
        {
            path: "/entries/new",
            component: () => import("../views/EntryFormView.vue"),
        },

        // Vista de chat con la IA (reemplaza a hábitos en la NavBar)
        {
            path: "/chat",
            component: () => import("../views/ChatView.vue"),
        },

        // Vista de análisis IA
        {
            path: "/analysis",
            component: () => import("../views/AnalysisView.vue"),
        },

        // Vista de hábitos - accesible pero fuera de la NavBar principal
        {
            path: "/habits",
            component: () => import("../views/HabitsView.vue"),
        },
    ],
});

// Guard de navegación - redirige al login si no está autenticado
router.beforeEach((to) => {
    const auth = useAuthStore();

    // Si no está logueado y la ruta no es pública, redirige al login
    if (!auth.isLoggedIn && !to.meta.public) {
        return "/login";
    }

    // Si está logueado e intenta ir al login, redirige al dashboard
    if (auth.isLoggedIn && to.path === "/login") {
        return "/dashboard";
    }
});

export default router;