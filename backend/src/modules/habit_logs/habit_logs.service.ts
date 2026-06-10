import "dotenv/config";
import { PrismaClient } from "@prisma/client";

export async function getHabitLogsByEntry(prismaClient: PrismaClient, entryId: number) {
    return prismaClient.habitLog.findMany({
        where: { entry_id: entryId },
        include: { habit: true },
    });
}

export async function getAllHabitLogs(prismaClient: PrismaClient, userId: number) {
    return prismaClient.habit.findMany({
        where: {
            user_id: userId, 
        },
        orderBy: {
            created_at: "desc",
        },
    });
}

export async function createHabitLog(prismaClient: PrismaClient, data: { habit_id: number; entry_id: number; completed: boolean }) {
    return prismaClient.habitLog.create({ data });
}

export async function updateHabitLog(prismaClient: PrismaClient, id: number, completed: boolean) {
    return prismaClient.habitLog.update({
        where: { id },
        data: { completed },
    });
}

export async function deleteHabitLog(prismaClient: PrismaClient, id: number) {
    return prismaClient.habitLog.delete({
        where: { id },
    });
}