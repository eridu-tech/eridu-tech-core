import { PostgresEventBusAdapter } from "eridu-tech/event-bus/postgres-event-bus-adapter";
import { SuperJsonSerdeAdapter } from "eridu-tech/serde/super-json-serde-adapter";
import { Client } from "pg";

const serde = new SuperJsonSerdeAdapter();
const client = new Client({
    connectionString: "YOUR_POSTGRES_CONNECTION_STRING",
});
await client.connect();

export const postgresEventBusAdapter = new PostgresEventBusAdapter({
    client,
    serde,
    channelName: "eridu_tech_event_bus",
});
