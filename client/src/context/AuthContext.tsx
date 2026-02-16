import React, { createContext, useContext, useState, useEffect } from 'react';
import { setAuthToken } from '../services/api';

export const Role = {
    ADMIN: 'ADMIN',
    STAFF: 'STAFF'
} as const;

export type Role = typeof Role[keyof typeof Role];

interface User {
    _id: string;
    name: string;
    email: string;
    role: Role;
    isActive?: boolean;
}

interface AuthContextType {
    user: User | null;
    role: string | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    login: (token: string, user: User) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // Initial state derived from localStorage to support "3-state" flow immediately
    const [user, setUser] = useState<User | null>(() => {
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        if (storedUser && token) {
            try {
                setAuthToken(token); // Ensure axios has token immediately
                return JSON.parse(storedUser);
            } catch {
                return null;
            }
        }
        return null;
    });

    // Loading is effectively false after initial mount because we read from localStorage synchronously
    // But we keep it stateful if we want to add verifyToken API call later
    const [isLoading] = useState(false);

    useEffect(() => {
        // Optional: Verify token with backend here if needed
        // For now, we trust localStorage until 401 interceptor catches us
    }, []);

    const login = (token: string, userData: User) => {
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(userData));
        setAuthToken(token);
        setUser(userData);
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setAuthToken('');
        setUser(null);
    };

    const value = {
        user,
        role: user?.role || null,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
