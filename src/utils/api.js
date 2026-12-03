// Centralized API configuration & Admin Auth Session helpers for local & cloud deployments

const ADMIN_PIN_SESSION_KEY = 'ganpati_mandal_admin_pin_v1';

export const getApiUrl = (endpoint) => {
  // 1. Check for user-defined cloud backend URL in localStorage
  const customCloudUrl = typeof window !== 'undefined' 
    ? localStorage.getItem('ganpati_mandal_cloud_url') 
    : null;
    
  // 2. Check for Vite environment variable VITE_API_URL
  const envUrl = import.meta.env.VITE_API_URL;

  // 3. If hosted on Vercel or external domain, automatically fallback to live Render cloud server!
  const isVercelOrExternal = typeof window !== 'undefined' && 
    (window.location.hostname.includes('vercel.app') || window.location.hostname.includes('github.io'));
  const defaultCloudUrl = isVercelOrExternal ? 'https://mahadev-yuvak-mandal.onrender.com' : '';

  const base = customCloudUrl || envUrl || defaultCloudUrl || '';
  const cleanBase = base.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  return `${cleanBase}${cleanEndpoint}`;
};

export const getStoredAdminPin = () => {
  if (typeof window === 'undefined') return '';
  try {
    return sessionStorage.getItem(ADMIN_PIN_SESSION_KEY) || '';
  } catch {
    return '';
  }
};

export const setStoredAdminPin = (pin) => {
  if (typeof window === 'undefined') return;
  try {
    if (pin) {
      sessionStorage.setItem(ADMIN_PIN_SESSION_KEY, String(pin).trim());
    } else {
      sessionStorage.removeItem(ADMIN_PIN_SESSION_KEY);
    }
  } catch {
    // Ignore storage errors
  }
};

export const clearStoredAdminPin = () => {
  setStoredAdminPin('');
};

export const getAdminHeaders = () => {
  const pin = getStoredAdminPin();
  return pin ? { 'x-admin-pin': pin } : {};
};

export const verifyAdminPin = async (pin, fallbackPin = '1020') => {
  const cleanPin = String(pin || '').trim();
  if (!cleanPin) return false;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(getApiUrl('/api/admin/verify'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: cleanPin }),
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data.valid) {
        setStoredAdminPin(cleanPin);
        return true;
      }
      return false;
    }
    if (res.status === 401 || res.status === 403) {
      return false;
    }
  } catch {
    // Fallback when offline or server unreachable
  }

  const stored = getStoredAdminPin();
  const validFallback = String(stored || fallbackPin || '1020').trim();
  if (cleanPin === validFallback) {
    setStoredAdminPin(cleanPin);
    return true;
  }
  return false;
};
