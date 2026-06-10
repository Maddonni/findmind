import { ref } from "vue";

const theme = ref<"dark" | "light">(
    (localStorage.getItem("theme") as "dark" | "light") ?? "dark"
);

// Apply on first load
document.documentElement.setAttribute("data-theme", theme.value);

export function useTheme() {
    function toggle() {
        const next = theme.value === "dark" ? "light" : "dark";
        theme.value = next;
        document.documentElement.setAttribute("data-theme", next);
        localStorage.setItem("theme", next);
    }
    return { theme, toggle };
}
