import type { ISemaphoreFactory } from "@/semaphore/contracts/semaphore-factory.contract.js";

/**
 * The `ISemaphoreFactoryResolver` contract makes it easy to configure and switch between different {@link ISemaphoreFactory | `ISemaphoreFactory`} dynamically.
 */
export type ISemaphoreFactoryResolver<TAdapters extends string = string> = ISemaphoreFactory & {
    /**
     * The `use` method will throw an error if you provide it unregisted adapter.
     * If no default adapter is defined an error will be thrown by `use` method.
     * @throws {UnregisteredAdapterError}
     * @throws {DefaultAdapterNotDefinedError}
     */
    use(adapterName?: TAdapters): ISemaphoreFactory;
};
