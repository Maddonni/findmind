import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

export async function getMe(prismaClient: PrismaClient, userId: number) {
    return prismaClient.user.findUnique({
        where: { id: userId },
        select: { id: true, email: true, name: true },
    });
}

export async function updateProfile(
    prismaClient: PrismaClient,
    userId: number,
    data: { name?: string; email?: string; currentPassword?: string; newPassword?: string }
) {
    const user = await prismaClient.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("Usuario no encontrado");

    if (data.newPassword) {
        if (!data.currentPassword) throw new Error("Se requiere la contraseña actual");
        const valid = await bcrypt.compare(data.currentPassword, user.password_hash);
        if (!valid) throw new Error("Contraseña actual incorrecta");
    }

    const update: Record<string, unknown> = {};
    if (data.name) update.name = data.name;
    if (data.email) update.email = data.email;
    if (data.newPassword) update.password_hash = await bcrypt.hash(data.newPassword, 10);

    return prismaClient.user.update({
        where: { id: userId },
        data: update,
        select: { id: true, email: true, name: true },
    });
}