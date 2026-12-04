import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, getClientIp } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

const ALLOWED_DOC_TYPES = [
  "NATIONAL_ID",
  "KEBELE_ID",
  "PASSPORT",
  "BUSINESS_LICENSE",
];

function detectImageMimeByMagicBytes(buf: Buffer): string | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

export async function GET() {
  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = await prisma.verificationDoc.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ docs });
}

export async function POST(req: Request) {
  try {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const docType = String(formData.get("docType") || "").trim();
    const docNumber = String(formData.get("docNumber") || "").trim();
    const guarantorName = String(formData.get("guarantorName") || "").trim();
    const guarantorPhone = String(formData.get("guarantorPhone") || "").trim();
    const consentGiven = formData.get("consentGiven") === "true";
    const file = formData.get("file");

    if (!ALLOWED_DOC_TYPES.includes(docType)) {
      return NextResponse.json(
        { error: "Invalid document type selected." },
        { status: 400 }
      );
    }

    if (!docNumber || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Document number and ID/License photo are required." },
        { status: 400 }
      );
    }

    if (!consentGiven) {
      return NextResponse.json(
        {
          error:
            "Explicit verification consent is required before uploading identity documents.",
        },
        { status: 400 }
      );
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image size must be less than 2MB." },
        { status: 400 }
      );
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const detectedMime = detectImageMimeByMagicBytes(bytes);

    if (!detectedMime) {
      return NextResponse.json(
        {
          error:
            "Invalid image file signature. Only authentic JPG, PNG, or WEBP images are accepted.",
        },
        { status: 400 }
      );
    }

    const base64 = bytes.toString("base64");
    const dataUrl = `data:${detectedMime};base64,${base64}`;

    const doc = await prisma.verificationDoc.create({
      data: {
        userId: user.id,
        docType,
        docNumber,
        docImageUrl: dataUrl,
        mimeType: detectedMime,
        fileSize: bytes.length,
        guarantorName: guarantorName || null,
        guarantorPhone: guarantorPhone || null,
        consentGiven: true,
      },
    });

    await recordAuditLog({
      actorId: user.id,
      action: "VERIFICATION_DOC_UPLOADED",
      targetType: "VerificationDoc",
      targetId: doc.id,
      metadata: { docType, mimeType: detectedMime, fileSize: bytes.length },
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ doc }, { status: 201 });
  } catch (error) {
    console.error("Verify upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload verification document." },
      { status: 500 }
    );
  }
}
