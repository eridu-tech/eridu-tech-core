import { Client } from "basic-ftp";

import { callInvocable } from "@/utilities/impl/core/_module-exports.js";

import type { IResourceFactory } from "@/generic-pool/contracts/_module-exports.js";
import type { Invocable } from "@/utilities/impl/core/_module-exports.js";
import type { AccessOptions, ClientOptions } from "basic-ftp";
import type { Promisable } from "type-fest";

/**
 * Base settings used to create FTP clients. Shared by {@link FtpFactorySettings}.
 */
export type FtpFactorySettingsBase = {
    /**
     * Client-level options: `allowSeparateTransferHost` and `maxListingBytes`.
     */
    clientSettings?: Partial<ClientOptions>;

    /**
     * How the connection is opened and logged in: `host`, `port`, `user`,
     * `password`, `secure`, and `secureOptions`.
     */
    accessSettings?: AccessOptions;

    /**
     * Socket timeout in milliseconds. Use `0` for no timeout.
     *
     * @default 30000
     */
    timeout?: number;
};

/**
 * Settings for `FtpFactory`.
 */
export type FtpFactorySettings = FtpFactorySettingsBase & {
    /**
     * Creates and connects the FTP client used by the resource factory.
     *
     * Receives the base settings without `clientFactory`. When omitted, a
     * `basic-ftp` client is created from `timeout` and `clientSettings`, then
     * logged in with `accessSettings`.
     *
     * @default
     * ```ts
     * async (settings: FtpFactorySettingsBase) => {
     *   const client = new Client(settings.timeout, settings.clientSettings);
     *   await client.access(settings.accessSettings);
     *   return client;
     * }
     * ```
     */
    clientFactory?: Invocable<[settings: FtpFactorySettingsBase], Promisable<Client>>;
};

/**
 * Resource factory that manages FTP client connections.
 *
 * `create` opens a client, upgrades it to TLS when configured, and logs in,
 * `validate` reports whether an existing client still responds, and `destroy`
 * closes the connection.
 */
export class FtpFactory implements IResourceFactory<Client> {
    readonly #settings: FtpFactorySettings;

    constructor(settings: FtpFactorySettings = {}) {
        this.#settings = settings;
    }

    static #defaultClientFactory = async (settings: FtpFactorySettingsBase): Promise<Client> => {
        const client = new Client(settings.timeout, settings.clientSettings);
        await client.access(settings.accessSettings);
        return client;
    };

    async create(): Promise<Client> {
        const { clientFactory = FtpFactory.#defaultClientFactory, ...settings } = this.#settings;
        return callInvocable(clientFactory, settings);
    }

    async destroy(client: Client): Promise<void> {
        const socket = client.ftp.socket;
        const isSocketClosed = socket.closed;
        client.close();
        if (isSocketClosed) {
            return;
        }
        await new Promise<void>((resolve) => {
            socket.once("close", () => {
                resolve();
            });
        });
    }

    async validate(client: Client): Promise<boolean> {
        if (client.closed) {
            return false;
        }
        try {
            await client.pwd();
            return true;
        } catch {
            return false;
        }
    }
}
