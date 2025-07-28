#!/bin/bash
cd /home/ubuntu/agari-frontend-dev
echo "Pulling code..."
git pull
echo "Restarting staging server..."
pm2 restart server-staging
pm2 restart storybook-staging
echo "✅ Done"

