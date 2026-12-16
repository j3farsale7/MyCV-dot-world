import { NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';
import { isAdmin } from '@/lib/adminAuth';
import { auth } from '@/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });

  const db = await getMongoDb();
  const session = await auth();

  // ── SELF-HEARTBEAT: The admin fetching stats is always active ──
  if (session?.user?.id) {
    db.collection('passwordUsers')
      .updateOne(
        { id: session.user.id },
        { $set: { lastActiveAt: new Date().toISOString() } }
      )
      .catch(() => {});
  }

  const totalUsers = await db.collection('passwordUsers').countDocuments();
  const totalResumes = await db.collection('resumes').countDocuments();

  // Count users active in the last 1 hour (and not signed out)
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const activeSessions = await db.collection('passwordUsers').countDocuments({
    lastActiveAt: { 
      $gte: oneHourAgo.toISOString(),
      $ne: null  // Exclude users who signed out
    }
  });

  return NextResponse.json({ totalUsers, totalResumes, activeSessions });
}