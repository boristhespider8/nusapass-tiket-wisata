import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProfilClient } from "@/components/ProfilClient";

export const dynamic = "force-dynamic";

export default async function ProfilPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/profil");
  }

  const user = await prisma.user.findUnique({
    where: { id_user: session.id_user },
    select: {
      id_user: true,
      nama_lengkap: true,
      email: true,
      no_hp: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    redirect("/login");
  }

  let stats: Record<string, number> = {};
  if (user.role === "pelanggan") {
    const [totalOrders, activeTickets] = await Promise.all([
      prisma.pemesanan.count({ where: { id_user: user.id_user } }),
      prisma.eTicket.count({
        where: {
          status_tiket: "AKTIF",
          detailPemesanan: { pemesanan: { id_user: user.id_user } },
        },
      }),
    ]);
    stats = { totalOrders, activeTickets };
  } else if (user.role === "petugas_gate") {
    const totalValidated = await prisma.eTicket.count({
      where: { id_petugas: user.id_user },
    });
    stats = { totalValidated };
  } else if (user.role === "admin") {
    const [totalWisata, pendingRefunds] = await Promise.all([
      prisma.objekWisata.count({ where: { status_aktif: true } }),
      prisma.pembatalanRefund.count({ where: { status_refund: "MENUNGGU" } }),
    ]);
    stats = { totalWisata, pendingRefunds };
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar initialUser={session} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <ProfilClient
          initialUser={{
            ...user,
            createdAt: user.createdAt.toISOString(),
          }}
          stats={stats}
        />
      </main>

      <Footer />
    </div>
  );
}
