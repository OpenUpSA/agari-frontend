#!/bin/zsh
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TAG="$(<"${SCRIPT_DIR}/version.txt")"
cat ~/Desktop/github-pat.txt |  docker login ghcr.io -u timsmith-ml --password-stdin
docker push ghcr.io/methodlab/agari-frontend:$TAG
docker push ghcr.io/methodlab/agari-frontend:latest
docker push containers.mlab.cx/agari-frontend:$TAG
docker push containers.mlab.cx/agari-frontend:latest
