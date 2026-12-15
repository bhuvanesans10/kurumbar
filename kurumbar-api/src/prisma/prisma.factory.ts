import { PrismaClient } from "src/prisma/generated/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { readReplicas } from "@prisma/extension-read-replicas";

export interface ManagedPrismaClients {
  primary: PrismaClient;
  replica?: PrismaClient;
  client: ReturnType<typeof createExtendedClient>;
}

function createExtendedClient(primary: PrismaClient, replica?: PrismaClient) {
  if (!replica) {
    return primary;
  }
  return primary.$extends(
    readReplicas({
      replicas: [replica],
    }),
  );
}

const PrismaFactory = (primaryUrl: string, replicaUrl?: string) => {
  const primary = new PrismaClient({
    adapter: new PrismaPg({ connectionString: primaryUrl }),
  });

  const replica =
    replicaUrl && replicaUrl !== primaryUrl
      ? new PrismaClient({
          adapter: new PrismaPg({ connectionString: replicaUrl }),
        })
      : undefined;

  const client = createExtendedClient(primary, replica);

  return Object.assign(client, {
    async onModuleInit(): Promise<void> {
      if (replica) {
        await Promise.all([primary.$connect(), replica.$connect()]);
      } else {
        await primary.$connect();
      }
    },
    async onApplicationShutdown(): Promise<void> {
      if (replica) {
        await Promise.all([primary.$disconnect(), replica.$disconnect()]);
      } else {
        await primary.$disconnect();
      }
    },
  });
};

export type ExtendedPrismaClientType = ReturnType<typeof PrismaFactory>;
export { PrismaFactory };
