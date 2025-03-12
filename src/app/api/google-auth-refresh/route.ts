import { NextResponse } from 'next/server';
import { refreshAccessToken } from '@/lib/services/google-calendar';

export async function POST(request: Request) {
  try {
    const { refresh_token } = await request.json();
    
    if (!refresh_token) {
      return NextResponse.json({ error: 'Refresh token is required' }, { status: 400 });
    }
    
    // Refresh the access token
    const tokens = await refreshAccessToken(refresh_token);
    
    // Return the new tokens to the client
    return NextResponse.json(tokens);
  } catch (error) {
    console.error('Error refreshing access token:', error);
    return NextResponse.json(
      { error: 'Failed to refresh access token' },
      { status: 500 }
    );
  }
} 