/**
 * @module DI
 */

import {
    CanNotOverrideServiceDiError,
    InvalidGraphDiError,
} from "@/di/contracts/_module-exports.js";
import { INTERNAL_LIFETIME } from "@/di/implementations/eager/_shared.js";
import {
    findAllCycles,
    getMissingNodes,
    getInvalidEdges,
    visitedNodes,
} from "@/di/implementations/eager/graph-algorithms.js";
import { Graph } from "@/di/implementations/eager/graph.js";
import {
    isOptionalToken,
    tokenToString,
} from "@/di/implementations/eager/utils.js";
import { callInvocable } from "@/utilities/_module-exports.js";
import { UnexpectedError } from "@/utilities/errors.js";

import type {
    DiToken,
    EdgeErrorInfo,
    FactoryRegistration,
    ServiceFactory,
    DepsTokens,
    FactoryRegistrationBase,
    DepRecord,
    EmptyRecord,
} from "@/di/contracts/_module-exports.js";
import type {
    NodeProps,
    EdgeProps,
    SingletonNodeProps,
    TransientNodeProps,
    ScopedNodeProps,
    DynamicNodeProps,
    Node,
    Edge,
    InternalLifetime,
} from "@/di/implementations/eager/_shared.js";
import type { InvocableFn } from "@/utilities/_module-exports.js";

/**
 * @internal
 */
const EDGE_RULES: Array<{
    from: InternalLifetime;
    to: InternalLifetime;
    valid: boolean;
}> = [
    {
        from: INTERNAL_LIFETIME.SINGLETON,
        to: INTERNAL_LIFETIME.SINGLETON,
        valid: true,
    },
    {
        from: INTERNAL_LIFETIME.SINGLETON,
        to: INTERNAL_LIFETIME.TRANSIENT,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.SINGLETON,
        to: INTERNAL_LIFETIME.SCOPED,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.SINGLETON,
        to: INTERNAL_LIFETIME.DYNAMIC,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.SCOPED,
        to: INTERNAL_LIFETIME.SINGLETON,
        valid: true,
    },
    {
        from: INTERNAL_LIFETIME.SCOPED,
        to: INTERNAL_LIFETIME.SCOPED,
        valid: true,
    },
    {
        from: INTERNAL_LIFETIME.SCOPED,
        to: INTERNAL_LIFETIME.DYNAMIC,
        valid: true,
    },
    {
        from: INTERNAL_LIFETIME.SCOPED,
        to: INTERNAL_LIFETIME.TRANSIENT,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.TRANSIENT,
        to: INTERNAL_LIFETIME.TRANSIENT,
        valid: true,
    },
    {
        from: INTERNAL_LIFETIME.TRANSIENT,
        to: INTERNAL_LIFETIME.SINGLETON,
        valid: true,
    },
    {
        from: INTERNAL_LIFETIME.TRANSIENT,
        to: INTERNAL_LIFETIME.SCOPED,
        valid: true,
    },
    {
        from: INTERNAL_LIFETIME.TRANSIENT,
        to: INTERNAL_LIFETIME.DYNAMIC,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.DYNAMIC,
        to: INTERNAL_LIFETIME.TRANSIENT,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.DYNAMIC,
        to: INTERNAL_LIFETIME.SINGLETON,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.DYNAMIC,
        to: INTERNAL_LIFETIME.SCOPED,
        valid: false,
    },
    {
        from: INTERNAL_LIFETIME.DYNAMIC,
        to: INTERNAL_LIFETIME.DYNAMIC,
        valid: false,
    },
];

/**
 * @internal
 */
const INVALID_EDGE_RULES: Array<{
    from: InternalLifetime;
    to: InternalLifetime;
}> = EDGE_RULES.filter((item) => !item.valid).map(({ from, to }) => ({
    from,
    to,
}));

/**
 * @internal
 */
export type GraphValidationStatus =
    | {
          valid: true;
      }
    | {
          valid: false;
          error: InvalidGraphDiError;
      };

/**
 * Settings used to construct a {@link GraphManager}.
 * @internal
 */
export type GraphManagerSettings = {
    /** The graph to manage. A new empty graph is created when omitted. */
    graph?: Graph<NodeProps, EdgeProps>;
    /** Tokens that have already been overridden. */
    overrideSet?: Set<Node>;
    /** Maximum number of invalid edges to include in validation errors. */
    maxInvalidEdgeInError?: number;
    /** Maximum number of cycles to include in validation errors. */
    maxCyclesInError?: number;
    /** Maximum number of undeclared dependencies to include in validation errors. */
    maxUndeclaredDependenciesInError?: number;
};

/**
 * Parameters for {@link GraphManager.depsToEdges}.
 * @internal
 */
export type DepsToEdgesArgs<
    TDeps extends DepRecord = EmptyRecord,
    TRegisteredType = unknown,
