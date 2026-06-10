import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcrypt";

export async function register(prismaClient: PrismaClient, email: string, name: string, password: string) {
	const password_hash = await bcrypt.hash(password, 10);
	return prismaClient.user.create({
		data: { email, name, password_hash },
	});
}

export async function login(prismaClient: PrismaClient, email: string, password: string) {
	const user = await prismaClient.user.findUnique({ where: { email } });
	if (!user) throw new Error("Usuario no encontrado");

	const valid = await bcrypt.compare(password, user.password_hash);
	if (!valid) throw new Error("Contraseña incorrecta");

	return user;
}