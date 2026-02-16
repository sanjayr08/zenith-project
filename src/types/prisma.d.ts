// This file provides temporary type definitions for Prisma until 'prisma generate' is run successfully in the local environment.

declare module '@prisma/client' {
    export class PrismaClient {
        $connect(): Promise<void>;
        $disconnect(): Promise<void>;
        $transaction<T>(fn: (tx: PrismaTransaction) => Promise<T>): Promise<T>;
        $queryRaw<T = any>(query: TemplateStringsArray | string, ...values: any[]): Promise<T>;
        user: any;
        supplier: any;
        drugMaster: any;
        inventoryBatch: any;
        salesTransaction: any;
        salesItem: any;
        inventoryMovement: any;
    }

    export type PrismaTransaction = {
        user: any;
        supplier: any;
        drugMaster: any;
        inventoryBatch: any;
        salesTransaction: any;
        salesItem: any;
        inventoryMovement: any;
    }

    export enum Role {
        ADMIN = 'ADMIN',
        PHARMACIST = 'PHARMACIST',
        INVENTORY_MANAGER = 'INVENTORY_MANAGER'
    }

    export enum MovementType {
        IN = 'IN',
        OUT = 'OUT',
        ADJUST = 'ADJUST'
    }

    export type User = {
        id: string;
        email: string;
        role: Role;
        password?: string;
    }
}