> = {
    /** The token that owns the dependencies. */
    token: DiToken<TRegisteredType>;
    /** The dependency tokens to convert into graph edges. */
    deps: DepsTokens<TDeps>;
};

/**
 * @internal
 */
export class GraphManager {
    #graph: Graph<NodeProps, EdgeProps>;
    #overrideSet = new Set<Node>();
    readonly #maxInvalidEdgeInError?: number;
    readonly #maxCyclesInError?: number;
    readonly #maxUndeclaredDependenciesInError?: number;

    constructor(args?: GraphManagerSettings) {
        this.#graph = args?.graph ?? new Graph<NodeProps, EdgeProps>();
        this.#maxInvalidEdgeInError = args?.maxInvalidEdgeInError;
        this.#maxCyclesInError = args?.maxCyclesInError;
        this.#maxUndeclaredDependenciesInError =
            args?.maxUndeclaredDependenciesInError;
    }

    copy(): GraphManager {
        const graphCopy = this.#graph.copy();
        const overrideSetCopy = new Set(this.#overrideSet);

        const graphManagerCopy = new GraphManager({
            graph: graphCopy,
            overrideSet: overrideSetCopy,
            maxCyclesInError: this.#maxCyclesInError,
            maxInvalidEdgeInError: this.#maxInvalidEdgeInError,
            maxUndeclaredDependenciesInError:
                this.#maxUndeclaredDependenciesInError,
        });

        return graphManagerCopy;
    }

    /**
     * All nodes that carry a registration property.
     *
     * A node without a property is only a placeholder created as the target of
     * an edge to a dependency that was never registered; it is not a
     * registration itself.
     */
    declaredNodes(): Array<Node> {
        return this.nodes().filter((node) => this.hasNodeProperty(node));
    }

    #declaredSuccessorsOf(node: Node): Array<Node> {
        return this.getSuccessorsOf(node).filter((successor) =>
            this.hasNodeProperty(successor),
        );
    }

    validateGraph(): GraphValidationStatus {
        const declaredNodes = this.declaredNodes();

        const missing = getMissingNodes({
            getSuccessor: (node) => this.getSuccessorsOf(node),
            nodes: declaredNodes,
        }).filter((item) => !isOptionalToken(item.missingDependency));

        if (missing.length !== 0) {
            return {
                valid: false,
                error: InvalidGraphDiError.create({
                    flag: InvalidGraphDiError.FLAG.UNDECLARED_DEPENDENCIES,
                    undeclaredDependencies: missing.slice(
                        undefined,
                        this.#maxUndeclaredDependenciesInError,
                    ),
                }),
            };
        }

        const invalidEdges = getInvalidEdges({
            edges: this.edges(),
            edgeIsNotValid: ([source, target]) => {
                if (
                    !this.hasNodeProperty(source) ||
                    !this.hasNodeProperty(target)
                ) {
                    return false;
                }

                const sourceLifespan = this.getLifespan(source);
                const targetLifespan = this.getLifespan(target);

                return INVALID_EDGE_RULES.some(
                    (item) =>
                        item.from === sourceLifespan &&
                        item.to === targetLifespan,
                );
            },
        });

        if (invalidEdges.length !== 0) {
            const errors = invalidEdges.map(
                ([nodeFrom, nodeTo]) =>
                    ({
                        edge: [nodeFrom, nodeTo],
                        edgeType: [
                            this.getLifespan(nodeFrom),
                            this.getLifespan(nodeTo),
                        ],
                    }) satisfies EdgeErrorInfo,
            );
            return {
                valid: false,
                error: InvalidGraphDiError.create({
                    flag: InvalidGraphDiError.FLAG.INVALID_EDGE_RELATIONSHIP,
                    edgeErrorInfos: errors.slice(
                        undefined,
                        this.#maxInvalidEdgeInError,
                    ),
                }),
            };
        }

        const cycles = findAllCycles({
            getSuccessor: (node) => this.getSuccessorsOf(node),
            nodes: declaredNodes,
        });

        if (cycles.length !== 0) {
            return {
                valid: false,
                error: InvalidGraphDiError.create({
                    flag: InvalidGraphDiError.FLAG.CYCLE_DEPENDENCY,
                    cycles: cycles.slice(undefined, this.#maxCyclesInError),
                }),
            };
        }

        return { valid: true };
    }

    #depsToEdges<
        TDeps extends DepRecord = EmptyRecord,
        TRegisteredType = unknown,
    >(args: DepsToEdgesArgs<TDeps, TRegisteredType>) {
        const keys = Object.keys(args.deps);

        const edges: Array<[Edge, EdgeProps]> = keys.map((key) => {
            const diDependencyToken = args.deps[key];
            if (diDependencyToken === undefined) {
                throw UnexpectedError.create(
                    `Dependency "${key}" of token "${tokenToString(args.token)}" is undefined in the deps record.`,
                );
            }

            return [[args.token, diDependencyToken], { arg: key }];
        });

        return edges;
    }

    registerFactory<
        TDeps extends DepRecord = EmptyRecord,
        TRegisteredType = unknown,
    >(settings: FactoryRegistration<TDeps, TRegisteredType>): void {
        const edges = this.#depsToEdges(settings);

        const enhance = (settings.enhance ??
            ((instance) => instance)) as InvocableFn<[instance: unknown]>;
        const factory: ServiceFactory = (...args) => {
            return enhance(
                callInvocable(settings.factory as ServiceFactory, ...args),
            );
        };

        this.setNodeProperty(settings.token, {
            lifetime: settings.lifetime,
            service: factory,
        });

        edges.forEach(([edge, value]) => {
            this.setEdgeProperty(edge, value);
        });
    }

    registerDynamic(token: DiToken): void {
        this.setNodeProperty(token, {
            lifetime: INTERNAL_LIFETIME.DYNAMIC,
        });
    }

    overrideFactory<
        TDeps extends DepRecord = EmptyRecord,
        TRegisteredType = unknown,
    >(
        settings: FactoryRegistrationBase<TDeps, TRegisteredType>,
    ):
        | { success: true }
        | { success: false; error: CanNotOverrideServiceDiError } {
        const nodeDoNotExist = !this.hasNodeProperty(settings.token);
        const nodeAlreadyOverridden = this.#overrideSet.has(settings.token);

        if (nodeDoNotExist) {
            return {
                success: false,
                error: CanNotOverrideServiceDiError.create({
                    token: settings.token,
                    flag: CanNotOverrideServiceDiError.FLAG
                        .TOKEN_NOT_REGISTERED,
                }),
            };
        }

        if (nodeAlreadyOverridden) {
            return {
                success: false,
                error: CanNotOverrideServiceDiError.create({
                    token: settings.token,
                    flag: CanNotOverrideServiceDiError.FLAG.ALREADY_OVERRIDDEN,
                }),
            };
        }
        const nodeProps = this.getNodePropertyOrThrow(settings.token);

        if (nodeProps.lifetime === INTERNAL_LIFETIME.DYNAMIC) {
            return {
                success: false,
                error: CanNotOverrideServiceDiError.create({
                    token: settings.token,
                    flag: CanNotOverrideServiceDiError.FLAG.DYNAMIC_TOKEN,
                }),
            };
        }

        const factory = settings.factory;

        this.#graph.setNodeProperty(settings.token, {
            lifetime: nodeProps.lifetime,
            service: factory as ServiceFactory,
        });

