import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CostLevel, CrowdLevel, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

const COST_LEVELS: string[] = ['Low', 'Medium', 'High'];
const CROWD_LEVELS: string[] = ['Low', 'Medium', 'High'];

type AnalyticsRange = '24h' | '7d' | '30d';

function badRequest(message: string): never {
  throw new BadRequestException(message);
}

function parseNumber(
  value: unknown,
  field: string,
  opts: { min?: number; max?: number; integer?: boolean } = {},
): number {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    badRequest(`${field} must be a number`);
  }
  const n = typeof value === 'number' ? value : Number(String(value).trim());
  if (!Number.isFinite(n)) badRequest(`${field} must be a valid number`);
  if (opts.integer && !Number.isInteger(n)) badRequest(`${field} must be a whole number`);
  if (opts.min !== undefined && n < opts.min) badRequest(`${field} must be at least ${opts.min}`);
  if (opts.max !== undefined && n > opts.max) badRequest(`${field} must be at most ${opts.max}`);
  return n;
}

function parseString(value: unknown, field: string, maxLength: number, required = false): string {
  if (typeof value !== 'string') {
    if (required) badRequest(`${field} is required`);
    badRequest(`${field} must be text`);
  }
  const s = (value as string).trim();
  if (required && !s) badRequest(`${field} is required`);
  if (s.length > maxLength) badRequest(`${field} must be at most ${maxLength} characters`);
  return s;
}

function parseImageUrl(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = parseString(value, 'image_url', 1000);
  if (!s) return null;
  if (!/^https?:\/\//i.test(s) && !s.startsWith('/')) {
    badRequest('image_url must start with http://, https:// or /');
  }
  return s;
}

function parseBestMonths(value: unknown): number[] {
  if (!Array.isArray(value)) badRequest('best_months must be an array of month numbers (1-12)');
  const months = (value as unknown[]).map((m) => parseNumber(m, 'best_months', { min: 1, max: 12, integer: true }));
  return Array.from(new Set(months)).sort((a, b) => a - b);
}

function parseTags(value: unknown): string[] {
  if (!Array.isArray(value)) badRequest('tags must be an array of strings');
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of value as unknown[]) {
    const name = parseString(t, 'tag', 40);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(name);
  }
  if (out.length > 20) badRequest('A destination can have at most 20 tags');
  return out;
}

function parseCostLevel(value: unknown): CostLevel {
  if (typeof value !== 'string' || !COST_LEVELS.includes(value)) {
    badRequest('cost_level must be one of Low, Medium, High');
  }
  return value as CostLevel;
}

function parseCrowdLevel(value: unknown): CrowdLevel {
  if (typeof value !== 'string' || !CROWD_LEVELS.includes(value)) {
    badRequest('crowd_level must be one of Low, Medium, High');
  }
  return value as CrowdLevel;
}

/** Whitelisted, validated destination fields shared by create and update. */
function parseDestinationFields(body: Record<string, unknown>): {
  data: Prisma.destinationUncheckedUpdateInput;
  tags?: string[];
} {
  const data: Prisma.destinationUncheckedUpdateInput = {};
  if (body.name !== undefined) data.name = parseString(body.name, 'name', 200, true);
  if (body.name_bn !== undefined) {
    data.name_bn = body.name_bn === null ? null : parseString(body.name_bn, 'name_bn', 200) || null;
  }
  if (body.description !== undefined) data.description = parseString(body.description, 'description', 5000);
  if (body.latitude !== undefined) data.latitude = parseNumber(body.latitude, 'latitude', { min: -90, max: 90 });
  if (body.longitude !== undefined) {
    data.longitude = parseNumber(body.longitude, 'longitude', { min: -180, max: 180 });
  }
  if (body.cost_level !== undefined) data.cost_level = parseCostLevel(body.cost_level);
  if (body.min_hours_needed !== undefined) {
    data.min_hours_needed = parseNumber(body.min_hours_needed, 'min_hours_needed', {
      min: 1,
      max: 720,
      integer: true,
    });
  }
  if (body.hotel_cost_per_room_night !== undefined) {
    data.hotel_cost_per_room_night = parseNumber(body.hotel_cost_per_room_night, 'hotel_cost_per_room_night', {
      min: 0,
      max: 99999999,
    });
  }
  if (body.food_cost_per_person_day !== undefined) {
    data.food_cost_per_person_day = parseNumber(body.food_cost_per_person_day, 'food_cost_per_person_day', {
      min: 0,
      max: 99999999,
    });
  }
  if (body.local_fees_per_person !== undefined) {
    data.local_fees_per_person = parseNumber(body.local_fees_per_person, 'local_fees_per_person', {
      min: 0,
      max: 99999999,
    });
  }
  if (body.image_url !== undefined) data.image_url = parseImageUrl(body.image_url);
  if (body.best_months !== undefined) data.best_months = parseBestMonths(body.best_months);
  const tags = body.tags !== undefined ? parseTags(body.tags) : undefined;
  return { data, tags };
}

