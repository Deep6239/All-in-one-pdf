const { PDFDocument, rgb, degrees, StandardFonts } = require("pdf-lib");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const pdfParse = require("pdf-parse");
const { Document, Packer, Paragraph, TextRun } = require("docx");
const sharp = require("sharp");
const { execFileSync } = require("child_process");
const archiver = require("archiver");

const uploadDir = process.env.UPLOAD_DIR || "./uploads";

// ===== System Tool Detection =====

function getGhostscriptCommand() {
    // Try PATH first
    const pathCommands =
        process.platform === "win32"
            ? ["gswin64c", "gswin32c", "gs"]
            : ["gs"];
    for (const cmd of pathCommands) {
        try {
            execFileSync(cmd, ["--version"], { stdio: "pipe" });
            return cmd;
        } catch {
            /* not available */
        }
    }

    // Search common Windows install locations
    if (process.platform === "win32") {
        const gsDir = "C:\\Program Files\\gs";
        try {
            if (fs.existsSync(gsDir)) {
                const versions = fs.readdirSync(gsDir);
                for (const ver of versions.sort().reverse()) {
                    const gsPath = path.join(gsDir, ver, "bin", "gswin64c.exe");
                    if (fs.existsSync(gsPath)) {
                        try {
                            execFileSync(gsPath, ["--version"], { stdio: "pipe" });
                            return gsPath;
                        } catch { /* skip */ }
                    }
                }
            }
        } catch { /* skip */ }
    }

    return null;
}

function getQpdfCommand() {
    // Try PATH first
    try {
        execFileSync("qpdf", ["--version"], { stdio: "pipe" });
        return "qpdf";
    } catch {
        /* not available */
    }

    // Search common Windows install locations
    if (process.platform === "win32") {
        const programFiles = "C:\\Program Files";
        try {
            const entries = fs.readdirSync(programFiles);
            for (const entry of entries) {
                if (entry.toLowerCase().startsWith("qpdf")) {
                    const qpdfPath = path.join(programFiles, entry, "bin", "qpdf.exe");
                    if (fs.existsSync(qpdfPath)) {
                        try {
                            execFileSync(qpdfPath, ["--version"], { stdio: "pipe" });
                            return qpdfPath;
                        } catch { /* skip */ }
                    }
                }
            }
        } catch { /* skip */ }
    }

    return null;
}

// ===== Helpers =====

/**
 * Save a PDFDocument to disk and return file info.
 */
async function savePDF(pdfDoc, originalName, suffix = "processed") {
    const pdfBytes = await pdfDoc.save();
    const filename = `${uuidv4()}-${suffix}.pdf`;
    const filepath = path.join(uploadDir, filename);
    fs.writeFileSync(filepath, pdfBytes);

    return {
        originalName: `${path.basename(originalName, ".pdf")}-${suffix}.pdf`,
        filename,
        path: filepath,
        size: pdfBytes.length,
        mimetype: "application/pdf",
    };
}

/**
 * Wrap text to fit within a given width.
 */
function wrapText(text, font, fontSize, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let currentLine = "";

    for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const testWidth = font.widthOfTextAtSize(testLine, fontSize);

        if (testWidth > maxWidth && currentLine) {
            lines.push(currentLine);
            currentLine = word;
        } else {
            currentLine = testLine;
        }
    }

    if (currentLine) {
        lines.push(currentLine);
    }

    return lines.length > 0 ? lines : [""];
}

/**
 * Parse markup text for **bold**, *italic*, __underline__
 */
