#!/bin/zsh
# docker buildx build -t agari-website .
docker buildx build  --platform linux/amd64,linux/arm64 -t agari-website .
