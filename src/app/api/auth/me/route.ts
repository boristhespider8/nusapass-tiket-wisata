import { NextResponse } from "next/server";
import { getServerSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const dbUser = await prisma.user.findUnique({
    where: { id_user: session.id_user },
    select: {
      id_user: true,
      nama_lengkap: true,
      email: true,
      no_hp: true,
      role: true,
    },
  });
  return NextResponse.json({ user: dbUser });
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
