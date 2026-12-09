import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  calculateAvailableTime,
  calculateBudgetFeasibility,
  calculateCrowdEvaluation,
  calculateMultiFactorScore,
  calculateWeatherScore,
  selectOptimalTransport,
} from '@vromon/shared';
import { AiService } from '../ai/ai.service';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class DestinationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
  ) {}

  async findAll(filters?: { division?: string; cost_level?: string; search?: string }) {
    const where: any = {};
    if (filters?.division) {
      where.division = { name: { equals: filters.division, mode: 'insensitive' } };
    }
    if (filters?.cost_level) {
      where.cost_level = filters.cost_level;
    }
    if (filters?.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { district: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const list = await this.prisma.destination.findMany({
      where,
      include: {
        division: true,
        tags: { include: { tag: true } },
        attractions: true,
        food_spots: true,
        stay_areas: true,
        transport_options: { include: { city: true } },
        monthly_conditions: { orderBy: { month_no: 'asc' } },
      },
      orderBy: { name: 'asc' },
    });

    return list.map((d) => ({
      destination_id: d.destination_id,
      name: d.name,
      name_bn: d.name_bn,
      division: d.division.name,
      district: d.district,
      description: d.description,
      latitude: Number(d.latitude),
      longitude: Number(d.longitude),
      cost_level: d.cost_level,
      best_months: d.best_months,
      min_hours_needed: d.min_hours_needed,
      hotel_cost_per_room_night: Number(d.hotel_cost_per_room_night),
      food_cost_per_person_day: Number(d.food_cost_per_person_day),
      local_fees_per_person: Number(d.local_fees_per_person),
      main_terminal_name: d.main_terminal_name,
      local_transport_note: d.local_transport_note,
      image_url: d.image_url,
      tags: d.tags.map((dt) => dt.tag.tag_name),
      attractions: d.attractions.map((a) => ({
        ...a,
        est_hours: Number(a.est_hours),
      })),
      food_spots: d.food_spots,
      stay_areas: d.stay_areas,
      transport_options: d.transport_options.map((t) => ({
        mode: t.mode,
        fare_per_person: Number(t.fare_per_person),
        travel_hours: Number(t.travel_hours),
        city_name: t.city.name,
      })),
      monthly_conditions: d.monthly_conditions,
    }));
  }

  async findOne(id: number) {
    const d = await this.prisma.destination.findUnique({
      where: { destination_id: id },
      include: {
        division: true,
        tags: { include: { tag: true } },
        attractions: true,
        food_spots: true,
        stay_areas: true,
        transport_options: { include: { city: true } },
        monthly_conditions: { orderBy: { month_no: 'asc' } },
      },
    });
    if (!d) {
      throw new NotFoundException(`Destination #${id} not found`);
    }

    return {
      destination_id: d.destination_id,
      name: d.name,
      name_bn: d.name_bn,
      division: d.division.name,
      district: d.district,
      description: d.description,
      latitude: Number(d.latitude),
      longitude: Number(d.longitude),
      cost_level: d.cost_level,
      best_months: d.best_months,
      min_hours_needed: d.min_hours_needed,
      hotel_cost_per_room_night: Number(d.hotel_cost_per_room_night),
      food_cost_per_person_day: Number(d.food_cost_per_person_day),
      local_fees_per_person: Number(d.local_fees_per_person),
      main_terminal_name: d.main_terminal_name,
      local_transport_note: d.local_transport_note,
      image_url: d.image_url,
      tags: d.tags.map((dt) => dt.tag.tag_name),
      attractions: d.attractions.map((a) => ({
        ...a,
        est_hours: Number(a.est_hours),
      })),
      food_spots: d.food_spots,
      stay_areas: d.stay_areas,
      transport_options: d.transport_options.map((t) => ({
        mode: t.mode,
        fare_per_person: Number(t.fare_per_person),
        travel_hours: Number(t.travel_hours),
        city_name: t.city.name,
      })),
      monthly_conditions: d.monthly_conditions,
    };
  }

  async getMeta() {
    const [divisions, startingCities, tags] = await Promise.all([
      this.prisma.division.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.starting_city.findMany({ orderBy: { name: 'asc' } }),
      this.prisma.tag.findMany({ orderBy: { tag_name: 'asc' } }),
    ]);

    return {
      divisions: divisions.map((d) => d.name),
      starting_cities: startingCities.map((c) => c.name),
      tags: tags.map((t) => t.tag_name),
    };
  }

  async compareDestinations(params: {
    ids: number[];
    budget?: number;
    days?: number;
    travelers?: number;
    rooms?: number;
    starting_city?: string;
    travel_month?: number;
  }) {
    const ids = Array.from(
      new Set((params.ids || []).map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)),
    ).slice(0, 4);

    if (ids.length < 2) {
      throw new BadRequestException('Select at least 2 destination IDs to compare.');
    }

    const budget = Math.max(2000, Number(params.budget) || 15000);
    const days = Math.max(1, Math.min(14, Number(params.days) || 3));
    const travelers = Math.max(1, Math.min(20, Number(params.travelers) || 2));
    const rooms =
      params.rooms && Number(params.rooms) >= 1
        ? Math.min(10, Math.round(Number(params.rooms)))
        : Math.ceil(travelers / 2);
    const startingCity = params.starting_city?.trim() || 'Dhaka';
    const travelMonth = Math.max(1, Math.min(12, Number(params.travel_month) || 12));

    const rows = await this.prisma.destination.findMany({
      where: { destination_id: { in: ids } },
      include: {
        division: true,
        tags: { include: { tag: true } },
        attractions: true,
        food_spots: true,
        stay_areas: true,
        transport_options: { include: { city: true } },
        monthly_conditions: { orderBy: { month_no: 'asc' } },
      },
    });

    const rowMap = new Map(rows.map((d) => [d.destination_id, d]));
    const ordered = ids.map((id) => rowMap.get(id)).filter((d): d is NonNullable<typeof d> => Boolean(d));

    if (ordered.length < 2) {
      throw new NotFoundException('Could not find at least 2 valid destinations to compare.');
    }

    const comparisons = ordered.map((d) => {
      const transportOptions = d.transport_options.map((t) => ({
        mode: t.mode as 'Bus' | 'Train' | 'Launch',
        fare_per_person: Number(t.fare_per_person),
        travel_hours: Number(t.travel_hours),
        city_name: t.city.name,
      }));
      const transport = selectOptimalTransport(transportOptions, startingCity) || {
        mode: 'Bus' as const,
        fare_per_person: 700,
        travel_hours: 6,
        city_name: startingCity,
      };
      const budgetRes = calculateBudgetFeasibility({
        budget,
        travelers,
        days,
        roomsNeeded: rooms,
        oneWayFarePerPerson: transport.fare_per_person,
        hotelCostPerRoomNight: Number(d.hotel_cost_per_room_night),
        foodCostPerPersonDay: Number(d.food_cost_per_person_day),
        localFeesPerPerson: Number(d.local_fees_per_person),
      });
      const timeRes = calculateAvailableTime(days, transport.travel_hours, d.min_hours_needed || 8);
      const monthCond = d.monthly_conditions.find((m) => m.month_no === travelMonth);
      const weatherRating = monthCond?.weather_rating ?? 4;
      const crowdLevel = (monthCond?.crowd_level ?? 'Medium') as 'Low' | 'Medium' | 'High';
      const weatherScore = calculateWeatherScore(weatherRating);
      const crowdEval = calculateCrowdEvaluation(crowdLevel, false);

      const scores = calculateMultiFactorScore({
        meaning_match: 82,
        interest_match: Math.min(100, 65 + d.attractions.length * 4),
        budget_fit: budgetRes.budget_score,
        time_fit: timeRes.time_score,
        weather_fit: weatherScore,
        crowd_fit: crowdEval.crowd_score,
      });

      const totalDaylightHours = days * 12;
      const roundTripHours = Math.round(transport.travel_hours * 2 * 10) / 10;
      const exploreRatioPct = Math.max(
        0,
        Math.min(100, Math.round((timeRes.usable_hours / Math.max(1, totalDaylightHours)) * 100)),
      );
      const budgetRatioPct = Math.round((budgetRes.cost_breakdown.total_cost / Math.max(1, budget)) * 100);
      const costPerExploreHour = Math.round(
        budgetRes.cost_breakdown.total_cost / Math.max(1, timeRes.usable_hours),
      );
      const costPerPersonDay = Math.round(
        budgetRes.cost_breakdown.total_cost / Math.max(1, travelers * days),
      );

      return {
        destination_id: d.destination_id,
        name: d.name,
        name_bn: d.name_bn,
        division: d.division.name,
        district: d.district,
        image_url: d.image_url,
        tags: d.tags.map((dt) => dt.tag.tag_name),
        attractions: d.attractions.map((a) => a.name),
        food_spots: d.food_spots.map((f) => `${f.spot_name} (${f.famous_dishes})`),
        hotel_rate: Number(d.hotel_cost_per_room_night),
        food_per_person_day: Number(d.food_cost_per_person_day),
        selected_transport: transport,
        round_trip_transit_hours: roundTripHours,
        usable_hours: timeRes.usable_hours,
        explore_ratio_pct: exploreRatioPct,
        budget_ratio_pct: budgetRatioPct,
        cost_per_explore_hour: costPerExploreHour,
        cost_per_person_day: costPerPersonDay,
        weather_rating: weatherRating,
        weather_score: weatherScore,
        crowd_level: crowdEval.effective_crowd,
        crowd_score: crowdEval.crowd_score,
        feasibility_status: budgetRes.feasibility_status,
        cost_breakdown: budgetRes.cost_breakdown,
        scores,
      };
    });

    const verdict = await this.aiService.generateCompareVerdict({
      budget,
      days,
      travelers,
      rooms,
      startingCity,
      travelMonth,
      candidates: comparisons.map((c) => ({
        destination_id: c.destination_id,
        name: c.name,
        division: c.division,
        district: c.district,
        overall_score: c.scores.final_score,
        budget_score: c.scores.budget_fit,
        time_score: c.scores.time_fit,
        weather_score: c.scores.weather_fit,
        crowd_score: c.scores.crowd_fit,
        total_cost: c.cost_breakdown.total_cost,
        budget_ratio_pct: c.budget_ratio_pct,
        feasibility_status: c.feasibility_status,
        transport_mode: c.selected_transport.mode,
        transport_hours: c.selected_transport.travel_hours,
        usable_hours: c.usable_hours,
        explore_ratio_pct: c.explore_ratio_pct,
        cost_per_explore_hour: c.cost_per_explore_hour,
        hotel_rate: c.hotel_rate,
        food_per_person_day: c.food_per_person_day,
        weather_rating: c.weather_rating,
        crowd_level: c.crowd_level,
        attractions: c.attractions,
        food_spots: c.food_spots,
        tags: c.tags,
      })),
    });

    return {
      query: {
        budget,
        days,
        travelers,
        rooms,
        starting_city: startingCity,
        travel_month: travelMonth,
      },
      comparisons,
      verdict,
    };
  }
}
