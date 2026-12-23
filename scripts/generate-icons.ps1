# FallenAverage icon generator.
# Draws the "unplug" power mark onto a sage rounded square, at every size
# the PWA manifest needs, plus a favicon and an apple-touch icon.
# Run: npm run icons   (or: powershell -ExecutionPolicy Bypass -File scripts/generate-icons.ps1)

Add-Type -AssemblyName System.Drawing

$ErrorActionPreference = 'Stop'

$sage  = [System.Drawing.Color]::FromArgb(0x7C, 0x9A, 0x82)
$white = [System.Drawing.Color]::White

$root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$iconsDir = Join-Path $root 'public\icons'
New-Item -ItemType Directory -Force -Path $iconsDir | Out-Null
$pubDir = Join-Path $root 'public'
New-Item -ItemType Directory -Force -Path $pubDir | Out-Null

function New-Canvas([int]$size) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::Transparent)
    return @{ Bmp = $bmp; G = $g }
}

function Draw-RoundedSquare($g, [int]$size, [double]$radiusRatio) {
    $radius = [int]($size * $radiusRatio)
    $d = $radius * 2
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddArc(0, 0, $d, $d, 180, 90)
    $path.AddArc($size - 1 - $d, 0, $d, $d, 270, 90)
    $path.AddArc($size - 1 - $d, $size - 1 - $d, $d, $d, 0, 90)
    $path.AddArc(0, $size - 1 - $d, $d, $d, 90, 90)
    $path.CloseFigure()
    $brush = New-Object System.Drawing.SolidBrush($sage)
    $g.FillPath($brush, $path)
    $brush.Dispose()
    $path.Dispose()
}

function Draw-PowerMark($g, [double]$cx, [double]$cy, [double]$basis) {
    # basis = overall mark scale (ring radius = 0.234 * basis)
    $stroke = $basis * 0.086
    $r = $basis * 0.234
    $pen = New-Object System.Drawing.Pen($white, [float]$stroke)
    $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
    $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round

    # ring with a 60-degree gap centred at the top
    $rect = New-Object System.Drawing.RectangleF(
        [float]($cx - $r), [float]($cy - $r), [float]($r * 2), [float]($r * 2))
    $g.DrawArc($pen, $rect, 300, 300)

    # vertical bar from just below centre to above the gap
    $g.DrawLine($pen, [float]$cx, [float]($cy + $basis * 0.02), [float]$cx, [float]($cy - $r - $basis * 0.05))
    $pen.Dispose()
}

function Save-Png($bmp, $path) {
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    Write-Output "wrote $path"
}

# --- rounded app icons (PWA + favicon) ---
foreach ($size in 192, 512, 32) {
    $c = New-Canvas $size
    Draw-RoundedSquare $c.G $size 0.2246
    $basis = $size * 0.86
    Draw-PowerMark $c.G ($size / 2) ($size / 2) $basis
    if ($size -eq 32) {
        Save-Png $c.Bmp (Join-Path $pubDir 'favicon-32.png')
    } else {
        Save-Png $c.Bmp (Join-Path $iconsDir "icon-$size.png")
    }
    $c.G.Dispose(); $c.Bmp.Dispose()
}

# --- maskable icon: full-bleed sage square, mark in the safe zone ---
$c = New-Canvas 512
$bg = New-Object System.Drawing.SolidBrush($sage)
$c.G.FillRectangle($bg, 0, 0, 512, 512)
$bg.Dispose()
Draw-PowerMark $c.G 256 256 (512 * 0.55)
Save-Png $c.Bmp (Join-Path $iconsDir 'maskable-512.png')
$c.G.Dispose(); $c.Bmp.Dispose()

# --- apple touch icon: flat square, mark slightly larger ---
$c = New-Canvas 180
$bg = New-Object System.Drawing.SolidBrush($sage)
$c.G.FillRectangle($bg, 0, 0, 180, 180)
$bg.Dispose()
Draw-PowerMark $c.G 90 90 (180 * 0.62)
Save-Png $c.Bmp (Join-Path $iconsDir 'apple-touch-icon.png')
$c.G.Dispose(); $c.Bmp.Dispose()

Write-Output 'All icons generated.'