function parseMarkupText(text) {
    const segments = [];
    // Match **bold**, *italic*, __underline__ — bold must be checked before italic
    const regex = /(\*\*(.+?)\*\*|__(.+?)__|(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*))/g;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(text)) !== null) {
        // Add text before the match
        if (match.index > lastIndex) {
            segments.push({
                text: text.slice(lastIndex, match.index),
                bold: false,
                italic: false,
                underline: false,
            });
        }

        if (match[2]) {
            // **bold**
            segments.push({ text: match[2], bold: true, italic: false, underline: false });
        } else if (match[3]) {
            // __underline__
            segments.push({ text: match[3], bold: false, italic: false, underline: true });
        } else if (match[4]) {
            // *italic*
            segments.push({ text: match[4], bold: false, italic: true, underline: false });
        }

        lastIndex = regex.lastIndex;
    }

    // Add remaining text
    if (lastIndex < text.length) {
        segments.push({
            text: text.slice(lastIndex),
            bold: false,
            italic: false,
            underline: false,
        });
    }

    return segments.length > 0
        ? segments
        : [{ text, bold: false, italic: false, underline: false }];
}

function escapeXml(unsafe) {
    return unsafe.replace(/[<>&"']/g, (c) => {
        switch (c) {
            case "<": return "&lt;";
            case ">": return "&gt;";
            case "&": return "&amp;";
            case '"': return "&quot;";
            case "'": return "&apos;";
            default: return c;
        }
    });
}

// ===== PDF Operations =====

/**
 * MERGE: Combine multiple PDFs into one.
 */
async function mergePDFs(inputPaths) {
    const mergedPdf = await PDFDocument.create();

    for (const filePath of inputPaths) {
        const pdfBytes = fs.readFileSync(filePath);
        const pdf = await PDFDocument.load(pdfBytes);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
    }

    return savePDF(mergedPdf, "merged", "merged");
}

/**
 * SPLIT: Extract specific pages from a PDF.
 */
async function splitPDF(inputPath, options = {}) {
    const pdfBytes = fs.readFileSync(inputPath);
    const pdf = await PDFDocument.load(pdfBytes);
    const totalPages = pdf.getPageCount();

    let pageIndices = options.pages;

    if (!pageIndices || pageIndices === "all") {
        pageIndices = Array.from({ length: totalPages }, (_, i) => i);
    }

    pageIndices = pageIndices.filter((i) => i >= 0 && i < totalPages);

    if (pageIndices.length === 0) {
        throw new Error("No valid pages to extract");
    }

    const newPdf = await PDFDocument.create();
    const copiedPages = await newPdf.copyPages(pdf, pageIndices);
    copiedPages.forEach((page) => newPdf.addPage(page));

    return savePDF(
        newPdf,
        path.basename(inputPath),
        `split-pages-${pageIndices.join("-")}`
    );
}

/**
 * COMPRESS: Reduce PDF size.
 * Uses Ghostscript if available for real compression, falls back to pdf-lib.
 */
async function compressPDF(inputPath, options = {}) {
    const level = options.level || "medium";
    const originalSize = fs.statSync(inputPath).size;

    const gsCmd = getGhostscriptCommand();

    if (gsCmd) {
        const qualityMap = {
            low: "/screen",     // 72 dpi — smallest
            medium: "/ebook",   // 150 dpi — good balance
            high: "/printer",   // 300 dpi — high quality
        };
        const quality = qualityMap[level] || "/ebook";

        const filename = `${uuidv4()}-compressed.pdf`;
        const filepath = path.join(uploadDir, filename);

        try {
            execFileSync(
                gsCmd,
                [
                    "-sDEVICE=pdfwrite",
                    "-dCompatibilityLevel=1.4",
                    `-dPDFSETTINGS=${quality}`,
                    "-dNOPAUSE",
                    "-dBATCH",
                    "-dQUIET",
                    `-sOutputFile=${filepath}`,
                    inputPath,
                ],
                { stdio: "pipe", timeout: 120000 }
            );

            const compressedSize = fs.statSync(filepath).size;

            return {
                originalName: `${path.basename(inputPath, ".pdf")}-compressed.pdf`,
                filename,
                path: filepath,
                size: compressedSize,
                mimetype: "application/pdf",
                meta: {
                    originalSize,
                    compressedSize,
                    reduction: Math.round((1 - compressedSize / originalSize) * 100),
                },
            };
        } catch (err) {
            if (fs.existsSync(filepath)) fs.unlinkSync(filepath);
            // Fall through to pdf-lib fallback
        }
    }

    // Fallback: pdf-lib basic compression
    const pdfBytes = fs.readFileSync(inputPath);
    const pdf = await PDFDocument.load(pdfBytes);

    const compressedBytes = await pdf.save({
        useObjectStreams: true,
        addDefaultPage: false,
        objectsPerTick: 50,
    });

    const filename = `${uuidv4()}-compressed.pdf`;
    const filepath = path.join(uploadDir, filename);
    fs.writeFileSync(filepath, compressedBytes);

    const compressedSize = compressedBytes.length;

    return {
        originalName: `${path.basename(inputPath, ".pdf")}-compressed.pdf`,
        filename,
        path: filepath,
        size: compressedSize,
        mimetype: "application/pdf",
        meta: {
            originalSize,
            compressedSize,
            reduction: Math.round((1 - compressedSize / originalSize) * 100),
        },
    };
}

