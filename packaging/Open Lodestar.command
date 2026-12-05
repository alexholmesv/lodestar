#!/bin/sh
cd "$(dirname "$0")" || exit 1
if ! python3 -c "import sys; sys.exit(sys.version_info < (3, 10))" >/dev/null 2>&1; then
  /usr/bin/open setup-local.html
  printf '%s\n' 'Install Python 3.10 or later from https://www.python.org/downloads/ and try again.'
  exit 1
fi
exec python3 launch.py "$@"
