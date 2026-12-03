// Shapes returned by recruitment_app.api.marketing.*

export type MarketingPlatform =
  | "Blog"
  | "LinkedIn"
  | "Facebook"
  | "Instagram"
  | "TikTok";

export type MarketingPostStatus =
  | "Draft"
  | "Needs Review"
  | "Approved"
  | "Rejected"
  | "Posted";

export type BrandVerdict = "Unreviewed" | "Pass" | "Warn" | "Fail";

export type RunStatus =
  | "Generating"
  | "Needs Review"
  | "Partially Approved"
  | "Ready"
  | "Posted"
  | "Failed";

export type GraphicTemplate = "quote" | "stat" | "tip" | "announcement";

export interface GraphicSpec {
  template: GraphicTemplate;
  title?: string;
  subtitle?: string;
  stat?: string;
  stat_label?: string;
  accent?: "mint" | "green";
}

export interface MarketingPost {
  name: string;
  run: string;
  run_date: string;
  platform: MarketingPlatform;
  post_type?: string;
  status: MarketingPostStatus;
  scheduled_for?: string | null;
  headline?: string;
  body?: string;
  hashtags?: string;
  hashtag_list?: string[];
  cta?: string;
  graphic_spec?: string | null;
  graphic?: GraphicSpec | null;
  ai_image?: string | null;
  image_brief?: string;
  video_script?: string | null;
  brand_verdict?: BrandVerdict;
  brand_notes?: string;
  editor_notes?: string;
  blog_post?: string | null;
  posted_on?: string | null;
}

export interface MarketingRun {
  name: string;
  run_date: string;
  theme?: string;
  status: RunStatus;
  trigger?: "Scheduled" | "Manual";
  generated_by?: string;
  rationale?: string;
  log?: string;
  post_count?: number;
  modified?: string;
}

export interface MarketingSettings {
  enabled: number;
  auto_generate_daily: number;
  generate_images: number;
  image_provider: string;
  llm_model: string | null;
  enable_tiktok: number;
  enable_instagram: number;
  enable_facebook: number;
  enable_linkedin: number;
  enable_blog: number;
  product_context: string | null;
  brand_voice: string | null;
  posting_time: string;
}
