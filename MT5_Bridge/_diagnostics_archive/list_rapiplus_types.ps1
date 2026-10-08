$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')
foreach ($t in $asm.GetExportedTypes()) {
    Write-Output "TYPE: $($t.FullName)"
}
