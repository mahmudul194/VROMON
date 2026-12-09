import { z } from 'zod';

export const CostLevelSchema = z.enum(['Low', 'Medium', 'High']);
export type CostLevel = z.infer<typeof CostLevelSchema>;

export const CrowdLevelSchema = z.enum(['Low', 'Medium', 'High']);
export type CrowdLevel = z.infer<typeof CrowdLevelSchema>;

export const TransportModeSchema = z.enum(['Bus', 'Train', 'Launch']);
export type TransportMode = z.infer<typeof TransportModeSchema>;

export const FeasibilityStatusSchema = z.enum([
  'Fits',
  'Tight',
  'Over budget',
  'Discard',
]);
export type FeasibilityStatus = z.infer<typeof FeasibilityStatusSchema>;

export const TripQueryInputSchema = z.object({
  wishes: z.string().min(2, 'Please describe what kind of trip you want'),
  budget: z.number().min(500).max(500000),
  travelers: z.number().int().min(1).max(30),
  days: z.number().int().min(1).max(15),
  rooms: z.number().int().min(1).max(20).optional(),
  travel_month: z.number().int().min(1).max(12),
  starting_city: z.string().min(2),
  has_holiday: z.boolean().default(false),
  respect_explicit_params: z.boolean().optional(),
});
export type TripQueryInput = z.infer<typeof TripQueryInputSchema>;

export const ParsedTravelIntentSchema = z.object({
  target_destination_hint: z.string().optional().nullable(),
  inferred_budget: z.number().optional().nullable(),
  inferred_travelers: z.number().optional().nullable(),
  inferred_days: z.number().optional().nullable(),
  inferred_rooms: z.number().optional().nullable(),
  detected_tags: z.array(z.string()).default([]),
  detected_mood: z.string().default('relaxed'),
  seasonal_hints: z.array(z.string()).default([]),
  user_questions: z
    .object({
      asks_places: z.boolean().default(false),
      asks_food: z.boolean().default(false),
      asks_budget_sufficiency: z.boolean().default(false),
      asks_hotel_rates: z.boolean().default(false),
    })
    .default({}),
});
export type ParsedTravelIntent = z.infer<typeof ParsedTravelIntentSchema>;

export interface CostBreakdown {
  round_trip_transport: number;
  hotel_stay: number;
  rooms_needed: number;
  nights: number;
  food_total: number;
  local_fees: number;
  safety_buffer: number;
  subtotal: number;
  total_cost: number;
}

export interface ScoreBreakdown {
  meaning_match: number;
  interest_match: number;
  budget_fit: number;
  time_fit: number;
  weather_fit: number;
  crowd_fit: number;
  final_score: number;
}

export interface TransportOptionData {
  mode: TransportMode;
  fare_per_person: number;
  travel_hours: number;
  city_name: string;
}

export interface RecommendationItem {
  destination_id: number;
  name: string;
  name_bn?: string | null;
  division: string;
  district: string;
  description: string;
  latitude: number;
  longitude: number;
  cost_level: CostLevel;
  image_url?: string | null;
  tags: string[];
  attractions: Array<{
    attraction_id: number;
    name: string;
    description: string | null;
    est_hours: number;
  }>;
  main_terminal_name?: string | null;
  local_transport_note?: string | null;
  food_spots?: Array<{
    id?: number;
    spot_name: string;
    famous_dishes: string;
    meal_type: string;
    avg_cost_bdt: number;
    short_note: string | null;
  }>;
  stay_areas?: Array<{
    id?: number;
    area_name: string;
    budget_tier: string;
    avg_room_rate_bdt: number;
    why_stay_here: string | null;
  }>;
  selected_transport: TransportOptionData;
  usable_hours: number;
  min_hours_needed: number;
  cost_breakdown: CostBreakdown;
  feasibility_status: FeasibilityStatus;
  weather_rating: number;
  weather_note: string | null;
  base_crowd: CrowdLevel;
  effective_crowd: CrowdLevel;
  scores: ScoreBreakdown;
  is_explicit_target?: boolean;
  ai_reason: string;
  alternative_suggestion?: {
    destination_id: number;
    name: string;
    name_bn?: string | null;
    reason: string;
    total_cost: number;
    feasibility_status: FeasibilityStatus;
  } | null;
}

export const CmsPresetSchema = z.object({
  title: z.string().min(1).max(80),
  subtitle: z.string().min(1).max(120),
  wishes: z.string().min(1).max(500),
  budget: z.number().int().min(1000).max(500000),
  travelers: z.number().int().min(1).max(50),
  days: z.number().int().min(1).max(30),
  month: z.number().int().min(1).max(12),
  city: z.string().min(1).max(60),
});

export const CmsTestimonialSchema = z.object({
  quote: z.string().min(1).max(400),
  initials: z.string().min(1).max(4),
  name: z.string().min(1).max(80),
  meta: z.string().min(1).max(80),
  featured: z.boolean(),
});

