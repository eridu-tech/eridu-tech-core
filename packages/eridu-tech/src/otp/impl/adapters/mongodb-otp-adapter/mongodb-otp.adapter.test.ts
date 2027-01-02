import { randomUUID } from "node:crypto";

import { MongoClient } from "mongodb";
import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vite-plus/test";

import { contextToken } from "@/execution-context/contracts/_module-exports.js";
import { AlsExecutionContextAdapter } from "@/execution-context/impl/adapters/als-execution-context-adapter/_module-exports.js";
import { ExecutionContext } from "@/execution-context/impl/core/_module-exports.js";
import { MongodbOtpAdapter } from "@/otp/impl/adapters/mongodb-otp-adapter/_module-exports.js";
import {
    createOtpAdapterCreateSettings,
    otpAdapterTestSuite,
} from "@/otp/impl/test-utilities/_module-exports.js";
import { MongodbServer } from "@/test-utilities/impl/core/_module.js";
import { TimeSpan } from "@/time-span/impl/core/_module-exports.js";
import { MongodbTransactionAdapter } from "@/transaction-context/impl/adapters/mongodb-transaction-adapter/_module-exports.js";
import { TransactionContext } from "@/transaction-context/impl/core/_module-exports.js";

import type { ITransactionData } from "@/transaction-context/impl/core/_module-exports.js";
import type { ClientSession, Db } from "mongodb";

const timeout = TimeSpan.fromMinutes(2);
describe("class: MongodbOtpAdapter", { tags: ["Mongodb", "Adapters", "Impl", "Otp"] }, () => {
    let client: MongoClient;
    const mongodbServer = new MongodbServer();
    let adapter: MongodbOtpAdapter;
    let database: Db;
    let collectionName: string;

    beforeAll(async () => {
        await mongodbServer.init();
        client = new MongoClient(mongodbServer.getSettings().url, {
            directConnection: true,
        });
        await client.connect();
    }, timeout.toMilliseconds());
    afterAll(async () => {
        await client.close();
        await mongodbServer.deInit();
    }, timeout.toMilliseconds());
    beforeEach(() => {
        database = client.db("database");
        collectionName = randomUUID();
        adapter = new MongodbOtpAdapter({
            database,
            collectionName,
        });
    });
    otpAdapterTestSuite({
        createAdapter: async () => {
            await adapter.init();
            return adapter;
        },
        test,
        beforeEach,
        expect,
        describe,
    });
    describe("method: init", () => {
        test("Should not throw error when called multiple times", async () => {
            await adapter.init();

            const promise = adapter.init();

            await expect(promise).resolves.toBeUndefined();
        });
    });
    describe("method: deInit:", () => {
        test("Should remove collection", async () => {
            await adapter.init();
            await adapter.deInit();

            const collections = await database.listCollections().toArray();

            const collection = collections.find(
                (collection_) => collection_.name === collectionName,
            );

            expect(collection).toBeUndefined();
        });
        test("Should not throw error when called multiple times", async () => {
            await adapter.init();
            await adapter.deInit();

            const promise = adapter.deInit();

            await expect(promise).resolves.toBeUndefined();
        });
        test("Should not throw error when called before init", async () => {
            const promise = adapter.deInit();

            await expect(promise).resolves.toBeUndefined();
        });
    });
    describe("Transaction tests:", () => {
        let trxAdapter: MongodbOtpAdapter;
        let trxCtx: TransactionContext<Db, ClientSession>;
        beforeEach(async () => {
            const executionContext = new ExecutionContext({
                adapter: new AlsExecutionContextAdapter(),
            });
            trxCtx = new TransactionContext({
                token: contextToken<ITransactionData<ClientSession>>("mongodb"),
                adapter: new MongodbTransactionAdapter({
                    database,
                    client,
                }),
                executionContext,
            });
            trxAdapter = new MongodbOtpAdapter({
                database: trxCtx,
                collectionName,
            });
            await trxAdapter.init();
        });
        test("Should not persist changes when the transaction fails", async () => {
            try {
                await trxCtx.run({
                    scope: async () => {
                        await trxAdapter.create(createOtpAdapterCreateSettings({ recipient: "a" }));
                        await trxAdapter.create(createOtpAdapterCreateSettings({ recipient: "b" }));
                        throw new Error("Transaction failure");
                    },
                });
            } catch {
                /* EMPTY */
            }

            const collection = trxCtx.client.collection(collectionName);

            const docs = await collection.find().toArray();
            expect(docs.length).toBe(0);
        });
        test("Should persist changes when the transaction succeeds", async () => {
            await trxCtx.run({
                scope: async () => {
                    await trxAdapter.create(createOtpAdapterCreateSettings({ recipient: "a" }));
                    await trxAdapter.create(createOtpAdapterCreateSettings({ recipient: "b" }));
                },
            });

            const collection = trxCtx.client.collection(collectionName);

            const docs = await collection.find().toArray();
            expect(docs.length).toBe(2);
        });
    });
});
