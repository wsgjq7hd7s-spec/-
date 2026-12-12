# =============================================================
#  画像リストを作り直すスクリプト（Windows 用）
#  update-list-windows.bat をダブルクリックすると、これが動きます。
#  photos/family・photos/opanchu・photos/gohan の中身を調べて
#  photos/list.js を作り直します。
# =============================================================
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$folders = @('family', 'opanchu', 'gohan')
$exts = @('jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'heic', 'heif', 'mp4', 'mov', 'm4v', 'webm')

function Get-Ext([string]$name) {
  $i = $name.LastIndexOf('.')
  if ($i -le 0) { return '' }
  return $name.Substring($i + 1).ToLowerInvariant()
}

function Get-Base([string]$name) {
  $i = $name.LastIndexOf('.')
  if ($i -le 0) { return $name }
  return $name.Substring(0, $i)
}

# 並び順：英字の大文字小文字は区別しない・数字は数として比べる（2 → 10 の順）
function Get-SortKey([string]$name) {
  $lower = [regex]::Replace($name, '[A-Z]', { param($m) $m.Value.ToLowerInvariant() })
  $padded = [regex]::Replace($lower, '[0-9]+', {
      param($m)
      if ($m.Value.Length -lt 10) { $m.Value.PadLeft(10, '0') } else { $m.Value }
    })
  return $padded + "`t" + $name
}

function ConvertTo-JsonText([string]$s) {
  return $s.Replace('\', '\\').Replace('"', '\"')
}

$result = @{}
foreach ($folder in $folders) {
  $dir = Join-Path (Join-Path $root 'photos') $folder
  $names = @()
  if (Test-Path -LiteralPath $dir -PathType Container) {
    $names = @(Get-ChildItem -LiteralPath $dir -File | ForEach-Object { $_.Name } | Where-Object {
        -not $_.StartsWith('.') -and ($_ -notmatch '[\x00-\x1f]') -and ($exts -contains (Get-Ext $_))
      })
  }

  $list = New-Object System.Collections.Generic.List[string]
  foreach ($n in $names) {
    $ext = Get-Ext $n
    if ($ext -eq 'heic' -or $ext -eq 'heif') {
      $base = Get-Base $n
      $hasJpg = $false
      foreach ($m in $names) {
        $e = Get-Ext $m
        if ((Get-Base $m) -ceq $base -and ($e -eq 'jpg' -or $e -eq 'jpeg')) { $hasJpg = $true }
      }
      if ($hasJpg) { continue }
      Write-Host "【注意】HEIC形式の写真があります（$folder/$n）。iPhone 以外では表示されないことがあるので、JPEG にするのがおすすめです。"
    }
    $list.Add($n)
  }

  $arr = $list.ToArray()
  if ($arr.Length -gt 1) {
    $keys = New-Object string[] $arr.Length
    for ($k = 0; $k -lt $arr.Length; $k++) { $keys[$k] = Get-SortKey $arr[$k] }
    [Array]::Sort($keys, $arr, [StringComparer]::Ordinal)
  }
  $result[$folder] = $arr
}

$sb = New-Object System.Text.StringBuilder
[void]$sb.Append("// 自動で作られるファイルです（update-list を実行すると作り直されます）。手で書きかえなくてOK。`n")
[void]$sb.Append("window.PHOTO_LIST = {`n")
for ($i = 0; $i -lt $folders.Length; $i++) {
  $folder = $folders[$i]
  $comma = ''
  if ($i -lt $folders.Length - 1) { $comma = ',' }
  $items = $result[$folder]
  if ($items.Length -eq 0) {
    [void]$sb.Append("  `"$folder`": []$comma`n")
    continue
  }
  [void]$sb.Append("  `"$folder`": [`n")
  for ($j = 0; $j -lt $items.Length; $j++) {
    $c = ''
    if ($j -lt $items.Length - 1) { $c = ',' }
    [void]$sb.Append('    "' + (ConvertTo-JsonText $items[$j]) + '"' + $c + "`n")
  }
  [void]$sb.Append("  ]$comma`n")
}
[void]$sb.Append("};`n")

$photos = Join-Path $root 'photos'
if (-not (Test-Path -LiteralPath $photos)) { New-Item -ItemType Directory -Path $photos | Out-Null }
[System.IO.File]::WriteAllText((Join-Path $photos 'list.js'), $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))

foreach ($folder in $folders) { Write-Host ("{0}: {1} 件" -f $folder, $result[$folder].Length) }
Write-Host 'できました！ photos/list.js を作り直しました。'
