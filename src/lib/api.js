import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api';

const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
    withCredentials: true
});

// Helper to get the token from localStorage and remove quotes if they exist.
const getToken = () => {
    const token = localStorage.getItem('authToken');
    return token ? token.replace(/^"(.*)"$/, '$1') : null;
};


// --- CORRECTED REQUEST INTERCEPTOR ---
api.interceptors.request.use(
    (config) => {
        // All requests except login require a token.
        if (!config.url.endsWith('/auth/login')) {
            const token = getToken();
            if (token) {
                // If the token exists, add it to the header.
                config.headers.Authorization = `Bearer ${token.trim()}`;
            } else {
                // If NO token exists for a protected route, it's an error.
                // Redirecting here is fine, but we should also reject the promise.
                console.error("No auth token found, redirecting to login.");
                window.location.href = '/login';
                return Promise.reject(new Error('No auth token available'));
            }
        }
        return config;
    },
    (error) => {
        // This will handle errors that occur before the request is even sent.
        return Promise.reject(error);
    }
);

// --- CORRECTED RESPONSE INTERCEPTOR ---
api.interceptors.response.use(
    // If the response is successful (2xx), just return it.
    (response) => response,

    // If the response has an error...
    (error) => {
        // Check if the error has a response object from the server.
        if (error.response) {
            // ✅ CRITICAL FIX: Only a 401 Unauthorized truly means the session is invalid.
            // A 403 Forbidden means the user is authenticated but not authorized for THIS action.
            // We should NOT log them out for a 403.
            if (error.response.status === 401) {
                console.error("Unauthorized (401). Session expired. Logging out.");
                localStorage.removeItem('authToken');
                localStorage.removeItem('user');
                window.location.href = '/login';
                // Return a rejected promise with a user-friendly message for this specific case.
                return Promise.reject(new Error('Your session has expired. Please log in again.'));
            }

            // For a 403, we can create a more specific error message without logging the user out.
            if (error.response.status === 403) {
                console.error("Forbidden (403). You do not have permission to perform this action.");
                // Reject the promise so the component's catch block can handle it.
                return Promise.reject(new Error('You do not have permission for this action.'));
            }
        }

        // For all other errors (e.g., 500, network error), just pass the error along.
        return Promise.reject(error);
    }
);


// =================================================================
// The rest of your exported functions (login, getUsers, etc.) remain unchanged.
// =================================================================
export const login = (credentials) => api.post('/auth/login', credentials);
export const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    window.location.href = '/login';
};
export const changePassword = (oldPassword, newPassword) => api.post('/users/change-password', { oldPassword, newPassword });
export const getUsers = (roleFilter = null) => api.get('/admin/users', { params: roleFilter ? { role: roleFilter } : {} });
export const searchUsers = (query, roleFilter = null) => api.get('/admin/users/search', { params: { search: query, ...(roleFilter && { role: roleFilter }) } });
export const getUserDetails = (userId) => api.get(`/admin/users/${userId}`);
export const updateUserDetails = (userId, userData) => api.put(`/admin/users/${userId}`, userData);
export const getClientAssignments = () => api.get('/admin/client-assignments');
export const getClientUsers = (clientId) => api.get(`/admin/clients/${clientId}/users`);
export const createClient = (clientData) => api.post('/admin/clients', clientData);
export const getAllClients = () => api.get('/admin/clients');
export const getClientDetails = (clientId) => api.get(`/admin/clients/${clientId}`);
export const createClientUser = (clientId, userData) => api.post(`/admin/clients/${clientId}/users`, userData);
export const createUser = (userData) => api.post('/admin/users', userData);
export const updateUser = (userId, userData) => api.put(`/admin/users/${userId}`, userData);
export const deleteUser = (userId) => api.delete(`/admin/users/${userId}`);
export const assignManagerToClient = (clientId, managerId) => {
    return api.post(`/admin/clients/${clientId}/assign-manager`, { managerId });
};
export const uploadCsvData = (file) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post('/ingestion/csv', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
};
export const getVisibleCampaigns = () => api.get('/analytics/campaigns');
export const getCampaignAnalyticsSummary = (campaignId) => api.get(`/analytics/campaigns/${campaignId}`);
export const getAllClientMetrics = () => {
    return api.get('/analytics/metrics/all-for-client');
};
export const createProposal = (proposalData) => api.post(`/budget/proposals`, proposalData);
export const getMyProposals = () => api.get('/budget/proposals');
export const acceptProposal = (proposalId) => api.post(`/budget/proposals/${proposalId}/accept`, {});
export const rejectProposal = (proposalId) => api.post(`/budget/proposals/${proposalId}/reject`, {});
export const getProposalsForManagerReview = () => api.get('/budget/proposals/pending-review');
export const addManagerSuggestion = (proposalId, suggestion) => api.put(`/budget/proposals/${proposalId}/suggestion`, { comment: suggestion });
export const startCampaign = (campaignId) => api.post(`/budget/campaigns/${campaignId}/start`, {});
export const getManagerData = () => api.get('/manager/profile');
export const getAssignedClients = () => api.get('/manager/clients');
export const getGenAIRecommendations = (userPrompt) => api.post('/genai/recommendations', { userPrompt });