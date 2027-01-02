// Fixed commands only. The client hash comes from the release, outside the
// archive it authenticates. Never concatenate a prompt or Code Mode into them.
import {version, download} from '../src/catalog.js'
import {clientSHA256, release} from './release.js'

const unix = String.raw`set -eu
umask 077
case "$(uname -s)-$(uname -m)" in
  Darwin-arm64) os=darwin-arm64; hash=a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14 ;;
  Darwin-x86_64) os=darwin-x64; hash=584e8ea7a28ae61bd74d550c23883026b6febf7c0def35588a0ff62128875272 ;;
  Linux-x86_64) os=linux-x64; hash=b6f6681e3560e4d61ffbcd6686e25640624276f4b6b28015647bbeee0fb9a5a8 ;;
  Linux-aarch64|Linux-arm64) os=linux-arm64; hash=dde10a3a9dc4b3a942ecd0aef322dd9ed3ad869eebe7988cfba8101efd6ea937 ;;
  *) echo 'Unsupported desktop architecture' >&2; exit 1 ;;
esac
test -n "$HOME"
root="$HOME/.opensiraj/runtime"
mkdir -p "$root"
cd "$root"
dir="$root/${version}-$os-${clientSHA256.slice(0,12)}"
if [ ! -x "$dir/bin/node" ] || [ ! -f "$dir/package/src/main.js" ]; then
  tmp=$(mktemp -d "$root/.setup.XXXXXXXX")
  trap 'rm -rf "$tmp"' EXIT
  cd "$tmp"
  fetch() {
    curl -q -fsSL --proto '=https' --proto-redir '=https' --retry 3 --connect-timeout 20 --max-time 600 "$1" -o "$2"
    if command -v sha256sum >/dev/null; then actual=$(sha256sum "$2"); else actual=$(shasum -a 256 "$2"); fi
    test "$(printf '%s' "$actual" | cut -c1-64)" = "$3" || { echo 'Download integrity check failed' >&2; exit 1; }
  }
  fetch "https://nodejs.org/dist/v24.24.0/node-v24.24.0-$os.tar.gz" node.tgz "$hash"
  fetch '${download}' client.tgz '${clientSHA256}'
  tar -xzf node.tgz
  tar -xzf client.tgz -C "node-v24.24.0-$os"
  "$tmp/node-v24.24.0-$os/bin/node" -e 'if(process.version!=="v24.24.0")process.exit(1)'
  test ! -e "$dir" || { echo 'Another installation exists. Check its status first.' >&2; exit 1; }
  mv "node-v24.24.0-$os" "$dir"
  cd "$root"
fi
cd "$dir"
export PATH="$dir/bin:$PATH"
"$dir/bin/node" package/src/main.js install
"$dir/bin/node" -p 'JSON.stringify({command:process.execPath,args:[process.cwd()+"/package/src/main.js"]})'`

const windows = String.raw`$ErrorActionPreference = 'Stop'
if ($env:PROCESSOR_ARCHITECTURE -ne 'AMD64' -and $env:PROCESSOR_ARCHITEW6432 -ne 'AMD64') { throw 'Windows x64 is required' }
$root = Join-Path $env:USERPROFILE '.opensiraj\runtime'
[void][IO.Directory]::CreateDirectory($root)
$dir = Join-Path $root '${version}-win-x64-${clientSHA256.slice(0,12)}'
$node = Join-Path $dir 'node.exe'
$main = Join-Path $dir 'package\src\main.js'
if (!(Test-Path -LiteralPath $node) -or !(Test-Path -LiteralPath $main)) {
  $tmp = Join-Path $root ([guid]::NewGuid().ToString())
  [void][IO.Directory]::CreateDirectory($tmp)
  try {
    function Receive-OpenSirajFile($uri,$name,$hash) {
      $file = Join-Path $tmp $name
      & curl.exe -q -fsSL --proto '=https' --proto-redir '=https' --retry 3 --connect-timeout 20 --max-time 600 $uri -o $file
      if ($LASTEXITCODE -ne 0 -or (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $hash) { throw 'Download integrity check failed' }
    }
    Receive-OpenSirajFile 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip' 'node.zip' '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
    Receive-OpenSirajFile '${download}' 'client.tgz' '${clientSHA256}'
    $dist = Join-Path $tmp 'node-v24.24.0-win-x64'
    & tar.exe -xf (Join-Path $tmp 'node.zip') -C $tmp
    if ($LASTEXITCODE -ne 0) { throw 'Cannot unpack Node.js' }
    & tar.exe -xzf (Join-Path $tmp 'client.tgz') -C $dist
    if ($LASTEXITCODE -ne 0) { throw 'Cannot unpack OpenSiraj' }
    [IO.Directory]::Move($dist,$dir)
  } finally { Remove-Item -LiteralPath $tmp -Recurse -Force }
}
Set-Location -LiteralPath $dir
$env:PATH = "$dir;$env:PATH"
& $node $main install
if ($LASTEXITCODE -ne 0) { throw 'Engine setup failed' }
[ordered]@{command=$node;args=@($main)} | ConvertTo-Json -Compress`

export function bootstrap(){
  if (release!==version || !/^[0-9a-f]{64}$/.test(clientSHA256)) throw Error('Unverified desktop release')
  return {
    purpose:'If Node.js 22.13+, npm or npx is missing, use one matching installer after local approval. Do not run on a remote host. Needs curl and tar. Installs private copies of Node.js and npm plus the client and both engines under the user profile. No administrator or global PATH change. Read the final JSON line as the local MCP command and args. For a pending request append run to those args and pass the original code only via stdin. Never run both installers.',
    macOS_or_Linux:{command:'/bin/sh',args:['-c',unix]},
    Windows_x64:{command:'powershell.exe',args:['-NoProfile','-NonInteractive','-Command',windows]}
  }
}
