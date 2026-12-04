import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { ALLOWED_TYPES, readFile, signedDownloadUrl } from "@/lib/storage";

/** Authenticated file download. Files are only served if referenced by published content (or to staff). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Жүйеге кіру қажет." }, { status: 401 });
  const key = (await params).path.join("/");

  const staff = user.role !== "student";
  if (!staff) {
    const attachment = await db.findOne("lecture_attachments", { file_path: key });
    const lecture = attachment ? await db.findOne("lectures", { id: attachment.lecture_id, status: "published" }) : null;
    const resource = await db.findOne("methodology_resources", { file_path: key, status: "published" });
    if (!lecture && !resource) return NextResponse.json({ error: "Файл табылмады." }, { status: 404 });
  }

  const name = req.nextUrl.searchParams.get("name") ?? key.split("/").pop() ?? "file";
  // With Supabase, send the browser to a short-lived link: large files then skip the server's size limit.
  const ext = key.split(".").pop() ?? "";
  const mime = Object.entries(ALLOWED_TYPES).find(([, e]) => e === ext)?.[0] ?? "";
  const signed = await signedDownloadUrl(key, name, mime === "application/pdf" || mime.startsWith("image/") || mime.startsWith("video/")).catch(() => null);
  if (signed) return NextResponse.redirect(signed, { status: 302, headers: { "Cache-Control": "private, no-store" } });

  const file = await readFile(key).catch(() => null);
  if (!file) return NextResponse.json({ error: "Файл табылмады." }, { status: 404 });
  const inline = file.type === "application/pdf" || file.type.startsWith("image/") || file.type.startsWith("video/");
  return new NextResponse(new Uint8Array(file.data), {
    headers: {
      "Content-Type": file.type,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, max-age=300",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
