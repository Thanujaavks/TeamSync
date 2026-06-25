import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.API_URL ?? 'http://localhost:3000';

export async function POST(request: NextRequest) {
  try {
    const { email, password, remember } = await request.json();

    const res = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }

    const { user, accessToken, refreshToken } = data;
    const cookieStore = await cookies();

    // Refresh token lives in an httpOnly cookie — never reachable by client-side JS
    cookieStore.set('ts_refresh', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: remember ? 7 * 24 * 60 * 60 : undefined, // session cookie if not remembering
      path: '/',
    });

    // Return access token + user — client stores in React state (memory only)
    return NextResponse.json({ user, accessToken });
  } catch {
    return NextResponse.json({ statusCode: 500, error: 'Internal Server Error', message: 'Login failed' }, { status: 500 });
  }
}
