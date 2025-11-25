#!/bin/sh
git fetch agari-landing-page
git subtree pull --prefix=landing-page agari-landing-page export-mini --squash 