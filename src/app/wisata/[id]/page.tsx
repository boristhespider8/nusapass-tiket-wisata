import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";
import { toDateInputValue } from "@/lib/format";
import {
  expireOverdueOrders,
  getCalendarAvailabilityForWisata,
  getRemainingQuotaForWisata,
  isWisataClosedOnDate,
} from "@/lib/quota";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { WisataDetailClient } from "@/components/WisataDetailClient";

export const dynamic = "force-dynamic";

export default async function WisataDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tanggal?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const idWisata = Number(id);

  if (!Number.isInteger(idWisata) || idWisata <= 0) {
    notFound();
  }

  const session = await getServerSession();
  await expireOverdueOrders();

  const wisata = await prisma.objekWisata.findUnique({
    where: { id_wisata: idWisata },
  });

  if (!wisata) {
    notFound();
  }

  const tanggal = sp.tanggal || toDateInputValue(new Date());
  const [quotas, kalender] = await Promise.all([
    getRemainingQuotaForWisata(idWisata, tanggal),
    getCalendarAvailabilityForWisata(
      idWisata,
      wisata.hari_operasional,
      wisata.hari_libur,
      21
    ),
  ]);
  const closed = isWisataClosedOnDate(
    wisata.hari_operasional,
    wisata.hari_libur,
    tanggal
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar initialUser={session} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/wisata"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F4C45] hover:text-[#D96B27]"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Katalog Wisata
          </Link>
        </div>

        <WisataDetailClient
          wisata={wisata}
          initialTanggal={tanggal}
          initialTutup={closed.closed}
          initialAlasanTutup={closed.reason ?? null}
          initialQuotas={quotas}
          initialKalender={kalender}
          isLoggedIn={Boolean(session)}
        />
      </main>

      <Footer />
    </div>
  );
}
