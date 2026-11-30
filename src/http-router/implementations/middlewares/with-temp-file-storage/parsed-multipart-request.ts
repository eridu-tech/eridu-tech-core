/**
 * @module HttpRouter
 */

import { ParsedMultipartFormData } from "@/http-router/implementations/middlewares/with-temp-file-storage/parsed-multipart-form-data.js";

import type { MultipartKeyValue } from "@/http-router/implementations/middlewares/with-temp-file-storage/collect-multipart-fields.js";

/**
 * @internal
 */
export class ParsedMultipartRequest extends Request {
    readonly #multipartFields: Array<MultipartKeyValue>;

    constructor(request: Request, multipartFields: Array<MultipartKeyValue>) {
        // The source body has already been consumed by the multipart parser, so
        // copying the request object would throw. Only carry over the metadata.
        super(request.url, {
            method: request.method,
            headers: request.headers,
            signal: request.signal,
        });
        this.#multipartFields = multipartFields;
    }

    override formData = async (): Promise<FormData> => {
        return Promise.resolve(
            new ParsedMultipartFormData(this.#multipartFields),
        );
    };
}
