import "server-only";

import { db } from "@/server/db";

export async function getListingAnalytics(propertyId: string) {
  const [totalContacts, totalInquiries, totalSaves] = await Promise.all([
    db.contactView.count({ where: { propertyId } }),
    db.inquiry.count({ where: { propertyId } }),
    db.savedProperty.count({ where: { propertyId } }),
  ]);

  let totalViews = 0;
  let viewsPerDay: { date: string; count: number }[] = [];
  try {
    totalViews = await db.propertyView.count({ where: { propertyId } });
    viewsPerDay = await db.$queryRaw<{ date: string; count: number }[]>`
      SELECT DATE(created_at)::text AS date, COUNT(*)::int AS count
      FROM property_views
      WHERE property_id = ${propertyId}::uuid
        AND created_at >= NOW() - INTERVAL '30 days'
      GROUP BY DATE(created_at)
      ORDER BY date`;
  } catch {
    // property_views table may not exist until migration runs
  }

  return { totalViews, totalContacts, totalInquiries, totalSaves, viewsPerDay };
}

export async function getListerDashboardStats(userId: string) {
  const [totalContacts, totalInquiries] = await Promise.all([
    db.contactView.count({ where: { property: { listerId: userId } } }),
    db.inquiry.count({ where: { receiverId: userId } }),
  ]);

  let totalViews = 0;
  let topListings: { id: string; title: string; views: number; contacts: number; inquiries: number }[] = [];
  try {
    totalViews = await db.propertyView.count({
      where: { property: { listerId: userId } },
    });
    topListings = await db.$queryRaw`
      SELECT
        p.id,
        p.title,
        COALESCE(v.cnt, 0)::int  AS views,
        COALESCE(c.cnt, 0)::int  AS contacts,
        COALESCE(i.cnt, 0)::int  AS inquiries
      FROM properties p
      LEFT JOIN (
        SELECT property_id, COUNT(*) AS cnt
        FROM property_views
        GROUP BY property_id
      ) v ON v.property_id = p.id
      LEFT JOIN (
        SELECT property_id, COUNT(*) AS cnt
        FROM contact_views
        GROUP BY property_id
      ) c ON c.property_id = p.id
      LEFT JOIN (
        SELECT property_id, COUNT(*) AS cnt
        FROM inquiries
        GROUP BY property_id
      ) i ON i.property_id = p.id
      WHERE p.lister_id = ${userId}::uuid
      ORDER BY views DESC
      LIMIT 5`;
  } catch {
    // property_views table may not exist until migration runs
    topListings = await db.$queryRaw`
      SELECT
        p.id,
        p.title,
        0::int AS views,
        COALESCE(c.cnt, 0)::int AS contacts,
        COALESCE(i.cnt, 0)::int AS inquiries
      FROM properties p
      LEFT JOIN (
        SELECT property_id, COUNT(*) AS cnt
        FROM contact_views
        GROUP BY property_id
      ) c ON c.property_id = p.id
      LEFT JOIN (
        SELECT property_id, COUNT(*) AS cnt
        FROM inquiries
        GROUP BY property_id
      ) i ON i.property_id = p.id
      WHERE p.lister_id = ${userId}::uuid
      ORDER BY contacts DESC
      LIMIT 5`;
  }

  return { totalViews, totalContacts, totalInquiries, topListings };
}
