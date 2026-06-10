export type HabitLog = { habit_id: number; completed: boolean };

export type CreateEntryData = {
    date?: string;

    // Estado emocional (0-10)
    mood: number;
    energy: number;
    stress: number;
    anxiety: number;

    // Sueño (0-10)
    sleep_hours: number;
    sleep_quality: number;

    // Hábitos físicos
    exercise: boolean;
    exercise_minutes?: number; // 0-420
    food_quality: number; // 0-10

    // Consumo
    caffeine?: number; // 0-10
    alcohol: boolean;

    // Productividad y contexto (0-10)
    productivity: number;
    motivation: number;
    focus: number;
    social_interaction?: number; // 0-10
    main_goal_completed: boolean;

    // Contexto cualitativo
    notes?: string;
    key_events?: string;
    dreams?: string;

    habitLogs?: HabitLog[];
};

// entries.types.ts
export type SimilarEntry = {
    id: number;
    date: Date;
    // Estado emocional
    mood: number;
    energy: number;
    stress: number;
    anxiety: number;
    // Sueño
    sleep_hours: number;
    sleep_quality: number;
    // Hábitos físicos
    exercise: boolean;
    exercise_minutes: number | null;
    food_quality: number;
    // Consumo
    caffeine: number | null;
    alcohol: boolean;
    // Productividad
    productivity: number;
    motivation: number;
    focus: number;
    social_interaction: number | null;
    main_goal_completed: boolean;
    // Contexto cualitativo
    notes: string | null;
    key_events: string | null;
    dreams: string | null;
    // Similitud semántica
    similarity: number;
};

export type UpdateEntryData = Partial<Omit<CreateEntryData, "habitLogs">>;