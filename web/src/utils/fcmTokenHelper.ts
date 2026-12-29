import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export async function saveFCMTokenToBackend(token: string) {
    try {
        const response = await api.post('/users/fcm-token', {
            fcm_token: token,
            device_type: 'web',
            timestamp: new Date().toISOString(),
        });
        console.log('✅ FCM Token saved to backend:', response.data);
        return response.data;
    } catch (error) {
        console.error('❌ Failed to save FCM token:', error);
        throw error;
    }
}
