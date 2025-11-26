#!/bin/bash
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TAG="$(<"${SCRIPT_DIR}/version.txt")"
cp ../scripts/docker/version.txt ./scripts
docker buildx build --no-cache --platform linux/amd64,linux/arm64 -t ghcr.io/methodlab/agari-frontend:latest -t ghcr.io/methodlab/agari-frontend:$TAG . --push
