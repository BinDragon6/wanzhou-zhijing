param(
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$Jdk = $env:JAVA_HOME,
    [string]$Output = (Join-Path (Split-Path $PSScriptRoot) '万咒之境.apk')
)
$ErrorActionPreference = 'Stop'
if (!$Sdk) { throw 'Please set ANDROID_HOME or pass -Sdk <Android SDK path>.' }
if (!$Jdk) { throw 'Please set JAVA_HOME or pass -Jdk <JDK 17 path>.' }
$bt = Join-Path $Sdk 'build-tools\34.0.0'
$platform = Join-Path $Sdk 'platforms\android-34\android.jar'
$java = Join-Path $Jdk 'bin\java.exe'
$target = [IO.Path]::GetFullPath($Output)
$work = Join-Path ([IO.Path]::GetTempPath()) ('ArcanaApk-' + [Guid]::NewGuid().ToString('N'))
$signing = Join-Path $env:USERPROFILE '.android\arcana-play'
$ks = Join-Path $signing 'arcana.p12'
$secret = Join-Path $signing 'password.dpapi'

function Invoke-ArcanaTool {
    param([string]$Program, [string[]]$Arguments)
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Build failed in $Program ($LASTEXITCODE)" }
}
New-Item -ItemType Directory -Force -Path $work,$signing | Out-Null
Push-Location -LiteralPath $work
try {
    New-Item -ItemType Directory -Path classes,dex,assets | Out-Null
    Copy-Item -LiteralPath "$PSScriptRoot\res" -Destination . -Recurse
    Copy-Item -LiteralPath "$PSScriptRoot\AndroidManifest.xml","$PSScriptRoot\src\GameActivity.java" -Destination .
    Write-Host 'Bundling game and offline recognition models'
    Invoke-ArcanaTool 'node.exe' @("$PSScriptRoot\package-web.mjs", "$work\assets")
    Write-Host 'Compiling Android resources and activity'
    Invoke-ArcanaTool "$bt\aapt2.exe" @('compile','--dir','res','-o','resources.zip')
    Invoke-ArcanaTool "$bt\aapt2.exe" @('link','-o','base.apk','-I',$platform,'--manifest','AndroidManifest.xml','resources.zip')
    Invoke-ArcanaTool "$Jdk\bin\javac.exe" @('-J-Duser.language=en','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',"$platform;$bt\core-lambda-stubs.jar",'-d','classes','GameActivity.java')
    Invoke-ArcanaTool "$Jdk\bin\jar.exe" @('cf','classes.jar','-C','classes','.')
    Invoke-ArcanaTool $java @('-cp',"$bt\lib\d8.jar",'com.android.tools.r8.D8','--release','--min-api','26','--lib',$platform,'--output','dex','classes.jar')
    # jar normalizes nested asset paths to forward slashes, including on Windows.
    Invoke-ArcanaTool "$Jdk\bin\jar.exe" @('uf','base.apk','assets','-C','dex','classes.dex')
    $archive = [IO.Compression.ZipFile]::OpenRead("$work\base.apk")
    try {
        foreach ($entry in 'arcana/index.html','arcana/main.js','arcana/vision-worker.js','arcana/assets/rift/starforge.bin','arcana/assets/voice/kws.wasm') {
            if (!$archive.GetEntry("assets/www/$entry")) { throw "Missing APK resource $entry" }
        }
    } finally { $archive.Dispose() }
    Invoke-ArcanaTool "$bt\zipalign.exe" @('-f','4','base.apk','aligned.apk')

    # Use one per-user signing key for updates. Neither the key nor its password goes in the APK.
    if (!(Test-Path -LiteralPath $secret)) {
        if (Test-Path -LiteralPath $ks) { throw 'Missing password for existing Arcana key' }
        $bytes = New-Object byte[] 32
        $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
        try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
        $protected = ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force
        ConvertFrom-SecureString $protected | Set-Content -LiteralPath $secret -Encoding ascii
    }
    $password = ConvertTo-SecureString (Get-Content -LiteralPath $secret -Raw).Trim()
    $env:ARCANA_KEYPASS = [System.Net.NetworkCredential]::new('', $password).Password
    if (!(Test-Path -LiteralPath $ks)) {
        Invoke-ArcanaTool "$Jdk\bin\keytool.exe" @('-genkeypair','-keystore',$ks,'-storetype','PKCS12','-alias','arcana',
            '-keyalg','RSA','-keysize','3072','-validity','10000','-dname','CN=Arcana Play',
            '-storepass:env','ARCANA_KEYPASS','-keypass:env','ARCANA_KEYPASS','-noprompt')
    }
    Write-Host 'Signing and validating installable APK'
    Invoke-ArcanaTool $java @('-jar',"$bt\lib\apksigner.jar",'sign','--ks',$ks,'--ks-key-alias','arcana',
        '--ks-pass','env:ARCANA_KEYPASS','--v4-signing-enabled','false','--out','signed.apk','aligned.apk')
    Invoke-ArcanaTool $java @('-jar',"$bt\lib\apksigner.jar",'verify','--verbose','--print-certs','signed.apk')
    Invoke-ArcanaTool "$bt\zipalign.exe" @('-c','4','signed.apk')
    Copy-Item -LiteralPath 'signed.apk' -Destination $target -Force
    Get-Item -LiteralPath $target | Select-Object FullName,Length
} finally {
    Remove-Item Env:\ARCANA_KEYPASS -ErrorAction SilentlyContinue
    Pop-Location
    if ((Split-Path $work -Parent) -eq [IO.Path]::GetTempPath().TrimEnd('\') -and (Split-Path $work -Leaf) -match '^ArcanaApk-[a-f0-9]{32}$') {
        Remove-Item -LiteralPath $work -Recurse -Force
    }
}
