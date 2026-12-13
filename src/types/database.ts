export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type PublishStatus = 'draft' | 'in_review' | 'scheduled' | 'published' | 'archived';
export type MarketDirection = 'up' | 'down' | 'flat';
export type MarketDataStatus = 'live' | 'delayed' | 'unavailable';
export type IpoStatus = 'upcoming' | 'open' | 'closed' | 'listed' | 'withdrawn';
export type LaunchStatus = 'announced' | 'in_progress' | 'launched' | 'delayed';
export type DigestCadence = 'daily_morning' | 'market_close' | 'weekly_research';
export type SubscriptionStatus = 'pending' | 'active' | 'unsubscribed';
export type NotificationType =
  | 'breaking'
  | 'market_alert'
  | 'policy_update'
  | 'report_release'
  | 'system';

type TableRelationship = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne?: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

export interface Database {
  public: {
    Tables: {
      user_roles: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string;
          permissions: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string;
          permissions?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          description?: string;
          permissions?: Json;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      users: {
        Row: {
          id: string;
          role_id: string;
          email: string;
          full_name: string | null;
          bio: string | null;
          organization: string | null;
          job_title: string | null;
          avatar_storage_path: string | null;
          email_verified_at: string | null;
          is_active: boolean;
          last_seen_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role_id: string;
          email: string;
          full_name?: string | null;
          bio?: string | null;
          organization?: string | null;
          job_title?: string | null;
          avatar_storage_path?: string | null;
          email_verified_at?: string | null;
          is_active?: boolean;
          last_seen_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          role_id?: string;
          email?: string;
          full_name?: string | null;
          bio?: string | null;
          organization?: string | null;
          job_title?: string | null;
          avatar_storage_path?: string | null;
          email_verified_at?: string | null;
          is_active?: boolean;
          last_seen_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      categories: {
        Row: {
          id: string;
          slug: string;
          code: string;
          name: string;
          short_label: string;
          description: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          code: string;
          name: string;
          short_label: string;
          description?: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          slug?: string;
          code?: string;
          name?: string;
          short_label?: string;
          description?: string;
          sort_order?: number;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      media_library: {
        Row: {
          id: string;
          bucket_id: 'public-media' | 'research-reports' | 'user-avatars';
          storage_path: string;
          mime_type: string;
          byte_size: number;
          width: number | null;
          height: number | null;
          alt_text: string;
          caption: string | null;
          is_public: boolean;
          uploaded_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          bucket_id: 'public-media' | 'research-reports' | 'user-avatars';
          storage_path: string;
          mime_type: string;
          byte_size: number;
          width?: number | null;
          height?: number | null;
          alt_text?: string;
          caption?: string | null;
          is_public?: boolean;
          uploaded_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          bucket_id?: 'public-media' | 'research-reports' | 'user-avatars';
          storage_path?: string;
          mime_type?: string;
          byte_size?: number;
          width?: number | null;
          height?: number | null;
          alt_text?: string;
          caption?: string | null;
          is_public?: boolean;
          uploaded_by?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      authors: {
        Row: {
          id: string;
          user_id: string | null;
          slug: string;
          display_name: string;
          role_title: string;
          beat_category_id: string | null;
          bio: string;
          avatar_media_id: string | null;
          social_links: Json;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          slug: string;
          display_name: string;
          role_title?: string;
          beat_category_id?: string | null;
          bio?: string;
          avatar_media_id?: string | null;
          social_links?: Json;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string | null;
          slug?: string;
          display_name?: string;
          role_title?: string;
          beat_category_id?: string | null;
          bio?: string;
          avatar_media_id?: string | null;
          social_links?: Json;
          is_active?: boolean;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      tags: {
        Row: {
          id: string;
          slug: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
        };
        Relationships: TableRelationship[];
      };
      articles: {
        Row: {
          id: string;
          category_id: string;
          author_id: string | null;
          cover_media_id: string | null;
          slug: string;
          title: string;
          subtitle: string | null;
          summary: string;
          content_markdown: string;
          read_time_minutes: number;
          is_featured: boolean;
          is_breaking: boolean;
          status: PublishStatus;
          scheduled_at: string | null;
          published_at: string | null;
          seo_title: string | null;
          seo_description: string | null;
          metadata: Json;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          author_id?: string | null;
          cover_media_id?: string | null;
          slug: string;
          title: string;
          subtitle?: string | null;
          summary: string;
          content_markdown: string;
          read_time_minutes?: number;
          is_featured?: boolean;
          is_breaking?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          metadata?: Json;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          author_id?: string | null;
          cover_media_id?: string | null;
          slug?: string;
          title?: string;
          subtitle?: string | null;
          summary?: string;
          content_markdown?: string;
          read_time_minutes?: number;
          is_featured?: boolean;
          is_breaking?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          metadata?: Json;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      article_tags: {
        Row: {
          article_id: string;
          tag_id: string;
          created_at: string;
        };
        Insert: {
          article_id: string;
          tag_id: string;
          created_at?: string;
        };
        Update: {
          article_id?: string;
          tag_id?: string;
        };
        Relationships: TableRelationship[];
      };
      article_sources: {
        Row: {
          id: string;
          article_id: string;
          source_name: string;
          source_url: string;
          source_type: string;
          published_label: string | null;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          article_id: string;
          source_name: string;
          source_url: string;
          source_type?: string;
          published_label?: string | null;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          source_name?: string;
          source_url?: string;
          source_type?: string;
          published_label?: string | null;
          is_primary?: boolean;
        };
        Relationships: TableRelationship[];
      };
      market_updates: {
        Row: {
          id: string;
          category_id: string;
          symbol: string;
          name: string;
          exchange: string;
          asset_class: string;
          current_value: number | null;
          change_value: number;
          change_percent: number;
          direction: MarketDirection;
          currency: string;
          summary: string | null;
          source_name: string;
          provider_name: string;
          data_status: MarketDataStatus;
          delay_minutes: number;
          is_daily_summary: boolean;
          recorded_at: string;
          status: PublishStatus;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          symbol: string;
          name: string;
          exchange: string;
          asset_class?: string;
          current_value?: number | null;
          change_value?: number;
          change_percent?: number;
          direction?: MarketDirection;
          currency?: string;
          summary?: string | null;
          source_name: string;
          provider_name?: string;
          data_status?: MarketDataStatus;
          delay_minutes?: number;
          is_daily_summary?: boolean;
          recorded_at?: string;
          status?: PublishStatus;
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          symbol?: string;
          name?: string;
          exchange?: string;
          asset_class?: string;
          current_value?: number | null;
          change_value?: number;
          change_percent?: number;
          direction?: MarketDirection;
          currency?: string;
          summary?: string | null;
          source_name?: string;
          provider_name?: string;
          data_status?: MarketDataStatus;
          delay_minutes?: number;
          is_daily_summary?: boolean;
          recorded_at?: string;
          status?: PublishStatus;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      ipo_information: {
        Row: {
          id: string;
          category_id: string;
          company_name: string;
          slug: string;
          exchange: string;
          sector: string;
          ipo_status: IpoStatus;
          price_band_min: number | null;
          price_band_max: number | null;
          lot_size: number | null;
          issue_size_crores: number | null;
          subscription_times: number | null;
          open_date: string | null;
          close_date: string | null;
          listing_date: string | null;
          listing_price: number | null;
          drhp_media_id: string | null;
          notes: string | null;
          status: PublishStatus;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          company_name: string;
          slug: string;
          exchange?: string;
          sector: string;
          ipo_status?: IpoStatus;
          price_band_min?: number | null;
          price_band_max?: number | null;
          lot_size?: number | null;
          issue_size_crores?: number | null;
          subscription_times?: number | null;
          open_date?: string | null;
          close_date?: string | null;
          listing_date?: string | null;
          listing_price?: number | null;
          drhp_media_id?: string | null;
          notes?: string | null;
          status?: PublishStatus;
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          company_name?: string;
          slug?: string;
          exchange?: string;
          sector?: string;
          ipo_status?: IpoStatus;
          price_band_min?: number | null;
          price_band_max?: number | null;
          lot_size?: number | null;
          issue_size_crores?: number | null;
          subscription_times?: number | null;
          open_date?: string | null;
          close_date?: string | null;
          listing_date?: string | null;
          listing_price?: number | null;
          drhp_media_id?: string | null;
          notes?: string | null;
          status?: PublishStatus;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      government_schemes: {
        Row: {
          id: string;
          category_id: string;
          slug: string;
          title: string;
          scheme_category: string;
          ministry: string;
          jurisdiction: string;
          sector_focus: string;
          description: string;
          eligibility_summary: string;
          benefits_summary: string;
          application_procedure: string;
          outlay_crores: number | null;
          launch_date: string | null;
          deadline_date: string | null;
          official_url: string | null;
          document_media_id: string | null;
          is_verified: boolean;
          status: PublishStatus;
          scheduled_at: string | null;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          slug: string;
          title: string;
          scheme_category?: string;
          ministry: string;
          jurisdiction?: string;
          sector_focus: string;
          description?: string;
          eligibility_summary: string;
          benefits_summary: string;
          application_procedure?: string;
          outlay_crores?: number | null;
          launch_date?: string | null;
          deadline_date?: string | null;
          official_url?: string | null;
          document_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          slug?: string;
          title?: string;
          scheme_category?: string;
          ministry?: string;
          jurisdiction?: string;
          sector_focus?: string;
          description?: string;
          eligibility_summary?: string;
          benefits_summary?: string;
          application_procedure?: string;
          outlay_crores?: number | null;
          launch_date?: string | null;
          deadline_date?: string | null;
          official_url?: string | null;
          document_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      upcoming_launches: {
        Row: {
          id: string;
          category_id: string;
          slug: string;
          title: string;
          organization: string;
          launch_type: string;
          region: string;
          expected_date: string | null;
          expected_window: string | null;
          launch_status: LaunchStatus;
          summary: string;
          source_name: string;
          reference_url: string | null;
          cover_media_id: string | null;
          is_verified: boolean;
          status: PublishStatus;
          scheduled_at: string | null;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          slug: string;
          title: string;
          organization: string;
          launch_type: string;
          region?: string;
          expected_date?: string | null;
          expected_window?: string | null;
          launch_status?: LaunchStatus;
          summary: string;
          source_name?: string;
          reference_url?: string | null;
          cover_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          slug?: string;
          title?: string;
          organization?: string;
          launch_type?: string;
          region?: string;
          expected_date?: string | null;
          expected_window?: string | null;
          launch_status?: LaunchStatus;
          summary?: string;
          source_name?: string;
          reference_url?: string | null;
          cover_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      developer_projects: {
        Row: {
          id: string;
          category_id: string;
          slug: string;
          name: string;
          entry_type: string;
          maintainer: string;
          repo_url: string | null;
          homepage_url: string | null;
          primary_language: string;
          license: string;
          ecosystem_tag: string;
          release_or_event_label: string | null;
          stars_snapshot: number;
          summary: string;
          cover_media_id: string | null;
          is_verified: boolean;
          status: PublishStatus;
          scheduled_at: string | null;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          slug: string;
          name: string;
          entry_type?: string;
          maintainer: string;
          repo_url?: string | null;
          homepage_url?: string | null;
          primary_language: string;
          license?: string;
          ecosystem_tag?: string;
          release_or_event_label?: string | null;
          stars_snapshot?: number;
          summary: string;
          cover_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          slug?: string;
          name?: string;
          entry_type?: string;
          maintainer?: string;
          repo_url?: string | null;
          homepage_url?: string | null;
          primary_language?: string;
          license?: string;
          ecosystem_tag?: string;
          release_or_event_label?: string | null;
          stars_snapshot?: number;
          summary?: string;
          cover_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      industry_research: {
        Row: {
          id: string;
          category_id: string;
          author_id: string | null;
          slug: string;
          title: string;
          research_category: string;
          sector: string;
          horizon_years: number;
          projected_cagr: number | null;
          summary: string;
          methodology: string | null;
          key_findings: Json;
          sections: Json;
          statistics: Json;
          charts: Json;
          references_list: Json;
          cover_media_id: string | null;
          is_verified: boolean;
          status: PublishStatus;
          scheduled_at: string | null;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          author_id?: string | null;
          slug: string;
          title: string;
          research_category?: string;
          sector: string;
          horizon_years?: number;
          projected_cagr?: number | null;
          summary: string;
          methodology?: string | null;
          key_findings?: Json;
          sections?: Json;
          statistics?: Json;
          charts?: Json;
          references_list?: Json;
          cover_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          author_id?: string | null;
          slug?: string;
          title?: string;
          research_category?: string;
          sector?: string;
          horizon_years?: number;
          projected_cagr?: number | null;
          summary?: string;
          methodology?: string | null;
          key_findings?: Json;
          sections?: Json;
          statistics?: Json;
          charts?: Json;
          references_list?: Json;
          cover_media_id?: string | null;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      research_reports: {
        Row: {
          id: string;
          category_id: string;
          author_id: string | null;
          industry_research_id: string | null;
          slug: string;
          title: string;
          research_category: string;
          summary: string;
          body_markdown: string;
          statistics: Json;
          charts: Json;
          references_list: Json;
          forecast_notice: string;
          report_media_id: string | null;
          cover_media_id: string | null;
          page_count: number | null;
          is_subscriber_only: boolean;
          download_count: number;
          is_verified: boolean;
          status: PublishStatus;
          scheduled_at: string | null;
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category_id: string;
          author_id?: string | null;
          industry_research_id?: string | null;
          slug: string;
          title: string;
          research_category?: string;
          summary: string;
          body_markdown?: string;
          statistics?: Json;
          charts?: Json;
          references_list?: Json;
          forecast_notice?: string;
          report_media_id?: string | null;
          cover_media_id?: string | null;
          page_count?: number | null;
          is_subscriber_only?: boolean;
          download_count?: number;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          category_id?: string;
          author_id?: string | null;
          industry_research_id?: string | null;
          slug?: string;
          title?: string;
          research_category?: string;
          summary?: string;
          body_markdown?: string;
          statistics?: Json;
          charts?: Json;
          references_list?: Json;
          forecast_notice?: string;
          report_media_id?: string | null;
          cover_media_id?: string | null;
          page_count?: number | null;
          is_subscriber_only?: boolean;
          download_count?: number;
          is_verified?: boolean;
          status?: PublishStatus;
          scheduled_at?: string | null;
          published_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      newsletter_subscribers: {
        Row: {
          id: string;
          user_id: string | null;
          email: string;
          full_name: string;
          preferred_category_id: string | null;
          cadence: DigestCadence;
          notes: string | null;
          status: SubscriptionStatus;
          verified_at: string | null;
          unsubscribed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          email: string;
          full_name: string;
          preferred_category_id?: string | null;
          cadence?: DigestCadence;
          notes?: string | null;
          status?: SubscriptionStatus;
          verified_at?: string | null;
          unsubscribed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string | null;
          email?: string;
          full_name?: string;
          preferred_category_id?: string | null;
          cadence?: DigestCadence;
          notes?: string | null;
          status?: SubscriptionStatus;
          verified_at?: string | null;
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      bookmarks: {
        Row: {
          id: string;
          user_id: string;
          article_id: string | null;
          research_report_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          article_id?: string | null;
          research_report_id?: string | null;
          created_at?: string;
        };
        Update: {
          article_id?: string | null;
          research_report_id?: string | null;
        };
        Relationships: TableRelationship[];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          notification_type: NotificationType;
          title: string;
          body: string;
          action_url: string | null;
          is_read: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          notification_type?: NotificationType;
          title: string;
          body: string;
          action_url?: string | null;
          is_read?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          is_read?: boolean;
          read_at?: string | null;
        };
        Relationships: TableRelationship[];
      };
      user_category_follows: {
        Row: {
          id: string;
          user_id: string;
          category_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category_id: string;
          created_at?: string;
        };
        Update: {
          category_id?: string;
        };
        Relationships: TableRelationship[];
      };
      reading_history: {
        Row: {
          id: string;
          user_id: string;
          article_id: string | null;
          research_report_id: string | null;
          progress_percent: number;
          read_count: number;
          last_read_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          article_id?: string | null;
          research_report_id?: string | null;
          progress_percent?: number;
          read_count?: number;
          last_read_at?: string;
          created_at?: string;
        };
        Update: {
          progress_percent?: number;
          read_count?: number;
          last_read_at?: string;
        };
        Relationships: TableRelationship[];
      };
      admin_activity_logs: {
        Row: {
          id: string;
          actor_user_id: string | null;
          action: string;
          target_table: string;
          target_id: string | null;
          summary: string;
          metadata: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_user_id?: string | null;
          action: string;
          target_table: string;
          target_id?: string | null;
          summary: string;
          metadata?: Json;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: TableRelationship[];
      };
      website_settings: {
        Row: {
          key: string;
          value: Json;
          description: string;
          is_public: boolean;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          value: Json;
          description?: string;
          is_public?: boolean;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          value?: Json;
          description?: string;
          is_public?: boolean;
          updated_by?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}