/**
 * ROTATE: Rotate pages in a PDF.
 */
async function rotatePDF(inputPath, options = {}) {
    const pdfBytes = fs.readFileSync(inputPath);
    const pdf = await PDFDocument.load(pdfBytes);
    const angle = options.angle || 90;
    const pages = pdf.getPages();

    const pageIndices = options.pages || pages.map((_, i) => i);

    pageIndices.forEach((index) => {
        if (index >= 0 && index < pages.length) {
            const page = pages[index];
            const currentRotation = page.getRotation().angle;
            page.setRotation(degrees(currentRotation + angle));
        }
    });

    return savePDF(pdf, path.basename(inputPath), "rotated");
}

/**
 * LOCK: Add password protection using qpdf.
 */
async function lockPDF(inputPath, options = {}) {
    const userPassword = options.userPassword || options.password || "";
    const ownerPassword = options.ownerPassword || userPassword;

    if (!userPassword) {
        throw new Error("Password is required to lock the PDF");
    }

    const qpdfCmd = getQpdfCommand();
    if (!qpdfCmd) {
        throw new Error(
            "qpdf is required for PDF encryption. Install it:\n" +
            "• Windows: choco install qpdf\n" +
            "• Linux: sudo apt install qpdf\n" +
            "• macOS: brew install qpdf"
        );
    }

    const filename = `${uuidv4()}-locked.pdf`;
    const filepath = path.join(uploadDir, filename);

    try {
        execFileSync(
            qpdfCmd,
            [
                "--encrypt",
                userPassword,
                ownerPassword,
                "256",
                "--",
                inputPath,
                filepath,
            ],
            { stdio: "pipe", timeout: 60000 }
        );
    } catch (err) {
        throw new Error("Failed to encrypt PDF. " + (err.message || ""));
    }

    const size = fs.statSync(filepath).size;

    return {
        originalName: `${path.basename(inputPath, ".pdf")}-locked.pdf`,
        filename,
        path: filepath,
        size,
        mimetype: "application/pdf",
    };
}

/**
 * UNLOCK: Remove password from a PDF using qpdf.
 */
async function unlockPDF(inputPath, options = {}) {
    const password = options.password || "";

    if (!password) {
        throw new Error("Password is required to unlock the PDF");
    }

    const qpdfCmd = getQpdfCommand();
    if (!qpdfCmd) {
        throw new Error(
            "qpdf is required for PDF decryption. Install it:\n" +
            "• Windows: choco install qpdf\n" +
            "• Linux: sudo apt install qpdf\n" +
            "• macOS: brew install qpdf"
        );
    }

    const filename = `${uuidv4()}-unlocked.pdf`;
    const filepath = path.join(uploadDir, filename);

    try {
        execFileSync(
            qpdfCmd,
            [
                `--password=${password}`,
                "--decrypt",
                inputPath,
                filepath,
            ],
            { stdio: "pipe", timeout: 60000 }
        );
    } catch (err) {
        throw new Error(
            "Failed to unlock PDF. Please check your password and try again."
        );
    }

    const size = fs.statSync(filepath).size;

    return {
        originalName: `${path.basename(inputPath, ".pdf")}-unlocked.pdf`,
        filename,
        path: filepath,
        size,
        mimetype: "application/pdf",
    };
}

