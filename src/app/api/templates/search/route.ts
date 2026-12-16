import { NextResponse } from 'next/server';
import {
  searchResumeTemplateSummaries,
  type TemplateSearchScope,
} from '@/lib/templateSearch';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function readNumberParam(value: string | null, fallback: number) {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readScopeParam(value: string | null): TemplateSearchScope {
  if (value === 'title' || value === 'sections' || value === 'content' || value === 'all') {
    return value;
  }
  return 'all';
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = url.searchParams.get('q') ?? '';
  const skip = readNumberParam(url.searchParams.get('skip'), 0);
  const limit = readNumberParam(url.searchParams.get('limit'), 10);
  const scope = readScopeParam(url.searchParams.get('scope'));

  const result = await searchResumeTemplateSummaries({
    query,
    skip,
    limit,
    scope,
  });

  return NextResponse.json(result);
}