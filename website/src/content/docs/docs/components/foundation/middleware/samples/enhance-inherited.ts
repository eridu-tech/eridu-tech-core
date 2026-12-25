import { enhance } from "eridu-tech/middleware";

import { loggingMiddleware } from "./enhance-greeter.js";

class Repository {
    static #instances = 0;

    static count(): number {
        return Repository.#instances;
    }

    find(id: string): string {
        return `found ${id}`;
    }
}

class UserRepository extends Repository {
    static register(): string {
        return "registered";
    }

    save(user: string): string {
        return `saved ${user}`;
    }
}

// Static methods: `register` and the inherited `count`
enhance(UserRepository, loggingMiddleware());

// Instance methods: `save` and the inherited `find`
const repository = new UserRepository();
enhance(repository, loggingMiddleware());

UserRepository.register();
UserRepository.count();

repository.save("Alice");
repository.find("1");
