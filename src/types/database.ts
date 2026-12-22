export type CollaborationMode = "healer" | "ally";

export type CardStatus = "open" | "matched" | "closed";

export type RoomStatus =
  | "active"
  | "won"
  | "solo_won"
  | "archived"
  | "reported";

export type PublicProfile = {
  id: string;
  alias: string;
  avatar_seed: string;
  wins_count: number;
  pledge_accepted: boolean;
  email_notifications_enabled: boolean;
};

export type PeerIdentity = {
  id: string;
  alias: string;
  avatar_seed: string;
};

export type OpenBoardCard = {
  id: string;
  author_id: string;
  public_headline: string;
  tags: string[];
  mode: CollaborationMode;
  status: CardStatus;
  created_at: string;
  author_alias: string;
  author_avatar_seed: string;
};

export type ActiveRoomSummary = {
  id: string;
  card_id: string | null;
  mode: CollaborationMode;
  status: RoomStatus;
  last_activity_at: string;
  created_at: string;
  headline: string;
  tags: string[];
  partner_alias: string;
  partner_avatar_seed: string;
};

export type WorkspaceContext = {
  profile: PublicProfile;
  activeRoomCount: number;
  openCardCount: number;
  activeItemCount: number;
};

export type RoomRecord = {
  id: string;
  card_id: string | null;
  user_a_id: string | null;
  user_b_id: string | null;
  mode: CollaborationMode;
  status: RoomStatus;
  round_number: number;
  user_a_confirmed_win: boolean;
  user_b_confirmed_win: boolean;
  last_activity_at: string;
  last_nudged_at: string | null;
  last_email_notified_at: string | null;
  created_at: string;
};

export type ChecklistItemRecord = {
  id: string;
  room_id: string;
  owner_id: string | null;
  suggested_by_id: string | null;
  round_number: number;
  title: string;
  is_approved: boolean;
  is_completed: boolean;
  completed_at: string | null;
  created_at: string;
};

export type MessageRecord = {
  id: string;
  room_id: string;
  sender_id: string | null;
  content: string;
  created_at: string;
};

export type GratitudeNoteRecord = {
  id: string;
  room_id: string;
  author_id: string | null;
  round_number: number;
  note: string;
  created_at: string;
};

export type SavedWinRecord = {
  id: string;
  user_id: string;
  room_id: string | null;
  round_number: number;
  mode: CollaborationMode;
  win_type: "shared" | "solo";
  headline: string;
  partner_alias: string;
  partner_avatar_seed: string;
  steps_completed: number;
  my_note: string | null;
  partner_note: string | null;
  won_at: string;
  created_at: string;
};

