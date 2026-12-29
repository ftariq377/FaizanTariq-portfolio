#!/bin/sh
# Rebuilds floor.js from src/floor.js. Needs esbuild and the "three" package files.
# Usage: ./build.sh path/to/esbuild path/to/three.module.js
"$1" src/floor.js --bundle --minify --format=esm --target=es2020 --alias:three="$2" --legal-comments=eof --outfile=floor.js
