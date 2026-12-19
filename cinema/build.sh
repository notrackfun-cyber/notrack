#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
export NT=/tmp/ntfilm PYTHONPATH=/tmp/ntfilm/lib
mkdir -p $NT/{frames,ui,preview}
case "$1" in
 render) shift; "$NT/blender-4.3.2-linux-x64/blender" -b -t 10 --factory-startup --python-exit-code 1 -P cinema/set.py -- "$@";;
 *) python3 cinema/"$1".py "${@:2}";;
esac
