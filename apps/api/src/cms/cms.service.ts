import { BadRequestException, Injectable } from '@nestjs/common';
import {
  type CmsContent,
  CmsContentSchema,
  DEFAULT_CMS_CONTENT,
} from '@vromon/shared';
import { PrismaService } from '../database/prisma.service';

interface SiteContentRow {
  key: string;
  value: unknown;
  updated_at: Date;
}

const CMS_MAIN_KEY = 'main';

@Injectable()
export class CmsService {
  constructor(private readonly prisma: PrismaService) {}

  private mergeWithDefaults(raw: any): CmsContent {
    const src = raw && typeof raw === 'object' ? raw : {};
    return {
      announcement: { ...DEFAULT_CMS_CONTENT.announcement, ...(src.announcement || {}) },
      hero: { ...DEFAULT_CMS_CONTENT.hero, ...(src.hero || {}) },
      cta: { ...DEFAULT_CMS_CONTENT.cta, ...(src.cta || {}) },
      featured_destinations: Array.isArray(src.featured_destinations)
        ? src.featured_destinations
        : DEFAULT_CMS_CONTENT.featured_destinations,
      planner_presets: Array.isArray(src.planner_presets)
        ? src.planner_presets
        : DEFAULT_CMS_CONTENT.planner_presets,
      testimonials: Array.isArray(src.testimonials)
        ? src.testimonials
        : DEFAULT_CMS_CONTENT.testimonials,
      footer: { ...DEFAULT_CMS_CONTENT.footer, ...(src.footer || {}) },
    };
  }

  async getContent(): Promise<{ content: CmsContent; updated_at: string | null }> {
    try {
      const rows = await this.prisma.$queryRaw<SiteContentRow[]>`
        SELECT "key", "value", "updated_at"
        FROM "site_content"
        WHERE "key" = ${CMS_MAIN_KEY}
        LIMIT 1
      `;
      const row = rows[0];
      if (!row) {
        return { content: DEFAULT_CMS_CONTENT, updated_at: null };
      }
      const parsedValue =
        typeof row.value === 'string' ? JSON.parse(row.value) : row.value;
      return {
        content: this.mergeWithDefaults(parsedValue),
        updated_at: row.updated_at ? new Date(row.updated_at).toISOString() : null,
      };
    } catch {
      return { content: DEFAULT_CMS_CONTENT, updated_at: null };
    }
  }

  async updateContent(payload: unknown): Promise<{ content: CmsContent; updated_at: string }> {
    const candidate =
      payload && typeof payload === 'object' && 'content' in (payload as Record<string, unknown>)
        ? (payload as Record<string, unknown>).content
        : payload;

    const merged = this.mergeWithDefaults(candidate);
    const parsed = CmsContentSchema.safeParse(merged);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      const fieldPath = firstIssue?.path?.join('.') || 'content';
      throw new BadRequestException(`Invalid CMS payload at ${fieldPath}: ${firstIssue?.message}`);
    }

    const serialized = JSON.stringify(parsed.data);
    await this.prisma.$executeRaw`
      INSERT INTO "site_content" ("key", "value", "updated_at")
      VALUES (${CMS_MAIN_KEY}, ${serialized}::jsonb, NOW())
      ON CONFLICT ("key")
      DO UPDATE SET "value" = EXCLUDED."value", "updated_at" = NOW()
    `;

    const saved = await this.getContent();
    return {
      content: saved.content,
      updated_at: saved.updated_at || new Date().toISOString(),
    };
  }

  async resetContent(section?: string): Promise<{ content: CmsContent; updated_at: string }> {
    if (!section) {
      return this.updateContent(DEFAULT_CMS_CONTENT);
    }
    if (!(section in DEFAULT_CMS_CONTENT)) {
      throw new BadRequestException(`Unknown CMS section: ${section}`);
    }
    const current = await this.getContent();
    const key = section as keyof CmsContent;
    const nextContent: CmsContent = {
      ...current.content,
      [key]: DEFAULT_CMS_CONTENT[key],
    };
    return this.updateContent(nextContent);
  }
}
