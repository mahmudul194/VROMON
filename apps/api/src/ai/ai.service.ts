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

const CompareVerdictSchema = z.object({
  winner_id: z.coerce.number().int(),
  headline: z.string(),
  overall_verdict: z.string(),
  key_tradeoffs: z.array(z.string()).min(1),
  aspect_winners: z.object({
    budget: z.object({ winner_name: z.string(), summary: z.string() }),
    time: z.object({ winner_name: z.string(), summary: z.string() }),
    comfort: z.object({ winner_name: z.string(), summary: z.string() }),
    experience: z.object({ winner_name: z.string(), summary: z.string() }),
  }),
});

const ItineraryOutputSchema = z.object({
  route_summary: z.string().optional(),
  days: z.array(
    z.object({
      day_number: z.coerce.number().int(),
      title: z.string(),
      slots: z.array(
        z.object({
          time_of_day: z.string(),
          time_window: z.string().optional(),
          category: z.string().optional(),
          activity_name: z.string(),
          description: z.string(),
          practical_tip: z.string().optional(),
          hours: z.coerce.number().optional().default(2),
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
        'gemini-2.5-flash-lite',
        'gemini-2.5-flash',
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
  "inferred_rooms": number | null,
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

Counting rule for travelers: "wife and two kids" or "ami amar wife and duita baccha" means 4 total travelers (user + spouse + 2 kids).
Counting rule for rooms: if the user explicitly says how many rooms they need (e.g., "we all stay in 1 room", "ekta room ei thakte parbo", "just 1 double-bed room", "2 rooms"), set "inferred_rooms" to that integer; otherwise null. Do NOT confuse "duita bed" (2 beds inside 1 room) with 2 rooms!
Known Bangladesh destinations list (return the exact canonical string from this list whenever a place/city/district is named, or null if open-ended):
${knownDestinationNames.join(', ')}

Examples:
1) Input: "quiet hill place with tea gardens, good in winter, under 15,000 taka for two people"
   -> {"target_destination_hint": null, "inferred_budget": 15000, "inferred_travelers": 2, "inferred_days": null, "inferred_rooms": null, "detected_tags": ["hills", "tea-gardens", "quiet", "winter-optimal"], "detected_mood": "tranquil", "seasonal_hints": ["winter"], "user_questions": { "asks_places": false, "asks_food": false, "asks_budget_sufficiency": true, "asks_hotel_rates": false }}

2) Input: "hey i want to go to khulna what are the places to see around, what kind of food i can explore there, i have 10k budget will it be suffecient and we are 2 people where can we stay what are the hotel price rates"
   -> {"target_destination_hint": "Khulna", "inferred_budget": 10000, "inferred_travelers": 2, "inferred_days": null, "inferred_rooms": null, "detected_tags": ["food", "city", "heritage", "river"], "detected_mood": "cultural-food", "seasonal_hints": [], "user_questions": { "asks_places": true, "asks_food": true, "asks_budget_sufficiency": true, "asks_hotel_rates": true }}

3) Input: "ami amar wife and duita baccha niye sajek jabo shobai ekta room ei thakte parbo"
   -> {"target_destination_hint": "Sajek Valley", "inferred_budget": null, "inferred_travelers": 4, "inferred_days": null, "inferred_rooms": 1, "detected_tags": ["hills", "nature", "family"], "detected_mood": "family-friendly", "seasonal_hints": [], "user_questions": { "asks_places": false, "asks_food": false, "asks_budget_sufficiency": true, "asks_hotel_rates": true }}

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

    // Helper for small English & Banglish number words
    const wordToNum: Record<string, number> = {
      one: 1,
      two: 2,
      three: 3,
      four: 4,
      five: 5,
      six: 6,
      seven: 7,
      eight: 8,
      ek: 1,
      ekta: 1,
      ekti: 1,
      dui: 2,
      duita: 2,
      duta: 2,
      tin: 3,
      tinta: 3,
      char: 4,
      charta: 4,
      pach: 5,
      pachta: 5,
    };
    const parseCount = (tok: string) =>
      /^\d+$/.test(tok) ? parseInt(tok, 10) : wordToNum[tok] || 0;

    // Match travelers accurately including English & Banglish family phrases
    let inferredTravelers: number | null = null;
    const familyMatch = lower.match(
      /(?:wife|husband|partner|spouse)\s+(?:and|ar|&|with|niye)\s+(?:amar\s+)?(\d+|one|two|three|four|five|ekta|duita|duta|tinta|charta|pachta|ek|dui|tin|char|pach)\s*(?:ta\s+)?(?:kid|kids|child|children|baccha|bacha|chelemeye|sontan)/,
    );
    const groupMatch = lower.match(
      /(\d+|one|two|three|four|five|six|seven|eight|duita|duta|tinta|charta|pachta|dui|tin|char|pach)\s*(?:ta\s+)?(?:people|person|persons|traveler|travelers|travellers|friends|members|jon)\b/,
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
    } else if (lower.includes('solo') || lower.includes('alone') || lower.includes('ekai')) {
      inferredTravelers = 1;
    }

    // Match trip days if explicitly stated (English or Banglish)
    let inferredDays: number | null = null;
    const daysMatch = lower.match(
      /(\d+|one|two|three|four|five|six|seven|ek|dui|tin|char|pach|ekta|duita|tinta)\s*[-\s]?(?:day|days|din|diner|night|nights|raat|rat|rater)\b/,
    );
    if (daysMatch) {
      const count = parseCount(daysMatch[1]);
      inferredDays = /night|raat|rat|rater/.test(daysMatch[0]) ? count + 1 : count;
    } else if (lower.includes('weekend')) inferredDays = 2;
    else if (lower.includes('day trip')) inferredDays = 1;

    // Match explicit room count (e.g. "1 room", "ekta room ei thakbo", "2 rooms") without confusing beds for rooms
    let inferredRooms: number | null = null;
    const roomMatch = lower.match(
      /(\d+|one|two|three|four|five|ekta|ekti|ek|duita|duta|dui|tinta|tin|charta|char|single)\s*(?:ta\s+)?rooms?\b/,
    );
    if (roomMatch) {
      inferredRooms =
        roomMatch[1] === 'single' ? 1 : parseCount(roomMatch[1]) || 1;
    } else if (/shobai\s+ekta\s+room|all\s+(?:stay\s+)?in\s+1\s+room|same\s+room/.test(lower)) {
      inferredRooms = 1;
    }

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
      inferred_rooms: inferredRooms,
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
      budgetMode?: 'estimate' | 'constrained';
      stayAreas?: Array<{ area_name: string; budget_tier: string; avg_room_rate_bdt: number }>;
      foodSpots?: Array<{ spot_name: string; famous_dishes: string; avg_cost_bdt: number }>;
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
- Planning Mode: ${p.budgetMode === 'estimate' ? 'OPEN-BUDGET COST ESTIMATE (Traveler did NOT specify a budget limit; recommend a realistic budget blueprint & where to stay/eat)' : 'FIXED BUDGET CHECK'}
- Feasibility: ${p.feasibilityStatus} | Total Estimated Cost: ৳${p.costBreakdown.total_cost} vs Target Budget: ৳${p.budget} (${p.days}d, ${p.travelers} travelers)
- Transport (${p.transportMode}): ৳${p.oneWayFare}/person one-way (Round-trip: ৳${p.costBreakdown.round_trip_transport})
- Hotel Rate: ৳${p.hotelRatePerNight}/room/night (Total stay: ৳${p.costBreakdown.hotel_stay}) | Food: ৳${p.costBreakdown.food_total}
- Stay Areas: ${(p.stayAreas || []).map((s) => `${s.area_name} (${s.budget_tier} ~৳${s.avg_room_rate_bdt}/n)`).join(', ') || 'Central town'}
- Food Hubs: ${(p.foodSpots || []).map((f) => `${f.spot_name}: ${f.famous_dishes}`).join(' | ') || 'Local specialties'}
- Usable Hours: ${p.usableHours}h | Weather: ${p.weatherRating}/5 (${p.weatherNote || 'Seasonal'}) | Crowd: ${p.effectiveCrowd}
- Summary: ${p.description}
- Attractions: ${p.attractions.map((a) => `${a.name}${a.description ? ` (${a.description})` : ''}`).join('; ')}`,
      )
      .join('\n\n');

    const prompt = `You are VROMON's grounded travel advisor speaking directly to the traveler ("you", "your"). Write one entry in "reasons" for EVERY Destination ID provided below (3-4 crisp factual sentences each).
STRICT RULES: Use ONLY numbers and attractions provided below. Never invent prices, travel times, or spots. Never use internal enum words like "Discard" or "discarded", and never write meta-phrases like "You should suggest". If the calculated trip parameters (budget ৳${items[0]?.budget}, ${items[0]?.days} days, ${items[0]?.travelers} travelers) differ from numbers typed in the original query, ALWAYS follow the verified parameters below. No emojis.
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
    budgetMode?: 'estimate' | 'constrained';
    stayAreas?: Array<{ area_name: string; budget_tier: string; avg_room_rate_bdt: number }>;
    foodSpots?: Array<{ spot_name: string; famous_dishes: string; avg_cost_bdt: number }>;
    attractions: Array<{ name: string; description: string | null }>;
  }): Promise<string> {
    const fallback = this.buildFallbackReason(params);

    if (!this.apiKey) return fallback;

    const isEstimate = params.budgetMode === 'estimate';
    const prompt = `You are VROMON's grounded travel advisor. Write a crisp, factual 3-4 sentence ${isEstimate ? 'estimated budget & itinerary guide' : 'explanation'} for ${params.destinationName} (${params.district}, ${params.division}).

STRICT RULES (NO HALLUCINATIONS):
- Use ONLY the numbers, stay areas, food hubs, and attractions listed below. Do NOT invent any prices, travel times, restaurants, or locations not present here.
- ${isEstimate ? `This traveler did NOT specify a budget limit and asked what it will cost & where to go/stay. Present the Total Estimated Cost (৳${params.costBreakdown.total_cost}) as a recommended budget plan (~৳${Math.ceil(params.costBreakdown.total_cost / 500) * 500} including 10% safety buffer), explicitly recommend the Stay Areas and famous Food Hubs/Attractions below.` : `If VERIFIED CALCULATED FACTS below (${params.days} days, ${params.travelers} travelers, ৳${params.budget}) differ from earlier numbers in the original prompt text, ALWAYS use the VERIFIED CALCULATED FACTS below.`}
- Directly answer any specific questions the user asked (places to see, food mentions, hotel stays, budget blueprint).
- Never use internal enum words like "Discard" or "discarded". Do NOT use emojis.

USER QUERY: "${params.userWishes}"

VERIFIED CALCULATED FACTS:
- Trip Parameters: ${params.days} days (${params.costBreakdown.nights} nights), ${params.travelers} traveler(s)${isEstimate ? '' : `, User Budget Ceiling: ৳${params.budget}`}
- Total Estimated Cost (including 10% buffer): ৳${params.costBreakdown.total_cost}
- Cheapest Transport (${params.transportMode}): ৳${params.oneWayFare}/person one-way (Round-trip total: ৳${params.costBreakdown.round_trip_transport})
- Recommended Stay Areas: ${(params.stayAreas || []).map((s) => `${s.area_name} (${s.budget_tier} ~৳${s.avg_room_rate_bdt}/night)`).join(', ') || `Avg ৳${params.hotelRatePerNight}/night`}
- Verified Food Hubs: ${(params.foodSpots || []).map((f) => `${f.spot_name} (${f.famous_dishes})`).join('; ') || `Daily food budget ৳${params.costBreakdown.food_total}`}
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
    budgetMode?: 'estimate' | 'constrained';
    stayAreas?: Array<{ area_name: string; budget_tier: string; avg_room_rate_bdt: number }>;
    foodSpots?: Array<{ spot_name: string; famous_dishes: string; avg_cost_bdt: number }>;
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
      budgetMode,
      stayAreas = [],
      foodSpots = [],
      attractions,
    } = params;

    const parts: string[] = [];

    if (budgetMode === 'estimate') {
      const recommendedBudget = Math.ceil(costBreakdown.total_cost / 500) * 500;
      parts.push(
        `Recommended Budget Plan for ${travelers} traveler(s) over ${days} day(s) in ${destinationName}: prepare around ৳${recommendedBudget.toLocaleString()} (exact estimated cost ৳${costBreakdown.total_cost.toLocaleString()} including ${transportMode} round-trip transit, ${costBreakdown.rooms_needed} room(s) for ${costBreakdown.nights} night(s), meals, and a 10% safety buffer).`,
      );
      if (stayAreas.length > 0) {
        parts.push(
          `Best places to stay include ${stayAreas.map((s) => `${s.area_name} (${s.budget_tier}, ~৳${s.avg_room_rate_bdt.toLocaleString()}/night)`).join(' or ')}.`,
        );
      }
      if (foodSpots.length > 0) {
        parts.push(
          `For dining, check out ${foodSpots[0].spot_name} (${foodSpots[0].famous_dishes}).`,
        );
      }
      if (attractions.length > 0) {
        const topSpots = attractions
          .slice(0, 4)
          .map((a) => a.name)
          .join(', ');
        parts.push(`Top verified spots to visit include ${topSpots} within ${usableHours} usable daylight hours.`);
      }
      return parts.join(' ');
    }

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
    mainTerminalName?: string | null;
    localTransportNote?: string | null;
    foodSpots?: Array<{
      spot_name: string;
      famous_dishes: string;
      meal_type: string;
      avg_cost_bdt: number;
      short_note: string | null;
    }>;
    stayAreas?: Array<{
      area_name: string;
      budget_tier: string;
      avg_room_rate_bdt: number;
      why_stay_here: string | null;
    }>;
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

    const foodBlock =
      params.foodSpots && params.foodSpots.length > 0
        ? params.foodSpots
            .map(
              (f) =>
                `- ${f.spot_name} (${f.meal_type}, ~৳${f.avg_cost_bdt}/person): ${f.famous_dishes}${f.short_note ? ` — ${f.short_note}` : ''}`,
            )
            .join('\n')
        : `- Standard local dining (~৳${foodPerPersonDay}/person/day)`;

    const stayBlock =
      params.stayAreas && params.stayAreas.length > 0
        ? params.stayAreas
            .map(
              (s) =>
                `- ${s.area_name} [${s.budget_tier}, ~৳${s.avg_room_rate_bdt}/night]${s.why_stay_here ? ` — ${s.why_stay_here}` : ''}`,
            )
            .join('\n')
        : `- Central town hotels (~৳${hotelRatePerNight}/room/night)`;

    const prompt = `Create a crystal-clear, actionable ${params.days}-day step-by-step travel playbook for ${params.destinationName}${params.district ? ` (${params.district} District)` : ''}, departing from ${startingCity} for ${travelers} traveler(s).

VERIFIED ROUTE, TERMINALS & LOCAL LOGISTICS:
- Primary Route: ${startingCity} -> ${params.destinationName} via ${transportMode} (~${transitHours}h one-way, ৳${oneWayFare}/person one-way)
- Arrival / Departure Terminal: ${params.mainTerminalName || `${params.destinationName} Main Bus/Rail Terminal`}
- Local Commute Inside ${params.destinationName}: ${params.localTransportNote || 'Local Easy-Bike / CNG auto'}
- Usable Daylight Exploring Time: ${params.usableHours} hours total across ${params.days} day(s)
- Accommodation Needed: ${nights} night(s), ${roomsNeeded} room(s) @ avg ৳${hotelRatePerNight}/room/night
- Group Budget Cap: ৳${(params.budget || 15000).toLocaleString()}
- Seasonal Climate: ${params.weatherRating ?? 4}/5 weather (${params.weatherNote || 'Good seasonal conditions'}), ${params.crowdLevel || 'Medium'} crowd

VERIFIED STAY AREAS:
${stayBlock}

VERIFIED FOOD HUBS & FAMOUS DISHES:
${foodBlock}

VERIFIED SIGHTSEEING SPOTS (${params.attractions.length} available):
${params.attractions.map((a) => `- ${a.name} (${a.est_hours}h): ${a.description || ''}`).join('\n')}

REQUIREMENTS SO A FIRST-TIME TRAVELER KNOWS EVERY DETAIL:
1. Return EVERY day from day_number 1 to ${params.days}. Each day MUST have 4 rich chronological slots covering Morning, Afternoon, Afternoon/Evening, and Evening so travelers see BOTH diverse sightseeing stops AND real dining hubs & stay zones.
2. Name the exact verified terminal (${params.mainTerminalName || 'main terminal'}), exact stay area(s), exact food hub(s)/dishes, and distinct sightseeing spots from the lists above!
3. Every slot MUST include:
   - "time_window": clear clock window (e.g., "07:00 AM – 01:30 PM")
   - "category": one of "Transit", "Stay", "Sightseeing", "Dining", "Departure"
   - "activity_name": specific clear heading
   - "description": 2 crisp practical sentences explaining what happens and which spots/dishes are covered
   - "practical_tip": 1 concrete tip using the verified local commute / pricing details (never invent fake hotel or restaurant brands).
4. No emojis. Return ONLY valid JSON matching:
{
  "route_summary": string,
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

    const normalizeTimeOfDay = (raw?: string): 'Morning' | 'Afternoon' | 'Evening' => {
      const s = (raw || '').toLowerCase();
      if (s.includes('evening') || s.includes('night')) return 'Evening';
      if (s.includes('afternoon') || s.includes('noon')) return 'Afternoon';
      return 'Morning';
    };

    const normalizeCategory = (
      raw?: string,
    ): 'Transit' | 'Stay' | 'Sightseeing' | 'Dining' | 'Departure' => {
      const s = (raw || '').toLowerCase();
      if (s.includes('depart') || s.includes('return')) return 'Departure';
      if (s.includes('transit') || s.includes('travel') || s.includes('arrival')) return 'Transit';
      if (s.includes('stay') || s.includes('hotel') || s.includes('check')) return 'Stay';
      if (s.includes('din') || s.includes('food') || s.includes('lunch') || s.includes('meal')) {
        return 'Dining';
      }
      return 'Sightseeing';
    };

    const fastPlan = await this.generateFastJson(prompt, ItineraryOutputSchema, 15000, 0.2);
    if (fastPlan && Array.isArray(fastPlan.days) && fastPlan.days.length > 0) {
      return {
        ...(fastPlan.route_summary ? { route_summary: fastPlan.route_summary.trim() } : {}),
        days: fastPlan.days.map((day) => ({
          day_number: day.day_number,
          title: day.title,
          slots: (day.slots || []).map((slot) => {
            const tod = normalizeTimeOfDay(slot.time_of_day);
            const cat = normalizeCategory(slot.category || slot.activity_name);
            const hrs = Number.isFinite(slot.hours) && slot.hours > 0 ? slot.hours : 2;
            return {
              time_of_day: tod,
              time_window:
                slot.time_window ||
                (tod === 'Morning'
                  ? '08:30 AM – 12:00 PM'
                  : tod === 'Afternoon'
                    ? '01:30 PM – 05:00 PM'
                    : '06:00 PM – 09:00 PM'),
              category: cat,
              activity_name: slot.activity_name,
              description: slot.description,
              practical_tip:
                slot.practical_tip ||
                params.localTransportNote ||
                `Allow ~${hrs}h including local auto/CNG transfer inside ${params.destinationName}.`,
              hours: hrs,
            };
          }),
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
    mainTerminalName?: string | null;
    localTransportNote?: string | null;
    foodSpots?: Array<{
      spot_name: string;
      famous_dishes: string;
      meal_type: string;
      avg_cost_bdt: number;
      short_note: string | null;
    }>;
    stayAreas?: Array<{
      area_name: string;
      budget_tier: string;
      avg_room_rate_bdt: number;
      why_stay_here: string | null;
    }>;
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
      mainTerminalName,
      localTransportNote,
      foodSpots = [],
      stayAreas = [],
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
    const primaryStay = stayAreas[0];
    const altStay = stayAreas[1];
    const lunchFood = foodSpots[0];
    const dinnerFood = foodSpots[1] || foodSpots[0];
    const terminalLabel = mainTerminalName || `${destinationName} Bus/Rail Terminal`;
    const commuteTip =
      localTransportNote || `Use local Easy-Bike or CNG autos around ${destinationName}.`;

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
      const a3 = takeAttr();

      resultDays.push({
        day_number: 1,
        title: `Same-Day ${destinationName} Highlights, Local Food & Return`,
        slots: [
          {
            time_of_day: 'Morning',
            time_window: `${formatHourClock(departStart)} – ${formatHourClock(arriveHour)}`,
            category: 'Transit',
            activity_name: `${transportMode} Departure from ${startingCity} to ${terminalLabel}`,
            description: `Depart ${startingCity} early by ${transportMode.toLowerCase()} (~${transitHours}h) and arrive at ${terminalLabel}. Begin straight from the terminal using local transit.`,
            practical_tip: `One-way fare ~৳${oneWayFare.toLocaleString()}/person (৳${(oneWayFare * travelers).toLocaleString()} total for ${travelers}). ${commuteTip}`,
            hours: transitHours,
          },
          {
            time_of_day: 'Afternoon',
            time_window: `${formatHourClock(arriveHour + 0.5)} – ${formatHourClock(arriveHour + 2.5)}`,
            category: 'Sightseeing',
            activity_name: a1 ? `${a1.name}${a2 ? ` & ${a2.name}` : ''}` : `${destinationName} Morning Highlights`,
            description: a1
              ? `${a1.description || `Explore ${a1.name}.`}${a2 ? ` Continue nearby to ${a2.name}.` : ''}`
              : `Explore the central landmarks of ${destinationName}.`,
            practical_tip: commuteTip,
            hours: (a1?.est_hours || 1.5) + (a2?.est_hours || 0),
          },
          {
            time_of_day: 'Afternoon',
            time_window: `${formatHourClock(arriveHour + 2.5)} – 05:00 PM`,
            category: 'Dining',
            activity_name: lunchFood
              ? `Local Feast at ${lunchFood.spot_name}`
              : `${destinationName} Signature Lunch`,
            description: lunchFood
              ? `Savor authentic ${lunchFood.famous_dishes} around ${lunchFood.spot_name}. ${lunchFood.short_note || ''}`.trim()
              : `Enjoy regional Bengali specialties within your ৳${foodPerPersonDay}/person daily food budget.`,
            practical_tip: lunchFood
              ? `Average cost ~৳${lunchFood.avg_cost_bdt}/person (${lunchFood.meal_type}).`
              : `Daily meal estimate: ~৳${foodPerPersonDay}/person.`,
            hours: 1.5,
          },
          {
            time_of_day: 'Evening',
            time_window: '05:15 PM – 09:30 PM',
            category: 'Departure',
            activity_name: a3
              ? `${a3.name} Sunset & Return ${transportMode} to ${startingCity}`
              : `Evening Stroll & Return ${transportMode} from ${terminalLabel}`,
            description: a3
              ? `Catch late-afternoon views at ${a3.name}, grab snacks or dinner nearby, and board your return ${transportMode.toLowerCase()} at ${terminalLabel}.`
              : `Enjoy an unhurried evening market walk, have dinner, and head back to ${terminalLabel} for your ${startingCity} return.`,
            practical_tip: `Reach ${terminalLabel} 30 minutes prior to departure (~${transitHours}h return).`,
            hours: transitHours,
          },
        ],
      });
      return { days: resultDays };
    }

    for (let d = 1; d <= days; d++) {
      const slots: Slot[] = [];

      if (d === 1) {
        const arriveHour = Math.min(14.5, 7 + transitHours);
        const a1 = takeAttr();
        const a2 = takeAttr();
        const a3 = takeAttr();

        slots.push({
          time_of_day: 'Morning',
          time_window: `07:00 AM – ${formatHourClock(arriveHour)}`,
          category: 'Transit',
          activity_name: `${transportMode} from ${startingCity} to ${terminalLabel}`,
          description: `Catch the morning ${transportMode.toLowerCase()} from ${startingCity} (~${transitHours}h), arriving at ${terminalLabel} around ${formatHourClock(arriveHour)}.`,
          practical_tip: `One-way fare ~৳${oneWayFare.toLocaleString()}/person. ${commuteTip}`,
          hours: transitHours,
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: `${formatHourClock(arriveHour)} – ${formatHourClock(arriveHour + 2)}`,
          category: 'Stay',
          activity_name: primaryStay
            ? `Check-In at ${primaryStay.area_name} & Lunch (${lunchFood?.spot_name || 'Local Hub'})`
            : `Hotel Check-In & Regional Lunch`,
          description: primaryStay
            ? `Settle into ${roomsNeeded} room(s) around ${primaryStay.area_name} (${primaryStay.why_stay_here || 'central town stay'}), then try ${lunchFood?.famous_dishes || 'local rice and river dishes'} nearby.`
            : `Drop bags at your hotel (${roomsNeeded} room(s) ~৳${hotelRatePerNight}/night) and enjoy fresh regional cuisine for lunch.`,
          practical_tip: primaryStay
            ? `${primaryStay.budget_tier} zone avg ~৳${primaryStay.avg_room_rate_bdt.toLocaleString()}/night${altStay ? `; budget option: ${altStay.area_name} (~৳${altStay.avg_room_rate_bdt.toLocaleString()})` : ''}.`
            : `Budget ~৳${hotelRatePerNight}/night for twin-share accommodation.`,
          hours: 2,
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: `${formatHourClock(arriveHour + 2)} – 05:30 PM`,
          category: 'Sightseeing',
          activity_name: a1
            ? `${a1.name}${a2 ? ` & ${a2.name}` : ''}`
            : `${destinationName} First Heritage Loop`,
          description: a1
            ? `${a1.description || `Explore ${a1.name} in ${destinationName}.`}${a2 ? ` Next, continue directly to ${a2.name} (${a2.description || 'nearby cultural landmark'}).` : ''}`
            : `Explore the central cultural attractions and waterfronts of ${destinationName}.`,
          practical_tip: commuteTip,
          hours: (a1?.est_hours || 2) + (a2 ? Math.min(2, a2.est_hours || 1.5) : 0),
        });

        slots.push({
          time_of_day: 'Evening',
          time_window: '05:45 PM – 08:45 PM',
          category: 'Dining',
          activity_name: a3
            ? `${a3.name} & Dinner at ${dinnerFood?.spot_name || 'Local Food Street'}`
            : `Evening Walk & Dinner at ${dinnerFood?.spot_name || destinationName}`,
          description: dinnerFood
            ? `${a3 ? `Take an evening stroll around ${a3.name}, then head` : 'Head'} to ${dinnerFood.spot_name} for ${dinnerFood.famous_dishes}. ${dinnerFood.short_note || ''}`.trim()
            : `Enjoy sunset views, local tea stalls, and a hearty regional dinner around ৳${foodPerPersonDay}/person/day before resting.`,
          practical_tip: dinnerFood
            ? `Avg meal ~৳${dinnerFood.avg_cost_bdt}/person (${dinnerFood.meal_type}).`
            : `Carry light cash for local eateries & return Easy-Bike rides.`,
          hours: 2.5,
        });

        resultDays.push({
          day_number: 1,
          title: `Arrival at ${terminalLabel}, Check-In & First Highlights`,
          slots,
        });
      } else if (d === days) {
        const m1 = takeAttr();
        const m2 = takeAttr();
        const a1 = takeAttr();
        const returnStart = Math.max(15, 21 - transitHours);

        slots.push({
          time_of_day: 'Morning',
          time_window: '08:00 AM – 11:30 AM',
          category: 'Sightseeing',
          activity_name: m1
            ? `${m1.name}${m2 ? ` & ${m2.name}` : ''}`
            : `Morning Heritage & Scenic Discovery`,
          description: m1
            ? `Start after breakfast to visit ${m1.name}${m2 ? ` and ${m2.name}` : ''} while temperatures are cool and crowds are light.`
            : `Use the fresh morning window to explore neighborhood parks, riverside ghats, or artisan bazaars.`,
          practical_tip: `Pack bags before heading out or leave luggage with hotel reception ahead of 12:00 PM check-out.`,
          hours: (m1?.est_hours || 2) + (m2 ? 1.5 : 0),
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: '12:00 PM – 02:30 PM',
          category: 'Dining',
          activity_name: lunchFood
            ? `Hotel Check-Out & Farewell Meal at ${lunchFood.spot_name}`
            : `Hotel Check-Out & Farewell Regional Lunch`,
          description: lunchFood
            ? `Complete check-out (${nights} night${nights === 1 ? '' : 's'} settled), then enjoy ${lunchFood.famous_dishes} around ${lunchFood.spot_name} and pack famous local sweets/souvenirs.`
            : `Check out by noon, enjoy a relaxed farewell meal featuring ${destinationName}'s local dishes, and pick up regional specialties.`,
          practical_tip: lunchFood
            ? `Keep ~৳${lunchFood.avg_cost_bdt}/person for meal + extra cash if buying famous local sweets to carry home.`
            : `Allow 30 min buffer to collect bags before your afternoon wrap-up.`,
          hours: 2,
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: '02:30 PM – 04:30 PM',
          category: 'Sightseeing',
          activity_name: a1 ? a1.name : `Local Market Walk & Sweet Packing`,
          description: a1
            ? `${a1.description || `Finish your sightseeing circuit at ${a1.name}.`} Conveniently wrapped before terminal transfer.`
            : `Take a calm final walk near the main bazaar for local handicrafts, tea, and photographs.`,
          practical_tip: commuteTip,
          hours: a1?.est_hours || 1.5,
        });

        slots.push({
          time_of_day: 'Evening',
          time_window: `${formatHourClock(returnStart)} – ${formatHourClock(returnStart + transitHours)}`,
          category: 'Departure',
          activity_name: `Return ${transportMode} from ${terminalLabel} to ${startingCity}`,
          description: `Arrive at ${terminalLabel} 30 minutes prior to departure and board your return ${transportMode.toLowerCase()} back to ${startingCity} (~${transitHours}h).`,
          practical_tip: `Round-trip group transit (৳${(oneWayFare * 2 * travelers).toLocaleString()} total) is already factored into your package cost.`,
          hours: transitHours,
        });

        resultDays.push({
          day_number: d,
          title: `Final Sights, Local Treats & Return from ${terminalLabel}`,
          slots,
        });
      } else {
        const m1 = takeAttr();
        const m2 = takeAttr();
        const a1 = takeAttr();
        const e1 = takeAttr();

        slots.push({
          time_of_day: 'Morning',
          time_window: '08:00 AM – 12:00 PM',
          category: 'Sightseeing',
          activity_name: m1
            ? `${m1.name}${m2 ? ` & ${m2.name}` : ''}`
            : `Full-Morning Cultural & Scenic Loop`,
          description: m1
            ? `Begin early at ${m1.name}${m2 ? ` followed by ${m2.name}` : ''} to enjoy peak morning photography and avoid afternoon traffic.`
            : `Spend the coolest hours exploring scenic parks, lakes, and heritage ruins across ${destinationName}.`,
          practical_tip: commuteTip,
          hours: (m1?.est_hours || 2) + (m2?.est_hours || 1.5),
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: '12:30 PM – 02:00 PM',
          category: 'Dining',
          activity_name: lunchFood ? `Midday Break at ${lunchFood.spot_name}` : `Midday Regional Lunch`,
          description: lunchFood
            ? `Rest out of the midday sun while tasting ${lunchFood.famous_dishes} at ${lunchFood.spot_name}. ${lunchFood.short_note || ''}`.trim()
            : `Take a comfortable lunch break tasting fresh seasonal dishes around town.`,
          practical_tip: lunchFood
            ? `Typical plate ~৳${lunchFood.avg_cost_bdt}/person.`
            : `Daily meal allocation: ~৳${foodPerPersonDay}/person.`,
          hours: 1.5,
        });

        slots.push({
          time_of_day: 'Afternoon',
          time_window: '02:15 PM – 05:15 PM',
          category: 'Sightseeing',
          activity_name: a1 ? a1.name : `${destinationName} Village & Waterfront Trail`,
          description: a1
            ? `${a1.description || `Explore ${a1.name} in ${destinationName}.`} Unhurried afternoon pacing with time for local tea.`
            : `Explore countryside trails, riverside ferries, or historical museums around ${destinationName}.`,
          practical_tip: `Negotiate round-trip fare before departing in a local CNG or Easy-Bike.`,
          hours: a1?.est_hours || 2.5,
        });

        slots.push({
          time_of_day: 'Evening',
          time_window: '05:30 PM – 08:30 PM',
          category: 'Dining',
          activity_name: e1
            ? `${e1.name} & Dinner at ${dinnerFood?.spot_name || 'Town Center'}`
            : `Sunset Stroll & Dinner at ${dinnerFood?.spot_name || destinationName}`,
          description: dinnerFood
            ? `${e1 ? `Enjoy evening atmosphere at ${e1.name}, then dine` : 'Dine'} at ${dinnerFood.spot_name} trying ${dinnerFood.famous_dishes}.`
            : `Enjoy sunset views and authentic evening street snacks before returning to your stay.`,
          practical_tip: `Return to ${primaryStay?.area_name || 'your hotel'} for rest ahead of tomorrow's schedule.`,
          hours: 2.5,
        });

        resultDays.push({
          day_number: d,
          title: `Full-Day ${destinationName} Landmarks, Food Hubs & Culture`,
          slots,
        });
      }
    }

    return { days: resultDays };
  }

  async generateCompareVerdict(params: {
    budget: number;
    days: number;
    travelers: number;
    rooms: number;
    startingCity: string;
    travelMonth: number;
    candidates: Array<{
      destination_id: number;
      name: string;
      division: string;
      district: string;
      overall_score: number;
      budget_score: number;
      time_score: number;
      weather_score: number;
      crowd_score: number;
      total_cost: number;
      budget_ratio_pct: number;
      feasibility_status: string;
      transport_mode: string;
      transport_hours: number;
      usable_hours: number;
      explore_ratio_pct: number;
      cost_per_explore_hour: number;
      hotel_rate: number;
      food_per_person_day: number;
      weather_rating: number;
      crowd_level: string;
      attractions: string[];
      food_spots: string[];
      tags: string[];
    }>;
  }): Promise<{
    winner_id: number;
    headline: string;
    overall_verdict: string;
    key_tradeoffs: string[];
    aspect_winners: {
      budget: { winner_name: string; summary: string };
      time: { winner_name: string; summary: string };
      comfort: { winner_name: string; summary: string };
      experience: { winner_name: string; summary: string };
    };
    ai_powered: boolean;
  }> {
    const fallback = this.buildDeterministicCompareVerdict(params);
    if (!this.apiKey || params.candidates.length < 2) {
      return fallback;
    }

    const prompt = `Compare these ${params.candidates.length} Bangladesh destinations for a traveler departing from ${params.startingCity} (${params.days} days, ${params.travelers} travelers, ${params.rooms} room(s), budget BDT ${params.budget}, month ${params.travelMonth}):

${params.candidates
  .map(
    (c, idx) => `${idx + 1}. [id:${c.destination_id}] ${c.name} (${c.district}, ${c.division})
- Overall Score: ${c.overall_score}/100 (Budget Fit ${c.budget_score}%, Time Fit ${c.time_score}%, Climate ${c.weather_score}%, Crowd Solitude ${c.crowd_score}%)
- Total Cost: BDT ${c.total_cost} (${c.budget_ratio_pct}% of budget, Status: ${c.feasibility_status})
- Transit & Time Ratio: ${c.transport_mode} ${c.transport_hours}h one-way -> ${c.usable_hours}h usable exploring (${c.explore_ratio_pct}% sightseeing efficiency, BDT ${c.cost_per_explore_hour}/explore hr)
- Stay & Food: BDT ${c.hotel_rate}/room-night, BDT ${c.food_per_person_day}/person/day | Weather ${c.weather_rating}/5, Crowd ${c.crowd_level}
- Verified Attractions: ${c.attractions.slice(0, 5).join(', ') || 'Local landmarks'}
- Famous Food Spots: ${c.food_spots.slice(0, 3).join(', ') || 'Regional cuisine'}`,
  )
  .join('\n\n')}

Return ONLY valid JSON:
{
  "winner_id": <exact destination_id of strongest overall pick>,
  "headline": "<sharp 8-14 word comparison verdict naming the winner>",
  "overall_verdict": "<2-3 crisp sentences comparing WHY the winner outperforms the others on budget ratio, sightseeing time efficiency, comfort, and specific verified attractions>",
  "key_tradeoffs": [
    "<specific head-to-head comparison point with exact BDT/hour/score figures>",
    "<specific second tradeoff>",
    "<specific third tradeoff>"
  ],
  "aspect_winners": {
    "budget": { "winner_name": "<place name>", "summary": "<1 concise sentence comparing total cost & budget ratio>" },
    "time": { "winner_name": "<place name>", "summary": "<1 concise sentence comparing transit vs explore hour ratio>" },
    "comfort": { "winner_name": "<place name>", "summary": "<1 concise sentence comparing weather & crowd solitude>" },
    "experience": { "winner_name": "<place name>", "summary": "<1 concise sentence naming standout attractions & food spots>" }
  }
}`;

    try {
      const result = await this.generateFastJson(prompt, CompareVerdictSchema, 9000);
      if (result) {
        const validIds = new Set(params.candidates.map((c) => c.destination_id));
        return {
          ...result,
          winner_id: validIds.has(result.winner_id) ? result.winner_id : fallback.winner_id,
          ai_powered: true,
        };
      }
    } catch (error) {
      this.logger.warn(`Compare verdict fallback triggered: ${(error as Error).message}`);
    }

    return fallback;
  }

  private buildDeterministicCompareVerdict(params: {
    budget: number;
    days: number;
    travelers: number;
    rooms: number;
    startingCity: string;
    candidates: Array<{
      destination_id: number;
      name: string;
      overall_score: number;
      budget_score: number;
      time_score: number;
      weather_score: number;
      crowd_score: number;
      total_cost: number;
      budget_ratio_pct: number;
      feasibility_status: string;
      transport_mode: string;
      transport_hours: number;
      usable_hours: number;
      explore_ratio_pct: number;
      cost_per_explore_hour: number;
      weather_rating: number;
      crowd_level: string;
      attractions: string[];
      food_spots: string[];
    }>;
  }) {
    const byOverall = [...params.candidates].sort(
      (a, b) => b.overall_score - a.overall_score || a.total_cost - b.total_cost,
    );
    const byBudget = [...params.candidates].sort((a, b) => a.total_cost - b.total_cost);
    const byTime = [...params.candidates].sort(
      (a, b) => b.usable_hours - a.usable_hours || a.transport_hours - b.transport_hours,
    );
    const byComfort = [...params.candidates].sort(
      (a, b) => b.weather_score + b.crowd_score - (a.weather_score + a.crowd_score),
    );
    const byExperience = [...params.candidates].sort(
      (a, b) => b.attractions.length - a.attractions.length || b.overall_score - a.overall_score,
    );

    const winner = byOverall[0];
    const runnerUp = byOverall[1];
    const cheapest = byBudget[0];
    const priciest = byBudget[byBudget.length - 1];
    const fastest = byTime[0];
    const slowest = byTime[byTime.length - 1];
    const comfiest = byComfort[0];
    const richest = byExperience[0];

    const savingsVsMax = priciest ? Math.max(0, priciest.total_cost - cheapest.total_cost) : 0;
    const extraHoursVsSlow = slowest ? Math.max(0, fastest.usable_hours - slowest.usable_hours) : 0;
    const scoreLead = runnerUp ? Math.max(0, Number((winner.overall_score - runnerUp.overall_score).toFixed(1))) : 0;

    return {
      winner_id: winner.destination_id,
      headline: `${winner.name} leads overall (${winner.overall_score}/100) for your ${params.days}-day group trip`,
      overall_verdict: `${winner.name} outperforms ${runnerUp ? runnerUp.name : 'alternatives'} ${scoreLead > 0 ? `by ${scoreLead} composite points` : 'on balanced fit'} with BDT ${winner.total_cost.toLocaleString()} total cost (${winner.budget_ratio_pct}% of your ৳${params.budget.toLocaleString()} budget) and ${winner.usable_hours}h of usable sightseeing (${winner.explore_ratio_pct}% explore efficiency).`,
      key_tradeoffs: [
        savingsVsMax > 0
          ? `${cheapest.name} is the most economical pick at ৳${cheapest.total_cost.toLocaleString()}, saving ৳${savingsVsMax.toLocaleString()} compared to ${priciest.name} (৳${priciest.total_cost.toLocaleString()}).`
          : `All selected destinations sit at a nearly identical total cost around ৳${cheapest.total_cost.toLocaleString()}.`,
        extraHoursVsSlow > 0
          ? `${fastest.name} gives ${fastest.usable_hours}h exploring time (${fastest.explore_ratio_pct}% ratio via ${fastest.transport_mode} ${fastest.transport_hours}h), which is +${extraHoursVsSlow}h more than ${slowest.name}.`
          : `${fastest.name} and ${slowest.name} provide similar sightseeing time efficiency (~${fastest.usable_hours}h).`,
        `${comfiest.name} offers stronger trip comfort in this month (${comfiest.weather_rating}/5 weather, ${comfiest.crowd_level} crowd), while ${richest.name} highlights ${richest.attractions.slice(0, 3).join(', ') || 'diverse landmarks'}.`,
      ],
      aspect_winners: {
        budget: {
          winner_name: cheapest.name,
          summary: `Lowest cost at ৳${cheapest.total_cost.toLocaleString()} (${cheapest.budget_ratio_pct}% budget ratio, ৳${cheapest.cost_per_explore_hour.toLocaleString()}/explore hr).`,
        },
        time: {
          winner_name: fastest.name,
          summary: `${fastest.usable_hours}h explore window vs ${fastest.transport_hours}h one-way ${fastest.transport_mode} transit (${fastest.explore_ratio_pct}% explore efficiency).`,
        },
        comfort: {
          winner_name: comfiest.name,
          summary: `${comfiest.weather_rating}/5 weather rating (${comfiest.weather_score}%) paired with ${comfiest.crowd_level} crowd solitude (${comfiest.crowd_score}%).`,
        },
        experience: {
          winner_name: richest.name,
          summary: `Features ${richest.attractions.slice(0, 3).join(', ') || 'rich sightseeing'}${richest.food_spots[0] ? ` and dining around ${richest.food_spots[0]}` : ''}.`,
        },
      },
      ai_powered: false,
    };
  }
}
