import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { createClient } from "@/lib/supabase/server";
import { STORAGE_BUCKET, MAX_UPLOAD_SIZE, SUPPORTED_UPLOAD_TYPES } from "@/lib/constants";
import { runOcr } from "@/lib/ocr";

export const runtime = "nodejs";
export const maxDuration = 120;

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(req: Request) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return error("Unauthorized. Please sign in.", 401);
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return error("Invalid multipart form data", 400);
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return error("No file uploaded", 400);
  }

  if (!SUPPORTED_UPLOAD_TYPES.includes(file.type)) {
    return error(
      "Unsupported file type. Upload PNG, JPG, JPEG, WEBP or PDF.",
      415
    );
  }

  if (file.size > MAX_UPLOAD_SIZE) {
    return error("File too large. Maximum size is 10MB.", 413);
  }

  const chatIdRaw = formData.get("chatId");
  const chatId = chatIdRaw && chatIdRaw !== "null" && chatIdRaw !== "undefined"
    ? String(chatIdRaw)
    : null;

  const buffer = Buffer.from(await file.arrayBuffer());

  // 1. Upload to Supabase Storage.
  const ext = file.name.split(".").pop() ?? "bin";
  const path = `${user.id}/${randomUUID()}.${ext}`;
  const { error: uploadErr } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadErr) {
    console.error("Storage upload failed:", uploadErr);
    return error("Failed to upload file to storage", 500);
  }

  const {
    data: urlData,
  } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  const publicUrl = urlData.publicUrl;

  // 2. Run OCR pipeline.
  let ocrResult: Awaited<ReturnType<typeof runOcr>> | null = null;
  let ocrError: string | null = null;
  try {
    ocrResult = await runOcr(buffer, file.type);
  } catch (err) {
    ocrError = err instanceof Error ? err.message : "OCR failed";
    console.error("OCR failed:", ocrError);
  }

  // 3. Record the upload.
  const { data: record, error: dbErr } = await supabase
    .from("uploads")
    .insert({
      user_id: user.id,
      chat_id: chatId,
      file_name: file.name,
      file_type: file.type,
      file_size: file.size,
      storage_path: path,
      storage_bucket: STORAGE_BUCKET,
      public_url: publicUrl,
      extracted_text: ocrResult?.text ?? null,
      extracted_data: ocrResult?.extracted ?? {},
      ocr_engine: ocrResult?.engine ?? null,
      ocr_status: ocrError ? "failed" : ocrResult ? "done" : "pending",
      ocr_error: ocrError,
    })
    .select("*")
    .single();

  if (dbErr || !record) {
    console.error("DB insert failed:", dbErr);
    return error("Failed to save upload record", 500);
  }

  const { ocr_error: _ocrError, ...safeRecord } = record;

  return NextResponse.json({
    upload: safeRecord,
    extractedText: record.extracted_text,
    extractedData: record.extracted_data,
  });
}
