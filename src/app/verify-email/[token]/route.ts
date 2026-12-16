import { AuthError } from 'next-auth';
import { NextResponse, type NextRequest } from 'next/server';
import { signIn } from '@/auth';

type Props = {
  params: Promise<{
    token: string;
  }>;
};

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: Props) {
  const { token } = await params;

  try {
    await signIn('credentials', {
      verificationToken: token,
      redirectTo: '/resumes',
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.redirect(
        new URL('/login?error=verification', request.url)
      );
    }

    throw error;
  }

  return NextResponse.redirect(new URL('/resumes', request.url));
}
