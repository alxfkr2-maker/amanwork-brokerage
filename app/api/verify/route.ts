import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = await prisma.verificationDoc.findMany({
    where: { userId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ docs });
}

export async function POST(req: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const docType = String(formData.get("docType") || "");
    const docNumber = String(formData.get("docNumber") || "").trim();
    const guarantorName = String(formData.get("guarantorName") || "").trim();
    const guarantorPhone = String(formData.get("guarantorPhone") || "").trim();
    const file = formData.get("file");

    if (!docType || !docNumber || !(file instanceof File)) {
      return NextResponse.json(
        { error: "Document type, number, and ID photo are required." },
        { status: 400 }
      );
    }

    if (file.size > 1.5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image size must be less than 1.5MB." },
        { status: 400 }
      );
    }

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Only JPG, PNG, or WEBP images are allowed." },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    const doc = await prisma.verificationDoc.create({
      data: {
        userId: session.userId,
        docType,
        docNumber,
        docImageUrl: dataUrl,
        guarantorName: guarantorName || null,
        guarantorPhone: guarantorPhone || null,
      },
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