$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')
$cType = $asm.GetType('com.omnesys.rapi.Constants')

Write-Output "=== com.omnesys.rapi.Constants ==="
foreach ($f in $cType.GetFields([System.Reflection.BindingFlags]'Public,Static')) {
    Write-Output "FIELD: $($f.Name) = $($f.GetValue($null))"
}
