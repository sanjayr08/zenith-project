import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';

const SocketContext = createContext<Socket | null>(null);

export const useSocket = () => {
    return useContext(SocketContext);
};

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [socket, setSocket] = useState<Socket | null>(null);

    useEffect(() => {
        // Connect to backend
        const newSocket = io('http://localhost:5000', {
            transports: ['websocket'], // Force websocket
        });

        newSocket.on('connect', () => {
            console.log('✅ Connected to WebSocket');
        });

        newSocket.on('stock:low', (data: any) => {
            toast.warning(`Low Stock Alert: ${data.drugName}`, {
                description: `Only ${data.remaining} units remaining!`,
                duration: 5000,
            });
        });

        newSocket.on('inventory:updated', () => {
            toast.success('Inventory Updated', { description: 'New batch received.' });
        });

        setSocket(newSocket);

        return () => {
            newSocket.disconnect();
        };
    }, []);

    return (
        <SocketContext.Provider value={socket}>
            {children}
        </SocketContext.Provider>
    );
};