export const CmsContentSchema = z.object({
  announcement: z.object({
    enabled: z.boolean(),
    tone: z.enum(['info', 'warning', 'success']),
    message: z.string().max(240),
    link_label: z.string().max(40),
    link_href: z.string().max(120),
  }),
  hero: z.object({
    badge: z.string().min(1).max(80),
    headline_line1: z.string().min(1).max(60),
    headline_line2: z.string().min(1).max(60),
    headline_highlight: z.string().min(1).max(40),
    subheadline: z.string().min(1).max(280),
    search_placeholder: z.string().min(1).max(140),
  }),
  cta: z.object({
    title: z.string().min(1).max(120),
    subtitle: z.string().min(1).max(240),
    placeholder: z.string().min(1).max(120),
    button_label: z.string().min(1).max(40),
  }),
  featured_destinations: z.array(z.string().min(1)).max(12),
  planner_presets: z.array(CmsPresetSchema).max(8),
  testimonials: z.array(CmsTestimonialSchema).max(9),
  footer: z.object({
    tagline: z.string().min(1).max(300),
    advisory_note: z.string().min(1).max(300),
    copyright: z.string().min(1).max(180),
  }),
});

export type CmsPreset = z.infer<typeof CmsPresetSchema>;
export type CmsTestimonial = z.infer<typeof CmsTestimonialSchema>;
export type CmsContent = z.infer<typeof CmsContentSchema>;

export const DEFAULT_CMS_CONTENT: CmsContent = {
  announcement: {
    enabled: false,
    tone: 'warning',
    message: 'Winter peak across Sajek, Bandarban & Sylhet — check transport schedules early.',
    link_label: 'Explore 64 Districts',
    link_href: '/explore',
  },
  hero: {
    badge: 'AI travel recommender for Bangladesh',
    headline_line1: 'Tell us your vibe.',
    headline_line2: "We'll find your",
    headline_highlight: 'destination.',
    subheadline:
      'Describe your trip in plain words. Our AI checks your budget, time, weather and crowds, then ranks the places that truly fit.',
    search_placeholder: 'e.g., 3 days in Sylhet tea gardens, 15,000 BDT for 2',
  },
  cta: {
    title: 'Your next trip starts with one sentence.',
    subtitle:
      'No check-in dates needed yet. Just say what kind of peace or adventure you are craving.',
    placeholder: 'E.g., Khulna food walk & sights under 10,000...',
    button_label: 'Plan my trip',
  },
  featured_destinations: [
    'Sajek Valley',
    "Cox's Bazar",
    'Sundarbans',
    'Sreemangal',
    'Khulna',
    'Rangamati',
  ],
  planner_presets: [
    {
      title: 'Khulna Food & Heritage',
      subtitle: '2 travelers • ৳10,000',
      wishes:
        'hey i want to go to khulna what are the places to see around, what kind of food i can explore there, i have 10k budget will it be suffecient and we are 2 people where can we stay what are the hotel price rates',
      budget: 10000,
      travelers: 2,
      days: 2,
      month: 12,
      city: 'Dhaka',
    },
    {
      title: 'Winter Tea Trails in Sylhet',
      subtitle: '2 travelers • ৳15,000',
      wishes: 'quiet hill place with tea gardens, good in winter, under 15000 taka for two people',
      budget: 15000,
      travelers: 2,
      days: 3,
      month: 12,
      city: 'Dhaka',
    },
    {
      title: "Family Trip to Cox's Bazar",
      subtitle: '4 travelers • ৳35,000',
      wishes: "planning a family tour with my wife and 2 kids in cox's bazar under 35k taka",
      budget: 35000,
      travelers: 4,
      days: 3,
      month: 1,
      city: 'Dhaka',
    },
  ],
  testimonials: [
    {
      quote:
        "We asked for 'rainy monsoon romance with hills, under 18k'. VROMON gave us a cloud cottage breakdown matching the budget within ৳ 500.",
      initials: 'TH',
      name: 'Tahmid Hasan',
      meta: 'Dhaka · August Trip',
      featured: false,
    },
    {
      quote:
        'The crowd predictor flagged holiday congestion on Friday morning and recommended an alternative coastal schedule that saved us hours.',
      initials: 'NF',
      name: 'Nusrat & Farhan',
      meta: 'Chattogram · Family Trip',
      featured: true,
    },
    {
      quote:
        'Most travel blogs hide local CNG and entry fees. VROMON showed itemized local fees and exact train fares before we even left home.',
      initials: 'AC',
      name: 'Anik Chowdhury',
      meta: 'Sylhet · Solo Explorer',
      featured: false,
    },
  ],
  footer: {
    tagline:
      "Bangladesh's multi-vector AI travel feasibility engine. Precision recommendations calibrated for real budgets, transit hours, seasonal climates, and crowd levels.",
    advisory_note:
      'All fares, room rates, and weather indices are regional estimates in BDT. Verify live schedules before departure.',
    copyright: 'VROMON. All rights reserved. • Smart travel across Bangladesh.',
  },
};
