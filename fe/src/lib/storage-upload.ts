import {
  type CreateUploadUrlDto,
  MucDichUpload,
  type UploadUrlResponseDto,
} from "@/api/generated/model";

/** Khớp với KICH_THUOC_TEP_TOI_DA ở BE (15 MB). */
export const MAX_UPLOAD_FILE_SIZE = 15 * 1024 * 1024;

const IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const DOCUMENT_MIME_TYPES = new Set([
  ...IMAGE_MIME_TYPES,
  "application/pdf",
]);

const EXT_TO_MIME: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
};

export function resolveUploadMimeType(file: File): string {
  const raw = file.type.trim().toLowerCase();
  if (raw === "image/jpg") return "image/jpeg";
  if (raw) return raw;

  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TO_MIME[ext] ?? "";
}

export function validateUploadFile(
  file: File,
  mucDich: MucDichUpload,
): string | null {
  if (file.size <= 0) {
    return `Tệp "${file.name}" rỗng, vui lòng chọn tệp khác.`;
  }
  if (file.size > MAX_UPLOAD_FILE_SIZE) {
    return `Tệp "${file.name}" vượt quá dung lượng tối đa 15 MB.`;
  }

  const mime = resolveUploadMimeType(file);
  const allowed =
    mucDich === MucDichUpload.GIAY_TO_NANG_LUC
      ? DOCUMENT_MIME_TYPES
      : IMAGE_MIME_TYPES;

  if (!allowed.has(mime)) {
    return mucDich === MucDichUpload.GIAY_TO_NANG_LUC
      ? `Tệp "${file.name}" không đúng định dạng (chỉ hỗ trợ PDF, JPG, PNG, WEBP).`
      : `Tệp "${file.name}" không đúng định dạng ảnh (chỉ hỗ trợ JPG, PNG, WEBP).`;
  }

  return null;
}

export async function uploadFileToStorage(
  file: File,
  mucDich: MucDichUpload,
  requestUploadUrl: (data: CreateUploadUrlDto) => Promise<UploadUrlResponseDto>,
): Promise<string> {
  const validationError = validateUploadFile(file, mucDich);
  if (validationError) {
    throw new Error(validationError);
  }

  const loaiTep = resolveUploadMimeType(file);
  const { path, uploadUrl } = await requestUploadUrl({
    mucDich,
    loaiTep,
    kichThuoc: file.size,
  });

  if (!uploadUrl || !path) {
    throw new Error("Máy chủ không trả về đường dẫn tải tệp lên Storage.");
  }

  const putRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": loaiTep },
    body: file,
  });

  if (!putRes.ok) {
    throw new Error(
      `Tải tệp "${file.name}" lên Storage thất bại (HTTP ${putRes.status}).`,
    );
  }

  return path;
}
