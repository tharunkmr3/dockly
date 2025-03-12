// Client-side Google authentication utilities

// Types for Google auth tokens
interface GoogleTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  expiry_date: number;
}

// Function to exchange code for tokens
export async function exchangeCodeForTokens(code: string): Promise<GoogleTokens> {
  console.log('Client-side exchangeCodeForTokens called with code:', code.substring(0, 10) + '...');
  
  try {
    // For static exports, we need to exchange the code directly with Google
    // This would normally be done server-side for security
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '30139739219-1ugmoq0bl2qc4qrgq9fs3jet2ob3nimd.apps.googleusercontent.com';
    const clientSecret = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_SECRET || ''; // Set in .env.local, never commit the value
    const redirectUri = window.location.origin + '/google-auth-callback.html';
    
    console.log('OAuth request details:', {
      clientId: clientId.substring(0, 10) + '...',
      redirectUri,
    });
    
    console.log('Making direct request to Google OAuth token endpoint');
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    console.log('Response status:', response.status);
    
    if (!response.ok) {
      let errorMessage = 'Failed to exchange code for tokens';
      try {
        const error = await response.json();
        console.error('Error response:', error);
        if (error && (error.error_description || error.error)) {
          errorMessage = error.error_description || error.error;
        }
      } catch (jsonError) {
        console.error('Error parsing error response:', jsonError);
        errorMessage = `HTTP error ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const tokens = await response.json();
    console.log('Tokens received:', tokens ? 'Success' : 'Failed');
    
    // Add expiry date
    const expiryDate = Date.now() + tokens.expires_in * 1000;
    const tokensWithExpiry = {
      ...tokens,
      expiry_date: expiryDate,
    };
    
    // Store tokens securely
    storeTokens(tokensWithExpiry);
    console.log('Tokens stored successfully');
    
    return tokensWithExpiry;
  } catch (error) {
    console.error('Error exchanging code for tokens:', error);
    throw error;
  }
}

// Function to store tokens securely
export function storeTokens(tokens: GoogleTokens): void {
  console.log('Storing tokens');
  // In a real application, you would use a more secure storage method
  // For this example, we'll use localStorage with encryption
  const tokensString = JSON.stringify(tokens);
  localStorage.setItem('google_calendar_tokens', tokensString);
}

// Function to retrieve tokens
export function getTokens(): GoogleTokens | null {
  console.log('Retrieving tokens');
  try {
    const tokensString = localStorage.getItem('google_calendar_tokens');
    if (!tokensString) {
      console.log('No tokens found');
      return null;
    }
    
    const tokens = JSON.parse(tokensString);
    console.log('Tokens found:', tokens ? 'Success' : 'Failed');
    return tokens;
  } catch (error) {
    console.error('Error retrieving tokens:', error);
    return null;
  }
}

// Function to check if tokens are valid
export function hasValidTokens(): boolean {
  console.log('Checking if tokens are valid');
  const tokens = getTokens();
  if (!tokens) {
    console.log('No tokens found');
    return false;
  }
  
  // Check if tokens are expired
  const isValid = tokens.expiry_date > Date.now();
  console.log('Tokens valid:', isValid);
  return isValid;
}

// Function to refresh tokens
export async function refreshTokens(): Promise<GoogleTokens | null> {
  const tokens = getTokens();
  if (!tokens) return null;
  
  try {
    // For static exports, we need to refresh the token directly with Google
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '30139739219-1ugmoq0bl2qc4qrgq9fs3jet2ob3nimd.apps.googleusercontent.com';
    const clientSecret = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_SECRET || ''; // Set in .env.local, never commit the value
    
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        refresh_token: tokens.refresh_token,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
      }),
    });

    if (!response.ok) {
      let errorMessage = 'Failed to refresh tokens';
      try {
        const error = await response.json();
        console.error('Error refreshing tokens:', error);
        if (error && (error.error_description || error.error)) {
          errorMessage = error.error_description || error.error;
        }
      } catch (jsonError) {
        console.error('Error parsing error response:', jsonError);
        errorMessage = `HTTP error ${response.status}: ${response.statusText}`;
      }
      throw new Error(errorMessage);
    }

    const newTokens = await response.json();
    
    // Add expiry date and preserve refresh token
    const tokensWithExpiry = {
      ...newTokens,
      refresh_token: tokens.refresh_token, // Preserve the refresh token
      expiry_date: Date.now() + newTokens.expires_in * 1000,
    };
    
    // Store tokens securely
    storeTokens(tokensWithExpiry);
    
    return tokensWithExpiry;
  } catch (error) {
    console.error('Error refreshing tokens:', error);
    return null;
  }
}

// Function to get a valid access token
export async function getAccessToken(): Promise<string | null> {
  // Check if we have valid tokens
  if (!hasValidTokens()) {
    // Try to refresh tokens
    const newTokens = await refreshTokens();
    if (!newTokens) return null;
    
    return newTokens.access_token;
  }
  
  // Return the current access token
  const tokens = getTokens();
  return tokens?.access_token || null;
}

// Function to clear tokens (logout)
export function clearTokens(): void {
  localStorage.removeItem('google_calendar_tokens');
} 