const BASE_URL = import.meta.env.VITE_API_URL;

function getToken(): string {
    return localStorage.getItem("token") ?? "";
}

function authHeaders(): HeadersInit {
    return {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getToken()}`,
    };
}

async function handleResponse(res: Response) {
    if (res.status === 204) return null;

    const text = await res.text();
    const data = text ? JSON.parse(text) : null;

    if (!res.ok) {
        throw new Error(data?.error ?? `Error ${res.status}`);
    }

    return data;
}

// AUTH
export async function login(email: string, password: string) {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
    });
    return handleResponse(res);
}

export async function register(email: string, name: string, password: string) {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, password }),
    });
    return handleResponse(res);
}

// ENTRIES
export async function getEntries() {
    const res = await fetch(`${BASE_URL}/api/entries`, { headers: authHeaders() });
    return handleResponse(res);
}

export async function getRecentEntries(days = 7) {
    const res = await fetch(`${BASE_URL}/api/entries/recent?days=${days}`, { headers: authHeaders() });
    return handleResponse(res);
}

export async function createEntry(data: Record<string, unknown>) {
    const res = await fetch(`${BASE_URL}/api/entries`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    return handleResponse(res);
}

export async function updateEntry(id: number, data: Record<string, unknown>) {
    const res = await fetch(`${BASE_URL}/api/entries/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    return handleResponse(res);
}

export async function deleteEntry(id: number) {
    const res = await fetch(`${BASE_URL}/api/entries/${id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${getToken()}` },
    });
    return handleResponse(res);
}

// HABITS
export async function getHabits() {
    const res = await fetch(`${BASE_URL}/api/habits`, { headers: authHeaders() });
    return handleResponse(res);
}

export async function getActiveHabits() {
    const res = await fetch(`${BASE_URL}/api/habits/active`, { headers: authHeaders() });
    return handleResponse(res);
}

export async function createHabit(data: { name: string; description?: string }) {
    const res = await fetch(`${BASE_URL}/api/habits`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    return handleResponse(res);
}

export async function updateHabit(id: number, data: Record<string, unknown>) {
    const res = await fetch(`${BASE_URL}/api/habits/${id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    return handleResponse(res);
}

export async function deleteHabit(id: number) {
    const res = await fetch(`${BASE_URL}/api/habits/${id}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${getToken()}`,
            // Sin Content-Type
        },
    });
    return handleResponse(res);
}

// ANALYSIS
export async function getAnalysis() {
    const res = await fetch(`${BASE_URL}/api/analysis`, { headers: authHeaders() });
    return handleResponse(res);
}

export async function runAnalysis(days = 7) {
    const res = await fetch(`${BASE_URL}/api/analysis/run`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${getToken()}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ days }),
    });
    return handleResponse(res);
}



// PROFILE
export async function getMe() {
    const res = await fetch(`${BASE_URL}/api/profile`, { headers: authHeaders() });
    return handleResponse(res);
}

export async function updateProfile(data: { name?: string; email?: string; currentPassword?: string; newPassword?: string }) {
    const res = await fetch(`${BASE_URL}/api/profile`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(data),
    });
    return handleResponse(res);
}

// Obtiene todas las sesiones de chat del usuario autenticado
export async function getChatSessions() {
    const res = await fetch(`${BASE_URL}/api/chat/sessions`, {
        headers: authHeaders(),
    });
    return handleResponse(res);
}

// Crea una nueva sesión de chat
export async function createChatSession() {
    const res = await fetch(`${BASE_URL}/api/chat/sessions`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${getToken()}`, // Sin Content-Type, sin body
        },
    });
    return handleResponse(res);
}

// Elimina una sesión de chat por su ID
export async function deleteChatSession(id: number) {
    const res = await fetch(`${BASE_URL}/api/chat/sessions/${id}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${getToken()}`, // Sin Content-Type
        },
    });
    return handleResponse(res);
}

// Obtiene todos los mensajes de una sesión concreta
export async function getChatMessages(sessionId: number) {
    const res = await fetch(`${BASE_URL}/api/chat/sessions/${sessionId}/messages`, {
        headers: authHeaders(),
    });
    return handleResponse(res);
}

// Envía un mensaje a una sesión y devuelve la respuesta de la IA
export async function sendChatMessage(sessionId: number, message: string) {
    const res = await fetch(`${BASE_URL}/api/chat/sessions/${sessionId}/messages`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ message }), // Solo enviamos el texto del mensaje
    });
    const data = await handleResponse(res);
    return data.response; // Devolvemos solo el texto de la respuesta
}