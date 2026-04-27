#Requires -Version 5.1
<#
.SYNOPSIS
    Lance l'application web ARAMIS de A a Z (API + Worker + Frontend).

.DESCRIPTION
    Script tout-en-un :
      - Verifie les prerequis (Node.js, pnpm, PostgreSQL)
      - Cree automatiquement la base de donnees 'aramis' si elle n'existe pas
      - Genere et configure les variables d'environnement manquantes
      - Nettoie automatiquement les anciens processus ARAMIS
      - Demarre l'API, le Worker et le Frontend dans le bon ordre
      - Surveille les services en continu et detecte tout crash
      - Affiche l'avancement avec des couleurs et un spinner anime

    A l'issue du script, connectez-vous sur http://localhost:3000

.PARAMETER NoBrowser
    Ne pas ouvrir le navigateur automatiquement

.PARAMETER Reset
    Forcer la reinstallation des dependances (pnpm install)

.PARAMETER Stop
    Arreter tous les services ARAMIS en cours

.PARAMETER Verbose
    Afficher les logs en temps reel pendant le demarrage

.EXAMPLE
    .\start.ps1
    .\start.ps1 -NoBrowser
    .\start.ps1 -Reset
    .\start.ps1 -Stop
    .\start.ps1 -Verbose
#>
[CmdletBinding()]
param(
    [switch]$NoBrowser,
    [switch]$Reset,
    [switch]$Stop
)

# === FATAL: bail out on any unhandled error ===
$ErrorActionPreference = 'Continue'   # we handle errors manually
$ProgressPreference    = 'SilentlyContinue'

# === Constants ===
$Script:Root      = $PSScriptRoot
$Script:LogDir    = Join-Path $Script:Root 'logs'
$Script:Procs     = New-Object System.Collections.ArrayList
$Script:DefaultDb = 'postgresql://postgres:postgres@localhost:5432/aramis'
$Script:EnsureDb  = Join-Path $Script:Root 'apps\api\scripts\ensure-db.cjs'

# Service definitions (single source of truth)
$Script:Services = @(
    @{ Name = 'api';    Filter = '@aramis/api';    Port = 3001; HealthUrl = 'http://localhost:3001/health'; Timeout = 60; ReadyMarker = 'API server running' }
    @{ Name = 'worker'; Filter = '@aramis/worker'; Port = $null; HealthUrl = $null;                          Timeout = 8;  ReadyMarker = $null }
    @{ Name = 'web';    Filter = '@aramis/web';    Port = 3000; HealthUrl = 'http://localhost:3000';        Timeout = 120; ReadyMarker = 'Ready' }
)

if (-not (Test-Path $Script:LogDir)) {
    New-Item -ItemType Directory -Path $Script:LogDir -Force | Out-Null
}

# =================================================================
#  UI HELPERS
# =================================================================

function Write-OK   { param([string]$msg) Write-Host "  " -NoNewline; Write-Host "[ OK ]" -ForegroundColor Green       -NoNewline; Write-Host "  $msg" }
function Write-FAIL { param([string]$msg) Write-Host "  " -NoNewline; Write-Host "[FAIL]" -ForegroundColor Red         -NoNewline; Write-Host "  $msg" }
function Write-WARN { param([string]$msg) Write-Host "  " -NoNewline; Write-Host "[WARN]" -ForegroundColor Yellow      -NoNewline; Write-Host "  $msg" }
function Write-INFO { param([string]$msg) Write-Host "         $msg" -ForegroundColor DarkGray }
function Write-DBG  { param([string]$msg) if ($VerbosePreference -eq 'Continue') { Write-Host "         $msg" -ForegroundColor DarkBlue } }

function Write-Banner {
    $b = "=" * 60
    Write-Host ""
    Write-Host "  $b" -ForegroundColor Cyan
    Write-Host "       ARAMIS Web Application  -  Script de demarrage" -ForegroundColor Cyan
    Write-Host "  $b" -ForegroundColor Cyan
    Write-Host ""
}

function Write-Section {
    param([string]$Number, [string]$Title)
    Write-Host ""
    Write-Host "  >>>  Etape $Number  -  $Title" -ForegroundColor Cyan
    $line = "-" * (10 + $Number.Length + 5 + $Title.Length)
    Write-Host "  $line" -ForegroundColor DarkGray
}

