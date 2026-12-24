/** @type {import('cz-customizable').Options} */
module.exports = {
    types: [
        {
            value: "feature",
            name: "feature:      A new feature or an improvement to an existing feature",
        },
        { value: "bug", name: "bug:          A bug fix" },
        { value: "fix", name: "fix:          A general fix (non-bug)" },
        {
            value: "chore",
            name: "chore:        Build process, CI/CD, tooling, documentation, or refactoring changes",
        },
        {
            value: "deps",
            name: "deps:         Dependency updates",
        },
    ],
    scopes: [
        { name: "ci/cd" },
        { name: "tooling" },
        { name: "documentation" },
        { name: "refactor" },
        { name: "enhancement" },
        { name: "new-component" },
    ],
    messages: {
        type: "Select the type of change (feature, bug, fix, chore, deps):",
        scope: "Select the scope of this change (optional, choose custom to type your own):",
        customScope:
            "Type a short scope name (e.g. ci/cd, tooling, documentation, enhancement, new-component):",
        subject: "Write a short, imperative, lowercase description (no trailing period):\n",
        body: 'Provide a longer description (optional). Use "|" for a new line:\n',
        breaking: "Describe any BREAKING CHANGES (optional):\n",
        confirmCommit: "Commit the above message?",
    },
    allowCustomScopes: true,
    allowBreakingChanges: ["feature", "deps"],
    skipQuestions: ["body", "footer"],
    subjectLimit: 100,
    breaklineChar: "|",
};
