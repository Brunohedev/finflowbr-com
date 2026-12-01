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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      account_deletion_requests: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string | null
          reason: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          name?: string | null
          reason?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          reason?: string | null
          status?: string
        }
        Relationships: []
      }
      admin_access: {
        Row: {
          created_at: string | null
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
        }
        Update: {
          created_at?: string | null
          email?: string
        }
        Relationships: []
      }
      admin_invites: {
        Row: {
          access_type: string | null
          created_at: string | null
          email: string
          id: string
        }
        ComputedFields: never
        Insert: {
          access_type?: string | null
          created_at?: string | null
          email: string
          id?: string
        }
        Update: {
          access_type?: string | null
          created_at?: string | null
          email?: string
          id?: string
        }
        Relationships: []
      }
      billing_consents: {
        Row: {
          accepted_at: string
          billing_interval: string
          checkout_session_id: string | null
          currency: string
          id: string
          interval_count: number
          plan: string
          price_id: string
          stripe_customer_id: string
          stripe_subscription_id: string | null
          terms_locale: string
          terms_text: string
          terms_version: string
          trial_seconds: number
          unit_amount: number
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string
          billing_interval: string
          checkout_session_id?: string | null
          currency: string
          id?: string
          interval_count: number
          plan: string
          price_id: string
          stripe_customer_id: string
          stripe_subscription_id?: string | null
          terms_locale: string
          terms_text: string
          terms_version: string
          trial_seconds: number
          unit_amount: number
        }
        Update: {
          accepted_at?: string
          billing_interval?: string
          checkout_session_id?: string | null
          currency?: string
          id?: string
          interval_count?: number
          plan?: string
          price_id?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string | null
          terms_locale?: string
          terms_text?: string
          terms_version?: string
          trial_seconds?: number
          unit_amount?: number
        }
        Relationships: []
      }
      billing_regions: {
        Row: {
          activation_attempts: number
          activation_failed_at: string | null
          activation_review_at: string | null
          activation_review_reason: string | null
          activation_session_id: string | null
          country: string
          created_at: string
          currency: string
          last_card_country: string | null
          last_mismatch_at: string | null
          locked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activation_attempts?: number
          activation_failed_at?: string | null
          activation_review_at?: string | null
          activation_review_reason?: string | null
          activation_session_id?: string | null
          country: string
          created_at?: string
          currency: string
          last_card_country?: string | null
          last_mismatch_at?: string | null
          locked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          activation_attempts?: number
          activation_failed_at?: string | null
          activation_review_at?: string | null
          activation_review_reason?: string | null
          activation_session_id?: string | null
          country?: string
          created_at?: string
          currency?: string
          last_card_country?: string | null
          last_mismatch_at?: string | null
          locked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      budgets: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          month: string | null
          spent: number | null
          total: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          month?: string | null
          spent?: number | null
          total?: number | null
          user_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          month?: string | null
          spent?: number | null
          total?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      finance_data: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      plaid_connections: {
        Row: {
          access_token: string
          created_at: string | null
          item_id: string | null
          last_bank_refresh_at: string | null
          sync_cursor: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          created_at?: string | null
          item_id?: string | null
          last_bank_refresh_at?: string | null
          sync_cursor?: string | null
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string | null
          item_id?: string | null
          last_bank_refresh_at?: string | null
          sync_cursor?: string | null
          user_id?: string
        }
        Relationships: []
      }
      pluggy_connections: {
        Row: {
          created_at: string | null
          item_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          item_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          item_id?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sales_funnel_events: {
        Row: {
          channel: string
          country: string | null
          cta_kind: string | null
          event_type: string
          id: string
          influencer: string | null
          occurred_at: string
          path: string | null
          plan: string | null
          referrer_host: string | null
          session_id: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          country?: string | null
          cta_kind?: string | null
          event_type: string
          id?: string
          influencer?: string | null
          occurred_at?: string
          path?: string | null
          plan?: string | null
          referrer_host?: string | null
          session_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitor_id: string
        }
        Update: {
          channel?: string
          country?: string | null
          cta_kind?: string | null
          event_type?: string
          id?: string
          influencer?: string | null
          occurred_at?: string
          path?: string | null
          plan?: string | null
          referrer_host?: string | null
          session_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      sales_visitor_links: {
        Row: {
          channel: string
          country: string | null
          created_at: string
          influencer: string | null
          user_id: string
          utm_campaign: string | null
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          country?: string | null
          created_at?: string
          influencer?: string | null
          user_id: string
          utm_campaign?: string | null
          visitor_id: string
        }
        Update: {
          channel?: string
          country?: string | null
          created_at?: string
          influencer?: string | null
          user_id?: string
          utm_campaign?: string | null
          visitor_id?: string
        }
        Relationships: []
      }
      stripe_events: {
        Row: {
          attempts: number
          checkout_session_id: string | null
          created_at: string
          event_created: string
          event_id: string
          fencing_token: number
          last_error_code: string | null
          lease_owner: string | null
          lease_until: string | null
          next_attempt_at: string
          processed_at: string | null
          received_at: string
          reservation_generation: number | null
          reservation_id: string | null
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          checkout_session_id?: string | null
          created_at?: string
          event_created: string
          event_id: string
          fencing_token?: number
          last_error_code?: string | null
          lease_owner?: string | null
          lease_until?: string | null
          next_attempt_at?: string
          processed_at?: string | null
          received_at?: string
          reservation_generation?: number | null
          reservation_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          checkout_session_id?: string | null
          created_at?: string
          event_created?: string
          event_id?: string
          fencing_token?: number
          last_error_code?: string | null
          lease_owner?: string | null
          lease_until?: string | null
          next_attempt_at?: string
          processed_at?: string | null
          received_at?: string
          reservation_generation?: number | null
          reservation_id?: string | null
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at: string | null
          cancel_at_period_end: boolean
          created_at: string
          currency: string | null
          current_period_end: string | null
          id: string
          plan: string | null
          price_id: string | null
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          sync_generation: number
          synced_at: string
          trial_end: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          id?: string
          plan?: string | null
          price_id?: string | null
          status: string
          stripe_customer_id: string
          stripe_subscription_id: string
          sync_generation?: number
          synced_at?: string
          trial_end?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at?: string | null
          cancel_at_period_end?: boolean
          created_at?: string
          currency?: string | null
          current_period_end?: string | null
          id?: string
          plan?: string | null
          price_id?: string | null
          status?: string
          stripe_customer_id?: string
          stripe_subscription_id?: string
          sync_generation?: number
          synced_at?: string
          trial_end?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sync_locks: {
        Row: {
          locked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          locked_at?: string
          user_id: string
        }
        Update: {
          locked_at?: string
          user_id?: string
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number | null
          category: string | null
          created_at: string | null
          date: string | null
          id: string
          name: string | null
          plaid_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          category?: string | null
          created_at?: string | null
          date?: string | null
          id?: string
          name?: string | null
          plaid_id?: string | null
          user_id?: string | null
        }
        Update: {
          amount?: number | null
          category?: string | null
          created_at?: string | null
          date?: string | null
          id?: string
          name?: string | null
          plaid_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      trial_reservations: {
        Row: {
          checkout_expires_at: string | null
          checkout_session_id: string | null
          consumed_at: string | null
          created_at: string
          email_normalized: string
          generation: number
          id: string
          released_at: string | null
          reserved_at: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checkout_expires_at?: string | null
          checkout_session_id?: string | null
          consumed_at?: string | null
          created_at?: string
          email_normalized: string
          generation?: number
          id?: string
          released_at?: string | null
          reserved_at?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          checkout_expires_at?: string | null
          checkout_session_id?: string | null
          consumed_at?: string | null
          created_at?: string
          email_normalized?: string
          generation?: number
          id?: string
          released_at?: string | null
          reserved_at?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_entitlements: {
        Row: {
          access_type: string
          created_at: string | null
          id: string
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          access_type?: string
          created_at?: string | null
          id?: string
          source?: string
          user_id?: string | null
        }
        Update: {
          access_type?: string
          created_at?: string | null
          id?: string
          source?: string
          user_id?: string | null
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
        ComputedFields: never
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
      claim_stripe_event: {
        Args: {
          _customer_id?: string
          _event_created: string
          _event_id: string
          _lease_seconds?: number
          _owner: string
          _reservation_generation?: number
          _reservation_id?: string
          _session_id?: string
          _subscription_id?: string
          _type: string
        }
        Returns: number
      }
      complete_stripe_event: {
        Args: { _event_id: string; _owner: string; _token: number }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      release_stripe_event: {
        Args: {
          _error_code?: string
          _event_id: string
          _owner: string
          _retry_seconds?: number
          _token: number
        }
        Returns: boolean
      }
      reserve_trial: {
        Args: { _email: string; _user_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin"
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
      app_role: ["admin"],
    },
  },
} as const
