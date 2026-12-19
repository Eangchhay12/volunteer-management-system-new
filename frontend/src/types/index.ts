export interface Skill {
  id: number;
  name: string;
  slug: string;
  category: string | null;
  pivot?: {
    proficiency_level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  };
}

export interface VolunteerProfile {
  id: number;
  user_id: number;
  bio: string | null;
  date_of_birth: string | null;
  city: string | null;
  country: string | null;
  availability: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  total_hours: string | number;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  avatar_url: string | null;
  roles: string[];
  profile: VolunteerProfile | null;
  skills: Skill[];
  last_login_at: string | null;
}

export interface Organization {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  logo_url: string | null;
  website?: string | null;
  city: string | null;
  country: string | null;
  is_verified: boolean;
  published_opportunities_count?: number;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
}

export interface Opportunity {
  id: number;
  title: string;
  slug: string;
  summary: string;
  description: string;
  image_url: string | null;
  image_urls?: string[];
  location: string | null;
  is_remote: boolean;
  starts_at: string | null;
  ends_at: string | null;
  application_deadline: string | null;
  slots_total: number;
  slots_filled: number;
  slots_remaining: number;
  status: string;
  skills_required: string[];
  organization: Organization | null;
  category: Category | null;
}

export interface Application {
  id: number;
  opportunity_id: number;
  user_id: number;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn' | 'completed';
  motivation: string | null;
  availability_note: string | null;
  created_at: string;
  opportunity?: Opportunity;
}

export interface VolunteerHour {
  id: number;
  opportunity_id: number;
  hours: string | number;
  logged_date: string;
  notes: string | null;
  status: 'pending' | 'verified' | 'rejected';
  opportunity?: {
    id: number;
    title: string;
    slug: string;
  };
}

export interface Certificate {
  id: number;
  certificate_number: string;
  title: string;
  hours_completed: number;
  issued_at: string;
  file_url: string | null;
  opportunity?: { id: number; title: string; slug: string } | null;
  organization?: { id: number; name: string; slug: string } | null;
}
