import { CreateEntryData, UpdateEntryData } from "../../services/types.js";

// Campos numéricos que deben ir de 0 a 10
const INT_0_10_FIELDS = [
    "mood", "energy", "stress", "anxiety",
    "sleep_quality", "food_quality", "caffeine",
    "productivity", "motivation", "focus", "social_interaction",
] as const;

type ValidationError = { field: string; message: string };

function validateIntRange(
    field: string,
    value: number | null | undefined,
    min: number,
    max: number,
    errors: ValidationError[]
) {
    if (value == null) return; // null o undefined

    if (!Number.isInteger(value) || value < min || value > max) {
        errors.push({
            field,
            message: `Debe ser un entero entre ${min} y ${max}`,
        });
    }
}

export function validateCreateEntry(data: CreateEntryData): ValidationError[] {
    const errors: ValidationError[] = [];

    // Validar campos 0-10
    for (const field of INT_0_10_FIELDS) {
        validateIntRange(field, data[field as keyof CreateEntryData] as number | undefined, 0, 10, errors);
    }

    // sleep_hours: 0-24, no tiene por qué ser entero (ej: 7.5h)
    if (data.sleep_hours !== undefined && (data.sleep_hours < 0 || data.sleep_hours > 24)) {
        errors.push({ field: "sleep_hours", message: "Debe estar entre 0 y 24" });
    }

    // exercise_minutes: 0-420
    validateIntRange("exercise_minutes", data.exercise_minutes, 0, 420, errors);

    // Solo validar exercise_minutes si exercise es true
    if (data.exercise) {
        if (data.exercise_minutes === undefined || data.exercise_minutes === null) {
            errors.push({ field: "exercise_minutes", message: "Requerido si exercise es true" });
        } else {
            validateIntRange("exercise_minutes", data.exercise_minutes, 0, 420, errors);
        }
    }
    // Si exercise es false, ignoramos exercise_minutes completamente

    return errors;
}

export function validateUpdateEntry(data: UpdateEntryData): ValidationError[] {
    // Misma lógica pero todos los campos son opcionales en un PATCH
    return validateCreateEntry(data as CreateEntryData);
}