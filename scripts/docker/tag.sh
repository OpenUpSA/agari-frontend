#!/bin/zsh
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TAG="$(<"${SCRIPT_DIR}/version.txt")"
docker tag agari-website:latest ghcr.io/methodlab/agari-frontend:$TAG
docker tag agari-website:latest ghcr.io/methodlab/agari-frontend:latest
docker tag agari-website:latest containers.mlab.cx/agari-frontend:$TAG
docker tag agari-website:latest containers.mlab.cx/agari-frontend:latest