/**
 * WATERMARK: Add text watermark to all pages.
 */
async function watermarkPDF(inputPath, options = {}) {
    const pdfBytes = fs.readFileSync(inputPath);
    const pdf = await PDFDocument.load(pdfBytes);
    const pages = pdf.getPages();

    const text = options.text || "WATERMARK";
    const opacity = options.opacity || 0.3;
    const fontSize = options.fontSize || 50;
    const color = options.color || { r: 0.5, g: 0.5, b: 0.5 };

    const font = await pdf.embedFont(StandardFonts.HelveticaBold);

    pages.forEach((page) => {
        const { width, height } = page.getSize();
        const textWidth = font.widthOfTextAtSize(text, fontSize);

        page.drawText(text, {
            x: (width - textWidth) / 2,
            y: height / 2,
            size: fontSize,
            font,
            color: rgb(color.r, color.g, color.b),
            opacity,
            rotate: degrees(45),
        });
    });

    return savePDF(pdf, path.basename(inputPath), "watermarked");
}

/**
 * REARRANGE: Reorder pages in a PDF.
 * options.type = "reverse" or "custom"
 * options.order = [2, 0, 1, 3] (new order of page indices) for custom
 */
async function rearrangePDF(inputPath, options = {}) {
    const pdfBytes = fs.readFileSync(inputPath);
    const pdf = await PDFDocument.load(pdfBytes);
    const totalPages = pdf.getPageCount();

    let order = [];
    const type = options.type || "reverse";

    if (type === "reverse") {
        order = Array.from({ length: totalPages }, (_, i) => totalPages - 1 - i);
    } else if ((type === "custom" || type === "drag") && options.order) {
        order = options.order;
    } else {
        order = Array.from({ length: totalPages }, (_, i) => totalPages - 1 - i);
    }

    // Validate
    order = order.filter((i) => i >= 0 && i < totalPages);

    if (order.length === 0) {
        throw new Error("No valid page order provided");
    }

    const newPdf = await PDFDocument.create();
    const copiedPages = await newPdf.copyPages(pdf, order);
    copiedPages.forEach((page) => newPdf.addPage(page));

    return savePDF(newPdf, path.basename(inputPath), "rearranged");
}

/**
 * CREATE: Create a new PDF with rich text content.
 * Supports **bold**, *italic*, __underline__ markup
 * options.textSize, options.textColor (hex)
 */
