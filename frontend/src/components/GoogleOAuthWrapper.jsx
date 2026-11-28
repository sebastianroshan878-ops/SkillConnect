import React from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';

export default function GoogleOAuthWrapper({ children }) {
  const customClientId = typeof window !== 'undefined' ? localStorage.getItem('skillconnect_google_client_id') : null;
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || customClientId || 'dummy-google-client-id.apps.googleusercontent.com';

  return (
    <GoogleOAuthProvider clientId={clientId}>
      {children}
    </GoogleOAuthProvider>
  );
}
