/**
 * Raw file imports handled by Vite's `?raw` import suffix.
 * The module's default export is the file's original text.
 */
declare module "*?raw" {
    const content: string;
    export default content;
}
