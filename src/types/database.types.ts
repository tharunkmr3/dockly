export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      projects: {
        Row: {
          id: string
          title: string
          description: string | null
          created_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          created_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          created_at?: string
          updated_at?: string
          user_id?: string
        }
      }
      tasks: {
        Row: {
          id: string
          title: string
          description: string | null
          status: "todo" | "in_progress" | "completed" | "blocked"
          priority: "low" | "medium" | "high"
          due_date: string | null
          created_at: string
          updated_at: string
          project_id: string
          user_id: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          status?: "todo" | "in_progress" | "completed" | "blocked"
          priority?: "low" | "medium" | "high"
          due_date?: string | null
          created_at?: string
          updated_at?: string
          project_id: string
          user_id: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          status?: "todo" | "in_progress" | "completed" | "blocked"
          priority?: "low" | "medium" | "high"
          due_date?: string | null
          created_at?: string
          updated_at?: string
          project_id?: string
          user_id?: string
        }
      }
      task_data: {
        Row: {
          id: string
          task_id: string
          type: "note" | "checklist" | "attachment"
          content: Json
          order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          task_id: string
          type: "note" | "checklist" | "attachment"
          content: Json
          order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          task_id?: string
          type?: "note" | "checklist" | "attachment"
          content?: Json
          order?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
} 