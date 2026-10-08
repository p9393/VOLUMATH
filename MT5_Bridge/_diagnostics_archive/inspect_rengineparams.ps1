$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')
$type = $asm.GetType('com.omnesys.rapi.REngineParams')
Write-Output "=== com.omnesys.rapi.REngineParams properties ==="
foreach ($p in $type.GetProperties()) {
    Write-Output "PROP: $($p.Name) : $($p.PropertyType.Name)"
}
foreach ($f in $type.GetFields()) {
    Write-Output "FIELD: $($f.Name) : $($f.FieldType.Name)"
}
