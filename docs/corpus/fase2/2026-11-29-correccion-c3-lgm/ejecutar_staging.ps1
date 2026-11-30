# ejecutar_staging.ps1 — C3 · HN:LEY_GARANTIAS_MOBILIARIAS · lote C3_LGM_RESIDUOS_OCR
# Generado por scripts/olas/paquete-ola.ts. NO EDITAR: el manifiesto fija la huella de cada SQL.
# Destino exclusivo: aicakncgtuiiuomflkqj
# Pasos:
#   1. staging/01_respaldo_staging.sql  (sha256 3e0bd1b528e08378…)  [requiere firma CLO]
#   2. staging/02_correccion_staging.sql  (sha256 03a227a3abaa3daa…)  [requiere firma CLO]
#
# Uso (se sitúa solo en la raíz del repo):  pwsh -File <ruta>\ejecutar_staging.ps1 [-DesdePaso N] [-HastaPaso M]
param([int]$DesdePaso = 0, [int]$HastaPaso = 98)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$manifiesto = Join-Path $PSScriptRoot 'manifiesto.json'
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
Push-Location $raiz
$bstr = [IntPtr]::Zero
$secreto = $null
try {
  Write-Host '== C3 · HN:LEY_GARANTIAS_MOBILIARIAS → STAGING (aicakncgtuiiuomflkqj) ==' -ForegroundColor Cyan
  $refTecleado = Read-Host 'Teclee el project ref de destino para confirmar'
  if ($refTecleado -ne 'aicakncgtuiiuomflkqj') { throw 'Project ref no coincide. Abortado sin conectar.' }
  if ($DesdePaso -le 4 -and $HastaPaso -ge 4 -or 'staging' -eq 'prod') {
    $confirmacion = Read-Host 'Escriba exactamente: PROMOVER C3_LGM_RESIDUOS_OCR A STAGING'
    if ($confirmacion -cne 'PROMOVER C3_LGM_RESIDUOS_OCR A STAGING') { throw 'Frase de confirmación incorrecta. Abortado sin conectar.' }
  }
  $secreto = Read-Host 'DATABASE_URL (entrada oculta)' -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secreto)
  $env:DATABASE_URL = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  npx --no-install tsx scripts/olas/ejecutar-sql.ts --manifiesto $manifiesto --destino staging --ref aicakncgtuiiuomflkqj --desde $DesdePaso --hasta $HastaPaso
  if ($LASTEXITCODE -ne 0) { throw "El ejecutor terminó con código $LASTEXITCODE (la transacción fallida se revirtió)." }
  Write-Host 'OK: pasos completados.' -ForegroundColor Green
}
finally {
  Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
  if ($bstr -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
  if ($secreto) { $secreto.Dispose() }
  Remove-Variable secreto, bstr, refTecleado, confirmacion -ErrorAction SilentlyContinue
  [GC]::Collect()
  Pop-Location
  Write-Host 'Variables de sesión borradas.' -ForegroundColor DarkGray
}
