import { NextResponse } from "next/server";
import { getRequestAuth } from "@/lib/apiAuth";
import { prisma } from "@/lib/prisma";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_ERROR_LENGTH = 200;

/**
 * El programa de recepción (bridge/) informa aquí de si la controladora llegó a abrir la puerta
 * tras un acceso concedido. Sin esto, FitWe tendría "permitido" aunque el torno no se hubiera
 * movido. Solo se puede marcar un acceso CONCEDIDO de este mismo gimnasio.
 */
export async function POST(req: Request) {
  try {
    const auth = await getRequestAuth(req);
    if (!auth?.id) {
      return NextResponse.json({ message: "No autorizado" }, { status: 401 });
    }
    if (auth.role !== "GYM") {
      return NextResponse.json({ message: "Acceso prohibido" }, { status: 403 });
    }

    let body: { accessLogId?: unknown; opened?: unknown; error?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ message: "Cuerpo inválido" }, { status: 400 });
    }

    const { accessLogId, opened, error } = body;
    if (typeof accessLogId !== "string" || !UUID.test(accessLogId) || typeof opened !== "boolean") {
      return NextResponse.json({ message: "Datos inválidos" }, { status: 400 });
    }

    const doorError = opened ? null : (typeof error === "string" ? error.trim().slice(0, MAX_ERROR_LENGTH) : "") || null;

    const result = await prisma.accessLog.updateMany({
      where: { id: accessLogId, gymId: auth.id, status: "GRANTED" },
      data: { doorOpened: opened, doorError },
    });
    if (result.count === 0) {
      return NextResponse.json({ message: "Acceso no encontrado" }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Error recording door result:", err);
    return NextResponse.json({ message: "Error interno en el servidor" }, { status: 500 });
  }
}
