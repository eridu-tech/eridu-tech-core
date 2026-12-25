import { enhance } from "eridu-tech/middleware";

import { loggingMiddleware } from "./enhance-greeter.js";

class OrderService {
    place(orderId: string): string {
        return `placed ${orderId}`;
    }

    cancel(orderId: string): string {
        return `cancelled ${orderId}`;
    }

    get total(): number {
        return 0;
    }
}

const service = new OrderService();

// Wrap every method in a single call
enhance(service, loggingMiddleware());

service.place("order-1");
service.cancel("order-2");

// `total` is an accessor, so it is not wrapped
