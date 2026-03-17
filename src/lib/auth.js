// src/lib/auth.js

export const getUser = () => {
    try {
        const userString = localStorage.getItem('user');
        if (userString) {
            return JSON.parse(userString);
        }
        return null;
    } catch (error) {
        console.error("Failed to parse user from localStorage", error);
        return null;
    }
};

export const getRole = () => {
    const user = getUser();
    // The role is stored inside the 'roles' array in your JWT payload
    // e.g., roles: ["ROLE_CLIENT"]
    if (user && user.roles && user.roles.length > 0) {
        // Return the first role, removing the "ROLE_" prefix for easier comparison
        return user.roles[0].replace('ROLE_', '');
    }
    return null;
};