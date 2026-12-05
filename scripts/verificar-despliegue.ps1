# ==============================================================================
# SERVIGEST ECUADOR — Verificación posterior al despliegue de la API en Render
# ==============================================================================
# Uso:
#   .\scripts\verificar-despliegue.ps1
#   .\scripts\verificar-despliegue.ps1 -ApiUrl https://servigest-api.onrender.com
#
# Comprueba health (con base de datos), OpenAPI y login con una cuenta demo.
# Las credenciales demo deben rotarse antes de publicar el sistema.
# ==============================================================================

param(
    [string]$ApiUrl = 'https://servigest-api.onrender.com',
    [string]$Email = 'admin@servigest.ec',
    [string]$Password = 'ServiGest2026*'
)

# Se normaliza la URL base para evitar doble barra al concatenar rutas.
$base = $ApiUrl.TrimEnd('/')
$fallos = 0

<#
    Ejecuta una comprobación y contabiliza el resultado.
#>
function Probar-Paso {
    param(
        [string]$Nombre,
        [scriptblock]$Accion
    )

    # Bloque con manejo controlado de errores: cualquier excepción cuenta como fallo.
    try {
        $correcto = & $Accion
        if ($correcto) {
            Write-Host "[OK]   $Nombre" -ForegroundColor Green
        } else {
            Write-Host "[FAIL] $Nombre" -ForegroundColor Red
            $script:fallos++
        }
    } catch {
        Write-Host "[FAIL] $Nombre - $($_.Exception.Message)" -ForegroundColor Red
        $script:fallos++
    }
}

Write-Host "Verificando API en $base"

# Condición: la sonda debe informar status UP y db UP.
Probar-Paso 'GET /api/health (status UP, db UP)' {
    $respuesta = Invoke-RestMethod -Uri "$base/api/health" -TimeoutSec 30
    return ($respuesta.status -eq 'UP' -and $respuesta.db -eq 'UP')
}

# Condición: el documento OpenAPI debe estar disponible y declarar rutas.
Probar-Paso 'GET /api/openapi.json' {
    $respuesta = Invoke-RestMethod -Uri "$base/api/openapi.json" -TimeoutSec 30
    return ($null -ne $respuesta.paths -and $respuesta.paths.PSObject.Properties.Count -gt 0)
}

# Condición: el login demo debe devolver un accessToken.
Probar-Paso 'POST /api/auth/login (cuenta demo)' {
    $cuerpo = @{ email = $Email; password = $Password } | ConvertTo-Json
    $respuesta = Invoke-RestMethod -Uri "$base/api/auth/login" -Method Post -Body $cuerpo -ContentType 'application/json' -TimeoutSec 30
    return (-not [string]::IsNullOrWhiteSpace($respuesta.data.accessToken))
}

# Condición: solo se considera exitosa la verificación si todos los pasos pasaron.
if ($fallos -gt 0) {
    Write-Host "Verificación terminada con $fallos fallo(s)." -ForegroundColor Red
    exit 1
}

Write-Host 'Verificación completada: API, base de datos, OpenAPI y login responden.' -ForegroundColor Green
