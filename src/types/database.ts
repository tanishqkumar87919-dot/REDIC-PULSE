export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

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
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          role: 'reader' | 'analyst' | 'editor' | 'admin';
          avatar_storage_path: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: 'reader' | 'analyst' | 'editor' | 'admin';
          avatar_storage_path?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          role?: 'reader' | 'analyst' | 'editor' | 'admin';
          avatar_storage_path?: string | null;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      intelligence_verticals: {
        Row: {
          id: number;
          slug: string;
          name: string;
          description: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: number;
          slug: string;
          name: string;
          description: string;
          sort_order?: number;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          slug?: string;
          name?: string;
          description?: string;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: TableRelationship[];
      };
      briefings: {
        Row: {
          id: string;
          vertical_slug: string;
          slug: string;
          title: string;
          summary: string;
          content_markdown: string;
          source_name: string | null;
          source_url: string | null;
          cover_storage_path: string | null;
          author_id: string | null;
          status: 'draft' | 'published' | 'archived';
          published_at: string | null;
          metadata: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          vertical_slug: string;
          slug: string;
          title: string;
          summary: string;
          content_markdown: string;
          source_name?: string | null;
          source_url?: string | null;
          cover_storage_path?: string | null;
          author_id?: string | null;
          status?: 'draft' | 'published' | 'archived';
          published_at?: string | null;
          metadata?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          vertical_slug?: string;
          slug?: string;
          title?: string;
          summary?: string;
          content_markdown?: string;
          source_name?: string | null;
          source_url?: string | null;
          cover_storage_path?: string | null;
          author_id?: string | null;
          status?: 'draft' | 'published' | 'archived';
          published_at?: string | null;
          metadata?: Json;
          updated_at?: string;
        };
        Relationships: TableRelationship[];
      };
      bookmarks: {
        Row: {
          id: string;
          user_id: string;
          briefing_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          briefing_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          briefing_id?: string;
        };
        Relationships: TableRelationship[];
      };
      media_assets: {
        Row: {
          id: string;
          bucket: string;
          object_path: string;
          mime_type: string;
          byte_size: number;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          bucket: string;
          object_path: string;
          mime_type: string;
          byte_size: number;
          uploaded_by?: string | null;
          created_at?: string;
        };
        Update: {
          bucket?: string;
          object_path?: string;
          mime_type?: string;
          byte_size?: number;
          uploaded_by?: string | null;
        };
        Relationships: TableRelationship[];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
}
