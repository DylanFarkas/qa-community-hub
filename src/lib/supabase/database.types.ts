export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      attachments: {
        Row: {
          created_at: string
          id: number
          mime_type: string
          name: string
          path: string
          post_id: number | null
          reply_id: number | null
          size: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          mime_type: string
          name: string
          path: string
          post_id?: number | null
          reply_id?: number | null
          size: number
        }
        Update: {
          created_at?: string
          id?: never
          mime_type?: string
          name?: string
          path?: string
          post_id?: number | null
          reply_id?: number | null
          size?: number
        }
        Relationships: [
          {
            foreignKeyName: "attachments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attachments_reply_id_fkey"
            columns: ["reply_id"]
            isOneToOne: false
            referencedRelation: "replies"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: number
          is_active: boolean
          name: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          is_active?: boolean
          name: string
          position: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: never
          is_active?: boolean
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: number
          post_id: number | null
          reply_id: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          post_id?: number | null
          reply_id?: number | null
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: never
          post_id?: number | null
          reply_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_reply_id_fkey"
            columns: ["reply_id"]
            isOneToOne: false
            referencedRelation: "replies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_actions: {
        Row: {
          author_id: string
          created_at: string
          id: number
          moderator_id: string | null
          post_id: number | null
          published_at: string | null
          reason: string
          target: Database["public"]["Enums"]["moderation_target"]
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          id?: never
          moderator_id?: string | null
          post_id?: number | null
          published_at?: string | null
          reason: string
          target: Database["public"]["Enums"]["moderation_target"]
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: never
          moderator_id?: string | null
          post_id?: number | null
          published_at?: string | null
          reason?: string
          target?: Database["public"]["Enums"]["moderation_target"]
        }
        Relationships: [
          {
            foreignKeyName: "moderation_actions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: number
          kind: Database["public"]["Enums"]["notification_kind"]
          moderation_id: number | null
          post_id: number | null
          read_at: string | null
          reply_id: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          kind: Database["public"]["Enums"]["notification_kind"]
          moderation_id?: number | null
          post_id?: number | null
          read_at?: string | null
          reply_id?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          kind?: Database["public"]["Enums"]["notification_kind"]
          moderation_id?: number | null
          post_id?: number | null
          read_at?: string | null
          reply_id?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_moderation_id_fkey"
            columns: ["moderation_id"]
            isOneToOne: false
            referencedRelation: "moderation_actions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_reply_fkey"
            columns: ["reply_id", "post_id"]
            isOneToOne: false
            referencedRelation: "replies"
            referencedColumns: ["id", "post_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_tags: {
        Row: {
          post_id: number
          tag_id: number
        }
        ComputedFields: never
        Insert: {
          post_id: number
          tag_id: number
        }
        Update: {
          post_id?: number
          tag_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "post_tags_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          author_id: string
          body: string
          category_id: number
          created_at: string
          duplicate_of: number | null
          edited_at: string | null
          first_answered_at: string | null
          id: number
          kind: Database["public"]["Enums"]["post_kind"]
          search: unknown
          solution_id: number | null
          status: Database["public"]["Enums"]["post_status"] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          category_id: number
          created_at?: string
          duplicate_of?: number | null
          edited_at?: string | null
          first_answered_at?: string | null
          id?: never
          kind: Database["public"]["Enums"]["post_kind"]
          search?: never
          solution_id?: number | null
          status?: never
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          category_id?: number
          created_at?: string
          duplicate_of?: number | null
          edited_at?: string | null
          first_answered_at?: string | null
          id?: never
          kind?: Database["public"]["Enums"]["post_kind"]
          search?: never
          solution_id?: number | null
          status?: never
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_duplicate_of_fkey"
            columns: ["duplicate_of"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_solution_fkey"
            columns: ["solution_id", "id"]
            isOneToOne: false
            referencedRelation: "replies"
            referencedColumns: ["id", "post_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          full_name: string
          id: string
          job_title: string | null
          must_change_password: boolean
          role: Database["public"]["Enums"]["user_role"]
          status: Database["public"]["Enums"]["user_status"]
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          full_name: string
          id: string
          job_title?: string | null
          must_change_password?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
          username: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string
          id?: string
          job_title?: string | null
          must_change_password?: boolean
          role?: Database["public"]["Enums"]["user_role"]
          status?: Database["public"]["Enums"]["user_status"]
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      replies: {
        Row: {
          author_id: string
          body: string | null
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: number
          is_moderated: boolean
          parent_id: number | null
          post_id: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body?: string | null
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: never
          is_moderated?: boolean
          parent_id?: number | null
          post_id: number
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string | null
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: never
          is_moderated?: boolean
          parent_id?: number | null
          post_id?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "replies_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "replies_parent_fkey"
            columns: ["parent_id", "post_id"]
            isOneToOne: false
            referencedRelation: "replies"
            referencedColumns: ["id", "post_id"]
          },
          {
            foreignKeyName: "replies_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          id: number
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: never
          name?: string
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activity_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_members: number
          answers: number
          comments: number
          duplicate_questions: number
          favorites: number
          first_answer_seconds: number
          participating_members: number
          pending_questions: number
          posts: number
          questions: number
          solved_questions: number
        }[]
      }
      category_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          category_id: number
          posts: number
        }[]
      }
      create_category: { Args: { name: string }; Returns: number }
      create_post: {
        Args: {
          body: string
          category_id: number
          files?: Json
          kind: Database["public"]["Enums"]["post_kind"]
          tags?: string[]
          title: string
        }
        Returns: number
      }
      create_reply: {
        Args: {
          body: string
          files?: Json
          parent_id?: number
          post_id: number
        }
        Returns: number
      }
      delete_post: { Args: { post_id: number }; Returns: undefined }
      delete_reply: { Args: { reply_id: number }; Returns: undefined }
      list_accounts: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          email: string
          full_name: string
          id: string
          job_title: string
          must_change_password: boolean
          role: Database["public"]["Enums"]["user_role"]
          status: Database["public"]["Enums"]["user_status"]
          username: string
        }[]
      }
      list_unused_files: { Args: Record<PropertyKey, never>; Returns: string[] }
      mark_all_notifications_read: {
        Args: { up_to: number }
        Returns: undefined
      }
      mark_notification_read: {
        Args: { notification_id: number }
        Returns: undefined
      }
      moderate_avatar: {
        Args: { account_id: string; reason: string }
        Returns: undefined
      }
      moderate_post: {
        Args: { post_id: number; reason: string }
        Returns: undefined
      }
      moderate_reply: {
        Args: { reason: string; reply_id: number }
        Returns: undefined
      }
      my_account: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          id: string
          must_change_password: boolean
          role: Database["public"]["Enums"]["user_role"]
          status: Database["public"]["Enums"]["user_status"]
          username: string
        }[]
      }
      questions_by_week: {
        Args: Record<PropertyKey, never>
        Returns: {
          in_conversation: number
          pending: number
          solved: number
          week: string
        }[]
      }
      related_posts: {
        Args: { post_id: number }
        Returns: {
          author_id: string
          body: string
          category_id: number
          created_at: string
          duplicate_of: number | null
          edited_at: string | null
          first_answered_at: string | null
          id: number
          kind: Database["public"]["Enums"]["post_kind"]
          search: unknown
          solution_id: number | null
          status: Database["public"]["Enums"]["post_status"] | null
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rename_category: {
        Args: { category_id: number; name: string }
        Returns: undefined
      }
      require_password_change: {
        Args: { account_id: string }
        Returns: undefined
      }
      search_posts: {
        Args: { query: string }
        Returns: {
          author_id: string
          body: string
          category_id: number
          created_at: string
          duplicate_of: number | null
          edited_at: string | null
          first_answered_at: string | null
          id: number
          kind: Database["public"]["Enums"]["post_kind"]
          search: unknown
          solution_id: number | null
          status: Database["public"]["Enums"]["post_status"] | null
          title: string
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      set_account_status: {
        Args: {
          account_id: string
          new_status: Database["public"]["Enums"]["user_status"]
        }
        Returns: undefined
      }
      set_avatar: { Args: { path?: string }; Returns: undefined }
      set_category_active: {
        Args: { category_id: number; is_active: boolean }
        Returns: undefined
      }
      set_duplicate: {
        Args: { original_id?: number; post_id: number }
        Returns: undefined
      }
      set_solution: {
        Args: { post_id: number; reply_id?: number }
        Returns: undefined
      }
      storage_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          files: number
          limit_bytes: number
          used_bytes: number
        }[]
      }
      top_categories: {
        Args: Record<PropertyKey, never>
        Returns: {
          messages: number
          name: string
          posts: number
        }[]
      }
      top_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          messages: number
          posts: number
          username: string
        }[]
      }
      update_account: {
        Args: {
          account_id: string
          new_full_name: string
          new_job_title: string
          new_role: Database["public"]["Enums"]["user_role"]
        }
        Returns: undefined
      }
      update_post: {
        Args: {
          body: string
          category_id: number
          files?: Json
          post_id: number
          tags?: string[]
          title: string
        }
        Returns: undefined
      }
      update_reply: {
        Args: { body: string; files?: Json; reply_id: number }
        Returns: undefined
      }
    }
    Enums: {
      moderation_target: "post" | "answer" | "comment" | "photo"
      notification_kind: "answer" | "comment" | "mention" | "moderation"
      post_kind: "question" | "contribution"
      post_status: "pending" | "in_conversation" | "solved"
      user_role: "member" | "admin"
      user_status: "pending" | "active" | "inactive"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      moderation_target: ["post", "answer", "comment", "photo"],
      notification_kind: ["answer", "comment", "mention", "moderation"],
      post_kind: ["question", "contribution"],
      post_status: ["pending", "in_conversation", "solved"],
      user_role: ["member", "admin"],
      user_status: ["pending", "active", "inactive"],
    },
  },
} as const
