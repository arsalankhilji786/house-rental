import "server-only";

import { db } from "@/server/db";

export async function getListingAnalytics(propertyId: string) {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [totalViews, totalContacts, totalInquiries, totalSaves, viewsPerDay] =
    await Promise.all([
      db.propertyView.count({ where: { propertyId } }),
      db.contactView.count({ where: { propertyId } }),
      db.inquiry.count({ where: { propertyId } }),
      db.savedProperty.count({ where: { propertyId } }),
      db.$queryRaw<{ date: string; count: number }[]>`
        SELECT DATE(created_at)::text AS date, COUNT(*)::int AS count
        FROM property_views
        WHERE property_id = ${propertyId}::uuid
          AND created_at >= NOW() - INTERVAL '30 days'
        GROUP BY DATE(created_at)
        ORDER BY date`,
    ]);

  return { totalViews, totalContacts, totalInquiries, totalSaves, viewsPerDay };
}

export async function getListerDashboardStats(userId: string) {
  const [totalViews, totalContacts, totalInquiries, topListingsRaw] =
    await Promise.all([
      db.propertyView.count({
        where: { property: { listerId: userId } },
      }),
      db.contactView.count({
        where: { property: { listerId: userId } },
      }),
      db.inquiry.count({ where: { receiverId: userId } }),
      db.$queryRaw<
        { id: string; title: string; views: number; contacts: number; inquiries: number }[]
      >`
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
        LIMIT 5`,
    ]);

  return { totalViews, totalContacts, totalInquiries, topListings: topListingsRaw };
}