export type RoomWinState = {
  status: RoomStatus;
  round_number: number;
  user_a_confirmed_win: boolean;
  user_b_confirmed_win: boolean;
  both_won?: boolean;
};

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          alias: string;
          avatar_seed: string;
          wins_count: number;
          pledge_accepted: boolean;
          email_notifications_enabled: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          alias: string;
          avatar_seed: string;
          wins_count?: number;
          pledge_accepted?: boolean;
          email_notifications_enabled?: boolean;
          created_at?: string;
        };
        Update: {
          pledge_accepted?: boolean;
          email_notifications_enabled?: boolean;
        };
        Relationships: [];
      };
      challenge_cards: {
        Row: {
          id: string;
          author_id: string;
          public_headline: string;
          private_details: string;
          tags: string[];
          mode: CollaborationMode;
          status: CardStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          author_id: string;
          public_headline: string;
          private_details: string;
          tags: string[];
          mode: CollaborationMode;
          status?: CardStatus;
          created_at?: string;
        };
        Update: {
          public_headline?: string;
          private_details?: string;
          tags?: string[];
          mode?: CollaborationMode;
          status?: CardStatus;
        };
        Relationships: [];
      };
      rooms: {
        Row: RoomRecord;
        Insert: {
          id?: string;
          card_id?: string | null;
          user_a_id?: string | null;
          user_b_id?: string | null;
          mode: CollaborationMode;
          status?: RoomStatus;
          round_number?: number;
          user_a_confirmed_win?: boolean;
          user_b_confirmed_win?: boolean;
          last_activity_at?: string;
          last_nudged_at?: string | null;
          last_email_notified_at?: string | null;
          created_at?: string;
        };
        Update: {
          last_activity_at?: string;
        };
        Relationships: [];
      };
      checklist_items: {
        Row: ChecklistItemRecord;
        Insert: {
          id?: string;
          room_id: string;
          owner_id?: string | null;
          suggested_by_id?: string | null;
          round_number?: number;
          title: string;
          is_approved?: boolean;
          is_completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: {
          title?: string;
          is_approved?: boolean;
          is_completed?: boolean;
          completed_at?: string | null;
        };
        Relationships: [];
      };
      messages: {
        Row: MessageRecord;
        Insert: {
          id?: string;
          room_id: string;
          sender_id?: string | null;
          content: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      gratitude_notes: {
        Row: GratitudeNoteRecord;
        Insert: {
          id?: string;
          room_id: string;
          author_id?: string | null;
          round_number?: number;
          note: string;
          created_at?: string;
        };
        Update: {
          note?: string;
        };
        Relationships: [];
      };
      saved_wins: {
        Row: SavedWinRecord;
        Insert: {
          id?: string;
          user_id: string;
          room_id?: string | null;
          round_number?: number;
          mode: CollaborationMode;
          win_type: "shared" | "solo";
          headline: string;
          partner_alias: string;
          partner_avatar_seed: string;
          steps_completed?: number;
          my_note?: string | null;
          partner_note?: string | null;
          won_at?: string;
          created_at?: string;
        };
        Update: {
          my_note?: string | null;
          partner_note?: string | null;
        };
        Relationships: [];
      };
      user_blocks: {
        Row: {
          id: string;
          blocker_id: string;
          blocked_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          blocker_id: string;
          blocked_id: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      reports: {
        Row: {
          id: string;
          room_id: string | null;
          reporter_id: string | null;
          reported_user_id: string | null;
          reason: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id?: string | null;
          reporter_id?: string | null;
          reported_user_id?: string | null;
          reason: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: {
      public_open_board_cards: {
        Row: {
          id: string;
          author_id: string;
          public_headline: string;
          tags: string[];
          mode: CollaborationMode;
          status: CardStatus;
          created_at: string;
          author_alias: string;
          author_avatar_seed: string;
        };
        Relationships: [];
      };
    };
    Functions: {
      create_challenge_card: {
        Args: {
          p_public_headline: string;
          p_private_details: string;
          p_tags: string[];
          p_mode: CollaborationMode;
        };
        Returns: {
          id: string;
          author_id: string;
          public_headline: string;
          tags: string[];
          mode: CollaborationMode;
          status: CardStatus;
          created_at: string;
          author_alias: string;
          author_avatar_seed: string;
        }[];
      };
      join_challenge_card: {
        Args: {
          p_card_id: string;
        };
        Returns: string;
      };
      confirm_room_win: {
        Args: {
          p_room_id: string;
        };
        Returns: Json;
      };
      start_next_round: {
        Args: {
          p_room_id: string;
        };
        Returns: Json;
      };
      report_and_close_room: {
        Args: {
          p_room_id: string;
          p_reason: string;
          p_should_block?: boolean;
        };
        Returns: Json;
      };
      switch_room_to_solo_win: {
        Args: {
          p_room_id: string;
        };
        Returns: Json;
      };
      release_room_to_board: {
        Args: {
          p_room_id: string;
        };
        Returns: Json;
      };
      record_room_nudge: {
        Args: {
          p_room_id: string;
        };
        Returns: Json;
      };
      claim_message_email_slot: {
        Args: {
          p_room_id: string;
        };
        Returns: boolean;
      };
      save_win_gratitude_note: {
        Args: {
          p_room_id: string;
          p_round_number: number;
          p_note: string;
        };
        Returns: undefined;
      };
      delete_room: {
        Args: {
          p_room_id: string;
        };
        Returns: Json;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
