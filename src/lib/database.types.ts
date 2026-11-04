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
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      guide_menu: {
        Row: {
          guide_id: number | null
          id: number
          parent_id: number | null
          position: number
          title: string
        }
        Insert: {
          guide_id?: number | null
          id?: never
          parent_id?: number | null
          position?: number
          title: string
        }
        Update: {
          guide_id?: number | null
          id?: never
          parent_id?: number | null
          position?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "guide_menu_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guide_menu_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "guide_menu"
            referencedColumns: ["id"]
          },
        ]
      }
      guide_steps: {
        Row: {
          body: string
          guide_id: number
          id: number
          position: number
          title: string
        }
        Insert: {
          body: string
          guide_id: number
          id?: never
          position: number
          title: string
        }
        Update: {
          body?: string
          guide_id?: number
          id?: never
          position?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "guide_steps_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
        ]
      }
      guide_tools: {
        Row: {
          guide_id: number
          tool_id: number
        }
        Insert: {
          guide_id: number
          tool_id: number
        }
        Update: {
          guide_id?: number
          tool_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "guide_tools_guide_id_fkey"
            columns: ["guide_id"]
            isOneToOne: false
            referencedRelation: "guides"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guide_tools_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      guides: {
        Row: {
          id: number
          materials: string[]
          title: string
        }
        Insert: {
          id?: never
          materials?: string[]
          title: string
        }
        Update: {
          id?: never
          materials?: string[]
          title?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
          updated_at: string
          username: string
        }
        Insert: {
          created_at?: string
          id: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          username: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          id: number
          kind: Database["public"]["Enums"]["report_kind"]
          note: string | null
          reported_by: string | null
          station_id: number
          status: Database["public"]["Enums"]["report_status"]
          tool_id: number | null
        }
        Insert: {
          created_at?: string
          id?: never
          kind: Database["public"]["Enums"]["report_kind"]
          note?: string | null
          reported_by?: string | null
          station_id: number
          status?: Database["public"]["Enums"]["report_status"]
          tool_id?: number | null
        }
        Update: {
          created_at?: string
          id?: never
          kind?: Database["public"]["Enums"]["report_kind"]
          note?: string | null
          reported_by?: string | null
          station_id?: number
          status?: Database["public"]["Enums"]["report_status"]
          tool_id?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      station_tools: {
        Row: {
          station_id: number
          status: Database["public"]["Enums"]["tool_status"]
          tool_id: number
        }
        Insert: {
          station_id: number
          status?: Database["public"]["Enums"]["tool_status"]
          tool_id: number
        }
        Update: {
          station_id?: number
          status?: Database["public"]["Enums"]["tool_status"]
          tool_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "station_tools_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "stations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "station_tools_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      stations: {
        Row: {
          address: string | null
          created_at: string
          id: number
          lat: number
          lng: number
          name: string | null
          operator: string | null
          osm_id: string | null
          status: Database["public"]["Enums"]["station_status"]
          status_updated_at: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          id?: never
          lat: number
          lng: number
          name?: string | null
          operator?: string | null
          osm_id?: string | null
          status?: Database["public"]["Enums"]["station_status"]
          status_updated_at?: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: never
          lat?: number
          lng?: number
          name?: string | null
          operator?: string | null
          osm_id?: string | null
          status?: Database["public"]["Enums"]["station_status"]
          status_updated_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      tools: {
        Row: {
          id: number
          name: string
        }
        Insert: {
          id?: never
          name: string
        }
        Update: {
          id?: never
          name?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_station: {
        Args: {
          station_address?: string
          station_lat: number
          station_lng: number
          station_name?: string
          station_operator?: string
          tool_ids?: number[]
        }
        Returns: number
      }
      delete_station: {
        Args: { target_station_id: number }
        Returns: undefined
      }
      resolve_problem: {
        Args: { target_station_id: number; target_tool_id?: number }
        Returns: undefined
      }
      update_station: {
        Args: {
          station_address: string
          station_lat: number
          station_lng: number
          station_name: string
          station_operator: string
          station_status: Database["public"]["Enums"]["station_status"]
          target_station_id: number
          tool_ids: number[]
          tool_statuses: Database["public"]["Enums"]["tool_status"][]
        }
        Returns: undefined
      }
    }
    Enums: {
      report_kind:
        | "fehlt"
        | "defekt"
        | "beschädigt"
        | "gesperrt"
        | "abgebaut"
        | "sonstiges"
      report_status: "offen" | "erledigt"
      station_status: "verfügbar" | "nicht verfügbar"
      tool_status: "vorhanden" | "fehlt" | "defekt"
      user_role: "superadmin" | "admin" | "user"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      report_kind: [
        "fehlt",
        "defekt",
        "beschädigt",
        "gesperrt",
        "abgebaut",
        "sonstiges",
      ],
      report_status: ["offen", "erledigt"],
      station_status: ["verfügbar", "nicht verfügbar"],
      tool_status: ["vorhanden", "fehlt", "defekt"],
      user_role: ["superadmin", "admin", "user"],
    },
  },
} as const
