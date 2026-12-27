import { BASE_URL } from "./baseurl";

// uploads are stored as a path on the backend, everything else is a full address
export const getPhotoSrc = (photoUrl) =>
    /^\/(?!\/)/.test(photoUrl || "") ? BASE_URL + photoUrl : photoUrl || "";

// lets a profile save tell that the photo changed after it was sent
let photoChangeCount = 0;
export const getPhotoChangeCount = () => photoChangeCount;
export const countPhotoChange = () => { photoChangeCount += 1; };

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PICKED_BYTES = 30 * 1024 * 1024; // it is shrunk before the upload
const MAX_SIDE = 640;
const UNUSABLE = "This file isn't a usable image. Use a JPEG, PNG or WebP photo";

// the picked file as a small square JPEG, cropped from the centre
export const preparePhoto = async (file) => {
    if (!PHOTO_TYPES.includes(file.type)) throw new Error(UNUSABLE);
    if (file.size > MAX_PICKED_BYTES) throw new Error("This photo is too large. Choose one under 30 MB");

    let bitmap;
    try {
        bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
        throw new Error(UNUSABLE);
    }
    try {
        const side = Math.min(bitmap.width, bitmap.height);
        const size = Math.min(side, MAX_SIDE);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const context = canvas.getContext("2d");
        context.fillStyle = "#fff"; // JPEG has no transparency
        context.fillRect(0, 0, size, size);
        context.imageSmoothingQuality = "high";
        context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
        if (!blob) throw new Error(UNUSABLE);
        return blob;
    } finally {
        bitmap.close();
    }
};
