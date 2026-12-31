#Requires -Version 7.0
$ErrorActionPreference = 'Stop'
$tools = Join-Path $env:ANDROID_HOME 'build-tools/35.0.0'
$platform = Join-Path $env:ANDROID_HOME 'platforms/android-36/android.jar'
$out = [IO.Path]::GetFullPath("$PSScriptRoot/../out")
$work = Join-Path $out ('android-' + [guid]::NewGuid().ToString('N'))
$sign = Join-Path $env:USERPROFILE '.android/trampos'
New-Item -ItemType Directory -Force -Path "$work/classes","$work/dex",$sign | Out-Null
function Invoke-TramposTool($exe) {
    & $exe @args
    if ($LASTEXITCODE -ne 0) {throw "Falha de compilação em $exe"}
}
Push-Location $PSScriptRoot
try {
    Invoke-TramposTool "$tools/aapt2.exe" compile --dir res -o "$work/res.zip"
    Invoke-TramposTool "$tools/aapt2.exe" link -I $platform --manifest AndroidManifest.xml -o "$work/base.apk" "$work/res.zip"
    Invoke-TramposTool javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$platform;$tools/core-lambda-stubs.jar" -d "$work/classes" src/MainActivity.java src/Alertas.java
    Invoke-TramposTool jar cf "$work/app.jar" -C "$work/classes" .
    Invoke-TramposTool "$tools/d8.bat" --min-api 26 --lib $platform --output "$work/dex" "$work/app.jar"
    Invoke-TramposTool jar uf "$work/base.apk" -C "$work/dex" classes.dex
    Invoke-TramposTool "$tools/zipalign.exe" -f 4 "$work/base.apk" "$work/aligned.apk"
    $key="$sign/trampos.p12"
    $pass="$sign/signing.dpapi"
    if (!(Test-Path $pass)) {
        if (Test-Path $key) {throw 'Recupere a senha da chave de assinatura antes de continuar.'}
        $bytes=New-Object byte[] 32
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
        ConvertTo-SecureString ([Convert]::ToBase64String($bytes)) -AsPlainText -Force | ConvertFrom-SecureString | Set-Content $pass
    }
    $secure=Get-Content $pass | ConvertTo-SecureString
    $env:TRAMPOS_APK_PASS=[Net.NetworkCredential]::new('',$secure).Password
    if (!(Test-Path $key)) {
        Invoke-TramposTool keytool -genkeypair -noprompt -keystore $key -storetype PKCS12 "-storepass:env" TRAMPOS_APK_PASS "-keypass:env" TRAMPOS_APK_PASS -keyalg RSA -keysize 3072 -alias trampos -validity 10000 -dname 'CN=Trampos Android'
    }
    $apk="$out/Trampos-1.1.0.apk"
    Invoke-TramposTool "$tools/apksigner.bat" sign --ks $key --ks-key-alias trampos --ks-pass env:TRAMPOS_APK_PASS --out $apk "$work/aligned.apk"
    Invoke-TramposTool "$tools/apksigner.bat" verify --verbose --print-certs $apk
    Invoke-TramposTool "$tools/zipalign.exe" -c 4 $apk
    Get-FileHash $apk | Format-List
} finally {
    Remove-Item Env:TRAMPOS_APK_PASS -ErrorAction SilentlyContinue
    Pop-Location
}


