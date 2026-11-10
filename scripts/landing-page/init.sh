#!/bin/sh
git remote add agari-landing-page git@github.com:OpenUpSA/agari-landing-page.git
git subtree add --prefix=landing-page agari-landing-page main --squash