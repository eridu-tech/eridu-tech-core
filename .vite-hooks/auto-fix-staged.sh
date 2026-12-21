#!/bin/sh

# Format staged files
vp fmt --write "$@" || echo "Warning: formatting failed"

# Apply available lint fixes
vp lint --fix "$@" || echo "Warning: lint fixes failed"

exit 0
