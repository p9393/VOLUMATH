$files = Get-ChildItem -Path 'C:\Program Files (x86)\NinjaTrader 8\', 'C:\Users\RCG\Documents\NinjaTrader 8\' -Recurse -Include '*.xml','*.config','*.json','*.txt' -ErrorAction SilentlyContinue

foreach ($f in $files) {
    try {
        $content = Get-Content $f.FullName -Raw -ErrorAction SilentlyContinue
        if ($content -match 'AdmCnnctPt|LicSrvrAddr|LocBrokAddr|rprotocol|rithmic\.com') {
            Write-Output "MATCH: $($f.FullName)"
        }
    } catch {}
}
