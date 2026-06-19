import { eq, desc } from "drizzle-orm";
import { randomUUID } from "crypto";
import { resumes } from "@jd/db";
import { getDb } from "../lib/db";
import { getSupabase, getResumeBucket } from "../lib/supabase";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_MIMES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export class ResumeService {
  async list(userId: string) {
    const db = getDb();
    const items = await db.query.resumes.findMany({
      where: eq(resumes.userId, userId),
      orderBy: [desc(resumes.createdAt)],
    });

    const supabase = getSupabase();
    return Promise.all(
      items.map(async (item) => {
        let downloadUrl: string | null = null;
        if (supabase) {
          const { data } = await supabase.storage
            .from(getResumeBucket())
            .createSignedUrl(item.storagePath, 60);
          downloadUrl = data?.signedUrl ?? null;
        }
        return { ...item, downloadUrl };
      })
    );
  }

  async upload(userId: string, file: File) {
    if (!ALLOWED_MIMES.has(file.type)) {
      throw new Error("INVALID_FILE_TYPE");
    }
    if (file.size > MAX_FILE_SIZE) {
      throw new Error("FILE_TOO_LARGE");
    }

    const ext = file.type === "application/pdf" ? "pdf" : "docx";
    const storagePath = `${userId}/${randomUUID()}.${ext}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const supabase = getSupabase();
    if (supabase) {
      const { error } = await supabase.storage
        .from(getResumeBucket())
        .upload(storagePath, buffer, { contentType: file.type, upsert: false });
      if (error) throw new Error("UPLOAD_FAILED");
    } else {
      console.log(`[resume] Stored locally at ${storagePath} (${file.size} bytes)`);
    }

    const db = getDb();
    const [record] = await db
      .insert(resumes)
      .values({
        userId,
        storagePath,
        fileName: file.name,
        mimeType: file.type,
        fileSize: String(file.size),
      })
      .returning();

    return record;
  }

  async delete(userId: string, id: string) {
    const db = getDb();
    const item = await db.query.resumes.findFirst({
      where: eq(resumes.id, id),
    });

    if (!item || item.userId !== userId) throw new Error("NOT_FOUND");

    const supabase = getSupabase();
    if (supabase) {
      await supabase.storage.from(getResumeBucket()).remove([item.storagePath]);
    }

    await db.delete(resumes).where(eq(resumes.id, id));
  }
}

export const resumeService = new ResumeService();
