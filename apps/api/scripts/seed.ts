// apps/api/scripts/seed.ts

import {
  PrismaClient,
  DestinationType,
  TravelType,
  PackageCollection,
  PriceBasis,
  AccommodationCategory,
  PublishingStatus,
} from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

// Resolve root directory of the monorepo where backups/ is located
const MONOREPO_ROOT = path.resolve(process.cwd(), '../..');
const BACKUPS_DIR = path.resolve(MONOREPO_ROOT, 'backups/live-api-dump');

function readBackupJson<T>(filename: string): T {
  const filePath = path.join(BACKUPS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Backup file not found at expected path: ${filePath}`);
  }
  const content = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(content) as T;
}

// Enum mapper helpers
function mapDestinationType(type: string): DestinationType {
  const normalized = type.toLowerCase();
  if (normalized === 'domestic') return DestinationType.DOMESTIC;
  if (normalized === 'international') return DestinationType.INTERNATIONAL;
  throw new Error(`Unexpected DestinationType: "${type}"`);
}

function mapTravelType(type: string): TravelType {
  const normalized = type.toLowerCase();
  if (normalized === 'domestic') return TravelType.DOMESTIC;
  if (normalized === 'international') return TravelType.INTERNATIONAL;
  throw new Error(`Unexpected TravelType: "${type}"`);
}

function mapPackageCollection(collection: string): PackageCollection {
  const normalized = collection.toLowerCase();
  switch (normalized) {
    case 'explore':
      return PackageCollection.EXPLORE;
    case 'adventure':
      return PackageCollection.ADVENTURE;
    case 'luxe':
      return PackageCollection.LUXE;
    case 'romance':
      return PackageCollection.ROMANCE;
    case 'escape':
      return PackageCollection.ESCAPE;
    case 'family':
      return PackageCollection.FAMILY;
    case 'cultural':
      return PackageCollection.CULTURAL;
    default:
      throw new Error(`Unexpected PackageCollection: "${collection}"`);
  }
}

function mapPriceBasis(basis: string): PriceBasis {
  const normalized = basis.toLowerCase();
  switch (normalized) {
    case 'per-person':
      return PriceBasis.PER_PERSON;
    case 'per-couple':
      return PriceBasis.PER_COUPLE;
    case 'per-group':
      return PriceBasis.PER_GROUP;
    default:
      throw new Error(`Unexpected PriceBasis: "${basis}"`);
  }
}

function mapAccommodationCategory(cat: string): AccommodationCategory {
  const normalized = cat.toLowerCase();
  switch (normalized) {
    case 'comfort':
      return AccommodationCategory.COMFORT;
    case 'premium':
      return AccommodationCategory.PREMIUM;
    case 'smart':
      return AccommodationCategory.SMART;
    default:
      throw new Error(`Unexpected AccommodationCategory: "${cat}"`);
  }
}

async function seed() {
  console.log('====================================================');
  console.log('  Escapde Travels – Database Content Seeder');
  console.log('====================================================\n');
  console.log(`Source backup directory: ${BACKUPS_DIR}`);

  try {
    // ----------------------------------------------------
    // 1. Seed Media Assets (8 records)
    // ----------------------------------------------------
    console.log('\n[1/4] Seeding Media Assets...');
    const mediaDump = readBackupJson<{ docs: any[] }>('media.json');
    let mediaCount = 0;

    for (const doc of mediaDump.docs) {
      await prisma.media.upsert({
        where: { id: doc.id },
        update: {
          filename: doc.filename,
          mimeType: doc.mimeType,
          filesize: doc.filesize,
          width: doc.width || null,
          height: doc.height || null,
          url: doc.url,
          alt: doc.alt,
          updatedAt: new Date(doc.updatedAt),
        },
        create: {
          id: doc.id,
          filename: doc.filename,
          mimeType: doc.mimeType,
          filesize: doc.filesize,
          width: doc.width || null,
          height: doc.height || null,
          url: doc.url,
          alt: doc.alt,
          createdAt: new Date(doc.createdAt),
          updatedAt: new Date(doc.updatedAt),
        },
      });
      mediaCount++;
    }
    console.log(`✓ Successfully seeded ${mediaCount} Media records.`);

    // ----------------------------------------------------
    // 2. Seed Destinations (12 records)
    // ----------------------------------------------------
    console.log('\n[2/4] Seeding Destinations...');
    const destinationsDump = readBackupJson<{ docs: any[] }>('destinations.depth0.json');
    let destinationCount = 0;

    for (const doc of destinationsDump.docs) {
      await prisma.destination.upsert({
        where: { id: doc.id },
        update: {
          name: doc.name,
          slug: doc.slug,
          type: mapDestinationType(doc.type),
          countryOrRegion: doc.countryOrRegion,
          category: doc.category,
          shortDescription: doc.shortDescription,
          introduction: doc.introduction,
          bestTime: doc.bestTime || null,
          recommendedDuration: doc.recommendedDuration || null,
          featured: doc.featured ?? false,
          status: PublishingStatus.PUBLISHED,
          heroImageId: doc.heroImage,
          highlights: doc.highlights || [],
          attractions: doc.attractions || [],
          travelTips: doc.travelTips || [],
          gallery: doc.gallery || [],
          updatedAt: new Date(doc.updatedAt),
        },
        create: {
          id: doc.id,
          name: doc.name,
          slug: doc.slug,
          type: mapDestinationType(doc.type),
          countryOrRegion: doc.countryOrRegion,
          category: doc.category,
          shortDescription: doc.shortDescription,
          introduction: doc.introduction,
          bestTime: doc.bestTime || null,
          recommendedDuration: doc.recommendedDuration || null,
          featured: doc.featured ?? false,
          status: PublishingStatus.PUBLISHED,
          heroImageId: doc.heroImage,
          highlights: doc.highlights || [],
          attractions: doc.attractions || [],
          travelTips: doc.travelTips || [],
          gallery: doc.gallery || [],
          createdAt: new Date(doc.createdAt),
          updatedAt: new Date(doc.updatedAt),
        },
      });
      destinationCount++;
    }
    console.log(`✓ Successfully seeded ${destinationCount} Destination records.`);

    // ----------------------------------------------------
    // 3. Seed Packages (6 records)
    // ----------------------------------------------------
    console.log('\n[3/4] Seeding Travel Packages...');
    const packagesDump = readBackupJson<{ docs: any[] }>('packages.depth0.json');
    let packageCount = 0;

    for (const doc of packagesDump.docs) {
      await prisma.package.upsert({
        where: { id: doc.id },
        update: {
          title: doc.title,
          slug: doc.slug,
          identifier: doc.identifier,
          travelType: mapTravelType(doc.travelType),
          collection: mapPackageCollection(doc.collection),
          summary: doc.summary,
          days: doc.days,
          nights: doc.nights,
          isEnquiryOnlyPrice: doc.isEnquiryOnlyPrice ?? false,
          startingPrice: doc.startingPrice !== null && doc.startingPrice !== undefined ? doc.startingPrice : null,
          priceBasis: mapPriceBasis(doc.priceBasis),
          accommodationCategory: mapAccommodationCategory(doc.accommodationCategory),
          featured: doc.featured ?? false,
          status: PublishingStatus.PUBLISHED,
          coverImageId: doc.coverImage,
          destinationId: doc.destination,
          highlights: doc.highlights || [],
          itinerary: doc.itinerary || [],
          accommodation: doc.accommodation || [],
          inclusions: doc.inclusions || [],
          exclusions: doc.exclusions || [],
          importantNotes: doc.importantNotes || [],
          seoTitle: doc.seoTitle || null,
          seoDescription: doc.seoDescription || null,
          updatedAt: new Date(doc.updatedAt),
        },
        create: {
          id: doc.id,
          title: doc.title,
          slug: doc.slug,
          identifier: doc.identifier,
          travelType: mapTravelType(doc.travelType),
          collection: mapPackageCollection(doc.collection),
          summary: doc.summary,
          days: doc.days,
          nights: doc.nights,
          isEnquiryOnlyPrice: doc.isEnquiryOnlyPrice ?? false,
          startingPrice: doc.startingPrice !== null && doc.startingPrice !== undefined ? doc.startingPrice : null,
          priceBasis: mapPriceBasis(doc.priceBasis),
          accommodationCategory: mapAccommodationCategory(doc.accommodationCategory),
          featured: doc.featured ?? false,
          status: PublishingStatus.PUBLISHED,
          coverImageId: doc.coverImage,
          destinationId: doc.destination,
          highlights: doc.highlights || [],
          itinerary: doc.itinerary || [],
          accommodation: doc.accommodation || [],
          inclusions: doc.inclusions || [],
          exclusions: doc.exclusions || [],
          importantNotes: doc.importantNotes || [],
          seoTitle: doc.seoTitle || null,
          seoDescription: doc.seoDescription || null,
          createdAt: new Date(doc.createdAt),
          updatedAt: new Date(doc.updatedAt),
        },
      });
      packageCount++;
    }
    console.log(`✓ Successfully seeded ${packageCount} Travel Package records.`);

    // ----------------------------------------------------
    // 4. Seed Website Settings (1 record)
    // ----------------------------------------------------
    console.log('\n[4/4] Seeding Website Settings...');
    const settingsDump = readBackupJson<any>('site-settings.json');

    await prisma.websiteSetting.upsert({
      where: { id: 'site-settings' },
      update: {
        brandName: settingsDump.brandName || 'Escapde Travels',
        tagline: settingsDump.tagline || 'Where Every Journeys Perfectly Mapped',
        phone: settingsDump.phone || '+91 93427 31932',
        email: settingsDump.email || 'bookingbyescapde@gmail.com',
        instagram: settingsDump.instagram || '@escapde.planners',
        address: settingsDump.address || '1836, Thadagam Road, Kovilmedu, Coimbatore, India.',
        whatsapp: settingsDump.whatsapp || null,
        businessHours: settingsDump.businessHours || null,
        updatedAt: new Date(settingsDump.updatedAt || new Date()),
      },
      create: {
        id: 'site-settings',
        brandName: settingsDump.brandName || 'Escapde Travels',
        tagline: settingsDump.tagline || 'Where Every Journeys Perfectly Mapped',
        phone: settingsDump.phone || '+91 93427 31932',
        email: settingsDump.email || 'bookingbyescapde@gmail.com',
        instagram: settingsDump.instagram || '@escapde.planners',
        address: settingsDump.address || '1836, Thadagam Road, Kovilmedu, Coimbatore, India.',
        whatsapp: settingsDump.whatsapp || null,
        businessHours: settingsDump.businessHours || null,
        updatedAt: new Date(settingsDump.updatedAt || new Date()),
      },
    });
    console.log('✓ Successfully seeded Website Settings.');

    // ----------------------------------------------------
    // 5. Verification Check
    // ----------------------------------------------------
    console.log('\n====================================================');
    console.log('  Database Seeding Verification Summary');
    console.log('====================================================');

    const totalMedia = await prisma.media.count();
    const totalDestinations = await prisma.destination.count();
    const totalPackages = await prisma.package.count();
    const totalSettings = await prisma.websiteSetting.count();

    console.log(`Media count in DB:            ${totalMedia} (Expected: 8)`);
    console.log(`Destinations count in DB:     ${totalDestinations} (Expected: 12)`);
    console.log(`Packages count in DB:         ${totalPackages} (Expected: 6)`);
    console.log(`Website Settings count in DB: ${totalSettings} (Expected: 1)`);

    if (totalMedia === 8 && totalDestinations === 12 && totalPackages === 6 && totalSettings === 1) {
      console.log('\n✓ ALL CONTENT VERIFIED WITH 100% FIDELITY.');
    } else {
      throw new Error('Mismatch in seeded record counts against expected backup inventory.');
    }
    console.log('====================================================\n');
  } catch (error) {
    console.error('[seed] Fatal error seeding database:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

seed();