        this.#overrideSet.add(settings.token);

        const edgesToBeDeleted = this.getSuccessorEdgesOf(settings.token);

        // remove old edges
        edgesToBeDeleted.forEach((edge) => {
            this.#graph.removeEdge(edge);
        });

        const newEdgesToBeAdded = this.#depsToEdges(settings);

        // new edges added
        newEdgesToBeAdded.forEach(([edge, value]) => {
            this.#graph.setEdgeProperty(edge, value);
        });

        return { success: true };
    }

    ancestorOfTransientNodeIncludeScopedNodes(
        nodeId: Node,
    ): { status: true; nodes: Array<Node> } | { status: false } {
        if (this.getLifespan(nodeId) !== INTERNAL_LIFETIME.TRANSIENT) {
            throw UnexpectedError.create("Expected node to be transient");
        }
        const nodesVisited = visitedNodes({
            getNeighbors: (node) => this.#declaredSuccessorsOf(node),
            breakBranchSearch: (node) => {
                return this.getLifespan(node) === INTERNAL_LIFETIME.SCOPED;
            },
            node: nodeId,
        });
        const scopedNodeVisited = nodesVisited.filter((visited) =>
            this.isScoped(visited),
        );

        if (scopedNodeVisited.length !== 0) {
            return { status: true, nodes: scopedNodeVisited };
        }
        return {
            status: false,
        };
    }

    getDynamicAncestralNodesOfScopedNode(nodeId: Node): Array<Node> {
        if (this.getLifespan(nodeId) !== INTERNAL_LIFETIME.SCOPED) {
            throw UnexpectedError.create("Expected node to be scoped");
        }
        const nodesVisited = visitedNodes({
            getNeighbors: (node) => this.#declaredSuccessorsOf(node),
            node: nodeId,
        });
        const dynamicNodeVisited = nodesVisited.filter((visited) =>
            this.isDynamic(visited),
        );
        return dynamicNodeVisited;
    }

    dependencyOf(node: Node): Array<Node> {
        return this.#declaredSuccessorsOf(node);
    }

    getArgKey(edge: Edge): EdgeProps["arg"] {
        return this.getEdgePropertyOrThrow(edge).arg;
    }

    isTransient(node: Node): boolean {
        return (
            this.getNodePropertyOrThrow(node).lifetime ===
            INTERNAL_LIFETIME.TRANSIENT
        );
    }

    isSingleton(node: Node): boolean {
        return (
            this.getNodePropertyOrThrow(node).lifetime ===
            INTERNAL_LIFETIME.SINGLETON
        );
    }

    isScoped(node: Node): boolean {
        return (
            this.getNodePropertyOrThrow(node).lifetime ===
            INTERNAL_LIFETIME.SCOPED
        );
    }

    isDynamic(node: Node): boolean {
        return (
            this.getNodePropertyOrThrow(node).lifetime ===
            INTERNAL_LIFETIME.DYNAMIC
        );
    }

    getLifespan(key: Node): InternalLifetime {
        return this.#graph.getNodePropertyOrThrow(key).lifetime;
    }

    getSingletonNodeOrThrow(nodeId: Node): SingletonNodeProps {
        const node = this.getNodePropertyOrThrow(nodeId);
        if (node.lifetime === INTERNAL_LIFETIME.SINGLETON) {
            return node;
        }
        throw UnexpectedError.create(
            `Node with token "${tokenToString(nodeId)}" is not registered as a singleton node.`,
        );
    }

    getTransientNodeOrThrow(nodeId: Node): TransientNodeProps {
        const node = this.getNodePropertyOrThrow(nodeId);
        if (node.lifetime === INTERNAL_LIFETIME.TRANSIENT) {
            return node;
        }
        throw UnexpectedError.create(
            `Node with token "${tokenToString(nodeId)}" is not registered as a transient node.`,
        );
    }
    getScopedNodeOrThrow(nodeId: Node): ScopedNodeProps {
        const node = this.getNodePropertyOrThrow(nodeId);
        if (node.lifetime === INTERNAL_LIFETIME.SCOPED) {
            return node;
        }
        throw UnexpectedError.create(
            `Node with token "${tokenToString(nodeId)}" is not registered as a scoped node.`,
        );
    }

    getDynamicNodeOrThrow(nodeId: Node): DynamicNodeProps {
        const node = this.getNodePropertyOrThrow(nodeId);
        if (node.lifetime === INTERNAL_LIFETIME.DYNAMIC) {
            return node;
        }
        throw UnexpectedError.create(
            `Node with token "${tokenToString(nodeId)}" is not registered as a dynamic node.`,
        );
    }

    getServiceFactory(nodeId: Node): ServiceFactory {
        const node = this.getNodePropertyOrThrow(nodeId);
        if (node.lifetime === INTERNAL_LIFETIME.DYNAMIC) {
            throw UnexpectedError.create(
                `Node with token "${tokenToString(nodeId)}" is registered as a dynamic node and therefore does not have a service factory.`,
            );
        }
        return node.service;
    }

    isOverridden(nodeId: Node): boolean {
        return this.#overrideSet.has(nodeId);
    }

    setNodeProperty(key: Node, value: NodeProps): void {
        this.#graph.setNodeProperty(key, value);
    }

    setEdgeProperty(edge: Edge, value: EdgeProps): void {
        this.#graph.setEdgeProperty(edge, value);
    }

    hasNodeProperty(node: Node): boolean {
        return this.#graph.hasNodeProperty(node);
    }
    hasEdgeProperty(edge: Edge): boolean {
        return this.#graph.hasEdgeProperty(edge);
    }
    getNodeProperty(nodeId: Node): NodeProps | null {
        return this.#graph.getNodeProperty(nodeId);
    }

    getEdgeProperty(edge: Edge): EdgeProps | null {
        return this.#graph.getEdgeProperty(edge);
    }

    getNodePropertyOrThrow(key: Node): NodeProps {
        return this.#graph.getNodePropertyOrThrow(key);
    }

    getEdgePropertyOrThrow(edge: Edge): EdgeProps {
        return this.#graph.getEdgePropertyOrThrow(edge);
    }
    nodes(): Array<Node> {
        return this.#graph.nodes();
    }
    edges(): Array<Edge> {
        return this.#graph.edges();
    }
    getSuccessorEdgesOf(node: Node): Array<Edge> {
        return this.#graph.getSuccessorEdgesOf(node);
    }

    getPredecessorEdgesOf(node: Node): Array<Edge> {
        return this.#graph.getPredecessorEdgesOf(node);
    }

    getPredecessorsOf(node: Node): Array<Node> {
        return this.#graph.getPredecessorsOf(node);
    }
    getSuccessorsOf(node: Node): Array<Node> {
        return this.#graph.getSuccessorsOf(node);
    }
}