async function createPDF(options = {}) {
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);
    const italicFont = await pdf.embedFont(StandardFonts.HelveticaOblique);
    const boldItalicFont = await pdf.embedFont(StandardFonts.HelveticaBoldOblique);

    const title = options.title || "New Document";
    const contents = Array.isArray(options.content)
        ? options.content
        : [options.content || "Empty document"];
    const textSize = options.textSize || 12;

    // Parse hex color (default dark gray)
    const textColor = options.textColor || "#333333";
    const colorR = parseInt(textColor.slice(1, 3), 16) / 255;
    const colorG = parseInt(textColor.slice(3, 5), 16) / 255;
    const colorB = parseInt(textColor.slice(5, 7), 16) / 255;

    for (const content of contents) {
        let page = pdf.addPage([595.28, 841.89]); // A4
        const { width, height } = page.getSize();

        // Draw title
        page.drawText(title, {
            x: 50,
            y: height - 60,
            size: 24,
            font: boldFont,
            color: rgb(0.1, 0.1, 0.1),
        });

        // Draw line under title
        page.drawLine({
            start: { x: 50, y: height - 70 },
            end: { x: width - 50, y: height - 70 },
            thickness: 1,
            color: rgb(0.7, 0.7, 0.7),
        });

        // Parse content line by line
        const lines = content.split("\n");
        let yPos = height - 100;

        for (const line of lines) {
            if (yPos < 60) {
                // Add new page
                page = pdf.addPage([595.28, 841.89]);
                yPos = page.getSize().height - 60;
            }

            if (line.trim() === "") {
                yPos -= textSize + 6;
                continue;
            }

            const segments = parseMarkupText(line);

            let xPos = 50;
            for (const segment of segments) {
                let currentFont = font;
                if (segment.bold && segment.italic) currentFont = boldItalicFont;
                else if (segment.bold) currentFont = boldFont;
                else if (segment.italic) currentFont = italicFont;

                const wrappedLines = wrapText(
                    segment.text,
                    currentFont,
                    textSize,
                    width - 100
                );

                for (const wrappedLine of wrappedLines) {
                    if (yPos < 60) {
                        page = pdf.addPage([595.28, 841.89]);
                        yPos = page.getSize().height - 60;
                        xPos = 50;
                    }

                    page.drawText(wrappedLine, {
                        x: 50,
                        y: yPos,
                        size: textSize,
                        font: currentFont,
                        color: rgb(colorR, colorG, colorB),
                    });

                    // Draw underline if needed
                    if (segment.underline) {
                        const tw = currentFont.widthOfTextAtSize(wrappedLine, textSize);
                        page.drawLine({
                            start: { x: 50, y: yPos - 2 },
                            end: { x: 50 + tw, y: yPos - 2 },
                            thickness: 0.5,
                            color: rgb(colorR, colorG, colorB),
                        });
                    }

                    yPos -= textSize + 6;
                }
            }
        }
    }

    // Set metadata
    pdf.setTitle(title);
    pdf.setCreator("PDF Master");
    pdf.setCreationDate(new Date());

    return savePDF(pdf, title, "created");
}

/**
 * IMAGE TO PDF: Convert images to PDF.
 * Handles PNG, JPG, and converts other formats via sharp.
 */
async function imageToPDF(inputPaths, options = {}) {
    const pdf = await PDFDocument.create();

    let paths = [...inputPaths];
    if (options.order && Array.isArray(options.order)) {
        paths = options.order.map((i) => inputPaths[i]).filter((p) => p);
    }

    for (const imagePath of paths) {
        let imageBytes = fs.readFileSync(imagePath);
        const ext = path.extname(imagePath).toLowerCase();
        let image;

        // Convert unsupported formats to PNG via sharp
        if (![".png", ".jpg", ".jpeg"].includes(ext)) {
            try {
                imageBytes = await sharp(imageBytes).png().toBuffer();
            } catch {
                continue; // Skip if conversion fails
            }
        }

        try {
            if (ext === ".jpg" || ext === ".jpeg") {
                image = await pdf.embedJpg(imageBytes);
            } else {
                image = await pdf.embedPng(imageBytes);
            }
        } catch {
            // If embedding fails, try converting to PNG first
            try {
                const pngBytes = await sharp(imageBytes).png().toBuffer();
                image = await pdf.embedPng(pngBytes);
            } catch {
                continue; // Skip unsupported images
            }
        }

        // Scale to fit A4 page while maintaining aspect ratio
        const { width: imgWidth, height: imgHeight } = image;
        const pageWidth = 595.28;
        const pageHeight = 841.89;
        const margin = 40;

        const maxW = pageWidth - 2 * margin;
        const maxH = pageHeight - 2 * margin;

        const scale = Math.min(maxW / imgWidth, maxH / imgHeight, 1);
        const scaledWidth = imgWidth * scale;
        const scaledHeight = imgHeight * scale;

        const page = pdf.addPage([pageWidth, pageHeight]);
        page.drawImage(image, {
            x: (pageWidth - scaledWidth) / 2,
            y: (pageHeight - scaledHeight) / 2,
            width: scaledWidth,
            height: scaledHeight,
        });
    }

    if (pdf.getPageCount() === 0) {
        throw new Error("No valid images could be processed");
    }

    return savePDF(pdf, "images", "converted");
}

