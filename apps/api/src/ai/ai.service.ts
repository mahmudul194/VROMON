import { GoogleGenAI } from '@google/genai';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  CostBreakdown,
  CrowdLevel,
  FeasibilityStatus,
  ParsedTravelIntent,
  ParsedTravelIntentSchema,
} from '@vromon/shared';
import { z } from 'zod';

const BatchReasonsSchema = z.object({
  reasons: z.array(
    z.object({
      destination_id: z.number().int(),
      reason: z.string(),
    }),
  ),
});

const ItineraryOutputSchema = z.object({
  days: z.array(
    z.object({
      day_number: z.number().int(),
      title: z.string(),
      slots: z.array(
        z.object({
          time_of_day: z.enum(['Morning', 'Afternoon', 'Evening']),
          time_window: z.string().optional(),
          category: z
            .enum(['Transit', 'Stay', 'Sightseeing', 'Dining', 'Departure'])
            .optional(),
          activity_name: z.string(),
          description: z.string(),
          practical_tip: z.string().optional(),
          hours: z.number(),
        }),
      ),
    }),
  ),
});

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly apiKey: string;
  private readonly llmModels: string[];
  private readonly embeddingModel: string;
  private readonly modelCooldownUntil = new Map<string, number>();
  private genAiClient: GoogleGenAI | null = null;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('GOOGLE_API_KEY', '');
    const primaryModel = this.configService.get<string>('LLM_MODEL', 'gemini-3.5-flash-lite');
    this.llmModels = Array.from(
      new Set([
        primaryModel,
        'gemini-3.5-flash-lite',
        'gemini-3-flash-preview',
        'gemini-3.8-flash',
      ]),
    );
    this.embeddingModel = this.configService.get<string>('EMBEDDING_MODEL', 'gemini-embedding-001');

    if (this.apiKey) {
      this.genAiClient = new GoogleGenAI({ apiKey: this.apiKey });
    }
  }

  private isModelCooledDown(modelName: string): boolean {
    const until = this.modelCooldownUntil.get(modelName);
    if (!until) return false;
    if (Date.now() >= until) {
      this.modelCooldownUntil.delete(modelName);
      return false;
    }
    return true;
  }

  private markModelFailure(modelName: string, err: unknown) {
    const msg = String(err || '').toLowerCase();
    if (msg.includes('429') || msg.includes('resource_exhausted')) {
      // Cool down quota-exhausted model for 5 minutes so subsequent requests use healthy fallback immediately
      this.modelCooldownUntil.set(modelName, Date.now() + 5 * 60 * 1000);
    } else if (msg.includes('timed out') || msg.includes('timeout')) {
      // Cool down unresponsive/slow model for 3 minutes so next calls don't stall behind it
      this.modelCooldownUntil.set(modelName, Date.now() + 3 * 60 * 1000);
    } else if (msg.includes('503') || msg.includes('unavailable') || msg.includes('404')) {
      this.modelCooldownUntil.set(modelName, Date.now() + 60 * 1000);
    }
  }

  private getChatModel(modelName: string, temperature = 0.1): ChatGoogleGenerativeAI {
    return new ChatGoogleGenerativeAI({
      apiKey: this.apiKey,
      model: modelName,
      temperature,
    });
  }

  private async withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
    let timer: NodeJS.Timeout;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
    });
    try {
      return await Promise.race([promise, timeout]);
    } finally {
      clearTimeout(timer!);
    }
  }

  private async generateFastJson<S extends z.ZodTypeAny>(
    prompt: string,
    schema: S,
    timeoutMs = 8000,
    temperature = 0.15,
  ): Promise<z.infer<S> | null> {
    if (!this.genAiClient) return null;
    for (const modelName of this.llmModels) {
      if (this.isModelCooledDown(modelName)) continue;
      try {
        const useThinkingZero =
          (modelName.includes('gemini-3') || modelName.includes('gemini-2.5')) &&
          !modelName.includes('lite');
        const resp = await this.withTimeout(
          this.genAiClient.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              temperature,
              responseMimeType: 'application/json',
              ...(useThinkingZero ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
            },
          }),
          timeoutMs,
          `generateFastJson(${modelName})`,
        );
        const rawText = (resp.text || '').trim();
        if (!rawText) continue;
        const parsed = JSON.parse(rawText);
        return schema.parse(parsed);
      } catch (err) {
        this.markModelFailure(modelName, err);
        this.logger.warn(`Fast JSON generation (${modelName}) failed, trying next model: ${err}`);
      }
    }
    return null;
  }

  private async generateFastText(
    prompt: string,
    timeoutMs = 7500,
    temperature = 0.2,
  ): Promise<string | null> {
    if (!this.genAiClient) return null;
    for (const modelName of this.llmModels) {
      if (this.isModelCooledDown(modelName)) continue;
      try {
        const useThinkingZero =
          (modelName.includes('gemini-3') || modelName.includes('gemini-2.5')) &&
          !modelName.includes('lite');
        const resp = await this.withTimeout(
          this.genAiClient.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              temperature,
              ...(useThinkingZero ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
            },
          }),
          timeoutMs,
          `generateFastText(${modelName})`,
        );
        const text = (resp.text || '').trim();
        if (text.length > 20) return text;
      } catch (err) {
        this.markModelFailure(modelName, err);
        this.logger.warn(`Fast text generation (${modelName}) failed, trying next model: ${err}`);
      }
    }
    return null;
  }

  private resolveDestinationHint(
    text: string,
    knownDestinationNames: string[],
  ): string | null {
    const norm = (s: string) =>
      s
        .toLowerCase()
        .replace(/['’`]/g, '')
        .replace(/[^a-z0-9\s]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const lowerClean = norm(text);
    if (!lowerClean) return null;

    // Direct or punctuation-insensitive exact substring match (longest names first)
    const sortedNames = [...knownDestinationNames].sort((a, b) => b.length - a.length);
    for (const name of sortedNames) {
      const cleanName = norm(name);
      if (cleanName.length >= 3 && lowerClean.includes(cleanName)) {
        return name;
      }
    }

    // Historical spellings, short forms, and hub aliases
    const aliasPairs: Array<[string, string[]]> = [
      ["Cox's Bazar", ['cox bazar', 'coxs bazar', 'coxsbazar', 'inani', 'himchari']],
      ["Saint Martin's Island", ['saint martin', 'st martin', 'narikel jinjira', 'chera dwip']],
      ['Sajek Valley', ['sajek']],
      ['Kaptai Lake & Rangamati', ['rangamati', 'kaptai']],
      ['Historic Mosque City of Bagerhat', ['bagerhat', 'shat gombuj', 'sixty dome']],
      ['Somapura Mahavihara (Paharpur)', ['paharpur', 'somapura']],
      ['Birishiri (Susang Durgapur)', ['birishiri', 'susang durgapur']],
      ['Tanguar Haor', ['tanguar', 'tangua']],
      ['Chattogram', ['chittagong', 'patenga']],
      ['Cumilla', ['comilla', 'mainamati', 'shalban']],
      ['Barishal', ['barisal']],
      ['Jashore', ['jessore']],
      ['Bogura', ['bogra', 'mahasthangarh']],
      ['Sundarbans', ['sundarban']],
      ['Sreemangal', ['srimangal', 'lawachara']],
      ['Sonargaon', ['panam nagar', 'narayanganj']],
    ];

    for (const [canonical, patterns] of aliasPairs) {
      if (patterns.some((p) => lowerClean.includes(p))) {
        const matched = knownDestinationNames.find(
          (n) => norm(n) === norm(canonical) || norm(n).includes(norm(canonical)),
        );
        if (matched) return matched;
      }
    }

    return null;
  }

  /**
   * AI-1: Extract structured intent, destination hints, and compound user questions.
   */
  async extractTravelIntent(
    wishes: string,
    knownDestinationNames: string[],
  ): Promise<ParsedTravelIntent> {
    const lexicalHint = this.resolveDestinationHint(wishes, knownDestinationNames);

    if (this.apiKey) {
      const prompt = `You are a travel query analyzer for Bangladesh tourism (VROMON).
Extract structured parameters from the user's natural language request (which may be in English, Bengali, or Banglish).

Return ONLY valid JSON with these exact keys:
{
  "target_destination_hint": string | null,
  "inferred_budget": number | null,
  "inferred_travelers": number | null,
  "inferred_days": number | null,
  "detected_tags": string[],
  "detected_mood": string,
  "seasonal_hints": string[],
  "user_questions": {
    "asks_places": boolean,
    "asks_food": boolean,
    "asks_budget_sufficiency": boolean,
    "asks_hotel_rates": boolean
  }
}

Counting rule for travelers: "wife and two kids" or "husband and 2 children" means 4 total travelers (user + spouse + 2 kids).
Known Bangladesh destinations list (return the exact canonical string from this list whenever a place/city/district is named, or null if open-ended):
${knownDestinationNames.join(', ')}

Examples:
1) Input: "quiet hill place with tea gardens, good in winter, under 15,000 taka for two people"
   -> {"target_destination_hint": null, "inferred_budget": 15000, "inferred_travelers": 2, "inferred_days": null, "detected_tags": ["hills", "tea-gardens", "quiet", "winter-optimal"], "detected_mood": "tranquil", "seasonal_hints": ["winter"], "user_questions": { "asks_places": false, "asks_food": false, "asks_budget_sufficiency": true, "asks_hotel_rates": false }}

2) Input: "hey i want to go to khulna what are the places to see around, what kind of food i can explore there, i have 10k budget will it be suffecient and we are 2 people where can we stay what are the hotel price rates"
   -> {"target_destination_hint": "Khulna", "inferred_budget": 10000, "inferred_travelers": 2, "inferred_days": null, "detected_tags": ["food", "city", "heritage", "river"], "detected_mood": "cultural-food", "seasonal_hints": [], "user_questions": { "asks_places": true, "asks_food": true, "asks_budget_sufficiency": true, "asks_hotel_rates": true }}

User Query: "${wishes}"`;

      const fastIntent = await this.generateFastJson(prompt, ParsedTravelIntentSchema, 5500, 0.1);
      if (fastIntent) {
        const resolvedHint = fastIntent.target_destination_hint
          ? this.resolveDestinationHint(fastIntent.target_destination_hint, knownDestinationNames) ||
            fastIntent.target_destination_hint
          : lexicalHint;
        return {
          ...fastIntent,
          target_destination_hint: resolvedHint,
        };
      }
    }

    return this.fallbackIntentExtraction(wishes, knownDestinationNames);
  }

  private fallbackIntentExtraction(
    wishes: string,
    knownDestinationNames: string[],
  ): ParsedTravelIntent {
    const lower = wishes.toLowerCase();
    const targetHint = this.resolveDestinationHint(wishes, knownDestinationNames);

    // Match budget like 10k, 15000, 15,000
    let inferredBudget: number | null = null;
    const kMatch = lower.match(/(\d+(?:\.\d+)?)\s*k\b/);
    const numMatch = lower.match(/(\d[\d,]{3,6})\s*(?:taka|bdt|tk)?/);
    if (kMatch) inferredBudget = Math.round(parseFloat(kMatch[1]) * 1000);
    else if (numMatch) inferredBudget = parseInt(numMatch[1].replace(/,/g, ''), 10);

    // Helper for small English number words
    const wordToNum: Record<string, number> = {
      one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8,
    };
    const parseCount = (tok: string) =>
      /^\d+$/.test(tok) ? parseInt(tok, 10) : wordToNum[tok] || 0;

    // Match travelers accurately including family phrases
    let inferredTravelers: number | null = null;
    const familyMatch = lower.match(
      /(?:wife|husband|partner|spouse)\s+(?:and|&|with)\s+(\d+|one|two|three|four|five)\s+(?:kid|kids|child|children)/,
    );
    const groupMatch = lower.match(
      /(\d+|one|two|three|four|five|six|seven|eight)\s+(?:people|person|persons|traveler|travelers|travellers|friends|members)/,
    );
    const familySizeMatch = lower.match(/family\s+of\s+(\d+)/);
    if (familyMatch) {
      inferredTravelers = 2 + parseCount(familyMatch[1]);
    } else if (familySizeMatch) {
      inferredTravelers = parseInt(familySizeMatch[1], 10);
    } else if (groupMatch) {
      inferredTravelers = parseCount(groupMatch[1]);
    } else if (lower.includes('wife') || lower.includes('husband') || lower.includes('couple')) {
      inferredTravelers = 2;
    } else if (lower.includes('solo') || lower.includes('alone')) {
      inferredTravelers = 1;
    }

    // Match trip days if explicitly stated
    let inferredDays: number | null = null;
    const daysMatch = lower.match(/(\d+|one|two|three|four|five|six|seven)\s*[-\s]?(?:day|days)\b/);
    if (daysMatch) inferredDays = parseCount(daysMatch[1]);
    else if (lower.includes('weekend')) inferredDays = 2;
    else if (lower.includes('day trip')) inferredDays = 1;

    // Match tags
    const tagMap: Record<string, string[]> = {
      'tea-gardens': ['tea', 'চা'],
      hills: ['hill', 'mountain', 'cloud', 'পাহাড়', 'পাহাড়'],
      quiet: ['quiet', 'calm', 'peaceful', 'tranquil', 'শান্ত'],
      'sea-beach': ['beach', 'sea', 'ocean', 'island', 'cox', 'সমুদ্র'],
      food: ['food', 'eat', 'cuisine', 'biryani', 'chui', 'seafood', 'খাবার'],
      heritage: ['heritage', 'history', 'fort', 'palace', 'mosque', 'temple', 'ঐতিহ্য'],
      river: ['river', 'boat', 'haor', 'wetland', 'lake', 'নদী', 'হাওর'],
      forest: ['forest', 'wildlife', 'mangrove', 'sundarban', 'park', 'বন'],
      'winter-optimal': ['winter', 'december', 'january', 'শীত'],
    };

    const detectedTags: string[] = [];
    for (const [tag, keywords] of Object.entries(tagMap)) {
      if (keywords.some((kw) => lower.includes(kw))) {
        detectedTags.push(tag);
      }
    }

    return {
      target_destination_hint: targetHint,
      inferred_budget: inferredBudget,
      inferred_travelers: inferredTravelers,
      inferred_days: inferredDays,
      detected_tags: detectedTags.length > 0 ? detectedTags : ['nature', 'sightseeing'],
      detected_mood:
        lower.includes('kids') || lower.includes('family') || lower.includes('wife')
          ? 'family-friendly'
          : lower.includes('quiet') || lower.includes('calm')
            ? 'tranquil'
            : 'explorer',
      seasonal_hints: lower.includes('winter') ? ['winter'] : [],
      user_questions: {
        asks_places:
          lower.includes('place') ||
          lower.includes('see') ||
          lower.includes('visit') ||
          lower.includes('spot'),
        asks_food: lower.includes('food') || lower.includes('eat') || lower.includes('explore'),
        asks_budget_sufficiency:
          lower.includes('budget') ||
          lower.includes('suffecient') ||
          lower.includes('sufficient') ||
          lower.includes('planning'),
        asks_hotel_rates:
          lower.includes('hotel') || lower.includes('stay') || lower.includes('rate'),
      },
    };
  }

  /**
   * AI-2: Generate dense vector embedding for semantic matching.
   */
  async generateQueryEmbedding(text: string): Promise<number[]> {
    if (!this.genAiClient) return [];
    const candidates = [this.embeddingModel, 'gemini-embedding-001'];
    for (const model of candidates) {
      try {
        const resp = await this.withTimeout(
          this.genAiClient.models.embedContent({ model, contents: text }),
          3500,
          'embedContent',
        );
        const vals = resp.embeddings?.[0]?.values;
        if (vals && vals.length > 0) return vals.slice(0, 768);
      } catch {
        // try fallback
      }
    }
    return [];
  }

  /**
   * AI-3 & AI-5: Single-call batch grounded explanations for top results (fast & rate-limit safe).
   */
  async generateGroundedReasonsBatch(
    userWishes: string,
    intent: ParsedTravelIntent,
    items: Array<{
      destination_id: number;
      destinationName: string;
      district: string;
      division: string;
      description: string;
      hotelRatePerNight: number;
      transportMode: string;
      oneWayFare: number;
      usableHours: number;
      budget: number;
      travelers: number;
      days: number;
      costBreakdown: CostBreakdown;
      feasibilityStatus: FeasibilityStatus;
      weatherRating: number;
      weatherNote: string | null;
      effectiveCrowd: CrowdLevel;
      attractions: Array<{ name: string; description: string | null }>;
    }>,
  ): Promise<Map<number, string>> {
    const resultMap = new Map<number, string>();
    for (const p of items) {
      resultMap.set(p.destination_id, this.buildFallbackReason({ intent, ...p }));
    }

    if (!this.apiKey || items.length === 0) return resultMap;

    const contextBlocks = items
      .map(
        (p) => `### Destination ID ${p.destination_id}: ${p.destinationName} (${p.district}, ${p.division})
- Feasibility: ${p.feasibilityStatus} | Total Cost: ৳${p.costBreakdown.total_cost} vs User Budget: ৳${p.budget} (${p.days}d, ${p.travelers} travelers)
- Transport (${p.transportMode}): ৳${p.oneWayFare}/person one-way (Round-trip: ৳${p.costBreakdown.round_trip_transport})
- Hotel Rate: ৳${p.hotelRatePerNight}/room/night (Total stay: ৳${p.costBreakdown.hotel_stay}) | Food: ৳${p.costBreakdown.food_total}
- Usable Hours: ${p.usableHours}h | Weather: ${p.weatherRating}/5 (${p.weatherNote || 'Seasonal'}) | Crowd: ${p.effectiveCrowd}
- Summary: ${p.description}
- Attractions: ${p.attractions.map((a) => `${a.name}${a.description ? ` (${a.description})` : ''}`).join('; ')}`,
      )
      .join('\n\n');

    const prompt = `You are VROMON's grounded travel advisor speaking directly to the traveler ("you", "your"). Write one entry in "reasons" for EVERY Destination ID provided below (3-4 crisp factual sentences each).
STRICT RULES: Use ONLY numbers and attractions provided below. Never invent prices, travel times, or spots. Never use internal enum words like "Discard" or "discarded", and never write meta-phrases like "You should suggest". No emojis.
If the user asked for places to visit or planning, ALWAYS name 2-4 verified attractions from that destination's list and explain clearly how the ৳${items[0]?.budget} budget compares to its itemized cost (transport + rooms + food), or recommend trimming trip length or raising budget when total cost exceeds ৳${items[0]?.budget}.
Return ONLY valid JSON matching: { "reasons": [{ "destination_id": number, "reason": string }] }

USER QUERY: "${userWishes}"

${contextBlocks}`;

    const fastBatch = await this.generateFastJson(prompt, BatchReasonsSchema, 6500, 0.2);
    if (fastBatch) {
      for (const r of fastBatch.reasons || []) {
        if (r.reason && r.reason.trim().length > 15) {
          resultMap.set(r.destination_id, r.reason.trim());
        }
      }
      return resultMap;
    }

    return resultMap;
  }

  /**
   * AI-3 & AI-5: Grounded explanation using ONLY verified database facts and calculator output.
   */
  async generateGroundedReason(params: {
    userWishes: string;
    intent: ParsedTravelIntent;
    destinationName: string;
    district: string;
    division: string;
    description: string;
    hotelRatePerNight: number;
    transportMode: string;
    oneWayFare: number;
    usableHours: number;
    budget: number;
    travelers: number;
    days: number;
    costBreakdown: CostBreakdown;
    feasibilityStatus: FeasibilityStatus;
    weatherRating: number;
    weatherNote: string | null;
    effectiveCrowd: CrowdLevel;
    attractions: Array<{ name: string; description: string | null }>;
  }): Promise<string> {
    const fallback = this.buildFallbackReason(params);

    if (!this.apiKey) return fallback;

    const prompt = `You are VROMON's grounded travel advisor. Write a crisp, factual 2-4 sentence explanation for why ${params.destinationName} (${params.district}, ${params.division}) fits the user's query.

STRICT RULES (NO HALLUCINATIONS):
- Use ONLY the numbers and attractions listed below. Do NOT invent any prices, travel times, restaurants, or locations not present here.
- Directly answer any specific questions the user asked (places to see, food mentions from attractions/description, whether the budget is sufficient, hotel nightly rate).
- Never use internal enum words like "Discard" or "discarded" (instead state naturally that the estimated total exceeds the budget).
- Do NOT use emojis or markdown headings. Keep it conversational, helpful, and concise.

USER QUERY: "${params.userWishes}"

VERIFIED CALCULATED FACTS:
- Trip Parameters: ${params.days} days (${params.costBreakdown.nights} nights), ${params.travelers} traveler(s), User Budget: ৳${params.budget}
- Feasibility Status: ${params.feasibilityStatus}
- Total Estimated Cost (including 10% buffer): ৳${params.costBreakdown.total_cost}
- Cheapest Transport (${params.transportMode}): ৳${params.oneWayFare}/person one-way (Round-trip total: ৳${params.costBreakdown.round_trip_transport})
- Hotel Rate: ৳${params.hotelRatePerNight}/room/night (${params.costBreakdown.rooms_needed} room(s) = ৳${params.costBreakdown.hotel_stay})
- Food Budget: ৳${params.costBreakdown.food_total} total
- Usable Exploration Time: ${params.usableHours} hours
- Weather & Crowd: Rating ${params.weatherRating}/5 (${params.weatherNote || 'Seasonal estimate'}), Crowd: ${params.effectiveCrowd}
- Description: ${params.description}
- Stored Attractions: ${params.attractions.map((a) => `${a.name}${a.description ? ` (${a.description})` : ''}`).join('; ')}`;

    const fastReason = await this.generateFastText(prompt, 7500, 0.2);
    if (fastReason) return fastReason;
    return fallback;
  }

  public buildFallbackReason(params: {
    intent: ParsedTravelIntent;
    destinationName: string;
    hotelRatePerNight: number;
    transportMode: string;
    oneWayFare: number;
    usableHours: number;
    budget: number;
    travelers: number;
    days: number;
    costBreakdown: CostBreakdown;
    feasibilityStatus: FeasibilityStatus;
    weatherRating: number;
    effectiveCrowd: CrowdLevel;
    attractions: Array<{ name: string; description: string | null }>;
  }): string {
    const {
      intent,
      destinationName,
      hotelRatePerNight,
      transportMode,
      usableHours,
      budget,
      travelers,
      days,
      costBreakdown,
      feasibilityStatus,
      attractions,
    } = params;

    const parts: string[] = [];

    if (feasibilityStatus === 'Fits') {
      parts.push(
        `Your ৳${budget.toLocaleString()} budget is sufficient for ${travelers} traveler(s) over ${days} day(s) in ${destinationName}, with an estimated total of ৳${costBreakdown.total_cost.toLocaleString()} using ${transportMode} transit.`,
      );
    } else if (feasibilityStatus === 'Tight') {
      parts.push(
        `A ${days}-day trip to ${destinationName} totals ৳${costBreakdown.total_cost.toLocaleString()}, which sits slightly tight against your ৳${budget.toLocaleString()} budget.`,
      );
    } else {
      parts.push(
        `Estimated cost is ৳${costBreakdown.total_cost.toLocaleString()} for ${days} day(s), exceeding your ৳${budget.toLocaleString()} budget envelope.`,
      );
    }

    if (intent.user_questions.asks_hotel_rates) {
      parts.push(
        `Standard double rooms average around ৳${hotelRatePerNight.toLocaleString()} per night (৳${costBreakdown.hotel_stay.toLocaleString()} for ${costBreakdown.nights} night(s)).`,
      );
    }

    if ((intent.user_questions.asks_places || intent.user_questions.asks_food) && attractions.length > 0) {
      const topSpots = attractions
        .slice(0, 3)
        .map((a) => (a.description ? `${a.name} (${a.description})` : a.name))
        .join(', ');
      parts.push(`Top verified experiences include ${topSpots} across ${usableHours} usable hours.`);
    } else {
      parts.push(
        `You get ${usableHours} usable hours on-site with a ${params.weatherRating}/5 weather score and ${params.effectiveCrowd} expected crowd.`,
      );
    }

    return parts.join(' ');
  }

  /**
   * AI-4: Generate grounded, step-by-step day-by-day itinerary with transit, check-in, meals, sightseeing, and return.
   */
  async generateItinerary(params: {
    destinationName: string;
    district?: string;
    division?: string;
    description?: string;
    days: number;
    usableHours: number;
    startingCity?: string;
    travelers?: number;
    budget?: number;
    transportMode?: string;
    oneWayFare?: number;
    transitHours?: number;
    hotelRatePerNight?: number;
    foodPerPersonDay?: number;
    roomsNeeded?: number;
    nights?: number;
    weatherRating?: number;
    weatherNote?: string | null;
    crowdLevel?: string;
    attractions: Array<{ name: string; description: string | null; est_hours: number }>;
  }) {
    const startingCity = params.startingCity || 'Dhaka';
    const travelers = params.travelers || 2;
    const transportMode = params.transportMode || 'Bus';
    const oneWayFare = params.oneWayFare ?? 650;
    const transitHours = params.transitHours ?? 5;
    const hotelRatePerNight = params.hotelRatePerNight ?? 2500;
    const foodPerPersonDay = params.foodPerPersonDay ?? 600;
    const roomsNeeded = params.roomsNeeded ?? Math.ceil(travelers / 2);
    const nights = params.nights ?? Math.max(0, params.days - 1);

    const enrichedParams = {
      ...params,
      startingCity,
      travelers,
      transportMode,
      oneWayFare,
      transitHours,
      hotelRatePerNight,
      foodPerPersonDay,
      roomsNeeded,
      nights,
    };

    const fallback = this.buildFallbackItinerary(enrichedParams);
    if (!this.apiKey) return fallback;

    const prompt = `Create a crystal-clear, actionable ${params.days}-day step-by-step travel playbook for ${params.destinationName}${params.district ? ` (${params.district} District)` : ''}, departing from ${startingCity} for ${travelers} traveler(s).

REAL VERIFIED LOGISTICS (USE EXACTLY THESE FACTS):
- Primary Route: ${startingCity} -> ${params.destinationName} via ${transportMode} (~${transitHours}h one-way, ৳${oneWayFare}/person one-way)
- Usable Daylight Exploring Time: ${params.usableHours} hours total across ${params.days} day(s)
- Accommodation: ${nights} night(s), ${roomsNeeded} twin-share room(s) @ avg ৳${hotelRatePerNight}/room/night
- Daily Food Budget: avg ৳${foodPerPersonDay}/person/day
- Group Budget Cap: ৳${(params.budget || 15000).toLocaleString()}
- Seasonal Climate: ${params.weatherRating ?? 4}/5 weather (${params.weatherNote || 'Good seasonal conditions'}), ${params.crowdLevel || 'Medium'} crowd
- Overview: ${params.description || ''}

VERIFIED ATTRACTIONS TO INCLUDE:
${params.attractions.map((a) => `- ${a.name} (${a.est_hours}h): ${a.description || ''}`).join('\n')}

REQUIREMENTS SO A FIRST-TIME TRAVELER IS NEVER CONFUSED:
1. Return EVERY day from day_number 1 to ${params.days}. Each day MUST have 3 to 4 concrete sequential slots covering Morning, Afternoon, and Evening so no day feels empty or disconnected.
2. Every slot MUST explain:
   - "time_window": clear clock times (e.g., "07:00 AM – 12:30 PM")
   - "category": one of "Transit", "Stay", "Sightseeing", "Dining", "Departure"
   - "activity_name": specific clear heading
   - "description": 2 practical sentences explaining what happens and how the step flows from the previous slot
   - "practical_tip": 1 actionable tip (e.g., transport option like auto-rickshaw/CNG, check-in strategy, local food to try from overview, or ticket/packing tip). Never invent fake hotel/restaurant brand names or fake ticket prices.
3. Flow rule:
   - Day 1 Morning starts with departing ${startingCity} via ${transportMode} (${transitHours}h) -> arrival & ${nights > 0 ? 'check-in + lunch' : 'morning orientation'}.
   - Cover all listed verified attractions across the stay without leaving multi-hour unexplained gaps.
   - Last day ends clearly with check-out / final stop / return ${transportMode} back to ${startingCity}. No emojis.

Return ONLY valid JSON:
{
  "days": [
    {
      "day_number": number,
      "title": string,
      "slots": [
        {
          "time_of_day": "Morning" | "Afternoon" | "Evening",
          "time_window": string,
          "category": "Transit" | "Stay" | "Sightseeing" | "Dining" | "Departure",
          "activity_name": string,
          "description": string,
          "practical_tip": string,
          "hours": number
        }
      ]
    }
  ]
}`;

    const fastPlan = await this.generateFastJson(prompt, ItineraryOutputSchema, 10000, 0.2);
    if (fastPlan && Array.isArray(fastPlan.days) && fastPlan.days.length > 0) {
      return {
        days: fastPlan.days.map((day) => ({
          day_number: day.day_number,
          title: day.title,
          slots: (day.slots || []).map((slot) => ({
            ...slot,
            time_window:
              slot.time_window ||
              (slot.time_of_day === 'Morning'
                ? '08:30 AM – 12:00 PM'
                : slot.time_of_day === 'Afternoon'
                  ? '01:30 PM – 05:00 PM'
                  : '06:00 PM – 09:00 PM'),
            category: slot.category || 'Sightseeing',
            practical_tip:
              slot.practical_tip ||
              `Allow ~${slot.hours}h including local auto/rickshaw transfer inside ${params.destinationName}.`,
          })),
        })),
      };
    }
    return fallback;
  }

  private buildFallbackItinerary(params: {
    destinationName: string;
    days: number;
    startingCity: string;
    travelers: number;
    transportMode: string;
    oneWayFare: number;
    transitHours: number;
    hotelRatePerNight: number;
    foodPerPersonDay: number;
    roomsNeeded: number;
    nights: number;
    attractions: Array<{ name: string; description: string | null; est_hours: number }>;
  }) {
    const {
      destinationName,
      days,
      startingCity,
      travelers,
      transportMode,
      oneWayFare,
      transitHours,
      hotelRatePerNight,
      foodPerPersonDay,
      roomsNeeded,
      nights,
      attractions,
    } = params;

    type Slot = {
      time_of_day: 'Morning' | 'Afternoon' | 'Evening';
      time_window: string;
      category: 'Transit' | 'Stay' | 'Sightseeing' | 'Dining' | 'Departure';
      activity_name: string;
      description: string;
      practical_tip: string;
      hours: number;
    };

    const pool = [...attractions];
    const takeAttr = () => pool.shift() || null;

    const formatHourClock = (hourFloat: number) => {
      const clamped = ((hourFloat % 24) + 24) % 24;
      const hrs24 = Math.floor(clamped);
      const mins = Math.round((clamped - hrs24) * 60);
      const period = hrs24 >= 12 ? 'PM' : 'AM';
      const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
      return `${String(hrs12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
    };

    const resultDays: Array<{ day_number: number; title: string; slots: Slot[] }> = [];

    if (days === 1) {
      const departStart = 6.5;
      const arriveHour = Math.min(13, departStart + transitHours);
      const a1 = takeAttr();
      const a2 = takeAttr();
      const slots: Slot[] = [
        {
          time_of_day: 'Morning',
          time_window: `${formatHourClock(departStart)} – ${formatHourClock(arriveHour)}`,
          category: 'Transit',
          activity_name: `${transportMode} Departure from ${startingCity} to ${destinationName}`,
          description: `Catch an early ${transportMode.toLowerCase()} from ${startingCity} so you arrive around ${formatHourClock(arriveHour)} with full daylight remaining. Grab a light breakfast before or during transit.`,
          practical_tip: `Estimated one-way ${transportMode.toLowerCase()} fare is ৳${oneWayFare.toLocaleString()}/person (৳${(oneWayFare * travelers).toLocaleString()} total for ${travelers}). Book seats a day ahead.`,
          hours: transitHours,
        },
        a1
          ? {
              time_of_day: 'Afternoon',
              time_window: `${formatHourClock(arriveHour + 0.5)} – ${formatHourClock(arriveHour + 0.5 + (a1.est_hours || 2))}`,
              category: 'Sightseeing',
              activity_name: `${a1.name} & Local Lunch`,
              description: `${a1.description || `Explore ${a1.name} in ${destinationName}.`} Pause at a clean local spot nearby for a traditional lunch within your daily meal allowance.`,
              practical_tip: `Daily food allowance is ~৳${foodPerPersonDay}/person/day. Keep water and cash ready for easy auto-rickshaw hops.`,
              hours: a1.est_hours || 2,
            }
          : {
              time_of_day: 'Afternoon',
              time_window: `${formatHourClock(arriveHour + 0.5)} – 04:00 PM`,
              category: 'Sightseeing',
              activity_name: `${destinationName} Landmark Trail & Local Lunch`,
              description: `Visit the main heritage landmarks of ${destinationName} followed by a relaxed regional lunch.`,
              practical_tip: `Hire a local auto-rickshaw or Easy Bike on an hourly round-trip basis to cover stops efficiently.`,
              hours: 3,
            },
        {
          time_of_day: 'Evening',
          time_window: a2 ? '04:30 PM – 09:30 PM' : '05:00 PM – 09:30 PM',
          category: 'Departure',
          activity_name: a2
            ? `${a2.name}, Dinner & Return ${transportMode} to ${startingCity}`
            : `Local Stroll, Dinner & Return ${transportMode} to ${startingCity}`,
          description: a2
            ? `${a2.description || `Spend the golden hour visiting ${a2.name}.`} Have an early dinner, then head to the ${transportMode.toLowerCase()} terminal for your return trip to ${startingCity}.`
            : `Take an unhurried evening walk, enjoy local dinner specialties, and board your return ${transportMode.toLowerCase()} back to ${startingCity}.`,
          practical_tip: `Confirm return boarding time and terminal gate at least 30 minutes early (~${transitHours}h return transit).`,
          hours: transitHours,
        },
      ];

      resultDays.push({
        day_number: 1,
        title: `Same-Day ${destinationName} Highlights & Return`,
        slots,
      });
      return { days: resultDays };
    }

    for (let d = 1; d <= days; d++) {
      const slots: Slot[] = [];

      if (d === 1) {
        const arriveHour = Math.min(14.5, 7 + transitHours);
        const afternoonAttr = takeAttr();
        const eveningAttr = takeAttr();

        slots.push({
          time_of_day: 'Morning',
          time_window: `07:00 AM – ${formatHourClock(arriveHour)}`,
          category: 'Transit',
          activity_name: `${transportMode} Journey from ${startingCity} to ${destinationName}`,
          description: `Board the morning ${transportMode.toLowerCase()} from ${startingCity} (~${transitHours}h journey) arriving in ${destinationName} around ${formatHourClock(arriveHour)}. Proceed to your hotel near the town center or main transit hub.`,
          practical_tip: `One-way fare is ~৳${oneWayFare.toLocaleString()}/person. Pre-book ${roomsNeeded} twin-share room(s) (~৳${hotelRatePerNight.toLocaleString()}/room/night) for early check-in.`,
          hours: transitHours,
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: `${formatHourClock(arriveHour + 0.5)} – ${formatHourClock(Math.min(17.5, arriveHour + 3.5))}`,
          category: afternoonAttr ? 'Sightseeing' : 'Stay',
          activity_name: afternoonAttr
            ? `Hotel Check-In, Lunch & ${afternoonAttr.name}`
            : `Hotel Check-In, Lunch & Town Orientation`,
          description: afternoonAttr
            ? `Drop bags, freshen up, and enjoy lunch before heading out to ${afternoonAttr.name}. ${afternoonAttr.description || ''}`.trim()
            : `Settle into your room, enjoy lunch featuring regional flavors, and explore the immediate town area without rushing.`,
          practical_tip: `Use a local CNG/Easy Bike from your hotel to reach your afternoon stop comfortably; budget ~৳${Math.round(foodPerPersonDay * 0.5)}/person for lunch.`,
          hours: afternoonAttr?.est_hours || 2.5,
        });

        slots.push({
          time_of_day: 'Evening',
          time_window: '05:30 PM – 08:30 PM',
          category: eveningAttr ? 'Sightseeing' : 'Dining',
          activity_name: eveningAttr
            ? `${eveningAttr.name} & Regional Dinner`
            : `Evening Market Walk & Regional Dinner`,
          description: eveningAttr
            ? `${eveningAttr.description || `Experience the evening atmosphere at ${eveningAttr.name}.`} Wrap up with dinner at a clean local eatery before resting for tomorrow.`
            : `Stroll through local streets, try signature regional dishes around ৳${foodPerPersonDay}/person/day, and return to your hotel for an early rest.`,
          practical_tip: `Carry light cash for local eateries, snacks, and return rickshaw fares.`,
          hours: eveningAttr?.est_hours || 2,
        });

        resultDays.push({
          day_number: 1,
          title: `Arrival from ${startingCity}, Check-In & First Highlights`,
          slots,
        });
      } else if (d === days) {
        const morningAttr = takeAttr();
        const extraAttr = takeAttr();
        const returnStart = Math.max(15, 21 - transitHours);

        slots.push({
          time_of_day: 'Morning',
          time_window: '08:00 AM – 11:30 AM',
          category: 'Sightseeing',
          activity_name: morningAttr
            ? `Breakfast & Visit ${morningAttr.name}`
            : `Breakfast & Morning Heritage / Scenic Walk`,
          description: morningAttr
            ? `Start with breakfast at your stay, then explore ${morningAttr.name} during the coolest, quietest morning hours. ${morningAttr.description || ''}`.trim()
            : `Enjoy breakfast, revisit your favorite neighborhood spot or local craft market, and capture morning photos before packing up.`,
          practical_tip: `Morning hours have softer sunlight and lower crowds; keep luggage packed at hotel reception if visiting far spots before checkout.`,
          hours: morningAttr?.est_hours || 2.5,
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: '12:00 PM – 03:30 PM',
          category: extraAttr ? 'Sightseeing' : 'Dining',
          activity_name: extraAttr
            ? `Hotel Check-Out, Lunch & ${extraAttr.name}`
            : `Hotel Check-Out, Farewell Lunch & Last-Minute Souvenirs`,
          description: extraAttr
            ? `Check out by noon (confirming ${nights} night${nights === 1 ? '' : 's'} settled), enjoy lunch, and make a relaxed final visit to ${extraAttr.name}.`
            : `Check out by 12:00 PM, enjoy a hearty farewell meal with local specialties, and pick up regional sweets or crafts near the main bazaar.`,
          practical_tip: `Keep your hotel receipt/luggage tag handy and leave enough buffer before evening terminal transfer.`,
          hours: extraAttr?.est_hours || 2.5,
        });

        slots.push({
          time_of_day: 'Evening',
          time_window: `${formatHourClock(returnStart)} – ${formatHourClock(returnStart + transitHours)}`,
          category: 'Departure',
          activity_name: `Return ${transportMode} Back to ${startingCity}`,
          description: `Arrive at the ${transportMode.toLowerCase()} terminal 30 minutes before departure and ride comfortably back to ${startingCity} (~${transitHours}h).`,
          practical_tip: `Return fare is included in your ৳${(oneWayFare * 2 * travelers).toLocaleString()} round-trip transit estimate.`,
          hours: transitHours,
        });

        resultDays.push({
          day_number: d,
          title: `Morning Exploration, Check-Out & Return to ${startingCity}`,
          slots,
        });
      } else {
        const mAttr = takeAttr();
        const aAttr = takeAttr();
        const eAttr = takeAttr();

        slots.push({
          time_of_day: 'Morning',
          time_window: '08:30 AM – 12:00 PM',
          category: 'Sightseeing',
          activity_name: mAttr ? mAttr.name : `${destinationName} Morning Discovery`,
          description: mAttr
            ? `${mAttr.description || `Spend the fresh morning hours touring ${mAttr.name}.`} Start right after breakfast to beat midday heat and weekend crowds.`
            : `Head out after breakfast for an unhurried morning exploring scenic and cultural highlights around ${destinationName}.`,
          practical_tip: `Negotiate a half-day local CNG/auto package if visiting stops slightly outside town.`,
          hours: mAttr?.est_hours || 3,
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: '01:00 PM – 04:30 PM',
          category: aAttr ? 'Sightseeing' : 'Dining',
          activity_name: aAttr ? `Local Lunch & ${aAttr.name}` : `Regional Lunch & Relaxed Cultural Walk`,
          description: aAttr
            ? `Enjoy a local midday lunch, then continue to ${aAttr.name}. ${aAttr.description || ''}`.trim()
            : `Sample popular dishes from ${destinationName}'s cuisine and take a calm afternoon break out of the midday sun.`,
          practical_tip: `Stay hydrated and budget ~৳${foodPerPersonDay}/person for today's meals and tea stops.`,
          hours: aAttr?.est_hours || 2.5,
        });

        slots.push({
          time_of_day: 'Evening',
          time_window: '05:00 PM – 08:30 PM',
          category: eAttr ? 'Sightseeing' : 'Dining',
          activity_name: eAttr ? `${eAttr.name} & Dinner` : `Sunset Spot, Local Market & Dinner`,
          description: eAttr
            ? `${eAttr.description || `Catch sunset views at ${eAttr.name}.`} Follow up with dinner before heading back to your hotel.`
            : `Unwind by the riverfront or town square at sunset, explore evening food stalls, and return to your accommodation.`,
          practical_tip: `Evenings are ideal for family-friendly dining and picking up local snacks.`,
          hours: eAttr?.est_hours || 2.5,
        });

        resultDays.push({
          day_number: d,
          title: `Full-Day ${destinationName} Culture & Sightseeing`,
          slots,
        });
      }
    }

    return { days: resultDays };
  }
}
