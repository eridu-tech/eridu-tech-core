export interface OgMetadata {
    title?: string;
    description?: string;
    routePath: string;
    frontMatter?: Record<string, unknown>;
    contentTitle?: string;
    category?: string;
    permalink?: string;
    editUrl?: string;
    tags?: Array<{ label: string; permalink: string }>;
    [key: string]: unknown;
}

export interface OgGeneratorParams {
    metadata: OgMetadata;
    assetsDir: string;
}

export type OgGenerator = (params: OgGeneratorParams) => Promise<Buffer> | Buffer;

export interface PluginOptions {
    ogGenerator?: OgGenerator;
    assetsDir?: string;
    outputDir?: string;
    exclude?: string[];
}
