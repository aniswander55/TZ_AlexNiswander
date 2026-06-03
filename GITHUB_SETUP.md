# Push to GitHub — TZ_AlexNiswander

Repository: **https://github.com/aniswander55/TZ_AlexNiswander**

## Prerequisites

Install Git if not already installed: [https://git-scm.com/download/win](https://git-scm.com/download/win)

## Push commands

Run from `C:\Users\owner\Desktop\Dev\TZ` in **Git Bash** or **PowerShell** (after Git is installed):

```bash
git init
git add .
git commit -m "Farm equipment auction platform with live bidding, history, pagination, and SSE"
git branch -M main
git remote add origin https://github.com/aniswander55/TZ_AlexNiswander.git
git push -u origin main
```

> **Note:** Do not run `echo "# TZ_AlexNiswander" >> README.md` — the project already has a full README.

If the remote already exists from a prior attempt:

```bash
git remote set-url origin https://github.com/aniswander55/TZ_AlexNiswander.git
git push -u origin main
```

GitHub may prompt you to sign in (browser or personal access token).

## After pushing

Your public repo URL will be:

**https://github.com/aniswander55/TZ_AlexNiswander**
