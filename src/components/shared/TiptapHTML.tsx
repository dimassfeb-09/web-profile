import { renderBlogContent } from "@/src/lib/tiptap";
import type { JSONContent } from "@tiptap/react";

interface TiptapHTMLProps {
  content: JSONContent | string;
  className?: string;
}

export default async function TiptapHTML({ content, className }: TiptapHTMLProps) {
  const html = await renderBlogContent(content);
  return (
    <div
      className={className}
      // Konten dihasilkan dari generateHTML server-side; input terpercaya (DB sendiri)
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
