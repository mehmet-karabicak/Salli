param([string]$Destination)

$ErrorActionPreference = 'Stop'
$project = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if (-not $Destination) { $Destination = Join-Path $project 'release' }
[void](New-Item -ItemType Directory -Force -Path $Destination)
$Destination = (Resolve-Path $Destination).Path
$manifest = Get-Content -Raw -LiteralPath (Join-Path $project 'manifest.json') | ConvertFrom-Json
if ($manifest.manifest_version -ne 3 -or $manifest.version -notmatch '^\d+(\.\d+){1,3}$') {
    throw 'Expected a versioned Manifest V3 package.'
}

$entries = [Collections.Generic.List[string]]::new()
$entries.AddRange([string[]]@('manifest.json', 'LICENSE'))
foreach ($dir in 'src', 'icons') {
    foreach ($file in Get-ChildItem -LiteralPath (Join-Path $project $dir) -File -Recurse) {
        $relative = [IO.Path]::GetRelativePath($project, $file.FullName).Replace('\', '/')
        if ($relative -notmatch '^(src/[a-z0-9.-]+/[a-z0-9.-]+\.(css|html|js)|icons/icon(16|32|48|128)\.png)$') {
            throw "Unexpected runtime file: $relative"
        }
        $entries.Add($relative)
    }
}
$entries.Sort([StringComparer]::Ordinal)

function Assert-Entry([string]$relative) {
    if (-not $entries.Contains($relative)) { throw "Missing runtime reference: $relative" }
}
$worker = $manifest.background.service_worker
foreach ($path in @($worker, $manifest.action.default_popup, $manifest.options_ui.page)) { Assert-Entry $path }
foreach ($table in @($manifest.icons, $manifest.action.default_icon)) {
    foreach ($icon in $table.PSObject.Properties) {
        Assert-Entry $icon.Value
        $png = [IO.File]::ReadAllBytes((Join-Path $project $icon.Value))
        if ($png.Length -lt 24 -or [Convert]::ToHexString($png[0..7]) -ne '89504E470D0A1A0A' -or
            [Convert]::ToHexString($png[12..15]) -ne '49484452' -or
            [Convert]::ToHexString($png[16..19]) -ne ('{0:X8}' -f [int]$icon.Name) -or
            [Convert]::ToHexString($png[20..23]) -ne ('{0:X8}' -f [int]$icon.Name)) {
            throw "Invalid icon: $($icon.Value)"
        }
    }
}
$workerText = Get-Content -Raw -LiteralPath (Join-Path $project $worker)
foreach ($match in [regex]::Matches($workerText, "'(src/[^']+\.js)'")) { Assert-Entry $match.Groups[1].Value }
foreach ($entry in $entries | Where-Object { $_ -like '*.html' -or $_ -eq $worker }) {
    $file = Join-Path $project $entry
    $text = Get-Content -Raw -LiteralPath $file
    foreach ($match in [regex]::Matches($text, '(?:\b(?:src|href)="([^"]+)"|importScripts\(''([^'']+)''\))')) {
        $dependency = if ($match.Groups[1].Success) { $match.Groups[1].Value } else { $match.Groups[2].Value }
        $absolute = [IO.Path]::GetFullPath((Join-Path (Split-Path $file) $dependency))
        Assert-Entry ([IO.Path]::GetRelativePath($project, $absolute).Replace('\', '/'))
    }
}

$name = 'salli-' + $manifest.version + '.zip'
$archivePath = Join-Path $Destination $name
$stream = [IO.File]::Open($archivePath, [IO.FileMode]::Create)
try {
    $zip = [IO.Compression.ZipArchive]::new($stream, [IO.Compression.ZipArchiveMode]::Create, $true)
    try {
        foreach ($relative in $entries) {
            $entry = $zip.CreateEntry($relative, [IO.Compression.CompressionLevel]::Optimal)
            $entry.LastWriteTime = [DateTimeOffset]::new(2000, 1, 1, 0, 0, 0, [TimeSpan]::Zero)
            $entry.ExternalAttributes = 0
            $input = [IO.File]::OpenRead((Join-Path $project $relative))
            try {
                $output = $entry.Open()
                try { $input.CopyTo($output) } finally { $output.Dispose() }
            } finally { $input.Dispose() }
        }
    } finally { $zip.Dispose() }
} finally { $stream.Dispose() }

$zip = [IO.Compression.ZipFile]::OpenRead($archivePath)
try {
    if ($zip.Entries.Count -ne $entries.Count) { throw 'Package entry count changed.' }
    foreach ($relative in $entries) {
        $input = $zip.GetEntry($relative).Open()
        try {
            $actual = [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($input))
            $expected = (Get-FileHash -LiteralPath (Join-Path $project $relative)).Hash
            if ($actual -ne $expected) { throw "Package content mismatch: $relative" }
        } finally { $input.Dispose() }
    }
} finally { $zip.Dispose() }
$checksum = (Get-FileHash -LiteralPath $archivePath).Hash.ToLowerInvariant()
"$checksum  $name" | Set-Content -LiteralPath (Join-Path $Destination 'SHA256SUMS.txt') -Encoding utf8
"$name ($($entries.Count) verified runtime files)"
$checksum
