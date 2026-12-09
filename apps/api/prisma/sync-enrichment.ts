import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as XLSX from 'xlsx';
import { DESTINATION_ENRICHMENT } from './enrichment-data';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const prisma = new PrismaClient();

function parseAttractionsList(raw: string): Array<{ name: string; est_hours: number }> {
  return String(raw || '')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((entry) => {
      const m = entry.match(/^(.*?)\s*\((\d+(?:\.\d+)?)\s*h\)\s*$/i);
      if (m) {
        return {
          name: m[1].trim(),
          est_hours: Number(m[2]) || 2,
        };
      }
      return { name: entry, est_hours: 2 };
    });
}

async function main() {
  const singleSheetPath = path.resolve(__dirname, '../../../VROMON_64_Districts_SingleSheet.xlsx');
  if (!fs.existsSync(singleSheetPath)) {
    throw new Error(`Missing ${singleSheetPath}`);
  }

  const wb = XLSX.readFile(singleSheetPath);
  const ws = wb.Sheets['Master'];
  const rows = XLSX.utils.sheet_to_json<Record<string, any>>(ws);

  // 1. Add formatted food_spots and stay_areas columns back into SingleSheet.xlsx
  const enrichedExcelRows = rows.map((row) => {
    const name = String(row.destination_name).trim();
    const enrich = DESTINATION_ENRICHMENT[name];
    if (!enrich) return row;

    return {
      ...row,
      food_spots: enrich.food_spots
        .map(
          (f) =>
            `${f.spot_name}: ${f.famous_dishes} [${f.meal_type}, ~৳${f.avg_cost_bdt}]`,
        )
        .join('; '),
      stay_areas: enrich.stay_areas
        .map(
          (s) =>
            `${s.area_name} (${s.budget_tier}, ~৳${s.avg_room_rate_bdt}/night) - ${s.why_stay_here}`,
        )
        .join('; '),
    };
  });

  const newSheet = XLSX.utils.json_to_sheet(enrichedExcelRows);
  wb.Sheets['Master'] = newSheet;
  XLSX.writeFile(wb, singleSheetPath);
  console.log(`Updated ${singleSheetPath} with food_spots & stay_areas for ${enrichedExcelRows.length} rows.`);

  // 2. Sync all 70 destinations in Neon PostgreSQL
  const singleRowByName = new Map<string, Record<string, any>>();
  for (const r of rows) {
    singleRowByName.set(String(r.destination_name).trim(), r);
  }

  const dbDestinations = await prisma.destination.findMany({
    include: { division: true, attractions: true },
  });

  let updatedCount = 0;
  let totalAttractions = 0;
  let totalFoodSpots = 0;
  let totalStayAreas = 0;

  for (const dest of dbDestinations) {
    const row = singleRowByName.get(dest.name);
    const enrich = DESTINATION_ENRICHMENT[dest.name];

    const terminalName =
      row?.main_terminal_name
        ? String(row.main_terminal_name).trim()
        : enrich?.main_terminal_name || dest.main_terminal_name;
    const localNote =
      row?.local_transport_note
        ? String(row.local_transport_note).trim()
        : enrich?.local_transport_note || dest.local_transport_note;

    await prisma.destination.update({
      where: { destination_id: dest.destination_id },
      data: {
        main_terminal_name: terminalName || null,
        local_transport_note: localNote || null,
      },
    });

    // Merge existing attraction descriptions so rich descriptions are preserved
    const existingDescMap = new Map<string, string | null>();
    for (const a of dest.attractions) {
      existingDescMap.set(a.name.toLowerCase(), a.description);
    }

    if (row?.top_attractions) {
      const parsed = parseAttractionsList(row.top_attractions);
      if (parsed.length > 0) {
        await prisma.attraction.deleteMany({
          where: { destination_id: dest.destination_id },
        });
        await prisma.attraction.createMany({
          data: parsed.map((a) => ({
            destination_id: dest.destination_id,
            name: a.name,
            description:
              existingDescMap.get(a.name.toLowerCase()) ||
              `Notable landmark and local highlight in ${dest.district} District (${dest.division.name} Division).`,
            est_hours: a.est_hours,
          })),
        });
        totalAttractions += parsed.length;
      }
    } else if (enrich?.extra_attractions?.length) {
      for (const extra of enrich.extra_attractions) {
        const exists = await prisma.attraction.findFirst({
          where: { destination_id: dest.destination_id, name: extra.name },
        });
        if (!exists) {
          await prisma.attraction.create({
            data: {
              destination_id: dest.destination_id,
              name: extra.name,
              description: extra.description,
              est_hours: extra.est_hours,
            },
          });
        }
      }
      const countNow = await prisma.attraction.count({
        where: { destination_id: dest.destination_id },
      });
      totalAttractions += countNow;
    } else {
      totalAttractions += dest.attractions.length;
    }

    if (enrich) {
      await prisma.food_spot.deleteMany({
        where: { destination_id: dest.destination_id },
      });
      await prisma.food_spot.createMany({
        data: enrich.food_spots.map((f) => ({
          destination_id: dest.destination_id,
          spot_name: f.spot_name,
          famous_dishes: f.famous_dishes,
          meal_type: f.meal_type,
          avg_cost_bdt: f.avg_cost_bdt,
          short_note: f.short_note,
        })),
      });
      totalFoodSpots += enrich.food_spots.length;

      await prisma.stay_area.deleteMany({
        where: { destination_id: dest.destination_id },
      });
      await prisma.stay_area.createMany({
        data: enrich.stay_areas.map((s) => ({
          destination_id: dest.destination_id,
          area_name: s.area_name,
          budget_tier: s.budget_tier,
          avg_room_rate_bdt: s.avg_room_rate_bdt,
          why_stay_here: s.why_stay_here,
        })),
      });
      totalStayAreas += enrich.stay_areas.length;
    }

    updatedCount++;
  }

  await prisma.import_log.create({
    data: {
      file_name: 'VROMON_64_Districts_SingleSheet.xlsx',
      records_read: dbDestinations.length,
      loaded: updatedCount,
      failed: 0,
      status: 'Success',
    },
  });

  console.log(
    `Enrichment synced: ${updatedCount} destinations, ${totalAttractions} attractions, ${totalFoodSpots} food spots, ${totalStayAreas} stay areas.`,
  );
}

main()
  .catch((err) => {
    console.error('Enrichment sync failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
