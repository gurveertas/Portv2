"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import styles from "./editor.module.css";

export default function SubmitButton({ children, pendingLabel, variant = "primary" }: {
  children: ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const { pending } = useFormStatus();
  return <button type="submit" className={styles[variant]} disabled={pending}>
    {pending ? pendingLabel : children}
  </button>;
}