function Write-Diagnosis {
    param([string]$Service, [string]$LogFile, [string]$Hint = "")
    Write-Host ""
    Write-Host "  ====================================================" -ForegroundColor DarkRed
    Write-Host "   DIAGNOSTIC : $Service" -ForegroundColor Red
    Write-Host "  ====================================================" -ForegroundColor DarkRed
    if ($Hint) {
        Write-Host "  Cause probable :" -ForegroundColor Yellow
        Write-Host "    $Hint" -ForegroundColor Yellow
    }
    Write-Host "  Log complet : $LogFile" -ForegroundColor DarkGray
    Write-Host ""

    $combined = New-Object System.Collections.ArrayList
    foreach ($f in @($LogFile, "$LogFile.err")) {
        if (Test-Path $f) {
            $tail = @(Get-Content $f -Tail 25 -ErrorAction SilentlyContinue)
            foreach ($l in $tail) { [void]$combined.Add($l) }
        }
    }

    if ($combined.Count -gt 0) {
        Write-Host "  --- 25 dernieres lignes ---" -ForegroundColor DarkGray
        foreach ($line in $combined) {
            if ([string]::IsNullOrWhiteSpace($line)) { continue }
            $isError = ($line -match 'error|Error|ERROR|FAIL|cannot|refused|invalid|EADDRINUSE|ECONNREFUSED|ZodError|TypeError') `
                    -and ($line -notmatch 'errorBoundary|eslint-disable|errorHandler')
            $color = if ($isError) { 'Red' } else { 'DarkGray' }
            Write-Host "    $line" -ForegroundColor $color
        }
    } else {
        Write-Host "  (log vide - le processus n'a pas demarre du tout)" -ForegroundColor DarkGray
    }
    Write-Host "  ====================================================" -ForegroundColor DarkRed
    Write-Host ""
}

# =================================================================
#  ENVIRONMENT FILE HELPERS (BOM-safe)
# =================================================================

function Read-EnvFileLines {
    param([string]$file)
    if (-not (Test-Path $file)) { return @() }
    # Read as raw bytes to detect/strip BOM, then split on lines
    $bytes = [System.IO.File]::ReadAllBytes($file)
    if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xEF -and $bytes[1] -eq 0xBB -and $bytes[2] -eq 0xBF) {
        $bytes = $bytes[3..($bytes.Length - 1)]
    }
    $text = [System.Text.Encoding]::UTF8.GetString($bytes)
    return @($text -split "(`r`n|`n|`r)" | Where-Object { $_ -and $_ -notmatch '^[`r`n]+$' })
}

function Write-EnvFileLines {
    param([string]$file, [string[]]$lines)
    # Write as UTF-8 WITHOUT BOM (dotenv-friendly)
    $utf8NoBom = New-Object System.Text.UTF8Encoding $false
    $content = ($lines -join "`r`n")
    if ($content -and -not $content.EndsWith("`r`n")) { $content += "`r`n" }
    [System.IO.File]::WriteAllText($file, $content, $utf8NoBom)
}

function Get-EnvValue {
    param([string]$file, [string]$key)
    foreach ($line in (Read-EnvFileLines $file)) {
        if ($line -match "^\s*$([regex]::Escape($key))\s*=") {
            $val = ($line -split '=', 2)[1].Trim().Trim('"').Trim("'")
            if ($val -ne '') { return $val }
            return $null
        }
    }
    return $null
}

function Set-EnvValue {
    param([string]$file, [string]$key, [string]$value)
    $lines = Read-EnvFileLines $file
    $found = $false
    $out = @()
    foreach ($l in $lines) {
        if ($l -match "^\s*$([regex]::Escape($key))\s*=") {
            $out += "$key=$value"
            $found = $true
        } else {
            $out += $l
        }
    }
    if (-not $found) { $out += "$key=$value" }
    Write-EnvFileLines -file $file -lines $out
}

function New-SecureToken {
    $bytes = New-Object byte[] 32
    $rng   = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    return ($bytes | ForEach-Object { $_.ToString('x2') }) -join ''
}

function Build-DatabaseUrl {
    param([string]$User, [string]$Password, [string]$Target = 'localhost', [int]$Port = 5432, [string]$Database = 'aramis')
    $encUser = [uri]::EscapeDataString($User)
    $encPass = [uri]::EscapeDataString($Password)
    return "postgresql://${encUser}:${encPass}@${Target}:${Port}/${Database}"
}

function Read-CredentialsInteractive {
    param([string]$DefaultUser = 'postgres')
    Write-Host ""
    Write-Host "  Saisissez les identifiants PostgreSQL :" -ForegroundColor Yellow
    Write-Host "  (Appuyez sur Entree pour utiliser la valeur par defaut)"  -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "    Utilisateur " -NoNewline -ForegroundColor White
    Write-Host "[$DefaultUser]" -NoNewline -ForegroundColor DarkGray
    Write-Host " : " -NoNewline -ForegroundColor White
    $user = Read-Host
    if ([string]::IsNullOrWhiteSpace($user)) { $user = $DefaultUser }

    Write-Host "    Mot de passe : " -NoNewline -ForegroundColor White
    $secure = Read-Host -AsSecureString
    $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try {
        $password = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
    } finally {
        [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    }
    Write-Host ""
    return @{ User = $user; Password = $password }
}

function Invoke-DbCheck {
    param([string]$DbUrl)
    $apiDir = Join-Path $Script:Root 'apps\api'
    Push-Location $apiDir
    try {
        return (& node $Script:EnsureDb $DbUrl 2>&1 | Out-String).Trim()
    } catch {
        return "ERROR:EXEC:$_"
    } finally {
        Pop-Location
    }
}

# =================================================================
#  NETWORK HELPERS
# =================================================================

function Test-TcpPort {
    param([string]$Target = '127.0.0.1', [int]$Port, [int]$TimeoutMs = 1500)
    $tcp = New-Object System.Net.Sockets.TcpClient
    try {
        $ar = $tcp.BeginConnect($Target, $Port, $null, $null)
        $ok = $ar.AsyncWaitHandle.WaitOne($TimeoutMs)
        if ($ok) { try { $tcp.EndConnect($ar) } catch {} }
        return ($ok -and $tcp.Connected)
    } catch { return $false }
    finally  { try { $tcp.Close() } catch {} }
}

function Get-ProcessOnPort {
    param([int]$Port)
    $found = New-Object System.Collections.ArrayList
    $lines = @(netstat -ano 2>$null | Select-String "[:.]$Port\s+\S+\s+LISTENING")
    foreach ($l in $lines) {
        $parts = ($l.ToString().Trim() -split '\s+')
        $pidVal = $parts[-1]
        if ($pidVal -match '^\d+$' -and [int]$pidVal -gt 0) {
            [void]$found.Add([int]$pidVal)
        }
    }
    return $found
}

# =================================================================
#  PROCESS HELPERS
# =================================================================

function Get-AramisProcesses {
    # Find any running process whose command line contains '@aramis/' or 'aramis' workspace filter
    $procs = New-Object System.Collections.ArrayList
    try {
        $list = @(Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
                 Where-Object { $_.CommandLine -match '@aramis/(api|worker|web)|--filter\s+["'']?@aramis' })
        foreach ($p in $list) {
            [void]$procs.Add(@{ Pid = $p.ProcessId; Name = $p.Name; Cmd = $p.CommandLine })
        }
    } catch {}
    return $procs
}

function Stop-ProcessTree {
    param([int]$ProcessId)
    try {
        # Stop all descendants first (depth-first)
        $children = @(Get-CimInstance Win32_Process -Filter "ParentProcessId=$ProcessId" -ErrorAction SilentlyContinue)
        foreach ($c in $children) {
            Stop-ProcessTree -ProcessId $c.ProcessId
        }
        Stop-Process -Id $ProcessId -Force -ErrorAction SilentlyContinue
    } catch {}
}

function Stop-AllAramis {
    param([switch]$Quiet)
    $stopped = 0

    # Kill our tracked processes first
    foreach ($entry in $Script:Procs) {
        if ($entry.Process -and -not $entry.Process.HasExited) {
            try {
                Stop-ProcessTree -ProcessId $entry.Process.Id
                $stopped++
            } catch {}
        }
    }
    $Script:Procs.Clear()

    # Then any leftover aramis processes
    $rogues = Get-AramisProcesses
    foreach ($r in $rogues) {
        try {
            Stop-ProcessTree -ProcessId $r.Pid
            $stopped++
        } catch {}
    }

    # Then anything still listening on our ports
    foreach ($port in @(3000, 3001)) {
        foreach ($pidVal in (Get-ProcessOnPort -Port $port)) {
            try {
                Stop-ProcessTree -ProcessId $pidVal
                $stopped++
            } catch {}
        }
    }

    if (-not $Quiet -and $stopped -gt 0) {
        Write-INFO "$stopped processus(s) ARAMIS arrete(s)"
    }
    Start-Sleep -Milliseconds 500
}

function Start-NodeService {
    param([string]$Name, [string]$Filter, [string]$LogFile)

    "" | Set-Content $LogFile -Encoding UTF8
    "" | Set-Content "$LogFile.err" -Encoding UTF8

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName               = "cmd.exe"
    $psi.Arguments              = "/c pnpm --filter `"$Filter`" dev"
    $psi.WorkingDirectory       = $Script:Root
    $psi.UseShellExecute        = $false
    $psi.CreateNoWindow         = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError  = $true

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi

    $outPath = $LogFile
    $errPath = "$LogFile.err"

    # Use locks to avoid concurrent file write races
    $proc.add_OutputDataReceived({
        param($s, $e)
        if ($null -ne $e.Data) {
            try { [System.IO.File]::AppendAllText($outPath, $e.Data + "`r`n", [System.Text.Encoding]::UTF8) } catch {}
        }
    })
    $proc.add_ErrorDataReceived({
        param($s, $e)
        if ($null -ne $e.Data) {
            try { [System.IO.File]::AppendAllText($errPath, $e.Data + "`r`n", [System.Text.Encoding]::UTF8) } catch {}
        }
    })

    $null = $proc.Start()
    $proc.BeginOutputReadLine()
    $proc.BeginErrorReadLine()

    [void]$Script:Procs.Add(@{ Name = $Name; Process = $proc; LogFile = $LogFile })
    return $proc
}

function Get-LastInterestingLogLine {
    param([string]$LogFile, [int]$MaxLen = 60)
    $lines = @()
    if (Test-Path $LogFile)         { $lines += @(Get-Content $LogFile -Tail 8 -ErrorAction SilentlyContinue) }
    if (Test-Path "$LogFile.err")   { $lines += @(Get-Content "$LogFile.err" -Tail 8 -ErrorAction SilentlyContinue) }

    # Walk from newest to oldest, find first non-empty, non-noise line
    for ($i = $lines.Count - 1; $i -ge 0; $i--) {
        $l = ($lines[$i] -replace '\[[0-9;]*[mGKHF]','').Trim()  # strip ANSI codes
        if (-not $l) { continue }
        if ($l -match '^\s*[\$\>\#]') { continue }
        if ($l.Length -gt $MaxLen) { $l = $l.Substring(0, $MaxLen - 3) + '...' }
        return $l
    }
    return ''
}

function Wait-ForServiceReady {
    param(
        [string]$Label,
        [string]$HealthUrl,
        [int]$TimeoutSec,
        [System.Diagnostics.Process]$Process,
        [string]$LogFile
    )
    $deadline   = (Get-Date).AddSeconds($TimeoutSec)
    $startTime  = Get-Date
    $spinChars  = @('|', '/', '-', '\')
    $spinIdx    = 0
    $lastLogTs  = [DateTime]::MinValue
    $lastLogMsg = ''

    while ((Get-Date) -lt $deadline) {
        # === fast-fail : process died ===
        if ($Process -and $Process.HasExited) {
            Write-Host ""
            Write-FAIL "Le processus s'est arrete prematurement (code de sortie : $($Process.ExitCode))"
            return $false
        }

        # === check HTTP endpoint ===
        if ($HealthUrl) {
            try {
                $resp = Invoke-WebRequest -Uri $HealthUrl -UseBasicParsing -TimeoutSec 3 -ErrorAction Stop
                if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 500) {
                    Write-Host "`r  [ OK ]  $Label  (pret en $([int]((Get-Date) - $startTime).TotalSeconds)s)                                       " -ForegroundColor Green
                    return $true
                }
            } catch [System.Net.WebException] {
                if ($_.Exception.Response) {
                    # Server responded with something (e.g. 404 for /), still up
                    Write-Host "`r  [ OK ]  $Label  (pret en $([int]((Get-Date) - $startTime).TotalSeconds)s)                                       " -ForegroundColor Green
                    return $true
                }
            } catch {}
        }

        # === update progress display ===
        $spin    = $spinChars[$spinIdx % 4]; $spinIdx++
        $elapsed = [int]((Get-Date) - $startTime).TotalSeconds

        # Refresh log preview every 1.5s
        if (((Get-Date) - $lastLogTs).TotalMilliseconds -gt 1500) {
            $lastLogMsg = Get-LastInterestingLogLine -LogFile $LogFile
            $lastLogTs  = Get-Date
        }
        $hint = if ($lastLogMsg) { "  >> $lastLogMsg" } else { '' }

        $line = "`r  [ $spin  ]  $Label  ($($elapsed)s/$($TimeoutSec)s)$hint"
        if ($line.Length -lt 100) { $line = $line.PadRight(100) }
        Write-Host $line -ForegroundColor DarkYellow -NoNewline

        Start-Sleep -Milliseconds 350
    }

    Write-Host ""
    return $false
}

# =================================================================
#  STOP MODE  (entry point shortcut)
# =================================================================

if ($Stop) {
    Write-Banner
    Write-Host "  Mode arret : nettoyage de tous les services ARAMIS..." -ForegroundColor Yellow
    Write-Host ""
    $before = (Get-AramisProcesses).Count + (Get-ProcessOnPort 3000).Count + (Get-ProcessOnPort 3001).Count
    Stop-AllAramis
    if ($before -eq 0) {
        Write-OK "Aucun service ARAMIS en cours - rien a arreter"
    } else {
        Write-OK "Services ARAMIS arretes ($before processus nettoye(s))"
    }
    Write-Host ""
    exit 0
}

# =================================================================
#  CLEANUP HOOKS
# =================================================================

Register-EngineEvent PowerShell.Exiting -SupportEvent -Action {
    foreach ($e in $Script:Procs) {
        try { if ($e.Process -and -not $e.Process.HasExited) { $e.Process.Kill() } } catch {}
    }
} | Out-Null

# =================================================================
#  MAIN
# =================================================================

Write-Banner

# -----------------------------------------------------------------
#  ETAPE 1/7 - PREREQUIS
# -----------------------------------------------------------------

Write-Section "1/7" "Verification des prerequis"

$prereqOK = $true

# Node.js
try {
    $nodeVer = (& node --version 2>&1 | Out-String).Trim()
    if ($nodeVer -match '^v(\d+)') {
        $nodeMajor = [int]$Matches[1]
        if ($nodeMajor -ge 18) {
            Write-OK "Node.js $nodeVer"
        } else {
            Write-FAIL "Node.js $nodeVer detecte - version 18+ requise"
            Write-INFO "Telecharger : https://nodejs.org"
            $prereqOK = $false
        }
    } else {
        Write-FAIL "Version Node.js illisible : $nodeVer"
        $prereqOK = $false
    }
} catch {
    Write-FAIL "Node.js introuvable dans le PATH"
    Write-INFO "Installer depuis : https://nodejs.org"
    $prereqOK = $false
}

# pnpm
try {
    $pnpmVer = (& pnpm --version 2>&1 | Out-String).Trim()
    if ($pnpmVer -match '^(\d+)') {
        $pnpmMajor = [int]$Matches[1]
        if ($pnpmMajor -ge 9) {
            Write-OK "pnpm $pnpmVer"
        } else {
            Write-FAIL "pnpm $pnpmVer detecte - version 9+ requise"
            Write-INFO "Mettre a jour : npm install -g pnpm@latest"
            $prereqOK = $false
        }
    } else {
        Write-FAIL "Version pnpm illisible : $pnpmVer"
        $prereqOK = $false
    }
} catch {
    Write-FAIL "pnpm introuvable dans le PATH"
    Write-INFO "Installer : npm install -g pnpm"
    $prereqOK = $false
}

# PostgreSQL TCP reachability
if (Test-TcpPort -Port 5432) {
    Write-OK "PostgreSQL accessible sur localhost:5432"
} else {
    Write-FAIL "PostgreSQL inaccessible sur localhost:5432"
    Write-INFO "Demarrer PostgreSQL :"
    Write-INFO "  > services.msc  ->  postgresql-x64-*  ->  Demarrer"
    Write-INFO "  > Ou : pg_ctl start -D `"C:\Program Files\PostgreSQL\<ver>\data`""
    $prereqOK = $false
}

# Project structure
$rootPkg = Join-Path $Script:Root 'package.json'
if (-not (Test-Path $rootPkg)) {
    Write-FAIL "package.json introuvable a la racine du projet ($Script:Root)"
    Write-INFO "Le script doit etre lance depuis la racine de MVP_3.0"
    $prereqOK = $false
}

if (-not $prereqOK) {
    Write-Host ""
    Write-Host "  Corrigez les erreurs ci-dessus et relancez le script." -ForegroundColor Red
    Write-Host ""
    exit 1
}

# -----------------------------------------------------------------
#  ETAPE 2/7 - NETTOYAGE DES ANCIENS PROCESSUS
# -----------------------------------------------------------------

Write-Section "2/7" "Nettoyage des sessions precedentes"

$old = Get-AramisProcesses
$portBlockers = @((Get-ProcessOnPort 3000) + (Get-ProcessOnPort 3001))
if ($old.Count -eq 0 -and $portBlockers.Count -eq 0) {
    Write-OK "Aucun processus ARAMIS residuel"
} else {
    if ($old.Count -gt 0) {
        Write-INFO "$($old.Count) processus ARAMIS detecte(s) - arret en cours..."
    }
    if ($portBlockers.Count -gt 0) {
        Write-INFO "Port(s) 3000/3001 occupe(s) par $($portBlockers.Count) processus tiers - liberation..."
    }
    Stop-AllAramis -Quiet
    Start-Sleep -Seconds 1

    # Verify ports are now free
    $stillBlocked = @()
    foreach ($p in @(3000, 3001)) { if (Test-TcpPort -Port $p) { $stillBlocked += $p } }
    if ($stillBlocked.Count -gt 0) {
        Write-WARN "Port(s) toujours occupe(s) : $($stillBlocked -join ', ') - tentative finale..."
        Stop-AllAramis -Quiet
        Start-Sleep -Seconds 2
        $stillBlocked = @()
        foreach ($p in @(3000, 3001)) { if (Test-TcpPort -Port $p) { $stillBlocked += $p } }
        if ($stillBlocked.Count -gt 0) {
            Write-FAIL "Port(s) $($stillBlocked -join ', ') impossibles a liberer"
            Write-INFO "Identifiez les processus : netstat -ano | findstr :$($stillBlocked[0])"
            Write-INFO "Arretez-les manuellement, puis relancez ce script"
            exit 1
        }
    }
    Write-OK "Ports 3000 et 3001 libres"
}

# -----------------------------------------------------------------
#  ETAPE 3/7 - CONFIGURATION DE L'ENVIRONNEMENT
# -----------------------------------------------------------------

Write-Section "3/7" "Configuration de l'environnement"

$globalEnv = Join-Path $Script:Root '.env.local'
$apiEnv    = Join-Path $Script:Root 'apps\api\.env.local'
$workerEnv = Join-Path $Script:Root 'apps\worker\.env.local'
$webEnv    = Join-Path $Script:Root 'apps\web\.env.local'

# Strip BOMs (dotenv chokes on them) by reading + rewriting
foreach ($f in @($globalEnv, $apiEnv, $workerEnv, $webEnv)) {
    if (Test-Path $f) {
        $lines = Read-EnvFileLines $f
        Write-EnvFileLines -file $f -lines $lines
    }
}

# WORKER_API_TOKEN - shared secret between API and Worker
$token = $null
foreach ($f in @($apiEnv, $workerEnv, $globalEnv)) {
    $v = Get-EnvValue $f 'WORKER_API_TOKEN'
    if ($v) { $token = $v; break }
}
if (-not $token) {
    $token = New-SecureToken
    Write-INFO "WORKER_API_TOKEN absent - jeton securise genere"
}
Set-EnvValue $apiEnv    'WORKER_API_TOKEN' $token
Set-EnvValue $workerEnv 'WORKER_API_TOKEN' $token
Write-OK "WORKER_API_TOKEN configure (API + Worker)"

# SESSION_SECRET (>= 32 chars)
$secret = Get-EnvValue $apiEnv 'SESSION_SECRET'
if (-not $secret) { $secret = Get-EnvValue $globalEnv 'SESSION_SECRET' }
if (-not $secret -or $secret.Length -lt 32) {
    $secret = New-SecureToken
    Set-EnvValue $apiEnv 'SESSION_SECRET' $secret
    Write-INFO "SESSION_SECRET genere (64 caracteres)"
}
Write-OK "SESSION_SECRET configure"

# DATABASE_URL
$dbUrl = Get-EnvValue $apiEnv 'DATABASE_URL'
if (-not $dbUrl) { $dbUrl = Get-EnvValue $globalEnv 'DATABASE_URL' }
if (-not $dbUrl) {
    $dbUrl = $Script:DefaultDb
    Write-INFO "DATABASE_URL absent - valeur par defaut utilisee"
}
Set-EnvValue $apiEnv    'DATABASE_URL' $dbUrl
Set-EnvValue $workerEnv 'DATABASE_URL' $dbUrl
Write-OK "DATABASE_URL : $dbUrl"

# RUN_WORKDIR (Windows-compatible path - critical bug fix)
$runWorkdir = Get-EnvValue $workerEnv 'RUN_WORKDIR'
if (-not $runWorkdir -or $runWorkdir -match '^/(tmp|var|home)') {
    $runWorkdir = (Join-Path $env:TEMP 'aramis-runs') -replace '\\', '/'
    Set-EnvValue $workerEnv 'RUN_WORKDIR' $runWorkdir
    Set-EnvValue $apiEnv    'RUN_WORKDIR' $runWorkdir
    Write-INFO "RUN_WORKDIR adapte pour Windows : $runWorkdir"
}
if (-not (Test-Path $runWorkdir)) {
    New-Item -ItemType Directory -Path $runWorkdir -Force | Out-Null
}
Write-OK "RUN_WORKDIR : $runWorkdir"

# NEXT_PUBLIC_API_BASE_URL (frontend -> backend)
if (-not (Get-EnvValue $webEnv 'NEXT_PUBLIC_API_BASE_URL')) {
    Set-EnvValue $webEnv 'NEXT_PUBLIC_API_BASE_URL' 'http://localhost:3001'
}
Write-OK "Frontend configure pour http://localhost:3001"

# NODE_ENV
foreach ($f in @($apiEnv, $workerEnv)) {
    if (-not (Get-EnvValue $f 'NODE_ENV')) {
        Set-EnvValue $f 'NODE_ENV' 'development'
    }
}

# -----------------------------------------------------------------
#  ETAPE 4/7 - BASE DE DONNEES
# -----------------------------------------------------------------

Write-Section "4/7" "Base de donnees PostgreSQL"

$ensureScript = $Script:EnsureDb
if (-not (Test-Path $ensureScript)) {
    Write-FAIL "Script ensure-db.cjs introuvable : $ensureScript"
    Write-INFO "Le projet est peut-etre incomplet - re-clonez le depot"
    exit 1
}

# Run from apps/api directory so 'pg' resolves via pnpm workspace links
$apiDir = Join-Path $Script:Root 'apps\api'
if (-not (Test-Path (Join-Path $apiDir 'node_modules'))) {
    Write-INFO "node_modules absent dans apps/api - sera cree a l'etape 5"
    Write-INFO "Verification BDD reportee apres l'installation des dependances"
    $skipDbCheck = $true
} else {
    $skipDbCheck = $false
}

function Resolve-DatabaseAccess {
    param([string]$InitialUrl)
    $currentUrl = $InitialUrl
    $maxAttempts = 3

    for ($attempt = 1; $attempt -le $maxAttempts; $attempt++) {
        Write-Host "  " -NoNewline
        Write-Host "[ .. ]" -ForegroundColor DarkYellow -NoNewline
        Write-Host "  Verification de la base 'aramis'..." -NoNewline

        $result = Invoke-DbCheck -DbUrl $currentUrl
        Write-Host "`r" -NoNewline

        if ($result -match '^OK_EXISTS') {
            Write-OK "Base 'aramis' existante                                                    "
            return @{ Success = $true; Url = $currentUrl }
        }
        if ($result -match '^OK_CREATED') {
            Write-OK "Base 'aramis' creee automatiquement                                        "
            return @{ Success = $true; Url = $currentUrl }
        }

        Write-Host "                                                                              `r" -NoNewline

        if ($result -match '^ERROR:AUTH') {
            Write-WARN "Identifiants PostgreSQL invalides pour la connexion locale"
            if ($attempt -lt $maxAttempts) {
                Write-INFO "Tentative $attempt/$($maxAttempts - 1) - saisissez les bons identifiants :"
                $creds = Read-CredentialsInteractive -DefaultUser 'postgres'
                $currentUrl = Build-DatabaseUrl -User $creds.User -Password $creds.Password
                continue
            }
            Write-FAIL "Authentification echouee apres $maxAttempts tentatives"
            Write-INFO "Verifiez vos identifiants PostgreSQL dans pgAdmin ou la console psql"
            return @{ Success = $false; Url = $currentUrl }
        }
        if ($result -match '^ERROR:NETWORK') {
            Write-FAIL "PostgreSQL injoignable - port ferme ou pare-feu actif"
            return @{ Success = $false; Url = $currentUrl }
        }
        if ($result -match '^ERROR:NO_ADMIN_DB') {
            Write-FAIL "Base systeme 'postgres' introuvable - installation PostgreSQL incomplete"
            return @{ Success = $false; Url = $currentUrl }
        }

        Write-FAIL "Erreur PostgreSQL inattendue"
        Write-INFO "Detail : $result"
        return @{ Success = $false; Url = $currentUrl }
    }
    return @{ Success = $false; Url = $currentUrl }
}

if (-not $skipDbCheck) {
    $dbAccess = Resolve-DatabaseAccess -InitialUrl $dbUrl
    if (-not $dbAccess.Success) {
        Write-Host ""
        exit 1
    }
    if ($dbAccess.Url -ne $dbUrl) {
        # Persist the working credentials for the API and Worker
        $dbUrl = $dbAccess.Url
        Set-EnvValue $apiEnv    'DATABASE_URL' $dbUrl
        Set-EnvValue $workerEnv 'DATABASE_URL' $dbUrl
        Write-INFO "Identifiants sauvegardes dans apps/api/.env.local et apps/worker/.env.local"
    }
}

# -----------------------------------------------------------------
#  ETAPE 5/7 - DEPENDANCES
# -----------------------------------------------------------------

Write-Section "5/7" "Dependances Node.js"

$nodeModules = Join-Path $Script:Root 'node_modules'
$pnpmLock    = Join-Path $Script:Root 'pnpm-lock.yaml'
$needInstall = $Reset -or (-not (Test-Path $nodeModules))

# Smart staleness check : node_modules older than pnpm-lock.yaml
if (-not $needInstall -and (Test-Path $pnpmLock) -and (Test-Path $nodeModules)) {
    $lockTime = (Get-Item $pnpmLock).LastWriteTime
    $modTime  = (Get-Item $nodeModules).LastWriteTime
    if ($lockTime -gt $modTime.AddMinutes(1)) {
        Write-INFO "pnpm-lock.yaml plus recent que node_modules - reinstallation"
        $needInstall = $true
    }
}

if ($needInstall) {
    Write-Host "  " -NoNewline
    Write-Host "[ .. ]" -ForegroundColor DarkYellow -NoNewline
    Write-Host "  pnpm install en cours (1-2 minutes)..."

    $installLog = Join-Path $Script:LogDir 'install.log'
    "" | Set-Content $installLog -Encoding UTF8

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName               = "cmd.exe"
    $psi.Arguments              = "/c pnpm install"
    $psi.WorkingDirectory       = $Script:Root
    $psi.UseShellExecute        = $false
    $psi.CreateNoWindow         = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError  = $true

    $inst = New-Object System.Diagnostics.Process
    $inst.StartInfo = $psi
    $instLog = $installLog
    $inst.add_OutputDataReceived({ param($s,$e) if ($null -ne $e.Data) { try { [System.IO.File]::AppendAllText($instLog, $e.Data + "`r`n") } catch {} } })
    $inst.add_ErrorDataReceived({  param($s,$e) if ($null -ne $e.Data) { try { [System.IO.File]::AppendAllText($instLog, $e.Data + "`r`n") } catch {} } })
    $null = $inst.Start()
    $inst.BeginOutputReadLine()
    $inst.BeginErrorReadLine()

    # Live spinner during install
    $spinChars = @('|', '/', '-', '\'); $spinIdx = 0
    $startInst = Get-Date
    while (-not $inst.HasExited) {
        $spin = $spinChars[$spinIdx % 4]; $spinIdx++
        $elapsed = [int]((Get-Date) - $startInst).TotalSeconds
        $msg = Get-LastInterestingLogLine -LogFile $installLog -MaxLen 50
        $hint = if ($msg) { "  >> $msg" } else { '' }
        $line = "`r  [ $spin  ]  pnpm install  ($($elapsed)s)$hint"
        Write-Host $line.PadRight(100) -ForegroundColor DarkYellow -NoNewline
        Start-Sleep -Milliseconds 300
    }
    Write-Host "`r" -NoNewline

    if ($inst.ExitCode -eq 0) {
        Write-OK "Dependances installees                                                              "
    } else {
        Write-FAIL "pnpm install a echoue (code $($inst.ExitCode))                                       "
        Write-Diagnosis "pnpm install" $installLog "Verifiez votre connexion internet ou les permissions du repertoire."
        exit 1
    }

    # Re-run DB check now that node_modules exists
    if ($skipDbCheck) {
        $dbAccess = Resolve-DatabaseAccess -InitialUrl $dbUrl
        if (-not $dbAccess.Success) {
            Write-Host ""
            exit 1
        }
        if ($dbAccess.Url -ne $dbUrl) {
            $dbUrl = $dbAccess.Url
            Set-EnvValue $apiEnv    'DATABASE_URL' $dbUrl
            Set-EnvValue $workerEnv 'DATABASE_URL' $dbUrl
            Write-INFO "Identifiants sauvegardes dans les fichiers .env.local"
        }
    }
} else {
    Write-OK "node_modules present (utilisez -Reset pour forcer la reinstallation)"
}

# -----------------------------------------------------------------
#  ETAPE 6/7 - DEMARRAGE DES SERVICES
# -----------------------------------------------------------------

Write-Section "6/7" "Demarrage des services"

# === API ===
$apiSvc = $Script:Services | Where-Object { $_.Name -eq 'api' }
$apiLog = Join-Path $Script:LogDir 'api.log'
$apiProc = Start-NodeService -Name 'api' -Filter $apiSvc.Filter -LogFile $apiLog

$apiReady = Wait-ForServiceReady `
    -Label "API (port $($apiSvc.Port))" `
    -HealthUrl $apiSvc.HealthUrl `
    -TimeoutSec $apiSvc.Timeout `
    -Process $apiProc `
    -LogFile $apiLog

if (-not $apiReady) {
    Write-FAIL "L'API n'est pas prete dans les delais (timeout : $($apiSvc.Timeout)s)"
    Write-Diagnosis "API" $apiLog "Causes typiques : DATABASE_URL invalide, migration en echec, port 3001 verrouille"
    Stop-AllAramis -Quiet
    exit 1
}

# === Worker ===
$workerSvc = $Script:Services | Where-Object { $_.Name -eq 'worker' }
$workerLog = Join-Path $Script:LogDir 'worker.log'
$workerProc = Start-NodeService -Name 'worker' -Filter $workerSvc.Filter -LogFile $workerLog

# Worker has no health endpoint - just verify it doesn't crash in 8s
Write-Host "  " -NoNewline
Write-Host "[ .. ]" -ForegroundColor DarkYellow -NoNewline
Write-Host "  Worker - verification de la stabilite..." -NoNewline
$crashed = $false
for ($i = 0; $i -lt 8; $i++) {
    Start-Sleep -Seconds 1
    if ($workerProc.HasExited) { $crashed = $true; break }
}
Write-Host "`r" -NoNewline

if ($crashed) {
    Write-FAIL "Le Worker a crashe immediatement (code $($workerProc.ExitCode))                              "
    Write-Diagnosis "Worker" $workerLog "Causes : WORKER_API_TOKEN invalide, DATABASE_URL inaccessible, ARAMIS_BINARY_PATH errone"
    Stop-AllAramis -Quiet
    exit 1
}
Write-OK "Worker actif (PID $($workerProc.Id))                                                       "

# === Web ===
$webSvc = $Script:Services | Where-Object { $_.Name -eq 'web' }
$webLog = Join-Path $Script:LogDir 'web.log'
$webProc = Start-NodeService -Name 'web' -Filter $webSvc.Filter -LogFile $webLog

$webReady = Wait-ForServiceReady `
    -Label "Frontend (port $($webSvc.Port))" `
    -HealthUrl $webSvc.HealthUrl `
    -TimeoutSec $webSvc.Timeout `
    -Process $webProc `
    -LogFile $webLog

if (-not $webReady) {
    Write-FAIL "Le Frontend n'est pas pret dans les delais (timeout : $($webSvc.Timeout)s)"
    Write-Diagnosis "Frontend" $webLog "Causes : erreur de compilation Next.js, port 3000 occupe, dependance manquante"
    Stop-AllAramis -Quiet
    exit 1
}

# -----------------------------------------------------------------
#  ETAPE 7/7 - FINALISATION
# -----------------------------------------------------------------

Write-Section "7/7" "Validation finale"

# Final sanity check : both endpoints must answer cleanly
$apiCheck = $false
try {
    $r = Invoke-WebRequest -Uri 'http://localhost:3001/health' -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    $apiCheck = ($r.StatusCode -eq 200)
} catch {}

$webCheck = $false
try {
    $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
    $webCheck = ($r.StatusCode -lt 500)
} catch [System.Net.WebException] {
    $webCheck = ($null -ne $_.Exception.Response)
} catch {}

if ($apiCheck) { Write-OK "API repond sur http://localhost:3001/health" } else { Write-WARN "API ne repond plus correctement" }
if ($webCheck) { Write-OK "Frontend repond sur http://localhost:3000"    } else { Write-WARN "Frontend ne repond plus correctement" }

# =================================================================
#  SUCCES
# =================================================================

$border = "=" * 60
Write-Host ""
Write-Host "  $border" -ForegroundColor Green
Write-Host "       ARAMIS est pret  -  Bon travail !" -ForegroundColor Green
Write-Host "  $border" -ForegroundColor Green
Write-Host ""
Write-Host "  Frontend  :  " -NoNewline; Write-Host "http://localhost:3000" -ForegroundColor White
Write-Host "  API       :  " -NoNewline; Write-Host "http://localhost:3001" -ForegroundColor White
Write-Host ""
Write-Host "  Comptes de demonstration :" -ForegroundColor DarkGray
Write-Host "    demo@aramis.ai    /  demo123    " -NoNewline -ForegroundColor DarkGray
Write-Host "(utilisateur)" -ForegroundColor DarkGray
Write-Host "    admin@aramis.ai   /  admin123   " -NoNewline -ForegroundColor DarkGray
Write-Host "(administrateur)" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  Logs des services : " -NoNewline -ForegroundColor DarkGray
Write-Host $Script:LogDir -ForegroundColor DarkGray
Write-Host "  Pour arreter      : " -NoNewline -ForegroundColor DarkGray
Write-Host ".\start.ps1 -Stop" -ForegroundColor DarkGray
Write-Host "                      ou Ctrl+C dans cette fenetre" -ForegroundColor DarkGray
Write-Host ""

if (-not $NoBrowser) {
    Start-Process "http://localhost:3000" -ErrorAction SilentlyContinue
}

# =================================================================
#  SURVEILLANCE EN CONTINU
# =================================================================

Write-Host "  Surveillance active - Ctrl+C pour arreter proprement" -ForegroundColor DarkCyan
Write-Host ""

try {
    while ($true) {
        Start-Sleep -Seconds 5
        foreach ($entry in $Script:Procs) {
            if ($entry.Process.HasExited) {
                $ts = Get-Date -Format 'HH:mm:ss'
                Write-Host ""
                Write-FAIL "[$ts] $($entry.Name) s'est arrete (code : $($entry.Process.ExitCode))"
                Write-INFO "Log : $($entry.LogFile)"
                $tail = @(Get-Content $entry.LogFile -Tail 5 -ErrorAction SilentlyContinue)
                foreach ($line in $tail) { if (-not [string]::IsNullOrWhiteSpace($line)) { Write-INFO $line } }
                Write-Host ""
                Write-Host "  Pour redemarrer : .\start.ps1" -ForegroundColor DarkCyan
                Write-Host ""
                Stop-AllAramis -Quiet
                exit 1
            }
        }
    }
} finally {
    Stop-AllAramis -Quiet
}
