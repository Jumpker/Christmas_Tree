# 从参考工程的满钻雪花相框生成 Android 启动图标（需要 Windows PowerShell + System.Drawing）
# 用法：powershell -ExecutionPolicy Bypass -File scripts/generate-icons.ps1
param(
    [string]$Source = (Join-Path $PSScriptRoot '..\web\assets\diamond-frame.png'),
    [string]$ResDir = (Join-Path $PSScriptRoot '..\android\app\src\main\res')
)
Add-Type -AssemblyName System.Drawing

$sourcePath = (Resolve-Path $Source).Path
$resRoot = (Resolve-Path $ResDir).Path
$script:frameImg = [System.Drawing.Image]::FromFile($sourcePath)

# 各密度：目录名 -> [legacy 图标边长 px, adaptive foreground 边长 px]
$densities = @(
    @('mdpi', 48, 108),
    @('hdpi', 72, 162),
    @('xhdpi', 96, 216),
    @('xxhdpi', 144, 324),
    @('xxxhdpi', 192, 432)
)

function Initialize-Graphics($g, [int]$size, [bool]$opaque) {
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    if ($opaque) {
        $g.Clear([System.Drawing.Color]::FromArgb(255, 4, 11, 30))
    } else {
        $g.Clear([System.Drawing.Color]::Transparent)
    }
}

function Draw-Frame($g, [int]$size, [double]$heightFraction) {
    $img = $script:frameImg
    $ratio = $img.Width / $img.Height
    $h = $size * $heightFraction
    $w = $h * $ratio
    $x = ($size - $w) / 2.0
    $y = ($size - $h) / 2.0
    $dest = [System.Drawing.RectangleF]::new([single]$x, [single]$y, [single]$w, [single]$h)
    $g.DrawImage($img, $dest)
}

try {
    foreach ($d in $densities) {
        $name = $d[0]; $legacy = [int]$d[1]; $fg = [int]$d[2]
        $dir = Join-Path $resRoot "mipmap-$name"
        New-Item -ItemType Directory -Force -Path $dir | Out-Null

        # 旧式/降级启动图标：深空底色 + 居中相框
        $bmp1 = [System.Drawing.Bitmap]::new($legacy, $legacy, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $g1 = [System.Drawing.Graphics]::FromImage($bmp1)
        Initialize-Graphics $g1 $legacy $true
        Draw-Frame $g1 $legacy 0.68
        $bmp1.Save((Join-Path $dir 'ic_launcher.png'), [System.Drawing.Imaging.ImageFormat]::Png)
        $g1.Dispose(); $bmp1.Dispose()

        # 自适应图标前景：透明底 + 相框（留在 108dp 画布安全区内）
        $bmp2 = [System.Drawing.Bitmap]::new($fg, $fg, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
        $g2 = [System.Drawing.Graphics]::FromImage($bmp2)
        Initialize-Graphics $g2 $fg $false
        Draw-Frame $g2 $fg 0.62
        $bmp2.Save((Join-Path $dir 'ic_launcher_foreground.png'), [System.Drawing.Imaging.ImageFormat]::Png)
        $g2.Dispose(); $bmp2.Dispose()
    }
    Write-Host "Icons generated from $sourcePath into $resRoot"
} finally {
    $script:frameImg.Dispose()
}
