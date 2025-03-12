import { NextResponse } from 'next/server';
import { exchangeCodeForTokens } from '@/lib/services/google-calendar';

export async function POST(request: Request) {
  console.log('Token exchange endpoint called');
  
  try {
    const body = await request.json();
    const { code } = body;
    
    console.log('Code received:', code ? 'Present' : 'Not present');
    
    if (!code) {
      console.log('No code provided');
      return NextResponse.json({ error: 'Authorization code is required' }, { status: 400 });
    }
    
    console.log('Exchanging code for tokens');
    // Exchange the code for tokens
    const tokens = await exchangeCodeForTokens(code);
    
    console.log('Tokens received:', tokens ? 'Success' : 'Failed');
    // Return the tokens to the client
    return NextResponse.json(tokens);
  } catch (error) {
    console.error('Error exchanging code for tokens:', error);
    return NextResponse.json(
      { error: 'Failed to exchange code for tokens' },
      { status: 500 }
    );
  }
} 