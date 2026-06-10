<template>
    <!-- Componente de línea de Chart.js; data y options se pasan como props reactivas -->
    <Line :data="data" :options="options" />
</template>

<script setup lang="ts">
import { computed } from "vue";
// Line es el componente Vue que envuelve el canvas de Chart.js para gráficos de línea
import { Line } from "vue-chartjs";
import {
    Chart as ChartJS,
    CategoryScale,  // eje X con categorías (fechas)
    LinearScale,    // eje Y numérico
    PointElement,   // puntos sobre la línea
    LineElement,    // segmentos de línea entre puntos
    Tooltip,        // tooltips al pasar el ratón
    Legend,         // leyenda de series
} from "chart.js";

// Registrar los módulos necesarios; Chart.js usa tree-shaking, solo se incluye lo registrado
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend);

const props = defineProps<{ entries: any[] }>();

// Lee una variable CSS del documento para respetar el tema dark/light automáticamente
function css(variable: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
}

// Ordena las entradas de más antigua a más reciente para que la línea vaya de izquierda a derecha
const sorted = computed(() =>
    [...props.entries].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
);

// Construye el objeto data de Chart.js con las tres series: ánimo, energía y estrés
const data = computed(() => ({
    // Etiquetas del eje X: fecha en formato dd/mm
    labels: sorted.value.map(e =>
        new Date(e.date).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit" })
    ),
    datasets: [
        {
            label: "Ánimo",
            data: sorted.value.map(e => e.mood),          // valores del campo mood (1-10)
            borderColor: css("--color-accent"),            // color de la línea
            backgroundColor: css("--color-accent") + "22", // relleno semitransparente bajo la línea
            tension: 0,                                  // curvatura suave entre puntos
            pointRadius: 4,
            pointHoverRadius: 6,
        },
        {
            label: "Energía",
            data: sorted.value.map(e => e.energy),        // valores del campo energy (1-10)
            borderColor: css("--color-success"),
            backgroundColor: css("--color-success") + "22",
            tension: 0,
            pointRadius: 4,
            pointHoverRadius: 6,
        },
        {
            label: "Estrés",
            data: sorted.value.map(e => e.stress),        // valores del campo stress (1-10)
            borderColor: css("--color-danger"),
            backgroundColor: css("--color-danger") + "22",
            tension: 0,
            pointRadius: 4,
            pointHoverRadius: 6,
        },
    ],
}));

// Opciones de presentación del gráfico
const options = computed(() => ({
    responsive: true,           // se adapta al ancho del contenedor
    maintainAspectRatio: true,  // mantiene la proporción altura/ancho definida por Chart.js
    plugins: {
        legend: {
            labels: {
                color: css("--color-muted"),
                font: { size: 11 },
                boxWidth: 24,   // ancho del rectángulo de color en la leyenda
                boxHeight: 2,   // altura fina para parecer una línea en lugar de un bloque
            },
        },
        tooltip: {
            backgroundColor: css("--color-surface"), // fondo del tooltip usa el color de superficie del tema
            borderColor: css("--color-edge"),
            borderWidth: 1,
            titleColor: css("--color-fg"),
            bodyColor: css("--color-muted"),
        },
    },
    scales: {
        y: {
            min: 1,   // escala 1-10 igual que los campos del formulario de entrada
            max: 10,
            ticks: {
                color: css("--color-muted"),
                font: { size: 10 },
                stepSize: 1,  // marcas en cada entero
            },
            grid: { color: css("--color-edge") }, // líneas de cuadrícula con el color del tema
        },
        x: {
            ticks: {
                color: css("--color-muted"),
                font: { size: 10 },
            },
            grid: { color: "transparent" }, // sin cuadrícula vertical para no saturar el gráfico
        },
    },
}));
</script>
