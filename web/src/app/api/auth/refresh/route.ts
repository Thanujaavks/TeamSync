import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const API_URL = process.env.API_URL ?? 'http://localhost:3000';

export async function POST() {
  try {
    const cookieStore = await cookies();
    const refreshToken = cookieStore.get('ts_refresh')?.value;

    if (!refreshToken) {
      return NextResponse.json({ statusCode: 401, error: 'Unauthorized', message: 'No refresh token' }, { status: 401 });
    }

    // Exchange refresh token for a new access token
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!res.ok) {
      // Refresh token expired — clear the cookie
      cookieStore.delete('ts_refresh');
      return NextResponse.json({ statusCode: 401, error: 'Unauthorized', message: 'Session expired' }, { status: 401 });
    }

    const { accessToken } = await res.json();

    // Also fetch the user profile with the new access token
    const userRes = await fetch(`${API_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const user = userRes.ok ? await userRes.json() : null;

    return NextResponse.json({ accessToken, user });
  } catch {
    return NextResponse.json({ statusCode: 500, error: 'Internal Server Error', message: 'Refresh failed' }, { status: 500 });
  }
}
