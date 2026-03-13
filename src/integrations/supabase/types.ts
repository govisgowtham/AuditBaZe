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
      activity_logs: {
        Row: {
          action: string
          created_at: string
          detail: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
        }
        Insert: {
          action: string
          created_at?: string
          detail?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
        }
        Update: {
          action?: string
          created_at?: string
          detail?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
        }
        Relationships: []
      }
      alert_logs: {
        Row: {
          alert_date: string
          id: string
          shown_at: string
          user_id: string
        }
        Insert: {
          alert_date?: string
          id?: string
          shown_at?: string
          user_id: string
        }
        Update: {
          alert_date?: string
          id?: string
          shown_at?: string
          user_id?: string
        }
        Relationships: []
      }
      businesses: {
        Row: {
          business_name: string
          business_type: string | null
          client_id: string
          created_at: string
          deleted_at: string | null
          email: string | null
          gst_number: string | null
          has_missing_docs: boolean
          id: string
          pan_number: string | null
          phone: string | null
          status: string
          updated_at: string
        }
        Insert: {
          business_name: string
          business_type?: string | null
          client_id: string
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          gst_number?: string | null
          has_missing_docs?: boolean
          id?: string
          pan_number?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          business_name?: string
          business_type?: string | null
          client_id?: string
          created_at?: string
          deleted_at?: string | null
          email?: string | null
          gst_number?: string | null
          has_missing_docs?: boolean
          id?: string
          pan_number?: string | null
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "businesses_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          client_name: string
          created_at: string
          email: string | null
          has_missing_docs: boolean
          id: string
          phone: string | null
          status: string
          updated_at: string
        }
        Insert: {
          client_name: string
          created_at?: string
          email?: string | null
          has_missing_docs?: boolean
          id?: string
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          client_name?: string
          created_at?: string
          email?: string | null
          has_missing_docs?: boolean
          id?: string
          phone?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      compliance: {
        Row: {
          assigned_employee_id: string | null
          business_id: string
          completed_at: string | null
          completed_by: string | null
          compliance_type: string
          created_at: string
          document_name: string | null
          expiry_date: string | null
          frequency: string
          id: string
          is_required: boolean
          last_filed_date: string | null
          next_due_date: string | null
          notes: string | null
          reminder_sent_days: number[] | null
          status: string
          updated_at: string
          uploaded_document: string | null
        }
        Insert: {
          assigned_employee_id?: string | null
          business_id: string
          completed_at?: string | null
          completed_by?: string | null
          compliance_type: string
          created_at?: string
          document_name?: string | null
          expiry_date?: string | null
          frequency: string
          id?: string
          is_required?: boolean
          last_filed_date?: string | null
          next_due_date?: string | null
          notes?: string | null
          reminder_sent_days?: number[] | null
          status?: string
          updated_at?: string
          uploaded_document?: string | null
        }
        Update: {
          assigned_employee_id?: string | null
          business_id?: string
          completed_at?: string | null
          completed_by?: string | null
          compliance_type?: string
          created_at?: string
          document_name?: string | null
          expiry_date?: string | null
          frequency?: string
          id?: string
          is_required?: boolean
          last_filed_date?: string | null
          next_due_date?: string | null
          notes?: string | null
          reminder_sent_days?: number[] | null
          status?: string
          updated_at?: string
          uploaded_document?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "compliance_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      credential_access_logs: {
        Row: {
          action: string
          created_at: string
          credential_id: string
          id: string
          ip_address: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          credential_id: string
          id?: string
          ip_address?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          credential_id?: string
          id?: string
          ip_address?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "credential_access_logs_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "credentials"
            referencedColumns: ["id"]
          },
        ]
      }
      credentials: {
        Row: {
          business_id: string | null
          client_id: string
          created_at: string
          created_by: string | null
          credential_name: string
          encrypted_password: string
          id: string
          notes: string | null
          updated_at: string
          username: string
          website: string | null
        }
        Insert: {
          business_id?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          credential_name: string
          encrypted_password: string
          id?: string
          notes?: string | null
          updated_at?: string
          username: string
          website?: string | null
        }
        Update: {
          business_id?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          credential_name?: string
          encrypted_password?: string
          id?: string
          notes?: string | null
          updated_at?: string
          username?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "credentials_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "credentials_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_stats: {
        Row: {
          avg_compliance_health: number
          id: string
          missing_doc_count: number
          overdue_count: number
          total_businesses: number
          total_clients: number
          updated_at: string
        }
        Insert: {
          avg_compliance_health?: number
          id?: string
          missing_doc_count?: number
          overdue_count?: number
          total_businesses?: number
          total_clients?: number
          updated_at?: string
        }
        Update: {
          avg_compliance_health?: number
          id?: string
          missing_doc_count?: number
          overdue_count?: number
          total_businesses?: number
          total_clients?: number
          updated_at?: string
        }
        Relationships: []
      }
      document_files: {
        Row: {
          deleted_at: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          mime_type: string | null
          status: string
          subfolder_id: string
          uploaded_at: string
        }
        Insert: {
          deleted_at?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          status?: string
          subfolder_id: string
          uploaded_at?: string
        }
        Update: {
          deleted_at?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          mime_type?: string | null
          status?: string
          subfolder_id?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_files_subfolder_id_fkey"
            columns: ["subfolder_id"]
            isOneToOne: false
            referencedRelation: "document_subfolders"
            referencedColumns: ["id"]
          },
        ]
      }
      document_folders: {
        Row: {
          business_id: string
          created_at: string
          folder_name: string
          id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          folder_name: string
          id?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          folder_name?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_folders_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      document_requests: {
        Row: {
          business_id: string | null
          client_id: string
          created_at: string
          document_name: string
          fulfilled_at: string | null
          id: string
          notes: string | null
          requested_by: string
          status: string
          subfolder_id: string | null
        }
        Insert: {
          business_id?: string | null
          client_id: string
          created_at?: string
          document_name: string
          fulfilled_at?: string | null
          id?: string
          notes?: string | null
          requested_by: string
          status?: string
          subfolder_id?: string | null
        }
        Update: {
          business_id?: string | null
          client_id?: string
          created_at?: string
          document_name?: string
          fulfilled_at?: string | null
          id?: string
          notes?: string | null
          requested_by?: string
          status?: string
          subfolder_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "document_requests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_requests_subfolder_id_fkey"
            columns: ["subfolder_id"]
            isOneToOne: false
            referencedRelation: "document_subfolders"
            referencedColumns: ["id"]
          },
        ]
      }
      document_share_links: {
        Row: {
          accessed_at: string | null
          created_at: string
          created_by: string
          expires_at: string
          file_id: string
          id: string
          permission: string
          token: string
        }
        Insert: {
          accessed_at?: string | null
          created_at?: string
          created_by: string
          expires_at?: string
          file_id: string
          id?: string
          permission?: string
          token?: string
        }
        Update: {
          accessed_at?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          file_id?: string
          id?: string
          permission?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_share_links_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "document_files"
            referencedColumns: ["id"]
          },
        ]
      }
      document_shares: {
        Row: {
          created_at: string
          file_id: string
          id: string
          permission: string
          shared_by: string
          shared_with: string
        }
        Insert: {
          created_at?: string
          file_id: string
          id?: string
          permission?: string
          shared_by: string
          shared_with: string
        }
        Update: {
          created_at?: string
          file_id?: string
          id?: string
          permission?: string
          shared_by?: string
          shared_with?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_shares_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "document_files"
            referencedColumns: ["id"]
          },
        ]
      }
      document_subfolders: {
        Row: {
          created_at: string
          folder_id: string
          id: string
          is_required: boolean
          subfolder_name: string
        }
        Insert: {
          created_at?: string
          folder_id: string
          id?: string
          is_required?: boolean
          subfolder_name: string
        }
        Update: {
          created_at?: string
          folder_id?: string
          id?: string
          is_required?: boolean
          subfolder_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "document_subfolders_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "document_folders"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_client_assignments: {
        Row: {
          client_id: string
          created_at: string
          employee_user_id: string
          id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          employee_user_id: string
          id?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          employee_user_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_client_assignments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_items: {
        Row: {
          amount: number
          created_at: string
          description: string
          id: string
          invoice_id: string
          ticket_id: string | null
          work_date: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          description: string
          id?: string
          invoice_id: string
          ticket_id?: string | null
          work_date?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string
          id?: string
          invoice_id?: string
          ticket_id?: string | null
          work_date?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invoice_items_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invoice_items_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      invoices: {
        Row: {
          client_id: string
          company_address: string | null
          company_gst: string | null
          company_name: string | null
          company_pan: string | null
          created_at: string
          due_date: string | null
          id: string
          invoice_date: string
          invoice_number: string
          notes: string | null
          status: string
          subtotal: number
          tax_amount: number
          tax_rate: number
          total_amount: number
          updated_at: string
        }
        Insert: {
          client_id: string
          company_address?: string | null
          company_gst?: string | null
          company_name?: string | null
          company_pan?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_date?: string
          invoice_number: string
          notes?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          total_amount?: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          company_address?: string | null
          company_gst?: string | null
          company_name?: string | null
          company_pan?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          invoice_date?: string
          invoice_number?: string
          notes?: string | null
          status?: string
          subtotal?: number
          tax_amount?: number
          tax_rate?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "invoices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      otp_codes: {
        Row: {
          code: string
          created_at: string
          email: string
          expires_at: string
          id: string
          purpose: string
          used: boolean
        }
        Insert: {
          code: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          purpose?: string
          used?: boolean
        }
        Update: {
          code?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          purpose?: string
          used?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_status: string
          client_id: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          role: string
          updated_at: string
          user_id: string
        }
        Insert: {
          account_status?: string
          client_id?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_status?: string
          client_id?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          amount: number
          assigned_employee_id: string | null
          business_id: string | null
          client_id: string
          created_at: string
          description: string | null
          id: string
          status: string
          ticket_number: string
          updated_at: string
          work_date: string
          work_type: string
        }
        Insert: {
          amount?: number
          assigned_employee_id?: string | null
          business_id?: string | null
          client_id: string
          created_at?: string
          description?: string | null
          id?: string
          status?: string
          ticket_number?: string
          updated_at?: string
          work_date?: string
          work_type: string
        }
        Update: {
          amount?: number
          assigned_employee_id?: string | null
          business_id?: string | null
          client_id?: string
          created_at?: string
          description?: string | null
          id?: string
          status?: string
          ticket_number?: string
          updated_at?: string
          work_date?: string
          work_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tickets_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_business_access: {
        Row: {
          business_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_business_access_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_module_permissions: {
        Row: {
          can_create: boolean
          can_delete: boolean
          can_edit: boolean
          can_share: boolean
          can_view: boolean
          created_at: string
          id: string
          module: string
          updated_at: string
          user_id: string
        }
        Insert: {
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_share?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module: string
          updated_at?: string
          user_id: string
        }
        Update: {
          can_create?: boolean
          can_delete?: boolean
          can_edit?: boolean
          can_share?: boolean
          can_view?: boolean
          created_at?: string
          id?: string
          module?: string
          updated_at?: string
          user_id?: string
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
          role?: Database["public"]["Enums"]["app_role"]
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
      cleanup_expired_otps: { Args: never; Returns: undefined }
      get_compliance_health: {
        Args: { p_business_id: string }
        Returns: number
      }
      get_user_client_id: { Args: { _user_id: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_employee_assigned_to_client: {
        Args: { _client_id: string; _user_id: string }
        Returns: boolean
      }
      recompute_missing_doc_flags: { Args: never; Returns: undefined }
      refresh_dashboard_stats: { Args: never; Returns: undefined }
      update_compliance_statuses: { Args: never; Returns: undefined }
      user_has_business_access: {
        Args: { _business_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "employee" | "client"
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
      app_role: ["admin", "employee", "client"],
    },
  },
} as const
