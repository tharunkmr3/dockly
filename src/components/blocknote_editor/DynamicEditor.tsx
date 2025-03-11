"use client";

import dynamic from "next/dynamic";
import type { Database } from "@/types/database.types";

type Task = Database['public']['Tables']['tasks']['Row'];

interface EditorProps {
  task: Task;
}

export const Editor = dynamic<EditorProps>(() => import("./editor"), { ssr: false }); 