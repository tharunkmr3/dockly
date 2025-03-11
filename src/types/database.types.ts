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
          visibility: "private" | "public" | "shared"
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          created_at?: string
          updated_at?: string
          user_id: string
          visibility?: "private" | "public" | "shared"
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          created_at?: string
          updated_at?: string
          user_id?: string
          visibility?: "private" | "public" | "shared"
        }
      }
      project_shares: {
        Row: {
          id: string
          project_id: string
          shared_with_email: string
          created_at: string
          created_by: string
        }
        Insert: {
          id?: string
          project_id: string
          shared_with_email: string
          created_at?: string
          created_by: string
        }
        Update: {
          id?: string
          project_id?: string
          shared_with_email?: string
          created_at?: string
          created_by?: string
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
          is_pinned: boolean
          tags: string[]
          cursor_position: number | null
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
          is_pinned?: boolean
          tags?: string[]
          cursor_position?: number | null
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
          is_pinned?: boolean
          tags?: string[]
          cursor_position?: number | null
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