/**
 * CONVERT: Convert PDF to other formats.
 * - DOCX: Extracts text via pdf-parse
 * - JPG: Uses Ghostscript for real rendering
 */
async function convertPDF(inputPath, options = {}) {
    const pdfBytes = fs.readFileSync(inputPath);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const format = (options.format || "docx").toLowerCase();
    const basename = path.basename(inputPath, path.extname(inputPath));

    if (format === "pdf") {
        throw new Error("Converting PDF to PDF is not supported");
    }

    if (format === "docx") {
        const textData = await pdfParse(pdfBytes);
        const extractedText = (textData.text || "").trim();

        const lines = extractedText
            .split(/\r?\n/)
            .map((line) => line.trim())
            .filter((line) => line.length > 0)
            .slice(0, 2000);

        const paragraphs = lines.length
            ? lines.map(
                  (line) =>
                      new Paragraph({ children: [new TextRun(line)] })
              )
            : [
                  new Paragraph({
                      children: [new TextRun("Converted from PDF")],
                  }),
              ];

        const doc = new Document({ sections: [{ children: paragraphs }] });
        const docBuffer = await Packer.toBuffer(doc);
        const filename = `${uuidv4()}-converted.docx`;
        const filepath = path.join(uploadDir, filename);
        fs.writeFileSync(filepath, docBuffer);

        return {
            originalName: `${basename}-converted.docx`,
            filename,
            path: filepath,
            size: docBuffer.length,
            mimetype:
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        };
    }

    if (format === "jpg" || format === "jpeg") {
        const gsCmd = getGhostscriptCommand();

        if (gsCmd) {
            const totalPages = pdfDoc.getPageCount();
            const sessionId = uuidv4();
            const outputPattern = path.join(
                uploadDir,
                `${sessionId}-page%d.jpg`
            );

            execFileSync(
                gsCmd,
                [
                    "-dNOPAUSE",
                    "-dBATCH",
                    "-dQUIET",
                    "-sDEVICE=jpeg",
                    "-r150",
                    "-dJPEGQ=85",
                    `-sOutputFile=${outputPattern}`,
                    inputPath,
                ],
                { stdio: "pipe", timeout: 120000 }
            );

            // Collect generated images
            const imageFiles = [];
            for (let i = 1; i <= totalPages; i++) {
                const imgPath = path.join(
                    uploadDir,
                    `${sessionId}-page${i}.jpg`
                );
                if (fs.existsSync(imgPath)) {
                    imageFiles.push(imgPath);
                }
            }

            if (imageFiles.length === 0) {
                throw new Error("No images were generated from the PDF");
            }

            if (imageFiles.length === 1) {
                const filename = `${uuidv4()}-converted.jpg`;
                const filepath = path.join(uploadDir, filename);
                fs.renameSync(imageFiles[0], filepath);

                return {
                    originalName: `${basename}-converted.jpg`,
                    filename,
                    path: filepath,
                    size: fs.statSync(filepath).size,
                    mimetype: "image/jpeg",
                };
            }

            // Multiple pages — create a zip
            const filename = `${uuidv4()}-converted.zip`;
            const filepath = path.join(uploadDir, filename);

            await new Promise((resolve, reject) => {
                const output = fs.createWriteStream(filepath);
                const archive = archiver("zip", { zlib: { level: 9 } });
                output.on("close", resolve);
                archive.on("error", reject);
                archive.pipe(output);

                imageFiles.forEach((imgPath, i) => {
                    archive.file(imgPath, { name: `page-${i + 1}.jpg` });
                });

                archive.finalize();
            });

            // Clean up individual images
            imageFiles.forEach((p) => {
                try {
                    fs.unlinkSync(p);
                } catch {
                    /* ignore */
                }
            });

            return {
                originalName: `${basename}-pages.zip`,
                filename,
                path: filepath,
                size: fs.statSync(filepath).size,
                mimetype: "application/zip",
            };
        }

        // Fallback: no Ghostscript — generate simple page images with sharp
        const totalPages = pdfDoc.getPageCount();
        const textData = await pdfParse(pdfBytes);
        const extractedText = (textData.text || "").trim();
        const textPerPage = Math.ceil(extractedText.length / totalPages);
        const images = [];

        for (let i = 0; i < totalPages; i++) {
            const pageText = extractedText
                .slice(i * textPerPage, (i + 1) * textPerPage)
                .slice(0, 300);
            const safeText = escapeXml(pageText).replace(/\n/g, "  ");

            const svg = `<svg width="595" height="842" xmlns="http://www.w3.org/2000/svg">
  <rect width="595" height="842" fill="#ffffff" />
  <rect x="20" y="20" width="555" height="802" fill="none" stroke="#e0e0e0" stroke-width="1"/>
  <text x="50" y="60" font-family="Arial" font-size="20" fill="#333333" font-weight="bold">Page ${i + 1}</text>
  <line x1="50" y1="70" x2="545" y2="70" stroke="#cccccc" stroke-width="1"/>
  <foreignObject x="50" y="80" width="495" height="700">
    <div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Arial;font-size:12px;color:#444;word-wrap:break-word;overflow:hidden;height:700px;">
      ${safeText}
    </div>
  </foreignObject>
</svg>`;

            const imageBuffer = await sharp(Buffer.from(svg))
                .jpeg({ quality: 85 })
                .toBuffer();
            images.push(imageBuffer);
        }

        if (images.length === 1) {
            const filename = `${uuidv4()}-converted.jpg`;
            const filepath = path.join(uploadDir, filename);
            fs.writeFileSync(filepath, images[0]);

            return {
                originalName: `${basename}-converted.jpg`,
                filename,
                path: filepath,
                size: images[0].length,
                mimetype: "image/jpeg",
            };
        }

        // Multiple pages — zip
        const filename = `${uuidv4()}-converted.zip`;
        const filepath = path.join(uploadDir, filename);

        await new Promise((resolve, reject) => {
            const output = fs.createWriteStream(filepath);
            const archive = archiver("zip", { zlib: { level: 9 } });
            output.on("close", resolve);
            archive.on("error", reject);
            archive.pipe(output);

            images.forEach((buf, i) => {
                archive.append(buf, { name: `page-${i + 1}.jpg` });
            });

            archive.finalize();
        });

        return {
            originalName: `${basename}-pages.zip`,
            filename,
            path: filepath,
            size: fs.statSync(filepath).size,
            mimetype: "application/zip",
        };
    }

    throw new Error(`Unsupported conversion format: ${format}`);
}

