import { NextResponse } from "next/server";
import { renderBlogContent } from "@/src/lib/tiptap";

export async function POST(req: Request) {
  try {
    const { content } = await req.json();
    if (!content) {
      return NextResponse.json({ error: "Missing content" }, { status: 400 });
    }
    const html = await renderBlogContent(content);
    return NextResponse.json({ html });
  } catch (error) {
    console.error("Error rendering blog content:", error);
    return NextResponse.json(
      { error: "Failed to render content" },
      { status: 500 }
    );
  }
}
