import type { RoomSettings } from "./multiplayer";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          avatar: string;
          selected_kite: string;
          created_at: string;
        };
        Insert: {
          id: string;
          username: string;
          avatar?: string;
          selected_kite?: string;
          created_at?: string;
        };
        Update: {
          username?: string;
          avatar?: string;
          selected_kite?: string;
        };
      };
      game_rooms: {
        Row: {
          id: string;
          room_code: string;
          host_id: string;
          status: string;
          max_players: number;
          settings: RoomSettings;
          created_at: string;
          expires_at: string;
        };
        Insert: {
          id?: string;
          room_code: string;
          host_id: string;
          status?: string;
          max_players?: number;
          settings: RoomSettings;
          created_at?: string;
          expires_at?: string;
        };
        Update: {
          host_id?: string;
          status?: string;
          max_players?: number;
          settings?: RoomSettings;
          expires_at?: string;
        };
      };
      room_players: {
        Row: {
          id: string;
          room_id: string;
          player_id: string;
          nickname: string;
          avatar: string;
          selected_kite: string;
          kite_colors: Record<string, string>;
          kite_pattern: string;
          is_ready: boolean;
          anchor_index: number;
          joined_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          player_id: string;
          nickname: string;
          avatar?: string;
          selected_kite?: string;
          kite_colors?: Record<string, string>;
          kite_pattern?: string;
          is_ready?: boolean;
          anchor_index?: number;
          joined_at?: string;
        };
        Update: {
          nickname?: string;
          avatar?: string;
          selected_kite?: string;
          kite_colors?: Record<string, string>;
          kite_pattern?: string;
          is_ready?: boolean;
          anchor_index?: number;
        };
      };
      matches: {
        Row: {
          id: string;
          room_id: string | null;
          started_at: string;
          ended_at: string | null;
          status: string;
          winner_id: string | null;
          settings: RoomSettings;
        };
        Insert: {
          id?: string;
          room_id?: string | null;
          started_at?: string;
          ended_at?: string | null;
          status?: string;
          winner_id?: string | null;
          settings: RoomSettings;
        };
        Update: {
          ended_at?: string | null;
          status?: string;
          winner_id?: string | null;
        };
      };
      match_results: {
        Row: {
          id: string;
          match_id: string;
          player_id: string;
          nickname: string;
          score: number;
          cuts: number;
          survival_time: number;
          placement: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          match_id: string;
          player_id: string;
          nickname: string;
          score: number;
          cuts: number;
          survival_time: number;
          placement: number;
          created_at?: string;
        };
        Update: Record<string, never>;
      };
      leaderboard: {
        Row: {
          player_id: string;
          username: string;
          avatar: string;
          total_wins: number;
          total_cuts: number;
          total_score: number;
          total_matches: number;
          updated_at: string;
        };
        Insert: {
          player_id: string;
          username: string;
          avatar?: string;
          total_wins?: number;
          total_cuts?: number;
          total_score?: number;
          total_matches?: number;
          updated_at?: string;
        };
        Update: {
          username?: string;
          avatar?: string;
          total_wins?: number;
          total_cuts?: number;
          total_score?: number;
          total_matches?: number;
          updated_at?: string;
        };
      };
    };
  };
}
