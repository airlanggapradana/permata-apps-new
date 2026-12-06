import { NextRequest, NextResponse } from "next/server";
import { getSessionUser, getUserTreeStats } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/requestOrigin";
import { isTreeSpecies } from "@/lib/treeProgress";

export async function PUT(request: NextRequest) {
  try {
    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { error: "Asal permintaan tidak sesuai." },
        { status: 403 },
      );
    }
    const session = await getSessionUser();
    if (!session) {
      return NextResponse.json(
        { error: "Masuk untuk menyimpan pilihan pohon." },
        { status: 401 },
      );
    }

    const body = await request.json().catch(() => null);
    const species: unknown = body?.species;
    if (!isTreeSpecies(species)) {
      return NextResponse.json(
        { error: "Pilih salah satu jenis pohon yang tersedia." },
        { status: 400 },
      );
    }

    const rows = await getDb()`
      UPDATE "ChildProfile"
      SET "hopeTreeSpecies" = ${species}, "updatedAt" = NOW()
      WHERE "id" = ${session.childId} AND "deletedAt" IS NULL
      RETURNING "id";
    `;
    if (!rows.length) {
      return NextResponse.json(
        { error: "Profil pohon tidak tersedia." },
        { status: 404 },
      );
    }

    const treeStats = await getUserTreeStats(session.userId, session.childId);
    return NextResponse.json({ species, treeStats });
  } catch (error) {
    console.error("PUT /api/hope-tree error:", error);
    return NextResponse.json(
      { error: "Pilihan pohon gagal disimpan." },
      { status: 500 },
    );
  }
}
