# ejecutar_staging_ola17.ps1 — OLA 17 · Ley de Inquilinato · carga en STAGING (aicakncgtuiiuomflkqj)
# NO EDITAR: manifiesto_staging.json fija la huella de 01_staging_carga.sql. La carga es un solo BEGIN/COMMIT que falla cerrado.
# Solo staging. Producción y reversión (paso 99) quedan sin autorizar.
# Uso (se sitúa solo en la raíz del repo):  pwsh -File <ruta>\ejecutar_staging_ola17.ps1
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$manifiesto = Join-Path $PSScriptRoot 'manifiesto_staging.json'
$raiz = (Resolve-Path (Join-Path $PSScriptRoot '../../../..')).Path
Push-Location $raiz
$bstr = [IntPtr]::Zero
$secreto = $null
try {
  Write-Host '== OLA 17 · carga en STAGING (aicakncgtuiiuomflkqj) · 91 filas ==' -ForegroundColor Cyan
  $refTecleado = Read-Host 'Teclee el project ref de destino para confirmar'
  if ($refTecleado -ne 'aicakncgtuiiuomflkqj') { throw 'Project ref no coincide. Abortado sin conectar.' }
  $confirmacion = Read-Host 'Escriba exactamente: CARGAR OLA17 EN STAGING'
  if ($confirmacion -cne 'CARGAR OLA17 EN STAGING') { throw 'Frase de confirmación incorrecta. Abortado sin conectar.' }
  $secreto = Read-Host 'DATABASE_URL de STAGING (entrada oculta)' -AsSecureString
  $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secreto)
  $env:DATABASE_URL = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
  npx --no-install tsx scripts/olas/ejecutar-sql.ts --manifiesto $manifiesto --destino staging --ref aicakncgtuiiuomflkqj --desde 1 --hasta 1
  if ($LASTEXITCODE -ne 0) { throw "El ejecutor terminó con código $LASTEXITCODE (la transacción fallida se revirtió)." }
  Write-Host 'OK: carga OLA 17 en STAGING completada. Verificar con la auditoría de solo lectura.' -ForegroundColor Green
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
