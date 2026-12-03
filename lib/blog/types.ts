export type BlogStatus = "Draft" | "Scheduled" | "Published";
export type BlogVisibility = "Public" | "Internal";

export type BlogPostSummary = {
  name: string;
  slug: string;
  title: string;
  excerpt: string | null;
  cover_image: string | null;
  category: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  tags: string[];
  author_name: string | null;
  status: BlogStatus;
  visibility: BlogVisibility;
  published_on: string | null;
  scheduled_for: string | null;
  reading_minutes: number;
  modified?: string;
};

export type BlogPost = BlogPostSummary & {
  content: string | null;
  meta_description: string | null;
};

export type BlogCategory = {
  name: string;
  category_name: string;
  slug: string;
  description: string | null;
};
