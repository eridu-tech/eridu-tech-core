export type FeatureItemProps = {
    name: string;
    icon?: string;
    title: string;
    description: string;
};

export type ComponentItemProps = FeatureItemProps & {
    link?: string;
    badges?: string[];
    subItems?: string[];
    maturity?: number;
    completedDate?: string;
};

export type WhoIsThisForItem = {
    name: string;
    title: string;
    description: string;
};

export type CodeFile = {
    name: string;
    code: string;
};

export type CodeExample = {
    name: string;
    label: string;
    heading: string;
    description: string;
    codeBlockDescription: string;
    bullets: string[];
    files: CodeFile[];
};

export type ComparisonItem = {
    name: string;
    heading: string;
    instead: string[];
    eriduTech: string[];
};
