// Mirrors supabase/migrations/*.sql in the
// shape `supabase gen types typescript` produces. Once the Supabase project
// exists, regenerate with:
//   npx supabase gen types typescript --project-id <id> > src/lib/supabase/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type UserRole = "admin" | "teacher" | "student";
type QuestionKind = "choice" | "fill" | "blanks" | "table" | "order" | "match";
type QuestionSource = "seed" | "pdf" | "manual" | "workbook";
type ClassSessionStatus = "planned" | "taught" | "cancelled";
type LiveSessionStatus = "waiting" | "active" | "paused" | "completed" | "closed";
type LiveQuestionState = "pending" | "open" | "closed" | "revealed";
type LiveMode = "guided" | "self_paced";
type MaterialKind = "slide" | "document" | "link";
export type CoinReason = "submission" | "milestone";
type Skill = "grammar" | "kanji" | "vocab" | "reading" | "listening";

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13" };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          role: UserRole;
          class_id: string | null;
          theme: string;
          avatar: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name: string;
          email: string;
          role?: UserRole;
          class_id?: string | null;
          theme?: string;
          avatar?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          role?: UserRole;
          class_id?: string | null;
          theme?: string;
          avatar?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      student_pins: {
        Row: { student_id: string; pin: string; failed_count: number; locked_until: string | null };
        Insert: { student_id: string; pin?: string; failed_count?: number; locked_until?: string | null };
        Update: Partial<Database["public"]["Tables"]["student_pins"]["Insert"]>;
        Relationships: [];
      };
      questions: {
        Row: {
          id: string;
          lesson: number;
          session: number;
          skill: Skill;
          kind: QuestionKind;
          prompt: string;
          passage: string | null;
          choices: string[] | null;
          correct_index: number | null;
          accepted_answers: string[] | null;
          source: QuestionSource;
          source_ref: string | null;
          pdf_import_id: string | null;
          exercise_id: string | null;
          position: number;
          content: Json | null;
          max_score: number;
          explanation_vi: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lesson: number;
          session: number;
          skill: Skill;
          kind: QuestionKind;
          prompt: string;
          passage?: string | null;
          choices?: string[] | null;
          correct_index?: number | null;
          accepted_answers?: string[] | null;
          source: QuestionSource;
          source_ref?: string | null;
          pdf_import_id?: string | null;
          exercise_id?: string | null;
          position?: number;
          content?: Json | null;
          max_score?: number;
          explanation_vi?: string | null;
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
          class_session_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          lesson: number;
          due_at: string;
          published_at?: string | null;
          class_session_id?: string | null;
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
          completed_at: string | null;
          active_seconds: number;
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
          completed_at?: string | null;
          active_seconds?: number;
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
      classes: {
        Row: {
          id: string;
          name: string;
          level: "N5" | "N4";
          created_at: string;
          teacher_id: string | null;
          join_code: string;
        };
        Insert: {
          id?: string;
          name: string;
          level: "N5" | "N4";
          created_at?: string;
          teacher_id?: string | null;
          join_code?: string;
        };
        Update: Partial<Database["public"]["Tables"]["classes"]["Insert"]>;
        Relationships: [];
      };
      lessons: {
        Row: {
          number: number;
          level: "N5" | "N4";
          title: string;
        };
        Insert: {
          number: number;
          level: "N5" | "N4";
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["lessons"]["Insert"]>;
        Relationships: [];
      };
      class_enrollments: {
        Row: {
          class_id: string;
          student_id: string;
          joined_at: string;
          left_at: string | null;
          locked_at: string | null;
        };
        Insert: {
          class_id: string;
          student_id: string;
          joined_at?: string;
          left_at?: string | null;
          locked_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["class_enrollments"]["Insert"]>;
        Relationships: [];
      };
      student_devices: {
        Row: {
          id: string;
          student_id: string;
          class_id: string;
          auth_session_id: string;
          label: string;
          signed_in_at: string;
          last_seen_at: string;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          student_id: string;
          class_id: string;
          auth_session_id: string;
          label?: string;
          signed_in_at?: string;
          last_seen_at?: string;
          revoked_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["student_devices"]["Insert"]>;
        Relationships: [];
      };
      class_sessions: {
        Row: {
          id: string;
          class_id: string;
          lesson: number;
          session_no: number;
          teach_date: string;
          content: string;
          status: ClassSessionStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          lesson: number;
          session_no: number;
          teach_date: string;
          content?: string;
          status?: ClassSessionStatus;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["class_sessions"]["Insert"]>;
        Relationships: [];
      };
      class_reviews: {
        Row: {
          id: string;
          class_id: string;
          kind: "review" | "exam";
          first_lesson: number;
          last_lesson: number;
          teach_date: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          kind: "review" | "exam";
          first_lesson: number;
          last_lesson: number;
          teach_date: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["class_reviews"]["Insert"]>;
        Relationships: [];
      };
      session_materials: {
        Row: {
          id: string;
          class_session_id: string;
          kind: MaterialKind;
          title: string;
          url: string;
          position: number;
        };
        Insert: {
          id?: string;
          class_session_id: string;
          kind: MaterialKind;
          title: string;
          url: string;
          position?: number;
        };
        Update: Partial<Database["public"]["Tables"]["session_materials"]["Insert"]>;
        Relationships: [];
      };
      workbooks: {
        Row: {
          id: string;
          lesson: number;
          outline: Json;
          content: Json;
          updated_at: string;
        };
        Insert: {
          id: string;
          lesson: number;
          outline: Json;
          content: Json;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["workbooks"]["Insert"]>;
        Relationships: [];
      };
      exercises: {
        Row: {
          id: string;
          lesson: number;
          session_no: number;
          part: string;
          title: string;
          instruction: string | null;
          grammar_point: string | null;
          layout: Json;
          audio_url: string | null;
          source_ref: string | null;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          lesson: number;
          session_no: number;
          part: string;
          title: string;
          instruction?: string | null;
          grammar_point?: string | null;
          layout?: Json;
          audio_url?: string | null;
          source_ref?: string | null;
          position?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["exercises"]["Insert"]>;
        Relationships: [];
      };
      assignment_reminders: {
        Row: {
          assignment_id: string;
          student_id: string;
          sent_on: string;
          sent_at: string;
        };
        Insert: {
          assignment_id: string;
          student_id: string;
          sent_on?: string;
          sent_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["assignment_reminders"]["Insert"]>;
        Relationships: [];
      };
      live_sessions: {
        Row: {
          id: string;
          class_id: string;
          class_session_id: string | null;
          teacher_id: string;
          code: string;
          status: LiveSessionStatus;
          mode: LiveMode;
          current_question_id: string | null;
          version: number;
          created_at: string;
          started_at: string | null;
          ended_at: string | null;
        };
        Insert: {
          id?: string;
          class_id: string;
          class_session_id?: string | null;
          teacher_id: string;
          code: string;
          status?: LiveSessionStatus;
          mode?: LiveMode;
          current_question_id?: string | null;
          version?: number;
          created_at?: string;
          started_at?: string | null;
          ended_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["live_sessions"]["Insert"]>;
        Relationships: [];
      };
      live_participants: {
        Row: {
          live_session_id: string;
          student_id: string;
          joined_at: string;
          last_seen_at: string;
        };
        Insert: {
          live_session_id: string;
          student_id: string;
          joined_at?: string;
          last_seen_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["live_participants"]["Insert"]>;
        Relationships: [];
      };
      live_questions: {
        Row: {
          id: string;
          live_session_id: string;
          question_id: string;
          position: number;
          snapshot: Json;
          public_snapshot: Json;
          state: LiveQuestionState;
          allow_resubmit: boolean;
          opened_at: string | null;
          closed_at: string | null;
          revealed_at: string | null;
        };
        Insert: {
          id?: string;
          live_session_id: string;
          question_id: string;
          position: number;
          snapshot: Json;
          public_snapshot?: Json;
          state?: LiveQuestionState;
          allow_resubmit?: boolean;
          opened_at?: string | null;
          closed_at?: string | null;
          revealed_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["live_questions"]["Insert"]>;
        Relationships: [];
      };
      student_answers: {
        Row: {
          id: string;
          student_id: string;
          question_id: string;
          assignment_id: string | null;
          live_question_id: string | null;
          attempt_no: number;
          answer: Json;
          score: number;
          max_score: number;
          override_score: number | null;
          duration_ms: number | null;
          submitted_at: string;
        };
        Insert: {
          id: string;
          student_id: string;
          question_id: string;
          assignment_id?: string | null;
          live_question_id?: string | null;
          attempt_no?: number;
          answer: Json;
          score: number;
          max_score: number;
          override_score?: number | null;
          duration_ms?: number | null;
          submitted_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["student_answers"]["Insert"]>;
        Relationships: [];
      };
      session_reports: {
        Row: {
          class_session_id: string;
          results: Json;
          frozen_at: string;
        };
        Insert: {
          class_session_id: string;
          results: Json;
          frozen_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["session_reports"]["Insert"]>;
        Relationships: [];
      };
      flashcard_progress: {
        Row: {
          student_id: string;
          lesson: number;
          deck: string;
          known: number;
          total: number;
          flips: number;
          best_score: number | null;
          cards: Json;
          updated_at: string;
        };
        Insert: {
          student_id: string;
          lesson: number;
          deck: string;
          known?: number;
          total: number;
          flips?: number;
          best_score?: number | null;
          cards?: Json;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["flashcard_progress"]["Insert"]>;
        Relationships: [];
      };
      study_days: {
        Row: {
          student_id: string;
          day: string;
          restored_on: string | null;
          created_at: string;
        };
        Insert: {
          student_id: string;
          day: string;
          restored_on?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["study_days"]["Insert"]>;
        Relationships: [];
      };
      student_streaks: {
        Row: {
          student_id: string;
          days: number;
          started_on: string;
          last_day: string;
        };
        Insert: {
          student_id: string;
          days: number;
          started_on: string;
          last_day: string;
        };
        Update: Partial<Database["public"]["Tables"]["student_streaks"]["Insert"]>;
        Relationships: [];
      };
      coin_entries: {
        Row: {
          id: string;
          student_id: string;
          class_id: string | null;
          reason: CoinReason;
          source_key: string;
          base_amount: number;
          multiplier: number;
          bonus: number;
          amount: number;
          earned_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          class_id?: string | null;
          reason: CoinReason;
          source_key: string;
          base_amount: number;
          multiplier?: number;
          bonus?: number;
          earned_on: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["coin_entries"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_admin: { Args: never; Returns: boolean };
      is_assigned_to_me: { Args: { p_assignment: string }; Returns: boolean };
      check_student_pin: {
        Args: { p_student: string; p_pin: string; p_free_tries: number; p_wait: string };
        Returns: "ok" | "wrong" | "locked";
      };
      renew_student_pin: { Args: { p_student: string }; Returns: undefined };
      teaches_class: { Args: { p_class: string }; Returns: boolean };
      class_leaderboard: {
        Args: { p_class: string; p_period: "week" | "month" };
        Returns: { student_id: string; full_name: string; avatar: string | null; streak_days: number; coins: number; rank: number }[];
      };
      live_create: { Args: { p_class: string; p_class_session: string | null; p_questions: Json; p_mode?: LiveMode }; Returns: string };
      live_reveal: { Args: { p_session: string; p_questions: string[] }; Returns: Json };
      live_student_work: { Args: { p_session: string }; Returns: Json };
      live_control: { Args: { p_session: string; p_action: string; p_question?: string }; Returns: Json };
      live_teacher_state: { Args: { p_session: string; p_present_within: string }; Returns: Json };
      live_student_state: { Args: { p_session?: string }; Returns: Json };
      live_record_answer: {
        Args: {
          p_id: string;
          p_live_question: string;
          p_student: string;
          p_auth_session: string | null;
          p_answer: Json;
          p_score: number;
          p_max_score: number;
        };
        Returns: "recorded" | "already_recorded" | "closed" | "not_allowed";
      };
      coin_balance: { Args: { p_student: string }; Returns: number };
    };
    Enums: {
      user_role: UserRole;
      jlpt_level: "N5" | "N4";
      question_kind: QuestionKind;
      skill: Skill;
      question_source: QuestionSource;
      class_session_status: ClassSessionStatus;
      live_session_status: LiveSessionStatus;
      live_question_state: LiveQuestionState;
      live_mode: LiveMode;
      material_kind: MaterialKind;
      coin_reason: CoinReason;
      import_status: "uploaded" | "extracting" | "draft" | "published" | "failed";
      extraction_method: "text" | "ai";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
