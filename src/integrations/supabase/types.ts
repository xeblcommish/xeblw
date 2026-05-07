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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      box_score_overrides: {
        Row: {
          ast: number | null
          blk: number | null
          fga: number | null
          fgm: number | null
          fpa: number | null
          fpm: number | null
          fta: number | null
          ftm: number | null
          g_id: number
          id: string
          min: number | null
          player_id: number
          pts: number | null
          reb: number | null
          stl: number | null
          to_: number | null
          tpa: number | null
          tpm: number | null
          updated_at: string
          vpa: number | null
          vpm: number | null
        }
        Insert: {
          ast?: number | null
          blk?: number | null
          fga?: number | null
          fgm?: number | null
          fpa?: number | null
          fpm?: number | null
          fta?: number | null
          ftm?: number | null
          g_id: number
          id?: string
          min?: number | null
          player_id: number
          pts?: number | null
          reb?: number | null
          stl?: number | null
          to_?: number | null
          tpa?: number | null
          tpm?: number | null
          updated_at?: string
          vpa?: number | null
          vpm?: number | null
        }
        Update: {
          ast?: number | null
          blk?: number | null
          fga?: number | null
          fgm?: number | null
          fpa?: number | null
          fpm?: number | null
          fta?: number | null
          ftm?: number | null
          g_id?: number
          id?: string
          min?: number | null
          player_id?: number
          pts?: number | null
          reb?: number | null
          stl?: number | null
          to_?: number | null
          tpa?: number | null
          tpm?: number | null
          updated_at?: string
          vpa?: number | null
          vpm?: number | null
        }
        Relationships: []
      }
      game_overrides: {
        Row: {
          away_score: number | null
          away_seed: number | null
          away_team_id: number | null
          day_index: number | null
          deleted: boolean
          g_id: number
          game_time: string | null
          hide_from_strip: boolean
          home_score: number | null
          home_seed: number | null
          home_team_id: number | null
          notes: string | null
          playoff_label: string | null
          playoff_round: string | null
          series_text: string | null
          tv_network: string | null
          updated_at: string
        }
        Insert: {
          away_score?: number | null
          away_seed?: number | null
          away_team_id?: number | null
          day_index?: number | null
          deleted?: boolean
          g_id: number
          game_time?: string | null
          hide_from_strip?: boolean
          home_score?: number | null
          home_seed?: number | null
          home_team_id?: number | null
          notes?: string | null
          playoff_label?: string | null
          playoff_round?: string | null
          series_text?: string | null
          tv_network?: string | null
          updated_at?: string
        }
        Update: {
          away_score?: number | null
          away_seed?: number | null
          away_team_id?: number | null
          day_index?: number | null
          deleted?: boolean
          g_id?: number
          game_time?: string | null
          hide_from_strip?: boolean
          home_score?: number | null
          home_seed?: number | null
          home_team_id?: number | null
          notes?: string | null
          playoff_label?: string | null
          playoff_round?: string | null
          series_text?: string | null
          tv_network?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      highlight_videos: {
        Row: {
          created_at: string
          description: string | null
          id: string
          title: string
          updated_at: string
          youtube_id: string
          youtube_url: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          title: string
          updated_at?: string
          youtube_id: string
          youtube_url: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          youtube_id?: string
          youtube_url?: string
        }
        Relationships: []
      }
      live_scores: {
        Row: {
          away_score: number
          away_short: string
          away_team: string
          created_at: string
          game_time: string
          home_score: number
          home_short: string
          home_team: string
          id: string
          period: string | null
          status: string
          updated_at: string
        }
        Insert: {
          away_score?: number
          away_short: string
          away_team: string
          created_at?: string
          game_time?: string
          home_score?: number
          home_short: string
          home_team: string
          id?: string
          period?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          away_score?: number
          away_short?: string
          away_team?: string
          created_at?: string
          game_time?: string
          home_score?: number
          home_short?: string
          home_team?: string
          id?: string
          period?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      news_posts: {
        Row: {
          author_id: string | null
          body: string
          body_html: string | null
          category: string
          created_at: string
          id: string
          image_caption: string | null
          image_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          author_id?: string | null
          body: string
          body_html?: string | null
          category?: string
          created_at?: string
          id?: string
          image_caption?: string | null
          image_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          body_html?: string | null
          category?: string
          created_at?: string
          id?: string
          image_caption?: string | null
          image_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      player_photos: {
        Row: {
          photo_url: string
          player_id: number
          updated_at: string
        }
        Insert: {
          photo_url: string
          player_id: number
          updated_at?: string
        }
        Update: {
          photo_url?: string
          player_id?: number
          updated_at?: string
        }
        Relationships: []
      }
      playoff_bracket: {
        Row: {
          data: Json
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          data?: Json
          id?: string
          name?: string
          updated_at?: string
        }
        Update: {
          data?: Json
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      schedule_added_games: {
        Row: {
          away_score: number | null
          away_seed: number | null
          away_team_id: number
          created_at: string
          day_index: number
          g_id: number
          game_time: string | null
          hide_from_strip: boolean
          home_score: number | null
          home_seed: number | null
          home_team_id: number
          id: string
          notes: string | null
          playoff_label: string | null
          playoff_round: string | null
          series_text: string | null
          tv_network: string | null
          updated_at: string
        }
        Insert: {
          away_score?: number | null
          away_seed?: number | null
          away_team_id: number
          created_at?: string
          day_index: number
          g_id?: number
          game_time?: string | null
          hide_from_strip?: boolean
          home_score?: number | null
          home_seed?: number | null
          home_team_id: number
          id?: string
          notes?: string | null
          playoff_label?: string | null
          playoff_round?: string | null
          series_text?: string | null
          tv_network?: string | null
          updated_at?: string
        }
        Update: {
          away_score?: number | null
          away_seed?: number | null
          away_team_id?: number
          created_at?: string
          day_index?: number
          g_id?: number
          game_time?: string | null
          hide_from_strip?: boolean
          home_score?: number | null
          home_seed?: number | null
          home_team_id?: number
          id?: string
          notes?: string | null
          playoff_label?: string | null
          playoff_round?: string | null
          series_text?: string | null
          tv_network?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      team_avg_overrides: {
        Row: {
          ast: number | null
          blk: number | null
          fg_pct: number | null
          fp_pct: number | null
          ft_pct: number | null
          notes: string | null
          pts: number | null
          reb: number | null
          stl: number | null
          team_id: number
          to: number | null
          tp_pct: number | null
          updated_at: string
          vp_pct: number | null
        }
        Insert: {
          ast?: number | null
          blk?: number | null
          fg_pct?: number | null
          fp_pct?: number | null
          ft_pct?: number | null
          notes?: string | null
          pts?: number | null
          reb?: number | null
          stl?: number | null
          team_id: number
          to?: number | null
          tp_pct?: number | null
          updated_at?: string
          vp_pct?: number | null
        }
        Update: {
          ast?: number | null
          blk?: number | null
          fg_pct?: number | null
          fp_pct?: number | null
          ft_pct?: number | null
          notes?: string | null
          pts?: number | null
          reb?: number | null
          stl?: number | null
          team_id?: number
          to?: number | null
          tp_pct?: number | null
          updated_at?: string
          vp_pct?: number | null
        }
        Relationships: []
      }
      team_records: {
        Row: {
          clinch: string | null
          losses: number
          points_against: number
          points_for: number
          team_id: number
          team_name: string | null
          updated_at: string
          wins: number
        }
        Insert: {
          clinch?: string | null
          losses?: number
          points_against?: number
          points_for?: number
          team_id: number
          team_name?: string | null
          updated_at?: string
          wins?: number
        }
        Update: {
          clinch?: string | null
          losses?: number
          points_against?: number
          points_for?: number
          team_id?: number
          team_name?: string | null
          updated_at?: string
          wins?: number
        }
        Relationships: []
      }
      ticker_config: {
        Row: {
          data: Json
          id: string
          updated_at: string
        }
        Insert: {
          data?: Json
          id?: string
          updated_at?: string
        }
        Update: {
          data?: Json
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tv_networks: {
        Row: {
          created_at: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "mod" | "user"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["mod", "user"],
    },
  },
} as const
