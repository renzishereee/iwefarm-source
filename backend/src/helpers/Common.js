import streamifier from "streamifier";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import cloudinary from "../config/cloudinary.js";

const UPLOAD_DRIVER = String(process.env.UPLOAD_DRIVER || "cloudinary").toLowerCase();
const LOCAL_PUBLIC_BASE = String(
  process.env.UPLOAD_PUBLIC_BASE_URL || process.env.BACKEND_URL || ""
).replace(/\/+$/, "");
const LOCAL_ROOT = "files";
const LOCAL_UPLOAD_SUBDIR = "uploads";
const LOCAL_URL_MARKER = `/api/${LOCAL_ROOT}/${LOCAL_UPLOAD_SUBDIR}/`;

const isHeicImage = (file = {}) => {
  const mimetype = String(file.mimetype || "").toLowerCase();
  const originalname = String(file.originalname || "").toLowerCase();
  return (
    mimetype === "image/heic" ||
    mimetype === "image/heif" ||
    mimetype === "image/heic-sequence" ||
    mimetype === "image/heif-sequence" ||
    originalname.endsWith(".heic") ||
    originalname.endsWith(".heif")
  );
};

class Common {
  static getFrontendBaseUrl(req = null) {
    const baseUrl =
      process.env.FRONTEND_URL ||
      process.env.CLIENT_URL ||
      req?.get?.("origin") ||
      process.env.BACKEND_URL ||
      "https://iwefarm.com.vn";

    return String(baseUrl).replace(/\/+$/, "");
  }

  static _isLocalUploadUrl(url = "") {
    return String(url).includes(LOCAL_URL_MARKER);
  }

  static _ensureDir(dir) {
    fs.mkdirSync(dir, { recursive: true });
  }

  static _pickExt(file = {}, fallback = "jpg") {
    let ext = path.extname(file.originalname || "").toLowerCase().replace(/^\./, "");
    if (!ext) {
      const sub = String(file.mimetype || "").split("/")[1] || "";
      ext = sub && sub !== "octet-stream" ? sub : fallback;
    }
    return ext;
  }

  static async _saveLocalFile(file, folder, { convertHeic = false, fallbackExt } = {}) {
    const dir = path.resolve(LOCAL_ROOT, LOCAL_UPLOAD_SUBDIR, folder);
    this._ensureDir(dir);

    let buffer = file.buffer;
    let ext = this._pickExt(file, fallbackExt || (convertHeic ? "jpg" : "bin"));

    if (convertHeic && isHeicImage(file)) {
      try {
        const heicConvert = (await import("heic-convert")).default;
        buffer = await heicConvert({ buffer, format: "JPEG", quality: 0.9 });
        ext = "jpg";
      } catch (e) {
        console.error("⚠️ HEIC convert failed, lưu file gốc:", e.message);
        ext = ext === "jpg" ? "heic" : ext;
      }
    }

    const filename = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const filePath = path.join(dir, filename);
    await fs.promises.writeFile(filePath, buffer);

    const relative = `${LOCAL_URL_MARKER}${folder}/${filename}`;
    const secure_url = LOCAL_PUBLIC_BASE ? `${LOCAL_PUBLIC_BASE}${relative}` : relative;
    console.log("✅ Local upload:", secure_url);
    return { secure_url, url: secure_url, public_id: `${folder}/${filename}`, _local: true };
  }

  static async _deleteLocalFile(secureUrl = "") {
    try {
      const idx = secureUrl.indexOf(`/api/${LOCAL_ROOT}/`);
      if (idx === -1) return { result: "not_found" };
      const rel = secureUrl.substring(idx + `/api/${LOCAL_ROOT}/`.length);
      const filePath = path.resolve(LOCAL_ROOT, rel);
      await fs.promises.unlink(filePath).catch(() => {});
      return { result: "ok" };
    } catch (e) {
      console.error("⚠️ Local delete failed:", e.message);
      return { result: "error" };
    }
  }

