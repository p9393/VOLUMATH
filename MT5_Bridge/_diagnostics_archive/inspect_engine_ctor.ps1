$asm = [System.Reflection.Assembly]::LoadFrom('C:\Program Files (x86)\NinjaTrader 8\bin64\rapiplus.dll')
$engineType = $asm.GetType('com.omnesys.rapi.REngine')

Write-Output "=== REngine Constructors ==="
foreach ($c in $engineType.GetConstructors()) {
    Write-Output "CTOR: $($c.ToString())"
}

Write-Output "=== REngine Static Methods ==="
foreach ($m in $engineType.GetMethods([System.Reflection.BindingFlags]'Public,Static')) {
    Write-Output "STATIC: $($m.ToString())"
}

Write-Output "=== com.omnesys.rapi.Utils Methods ==="
$utilsType = $asm.GetType('com.omnesys.rapi.Utils')
if ($utilsType) {
    foreach ($m in $utilsType.GetMethods([System.Reflection.BindingFlags]'Public,Static,Instance')) {
        Write-Output "UTILS: $($m.ToString())"
    }
}
