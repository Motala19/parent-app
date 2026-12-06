export type Contact = { id: number; name: string; role: string };
export type Attachment = { id: number; name: string; size: string; kind: string; viewable: boolean };

export type Announcement = {
  id: number; type: string; type_label: string; title: string; excerpt: string;
  audience: string; author: string | null; published_at: string;
  learners: string[]; // first names of the children this notice is for. Empty = everyone.  
  due_date: string | null; due_label: string | null;
  due_state: 'overdue' | 'today' | 'soon' | 'later' | null;
  done: boolean; attachments_count: number;
  pinned: boolean;
  
};

// The whole notice, loaded when you open it
export type AnnouncementFull = Announcement & { body: string; attachments: Attachment[] };

export type Person = { id: number; name: string; can_message: boolean };
export type Child = {
  id: number; name: string; class: string | null; grade: string | null;
  class_teacher: Person | null;
  subjects: { id: number; name: string; teacher: Person | null }[];
};

export type HomeData = {
  user: { id: number; name: string; email: string | null; phone: string | null; role: string };
  unread: { messages: number; notifications: number };
  children: Child[];
  announcements: Announcement[]; // the three latest
  pending: Announcement[];       // up to four things still to do
  pending_total: number;
};

export type Conversation = { contact: Contact; last: { body: string; mine: boolean; created_at: string }; unread: number };
export type Message = { id: number; mine: boolean; body: string; about: string | null; seen: boolean; created_at: string; attachments: Attachment[] };
export type Thread = { contact: Contact; can_send: boolean; students: { id: number; name: string }[]; messages: Message[] };
export type Notice = {
  id: string; title: string; body: string; icon: string; kind: string | null;
  sender_id: number | null; announcement_id: number | null; count: number; read: boolean; created_at: string;
};