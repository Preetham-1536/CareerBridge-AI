
const path = require("path");
const sharp = require("sharp");
const { createCanvas } = require("@napi-rs/canvas");
const { getDocument } = require(
    "pdfjs-dist/legacy/build/pdf.mjs"
);

async function extractResumePhoto(file, vision) {
    if (vision?.photoPresent !== true || !vision.photoBox) {
        return null;
    }

    const box = vision.photoBox;
    const { x, y, width, height } = box;

    if (![x, y, width, height].every(Number.isFinite)) {
        return null;
    }

    if (
        x < 0 || y < 0 ||
        width <= 0 || height <= 0 ||
        x + width > 1 || y + height > 1
    ) {
        return null;
    }

    const ext = path.extname(
        file.originalname || ""
    ).toLowerCase();

    let imageBuffer;
    let pdf;

    try {
        if (ext === ".pdf") {
            pdf = await getDocument({
                data: new Uint8Array(file.buffer),
                isEvalSupported: false
            }).promise;

            const pageNumber = Number(box.page);

            if (
                !Number.isInteger(pageNumber) ||
                pageNumber < 1 ||
                pageNumber > pdf.numPages
            ) {
                return null;
            }

            const page = await pdf.getPage(pageNumber);
            const original = page.getViewport({ scale: 1 });

            const scale = Math.min(
                2,
                2400 / Math.max(original.width, original.height)
            );

            const viewport = page.getViewport({ scale });

            const canvas = createCanvas(
                Math.ceil(viewport.width),
                Math.ceil(viewport.height)
            );

            await page.render({
                canvasContext: canvas.getContext("2d"),
                viewport
            }).promise;

            imageBuffer = canvas.toBuffer("image/png");

            page.cleanup();

        } else if (
            [".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"]
                .includes(ext)
        ) {
            imageBuffer = await sharp(file.buffer, {
                limitInputPixels: 25000000
            })
                .rotate()
                .resize({
                    width: 2400,
                    height: 3200,
                    fit: "inside",
                    withoutEnlargement: true
                })
                .png()
                .toBuffer();

        } else {
            return null;
        }

        const metadata = await sharp(imageBuffer).metadata();

        const left = Math.floor(x * metadata.width);
        const top = Math.floor(y * metadata.height);

        const cropWidth = Math.min(
            Math.floor(width * metadata.width),
            metadata.width - left
        );

        const cropHeight = Math.min(
            Math.floor(height * metadata.height),
            metadata.height - top
        );

        if (cropWidth < 20 || cropHeight < 20) {
            return null;
        }

        const photo = await sharp(imageBuffer)
            .extract({
                left,
                top,
                width: cropWidth,
                height: cropHeight
            })
            .resize({
                width: 400,
                height: 500,
                fit: "inside",
                withoutEnlargement: true
            })
            .jpeg({ quality: 90 })
            .toBuffer();

        return "data:image/jpeg;base64," +
            photo.toString("base64");

    } finally {
        if (pdf) await pdf.destroy();
    }
}

module.exports = { extractResumePhoto };