/**
 * GET PAGE COUNT: Return the number of pages in a PDF.
 */
async function getPageCount(inputPath) {
    const pdfBytes = fs.readFileSync(inputPath);
    const pdf = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    return pdf.getPageCount();
}

/**
 * RENDER PAGE THUMBNAIL: Render a single page of a PDF as a JPEG image.
 * Uses Ghostscript if available, otherwise creates a styled SVG placeholder.
 * @param {string} inputPath - Path to the PDF file
 * @param {number} pageIndex - 0-based page index
 * @param {number} width - Desired thumbnail width in pixels (default 200)
 * @returns {Buffer} JPEG image buffer
 */
async function renderPageThumbnail(inputPath, pageIndex = 0, width = 200) {
    const pdfBytes = fs.readFileSync(inputPath);
    const pdf = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
    const totalPages = pdf.getPageCount();

    if (pageIndex < 0 || pageIndex >= totalPages) {
        throw new Error(`Page index ${pageIndex} is out of range (0-${totalPages - 1})`);
    }

    const gsCmd = getGhostscriptCommand();

    if (gsCmd) {
        // Use Ghostscript for high-quality rendering
        const tempFilename = `thumb-${uuidv4()}.jpg`;
        const tempPath = path.join(uploadDir, tempFilename);
        const dpi = Math.round((width / 595) * 150); // Scale DPI relative to A4 width

        try {
            execFileSync(
                gsCmd,
                [
                    "-dNOPAUSE",
                    "-dBATCH",
                    "-dQUIET",
                    "-sDEVICE=jpeg",
                    `-r${Math.max(dpi, 72)}`,
                    "-dJPEGQ=80",
                    `-dFirstPage=${pageIndex + 1}`,
                    `-dLastPage=${pageIndex + 1}`,
                    `-sOutputFile=${tempPath}`,
                    inputPath,
                ],
                { stdio: "pipe", timeout: 30000 }
            );

            if (fs.existsSync(tempPath)) {
                const imageBuffer = await sharp(tempPath)
                    .resize(width)
                    .jpeg({ quality: 80 })
                    .toBuffer();

                // Clean up temp file
                try { fs.unlinkSync(tempPath); } catch { /* ignore */ }
                return imageBuffer;
            }
        } catch {
            // Clean up on failure
            try { if (fs.existsSync(tempPath)) fs.unlinkSync(tempPath); } catch { /* ignore */ }
            // Fall through to SVG fallback
        }
    }

    // Fallback: Create a styled SVG placeholder with page number and text excerpt
    let pageText = "";
    try {
        // Extract a single page PDF for text parsing
        const singlePagePdf = await PDFDocument.create();
        const [copiedPage] = await singlePagePdf.copyPages(pdf, [pageIndex]);
        singlePagePdf.addPage(copiedPage);
        const singlePageBytes = await singlePagePdf.save();
        const textData = await pdfParse(Buffer.from(singlePageBytes));
        pageText = (textData.text || "").trim().slice(0, 120);
    } catch { /* ignore text extraction errors */ }

    const safeText = escapeXml(pageText).replace(/\n/g, " ");
    const height = Math.round(width * 1.414); // A4 ratio

    const svg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#ffffff;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#f8f9fa;stop-opacity:1" />
    </linearGradient>
  </defs>
  <rect width="${width}" height="${height}" fill="url(#bg)" />
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" fill="none" stroke="#dee2e6" stroke-width="1" rx="2"/>
  <line x1="12" y1="28" x2="${width - 12}" y2="28" stroke="#e9ecef" stroke-width="0.5"/>
  <text x="12" y="20" font-family="Arial, sans-serif" font-size="10" fill="#495057" font-weight="bold">Page ${pageIndex + 1}</text>
  <foreignObject x="10" y="34" width="${width - 20}" height="${height - 44}">
    <div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Arial,sans-serif;font-size:7px;color:#6c757d;word-wrap:break-word;overflow:hidden;height:${height - 44}px;line-height:1.3;">
      ${safeText || "(Page content)"}
    </div>
  </foreignObject>
</svg>`;

    const imageBuffer = await sharp(Buffer.from(svg))
        .resize(width)
        .jpeg({ quality: 80 })
        .toBuffer();

    return imageBuffer;
}

module.exports = {
    mergePDFs,
    splitPDF,
    compressPDF,
    rotatePDF,
    lockPDF,
    unlockPDF,
    watermarkPDF,
    rearrangePDF,
    createPDF,
    imageToPDF,
    convertPDF,
    getPageCount,
    renderPageThumbnail,
};
