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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      action_notification_recipients: {
        Row: {
          action: string
          created_at: string
          email: string[] | null
          id: string
          roles: Database["public"]["Enums"]["app_role"][] | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          email?: string[] | null
          id?: string
          roles?: Database["public"]["Enums"]["app_role"][] | null
          updated_at?: string
        }
        Update: {
          action?: string
          created_at?: string
          email?: string[] | null
          id?: string
          roles?: Database["public"]["Enums"]["app_role"][] | null
          updated_at?: string
        }
        Relationships: []
      }
      affiliate_campaign: {
        Row: {
          can_combine: boolean
          code: string | null
          commission_type: string
          commission_value: number
          created_at: string
          end_date: string | null
          id: string
          is_permanent: boolean
          is_suspended: boolean
          name: string
          requires_code: boolean
          start_date: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          can_combine?: boolean
          code?: string | null
          commission_type: string
          commission_value: number
          created_at?: string
          end_date?: string | null
          id?: string
          is_permanent?: boolean
          is_suspended?: boolean
          name: string
          requires_code?: boolean
          start_date?: string | null
          updated_at?: string
        }
        Update: {
          can_combine?: boolean
          code?: string | null
          commission_type?: string
          commission_value?: number
          created_at?: string
          end_date?: string | null
          id?: string
          is_permanent?: boolean
          is_suspended?: boolean
          name?: string
          requires_code?: boolean
          start_date?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      affiliate_transactions: {
        Row: {
          affiliate_id: string
          commission_amount: number
          commission_type: string
          commission_value: number
          confirmed_at: string | null
          created_at: string
          id: string
          intervention_id: string
          paid_at: string | null
          revenue_amount: number
          status: string
        }
        ComputedFields: never
        Insert: {
          affiliate_id: string
          commission_amount: number
          commission_type: string
          commission_value: number
          confirmed_at?: string | null
          created_at?: string
          id?: string
          intervention_id: string
          paid_at?: string | null
          revenue_amount: number
          status?: string
        }
        Update: {
          affiliate_id?: string
          commission_amount?: number
          commission_type?: string
          commission_value?: number
          confirmed_at?: string | null
          created_at?: string
          id?: string
          intervention_id?: string
          paid_at?: string | null
          revenue_amount?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "affiliate_transactions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "affiliate_transactions_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      affiliates: {
        Row: {
          address: string | null
          city: string | null
          code: string
          commission_type: string
          commission_value: number
          created_at: string
          email: string
          first_name: string
          id: string
          is_active: boolean
          last_name: string
          notes: string | null
          phone: string
          postal_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          code: string
          commission_type: string
          commission_value: number
          created_at?: string
          email: string
          first_name: string
          id?: string
          is_active?: boolean
          last_name: string
          notes?: string | null
          phone: string
          postal_code?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          code?: string
          commission_type?: string
          commission_value?: number
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          is_active?: boolean
          last_name?: string
          notes?: string | null
          phone?: string
          postal_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      agent_receiver: {
        Row: {
          created_at: string
          first_name: string
          id: string
          last_name: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_name: string
          id?: string
          last_name: string
          phone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
      article_tags: {
        Row: {
          article_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          tag_id: string
        }
        Update: {
          article_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "article_tags_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "article_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      articles: {
        Row: {
          author_id: string
          body: string
          cover_image_alt: string | null
          cover_image_height: number | null
          cover_image_size_kb: number | null
          cover_image_url: string | null
          cover_image_width: number | null
          created_at: string
          excerpt: string | null
          id: string
          published_at: string | null
          slug: string
          status: Database["public"]["Enums"]["article_status"]
          theme_id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          cover_image_alt?: string | null
          cover_image_height?: number | null
          cover_image_size_kb?: number | null
          cover_image_url?: string | null
          cover_image_width?: number | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          slug: string
          status?: Database["public"]["Enums"]["article_status"]
          theme_id?: string
          title: string
          updated_at?: string
        }
        Update: {
          author_id?: string
          body?: string
          cover_image_alt?: string | null
          cover_image_height?: number | null
          cover_image_size_kb?: number | null
          cover_image_url?: string | null
          cover_image_width?: number | null
          created_at?: string
          excerpt?: string | null
          id?: string
          published_at?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["article_status"]
          theme_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "articles_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "authors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "articles_theme_id_fkey"
            columns: ["theme_id"]
            isOneToOne: false
            referencedRelation: "themes"
            referencedColumns: ["id"]
          },
        ]
      }
      authors: {
        Row: {
          created_at: string
          id: string
          lastname: string
          linkedin_url: string | null
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          lastname: string
          linkedin_url?: string | null
          name: string
        }
        Update: {
          created_at?: string
          id?: string
          lastname?: string
          linkedin_url?: string | null
          name?: string
        }
        Relationships: []
      }
      b2b_contact_requests: {
        Row: {
          company: string | null
          consent: boolean
          created_at: string
          email: string
          email_error: string | null
          email_sent_at: string | null
          email_status: string | null
          first_name: string
          id: string
          last_name: string
          message: string
          phone: string | null
          reference: string
          request_type: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          consent?: boolean
          created_at?: string
          email: string
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          first_name: string
          id?: string
          last_name: string
          message: string
          phone?: string | null
          reference: string
          request_type: string
          status?: string
          updated_at?: string
        }
        Update: {
          company?: string | null
          consent?: boolean
          created_at?: string
          email?: string
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          first_name?: string
          id?: string
          last_name?: string
          message?: string
          phone?: string | null
          reference?: string
          request_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      b2b_demo_requests: {
        Row: {
          calendar_url: string | null
          calendly_event_uri: string | null
          calendly_invitee_uri: string | null
          company: string
          consent: boolean
          created_at: string
          email: string
          email_error: string | null
          email_sent_at: string | null
          email_status: string | null
          first_name: string
          format: string
          id: string
          last_name: string
          objectives: string
          phone: string | null
          reference: string
          scheduled_at: string | null
          scheduled_timezone: string | null
          siret: string
          status: string
          team_size: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calendar_url?: string | null
          calendly_event_uri?: string | null
          calendly_invitee_uri?: string | null
          company: string
          consent?: boolean
          created_at?: string
          email: string
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          first_name: string
          format?: string
          id?: string
          last_name: string
          objectives: string
          phone?: string | null
          reference: string
          scheduled_at?: string | null
          scheduled_timezone?: string | null
          siret: string
          status?: string
          team_size?: string | null
          updated_at?: string
        }
        Update: {
          calendar_url?: string | null
          calendly_event_uri?: string | null
          calendly_invitee_uri?: string | null
          company?: string
          consent?: boolean
          created_at?: string
          email?: string
          email_error?: string | null
          email_sent_at?: string | null
          email_status?: string | null
          first_name?: string
          format?: string
          id?: string
          last_name?: string
          objectives?: string
          phone?: string | null
          reference?: string
          scheduled_at?: string | null
          scheduled_timezone?: string | null
          siret?: string
          status?: string
          team_size?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      b2b_email_change_requests: {
        Row: {
          code_hash: string
          confirmed_at: string | null
          created_at: string
          expires_at: string
          id: string
          new_email: string
          partner_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          confirmed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          new_email: string
          partner_id: string
          user_id?: string | null
        }
        Update: {
          code_hash?: string
          confirmed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          new_email?: string
          partner_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_email_change_requests_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "b2b_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_email_change_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_invoice_payments: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          invoice_id: string
          paid_at: string | null
          partner_id: string
          provider: string
          provider_payment_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id: string
          paid_at?: string | null
          partner_id: string
          provider?: string
          provider_payment_id?: string | null
          status?: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          invoice_id?: string
          paid_at?: string | null
          partner_id?: string
          provider?: string
          provider_payment_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_invoice_payments_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "b2b_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_invoice_payments_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "b2b_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_invoices: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          number: string | null
          paid_at: string | null
          partner_id: string
          pdf_url: string | null
          period_end: string | null
          period_start: string | null
          sent_at: string | null
          status: string
          total_ht: number
          total_ttc: number
          updated_at: string
          vat_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          number?: string | null
          paid_at?: string | null
          partner_id: string
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          sent_at?: string | null
          status?: string
          total_ht?: number
          total_ttc?: number
          updated_at?: string
          vat_amount?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          number?: string | null
          paid_at?: string | null
          partner_id?: string
          pdf_url?: string | null
          period_end?: string | null
          period_start?: string | null
          sent_at?: string | null
          status?: string
          total_ht?: number
          total_ttc?: number
          updated_at?: string
          vat_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "b2b_invoices_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_invoices_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "b2b_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_invoices_lines: {
        Row: {
          amount: number
          base_ht: number | null
          created_at: string
          details: NonNullable<Json>
          id: string
          intervention_id: string | null
          invoice_id: string
          label: string | null
          margin_ht: number
          vat_rate: number | null
        }
        ComputedFields: never
        Insert: {
          amount?: number
          base_ht?: number | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          intervention_id?: string | null
          invoice_id: string
          label?: string | null
          margin_ht?: number
          vat_rate?: number | null
        }
        Update: {
          amount?: number
          base_ht?: number | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          intervention_id?: string | null
          invoice_id?: string
          label?: string | null
          margin_ht?: number
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_invoices_lines_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_invoices_lines_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "b2b_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_notification_recipients: {
        Row: {
          action: string
          created_at: string
          email: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          email: string
          id?: string
          updated_at?: string
        }
        Update: {
          action?: string
          created_at?: string
          email?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      b2b_partners: {
        Row: {
          address: string | null
          city: string | null
          company_name: string
          construction_company: boolean
          contact_email: string | null
          contact_firstname: string | null
          contact_lastname: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          is_test_account: boolean
          last_access_resend_at: string | null
          postal_code: string | null
          reset_email_enabled: boolean
          siret: string | null
          updated_at: string
          user_id: string | null
          vat_number: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          company_name: string
          construction_company?: boolean
          contact_email?: string | null
          contact_firstname?: string | null
          contact_lastname?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_test_account?: boolean
          last_access_resend_at?: string | null
          postal_code?: string | null
          reset_email_enabled?: boolean
          siret?: string | null
          updated_at?: string
          user_id?: string | null
          vat_number?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company_name?: string
          construction_company?: boolean
          contact_email?: string | null
          contact_firstname?: string | null
          contact_lastname?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_test_account?: boolean
          last_access_resend_at?: string | null
          postal_code?: string | null
          reset_email_enabled?: boolean
          siret?: string | null
          updated_at?: string
          user_id?: string | null
          vat_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_partners_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_partners_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_qualification_requests: {
        Row: {
          activity_type: string | null
          code_attempts: number
          code_expires_at: string | null
          code_hash: string | null
          code_resend_available_at: string | null
          code_resend_count: number
          code_verified_at: string | null
          company_city: string | null
          company_name: string | null
          company_postal_code: string | null
          consent: boolean
          created_at: string
          email: string
          email_error: string | null
          email_resend_available_at: string | null
          email_resend_count: number
          email_sent_at: string | null
          email_status: string | null
          first_name: string
          full_name: string
          id: string
          ip_address: string | null
          last_name: string
          managed_sites_count: string | null
          phone: string
          profile_completed_at: string | null
          profile_token_expires_at: string | null
          profile_token_hash: string | null
          reference: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          siret: string
          status: string
          updated_at: string
          verified_at: string | null
          verify_token_expires_at: string | null
          verify_token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type?: string | null
          code_attempts?: number
          code_expires_at?: string | null
          code_hash?: string | null
          code_resend_available_at?: string | null
          code_resend_count?: number
          code_verified_at?: string | null
          company_city?: string | null
          company_name?: string | null
          company_postal_code?: string | null
          consent?: boolean
          created_at?: string
          email: string
          email_error?: string | null
          email_resend_available_at?: string | null
          email_resend_count?: number
          email_sent_at?: string | null
          email_status?: string | null
          first_name: string
          full_name: string
          id?: string
          ip_address?: string | null
          last_name: string
          managed_sites_count?: string | null
          phone: string
          profile_completed_at?: string | null
          profile_token_expires_at?: string | null
          profile_token_hash?: string | null
          reference: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          siret: string
          status?: string
          updated_at?: string
          verified_at?: string | null
          verify_token_expires_at?: string | null
          verify_token_hash?: string | null
        }
        Update: {
          activity_type?: string | null
          code_attempts?: number
          code_expires_at?: string | null
          code_hash?: string | null
          code_resend_available_at?: string | null
          code_resend_count?: number
          code_verified_at?: string | null
          company_city?: string | null
          company_name?: string | null
          company_postal_code?: string | null
          consent?: boolean
          created_at?: string
          email?: string
          email_error?: string | null
          email_resend_available_at?: string | null
          email_resend_count?: number
          email_sent_at?: string | null
          email_status?: string | null
          first_name?: string
          full_name?: string
          id?: string
          ip_address?: string | null
          last_name?: string
          managed_sites_count?: string | null
          phone?: string
          profile_completed_at?: string | null
          profile_token_expires_at?: string | null
          profile_token_hash?: string | null
          reference?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          siret?: string
          status?: string
          updated_at?: string
          verified_at?: string | null
          verify_token_expires_at?: string | null
          verify_token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "b2b_qualification_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_sites: {
        Row: {
          address: string
          city: string | null
          concierge_name: string | null
          concierge_phone: string | null
          created_at: string
          created_by: string | null
          details: string | null
          id: string
          is_active: boolean
          manager_name: string
          name: string
          partner_id: string
          postal_code: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          city?: string | null
          concierge_name?: string | null
          concierge_phone?: string | null
          created_at?: string
          created_by?: string | null
          details?: string | null
          id?: string
          is_active?: boolean
          manager_name: string
          name: string
          partner_id: string
          postal_code?: string | null
          type?: string
          updated_at?: string
        }
        Update: {
          address?: string
          city?: string | null
          concierge_name?: string | null
          concierge_phone?: string | null
          created_at?: string
          created_by?: string | null
          details?: string | null
          id?: string
          is_active?: boolean
          manager_name?: string
          name?: string
          partner_id?: string
          postal_code?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_sites_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_sites_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "b2b_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      b2b_test_interventions: {
        Row: {
          address: string
          b2b_order_reference: string | null
          b2b_site_id: string | null
          b2b_site_name: string | null
          category: string
          city: string
          client_email: string | null
          client_first_name: string
          client_last_name: string
          client_phone: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          partner_id: string
          payload: NonNullable<Json>
          photos: NonNullable<Json>
          postal_code: string
          priority: string | null
          prix_max: number | null
          prix_min: number | null
          questionnaire_answers: NonNullable<Json>
          reference: string
          scheduled_at: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          address: string
          b2b_order_reference?: string | null
          b2b_site_id?: string | null
          b2b_site_name?: string | null
          category: string
          city: string
          client_email?: string | null
          client_first_name: string
          client_last_name: string
          client_phone: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          partner_id: string
          payload?: NonNullable<Json>
          photos?: NonNullable<Json>
          postal_code: string
          priority?: string | null
          prix_max?: number | null
          prix_min?: number | null
          questionnaire_answers?: NonNullable<Json>
          reference: string
          scheduled_at?: string | null
          title: string
        }
        Update: {
          address?: string
          b2b_order_reference?: string | null
          b2b_site_id?: string | null
          b2b_site_name?: string | null
          category?: string
          city?: string
          client_email?: string | null
          client_first_name?: string
          client_last_name?: string
          client_phone?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          partner_id?: string
          payload?: NonNullable<Json>
          photos?: NonNullable<Json>
          postal_code?: string
          priority?: string | null
          prix_max?: number | null
          prix_min?: number | null
          questionnaire_answers?: NonNullable<Json>
          reference?: string
          scheduled_at?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "b2b_test_interventions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "b2b_test_interventions_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "b2b_partners"
            referencedColumns: ["id"]
          },
        ]
      }
      cancelled_assignments: {
        Row: {
          cancelled_at: string
          created_at: string
          id: string
          intervention_id: string
          reason: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string
          created_at?: string
          id?: string
          intervention_id: string
          reason: string
          technician_id: string
        }
        Update: {
          cancelled_at?: string
          created_at?: string
          id?: string
          intervention_id?: string
          reason?: string
          technician_id?: string
        }
        Relationships: []
      }
      commission_settings: {
        Row: {
          commission_rate: number
          created_at: string
          effective_from: string
          id: string
          partner_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          commission_rate?: number
          created_at?: string
          effective_from?: string
          id?: string
          partner_id?: string | null
          updated_at?: string
        }
        Update: {
          commission_rate?: number
          created_at?: string
          effective_from?: string
          id?: string
          partner_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      configuration_history: {
        Row: {
          change_reason: string | null
          changed_at: string
          changed_by: string
          field_name: string
          id: string
          new_value: string | null
          old_value: string | null
          record_id: string
          table_name: string
        }
        ComputedFields: never
        Insert: {
          change_reason?: string | null
          changed_at?: string
          changed_by: string
          field_name: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          record_id: string
          table_name: string
        }
        Update: {
          change_reason?: string | null
          changed_at?: string
          changed_by?: string
          field_name?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          record_id?: string
          table_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "configuration_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_zone_to_deploy: {
        Row: {
          city: string
          created_at: string
          id: string
          postal_code: number
        }
        ComputedFields: never
        Insert: {
          city: string
          created_at?: string
          id?: string
          postal_code: number
        }
        Update: {
          city?: string
          created_at?: string
          id?: string
          postal_code?: number
        }
        Relationships: []
      }
      declined_interventions: {
        Row: {
          created_at: string
          declined_at: string
          id: string
          intervention_id: string
          reason: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          declined_at?: string
          id?: string
          intervention_id: string
          reason: string
          technician_id: string
        }
        Update: {
          created_at?: string
          declined_at?: string
          id?: string
          intervention_id?: string
          reason?: string
          technician_id?: string
        }
        Relationships: []
      }
      dispatch_algorithm_config: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          updated_at: string
          weight_proximity: number
          weight_rating: number
          weight_skills: number
          weight_workload: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          updated_at?: string
          weight_proximity?: number
          weight_rating?: number
          weight_skills?: number
          weight_workload?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          updated_at?: string
          weight_proximity?: number
          weight_rating?: number
          weight_skills?: number
          weight_workload?: number
        }
        Relationships: [
          {
            foreignKeyName: "dispatch_algorithm_config_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      dispatch_attempts: {
        Row: {
          attempt_order: number
          created_at: string
          id: string
          intervention_id: string
          notified_at: string | null
          responded_at: string | null
          score: number
          score_breakdown: NonNullable<Json>
          status: string
          technician_id: string
          timeout_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_order?: number
          created_at?: string
          id?: string
          intervention_id: string
          notified_at?: string | null
          responded_at?: string | null
          score?: number
          score_breakdown?: NonNullable<Json>
          status?: string
          technician_id: string
          timeout_at?: string | null
          updated_at?: string
        }
        Update: {
          attempt_order?: number
          created_at?: string
          id?: string
          intervention_id?: string
          notified_at?: string | null
          responded_at?: string | null
          score?: number
          score_breakdown?: NonNullable<Json>
          status?: string
          technician_id?: string
          timeout_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dispatch_attempts_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dispatch_attempts_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      disputes: {
        Row: {
          admin_notes: string | null
          client_id: string | null
          client_notes: string | null
          created_at: string
          id: string
          intervention_id: string
          refund_amount: number | null
          refund_stripe_id: string | null
          refund_type: string | null
          resolution: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string
          technician_id: string | null
          technician_notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          client_id?: string | null
          client_notes?: string | null
          created_at?: string
          id?: string
          intervention_id: string
          refund_amount?: number | null
          refund_stripe_id?: string | null
          refund_type?: string | null
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          technician_id?: string | null
          technician_notes?: string | null
          updated_at?: string
        }
        Update: {
          admin_notes?: string | null
          client_id?: string | null
          client_notes?: string | null
          created_at?: string
          id?: string
          intervention_id?: string
          refund_amount?: number | null
          refund_stripe_id?: string | null
          refund_type?: string | null
          resolution?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          technician_id?: string | null
          technician_notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disputes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "disputes_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      document_number_backfill_20261031: {
        Row: {
          applied_at: string
          id: number
          intervention_id: string
          invoice_number_after: string | null
          invoice_number_before: string | null
          quote_number_after: string | null
          quote_number_before: string | null
          tracking_code: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          id?: never
          intervention_id: string
          invoice_number_after?: string | null
          invoice_number_before?: string | null
          quote_number_after?: string | null
          quote_number_before?: string | null
          tracking_code: string
        }
        Update: {
          applied_at?: string
          id?: never
          intervention_id?: string
          invoice_number_after?: string | null
          invoice_number_before?: string | null
          quote_number_after?: string | null
          quote_number_before?: string | null
          tracking_code?: string
        }
        Relationships: []
      }
      email_verification_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          token: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          token: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          token?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_verification_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      external_escalations: {
        Row: {
          category: string | null
          company_name: string | null
          created_at: string
          created_by: string | null
          id: string
          intervention_id: string
          notes: string | null
          price: number | null
          rating: number | null
          status: string
          technician_first_name: string | null
          technician_information: string | null
          technician_last_name: string | null
          technician_phone: string | null
          time_until_service: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          intervention_id: string
          notes?: string | null
          price?: number | null
          rating?: number | null
          status?: string
          technician_first_name?: string | null
          technician_information?: string | null
          technician_last_name?: string | null
          technician_phone?: string | null
          time_until_service?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          intervention_id?: string
          notes?: string | null
          price?: number | null
          rating?: number | null
          status?: string
          technician_first_name?: string | null
          technician_information?: string | null
          technician_last_name?: string | null
          technician_phone?: string | null
          time_until_service?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_escalations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "external_escalations_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_campaigns: {
        Row: {
          base_amount: number
          campaign_id: string | null
          code: string | null
          commission_type: string
          commission_value: number
          created_at: string
          discount_amount: number
          id: string
          intervention_id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          base_amount: number
          campaign_id?: string | null
          code?: string | null
          commission_type: string
          commission_value: number
          created_at?: string
          discount_amount: number
          id?: string
          intervention_id: string
          name: string
        }
        Update: {
          base_amount?: number
          campaign_id?: string | null
          code?: string | null
          commission_type?: string
          commission_value?: number
          created_at?: string
          discount_amount?: number
          id?: string
          intervention_id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_campaigns_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "affiliate_campaign"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_campaigns_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_cancellation_sms: {
        Row: {
          id: string
          intervention_id: string
          sent_at: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          intervention_id: string
          sent_at?: string
          technician_id: string
        }
        Update: {
          id?: string
          intervention_id?: string
          sent_at?: string
          technician_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_cancellation_sms_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_cancellation_sms_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_history: {
        Row: {
          action: string
          comment: string | null
          created_at: string
          id: string
          intervention_id: string
          new_value: string | null
          old_value: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          comment?: string | null
          created_at?: string
          id?: string
          intervention_id: string
          new_value?: string | null
          old_value?: string | null
          user_id: string
        }
        Update: {
          action?: string
          comment?: string | null
          created_at?: string
          id?: string
          intervention_id?: string
          new_value?: string | null
          old_value?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_history_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_history_status: {
        Row: {
          changed_at: string
          id: string
          intervention_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: string
          intervention_id: string
          status: string
        }
        Update: {
          changed_at?: string
          id?: string
          intervention_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_history_status_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_messages: {
        Row: {
          created_at: string
          id: string
          intervention_id: string
          is_read: boolean
          message: string
          sender_id: string
          sender_role: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          intervention_id: string
          is_read?: boolean
          message: string
          sender_id: string
          sender_role: string
        }
        Update: {
          created_at?: string
          id?: string
          intervention_id?: string
          is_read?: boolean
          message?: string
          sender_id?: string
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_messages_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_prestations: {
        Row: {
          created_at: string
          id: string
          intervention_id: string
          prestation_id: string
          variante_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          intervention_id: string
          prestation_id: string
          variante_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          intervention_id?: string
          prestation_id?: string
          variante_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "intervention_prestations_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_prestations_prestation_id_fkey"
            columns: ["prestation_id"]
            isOneToOne: false
            referencedRelation: "prestation"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_prestations_variante_id_fkey"
            columns: ["variante_id"]
            isOneToOne: false
            referencedRelation: "prestation_variantes"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_quotes: {
        Row: {
          base_price: number
          calculated_price: number
          created_at: string
          description: string | null
          display_order: number
          id: string
          intervention_id: string
          label: string
          line_type: string
          multiplier: number
        }
        ComputedFields: never
        Insert: {
          base_price?: number
          calculated_price?: number
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          intervention_id: string
          label: string
          line_type: string
          multiplier?: number
        }
        Update: {
          base_price?: number
          calculated_price?: number
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          intervention_id?: string
          label?: string
          line_type?: string
          multiplier?: number
        }
        Relationships: [
          {
            foreignKeyName: "intervention_quotes_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_ratings: {
        Row: {
          client_id: string
          comment: string | null
          created_at: string
          id: string
          intervention_id: string
          rating: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          comment?: string | null
          created_at?: string
          id?: string
          intervention_id: string
          rating: number
          updated_at?: string
        }
        Update: {
          client_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          intervention_id?: string
          rating?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_ratings_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: true
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      intervention_technician_backfill_20261101: {
        Row: {
          applied_at: string
          id: number
          intervention_id: string
          note: string
          technician_id_after: string
          technician_id_before: string | null
          tracking_code: string
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          id?: never
          intervention_id: string
          note: string
          technician_id_after: string
          technician_id_before?: string | null
          tracking_code: string
        }
        Update: {
          applied_at?: string
          id?: never
          intervention_id?: string
          note?: string
          technician_id_after?: string
          technician_id_before?: string | null
          tracking_code?: string
        }
        Relationships: []
      }
      intervention_work_photos: {
        Row: {
          created_at: string
          description: string | null
          id: string
          intervention_id: string
          photo_type: string
          photo_url: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          intervention_id: string
          photo_type: string
          photo_url: string
          uploaded_by: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          intervention_id?: string
          photo_type?: string
          photo_url?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "intervention_work_photos_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "intervention_work_photos_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      interventions: {
        Row: {
          accepted_at: string | null
          address: string
          affiliate_code: string | null
          affiliate_id: string | null
          arrived_at: string | null
          b2b_invoice_id: string | null
          b2b_margin_defined: boolean
          b2b_margin_ht: number
          b2b_margin_updated_at: string | null
          b2b_margin_updated_by: string | null
          b2b_note: string | null
          b2b_order_reference: string | null
          b2b_partner_id: string | null
          b2b_price_cap: number | null
          b2b_report: string | null
          b2b_site_id: string | null
          billing_mode: string | null
          billing_type: string
          campaign_code: string | null
          campaign_discount_amount: number | null
          campaign_id: string | null
          category: string
          city: string
          client_email: string | null
          client_first_name: string | null
          client_id: string | null
          client_last_name: string | null
          client_phone: string | null
          client_photos_count: number | null
          completed_at: string | null
          created_at: string
          customer_consent: boolean | null
          description: string | null
          escalation_completed_at: string | null
          escalation_consent_signature_data: string | null
          escalation_consent_signature_id: string | null
          escalation_consent_signed_at: string | null
          escalation_notes: string | null
          escalation_photos: Json | null
          escalation_reason: string | null
          escalation_requested_at: string | null
          escalation_type: string | null
          estimated_price: number | null
          expected_completion_date: string | null
          final_price: number | null
          id: string
          intervention_duration_seconds: number | null
          invoice_number: string | null
          invoice_pdf_url: string | null
          invoice_signature_data: string | null
          invoice_signature_id: string | null
          invoice_signed_at: string | null
          is_active: boolean
          is_processing: boolean
          latitude: number | null
          longitude: number | null
          other_prestation_label: string | null
          other_prestation_price: number | null
          parent_id_intervention: string | null
          photos: string[] | null
          postal_code: string
          priority: string
          prix_max: number | null
          prix_min: number | null
          questionnaire_answers: Json | null
          questionnaire_resultat_id: string | null
          quote_number: string | null
          quote_pdf_url: string | null
          quote_signature_data: string | null
          quote_signature_id: string | null
          quote_signed_at: string | null
          response_time_seconds: number | null
          scheduled_at: string | null
          service_started: boolean | null
          started_at: string | null
          status: string
          suspended: boolean
          suspended_at: string | null
          suspended_by: string | null
          suspension_reason: string | null
          technician_id: string | null
          title: string
          tracking_code: string | null
          travel_time_seconds: number | null
          updated_at: string
          vat_rate: number | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          address: string
          affiliate_code?: string | null
          affiliate_id?: string | null
          arrived_at?: string | null
          b2b_invoice_id?: string | null
          b2b_margin_defined?: boolean
          b2b_margin_ht?: number
          b2b_margin_updated_at?: string | null
          b2b_margin_updated_by?: string | null
          b2b_note?: string | null
          b2b_order_reference?: string | null
          b2b_partner_id?: string | null
          b2b_price_cap?: number | null
          b2b_report?: string | null
          b2b_site_id?: string | null
          billing_mode?: string | null
          billing_type?: string
          campaign_code?: string | null
          campaign_discount_amount?: number | null
          campaign_id?: string | null
          category: string
          city: string
          client_email?: string | null
          client_first_name?: string | null
          client_id?: string | null
          client_last_name?: string | null
          client_phone?: string | null
          client_photos_count?: never
          completed_at?: string | null
          created_at?: string
          customer_consent?: boolean | null
          description?: string | null
          escalation_completed_at?: string | null
          escalation_consent_signature_data?: string | null
          escalation_consent_signature_id?: string | null
          escalation_consent_signed_at?: string | null
          escalation_notes?: string | null
          escalation_photos?: Json | null
          escalation_reason?: string | null
          escalation_requested_at?: string | null
          escalation_type?: string | null
          estimated_price?: number | null
          expected_completion_date?: string | null
          final_price?: number | null
          id?: string
          intervention_duration_seconds?: number | null
          invoice_number?: string | null
          invoice_pdf_url?: string | null
          invoice_signature_data?: string | null
          invoice_signature_id?: string | null
          invoice_signed_at?: string | null
          is_active?: boolean
          is_processing?: boolean
          latitude?: number | null
          longitude?: number | null
          other_prestation_label?: string | null
          other_prestation_price?: number | null
          parent_id_intervention?: string | null
          photos?: string[] | null
          postal_code: string
          priority?: string
          prix_max?: number | null
          prix_min?: number | null
          questionnaire_answers?: Json | null
          questionnaire_resultat_id?: string | null
          quote_number?: string | null
          quote_pdf_url?: string | null
          quote_signature_data?: string | null
          quote_signature_id?: string | null
          quote_signed_at?: string | null
          response_time_seconds?: number | null
          scheduled_at?: string | null
          service_started?: boolean | null
          started_at?: string | null
          status?: string
          suspended?: boolean
          suspended_at?: string | null
          suspended_by?: string | null
          suspension_reason?: string | null
          technician_id?: string | null
          title: string
          tracking_code?: string | null
          travel_time_seconds?: number | null
          updated_at?: string
          vat_rate?: number | null
        }
        Update: {
          accepted_at?: string | null
          address?: string
          affiliate_code?: string | null
          affiliate_id?: string | null
          arrived_at?: string | null
          b2b_invoice_id?: string | null
          b2b_margin_defined?: boolean
          b2b_margin_ht?: number
          b2b_margin_updated_at?: string | null
          b2b_margin_updated_by?: string | null
          b2b_note?: string | null
          b2b_order_reference?: string | null
          b2b_partner_id?: string | null
          b2b_price_cap?: number | null
          b2b_report?: string | null
          b2b_site_id?: string | null
          billing_mode?: string | null
          billing_type?: string
          campaign_code?: string | null
          campaign_discount_amount?: number | null
          campaign_id?: string | null
          category?: string
          city?: string
          client_email?: string | null
          client_first_name?: string | null
          client_id?: string | null
          client_last_name?: string | null
          client_phone?: string | null
          client_photos_count?: never
          completed_at?: string | null
          created_at?: string
          customer_consent?: boolean | null
          description?: string | null
          escalation_completed_at?: string | null
          escalation_consent_signature_data?: string | null
          escalation_consent_signature_id?: string | null
          escalation_consent_signed_at?: string | null
          escalation_notes?: string | null
          escalation_photos?: Json | null
          escalation_reason?: string | null
          escalation_requested_at?: string | null
          escalation_type?: string | null
          estimated_price?: number | null
          expected_completion_date?: string | null
          final_price?: number | null
          id?: string
          intervention_duration_seconds?: number | null
          invoice_number?: string | null
          invoice_pdf_url?: string | null
          invoice_signature_data?: string | null
          invoice_signature_id?: string | null
          invoice_signed_at?: string | null
          is_active?: boolean
          is_processing?: boolean
          latitude?: number | null
          longitude?: number | null
          other_prestation_label?: string | null
          other_prestation_price?: number | null
          parent_id_intervention?: string | null
          photos?: string[] | null
          postal_code?: string
          priority?: string
          prix_max?: number | null
          prix_min?: number | null
          questionnaire_answers?: Json | null
          questionnaire_resultat_id?: string | null
          quote_number?: string | null
          quote_pdf_url?: string | null
          quote_signature_data?: string | null
          quote_signature_id?: string | null
          quote_signed_at?: string | null
          response_time_seconds?: number | null
          scheduled_at?: string | null
          service_started?: boolean | null
          started_at?: string | null
          status?: string
          suspended?: boolean
          suspended_at?: string | null
          suspended_by?: string | null
          suspension_reason?: string | null
          technician_id?: string | null
          title?: string
          tracking_code?: string | null
          travel_time_seconds?: number | null
          updated_at?: string
          vat_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "interventions_affiliate_code_fkey"
            columns: ["affiliate_code"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "interventions_affiliate_id_fkey"
            columns: ["affiliate_id"]
            isOneToOne: false
            referencedRelation: "affiliates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_b2b_invoice_id_fkey"
            columns: ["b2b_invoice_id"]
            isOneToOne: false
            referencedRelation: "b2b_invoices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_b2b_margin_updated_by_fkey"
            columns: ["b2b_margin_updated_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_b2b_partner_id_fkey"
            columns: ["b2b_partner_id"]
            isOneToOne: false
            referencedRelation: "b2b_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_b2b_site_id_fkey"
            columns: ["b2b_site_id"]
            isOneToOne: false
            referencedRelation: "b2b_sites"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "affiliate_campaign"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_parent_id_intervention_fkey"
            columns: ["parent_id_intervention"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_questionnaire_resultat_id_fkey"
            columns: ["questionnaire_resultat_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_resultats"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_suspended_by_fkey"
            columns: ["suspended_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      job_runs: {
        Row: {
          error_message: string | null
          failed_count: number
          finished_at: string | null
          id: string
          job_name: string
          metadata: NonNullable<Json>
          processed_count: number
          started_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          error_message?: string | null
          failed_count?: number
          finished_at?: string | null
          id?: string
          job_name: string
          metadata?: NonNullable<Json>
          processed_count?: number
          started_at?: string
          status?: string
        }
        Update: {
          error_message?: string | null
          failed_count?: number
          finished_at?: string | null
          id?: string
          job_name?: string
          metadata?: NonNullable<Json>
          processed_count?: number
          started_at?: string
          status?: string
        }
        Relationships: []
      }
      manager_permissions: {
        Row: {
          can_create_managers: boolean
          created_at: string
          granted_by: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_create_managers?: boolean
          created_at?: string
          granted_by?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          can_create_managers?: boolean
          created_at?: string
          granted_by?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_permissions_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "manager_permissions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          applicable_roles: string[]
          channel: string
          created_at: string
          description: string | null
          event_type: string
          id: string
          is_enabled: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicable_roles?: string[]
          channel: string
          created_at?: string
          description?: string | null
          event_type: string
          id?: string
          is_enabled?: boolean
          updated_at?: string
        }
        Update: {
          applicable_roles?: string[]
          channel?: string
          created_at?: string
          description?: string | null
          event_type?: string
          id?: string
          is_enabled?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      partner_applications: {
        Row: {
          address: string | null
          ape_code: string | null
          availability: Database["public"]["Enums"]["partner_availability"][]
          bank_account_holder: string | null
          bank_name: string | null
          bic: string | null
          birth_date: string | null
          birth_place: string | null
          certifications: string[]
          city: string | null
          company_name: string
          created_at: string
          current_city: string | null
          data_accuracy_confirmed: boolean
          department: string | null
          has_decennial_insurance: boolean
          iban: string | null
          id: string
          insurance_company: string | null
          insurance_expiry_date: string | null
          insurance_policy_number: string | null
          kbis_url: string | null
          latitude: number | null
          legal_status: string | null
          longitude: number | null
          postal_code: string | null
          presentation: string | null
          rejection_reason: string | null
          siren: string
          skills: string[]
          status: string
          terms_accepted: boolean
          updated_at: string
          user_id: string | null
          validated_at: string | null
          vat_number: string | null
          vehicle_types: Database["public"]["Enums"]["vehicle_type"][] | null
          vehicule_types: Database["public"]["Enums"]["vehicule_type"][] | null
          years_experience: number
          zone: string[] | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          ape_code?: string | null
          availability?: Database["public"]["Enums"]["partner_availability"][]
          bank_account_holder?: string | null
          bank_name?: string | null
          bic?: string | null
          birth_date?: string | null
          birth_place?: string | null
          certifications?: string[]
          city?: string | null
          company_name: string
          created_at?: string
          current_city?: string | null
          data_accuracy_confirmed?: boolean
          department?: string | null
          has_decennial_insurance?: boolean
          iban?: string | null
          id?: string
          insurance_company?: string | null
          insurance_expiry_date?: string | null
          insurance_policy_number?: string | null
          kbis_url?: string | null
          latitude?: number | null
          legal_status?: string | null
          longitude?: number | null
          postal_code?: string | null
          presentation?: string | null
          rejection_reason?: string | null
          siren: string
          skills: string[]
          status?: string
          terms_accepted?: boolean
          updated_at?: string
          user_id?: string | null
          validated_at?: string | null
          vat_number?: string | null
          vehicle_types?: Database["public"]["Enums"]["vehicle_type"][] | null
          vehicule_types?: Database["public"]["Enums"]["vehicule_type"][] | null
          years_experience: number
          zone?: string[] | null
        }
        Update: {
          address?: string | null
          ape_code?: string | null
          availability?: Database["public"]["Enums"]["partner_availability"][]
          bank_account_holder?: string | null
          bank_name?: string | null
          bic?: string | null
          birth_date?: string | null
          birth_place?: string | null
          certifications?: string[]
          city?: string | null
          company_name?: string
          created_at?: string
          current_city?: string | null
          data_accuracy_confirmed?: boolean
          department?: string | null
          has_decennial_insurance?: boolean
          iban?: string | null
          id?: string
          insurance_company?: string | null
          insurance_expiry_date?: string | null
          insurance_policy_number?: string | null
          kbis_url?: string | null
          latitude?: number | null
          legal_status?: string | null
          longitude?: number | null
          postal_code?: string | null
          presentation?: string | null
          rejection_reason?: string | null
          siren?: string
          skills?: string[]
          status?: string
          terms_accepted?: boolean
          updated_at?: string
          user_id?: string | null
          validated_at?: string | null
          vat_number?: string | null
          vehicle_types?: Database["public"]["Enums"]["vehicle_type"][] | null
          vehicule_types?: Database["public"]["Enums"]["vehicule_type"][] | null
          years_experience?: number
          zone?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_statistics: {
        Row: {
          average_arrival_time_seconds: number | null
          average_intervention_time_seconds: number | null
          average_rating: number | null
          average_response_time_seconds: number | null
          completed_interventions: number
          created_at: string
          id: string
          last_calculated_at: string
          partner_id: string
          total_interventions: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          average_arrival_time_seconds?: number | null
          average_intervention_time_seconds?: number | null
          average_rating?: number | null
          average_response_time_seconds?: number | null
          completed_interventions?: number
          created_at?: string
          id?: string
          last_calculated_at?: string
          partner_id: string
          total_interventions?: number
          updated_at?: string
        }
        Update: {
          average_arrival_time_seconds?: number | null
          average_intervention_time_seconds?: number | null
          average_rating?: number | null
          average_response_time_seconds?: number | null
          completed_interventions?: number
          created_at?: string
          id?: string
          last_calculated_at?: string
          partner_id?: string
          total_interventions?: number
          updated_at?: string
        }
        Relationships: []
      }
      password_reset_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          token: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          token: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          token?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "password_reset_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_authorizations: {
        Row: {
          amount_authorized: number
          authorization_confirmed_at: string | null
          authorization_requested_at: string
          cancelled_at: string | null
          captured_at: string | null
          client_email: string | null
          client_phone: string | null
          created_at: string
          currency: string
          id: string
          intervention_id: string | null
          metadata: Json | null
          payment_provider: string
          provider_customer_id: string | null
          provider_payment_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_authorized: number
          authorization_confirmed_at?: string | null
          authorization_requested_at?: string
          cancelled_at?: string | null
          captured_at?: string | null
          client_email?: string | null
          client_phone?: string | null
          created_at?: string
          currency?: string
          id?: string
          intervention_id?: string | null
          metadata?: Json | null
          payment_provider?: string
          provider_customer_id?: string | null
          provider_payment_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount_authorized?: number
          authorization_confirmed_at?: string | null
          authorization_requested_at?: string
          cancelled_at?: string | null
          captured_at?: string | null
          client_email?: string | null
          client_phone?: string | null
          created_at?: string
          currency?: string
          id?: string
          intervention_id?: string | null
          metadata?: Json | null
          payment_provider?: string
          provider_customer_id?: string | null
          provider_payment_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_authorizations_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_verification_codes: {
        Row: {
          attempts: number
          code: string
          created_at: string
          expires_at: string
          id: string
          phone: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code: string
          created_at?: string
          expires_at: string
          id?: string
          phone: string
          used_at?: string | null
        }
        Update: {
          attempts?: number
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
          used_at?: string | null
        }
        Relationships: []
      }
      prestation: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          domain_code: string
          emergency_available: boolean
          guarantee: number | null
          icon: string | null
          id: string
          image_url: string | null
          is_active: boolean
          max_duration: number | null
          max_price: number | null
          min_duration: number | null
          min_price: number | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          domain_code: string
          emergency_available?: boolean
          guarantee?: number | null
          icon?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          max_duration?: number | null
          max_price?: number | null
          min_duration?: number | null
          min_price?: number | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          domain_code?: string
          emergency_available?: boolean
          guarantee?: number | null
          icon?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          max_duration?: number | null
          max_price?: number | null
          min_duration?: number | null
          min_price?: number | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      prestation_variantes: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_active: boolean
          max_price: number | null
          min_price: number | null
          name: string
          prestation_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          max_price?: number | null
          min_price?: number | null
          name: string
          prestation_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          max_price?: number | null
          min_price?: number | null
          name?: string
          prestation_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prestation_variantes_prestation_id_fkey"
            columns: ["prestation_id"]
            isOneToOne: false
            referencedRelation: "prestation"
            referencedColumns: ["id"]
          },
        ]
      }
      priority_multipliers: {
        Row: {
          created_at: string
          display_order: number
          id: string
          is_enabled: boolean
          label: string
          multiplier: number
          priority: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_enabled?: boolean
          label: string
          multiplier?: number
          priority: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_enabled?: boolean
          label?: string
          multiplier?: number
          priority?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          created_at: string
          device_info: Json | null
          email: string | null
          fcm_token: string
          id: string
          is_active: boolean
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_info?: Json | null
          email?: string | null
          fcm_token: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          device_info?: Json | null
          email?: string | null
          fcm_token?: string
          id?: string
          is_active?: boolean
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      questionnaire_questions: {
        Row: {
          created_at: string
          display_order: number
          domaine_code: string
          est_racine: boolean
          id: string
          image_url: string | null
          is_active: boolean
          libelle: string
          parent_reponse_id: string | null
          sous_libelle: string | null
          type_champ: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          domaine_code: string
          est_racine?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          libelle: string
          parent_reponse_id?: string | null
          sous_libelle?: string | null
          type_champ?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          domaine_code?: string
          est_racine?: boolean
          id?: string
          image_url?: string | null
          is_active?: boolean
          libelle?: string
          parent_reponse_id?: string | null
          sous_libelle?: string | null
          type_champ?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_parent_reponse"
            columns: ["parent_reponse_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_reponses"
            referencedColumns: ["id"]
          },
        ]
      }
      questionnaire_reponses: {
        Row: {
          created_at: string
          display_order: number
          icone: string | null
          id: string
          image_url: string | null
          is_active: boolean
          label: string
          next_question_id: string | null
          question_id: string
          resultat_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          icone?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          label: string
          next_question_id?: string | null
          question_id: string
          resultat_id?: string | null
        }
        Update: {
          created_at?: string
          display_order?: number
          icone?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          label?: string
          next_question_id?: string | null
          question_id?: string
          resultat_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_reponses_next_question_id_fkey"
            columns: ["next_question_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questionnaire_reponses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "questionnaire_reponses_resultat_id_fkey"
            columns: ["resultat_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_resultats"
            referencedColumns: ["id"]
          },
        ]
      }
      questionnaire_resultats: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          domaine_code: string
          duree_max_minutes: number | null
          duree_min_minutes: number | null
          garantie_jours: number | null
          id: string
          image_url: string | null
          is_active: boolean
          nom: string
          notes_internes: string | null
          prix_max: number | null
          prix_min: number | null
          slug: string
          unite_prix: string
          updated_at: string
          urgence_disponible: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          domaine_code: string
          duree_max_minutes?: number | null
          duree_min_minutes?: number | null
          garantie_jours?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          nom: string
          notes_internes?: string | null
          prix_max?: number | null
          prix_min?: number | null
          slug: string
          unite_prix?: string
          updated_at?: string
          urgence_disponible?: boolean
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          domaine_code?: string
          duree_max_minutes?: number | null
          duree_min_minutes?: number | null
          garantie_jours?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          nom?: string
          notes_internes?: string | null
          prix_max?: number | null
          prix_min?: number | null
          slug?: string
          unite_prix?: string
          updated_at?: string
          urgence_disponible?: boolean
        }
        Relationships: []
      }
      questionnaire_variantes: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          image_url: string | null
          is_active: boolean
          nom: string
          prix_max: number | null
          prix_min: number | null
          resultat_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          nom: string
          prix_max?: number | null
          prix_min?: number | null
          resultat_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          image_url?: string | null
          is_active?: boolean
          nom?: string
          prix_max?: number | null
          prix_min?: number | null
          resultat_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_variantes_resultat_id_fkey"
            columns: ["resultat_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_resultats"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_lines: {
        Row: {
          base_price: number
          calculated_price: number
          created_at: string
          description: string | null
          display_order: number
          id: string
          label: string
          line_type: string
          multiplier: number
          quote_id: string
        }
        ComputedFields: never
        Insert: {
          base_price?: number
          calculated_price?: number
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          label: string
          line_type: string
          multiplier?: number
          quote_id: string
        }
        Update: {
          base_price?: number
          calculated_price?: number
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          label?: string
          line_type?: string
          multiplier?: number
          quote_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_lines_quote_id_fkey"
            columns: ["quote_id"]
            isOneToOne: false
            referencedRelation: "quotes"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_modification_items: {
        Row: {
          created_at: string
          description: string | null
          id: string
          item_type: string
          label: string
          modification_id: string
          quantity: number
          total_price: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          item_type: string
          label: string
          modification_id: string
          quantity?: number
          total_price: number
          unit_price: number
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          item_type?: string
          label?: string
          modification_id?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "quote_modification_items_modification_id_fkey"
            columns: ["modification_id"]
            isOneToOne: false
            referencedRelation: "quote_modifications"
            referencedColumns: ["id"]
          },
        ]
      }
      quote_modifications: {
        Row: {
          approved_channel: string | null
          client_notified_at: string | null
          client_responded_at: string | null
          client_signature_at: string | null
          client_signature_data: string | null
          client_signature_id: string | null
          created_at: string
          created_by: string
          decline_reason: string | null
          id: string
          intervention_id: string
          notification_token: string | null
          status: string
          total_additional_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved_channel?: string | null
          client_notified_at?: string | null
          client_responded_at?: string | null
          client_signature_at?: string | null
          client_signature_data?: string | null
          client_signature_id?: string | null
          created_at?: string
          created_by: string
          decline_reason?: string | null
          id?: string
          intervention_id: string
          notification_token?: string | null
          status?: string
          total_additional_amount?: number
          updated_at?: string
        }
        Update: {
          approved_channel?: string | null
          client_notified_at?: string | null
          client_responded_at?: string | null
          client_signature_at?: string | null
          client_signature_data?: string | null
          client_signature_id?: string | null
          created_at?: string
          created_by?: string
          decline_reason?: string | null
          id?: string
          intervention_id?: string
          notification_token?: string | null
          status?: string
          total_additional_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "quote_modifications_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quote_modifications_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      quotes: {
        Row: {
          address: string | null
          b2b_partner_id: string | null
          billing_type: string
          category: string
          city: string | null
          client_email: string | null
          client_first_name: string | null
          client_id: string | null
          client_last_name: string | null
          client_notes: string | null
          client_phone: string | null
          company_name: string | null
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          extra_emails: NonNullable<Json>
          id: string
          latitude: number | null
          longitude: number | null
          notes: string | null
          payment_terms: string | null
          postal_code: string | null
          priority: string
          promoted_at: string | null
          promoted_intervention_id: string | null
          questionnaire_answers: Json | null
          reference: string
          sent_at: string | null
          siret: string | null
          status: string
          technician_id: string | null
          title: string
          total_ht: number
          total_ttc: number
          updated_at: string
          valid_until: string
          vat_amount: number
          vat_number: string | null
          vat_rate: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          b2b_partner_id?: string | null
          billing_type?: string
          category: string
          city?: string | null
          client_email?: string | null
          client_first_name?: string | null
          client_id?: string | null
          client_last_name?: string | null
          client_notes?: string | null
          client_phone?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          extra_emails?: NonNullable<Json>
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          payment_terms?: string | null
          postal_code?: string | null
          priority?: string
          promoted_at?: string | null
          promoted_intervention_id?: string | null
          questionnaire_answers?: Json | null
          reference: string
          sent_at?: string | null
          siret?: string | null
          status?: string
          technician_id?: string | null
          title: string
          total_ht?: number
          total_ttc?: number
          updated_at?: string
          valid_until?: string
          vat_amount?: number
          vat_number?: string | null
          vat_rate?: number
        }
        Update: {
          address?: string | null
          b2b_partner_id?: string | null
          billing_type?: string
          category?: string
          city?: string | null
          client_email?: string | null
          client_first_name?: string | null
          client_id?: string | null
          client_last_name?: string | null
          client_notes?: string | null
          client_phone?: string | null
          company_name?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          extra_emails?: NonNullable<Json>
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          payment_terms?: string | null
          postal_code?: string | null
          priority?: string
          promoted_at?: string | null
          promoted_intervention_id?: string | null
          questionnaire_answers?: Json | null
          reference?: string
          sent_at?: string | null
          siret?: string | null
          status?: string
          technician_id?: string | null
          title?: string
          total_ht?: number
          total_ttc?: number
          updated_at?: string
          valid_until?: string
          vat_amount?: number
          vat_number?: string | null
          vat_rate?: number
        }
        Relationships: [
          {
            foreignKeyName: "quotes_b2b_partner_id_fkey"
            columns: ["b2b_partner_id"]
            isOneToOne: false
            referencedRelation: "b2b_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_promoted_intervention_id_fkey"
            columns: ["promoted_intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotes_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      rating_reminders_sent: {
        Row: {
          id: string
          intervention_id: string
          sent_at: string
          stage: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          intervention_id: string
          sent_at?: string
          stage: string
        }
        Update: {
          id?: string
          intervention_id?: string
          sent_at?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "rating_reminders_sent_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      scheduled_reminders: {
        Row: {
          created_at: string
          id: string
          intervention_id: string
          reminder_type: string
          scheduled_for: string
          sent_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          intervention_id: string
          reminder_type: string
          scheduled_for: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          intervention_id?: string
          reminder_type?: string
          scheduled_for?: string
          sent_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_reminders_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          code: string
          created_at: string
          default_priority: string
          description: string | null
          displacement_price: number
          display_order: number
          icon: string | null
          id: string
          is_active: boolean
          name: string
          security_price: number
          target_arrival_time_minutes: number | null
          updated_at: string
          vat_rate_individual: number
          vat_rate_professional: number
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          default_priority?: string
          description?: string | null
          displacement_price?: number
          display_order?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          security_price?: number
          target_arrival_time_minutes?: number | null
          updated_at?: string
          vat_rate_individual?: number
          vat_rate_professional?: number
        }
        Update: {
          code?: string
          created_at?: string
          default_priority?: string
          description?: string | null
          displacement_price?: number
          display_order?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          security_price?: number
          target_arrival_time_minutes?: number | null
          updated_at?: string
          vat_rate_individual?: number
          vat_rate_professional?: number
        }
        Relationships: []
      }
      signature_id_backfill_20261101: {
        Row: {
          applied_at: string
          id: number
          intervention_id: string | null
          record_id: string
          signature_data_length: number
          signature_id_after: string
          signature_id_before: string | null
          signature_kind: string
          source_table: string
          tracking_code: string | null
        }
        ComputedFields: never
        Insert: {
          applied_at?: string
          id?: never
          intervention_id?: string | null
          record_id: string
          signature_data_length: number
          signature_id_after: string
          signature_id_before?: string | null
          signature_kind: string
          source_table: string
          tracking_code?: string | null
        }
        Update: {
          applied_at?: string
          id?: never
          intervention_id?: string | null
          record_id?: string
          signature_data_length?: number
          signature_id_after?: string
          signature_id_before?: string | null
          signature_kind?: string
          source_table?: string
          tracking_code?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_value: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_value: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: string
          updated_at?: string
        }
        Relationships: []
      }
      system_logs: {
        Row: {
          context: Json | null
          created_at: string
          id: string
          intervention_id: string | null
          level: string
          message: string
          source: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          context?: Json | null
          created_at?: string
          id?: string
          intervention_id?: string | null
          level: string
          message: string
          source: string
          user_id?: string | null
        }
        Update: {
          context?: Json | null
          created_at?: string
          id?: string
          intervention_id?: string | null
          level?: string
          message?: string
          source?: string
          user_id?: string | null
        }
        Relationships: []
      }
      tags: {
        Row: {
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          name: string
          slug: string
        }
        Update: {
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      technician_availability: {
        Row: {
          created_at: string
          current_intervention_id: string | null
          id: string
          is_available: boolean
          last_status_change: string
          max_concurrent_interventions: number
          technician_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_intervention_id?: string | null
          id?: string
          is_available?: boolean
          last_status_change?: string
          max_concurrent_interventions?: number
          technician_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_intervention_id?: string | null
          id?: string
          is_available?: boolean
          last_status_change?: string
          max_concurrent_interventions?: number
          technician_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_availability_current_intervention_id_fkey"
            columns: ["current_intervention_id"]
            isOneToOne: false
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_availability_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_client_ratings: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          intervention_id: string
          rating: number
          technician_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          intervention_id: string
          rating: number
          technician_id: string
          updated_at?: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          intervention_id?: string
          rating?: number
          technician_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_client_ratings_intervention_id_fkey"
            columns: ["intervention_id"]
            isOneToOne: true
            referencedRelation: "interventions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_client_ratings_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_insurance_reminders: {
        Row: {
          id: string
          insurance_expiry_date: string
          milestone: string
          sent_at: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          insurance_expiry_date: string
          milestone: string
          sent_at?: string
          technician_id: string
        }
        Update: {
          id?: string
          insurance_expiry_date?: string
          milestone?: string
          sent_at?: string
          technician_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_insurance_reminders_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_payouts: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          payout_date: string
          period_end: string
          period_start: string
          status: string
          technician_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          payout_date: string
          period_end: string
          period_start: string
          status?: string
          technician_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          payout_date?: string
          period_end?: string
          period_start?: string
          status?: string
          technician_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_payouts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "technician_payouts_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_reconnect_reminders: {
        Row: {
          id: string
          sent_at: string
          sent_date: string
          technician_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          sent_at?: string
          sent_date?: string
          technician_id: string
        }
        Update: {
          id?: string
          sent_at?: string
          sent_date?: string
          technician_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_reconnect_reminders_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_schedule_overrides: {
        Row: {
          created_at: string
          end_time: string | null
          id: string
          is_available: boolean
          override_date: string
          reason: string | null
          start_time: string | null
          technician_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          end_time?: string | null
          id?: string
          is_available?: boolean
          override_date: string
          reason?: string | null
          start_time?: string | null
          technician_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_time?: string | null
          id?: string
          is_available?: boolean
          override_date?: string
          reason?: string | null
          start_time?: string | null
          technician_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_schedule_overrides_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      technician_schedules: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          is_working_day: boolean
          start_time: string
          technician_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_of_week: number
          end_time?: string
          id?: string
          is_working_day?: boolean
          start_time?: string
          technician_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          is_working_day?: boolean
          start_time?: string
          technician_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "technician_schedules_technician_id_fkey"
            columns: ["technician_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      themes: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      user_notification_preferences: {
        Row: {
          channel: string
          created_at: string
          event_type: string
          id: string
          is_enabled: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          event_type: string
          id?: string
          is_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          channel?: string
          created_at?: string
          event_type?: string
          id?: string
          is_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          auth_user_id: string | null
          avatar_url: string | null
          company_address: string | null
          company_logo_url: string | null
          company_name: string | null
          created_at: string
          email: string
          first_name: string
          id: string
          is_active: boolean
          is_company: boolean
          last_login_at: string | null
          last_name: string
          last_seen_at: string | null
          must_change_password: boolean | null
          oauth_email_verified: boolean
          oauth_provider: string | null
          oauth_provider_id: string | null
          password_hash: string | null
          phone: string | null
          photo_quality_checked_at: string | null
          photo_quality_issues: string[] | null
          photo_quality_ok: boolean | null
          role: string
          siren: string | null
          updated_at: string
          vat_number: string | null
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          avatar_url?: string | null
          company_address?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          created_at?: string
          email: string
          first_name: string
          id?: string
          is_active?: boolean
          is_company?: boolean
          last_login_at?: string | null
          last_name: string
          last_seen_at?: string | null
          must_change_password?: boolean | null
          oauth_email_verified?: boolean
          oauth_provider?: string | null
          oauth_provider_id?: string | null
          password_hash?: string | null
          phone?: string | null
          photo_quality_checked_at?: string | null
          photo_quality_issues?: string[] | null
          photo_quality_ok?: boolean | null
          role?: string
          siren?: string | null
          updated_at?: string
          vat_number?: string | null
        }
        Update: {
          auth_user_id?: string | null
          avatar_url?: string | null
          company_address?: string | null
          company_logo_url?: string | null
          company_name?: string | null
          created_at?: string
          email?: string
          first_name?: string
          id?: string
          is_active?: boolean
          is_company?: boolean
          last_login_at?: string | null
          last_name?: string
          last_seen_at?: string | null
          must_change_password?: boolean | null
          oauth_email_verified?: boolean
          oauth_provider?: string | null
          oauth_provider_id?: string | null
          password_hash?: string | null
          phone?: string | null
          photo_quality_checked_at?: string | null
          photo_quality_issues?: string[] | null
          photo_quality_ok?: boolean | null
          role?: string
          siren?: string | null
          updated_at?: string
          vat_number?: string | null
        }
        Relationships: []
      }
      whatsapp_agents: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          phone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          phone: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          phone?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_technician_application: {
        Args: { p_application_id: string }
        Returns: {
          address: string | null
          ape_code: string | null
          availability: Database["public"]["Enums"]["partner_availability"][]
          bank_account_holder: string | null
          bank_name: string | null
          bic: string | null
          birth_date: string | null
          birth_place: string | null
          certifications: string[]
          city: string | null
          company_name: string
          created_at: string
          current_city: string | null
          data_accuracy_confirmed: boolean
          department: string | null
          has_decennial_insurance: boolean
          iban: string | null
          id: string
          insurance_company: string | null
          insurance_expiry_date: string | null
          insurance_policy_number: string | null
          kbis_url: string | null
          latitude: number | null
          legal_status: string | null
          longitude: number | null
          postal_code: string | null
          presentation: string | null
          rejection_reason: string | null
          siren: string
          skills: string[]
          status: string
          terms_accepted: boolean
          updated_at: string
          user_id: string | null
          validated_at: string | null
          vat_number: string | null
          vehicle_types: Database["public"]["Enums"]["vehicle_type"][] | null
          vehicule_types: Database["public"]["Enums"]["vehicule_type"][] | null
          years_experience: number
          zone: string[] | null
        }
        SetofOptions: {
          from: "*"
          to: "partner_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      can_create_managers: { Args: { _user_id: string }; Returns: boolean }
      current_user_id: { Args: Record<PropertyKey, never>; Returns: string }
      generate_tracking_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      incomplete_technician_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          email: string
          first_name: string
          last_name: string
          missing_fields: string[]
          user_id: string
        }[]
      }
      is_admin_or_manager: { Args: { _user_id: string }; Returns: boolean }
      lock_and_get_scheduled_interventions: {
        Args: Record<PropertyKey, never>
        Returns: {
          address: string
          city: string
          client_id: string
          id: string
          postal_code: string
          scheduled_at: string
          technician_id: string
          title: string
        }[]
      }
      next_document_number: { Args: { p_type: string }; Returns: string }
      reject_technician_application: {
        Args: { p_application_id: string; p_reason?: string }
        Returns: {
          address: string | null
          ape_code: string | null
          availability: Database["public"]["Enums"]["partner_availability"][]
          bank_account_holder: string | null
          bank_name: string | null
          bic: string | null
          birth_date: string | null
          birth_place: string | null
          certifications: string[]
          city: string | null
          company_name: string
          created_at: string
          current_city: string | null
          data_accuracy_confirmed: boolean
          department: string | null
          has_decennial_insurance: boolean
          iban: string | null
          id: string
          insurance_company: string | null
          insurance_expiry_date: string | null
          insurance_policy_number: string | null
          kbis_url: string | null
          latitude: number | null
          legal_status: string | null
          longitude: number | null
          postal_code: string | null
          presentation: string | null
          rejection_reason: string | null
          siren: string
          skills: string[]
          status: string
          terms_accepted: boolean
          updated_at: string
          user_id: string | null
          validated_at: string | null
          vat_number: string | null
          vehicle_types: Database["public"]["Enums"]["vehicle_type"][] | null
          vehicule_types: Database["public"]["Enums"]["vehicule_type"][] | null
          years_experience: number
          zone: string[] | null
        }
        SetofOptions: {
          from: "*"
          to: "partner_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      replace_intervention_quotes: {
        Args: { p_intervention_id: string; p_lines: Json }
        Returns: {
          base_price: number
          calculated_price: number
          created_at: string
          description: string | null
          display_order: number
          id: string
          intervention_id: string
          label: string
          line_type: string
          multiplier: number
        }[]
        SetofOptions: {
          from: "*"
          to: "intervention_quotes"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      set_intervention_b2b_margin: {
        Args: {
          p_intervention_id: string
          p_margin_ht: number
          p_reason?: string
        }
        Returns: {
          accepted_at: string | null
          address: string
          affiliate_code: string | null
          affiliate_id: string | null
          arrived_at: string | null
          b2b_invoice_id: string | null
          b2b_margin_defined: boolean
          b2b_margin_ht: number
          b2b_margin_updated_at: string | null
          b2b_margin_updated_by: string | null
          b2b_note: string | null
          b2b_order_reference: string | null
          b2b_partner_id: string | null
          b2b_price_cap: number | null
          b2b_report: string | null
          b2b_site_id: string | null
          billing_mode: string | null
          billing_type: string
          campaign_code: string | null
          campaign_discount_amount: number | null
          campaign_id: string | null
          category: string
          city: string
          client_email: string | null
          client_first_name: string | null
          client_id: string | null
          client_last_name: string | null
          client_phone: string | null
          client_photos_count: number | null
          completed_at: string | null
          created_at: string
          customer_consent: boolean | null
          description: string | null
          escalation_completed_at: string | null
          escalation_consent_signature_data: string | null
          escalation_consent_signature_id: string | null
          escalation_consent_signed_at: string | null
          escalation_notes: string | null
          escalation_photos: Json | null
          escalation_reason: string | null
          escalation_requested_at: string | null
          escalation_type: string | null
          estimated_price: number | null
          expected_completion_date: string | null
          final_price: number | null
          id: string
          intervention_duration_seconds: number | null
          invoice_number: string | null
          invoice_pdf_url: string | null
          invoice_signature_data: string | null
          invoice_signature_id: string | null
          invoice_signed_at: string | null
          is_active: boolean
          is_processing: boolean
          latitude: number | null
          longitude: number | null
          other_prestation_label: string | null
          other_prestation_price: number | null
          parent_id_intervention: string | null
          photos: string[] | null
          postal_code: string
          priority: string
          prix_max: number | null
          prix_min: number | null
          questionnaire_answers: Json | null
          questionnaire_resultat_id: string | null
          quote_number: string | null
          quote_pdf_url: string | null
          quote_signature_data: string | null
          quote_signature_id: string | null
          quote_signed_at: string | null
          response_time_seconds: number | null
          scheduled_at: string | null
          service_started: boolean | null
          started_at: string | null
          status: string
          suspended: boolean
          suspended_at: string | null
          suspended_by: string | null
          suspension_reason: string | null
          technician_id: string | null
          title: string
          tracking_code: string | null
          travel_time_seconds: number | null
          updated_at: string
          vat_rate: number | null
        }
        SetofOptions: {
          from: "*"
          to: "interventions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_interventions_b2b_margins: {
        Args: { p_items: Json; p_reason?: string }
        Returns: Json
      }
      submit_technician_application: {
        Args: { p_application: Json }
        Returns: {
          address: string | null
          ape_code: string | null
          availability: Database["public"]["Enums"]["partner_availability"][]
          bank_account_holder: string | null
          bank_name: string | null
          bic: string | null
          birth_date: string | null
          birth_place: string | null
          certifications: string[]
          city: string | null
          company_name: string
          created_at: string
          current_city: string | null
          data_accuracy_confirmed: boolean
          department: string | null
          has_decennial_insurance: boolean
          iban: string | null
          id: string
          insurance_company: string | null
          insurance_expiry_date: string | null
          insurance_policy_number: string | null
          kbis_url: string | null
          latitude: number | null
          legal_status: string | null
          longitude: number | null
          postal_code: string | null
          presentation: string | null
          rejection_reason: string | null
          siren: string
          skills: string[]
          status: string
          terms_accepted: boolean
          updated_at: string
          user_id: string | null
          validated_at: string | null
          vat_number: string | null
          vehicle_types: Database["public"]["Enums"]["vehicle_type"][] | null
          vehicule_types: Database["public"]["Enums"]["vehicule_type"][] | null
          years_experience: number
          zone: string[] | null
        }
        SetofOptions: {
          from: "*"
          to: "partner_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      technician_missing_profile_fields: {
        Args: {
          p_avatar_url: string
          p_bank_account_holder: string
          p_bank_name: string
          p_bic: string
          p_first_name: string
          p_has_application: boolean
          p_iban: string
          p_insurance_expiry_date: string
          p_last_name: string
          p_password_hash: string
        }
        Returns: string[]
      }
      technician_profile_completeness_batch: {
        Args: { p_user_ids: string[] }
        Returns: {
          application_id: string
          application_status: string
          is_complete: boolean
          missing_fields: string[]
          missing_required_fields: string[]
          photo_quality_ok: boolean
          user_id: string
        }[]
      }
      technician_profile_required_fields: {
        Args: Record<PropertyKey, never>
        Returns: string[]
      }
      technician_qualification_profile_completeness: {
        Args: { p_user_ids?: string[] }
        Returns: {
          application_id: string
          application_status: string
          missing_profile_fields: string[]
          missing_required_for_validation: string[]
          photo_quality_ok: boolean
          ready_for_validation: boolean
          user_id: string
        }[]
      }
      technician_status_counts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      track_intervention: {
        Args: { _code: string }
        Returns: {
          category: string
          city: string
          id: string
          scheduled_at: string
          status: string
          technician_first_name: string
          tracking_code: string
        }[]
      }
      update_b2b_intervention_note: {
        Args: { _intervention_id: string; _note: string }
        Returns: boolean
      }
      validate_technician_qualification: {
        Args: { p_application_id: string }
        Returns: {
          address: string | null
          ape_code: string | null
          availability: Database["public"]["Enums"]["partner_availability"][]
          bank_account_holder: string | null
          bank_name: string | null
          bic: string | null
          birth_date: string | null
          birth_place: string | null
          certifications: string[]
          city: string | null
          company_name: string
          created_at: string
          current_city: string | null
          data_accuracy_confirmed: boolean
          department: string | null
          has_decennial_insurance: boolean
          iban: string | null
          id: string
          insurance_company: string | null
          insurance_expiry_date: string | null
          insurance_policy_number: string | null
          kbis_url: string | null
          latitude: number | null
          legal_status: string | null
          longitude: number | null
          postal_code: string | null
          presentation: string | null
          rejection_reason: string | null
          siren: string
          skills: string[]
          status: string
          terms_accepted: boolean
          updated_at: string
          user_id: string | null
          validated_at: string | null
          vat_number: string | null
          vehicle_types: Database["public"]["Enums"]["vehicle_type"][] | null
          vehicule_types: Database["public"]["Enums"]["vehicule_type"][] | null
          years_experience: number
          zone: string[] | null
        }
        SetofOptions: {
          from: "*"
          to: "partner_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "manager"
        | "technician"
        | "client"
        | "guest"
        | "payment"
        | "b2b"
      article_status: "draft" | "published" | "archived"
      partner_availability:
        | "week_day"
        | "evening"
        | "week_end"
        | "public_holidays"
        | "night"
        | "anytime"
      vehicle_type: "car" | "moto"
      vehicule_type: "car" | "moto"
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
      app_role: [
        "admin",
        "manager",
        "technician",
        "client",
        "guest",
        "payment",
        "b2b",
      ],
      article_status: ["draft", "published", "archived"],
      partner_availability: [
        "week_day",
        "evening",
        "week_end",
        "public_holidays",
        "night",
        "anytime",
      ],
      vehicle_type: ["car", "moto"],
      vehicule_type: ["car", "moto"],
    },
  },
} as const
