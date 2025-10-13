#!/bin/zsh
TAG=v0.0.2
cat ~/Desktop/github-pat.txt |  docker login ghcr.io -u timsmith-ml --password-stdin
docker tag agari-website:latest ghcr.io/methodlab/agari-frontend:$TAG
docker tag agari-website:latest ghcr.io/methodlab/agari-frontend:latest
docker push ghcr.io/methodlab/agari-frontend:$TAG
docker push ghcr.io/methodlab/agari-frontend:latest