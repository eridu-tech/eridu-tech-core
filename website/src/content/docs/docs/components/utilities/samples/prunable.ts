import type { IAsyncPrunable, IPrunable } from "eridu-tech/utilities/contracts";

function pruneSync(target: IPrunable): void {
    target.removeAllExpired();
}

async function pruneAsync(target: IAsyncPrunable): Promise<void> {
    await target.removeAllExpired();
}
