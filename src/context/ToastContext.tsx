"use client";

import React, { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { CheckCircle, XCircle, Info, AlertTriangle } from "lucide-react";

type ToastType = "success" | "error" | "info" | "warning";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  toast: (message: string, type?: ToastType) => void;
  success: (message: string) => void;
  error: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const success = useCallback((msg: string) => toast(msg, "success"), [toast]);
  const error = useCallback((msg: string) => toast(msg, "error"), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error }}>
      {children}
      <div
        className="fixed z-[200] flex flex-col gap-2.5 w-full max-w-[calc(100vw-1.5rem)] sm:max-w-sm pointer-events-none left-1/2 -translate-x-1/2 bottom-[calc(var(--dock-space)+0.25rem)] sm:bottom-8 sm:top-auto sm:right-8 sm:left-auto sm:translate-x-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`
              p-3.5 sm:p-4 rounded-2xl shadow-dropdown border pointer-events-auto bg-card text-foreground
              animate-in fade-in slide-in-from-bottom-8 duration-300 ease-out
              ${t.type === "success" ? "border-emerald-500/35" : ""}
              ${t.type === "error" ? "border-destructive/40" : ""}
              ${t.type === "info" ? "border-border" : ""}
              ${t.type === "warning" ? "border-amber-500/35" : ""}
            `}
          >
            <div className="flex items-center gap-3">
              <div className={`flex-shrink-0 flex items-center justify-center size-8 rounded-xl border
                ${t.type === "success" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/25" : ""}
                ${t.type === "error" ? "bg-destructive/15 text-destructive border-destructive/25" : ""}
                ${t.type === "info" ? "bg-muted text-muted-foreground border-border" : ""}
                ${t.type === "warning" ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/25" : ""}
              `}>
                {t.type === "success" && <CheckCircle className="size-4" />}
                {t.type === "error" && <XCircle className="size-4" />}
                {t.type === "info" && <Info className="size-4" />}
                {t.type === "warning" && <AlertTriangle className="size-4" />}
              </div>
              <p className="font-bold text-sm leading-tight font-quicksand">{t.message}</p>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider");
  return context;
}
