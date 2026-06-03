# Uses bundled MinGit if system Git is not installed
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

$git = @(
    "C:\Program Files\Git\cmd\git.exe",
    "C:\Program Files\Git\bin\git.exe",
    "$PSScriptRoot\.tools\MinGit\cmd\git.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if (-not $git) {
    Write-Host "Git not found." -ForegroundColor Red
    Write-Host ""
    Write-Host "Option 1: Install Git from https://git-scm.com/download/win"
    Write-Host "Option 2: Re-run Cursor and ask it to download portable Git (.tools/MinGit)"
    exit 1
}

Write-Host "Using Git: $git"

function Invoke-Git {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$Args)
    & $git @Args
    if ($LASTEXITCODE -ne 0) { throw "git $($Args -join ' ') failed with exit code $LASTEXITCODE" }
}

if (-not (Test-Path .git)) {
    Invoke-Git init
}

Invoke-Git add .

$status = & $git status --porcelain
if (-not $status) {
    Write-Host "Nothing to commit - working tree clean."
} else {
    Invoke-Git -c "user.name=Alex Niswander" -c "user.email=aniswander55@users.noreply.github.com" commit -m "Farm equipment auction platform with live bidding, history, pagination, and SSE"
}

Invoke-Git branch -M main

$hasOrigin = $false
try {
    & $git remote get-url origin 2>$null | Out-Null
    if ($LASTEXITCODE -eq 0) { $hasOrigin = $true }
} catch {
    $hasOrigin = $false
}

if (-not $hasOrigin) {
    Invoke-Git remote add origin https://github.com/aniswander55/TZ_AlexNiswander.git
} else {
    Invoke-Git remote set-url origin https://github.com/aniswander55/TZ_AlexNiswander.git
}

Write-Host ""
Write-Host "Pushing to GitHub..." -ForegroundColor Cyan
Write-Host "A sign-in window or username/password prompt should appear." -ForegroundColor Yellow
Write-Host "If push hangs with no prompt, install full Git for Windows (includes login helper):" -ForegroundColor Yellow
Write-Host "  https://git-scm.com/download/win" -ForegroundColor Yellow
Write-Host ""
Write-Host "Or create a Personal Access Token at:" -ForegroundColor Yellow
Write-Host "  https://github.com/settings/tokens" -ForegroundColor Yellow
Write-Host "Use your GitHub username and paste the token as the password." -ForegroundColor Yellow
Write-Host ""

$env:GIT_TERMINAL_PROMPT = "1"
Invoke-Git push -u origin main

$repoUrl = "https://github.com/aniswander55/TZ_AlexNiswander"
Write-Host ""
Write-Host "Done! $repoUrl" -ForegroundColor Green
