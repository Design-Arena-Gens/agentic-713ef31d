import type { PropsWithChildren } from "react";
import clsx from "clsx";

interface MessageBubbleProps extends PropsWithChildren {
  role: "assistant" | "user";
}

export function MessageBubble({ role, children }: MessageBubbleProps) {
  const isAssistant = role === "assistant";
  return (
    <div
      className={clsx(
        "flex w-full",
        isAssistant ? "justify-start" : "justify-end"
      )}
    >
      <div
        className={clsx(
          "max-w-[80%] rounded-3xl px-5 py-4 text-sm leading-relaxed shadow-lg transition",
          isAssistant
            ? "bg-slate-800/70 text-slate-100 backdrop-blur"
            : "bg-amber-400 text-slate-900"
        )}
      >
        {children}
      </div>
    </div>
  );
}
