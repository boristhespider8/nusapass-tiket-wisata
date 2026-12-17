import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/auth";

const prosesSchema = z.object({
  aksi: z.enum(["DISETUJUI", "DITOLAK"]),
  catatan_admin: z.string().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session || session.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const idRefund = Number(id);
    if (!Number.isInteger(idRefund)) {
      return NextResponse.json({ error: "ID tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const parsed = prosesSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Aksi tidak valid" }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const refund = await tx.pembatalanRefund.findUnique({
        where: { id_refund: idRefund },
        include: {
          pemesanan: {
            include: {
              detailPemesanan: {
                include: { eTickets: true },
              },
            },
          },
        },
      });

      if (!refund) {
        throw new Error("NOT_FOUND:Pengajuan refund tidak ditemukan.");
      }

      if (refund.status_refund !== "MENUNGGU") {
        throw new Error("ALREADY_PROCESSED:Pengajuan refund sudah diproses sebelumnya.");
      }

      const updatedRefund = await tx.pembatalanRefund.update({
        where: { id_refund: idRefund },
        data: {
          status_refund: parsed.data.aksi,
          catatan_admin:
            parsed.data.catatan_admin?.trim() ||
            (parsed.data.aksi === "DISETUJUI"
              ? "Disetujui oleh Admin Pengelola."
              : "Ditolak oleh Admin Pengelola."),
        },
      });

      if (parsed.data.aksi === "DISETUJUI") {
        // Ubah status pesanan -> DIBATALKAN, pembayaran -> REFUNDED, seluruh e_ticket -> DIBATALKAN (kuota otomatis kembali)
        await tx.pemesanan.update({
          where: { id_pemesanan: refund.id_pemesanan },
          data: { status_pesanan: "DIBATALKAN" },
        });

        await tx.pembayaran.update({
          where: { id_pemesanan: refund.id_pemesanan },
          data: { status_bayar: "REFUNDED" },
        });

        const detailIds = refund.pemesanan.detailPemesanan.map(
          (d) => d.id_detail
        );
        if (detailIds.length > 0) {
          await tx.eTicket.updateMany({
            where: { id_detail: { in: detailIds } },
            data: { status_tiket: "DIBATALKAN" },
          });
        }
      }

      return updatedRefund;
    });

    return NextResponse.json({
      message:
        parsed.data.aksi === "DISETUJUI"
          ? "Refund disetujui. E-Ticket dibatalkan dan kuota harian dikembalikan."
          : "Pengajuan refund ditolak.",
      data: result,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg.startsWith("NOT_FOUND:")) {
      return NextResponse.json(
        { error: msg.replace("NOT_FOUND:", "") },
        { status: 404 }
      );
    }
    if (msg.startsWith("ALREADY_PROCESSED:")) {
      return NextResponse.json(
        { error: msg.replace("ALREADY_PROCESSED:", "") },
        { status: 409 }
      );
    }
    console.error("POST /api/admin/refund/[id]/proses error:", error);
    return NextResponse.json(
      { error: "Gagal memproses pengajuan refund." },
      { status: 500 }
    );
  }
}
