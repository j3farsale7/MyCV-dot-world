// src/app/api/auth/[...nextauth]/route.ts
import { handlers } from '@/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

export const { GET, POST } = handlers;