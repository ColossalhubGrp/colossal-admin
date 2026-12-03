"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import { useEffect, useRef, useState, useTransition } from "react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  Quote,
  Undo,
  Redo,
  Link as LinkIcon,
  ImagePlus,
  Loader2,
  X,
  Check,
} from "lucide-react";
import { uploadBlogImage } from "@/app/(workspace)/newsroom/upload-actions";
import { cn } from "@/lib/cn";

/**
 * Blog authoring editor. Extends the shared Tiptap StarterKit with inline
 * images (uploaded straight to Frappe) and links, and keeps all chrome
 * in-app (no native prompts). Emits HTML.
 */
export function PostEditor({
  value,
  onChange,
  placeholder = "Write your post…",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [uploadErr, setUploadErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image.configure({ inline: false, HTMLAttributes: { class: "rounded-xl" } }),
      Link.configure({ openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer" } }),
    ],
    content: value,
    immediatelyRender: false,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class:
          "prose max-w-none min-h-[360px] focus:outline-none px-4 py-3 prose-headings:text-ink-900 prose-a:text-green-700",
        "data-placeholder": placeholder,
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) editor.commands.setContent(value || "", false);
  }, [editor, value]);

  if (!editor) return null;

  const applyLink = () => {
    const url = linkUrl.trim();
    if (url) {
      editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
    } else {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
    }
    setLinkOpen(false);
    setLinkUrl("");
  };

  const handleImageFile = (file: File) => {
    setUploadErr(null);
    const fd = new FormData();
    fd.append("file", file);
    start(async () => {
      const r = await uploadBlogImage(fd);
      if (r.error) return setUploadErr(r.error);
      if (r.url) {
        const base = process.env.NEXT_PUBLIC_FRAPPE_URL || "";
        const abs = r.url.startsWith("http") ? r.url : `${base}${r.url}`;
        editor.chain().focus().setImage({ src: abs }).run();
      }
    });
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/50 p-2">
        <Tool icon={Bold} title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} />
        <Tool icon={Italic} title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} />
        <Tool icon={Strikethrough} title="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} />
        <Divider />
        <Tool icon={Heading1} title="Heading" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} />
        <Tool icon={Heading2} title="Subheading" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
        <Divider />
        <Tool icon={List} title="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} />
        <Tool icon={ListOrdered} title="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} />
        <Tool icon={Quote} title="Quote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()} />
        <Divider />
        <Tool
          icon={LinkIcon}
          title="Add link"
          active={editor.isActive("link") || linkOpen}
          onClick={() => {
            setLinkUrl(editor.getAttributes("link").href || "");
            setLinkOpen((o) => !o);
          }}
        />
        <Tool icon={ImagePlus} title="Insert image" active={false} disabled={pending} onClick={() => fileRef.current?.click()} />
        {pending && <Loader2 className="ml-1 h-4 w-4 animate-spin text-ink-500" />}
        <div className="ml-auto flex gap-1">
          <Tool icon={Undo} title="Undo" active={false} disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()} />
          <Tool icon={Redo} title="Redo" active={false} disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()} />
        </div>
      </div>

      {linkOpen && (
        <div className="flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2">
          <LinkIcon className="h-4 w-4 shrink-0 text-ash-500" />
          <input
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); applyLink(); }
              if (e.key === "Escape") { setLinkOpen(false); setLinkUrl(""); }
            }}
            placeholder="https://…  (leave blank to remove the link)"
            className="h-8 flex-1 rounded-lg border border-border bg-card px-2.5 text-sm text-ink-900 placeholder:text-ash-400 focus-ring"
          />
          <button type="button" onClick={applyLink} className="grid h-8 w-8 place-items-center rounded-lg bg-ink-800 text-white hover:bg-ink-700 focus-ring" title="Apply">
            <Check className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => { setLinkOpen(false); setLinkUrl(""); }} className="grid h-8 w-8 place-items-center rounded-lg border border-border bg-card text-ash-500 hover:text-ink-800 focus-ring" title="Cancel">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {uploadErr && <p className="border-b border-border bg-red-50 px-3 py-1.5 text-xs text-red-600">{uploadErr}</p>}

      <EditorContent editor={editor} />

      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) handleImageFile(f);
        }}
      />
    </div>
  );
}

function Tool({
  icon: Icon,
  title,
  active,
  disabled,
  onClick,
}: {
  icon: typeof Bold;
  title: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "grid h-8 w-8 place-items-center rounded-lg transition focus-ring disabled:opacity-40",
        active ? "bg-ink-800 text-white" : "text-ash-600 hover:bg-card hover:text-ink-800",
      )}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px bg-border" />;
}
