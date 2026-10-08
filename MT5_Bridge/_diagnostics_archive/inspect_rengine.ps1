$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')
$engineType = $asm.GetType('com.omnesys.rapi.REngine')

Write-Output "=== com.omnesys.rapi.REngine Methods ==="
foreach ($m in $engineType.GetMethods([System.Reflection.BindingFlags]'Public,Instance,Static,DeclaredOnly')) {
    if ($m.Name -match 'login|connect|init|subscribe|md|market|plugin') {
        Write-Output "METHOD: $($m.ToString())"
    }
}
