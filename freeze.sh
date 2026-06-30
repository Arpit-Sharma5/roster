#!/bin/bash

set -euo pipefail

python -m pip freeze > requirements.lock.txt
echo "Wrote requirements.lock.txt without changing curated runtime dependencies."
