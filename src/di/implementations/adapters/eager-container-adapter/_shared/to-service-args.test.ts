/**
 * @module DI
 */

import { describe, expect, test } from "vitest";

import { diToken } from "@/di/contracts/_module-exports.js";
import { DiTokenMap } from "@/di/implementations/adapters/eager-container-adapter/_shared/di-token-map.js";
import { toServiceArgs } from "@/di/implementations/adapters/eager-container-adapter/_shared/to-service-args.js";

import type { DiToken } from "@/di/contracts/_module-exports.js";

describe(
    "function: toServiceArgs",
    {
        tags: ["Memory", "Adapters", "Di"],
    },
    () => {
        test("Should return an empty object when there are no dependency tokens", () => {
            const values = new DiTokenMap<DiToken, unknown>();

            expect(toServiceArgs({}, values)).toEqual({});
        });

        test("Should map argument names to the values of their dependency tokens", () => {
            const numberToken = diToken<number>("number");
            const stringToken = diToken<string>("string");
            const values = new DiTokenMap<DiToken, unknown>([
                [numberToken, 42],
                [stringToken, "value"],
            ]);

            expect(
                toServiceArgs(
                    { first: numberToken, second: stringToken },
                    values,
                ),
            ).toEqual({ first: 42, second: "value" });
        });

        test("Should use dependency keys as argument names", () => {
            const token = diToken<string>("tokenLabel");
            const values = new DiTokenMap<DiToken, unknown>([[token, "value"]]);

            expect(toServiceArgs({ service: token }, values)).toEqual({
                service: "value",
            });
        });

        test("Should include undefined for a missing token", () => {
            const values = new DiTokenMap<DiToken, unknown>([]);

            expect(
                toServiceArgs({ missing: diToken<string>("missing") }, values),
            ).toEqual({ missing: undefined });
        });

        test("Should keep falsy values", () => {
            const zeroToken = diToken<number>("zero");
            const emptyToken = diToken<string>("empty");
            const nullToken = diToken<null>("null");
            const falseToken = diToken<boolean>("false");
            const values = new DiTokenMap<DiToken, unknown>([
                [zeroToken, 0],
                [emptyToken, ""],
                [nullToken, null],
                [falseToken, false],
            ]);

            expect(
                toServiceArgs(
                    {
                        zero: zeroToken,
                        empty: emptyToken,
                        nil: nullToken,
                        flag: falseToken,
                    },
                    values,
                ),
            ).toEqual({ zero: 0, empty: "", nil: null, flag: false });
        });

        test("Should match tokens by identity", () => {
            const dependencyToken = diToken<string>("sameLabel");
            const values = new DiTokenMap<DiToken, unknown>([
                [diToken<string>("sameLabel"), "value"],
            ]);

            expect(toServiceArgs({ dep: dependencyToken }, values)).toEqual({
                dep: undefined,
            });
        });

        test("Should ignore values not referenced by dependency tokens", () => {
            const dependencyToken = diToken<string>("dep");
            const extraToken = diToken<string>("extra");
            const values = new DiTokenMap<DiToken, unknown>([
                [dependencyToken, "depValue"],
                [extraToken, "extraValue"],
            ]);

            expect(toServiceArgs({ dep: dependencyToken }, values)).toEqual({
                dep: "depValue",
            });
        });
    },
);
