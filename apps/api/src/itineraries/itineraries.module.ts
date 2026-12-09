import { Body, Controller, Injectable, Module, NotFoundException, Post, UsePipes } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  calculateBudgetFeasibility,
  selectOptimalTransport,
} from '@vromon/shared';
import { z } from 'zod';
import { AiService } from '../ai/ai.service';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PrismaService } from '../database/prisma.service';

const GenerateItinerarySchema = z.object({
  destination_id: z.number().int().positive(),
  days: z.number().int().min(1).max(15),
  usable_hours: z.number().min(4).max(200),
  starting_city: z.string().trim().min(1).max(60).optional(),
  travelers: z.number().int().min(1).max(30).optional(),
  rooms: z.number().int().min(1).max(20).optional(),
  budget: z.number().min(500).max(500000).optional(),
  travel_month: z.number().int().min(1).max(12).optional(),
});

@Injectable()
export class ItinerariesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
  ) {}

  async generate(input: z.infer<typeof GenerateItinerarySchema>) {
    const dest = await this.prisma.destination.findUnique({
      where: { destination_id: input.destination_id },
      include: {
        division: true,
        attractions: true,
        food_spots: true,
        stay_areas: true,
        transport_options: { include: { city: true } },
        monthly_conditions: true,
      },
    });

    if (!dest) {
      throw new NotFoundException('Destination not found');
    }

    const startingCity = input.starting_city || 'Dhaka';
    const travelers = input.travelers || 2;
    const travelMonth = input.travel_month || 12;

    const transportList = dest.transport_options.map((t) => ({
      mode: t.mode as 'Bus' | 'Train' | 'Launch',
      fare_per_person: Number(t.fare_per_person),
      travel_hours: Number(t.travel_hours),
      city_name: t.city.name,
    }));

    const selectedTransport = selectOptimalTransport(transportList, startingCity) || {
      mode: 'Bus' as const,
      fare_per_person: 650,
      travel_hours: 6,
      city_name: startingCity,
    };

    const hotelRatePerNight = Number(dest.hotel_cost_per_room_night);
    const foodPerPersonDay = Number(dest.food_cost_per_person_day);
    const localFeesPerPerson = Number(dest.local_fees_per_person);
    const effectiveBudget = input.budget || 15000;

    const budgetEval = calculateBudgetFeasibility({
      budget: effectiveBudget,
      travelers,
      days: input.days,
      roomsNeeded: input.rooms,
      oneWayFarePerPerson: selectedTransport.fare_per_person,
      hotelCostPerRoomNight: hotelRatePerNight,
      foodCostPerPersonDay: foodPerPersonDay,
      localFeesPerPerson,
    });

    const monthCond = dest.monthly_conditions.find((m) => m.month_no === travelMonth);

    const itinerary = await this.aiService.generateItinerary({
      destinationName: dest.name,
      district: dest.district,
      division: dest.division?.name || '',
      description: dest.description,
      days: input.days,
      usableHours: input.usable_hours,
      startingCity,
      travelers,
      budget: effectiveBudget,
      transportMode: selectedTransport.mode,
      oneWayFare: selectedTransport.fare_per_person,
      transitHours: selectedTransport.travel_hours,
      hotelRatePerNight,
      foodPerPersonDay,
      roomsNeeded: budgetEval.cost_breakdown.rooms_needed,
      nights: budgetEval.cost_breakdown.nights,
      weatherRating: monthCond?.weather_rating ?? 4,
      weatherNote: monthCond?.weather_note ?? null,
      crowdLevel: monthCond?.crowd_level ?? 'Medium',
      mainTerminalName: dest.main_terminal_name,
      localTransportNote: dest.local_transport_note,
      foodSpots: dest.food_spots.map((f) => ({
        spot_name: f.spot_name,
        famous_dishes: f.famous_dishes,
        meal_type: f.meal_type,
        avg_cost_bdt: f.avg_cost_bdt,
        short_note: f.short_note,
      })),
      stayAreas: dest.stay_areas.map((s) => ({
        area_name: s.area_name,
        budget_tier: s.budget_tier,
        avg_room_rate_bdt: s.avg_room_rate_bdt,
        why_stay_here: s.why_stay_here,
      })),
      attractions: dest.attractions.map((a) => ({
        name: a.name,
        description: a.description,
        est_hours: Number(a.est_hours),
      })),
    });

    return {
      destination_id: dest.destination_id,
      destination_name: dest.name,
      total_days: input.days,
      usable_hours: input.usable_hours,
      logistics: {
        starting_city: startingCity,
        transport_mode: selectedTransport.mode,
        one_way_fare: selectedTransport.fare_per_person,
        transit_hours: selectedTransport.travel_hours,
        main_terminal_name: dest.main_terminal_name,
        local_transport_note: dest.local_transport_note,
        hotel_rate_per_night: hotelRatePerNight,
        food_per_person_day: foodPerPersonDay,
        local_fees_per_person: localFeesPerPerson,
        food_spots: dest.food_spots,
        stay_areas: dest.stay_areas,
        cost_breakdown: budgetEval.cost_breakdown,
        feasibility_status: budgetEval.feasibility_status,
        weather_rating: monthCond?.weather_rating ?? 4,
        weather_note: monthCond?.weather_note ?? null,
        crowd_level: monthCond?.crowd_level ?? 'Medium',
      },
      ...itinerary,
    };
  }
}

@Controller('itineraries')
export class ItinerariesController {
  constructor(private readonly itinerariesService: ItinerariesService) {}

  @Post('generate')
  @Throttle({ default: { limit: 25, ttl: 60000 } })
  @UsePipes(new ZodValidationPipe(GenerateItinerarySchema))
  generate(@Body() body: z.infer<typeof GenerateItinerarySchema>) {
    return this.itinerariesService.generate(body);
  }
}

@Module({
  controllers: [ItinerariesController],
  providers: [ItinerariesService],
})
export class ItinerariesModule {}
