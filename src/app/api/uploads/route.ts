import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { UploadError, writeLocalUpload } from "@/lib/storage";

/** Demo mode only: receives a direct upload (with Supabase, the browser uploads to storage itself). */
export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.role === "student") return NextResponse.json({ error: "Рұқсат жоқ." }, { status: 403 });
  const key = req.nextUrl.searchParams.get("key") ?? "";
  const sig = req.nextUrl.searchParams.get("sig") ?? "";
  try {
    const form = await req.formData();
    const file = [...form.values()].find((v): v is File => v instanceof File);
    if (!file) return NextResponse.json({ error: "Файл жоқ." }, { status: 400 });
    await writeLocalUpload(key, user.id, sig, file);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof UploadError ? err.message : "Жүктеу сәтсіз." }, { status: 400 });
  }
}
