$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$project = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$dest = Join-Path $project 'release/store/assets'
[void](New-Item -ItemType Directory -Force -Path $dest)
foreach ($size in 16, 32, 48, 128) {
    Copy-Item -LiteralPath (Join-Path $project "icons/icon$size.png") -Destination (Join-Path $dest "icon$size.png")
}
$mark = [Drawing.Image]::FromFile((Join-Path $project 'icons/icon128.png'))
try {
    foreach ($tile in @(
        @{ Name = 'promo-small'; Width = 440; Height = 280; Mark = 74; Title = 48; Subtitle = 17 },
        @{ Name = 'promo-marquee'; Width = 1400; Height = 560; Mark = 182; Title = 128; Subtitle = 44 }
    )) {
        $bitmap = [Drawing.Bitmap]::new($tile.Width, $tile.Height, [Drawing.Imaging.PixelFormat]::Format24bppRgb)
        $canvas = [Drawing.Graphics]::FromImage($bitmap)
        $title = [Drawing.Font]::new('Segoe UI', $tile.Title, [Drawing.FontStyle]::Bold, [Drawing.GraphicsUnit]::Pixel)
        $subtitle = [Drawing.Font]::new('Segoe UI', $tile.Subtitle, [Drawing.FontStyle]::Regular, [Drawing.GraphicsUnit]::Pixel)
        $muted = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(222, 242, 231))
        try {
            $canvas.Clear([Drawing.Color]::FromArgb(18, 77, 56))
            $canvas.InterpolationMode = [Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
            $canvas.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit
            $left = [int]($tile.Width * 0.10)
            $middle = [int]($tile.Height * 0.5)
            $canvas.DrawImage($mark, $left, $middle - [int]($tile.Mark / 2), $tile.Mark, $tile.Mark)
            $textX = [single]($left + $tile.Mark + $tile.Width * 0.035)
            $canvas.DrawString('Salli', $title, [Drawing.Brushes]::White, $textX, [single]($middle - $tile.Title))
            $canvas.DrawString('Salawat Writing Assistant', $subtitle, $muted, $textX, [single]($middle + $tile.Title * 0.23))
            $bitmap.Save((Join-Path $dest ($tile.Name + '.png')), [Drawing.Imaging.ImageFormat]::Png)
        } finally {
            $muted.Dispose()
            $subtitle.Dispose()
            $title.Dispose()
            $canvas.Dispose()
            $bitmap.Dispose()
        }
    }
} finally { $mark.Dispose() }