function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
}

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------------------------------------------------------------- stats

  async getStats() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [
      destinationsCount,
      divisionsCount,
      usersCount,
      queriesCount,
      queriesToday,
      sharedCount,
      savedTripsCount,
      latencyAgg,
      recentQueries,
      importLogs,
    ] = await Promise.all([
      this.prisma.destination.count(),
      this.prisma.division.count(),
      this.prisma.user.count(),
      this.prisma.query_log.count(),
      this.prisma.query_log.count({ where: { created_at: { gte: startOfToday } } }),
      this.prisma.shared_plan.count(),
      this.prisma.saved_trip.count(),
      this.prisma.query_log.aggregate({ _avg: { latency_ms: true } }),
      this.prisma.query_log.findMany({ orderBy: { created_at: 'desc' }, take: 10 }),
      this.prisma.import_log.findMany({ orderBy: { created_at: 'desc' }, take: 5 }),
    ]);

    return {
      totals: {
        destinations: destinationsCount,
        divisions: divisionsCount,
        users: usersCount,
        queries: queriesCount,
        queries_today: queriesToday,
        shared_plans: sharedCount,
        saved_trips: savedTripsCount,
        avg_latency_ms: Math.round(latencyAgg._avg.latency_ms ?? 0),
      },
      recent_queries: recentQueries.map((q) => ({
        ...q,
        budget: Number(q.budget),
      })),
      import_logs: importLogs,
    };
  }

  async getAnalytics(range: string) {
    const r: AnalyticsRange = range === '7d' || range === '30d' ? range : '24h';
    const now = new Date();
    const buckets: { label: string; start: number; count: number }[] = [];

    if (r === '24h') {
      const endHour = new Date(now);
      endHour.setMinutes(0, 0, 0);
      for (let i = 23; i >= 0; i--) {
        const start = new Date(endHour.getTime() - i * 3600_000);
        buckets.push({
          label: `${String(start.getHours()).padStart(2, '0')}:00`,
          start: start.getTime(),
          count: 0,
        });
      }
    } else {
      const days = r === '7d' ? 7 : 30;
      const today = new Date(now);
      today.setHours(0, 0, 0, 0);
      for (let i = days - 1; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        buckets.push({
          label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          start: d.getTime(),
          count: 0,
        });
      }
    }

    const since = new Date(buckets[0].start);
    const rows = await this.prisma.query_log.findMany({
      where: { created_at: { gte: since } },
      select: { created_at: true },
    });

    for (const row of rows) {
      const t = row.created_at.getTime();
      for (let i = buckets.length - 1; i >= 0; i--) {
        if (t >= buckets[i].start) {
          buckets[i].count++;
          break;
        }
      }
    }

    return {
      range: r,
      total: rows.length,
      series: buckets.map((b) => ({ label: b.label, count: b.count })),
    };
  }

  async getInterests() {
    const tags = await this.prisma.tag.findMany({
      select: { tag_id: true, tag_name: true, _count: { select: { destination_tags: true } } },
    });
    const counted = tags
      .map((t) => ({ tag_id: t.tag_id, name: t.tag_name, count: t._count.destination_tags }))
      .filter((t) => t.count > 0)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
    const total = counted.reduce((sum, t) => sum + t.count, 0);
    const items = counted.slice(0, 5).map((t) => ({
      ...t,
      percent: total > 0 ? Math.round((t.count / total) * 100) : 0,
    }));
    return { total, tag_count: counted.length, items };
  }

  // --------------------------------------------------------- destinations

  private formatDestination(d: any) {
    return {
      destination_id: d.destination_id,
      name: d.name,
      name_bn: d.name_bn,
      district: d.district,
      division: d.division?.name ?? '',
      description: d.description,
      latitude: Number(d.latitude),
      longitude: Number(d.longitude),
      cost_level: d.cost_level,
      best_months: d.best_months,
      min_hours_needed: d.min_hours_needed,
      hotel_cost_per_room_night: Number(d.hotel_cost_per_room_night),
      food_cost_per_person_day: Number(d.food_cost_per_person_day),
      local_fees_per_person: Number(d.local_fees_per_person),
      image_url: d.image_url,
      updated_at: d.updated_at,
      tags: (d.tags || [])
        .map((dt: any) => dt.tag?.tag_name)
        .filter(Boolean)
        .sort((a: string, b: string) => a.localeCompare(b)),
    };
  }

  private readonly destinationInclude = {
    division: true,
    tags: { include: { tag: true } },
  } satisfies Prisma.destinationInclude;

  async listDestinations() {
    const rows = await this.prisma.destination.findMany({
      include: this.destinationInclude,
      orderBy: { updated_at: 'desc' },
    });
    return rows.map((d) => this.formatDestination(d));
  }

  private async rewriteTags(tx: Prisma.TransactionClient, destinationId: number, tags: string[]) {
    const tagIds: number[] = [];
    for (const name of tags) {
      const existing = await tx.tag.findFirst({
        where: { tag_name: { equals: name, mode: 'insensitive' } },
      });
      if (existing) {
        tagIds.push(existing.tag_id);
      } else {
        const created = await tx.tag.upsert({
          where: { tag_name: name },
          update: {},
          create: { tag_name: name },
        });
        tagIds.push(created.tag_id);
      }
    }
    await tx.destination_tag.deleteMany({ where: { destination_id: destinationId } });
    if (tagIds.length > 0) {
      await tx.destination_tag.createMany({
        data: tagIds.map((tag_id) => ({ destination_id: destinationId, tag_id })),
        skipDuplicates: true,
      });
    }
  }

  async updateDestination(id: number, body: Record<string, unknown>) {
    if (!body || typeof body !== 'object') badRequest('Request body is required');
    const { data, tags } = parseDestinationFields(body);
    if (Object.keys(data).length === 0 && tags === undefined) {
      badRequest('No updatable fields were provided');
    }
    const exists = await this.prisma.destination.findUnique({
      where: { destination_id: id },
      select: { destination_id: true },
    });
    if (!exists) throw new NotFoundException('Destination not found');

    try {
      await this.prisma.$transaction(async (tx) => {
        await tx.destination.update({ where: { destination_id: id }, data });
        if (tags !== undefined) await this.rewriteTags(tx, id, tags);
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('A destination with this name already exists');
      throw e;
    }

    const updated = await this.prisma.destination.findUnique({
      where: { destination_id: id },
      include: this.destinationInclude,
    });
    return this.formatDestination(updated);
  }

  /** Shared create/update logic for one imported record (used by bulk and single create). */
  private async upsertRecord(r: any, opts: { failIfExists?: boolean } = {}) {
    const name = String(r?.name ?? '').trim();
    const divisionName = String(r?.division ?? '').trim();
    if (!name) badRequest('name is required');
    if (!divisionName) badRequest('division is required');

    const tags = r.tags !== undefined ? parseTags(r.tags) : undefined;
    const existing = await this.prisma.destination.findUnique({ where: { name } });
    if (existing && opts.failIfExists) {
      throw new ConflictException('A destination with this name already exists');
    }

    const div = await this.prisma.division.upsert({
      where: { name: divisionName },
      update: {},
      create: { name: divisionName },
    });

    const hotel = Number(r.hotel_cost_per_room_night) || 2000;
    const food = Number(r.food_cost_per_person_day) || 500;
    const fees = Number(r.local_fees_per_person) || 200;
    const imageUrl = r.image_url !== undefined ? parseImageUrl(r.image_url) : undefined;

    const dest = await this.prisma.destination.upsert({
      where: { name },
      update: {
        description: r.description,
        hotel_cost_per_room_night: hotel,
        food_cost_per_person_day: food,
        local_fees_per_person: fees,
        ...(imageUrl !== undefined ? { image_url: imageUrl } : {}),
      },
      create: {
        division_id: div.division_id,
        name,
        name_bn: r.name_bn || null,
        district: r.district || name,
        description: r.description || '',
        latitude: Number(r.latitude) || 23.8,
        longitude: Number(r.longitude) || 90.4,
        cost_level: COST_LEVELS.includes(r.cost_level) ? (r.cost_level as CostLevel) : CostLevel.Medium,
        best_months: Array.isArray(r.best_months) ? r.best_months : [11, 12, 1, 2],
        min_hours_needed: Number(r.min_hours_needed) || 12,
        hotel_cost_per_room_night: hotel,
        food_cost_per_person_day: food,
        local_fees_per_person: fees,
        image_url: imageUrl ?? null,
        embedding: [],
      },
    });

    if (tags !== undefined) {
      await this.prisma.$transaction(async (tx) => this.rewriteTags(tx, dest.destination_id, tags));
    }
    return dest.destination_id;
  }

  async createDestination(body: Record<string, unknown>) {
    if (!body || typeof body !== 'object') badRequest('Request body is required');
    // Validate every provided field with clear 400 errors before touching the database.
    parseDestinationFields(body);
    parseString(body.name, 'name', 200, true);
    parseString(body.division, 'division', 100, true);
    if (body.district !== undefined) parseString(body.district, 'district', 200);
    const id = await this.upsertRecord(body, { failIfExists: true });
    const created = await this.prisma.destination.findUnique({
      where: { destination_id: id },
      include: this.destinationInclude,
    });
    return this.formatDestination(created);
  }

  async bulkImportDestinations(records: any[]) {
    let loaded = 0;
    const errors: string[] = [];

    for (const r of records) {
      try {
        await this.upsertRecord(r);
        loaded++;
      } catch (e: any) {
        const detail = e instanceof BadRequestException ? e.message : e?.message;
        errors.push(`${r?.name || 'unknown'}: ${detail}`);
      }
    }

    await this.prisma.import_log.create({
      data: {
        file_name: 'admin_json_upload.json',
        records_read: records.length,
        loaded,
        failed: records.length - loaded,
        status: errors.length === 0 ? 'Success' : loaded > 0 ? 'Partial' : 'Failed',
        errors: errors.length > 0 ? errors : undefined,
      },
    });

    return { records_read: records.length, loaded, failed: records.length - loaded, errors };
  }

  async deleteDestination(id: number) {
    await this.prisma.destination.delete({ where: { destination_id: id } });
    return { deleted: true };
  }

  // ------------------------------------------------------------ transport

  async listTransport() {
    const rows = await this.prisma.transport_option.findMany({
      include: { destination: { select: { name: true } }, city: { select: { name: true } } },
      orderBy: [{ destination_id: 'asc' }, { city_id: 'asc' }, { mode: 'asc' }],
    });
    return rows.map((t) => ({
      transport_id: t.transport_id,
      destination_id: t.destination_id,
      destination: t.destination.name,
      city_id: t.city_id,
      city: t.city.name,
      mode: t.mode,
      fare_per_person: Number(t.fare_per_person),
      travel_hours: Number(t.travel_hours),
    }));
  }

  async updateTransport(id: number, body: Record<string, unknown>) {
    if (!body || typeof body !== 'object') badRequest('Request body is required');
    const data: Prisma.transport_optionUpdateInput = {};
    if (body.fare_per_person !== undefined) {
      data.fare_per_person = parseNumber(body.fare_per_person, 'fare_per_person', { min: 0, max: 99999999 });
    }
    if (body.travel_hours !== undefined) {
      data.travel_hours = parseNumber(body.travel_hours, 'travel_hours', { min: 0.1, max: 99.99 });
    }
    if (Object.keys(data).length === 0) badRequest('Provide fare_per_person and/or travel_hours');

    const exists = await this.prisma.transport_option.findUnique({ where: { transport_id: id } });
    if (!exists) throw new NotFoundException('Transport option not found');
    const t = await this.prisma.transport_option.update({
      where: { transport_id: id },
      data,
      include: { destination: { select: { name: true } }, city: { select: { name: true } } },
    });
    return {
      transport_id: t.transport_id,
      destination_id: t.destination_id,
      destination: t.destination.name,
      city_id: t.city_id,
      city: t.city.name,
      mode: t.mode,
      fare_per_person: Number(t.fare_per_person),
      travel_hours: Number(t.travel_hours),
    };
  }

  // -------------------------------------------------------------- climate

  async getClimate(destinationId: number) {
    const dest = await this.prisma.destination.findUnique({
      where: { destination_id: destinationId },
      select: { destination_id: true, name: true },
    });
    if (!dest) throw new NotFoundException('Destination not found');
    const rows = await this.prisma.monthly_condition.findMany({ where: { destination_id: destinationId } });
    const byMonth = new Map(rows.map((r) => [r.month_no, r]));
    const months = Array.from({ length: 12 }, (_, i) => {
      const m = i + 1;
      const row = byMonth.get(m);
      return {
        month_no: m,
        weather_rating: row?.weather_rating ?? null,
        weather_note: row?.weather_note ?? '',
        crowd_level: row?.crowd_level ?? null,
        recorded: !!row,
      };
    });
    return { destination: { destination_id: dest.destination_id, name: dest.name }, months };
  }

  async updateClimate(destinationId: number, monthNo: number, body: Record<string, unknown>) {
    if (monthNo < 1 || monthNo > 12) badRequest('month must be between 1 and 12');
    if (!body || typeof body !== 'object') badRequest('Request body is required');
    const dest = await this.prisma.destination.findUnique({
      where: { destination_id: destinationId },
      select: { destination_id: true },
    });
    if (!dest) throw new NotFoundException('Destination not found');

    const data: { weather_rating?: number; weather_note?: string | null; crowd_level?: CrowdLevel } = {};
    if (body.weather_rating !== undefined) {
      data.weather_rating = parseNumber(body.weather_rating, 'weather_rating', { min: 1, max: 5, integer: true });
    }
    if (body.weather_note !== undefined) {
      data.weather_note = body.weather_note === null ? null : parseString(body.weather_note, 'weather_note', 500) || null;
    }
    if (body.crowd_level !== undefined) data.crowd_level = parseCrowdLevel(body.crowd_level);
    if (Object.keys(data).length === 0) badRequest('Provide weather_rating, weather_note and/or crowd_level');

    const row = await this.prisma.monthly_condition.upsert({
      where: { destination_id_month_no: { destination_id: destinationId, month_no: monthNo } },
      update: data,
      create: {
        destination_id: destinationId,
        month_no: monthNo,
        weather_rating: data.weather_rating ?? 3,
        weather_note: data.weather_note ?? null,
        crowd_level: data.crowd_level ?? CrowdLevel.Medium,
      },
    });
    return {
      month_no: row.month_no,
      weather_rating: row.weather_rating,
      weather_note: row.weather_note ?? '',
      crowd_level: row.crowd_level,
      recorded: true,
    };
  }

  // ------------------------------------------------------ logs and users

  listImportLogs() {
    return this.prisma.import_log.findMany({ orderBy: { created_at: 'desc' }, take: 200 });
  }

  async listUsers() {
    const users = await this.prisma.user.findMany({
      orderBy: { created_at: 'desc' },
      take: 2000,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        is_verified: true,
        created_at: true,
        _count: { select: { saved_trips: true } },
      },
    });
    return users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      is_verified: u.is_verified,
      created_at: u.created_at,
      saved_trips: u._count.saved_trips,
    }));
  }

  async listRecentActivity(take = 200) {
    const rows = await this.prisma.query_log.findMany({
      orderBy: { created_at: 'desc' },
      take: Math.min(Math.max(take, 1), 500),
    });
    return rows.map((q) => ({ ...q, budget: Number(q.budget) }));
  }

  // --------------------------------------------------------------- health

  async getHealth() {
    let dbStatus: 'ok' | 'degraded' | 'down' = 'ok';
    let dbLatency: number | null = null;
    const started = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      dbLatency = Date.now() - started;
      if (dbLatency > 1500) dbStatus = 'degraded';
    } catch {
      dbStatus = 'down';
    }

    let avgAi: number | null = null;
    let sample = 0;
    try {
      const recent = await this.prisma.query_log.findMany({
        orderBy: { created_at: 'desc' },
        take: 20,
        select: { latency_ms: true },
      });
      sample = recent.length;
      if (sample > 0) avgAi = Math.round(recent.reduce((s, r) => s + r.latency_ms, 0) / sample);
    } catch {
      avgAi = null;
    }

    const aiConfigured = !!process.env.GOOGLE_API_KEY;
    const aiStatus: 'ok' | 'degraded' = aiConfigured ? 'ok' : 'degraded';
    const overall = dbStatus === 'ok' && aiStatus === 'ok' ? 'ok' : 'degraded';

    return {
      status: overall,
      checked_at: new Date().toISOString(),
      api: { status: 'ok', uptime_seconds: Math.round(process.uptime()) },
      database: { status: dbStatus, latency_ms: dbLatency },
      ai: { status: aiStatus, configured: aiConfigured, avg_latency_ms: avgAi, sample_size: sample },
    };
  }
}
