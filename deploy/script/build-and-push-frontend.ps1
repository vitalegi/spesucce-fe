# Compila il frontend alla versione indicata (dal tag vX.Y.Z) con le variabili di produzione, costruisce l'immagine
# linux/amd64 + linux/arm64 e la pubblica su Docker Hub come vitalegi/spesucce-fe:X.Y.Z e :latest.
# Uso: .\spesucce-fe\deploy\script\build-and-push-frontend.ps1 -baseDir C:\a\projects\spesucce -version 0.1.0
# Requisiti: Docker con buildx e `docker login` fatto, pnpm, file .env.production.local (vedi docs/release.md).
param(
    [Parameter(Mandatory = $true)][string]$baseDir,
    [Parameter(Mandatory = $true)][string]$version
)

$ErrorActionPreference = "Stop"

# Esegue un comando esterno e si ferma se fallisce (funziona anche con Windows PowerShell 5.1)
function Invoke-Checked([scriptblock]$command) {
    & $command
    if ($LASTEXITCODE -ne 0) { throw "Comando fallito (exit $LASTEXITCODE): $command" }
}

$frontendDir = Join-Path $baseDir "spesucce-fe"
$image = "vitalegi/spesucce-fe"
$required = @("VITE_COGNITO_DOMAIN", "VITE_COGNITO_CLIENT_ID", "VITE_REDIRECT_URI", "VITE_PRIMEUI_LICENSE")

Push-Location $frontendDir
try {
    # L'immagine deve corrispondere esattamente al codice del tag
    if (git status --porcelain) { throw "spesucce-fe ha modifiche non committate" }
    if ((git rev-parse HEAD) -ne (git rev-parse "v$version^{commit}")) {
        throw "HEAD di spesucce-fe non e' il tag v$version (git checkout v$version oppure bump-version.ps1)"
    }
    $packageVersion = (Get-Content package.json -Raw | ConvertFrom-Json).version
    if ($packageVersion -ne $version) { throw "La versione in package.json e' $packageVersion, non $version" }

    # Le variabili VITE_* finiscono nel bundle: in produzione vengono da .env.production.local (non versionato),
    # che in modalita' production prevale su .env.local (valori di sviluppo)
    if (-not (Test-Path ".env.production.local")) { throw "Manca .env.production.local con le variabili di produzione" }
    $prodEnv = Get-Content ".env.production.local" | Where-Object { $_ -match '^\s*[A-Z_]+\s*=' }
    foreach ($name in $required) {
        if (-not ($prodEnv | Where-Object { $_ -match "^\s*$name\s*=\s*\S" })) { throw "$name mancante in .env.production.local" }
    }
    if (Get-Content ".env.local", ".env.production.local" -ErrorAction SilentlyContinue | Where-Object { $_ -match '^\s*VITE_SANDBOX_USER\s*=' }) {
        throw "VITE_SANDBOX_USER e' valorizzata (.env.local o .env.production.local): il login simulato non va in produzione"
    }
    $redirect = ($prodEnv | Where-Object { $_ -match '^\s*VITE_REDIRECT_URI\s*=' }) -replace '^\s*VITE_REDIRECT_URI\s*=\s*', ''
    if ($redirect -match 'localhost|127\.0\.0\.1') { throw "VITE_REDIRECT_URI di produzione punta a $redirect" }

    Invoke-Checked { pnpm install --frozen-lockfile }
    Invoke-Checked { pnpm build }
    Invoke-Checked { docker buildx build --platform linux/amd64,linux/arm64 `
        -f docker/Dockerfile -t "${image}:$version" -t "${image}:latest" --push . }
}
finally { Pop-Location }

Write-Host "Immagini pubblicate: ${image}:$version (+ :latest)"
