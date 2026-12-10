# Minimal static file server for local preview: powershell -File serve.ps1 [port]
param([int]$Port = 5173)
# Trailing separator so a sibling folder like "mhi-clone-x" can't pass the prefix check
$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\') + '\'
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Start()
Write-Host "Serving $root at http://localhost:$Port/"
# Only these file types are served; anything else (this script, backups, dotfiles) is a 404
$types = @{ '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'; '.webp' = 'image/webp'; '.avif' = 'image/avif'; '.ico' = 'image/x-icon'; '.mp4' = 'video/mp4'; '.txt' = 'text/plain; charset=utf-8'; '.xml' = 'application/xml; charset=utf-8'; '.woff' = 'font/woff'; '.woff2' = 'font/woff2'; '.ttf' = 'font/ttf'; '.otf' = 'font/otf' }
# Same policy as the <meta> tags in the pages, plus the parts a <meta> tag can't set
$csp = "default-src 'self'; script-src 'self' https://cdnjs.cloudflare.com; style-src 'self'; style-src-attr 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $res = $ctx.Response
  $res.Headers['X-Content-Type-Options'] = 'nosniff'
  $res.Headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
  $res.Headers['X-Frame-Options'] = 'SAMEORIGIN'  # the home page shows Lookbook and Meta Ads in iframes
  $res.Headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
  if ($ctx.Request.HttpMethod -notin @('GET', 'HEAD')) {
    $res.StatusCode = 405
    $res.Close()
    continue
  }
  $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
  if ($path -eq '') { $path = 'index.html' }
  # Clean addresses like the live site (Cloudflare assets): /lookbook serves lookbook.html
  if ($path -notmatch '\.[A-Za-z0-9]+$' -and (Test-Path -LiteralPath (Join-Path $root "$path.html") -PathType Leaf)) { $path = "$path.html" }
  $file = $null
  try { $file = [IO.Path]::GetFullPath((Join-Path $root $path)) } catch { }
  $ext = if ($file) { [IO.Path]::GetExtension($file).ToLower() } else { '' }
  if ($file -and $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and $types.ContainsKey($ext) -and (Test-Path -LiteralPath $file -PathType Leaf)) {
    $bytes = [IO.File]::ReadAllBytes($file)
    $res.ContentType = $types[$ext]
    if ($ext -eq '.html') { $res.Headers['Content-Security-Policy'] = $csp }
    if ($ctx.Request.HttpMethod -eq 'GET') { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
  } else {
    $res.StatusCode = 404
    # Same as the live site (wrangler.jsonc not_found_handling): unknown addresses show 404.html
    $nf = Join-Path $root '404.html'
    if ($ctx.Request.HttpMethod -eq 'GET' -and (Test-Path -LiteralPath $nf)) {
      $bytes = [IO.File]::ReadAllBytes($nf)
      $res.ContentType = $types['.html']
      $res.Headers['Content-Security-Policy'] = $csp
      $res.OutputStream.Write($bytes, 0, $bytes.Length)
    }
  }
  $res.Close()
}
