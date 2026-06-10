<template>
    <!-- Componente radar de Chart.js; muestra el perfil de bienestar del período -->
    <Radar :data="data" :options="options" />
</template>

<script setup lang="ts">
import { computed } from "vue";
// Radar es el componente Vue que envuelve el canvas de Chart.js para gráficos de araña
import { Radar } from "vue-chartjs";
import {
    Chart as ChartJS,
    RadialLinearScale, // eje radial con escala numérica (requerido para radar)
    PointElement,      // vértices del polígono de datos
    LineElement,       // lados del polígono de datos
    Filler,            // relleno del área interior del polígono
    Tooltip,
    Legend,
} from "chart.js";

// Registrar módulos; sin RadialLinearScale el radar no renderiza
ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const props = defineProps<{ entries: any[] }>();

// Lee variables CSS del tema para mantener coherencia visual dark/light
function css(variable: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
}

// Calcula el promedio de un campo numérico, descartando entradas sin valor
function avg(key: string): number {
    const vals = props.entries.map(e => e[key]).filter((v): v is number => v != null);
    return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : 0;
}

// Transforma los promedios de cada dimensión en los seis valores del radar
const values = computed(() => {
    const n = props.entries.length;
    if (!n) return [0, 0, 0, 0, 0, 0]; // sin datos: polígono vacío en el centro

    // Sueño se calcula aparte porque su unidad es horas, no la escala 1-10
    const avgSleep = props.entries.reduce((s, e) => s + Number(e.sleep_hours ?? 0), 0) / n;

    return [
        avg("mood"),                                        // 1-10, directo del campo
        avg("energy"),                                      // 1-10, directo del campo
        Math.max(1, 11 - avg("stress")),                   // calma: invertimos estrés (10=muy tranquilo)
        Math.min(10, (avgSleep / 9) * 10),                 // sueño: 9h equivale a 10, normalizado al rango
        avg("productivity") || 0,                           // 1-10, 0 si el campo no existe en las entradas
        avg("focus")        || 0,                           // 1-10, 0 si el campo no existe en las entradas
    ];
});

// Objeto data de Chart.js: seis ejes nombrados y un único dataset con el polígono del usuario
const data = computed(() => ({
    labels: ["Ánimo", "Energía", "Calma", "Sueño", "Productividad", "Foco"],
    datasets: [{
        label: "Tu perfil",
        data: values.value,
        backgroundColor: css("--color-accent") + "26",  // relleno muy transparente (hex 26 ≈ 15% opacidad)
        borderColor: css("--color-accent"),              // borde del polígono en color acento
        borderWidth: 2,
        pointBackgroundColor: css("--color-accent"),     // color de los vértices
        pointRadius: 3,
        pointHoverRadius: 5,
    }],
}));

// Opciones de presentación del radar
const options = computed(() => ({
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
        legend: { display: false }, // sin leyenda: el radar tiene su propio título en la card
        tooltip: {
            backgroundColor: css("--color-surface"),
            borderColor: css("--color-edge"),
            borderWidth: 1,
            titleColor: css("--color-fg"),
            bodyColor: css("--color-muted"),
        },
    },
    scales: {
        r: {
            min: 0,    // comenzar desde 0 para que el polígono vacío sea un punto central
            max: 10,   // máximo igual que la escala del formulario de entrada
            ticks: {
                stepSize: 2,               // marcas en 0, 2, 4, 6, 8, 10 (sin saturar el centro)
                color: css("--color-muted"),
                font: { size: 8 },
                backdropColor: "transparent", // sin fondo blanco detrás de los números del eje radial
            },
            grid: { color: css("--color-edge") },        // anillos concéntricos de referencia
            angleLines: { color: css("--color-edge") },  // líneas desde el centro a cada vértice
            pointLabels: {
                color: css("--color-muted"),
                font: { size: 11 },
            },
        },
    },
}));
</script>
