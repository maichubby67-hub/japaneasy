// Mirrors supabase/migrations/*.sql in the
// shape `supabase gen types typescript` produces. Once the Supabase project
// exists, regenerate with:
//   npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Skill = "grammar" | "kanji" | "vocab" | "reading" | "listening";

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13" };
  public: {
    Tables: {
      classes: {
        Row: { id: string; name: string; level: "N5" | "N4"; created_at: string };
        Insert: { id?: string; name: string; level: "N5" | "N4"; created_at?: string };
        Update: { id?: string; name?: string; level?: "N5" | "N4"; created_at?: string };
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          role: "admin" | "student";
          class_id: string | null;
          theme: string;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          role?: "admin" | "student";
          class_id?: string | null;
          theme?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          role?: "admin" | "student";
          class_id?: string | null;
          theme?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          lesson: number;
          session: number;
          skill: Skill;
          kind: "choice" | "fill";
          prompt: string;
          passage: string | null;
          choices: string[] | null;
          correct_index: number | null;
          accepted_answers: string[] | null;
          source: "seed" | "pdf" | "manual";
          source_ref: string | null;
          pdf_import_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lesson: number;
          session: number;
          skill: Skill;
          kind: "choice" | "fill";
          prompt: string;
          passage?: string | null;
          choices?: string[] | null;
          correct_index?: number | null;
          accepted_answers?: string[] | null;
          source: "seed" | "pdf" | "manual";
          source_ref?: string | null;
          pdf_import_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["questions"]["Insert"]>;
        Relationships: [];
      };
      pdf_imports: {
        Row: {
          id: string;
          storage_path: string;
          file_name: string;
          lesson: number | null;
          status: "uploaded" | "extracting" | "draft" | "published" | "failed";
          method: "text" | "ai" | null;
          page_count: number | null;
          drafts: Json;
          error: string | null;
          created_at: string;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          storage_path: string;
          file_name: string;
          lesson?: number | null;
          status?: "uploaded" | "extracting" | "draft" | "published" | "failed";
          method?: "text" | "ai" | null;
          page_count?: number | null;
          drafts?: Json;
          error?: string | null;
          created_at?: string;
          published_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["pdf_imports"]["Insert"]>;
        Relationships: [];
      };
      assignments: {
        Row: {
          id: string;
          title: string;
          lesson: number;
          due_at: string;
          published_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          lesson: number;
          due_at: string;
          published_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["assignments"]["Insert"]>;
        Relationships: [];
      };
      assignment_questions: {
        Row: { assignment_id: string; position: number; question_id: string | null; snapshot: Json };
        Insert: { assignment_id: string; position: number; question_id?: string | null; snapshot: Json };
        Update: Partial<Database["public"]["Tables"]["assignment_questions"]["Insert"]>;
        Relationships: [];
      };
      assignment_targets: {
        Row: { id: string; assignment_id: string; class_id: string | null; student_id: string | null };
        Insert: {
          id?: string;
          assignment_id: string;
          class_id?: string | null;
          student_id?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["assignment_targets"]["Insert"]>;
        Relationships: [];
      };
      attempts: {
        Row: {
          id: string;
          assignment_id: string;
          student_id: string;
          answers: Json;
          results: Json;
          score: number;
          max_score: number;
          override_score: number | null;
          submitted_at: string;
        };
        Insert: {
          id?: string;
          assignment_id: string;
          student_id: string;
          answers: Json;
          results: Json;
          score: number;
          max_score: number;
          override_score?: number | null;
          submitted_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["attempts"]["Insert"]>;
        Relationships: [];
      };
      attempt_drafts: {
        Row: { assignment_id: string; student_id: string; answers: Json; updated_at: string };
        Insert: { assignment_id: string; student_id: string; answers?: Json; updated_at?: string };
        Update: { assignment_id?: string; student_id?: string; answers?: Json; updated_at?: string };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: { Args: never; Returns: boolean };
      is_assigned_to_me: { Args: { p_assignment: string }; Returns: boolean };
    };
    Enums: {
      user_role: "admin" | "student";
      jlpt_level: "N5" | "N4";
      question_kind: "choice" | "fill";
      skill: Skill;
      question_source: "seed" | "pdf" | "manual";
      import_status: "uploaded" | "extracting" | "draft" | "published" | "failed";
      extraction_method: "text" | "ai";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
