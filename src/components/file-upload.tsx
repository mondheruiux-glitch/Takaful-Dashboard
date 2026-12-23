"use client";

import { type DragEvent, useId, useRef, useState } from "react";

import { FileText, Image as ImageIcon, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatFileSize, UPLOAD_ACCEPT } from "@/lib/files";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  readonly id?: string;
  readonly files: readonly File[];
  readonly onChange: (files: File[]) => void;
  /** Heading of the drop area, for example "Drop files here". */
  readonly title?: string;
  /** Short line under the heading, for example what can be attached. */
  readonly hint?: string;
  readonly accept?: string;
  readonly maxFiles?: number;
  readonly maxSizeMb?: number;
  readonly disabled?: boolean;
}

/**
 * Pick several files at once, or add more later. Each chosen file is listed with its size and can be removed.
 * Drag and drop works too. Files are checked for size and count before they are added.
 */
export function FileUpload({
  id,
  files,
  onChange,
  title = "Drop files here",
  hint,
  accept = UPLOAD_ACCEPT,
  maxFiles = 10,
  maxSizeMb = 10,
  disabled = false,
}: FileUploadProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const full = files.length >= maxFiles;

  const add = (incoming: readonly File[]) => {
    const maxBytes = maxSizeMb * 1024 * 1024;
    const next = [...files];
    const problems: string[] = [];
    for (const file of incoming) {
      if (file.size > maxBytes) {
        problems.push(`${file.name} is larger than ${maxSizeMb} MB`);
        continue;
      }
      if (next.some((f) => f.name === file.name && f.size === file.size)) continue;
      if (next.length >= maxFiles) {
        problems.push(`You can add up to ${maxFiles} files`);
        break;
      }
      next.push(file);
    }
    setProblem(problems.length ? `${problems.join(". ")}.` : null);
    if (next.length !== files.length) onChange(next);
  };

  const remove = (index: number) => {
    setProblem(null);
    onChange(files.filter((_, i) => i !== index));
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    if (!disabled && !full) add(Array.from(event.dataTransfer.files));
  };

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(event) => {
          if (disabled) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-4 py-6 text-center transition-colors",
          dragging && "border-ring bg-muted/50",
          disabled && "opacity-50",
        )}
      >
        <Upload aria-hidden="true" className="size-5 text-muted-foreground" />
        <p className="font-medium text-sm">{title}</p>
        {hint ? (
          <p id={hintId} className="text-muted-foreground text-xs">
            {hint}
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || full}
          aria-describedby={hint ? hintId : undefined}
          onClick={() => inputRef.current?.click()}
        >
          {full ? `${maxFiles} files added` : "Choose files"}
        </Button>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={accept}
          disabled={disabled || full}
          className="sr-only"
          tabIndex={-1}
          onChange={(event) => {
            add(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
        />
      </div>

      {problem ? (
        <p role="alert" className="text-destructive text-sm">
          {problem}
        </p>
      ) : null}

      {files.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="font-medium tabular-nums">
              {files.length} {files.length === 1 ? "file" : "files"} added
            </span>
            {files.length > 1 && !disabled ? (
              <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => onChange([])}>
                Remove all
              </Button>
            ) : null}
          </div>
          <ul aria-label="Added files" className="divide-y rounded-lg border">
            {files.map((file, index) => {
              const Icon = file.type.startsWith("image/") ? ImageIcon : FileText;
              return (
                <li key={`${file.name}-${file.size}`} className="flex items-center gap-3 px-3 py-2 text-sm">
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{file.name}</span>
                    <span className="text-muted-foreground text-xs tabular-nums">{formatFileSize(file.size)}</span>
                  </span>
                  {!disabled ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0"
                      aria-label={`Remove ${file.name}`}
                      onClick={() => remove(index)}
                    >
                      <X aria-hidden="true" />
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