  static async uploadFileTo(file, folder = "uploads", { resourceType = "auto", convertHeic = false } = {}) {
    if (UPLOAD_DRIVER === "local") {
      return this._saveLocalFile(file, folder, { convertHeic });
    }
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder, resource_type: resourceType },
        (error, result) => (error ? reject(error) : resolve(result)),
      );
      streamifier.createReadStream(file.buffer).pipe(stream);
    });
  }

  static async uploadImageToCloudinary(image_file) {
    if (UPLOAD_DRIVER === "local") {
      return this._saveLocalFile(image_file, "products", { convertHeic: true });
    }
    return new Promise((resolve, reject) => {
      const shouldConvertHeic = isHeicImage(image_file);
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "products",
          resource_type: "image",
          ...(shouldConvertHeic ? { format: "jpg" } : {}),
        },
        (error, result) => {
          if (error) {
            console.error("❌ Error uploading image:", error);
            reject(error);
          } else {
            console.log("✅ Upload result:", result.secure_url);
            resolve(result);
          }
        }
      );

      streamifier.createReadStream(image_file.buffer).pipe(stream);
    });
  }

  static async deleteImageOnCloudinary(secureUrl) {
    if (this._isLocalUploadUrl(secureUrl)) {
      return this._deleteLocalFile(secureUrl);
    }
    const parts = secureUrl.split("/");
    const fileNameWithExt = parts.pop();
    const folder = parts.pop();
    const publicId = folder ? `${folder}/${fileNameWithExt.split(".")[0]}` : fileNameWithExt.split(".")[0];

    console.log("Deleting image file with public ID:", publicId);

    return new Promise((resolve) => {
      cloudinary.uploader.destroy(publicId, (error, result) => {
        if (error) {
          console.error("❌ Error deleting image (bỏ qua):", error?.message || error);
          resolve({ result: "error" });
        } else {
          console.log("✅ Delete result:", result);
          resolve(result);
        }
      });
    });
  }
  static async uploadMultipleImagesToCloudinary(image_files) {
    if (!Array.isArray(image_files) || image_files.length === 0) {
      return [];
    }

    try {
      const uploadPromises = image_files.map(image_file =>
        this.uploadImageToCloudinary(image_file)
      );

      const results = await Promise.all(uploadPromises);

      return results.map(result => result.secure_url);
    } catch (error) {
      console.error("Error uploading multiple images:", error);
      throw new Error("Failed to upload one or more images");
    }
  }

  static defaultAvatar =
    "https://res.cloudinary.com/diqtbs6ve/image/upload/v1744272213/oifq3c5fzca7mhy2hydb.jpg";

  static isDefaultAvatar(url) {
    return url == this.defaultAvatar;
  }

  static async deleteMultipleImagesFromCloudinary(secureUrls) {
    if (!Array.isArray(secureUrls) || secureUrls.length === 0) {
      return [];
    }

    try {
      const urlsToDelete = secureUrls.filter(url => !this.isDefaultAvatar(url));

      if (urlsToDelete.length === 0) {
        return [];
      }

      const deletePromises = urlsToDelete.map(secureUrl =>
        this.deleteImageOnCloudinary(secureUrl)
      );

      const settled = await Promise.allSettled(deletePromises);
      return settled.map(s => (s.status === "fulfilled" ? s.value : { result: "error" }));
    } catch (error) {
      console.error("Error deleting multiple images (bỏ qua):", error?.message || error);
      return [];
    }
  }

  static uploadAudioToCloudinary(audio_file) {
    if (UPLOAD_DRIVER === "local") {
      return this._saveLocalFile(audio_file, "care_history_audio", { fallbackExt: "mp3" });
    }
    return new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: "video",
          folder: "care_history_audio",
        },
        (error, result) => {
          if (error) return reject(error);
          resolve(result);
        }
      );

      streamifier.createReadStream(audio_file.buffer).pipe(stream);
    });
  }

  static deleteAudioOnCloudinary(secureUrl) {
    if (this._isLocalUploadUrl(secureUrl)) {
      return this._deleteLocalFile(secureUrl);
    }
    const parts = secureUrl.split("/");
    const fileNameWithExt = parts.pop();
    const folder = parts.pop();
    const publicId = `${folder}/${fileNameWithExt.split(".")[0]}`;

    console.log("Deleting audio file with public ID:", publicId);

    return new Promise((resolve) => {
      cloudinary.uploader.destroy(
        publicId,
        { resource_type: "raw" },
        (error, result) => {
          if (error) {
            console.error("❌ Error deleting audio (bỏ qua):", error?.message || error);
            resolve({ result: "error" });
          } else {
            console.log("✅ Delete result:", result);
            resolve(result);
          }
        }
      );
    });
  }

  static generateReferralCode(length = 6) {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let code = "";
    for (let i = 0; i < length; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }
  static async generateUniqueReferralCode(UserModel, maxAttempts = 10) {
    let referralCode;
    let isUnique = false;
    let attempts = 0;

    while (!isUnique && attempts < maxAttempts) {
      referralCode = this.generateReferralCode();
      const existingCode = await UserModel.findOne({
        where: { referral_code: referralCode },
      });
      if (!existingCode) {
        isUnique = true;
      }
      attempts++;
    }

    if (!isUnique) {
      throw new Error(
        "Không thể tạo mã giới thiệu duy nhất. Vui lòng thử lại."
      );
    }

    return referralCode;
  }

  static generateRandomNumberString(length) {
    let result = '';
    const characters = '0123456789';
    const charactersLength = characters.length;
    for (let i = 0; i < length; i++) {
      result += characters.charAt(Math.floor(Math.random() * charactersLength));
    }
    return result;
  }
}
export default Common;
